import type { PhotoSource } from './types';
import { createTauriDesktopSource } from './tauriDesktopSource';
import { createTauriAndroidSource } from './tauriAndroidSource';
import { createTauriIosSource } from './tauriIosSource';
import { createBrowserSource } from './browserSource';
import { isRunningInTauri } from '../lib/isTauri';

/**
 * The one place that decides which of the four PhotoSource implementations a given launch gets
 * (research-brief.md: "Swapping or adding an implementation should never touch the Library/
 * Viewer UI layer" — screens call usePhotoLibrary() (src/photo-source/PhotoLibraryContext.tsx),
 * never a channel module directly). Each channel class defers its actual platform-specific
 * imports (`@tauri-apps/plugin-fs`, `@tauri-apps/api/core`) to inside its own methods via dynamic
 * `import()`, so constructing the "wrong" three sources here costs nothing beyond a class
 * instantiation — no platform SDK is touched until a method on the chosen one actually runs.
 */
export function getPhotoSource(): PhotoSource {
  if (!isRunningInTauri()) return createBrowserSource();

  switch (detectTauriPlatform()) {
    case 'android':
      return createTauriAndroidSource();
    case 'ios':
      return createTauriIosSource();
    case 'desktop':
      return createTauriDesktopSource();
  }
}

type TauriPlatform = 'android' | 'ios' | 'desktop';

/**
 * No `@tauri-apps/plugin-os` dependency is added purely to answer "which OS" — the webview's own
 * `navigator.userAgent` already reflects the underlying platform inside a Tauri shell just as it
 * does in a regular browser, and that's all four channels need to pick between.
 */
function detectTauriPlatform(): TauriPlatform {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  return 'desktop';
}
