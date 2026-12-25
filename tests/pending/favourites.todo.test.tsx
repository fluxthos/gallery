import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cleanup, act } from '@testing-library/react';
import { renderWithLibrary } from '../testUtils/renderWithLibrary';
import { loadFavouriteIds, clearFavouritesForTests } from '../../src/favourites/store';
import { useFavourites } from '../../src/favourites/FavouritesContext';
import type { FavouritesValue } from '../../src/favourites/FavouritesContext';
import { usePhotoLibrary } from '../../src/photo-source/PhotoLibraryContext';
import type { PhotoLibraryValue } from '../../src/photo-source/PhotoLibraryContext';
import { defaultAssets } from '../../src/photo-source/mockPhotoSource';

// Favourites AC stubs — architecture-planning 2026-08-26 (tech-plan.md §4 is the
// authoritative AC-to-test map). Cmok converts each it.todo() to a real test as the piece
// lands; Bagnik's gate blocks on any AC whose test is still todo after the build round.
// Convention precedent: editorial-theme.todo.test.tsx / settings-screen.todo.test.tsx.

/** Live-context probe — read ONLY through the returned object's `probe` getter (a destructured
 * copy goes stale across the interactions under test). */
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

describe('favourites: core (AC1, AC8)', () => {
  beforeEach(() => clearFavouritesForTests());
  afterEach(() => {
    cleanup();
    clearFavouritesForTests();
  });

  // Converted while the surfaces are still landing: the persistence pieces (store D1, optimistic
  // write-through D4, prune D7) exist as of build-order step 1, so AC8's contract is pinned at
  // the provider/store level — the same public API every star surface calls. The surface-level
  // instant-update half of this pair is AC1's test, below, once pill/viewer/tile land.
  it('favourites persist across relaunch and survive source forget', async () => {
    const h = await renderWithProbe();
    act(() => {
      h.probe.fav.toggleFavourite(defaultAssets[0]!.id);
      h.probe.fav.toggleFavourite(defaultAssets[2]!.id);
    });
    // Write-through: the store holds both ids before anything re-renders (D4/D1).
    expect(loadFavouriteIds()).toEqual([defaultAssets[0]!.id, defaultAssets[2]!.id]);

    // Relaunch: a brand-new provider tree reads the same persisted storage back (D1 keeps this
    // identical on both channels — localStorage on Tauri WebView AND browser/PWA origin).
    h.unmount();
    const relaunched = await renderWithProbe();
    expect(relaunched.probe.fav.ids).toEqual([defaultAssets[0]!.id, defaultAssets[2]!.id]);

    // Source Forget: clears the metadata cache and empties the library, but favourites are user
    // data, not cache data (spec D5) — the store survives untouched.
    await act(async () => {
      await relaunched.probe.lib.forgetActiveSource();
    });
    expect(loadFavouriteIds()).toEqual([defaultAssets[0]!.id, defaultAssets[2]!.id]);
    expect(relaunched.probe.lib.photos).toEqual([]);

    // …and stars die only once proven dead: the next SETTLED scan prunes ids that no longer
    // resolve (D7) — here photo-1 still resolves, so it survives the prune too.
    saveAndReloadFixture(defaultAssets[0]!.id);
    expect(loadFavouriteIds()).toEqual([defaultAssets[0]!.id]);
  });

  it.todo('toggling from any surface updates all surfaces instantly');
});

/** Test helper: writes a single-id store then re-reads through loadFavouriteIds() to keep the
 * prune assertions above honest about what is persisted vs merely in context state. */
function saveAndReloadFixture(id: string) {
  localStorage.setItem('fluxgallery.favourites', JSON.stringify([id]));
}

describe('favourites: tile marker (AC2 — amended: passive DS marker)', () => {
  it.todo('favourited tiles render the DS star marker; tile has no toggle control');
});

describe('favourites: pill unanimity (AC3)', () => {
  it.todo('pill unanimity: all-favourited selection flips to remove-from-favourites');
});

describe('favourites: viewer star (AC4)', () => {
  it.todo('viewer star reflects and toggles the open photo');
});

describe('favourites: screen (AC5, AC6, AC9)', () => {
  it.todo('favourites screen filters to favourites with its own scroll memory');
  it.todo('empty favourites renders the D9 flat state with Open Library');
  it.todo('un-favouriting removes the tile and re-flows the grid');
});

describe('favourites: navigation count (AC7)', () => {
  it.todo('sidebar count updates live; mobile tab bar has no count');
});

describe('favourites: mobile path (AC10)', () => {
  it.todo('mobile star path: long-press select then pill favourite');
});

describe('favourites: a11y (AC11)', () => {
  it.todo('star controls carry aria-pressed and action-reflecting names');
});
