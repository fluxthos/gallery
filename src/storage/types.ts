import type { PhotoAsset } from '../photo-source/types';

/**
 * A4 (tech-plan.md): "a local metadata cache (EXIF, dimensions, thumbnail refs) is needed
 * regardless of platform... so repeat launches don't re-scan/re-decode the whole library."
 *
 * Used as a stale-while-revalidate cache, not a source of truth: PhotoLibraryContext.tsx paints
 * whatever's cached immediately on launch (fast, no blank grid while a 50,000-photo folder is
 * being walked — see A7), then still re-scans via the real PhotoSource in the background and
 * overwrites the cache with the fresh result. A cache that were never revalidated would risk
 * showing a permanently stale library — new photos added to the watched folder would never
 * appear — which is worse than the slower-first-paint this design accepts instead.
 */
export interface PhotoMetadataCache {
  getAll(): Promise<PhotoAsset[]>;
  putAll(assets: PhotoAsset[]): Promise<void>;
  clear(): Promise<void>;
}

/** Always empty, never persists — the default for tests (via
 * tests/testUtils/renderWithLibrary.tsx) so test runs stay isolated from each other despite
 * sharing one process-lifetime fake-indexeddb instance. Also a legitimate production fallback
 * value, though production code always has a real getMetadataCache() available. */
export function createNoopCache(): PhotoMetadataCache {
  return {
    async getAll() {
      return [];
    },
    async putAll() {
      // no-op
    },
    async clear() {
      // no-op
    },
  };
}
