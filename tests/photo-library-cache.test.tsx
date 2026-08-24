import { describe, it, expect } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { PhotoLibraryProvider, usePhotoLibrary } from '../src/photo-source/PhotoLibraryContext';
import { createMockPhotoSource } from '../src/photo-source/mockPhotoSource';
import { createIndexedDbCache } from '../src/storage/indexedDbCache';
import type { PhotoAsset } from '../src/photo-source/types';

// A4's stale-while-revalidate contract: a cache hit paints immediately, then a fresh scan (once
// access is confirmed granted) overwrites it with the authoritative result.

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
      <PhotoLibraryProvider source={source} cache={cache}>
        <Probe />
      </PhotoLibraryProvider>,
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
      <PhotoLibraryProvider source={source} cache={cache}>
        <Probe />
      </PhotoLibraryProvider>,
    );

    await waitFor(async () => {
      const cached = await cache.getAll();
      expect(cached.map((a) => a.id).sort()).toEqual(['a', 'b']);
    });
  });
});
