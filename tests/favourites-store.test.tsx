import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cleanup, act } from '@testing-library/react';
import { renderWithLibrary } from './testUtils/renderWithLibrary';
import {
  loadFavouriteIds,
  saveFavouriteIds,
  clearFavouritesForTests,
} from '../src/favourites/store';
import { useFavourites } from '../src/favourites/FavouritesContext';
import type { FavouritesValue } from '../src/favourites/FavouritesContext';
import { usePhotoLibrary } from '../src/photo-source/PhotoLibraryContext';
import type { PhotoLibraryValue } from '../src/photo-source/PhotoLibraryContext';
import { defaultAssets } from '../src/photo-source/mockPhotoSource';

// Slice-1 coverage for the favourites core (tech-plan.md §6 build order step 1): the localStorage
// store (D1), the provider's optimistic write-through + unanimity rule (D4), PhotoLibraryContext's
// isFavorite hydration (D2) and the settled-scan orphan prune (D7). The AC-named tests in
// tests/pending/favourites.todo.test.tsx stay authoritative for the user-visible surfaces and are
// converted as those land; this file pins the machinery underneath them.

const FAVOURITES_KEY = 'fluxgallery.favourites';

/** Renders a probe inside the full provider stack and hands both contexts back, so tests can drive
 * toggles/prunes/forgets through the same public API the UI uses.
 *
 * Read contexts ONLY through `h.probe.*` — never destructure it into a local. `probe` tracks the
 * LATEST render's context objects (a plain destructure would snapshot whatever was current when
 * renderWithProbe returned, going stale across the very interactions under test). */
async function renderWithProbe() {
  let latest: { fav: FavouritesValue; lib: PhotoLibraryValue } | null = null;
  function Probe() {
    latest = { fav: useFavourites(), lib: usePhotoLibrary() };
    return null;
  }
  const result = await renderWithLibrary(<Probe />);
  if (!latest) throw new Error('probe did not render');
  return { ...result, get probe() { return latest!; } };
}

describe('favourites store (D1: localStorage, ids only, both channels)', () => {
  beforeEach(() => clearFavouritesForTests());
  afterEach(() => {
    cleanup();
    clearFavouritesForTests();
  });

  it('saveFavouriteIds/loadFavouriteIds round-trip', () => {
    expect(loadFavouriteIds()).toEqual([]);
    saveFavouriteIds(['b', 'a']);
    expect(loadFavouriteIds()).toEqual(['b', 'a']);
    expect(JSON.parse(localStorage.getItem(FAVOURITES_KEY)!)).toEqual(['b', 'a']);
  });

  it('corrupt or wrong-shaped storage boots an empty list instead of throwing', () => {
    localStorage.setItem(FAVOURITES_KEY, '{not json');
    expect(loadFavouriteIds()).toEqual([]);
    localStorage.setItem(FAVOURITES_KEY, '{"oops":true}');
    expect(loadFavouriteIds()).toEqual([]);
    localStorage.setItem(FAVOURITES_KEY, '[1,"keep",null]');
    expect(loadFavouriteIds()).toEqual(['keep']);
  });
});

describe('FavouritesProvider: optimistic write-through, unanimity, hydration (D2/D4)', () => {
  beforeEach(() => clearFavouritesForTests());
  afterEach(() => {
    cleanup();
    clearFavouritesForTests();
  });

  it('toggle persists synchronously and a fresh provider mount reads it back (relaunch path, AC8)', async () => {
    const h = await renderWithProbe();
    expect(localStorage.getItem(FAVOURITES_KEY)).toBeNull();
    act(() => {
      h.probe.fav.toggleFavourite(defaultAssets[0]!.id);
    });
    // Write-through, not eventual: the store already holds the id before anything re-renders.
    expect(loadFavouriteIds()).toEqual([defaultAssets[0]!.id]);
    expect(h.probe.fav.count).toBe(1);
    h.unmount();

    // "Relaunch": a brand-new provider tree over the same persisted storage.
    const second = await renderWithProbe();
    expect(second.probe.fav.ids).toEqual([defaultAssets[0]!.id]);
    expect(second.probe.fav.count).toBe(1);
    expect(second.probe.fav.isFavourite(defaultAssets[0]!.id)).toBe(true);
  });

  it('toggling hydrates PhotoAsset.isFavorite on the painted library (D2 single source of truth)', async () => {
    const h = await renderWithProbe();
    // Hydration paints an EXPLICIT boolean on every asset (undefined only before first paint).
    expect(h.probe.lib.photos.map((p) => p.isFavorite)).toEqual([false, false, false]);
    act(() => {
      h.probe.fav.toggleFavourite(defaultAssets[2]!.id); // the video asset — favouritable like any other
    });
    expect(h.probe.lib.photos.find((p) => p.id === defaultAssets[2]!.id)?.isFavorite).toBe(true);
    expect(h.probe.lib.getPhotoById(defaultAssets[2]!.id)?.isFavorite).toBe(true);
    expect(h.probe.lib.photos.find((p) => p.id === defaultAssets[0]!.id)?.isFavorite).toBe(false);
  });

  it('toggleFavourites applies D4 unanimity to a whole selection in one write', async () => {
    const h = await renderWithProbe();
    const [a, b, c] = defaultAssets.map((asset) => asset.id);
    // Selection with NOTHING favourited → action "add all".
    act(() => {
      h.probe.fav.toggleFavourites([b!, c!]);
    });
    expect(loadFavouriteIds()).toEqual([b!, c!]);
    // Mixed selection [a(not), b(yes)] → still "add all" (unanimity not reached).
    act(() => {
      h.probe.fav.toggleFavourites([a!, b!]);
    });
    expect(loadFavouriteIds()).toEqual([b!, c!, a!]);
    // ALL-favourited selection → action flips to "remove all", one press empties it.
    act(() => {
      h.probe.fav.toggleFavourites([a!, b!, c!]);
    });
    expect(loadFavouriteIds()).toEqual([]);
    expect(JSON.parse(localStorage.getItem(FAVOURITES_KEY)!)).toEqual([]);
  });
});

describe('lazy orphan prune (D7: stars die with their ids, only once proven dead)', () => {
  beforeEach(() => clearFavouritesForTests());
  afterEach(() => {
    cleanup();
    clearFavouritesForTests();
  });

  it('ids that no longer resolve are pruned once the scan settles; resolvable ones survive', async () => {
    saveFavouriteIds(['forgotten-id', defaultAssets[0]!.id]);
    const h = await renderWithProbe();
    // renderWithLibrary waits for queryAccess -> list -> ready, so the prune has already run.
    expect(h.probe.lib.status).toBe('ready');
    expect(loadFavouriteIds()).toEqual([defaultAssets[0]!.id]);
    expect(h.probe.fav.count).toBe(1);
  });

  it('forgetActiveSource clears the metadata cache but NOT the favourites store (AC8 survive-forget)', async () => {
    const h = await renderWithProbe();
    act(() => {
      h.probe.fav.toggleFavourite(defaultAssets[0]!.id);
    });
    await act(async () => {
      await h.probe.lib.forgetActiveSource();
    });
    // The store survives Forget untouched (spec D5) — stars die only via the next successful
    // scan's prune, so re-picking the same folder can restore them.
    expect(loadFavouriteIds()).toEqual([defaultAssets[0]!.id]);
    expect(h.probe.fav.count).toBe(1);
  });
});
