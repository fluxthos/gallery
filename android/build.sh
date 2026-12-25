#!/usr/bin/env bash
# build.sh - build the Flux Gallery Android shell into android/out/flux-gallery.apk, signed with your release key.
#
# Usage: bash android/build.sh [--test | --doctor | --init-keystore | --help]
#   (no option)      Gradle assembleRelease, signed with the key below
#   --test           JVM unit tests only; they read android/bridge.contract.json
#   --doctor         report what is installed and what is missing; builds nothing
#   --init-keystore  create a new release key at FLUX_KEYSTORE (never overwrites one)
#
# Signing comes from the environment only, never from a file in the repository:
#   FLUX_KEYSTORE           keystore path, outside this repository
#   FLUX_KEYSTORE_PASSWORD  keystore password
#   FLUX_KEY_PASSWORD       key password; default: the keystore password
#   FLUX_KEY_ALIAS          key alias; default: flux-gallery
# Keep the keystore and passwords safe: an APK signed with another key cannot update the installed app.
#
# Needs Node, JDK 17 and the Android SDK (platform android-36). JAVA_HOME and ANDROID_HOME win; otherwise the ones
# bubblewrap downloaded are found through ~/.bubblewrap/config.json. Gradle comes from the wrapper in this directory.
# Exit: 0 ok | 1 a build step failed | 2 usage or signing setup | 3 a prerequisite is missing
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SELF="$HERE/$(basename "${BASH_SOURCE[0]}")"
cd "$HERE" || exit 2

die() { code="$1"; shift; echo "build.sh: $*" >&2; exit "$code"; }
usage() { sed -n '2,/^set -u/p' "$SELF" | sed '$d' | sed 's/^# \{0,1\}//'; }

# A value from ~/.bubblewrap/config.json, or nothing.
bubblewrap() {
  node -e '
    const fs = require("fs"), os = require("os"), path = require("path");
    try {
      const c = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".bubblewrap", "config.json"), "utf8"));
      process.stdout.write(c[process.argv[1]] || "");
    } catch (_) {}
  ' "$1"
}

resolve_toolchain() {
  command -v node >/dev/null 2>&1 || die 3 "node not found"
  JAVA_HOME="${JAVA_HOME:-$(bubblewrap jdkPath)}"
  ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$(bubblewrap androidSdkPath)}}"
  [ -n "$JAVA_HOME" ] && { [ -x "$JAVA_HOME/bin/java" ] || [ -x "$JAVA_HOME/bin/java.exe" ]; } ||
    die 3 "JDK 17 not found: set JAVA_HOME"
  [ -n "$ANDROID_HOME" ] && [ -d "$ANDROID_HOME/platforms" ] || die 3 "Android SDK not found: set ANDROID_HOME"
  export JAVA_HOME ANDROID_HOME
}

gradle() { ./gradlew --no-daemon --console=plain "$@"; }

# The keystore must stay out of the repository.
check_keystore_path() {
  [ -n "${FLUX_KEYSTORE:-}" ] || die 2 "FLUX_KEYSTORE is not set (path of the release keystore)"
  node -e '
    const path = require("path");
    const rel = path.relative(process.argv[1], path.resolve(process.argv[2]));
    process.exit(rel.startsWith("..") || path.isAbsolute(rel) ? 0 : 1);
  ' "$(node -p 'require("path").resolve("..")')" "$FLUX_KEYSTORE" || die 2 "FLUX_KEYSTORE is inside the repository: $FLUX_KEYSTORE"
}

cmd_doctor() {
  resolve_toolchain
  echo "node          $(node -v)"
  echo "JAVA_HOME     $JAVA_HOME"
  echo "ANDROID_HOME  $ANDROID_HOME"
  if [ -z "${FLUX_KEYSTORE:-}" ]; then
    echo "FLUX_KEYSTORE not set (release builds need it; --test does not)"
  elif [ -f "$FLUX_KEYSTORE" ]; then
    echo "keystore      $FLUX_KEYSTORE"
  else
    echo "keystore      absent: $FLUX_KEYSTORE (create it with --init-keystore)"
  fi
  [ -n "${FLUX_KEYSTORE_PASSWORD:-}" ] && echo "FLUX_KEYSTORE_PASSWORD set" || echo "FLUX_KEYSTORE_PASSWORD not set"
}

cmd_init_keystore() {
  resolve_toolchain
  check_keystore_path
  [ -e "$FLUX_KEYSTORE" ] && die 2 "keystore already exists: $FLUX_KEYSTORE"
  [ -n "${FLUX_KEYSTORE_PASSWORD:-}" ] || die 2 "FLUX_KEYSTORE_PASSWORD is not set"
  export FLUX_KEY_PASSWORD="${FLUX_KEY_PASSWORD:-$FLUX_KEYSTORE_PASSWORD}"
  mkdir -p "$(dirname "$FLUX_KEYSTORE")" || die 1 "cannot create the keystore directory"
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$FLUX_KEYSTORE" -alias "${FLUX_KEY_ALIAS:-flux-gallery}" \
    -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Flux Gallery" \
    -storepass:env FLUX_KEYSTORE_PASSWORD -keypass:env FLUX_KEY_PASSWORD || die 1 "keytool failed"
  echo "created $FLUX_KEYSTORE - back it up"
}

cmd_test() {
  resolve_toolchain
  gradle testDebugUnitTest || die 1 "the JVM tests failed (report: app/build/reports/tests/testDebugUnitTest/index.html)"
}

cmd_build() {
  resolve_toolchain
  check_keystore_path
  [ -f "$FLUX_KEYSTORE" ] || die 2 "keystore not found: $FLUX_KEYSTORE (create it with --init-keystore)"
  [ -n "${FLUX_KEYSTORE_PASSWORD:-}" ] || die 2 "FLUX_KEYSTORE_PASSWORD is not set"
  rm -f out/flux-gallery.apk
  gradle assembleRelease || die 1 "Gradle failed (output above)"
  mkdir -p out && cp app/build/outputs/apk/release/app-release.apk out/flux-gallery.apk || die 1 "cannot copy the APK to out/"
  echo "-> android/out/flux-gallery.apk   (install: adb install -r android/out/flux-gallery.apk)"
}

case "${1:-}" in
  "") cmd_build ;;
  --test) cmd_test ;;
  --doctor) cmd_doctor ;;
  --init-keystore) cmd_init_keystore ;;
  -h|--help) usage ;;
  *) usage >&2; die 2 "unknown option: $1" ;;
esac
