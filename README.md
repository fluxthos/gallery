# Flux Gallery

Flux Gallery is a photo library app for desktop, tablet, and mobile. This repository holds a
working build: an app shell with sidebar/tab-bar navigation, a virtualized, month-grouped photo
grid (the **Library**), and a full-screen dark **Viewer** for paging through and inspecting
individual photos — all browsing photos already on your device, no cloud connection required. A
**Sources** screen manages where your photos come from, and **Settings** holds how the app looks
and how tightly the grid packs. What you choose there is remembered on this device across
launches.

Settings offers two looks, Classic and Editorial, each in light or dark. Cloud sources (OneDrive,
Google Drive, Dropbox), Favourites, Albums, and the editor are part of the wider product vision
but are not built yet; their navigation entries stay visible as placeholders that route to a plain
"not built yet" screen rather than a broken link.

The visual language — glass panels, tokens, all 21 UI components — lives in
[`design-system/`](design-system/readme.md); see that file for the full design language and
content voice this app follows.

## Three ways to run it

The app ships from one React + Vite + TypeScript codebase: a Tauri desktop/iOS app, a Progressive
Web App, and an Android app that wraps the published web build.

### Tauri app (Windows, macOS, Linux, iOS)

The primary channel — a native app built from this repo's frontend plus the Rust project in
`src-tauri/`.

```bash
npm install
npm run tauri dev      # desktop, dev mode
npm run tauri build    # desktop, production bundle
```

iOS needs its platform toolchain installed (`npm run tauri ios dev`). See
[Known limitations](#known-limitations) below — on-device behaviour on iOS hasn't been verified
yet, and a Windows production build currently fails
until real app icons are supplied.

### Progressive Web App

The same codebase also builds as a standalone, installable PWA — no Tauri runtime required.

```bash
npm install
npm run dev       # local dev server
npm run build     # production build, in dist/ — includes the service worker
npm run preview   # serve the production build locally
```

A push to `main` (or a manual run of the **Pages** workflow) publishes it to GitHub Pages at
<https://fluxthos.github.io/gallery/>. Once, before the first deploy: the repository must be
public (or on a GitHub plan that allows Pages for private repositories), with **Settings → Pages →
Source** set to **GitHub Actions**. The site is public either way. Set `VITE_BASE` to build for
another sub-path.

### Android app

A thin native shell (`android/`, Android 11 or newer) that shows the published web build and adds
what a web page cannot do: read this device's photos and videos and move them to the Android
trash. It is installed from an APK, not from Google Play. It loads the Pages site above, so that
site has to be published before the app can be used.

**Build** needs Node, JDK 17 and the Android SDK with platform `android-36`;
`bash android/build.sh --doctor` reports what is found. On Windows, run it from Git Bash. The
release key stays outside the repository and is read from the environment:

```bash
export FLUX_KEYSTORE=/path/outside/the/repo/flux-gallery.jks
export FLUX_KEYSTORE_PASSWORD=...
bash android/build.sh --init-keystore   # once; back the file up
bash android/build.sh                   # -> android/out/flux-gallery.apk
adb install -r android/out/flux-gallery.apk
```

| Variable | Meaning |
|---|---|
| `FLUX_KEYSTORE` | Keystore file, as an absolute path outside the repository. Required for a release build |
| `FLUX_KEYSTORE_PASSWORD` | Keystore password. Required for a release build |
| `FLUX_KEY_PASSWORD` | Key password. Default: the keystore password |
| `FLUX_KEY_ALIAS` | Key alias. Default: `flux-gallery` |
| `JAVA_HOME`, `ANDROID_HOME` | JDK and SDK locations. If unset, the ones Bubblewrap downloaded are used, when present |

**Install** with `adb` as above (USB debugging on), or copy the APK to the device, open it, and
allow that app to install unknown apps when Android asks.

An APK signed with a different key cannot update the installed app. `bash android/build.sh --test`
runs the shell's unit tests.

**Permissions.** Internet, to load the app; photos and videos, to show your library (on Android 11
and 12 this is the storage permission). Android asks on first launch. If you decline, the Library
offers to ask again, or to open the app's settings when Android no longer asks. The app does not
upload your photos. Its code comes from the Pages site, so whoever can publish there controls what
runs with this access.

**Delete** in the viewer moves the file to the Android trash after you confirm, and Android
confirms once more. It can be restored for 30 days from your gallery or file app. Cancelling at
either step changes nothing, and the app has no permanent delete.

**Updates.** A web deploy updates the app with no new APK. A new APK is needed only when the shell
itself changes (`android/`). The first launch needs a connection; after that it opens offline.

## Choose your source

Your photos come from a **source** — a folder on this device, or your device's photo library. How
you grant Flux Gallery access depends on how you're running it; the Library and Viewer behave
identically either way, so only how you get in differs.

The **Sources** screen shows what the app reads from and whether access is working. If nothing is
configured yet, it opens on a single invitation — Choose a folder to start your library — and the
native picker does the rest. Once a source exists, it appears as a row: name and location, where
it comes from (Local folder · photo count), and one of three statuses:

- **Connected** — access is granted and reads work; photos scan and load from this source.
- **Needs attention** — permission has lapsed or reads are failing. Change re-picks the location
  through the same flow that chose it and restores access.
- **Folder not found** — the folder's path no longer exists on disk. Move the folder back, or use
  Change to point the source somewhere else.

While the status is being checked, the row reads Checking access… rather than guessing.

| Channel | Platform | How access is granted | On your next visit |
|---|---|---|---|
| Tauri app | Windows, macOS, Linux | Native folder picker (Tauri's `fs`/`dialog` plugins) | Remembered — you don't choose again |
| Android app | Android 11 or newer | System permission to your photos and videos | Remembered — you aren't asked again |
| Tauri app | iOS | System permission to your photo library (Photos) | Standard iOS permission flow |
| PWA | Chromium desktop, Chromium Android | Folder picker via the File System Access API | The app re-checks its permission rather than asking you to pick again |
| PWA | Safari (desktop and iOS), Firefox | Manual multi-file picker — no folder access API exists here | You choose your photos again each visit |

### Change a source

Choose **Change** on a source's row to pick a different folder. The entry is replaced in place —
your settings and layout stay untouched — cached details for the old folder are cleared with it,
and a fresh scan starts. A brief confirmation names the new source once it's set; scanning then
continues in the background, and photos appear in the Library as they're found.

### Forget a source

The trash control on a row forgets the source. The library empties back to the picking screen, and
photo details cached from that folder are cleared with it. Because this clears data, Forget asks
first — "Forget this source?" with Cancel and Forget — and confirms once done.

### On phones and tablets

Phones have no folder concept, so Sources shows a card instead of rows: Device photos with the
current state (Connected or Not granted). On iOS a Re-grant access button grants or renews
permission; in the Android app the button appears only while access is missing.

### In Safari and Firefox

These browsers offer no way to remember a folder choice, so photos are chosen again each visit.
Sources states this plainly rather than treating it as a failure — a note says what the limitation
is, and a Select photos… button starts each session's choice.

## Browse your library

### The grid

Your photos render in a grid, grouped under month headers, newest first. Use the arrow keys to
move focus across tiles and Enter or Space to open the highlighted one. On a touch device, tap a
tile to open it directly.

While a large folder is being scanned, photos appear in the grid as they're found instead of
waiting for the whole scan to finish. A small "Still looking…" indicator beside the photo count
stays up until scanning completes.

Tile size is yours to choose — small, medium, or large — from the toolbar above the grid. The same
control lives in Settings under Library, and your choice is remembered between visits.

### Selecting photos

Hover a tile (or long-press it on touch) to reveal its selection mark. Click a tile to select it,
shift-click or ctrl-click to extend the selection on desktop, or tap additional tiles to add them
on touch. A selection opens a floating action bar over the grid.

### The viewer

Opening a photo switches to a full-screen, dark viewer.

- **Move between photos** with the arrow keys or the on-screen chevrons on desktop, or swipe left
  and right on touch. The filmstrip along the bottom jumps to any photo directly. Navigation stops
  at the first and last photo rather than wrapping around.
- **See its details** by opening the info panel — a side panel on desktop, a bottom sheet on
  touch — with EXIF-style metadata for the current photo.
- **Close the viewer** with Esc, the close control, or a swipe down on touch. The grid returns to
  the scroll position you left.
- **Edit** is visible next to the other viewer controls but not yet wired up — the editor is a
  later feature.

### Accessibility

The grid and viewer are fully keyboard-navigable, focus is always visible, and
`prefers-reduced-motion` collapses every transition to instant. Segmented choices — tile size,
appearance — take a single Tab stop, and the arrow keys move focus and selection together,
wrapping at either end.

## Settings

Open **Settings** from the sidebar — or from the tab bar on touch. Choices made here are
remembered on this device across launches; they don't travel between devices — each one keeps its
own. Collapsing the desktop sidebar is remembered the same way, without a setting of its own; the
narrow rail you get on smaller windows stays automatic and is never remembered.

### Appearance

Two independent choices, each applying immediately across the whole app — nothing to save, no
restart.

| Control | Options | What it does |
|---|---|---|
| Style | Classic · Editorial | Which visual language the app wears |
| Mode | Light · Dark · Auto | Light or dark surfaces. **Auto** matches your operating system's setting and follows it live — flip the OS to dark and Flux Gallery turns with it |

A new installation starts on Classic and Auto. While Auto is selected, the Mode row states what it
currently resolves to ("Auto — following your OS (dark)"), so a click that changes nothing visible
is never a mystery.

Two things stay fixed whatever you choose:

- **The viewer stays dark.** Photos are always shown against a dark background in full screen, so
  colour judgement happens on the same neutral ground everywhere.
- **Editorial has a designed dark side.** Editorial is a magazine-flavoured look measured from real
  gallery sites: white canvas, ink-black accents, square corners, quiet serif headlines. Its Dark
  mode isn't an inverted afterthought — the ink itself becomes the canvas, with paper-white text
  and flat, square chrome throughout.

### Library

Grid size sets how large photos render in the grid — S, M, or L. The same control lives in the
toolbar above the grid, so you can adjust it without leaving your photos; both places move one
shared value, and your choice is remembered. On phones and folded layouts tiles size themselves to
fit, so this section appears only on the desktop layout.

### About

Three lines: the app name, the version this build carries, and the channel you're running — Tauri
desktop, Android app or Browser PWA.

## Development

```bash
npm install
npm run dev         # Vite dev server
npm test            # Vitest, full suite
npm run typecheck   # tsc --noEmit
npm run lint        # oxlint
npm run build       # production build (both channels share this output)
```

`npm test`, `npm run typecheck`, and `npm run build` cover the frontend only. There's no Rust test
step yet — see [Known limitations](#known-limitations).

## Design system

[`design-system/`](design-system/readme.md) is the source of truth for tokens, components, and
content voice (sentence case, second person, no exclamation marks — see its CONTENT FUNDAMENTALS
section). The production app consumes it unmodified through `design-system/index.js`, rather than
re-implementing any component.

## Known limitations

- **App icons haven't been supplied.** `design-system/readme.md` is explicit that a logo or mark
  must not be invented, so the PWA manifest and the Tauri bundle both ship with an empty icon
  list. On Windows this also blocks `npm run tauri build` at its resource-embedding step — `npm
  run dev` and the PWA channel are unaffected.
- **The Android app has been verified only by build and unit tests so far**; Android 11–12 are
  untested and Android 14 is not a target.
- **The iOS Tauri build is implemented but unverified on real devices** — no Xcode toolchain was
  available.
- **Favourites, Albums, the editor, and cloud sources** aren't built. Their navigation entries
  exist and route to a placeholder screen.
- **One source at a time.** Sources manages a single source today; multi-folder libraries are a
  planned follow-up and cloud sources await a backend — the Add source hint on the Sources screen
  says as much.
- **No settings sync between devices.** Preferences live on this device only; there's no account
  system to sync them through.

For the full acceptance criteria and architecture behind this first feature, see
[`.tlk/features/2026-08-21-core-photo-library/spec.md`](.tlk/features/2026-08-21-core-photo-library/spec.md)
and its `tech-plan.md`.
