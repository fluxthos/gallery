import { render, act } from '@testing-library/react';
import type { ReactElement } from 'react';
import { FavouritesProvider } from '../../src/favourites/FavouritesContext';
import { PhotoLibraryProvider } from '../../src/photo-source/PhotoLibraryContext';
import { SettingsProvider } from '../../src/settings/SettingsContext';
import { ToastProvider } from '../../src/app/ToastHost';
import { createMockPhotoSource, defaultAssets } from '../../src/photo-source/mockPhotoSource';
import { createNoopCache } from '../../src/storage/types';
import type { PhotoAsset, PhotoSource } from '../../src/photo-source/types';
import type { PhotoMetadataCache } from '../../src/storage/types';

/** Drains the microtask queue several times over — enough for a
 * queryAccess() -> list() -> setState chain (2-3 real hops) with margin, and safe under
 * `vi.useFakeTimers()` since fake timers only intercept macrotasks (setTimeout/setInterval), not
 * native Promise microtask scheduling. */
async function flushMicrotasks(hops = 6): Promise<void> {
  for (let i = 0; i < hops; i++) {
    await Promise.resolve();
  }
}

/**
 * Shared test harness for anything that reads from usePhotoLibrary() (App shell, LibraryScreen,
 * ViewerScreen) — and, since the settings-screen feature, anything reading useSettings()
 * (AppShell's sidebar persistence, LibraryScreen's density). Wraps `render()` with a
 * `<PhotoLibraryProvider source={...}>` plus a `<SettingsProvider>`, defaulting to a
 * mock source pre-granted and pre-populated so screens render their "ready" state without every
 * test having to drive the access-request flow first.
 *
 * Async: PhotoLibraryProvider's mount effect (queryAccess -> list -> setState) resolves over a
 * few microtask hops, which `render()` alone does not wait for — a synchronous `getByText` right
 * after `render()` would still see the pre-load 'idle' state. Callers must `await` this.
 */
export async function renderWithLibrary(
  ui: ReactElement,
  options?: { assets?: PhotoAsset[]; source?: PhotoSource; cache?: PhotoMetadataCache; granted?: boolean },
) {
  const assets = options?.assets ?? defaultAssets;
  const source = options?.source ?? createMockPhotoSource(assets);
  // Defaults to a no-op cache (never reads/writes) rather than the real channel-detected one —
  // PhotoLibraryProvider's own IndexedDB-backed cache uses a fixed DB name shared by every test
  // in the process (fake-indexeddb persists for the process lifetime), so leaving the real one
  // as the default would let one test's cached photos leak into another test's initial render.
  // Pass `cache` explicitly to test caching behavior itself.
  const cache = options?.cache ?? createNoopCache();
  const granted = options?.granted ?? true;
  if (granted) {
    // Mock source starts pristine (matches every other PhotoSource per Bagnik F4) — grant
    // access up front so tests default to the "photos are ready" state without extra async
    // boilerplate. Tests that specifically want the access-prompt state pass `granted: false`.
    void source.requestAccess();
  }
  const result = render(
    // favourites D2: same composition as App() — FavouritesProvider OUTSIDE PhotoLibraryProvider
    // (the library hydrates from it and drives its prune). Tests that star photos should clear
    // `fluxgallery.favourites` in their beforeEach: jsdom's localStorage persists for the whole
    // process, exactly like the fake-indexeddb caveat on the cache below.
    <FavouritesProvider>
      <PhotoLibraryProvider source={source} cache={cache}>
        <ToastProvider>
          <SettingsProvider>{ui}</SettingsProvider>
        </ToastProvider>
      </PhotoLibraryProvider>
    </FavouritesProvider>,
  );
  await act(async () => {
    await flushMicrotasks();
  });
  return result;
}

export { defaultAssets };

/** A stable, larger fixture for grid/virtualization-shaped tests — three months, uneven counts. */
export function buildPhotoFixture(): PhotoAsset[] {
  const months = [
    { year: 2026, month: 7, count: 5, place: 'Minsk' },
    { year: 2026, month: 6, count: 3, place: 'Vilnius' },
    { year: 2026, month: 1, count: 2, place: 'Warsaw' },
  ];
  const assets: PhotoAsset[] = [];
  for (const m of months) {
    for (let i = 0; i < m.count; i++) {
      const day = String((i % 27) + 1).padStart(2, '0');
      assets.push({
        id: `${m.year}-${m.month}-${i}`,
        filename: `IMG_${m.year}${String(m.month).padStart(2, '0')}${day}.jpg`,
        dateTaken: `${m.year}-${String(m.month).padStart(2, '0')}-${day}T10:00:00Z`,
        widthPx: 4000,
        heightPx: 3000,
        isRaw: false,
        isHeic: false,
        isVideo: false,
        place: m.place,
      });
    }
  }
  return assets;
}
