import type { PhotoAsset } from '../photo-source/types';
import type { PhotoMetadataCache } from './types';

/** A4, browser/PWA channel: the metadata cache has no Rust core to use SQLite from, so it's
 * IndexedDB — the same store family browserSource.ts already uses for the persisted directory
 * handle (AC18), but a separate database: a corrupt/cleared metadata cache should never risk the
 * access grant, and vice versa. */
const DB_NAME = 'flux-gallery-metadata-cache';
const STORE_NAME = 'assets';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open metadata cache DB'));
  });
}

export function createIndexedDbCache(): PhotoMetadataCache {
  return {
    async getAll(): Promise<PhotoAsset[]> {
      const db = await openDb();
      try {
        return await new Promise<PhotoAsset[]>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const request = tx.objectStore(STORE_NAME).getAll();
          request.onsuccess = () => resolve((request.result as PhotoAsset[]) ?? []);
          request.onerror = () => reject(request.error ?? new Error('Failed to read metadata cache'));
        });
      } finally {
        db.close();
      }
    },

    async putAll(assets: PhotoAsset[]): Promise<void> {
      const db = await openDb();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.clear();
          for (const asset of assets) store.put(asset);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Failed to write metadata cache'));
        });
      } finally {
        db.close();
      }
    },

    async clear(): Promise<void> {
      const db = await openDb();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Failed to clear metadata cache'));
        });
      } finally {
        db.close();
      }
    },
  };
}
