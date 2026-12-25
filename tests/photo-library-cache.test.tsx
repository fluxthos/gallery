import { describe, it, expect } from 'vitest';
import { render, waitFor, act } from '@testing-library/react';
import { PhotoLibraryProvider, usePhotoLibrary } from '../src/photo-source/PhotoLibraryContext';
import { FavouritesProvider } from '../src/favourites/FavouritesContext';
import { createMockPhotoSource } from '../src/photo-source/mockPhotoSource';
import { createIndexedDbCache } from '../src/storage/indexedDbCache';
import type { PhotoAsset, PhotoSource } from '../src/photo-source/types';

// A4's stale-while-revalidate contract: a cache hit paints immediately, then a fresh scan (once
// access is confirmed granted) overwrites it with the authoritative result.
// DEF-1 (investigation 2026-08-25-relaunch-and-thumbnails): the paint is GATED on granted access —
// an ungranted warm start must render the AccessPrompt over an empty library, never the cached
// count beside the prompt.

function asset(id: string, filename: string): PhotoAsset {
  return {
    id,
    filename,
    dateTaken: '2026-07-14T09:00:00Z',
    widthPx: 4000,
    heightPx: 3000,
    isRaw: false,
    isHeic: false,
    isVideo: false,
  };
}

function resetDb(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

describe('PhotoLibraryProvider + metadata cache (A4)', () => {
  it('settles on the fresh scan result, not the stale cached one, once access is confirmed', async () => {
    await resetDb('flux-gallery-metadata-cache');
    const cache = createIndexedDbCache();
    await cache.putAll([asset('stale', 'stale.jpg')]);

    // The live source has already been granted access from a prior session (simulating a warm
    // start) and returns a DIFFERENT set of photos than what's cached — proving the fresh scan,
    // not the cache, wins once it completes.
    const source = createMockPhotoSource([asset('fresh', 'fresh.jpg')]);
    await source.requestAccess();

    let snapshot: PhotoAsset[] | null = null;
    function Probe() {
      snapshot = usePhotoLibrary().photos;
      return null;
    }

    render(
      <FavouritesProvider>
        <PhotoLibraryProvider source={source} cache={cache}>
          <Probe />
        </PhotoLibraryProvider>
      </FavouritesProvider>,
    );

    // The mock source resolves near-instantly (no artificial I/O delay), so the "stale" paint is
    // not reliably observable via polling before the fresh scan overwrites it — that race is the
    // whole point of stale-while-revalidate and isn't a bug. What matters, and is directly
    // proven here, is that the FRESH scan result — not the cache — is what the app settles on.
    await waitFor(() => {
      expect(snapshot?.map((a) => a.id)).toEqual(['fresh']);
    });
  });

  it('writes a successful scan through to the cache for the next launch', async () => {
    await resetDb('flux-gallery-metadata-cache');
    const cache = createIndexedDbCache();
    const source = createMockPhotoSource([asset('a', 'a.jpg'), asset('b', 'b.jpg')]);
    await source.requestAccess();

    function Probe() {
      usePhotoLibrary();
      return null;
    }

    render(
      <FavouritesProvider>
        <PhotoLibraryProvider source={source} cache={cache}>
          <Probe />
        </PhotoLibraryProvider>
      </FavouritesProvider>,
    );

    await waitFor(async () => {
      const cached = await cache.getAll();
      expect(cached.map((a) => a.id).sort()).toEqual(['a', 'b']);
    });
  });
});

// DEF-1 regression coverage (investigation 2026-08-25-relaunch-and-thumbnails): the mount effect
// resolves queryAccess() BEFORE painting cached rows, so the prompt state always renders over an
// empty library and counts never contradict the visible grid.

/** Drains enough microtask hops for queryAccess -> cache.getAll -> setState chains, mirroring
 * tests/testUtils/renderWithLibrary.tsx's helper (kept local so this suite stays self-contained). */
async function flushMicrotasks(hops = 8): Promise<void> {
  for (let i = 0; i < hops; i++) {
    await Promise.resolve();
  }
}

interface ProviderSnapshot {
  photos: PhotoAsset[];
  status: string;
  granted: boolean;
}

function renderProviderWithProbe(source: PhotoSource, cache: ReturnType<typeof createIndexedDbCache>) {
  let snapshot: ProviderSnapshot | null = null;
  function Probe() {
    const lib = usePhotoLibrary();
    snapshot = { photos: lib.photos, status: lib.status, granted: lib.access.granted };
    return null;
  }
  render(
    <FavouritesProvider>
      <PhotoLibraryProvider source={source} cache={cache}>
        <Probe />
      </PhotoLibraryProvider>
    </FavouritesProvider>,
  );
  return () => snapshot;
}

describe('PhotoLibraryProvider cache paint is gated on access (DEF-1)', () => {
  it('does NOT paint cached rows while access is ungranted — prompt renders over an empty library', async () => {
    await resetDb('flux-gallery-metadata-cache');
    const cache = createIndexedDbCache();
    // A warm start whose remembered library exists but whose fs scope lapsed: cache is FULL,
    // access comes back ungranted.
    await cache.putAll([asset('stale-1', 'stale1.jpg'), asset('stale-2', 'stale2.jpg')]);
    const source = createMockPhotoSource([]); // never granted — queryAccess returns {granted:false}

    const getSnapshot = renderProviderWithProbe(source, cache);

    await waitFor(() => expect(getSnapshot()?.granted).toBe(false));
    // Give any (wrong) late paint every opportunity to land before asserting.
    await act(async () => {
      await flushMicrotasks();
    });

    expect(getSnapshot()?.photos).toEqual([]);
    expect(getSnapshot()?.status === 'ready' || getSnapshot()?.status === 'loading').toBe(false);
  });

  it('paints cached rows once access IS granted — before the fresh scan settles (A4, access-gated)', async () => {
    await resetDb('flux-gallery-metadata-cache');
    const cache = createIndexedDbCache();
    await cache.putAll([asset('stale-1', 'stale1.jpg'), asset('stale-2', 'stale2.jpg')]);

    // Granted warm start whose re-scan is held back behind a gate, so the cache paint is
    // observable before the authoritative result overwrites it.
    let releaseScan!: () => void;
    const scanGate = new Promise<void>((resolve) => {
      releaseScan = resolve;
    });
    const base = createMockPhotoSource([asset('fresh-1', 'fresh1.jpg')]);
    await base.requestAccess();
    const source: PhotoSource = {
      ...base,
      list(options) {
        return scanGate.then(() => base.list(options));
      },
    };

    const getSnapshot = renderProviderWithProbe(source, cache);

    // The gated scan means anything painted here can only have come from the cache.
    await waitFor(() => {
      expect(getSnapshot()?.photos.map((a) => a.id).sort()).toEqual(['stale-1', 'stale-2']);
    });
    expect(getSnapshot()?.granted).toBe(true);

    act(() => releaseScan());
    await waitFor(() => {
      expect(getSnapshot()?.photos.map((a) => a.id)).toEqual(['fresh-1']);
    });
  });
});

// Fix A.2 (investigation 2026-08-26-thumbnails-recurrence): scan entry points used to mint their
// own AbortController and never cancel predecessors — Yaga measured nine overlapping list()
// calls racing through one session (runtime.jsonl :191-202), each merging batches into shared
// state long after its result was obsolete. Every entry point now routes through one controller
// ref that aborts the previous scan before starting the next.
describe('PhotoLibraryProvider single scan controller (fix A.2)', () => {
  it('starting a second load aborts the first scan instead of racing it', async () => {
    await resetDb('flux-gallery-metadata-cache');
    const cache = createIndexedDbCache();
    const base = createMockPhotoSource([asset('fresh-1', 'fresh1.jpg')]);
    await base.requestAccess();

    const signals: AbortSignal[] = [];
    let releaseFirstScan!: () => void;
    const firstScanGate = new Promise<void>((resolve) => {
      releaseFirstScan = resolve;
    });
    const source: PhotoSource = {
      ...base,
      list(options) {
        if (options?.signal) signals.push(options.signal);
        // First caller parks on the gate (a slow folder walk); later callers behave normally.
        if (signals.length === 1) return firstScanGate.then(() => base.list(options));
        return base.list(options);
      },
    };

    // Holder object so TypeScript does not narrow the probe's snapshot to `null` (assignments
    // happen inside the component closure, which control-flow analysis cannot see through).
    const libRef: { current: ReturnType<typeof usePhotoLibrary> | null } = { current: null };
    function Probe() {
      libRef.current = usePhotoLibrary();
      return null;
    }
    render(
      <FavouritesProvider>
        <PhotoLibraryProvider source={source} cache={cache}>
          <Probe />
        </PhotoLibraryProvider>
      </FavouritesProvider>,
    );

    // The mount-restore scan starts and parks mid-walk.
    await waitFor(() => expect(signals.length).toBe(1));
    expect(signals[0].aborted).toBe(false);

    // A second entry point (requestAccess — the Sources screen's pick flow) kicks its own scan.
    await act(async () => {
      await libRef.current!.requestAccess();
    });

    // The first scan was aborted BEFORE the second began — exactly one live scan at any time…
    expect(signals[0].aborted).toBe(true);
    expect(signals.length).toBe(2);
    expect(signals[1].aborted).toBe(false);
    // …and the app settles on the SECOND scan's authoritative result with no error state.
    await waitFor(() => {
      expect(libRef.current?.status).toBe('ready');
      expect(libRef.current?.photos.map((a) => a.id)).toEqual(['fresh-1']);
    });
    // Housekeeping: release the parked first scan so nothing dangles past the test. Its result
    // must be ignored (aborted), never painted.
    releaseFirstScan();
    await act(async () => {
      await flushMicrotasks();
    });
    expect(libRef.current?.photos.map((a) => a.id)).toEqual(['fresh-1']);
    expect(libRef.current?.status).toBe('ready');
  });
});
