import { describe, it, expect, beforeEach } from 'vitest';
import { createIndexedDbCache } from '../src/storage/indexedDbCache';
import { createNoopCache } from '../src/storage/types';
import type { PhotoAsset } from '../src/photo-source/types';

// A4 (tech-plan.md): the metadata cache. Real IndexedDB (via fake-indexeddb, vitest.setup.ts) —
// not mocked — since the whole point of this module is doing IndexedDB storage correctly.

function asset(id: string): PhotoAsset {
  return {
    id,
    filename: `${id}.jpg`,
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

describe('createIndexedDbCache', () => {
  beforeEach(async () => {
    await resetDb('flux-gallery-metadata-cache');
  });

  it('returns an empty array before anything has been cached', async () => {
    const cache = createIndexedDbCache();
    expect(await cache.getAll()).toEqual([]);
  });

  it('putAll() then getAll() round-trips the full PhotoAsset shape', async () => {
    const cache = createIndexedDbCache();
    const assets = [asset('a'), asset('b')];
    await cache.putAll(assets);
    const result = await cache.getAll();
    expect(result.sort((x, y) => x.id.localeCompare(y.id))).toEqual(assets);
  });

  it('putAll() replaces the previous contents rather than appending', async () => {
    const cache = createIndexedDbCache();
    await cache.putAll([asset('old-1'), asset('old-2')]);
    await cache.putAll([asset('new-1')]);
    const result = await cache.getAll();
    expect(result.map((a) => a.id)).toEqual(['new-1']);
  });

  it('clear() empties the cache', async () => {
    const cache = createIndexedDbCache();
    await cache.putAll([asset('a')]);
    await cache.clear();
    expect(await cache.getAll()).toEqual([]);
  });

  it('a second cache instance sees data written by a first (shared persistent store)', async () => {
    const first = createIndexedDbCache();
    await first.putAll([asset('shared')]);
    const second = createIndexedDbCache();
    expect((await second.getAll()).map((a) => a.id)).toEqual(['shared']);
  });
});

describe('createNoopCache', () => {
  it('getAll() always returns an empty array, even after putAll()', async () => {
    const cache = createNoopCache();
    await cache.putAll([asset('a')]);
    expect(await cache.getAll()).toEqual([]);
  });

  it('clear() does not throw', async () => {
    await expect(createNoopCache().clear()).resolves.toBeUndefined();
  });
});
