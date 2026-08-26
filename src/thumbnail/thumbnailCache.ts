import type { PhotoSource } from '../photo-source/types';

/**
 * Promise/result cache for tile thumbnails (investigation 2026-08-26-thumbnails-recurrence, fix
 * A.1). Before this module every mounted tile called `source.thumbnail()` on its own: a virtualizer
 * row that remounted mid-scan re-issued the full IO+decode leg, and N tiles of the same photo (or
 * the same photo remounting wave after wave) paid for it N times.
 *
 * Three properties, all deliberate:
 * - **In-flight dedup** — concurrent mounts asking for the same `(source, id, maxDimensionPx)`
 *   attach to one promise; `source.thumbnail()` runs exactly once.
 * - **Resolved-result reuse** — the promise is kept AFTER resolution, so a remount (or a scroll
 *   back) resolves from cache without touching the source again. Decode happens once; each mount
 *   still mints and revokes its OWN object URL from the shared Blob (see useThumbnailUrl.ts).
 * - **Failures are not cached** — a rejected load removes its entry so a later mount retries;
 *   caching a transient IO error would brick a tile until restart.
 *
 * The key includes `maxDimensionPx` because a thumbnail's bytes depend on it — sources may (and
 * the mock contract does) return different images per requested size. The outer WeakMap is keyed
 * by source identity so two libraries/sources can never serve each other's ids, and a discarded
 * source's whole inner map becomes garbage-collectable with it. The inner map is a
 * insertion-ordered LRU over RESOLVED entries only: in-flight entries are never evicted (there are
 * at most as many as visible tiles), while resolved blobs are capped because a long scrolling
 * session over a 50,000-photo library would otherwise accumulate every tile ever seen.
 */

/** Resolved thumbnails kept per source before the oldest is evicted. At ~10-40KB per resized tile
 * this bounds the cache to single-digit megabytes even on the largest reasonable screens. */
const MAX_RESOLVED_ENTRIES = 512;

interface CacheEntry {
  promise: Promise<Blob>;
  /** Flips true once the source promise settles successfully; only settled entries sit in the LRU order list. */
  settled: boolean;
}

const cachesBySource = new WeakMap<PhotoSource, Map<string, CacheEntry>>();

export function getThumbnail(source: PhotoSource, id: string, maxDimensionPx: number): Promise<Blob> {
  let byKey = cachesBySource.get(source);
  if (!byKey) {
    byKey = new Map();
    cachesBySource.set(source, byKey);
  }
  const cache = byKey;
  const key = `${maxDimensionPx}::${id}`;

  const existing = cache.get(key);
  if (existing) {
    // LRU refresh: re-insert so this entry counts as most-recently used.
    cache.delete(key);
    cache.set(key, existing);
    if (!existing.settled) {
      // Re-attach so an in-flight rejection still evicts itself even when a second mount raced in.
      return existing.promise.catch((err: unknown) => {
        cache.delete(key);
        throw err;
      });
    }
    return existing.promise;
  }

  const entry: CacheEntry = {
    promise: source.thumbnail(id, maxDimensionPx),
    settled: false,
  };
  entry.promise.then(
    () => {
      entry.settled = true;
      trimResolved(cache);
    },
    () => {
      cache.delete(key);
    },
  );
  cache.set(key, entry);
  return entry.promise.catch((err: unknown) => {
    cache.delete(key);
    throw err;
  });
}

/** Evicts least-recently-used SETTLED entries past the cap. Callers insert at the Map's tail, so
 * iteration order is least-recently-used first. In-flight entries never enter this list (they are
 * marked settled only on success), so eviction cannot strand a load another mount is waiting on. */
function trimResolved(cache: Map<string, CacheEntry>): void {
  if (cache.size <= MAX_RESOLVED_ENTRIES) return;
  for (const key of cache.keys()) {
    if (cache.size <= MAX_RESOLVED_ENTRIES) break;
    const entry = cache.get(key);
    if (entry?.settled) cache.delete(key);
  }
}
