import type { SourceEntry } from './types';
import { isRunningInTauri } from '../lib/isTauri';

/**
 * D6 (settings-screen tech-plan): the SourcesStore — list-shaped persistence for configured
 * photo sources, split by channel because the two channels' payloads demand it:
 *
 * - **Tauri channel: localStorage JSON** (`fluxgallery.sources`) — desktop entries are plain
 *   {id, kind, name, path} records; paths are strings, no structured-clone needs.
 * - **Browser channel: IndexedDB** — a new small database beside the existing ones, because the
 *   shape reserves a `handle` field for FileSystemDirectoryHandle values, which structured-clone
 *   ONLY into IndexedDB (the same constraint that keeps browserSource.ts's own persisted handle
 *   there). Separate DB from both the metadata cache and browserSource's handles store, for the
 *   same isolation reason those two are separate: clearing one must never risk another.
 *
 * v1 semantics live in the UI (at most one entry — AC20), not here: `put` appends/replaces by id
 * and `enforceSingleEntry` is the v1 policy helper the screen applies.
 */

export interface SourcesStore {
  /** All entries, oldest first. Resolves empty when nothing is configured. */
  list(): Promise<SourceEntry[]>;
  /** Inserts or replaces by id (Change = same id, replaced in place — AC17). */
  put(entry: SourceEntry): Promise<void>;
  /** Removes every entry (Forget, while exactly one exists — AC21's whole-store scope). */
  clear(): Promise<void>;
}

const TAURI_STORAGE_KEY = 'fluxgallery.sources';

function isSourceEntry(value: unknown): value is SourceEntry {
  if (value === null || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.addedAt === 'number'
  );
}

/** Tauri channel: JSON array under one namespaced key. Corrupt or half-written payloads resolve
 * as "nothing configured" rather than throwing — the Sources screen then offers onboarding. */
export function createTauriSourcesStore(): SourcesStore {
  return {
    async list(): Promise<SourceEntry[]> {
      try {
        const raw = localStorage.getItem(TAURI_STORAGE_KEY);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        // Oldest first — the same ordering contract as the browser/IndexedDB implementation.
        return parsed
          .filter(isSourceEntry)
          .sort((a, b) => a.addedAt - b.addedAt);
      } catch {
        return [];
      }
    },
    async put(entry: SourceEntry): Promise<void> {
      const entries = await this.list();
      const next = [...entries.filter((existing) => existing.id !== entry.id), entry];
      try {
        localStorage.setItem(TAURI_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage unavailable — this session still works, the configuration just won't be
        // remembered across a restart (same trade as every other localStorage write here).
      }
    },
    async clear(): Promise<void> {
      try {
        localStorage.removeItem(TAURI_STORAGE_KEY);
      } catch {
        // Nothing meaningful to do — an unavailable store is already effectively clear.
      }
    },
  };
}

const BROWSER_DB_NAME = 'flux-gallery-sources';
const BROWSER_STORE_NAME = 'sources';

function openBrowserDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(BROWSER_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(BROWSER_STORE_NAME)) {
        request.result.createObjectStore(BROWSER_STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open sources DB'));
  });
}

function getAllEntries(db: IDBDatabase): Promise<SourceEntry[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BROWSER_STORE_NAME, 'readonly');
    const request = tx.objectStore(BROWSER_STORE_NAME).getAll();
    tx.oncomplete = () => {
      // Oldest first, matching the Tauri channel's ordering.
      const rows = ((request.result ?? []) as SourceEntry[]).slice().sort((a, b) => a.addedAt - b.addedAt);
      resolve(rows.filter(isSourceEntry));
    };
    tx.onerror = () => reject(tx.error ?? new Error('Failed to read sources'));
  });
}

export function createBrowserSourcesStore(): SourcesStore {
  return {
    async list(): Promise<SourceEntry[]> {
      const db = await openBrowserDb().catch(() => null);
      if (!db) return [];
      try {
        return await getAllEntries(db);
      } finally {
        db.close();
      }
    },
    async put(entry: SourceEntry): Promise<void> {
      const db = await openBrowserDb();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(BROWSER_STORE_NAME, 'readwrite');
          tx.objectStore(BROWSER_STORE_NAME).put(entry);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Failed to write source entry'));
        });
      } finally {
        db.close();
      }
    },
    async clear(): Promise<void> {
      const db = await openBrowserDb();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(BROWSER_STORE_NAME, 'readwrite');
          tx.objectStore(BROWSER_STORE_NAME).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Failed to clear sources'));
        });
      } finally {
        db.close();
      }
    },
  };
}

export function getSourcesStore(): SourcesStore {
  return isRunningInTauri() ? createTauriSourcesStore() : createBrowserSourcesStore();
}

/** v1 policy (AC20): at most one entry. The screen calls this before put(); a second source
 * would need the multi-folder feature, so the extra one is refused here rather than silently
 * corrupting the single-row UI. Returns the reconciled list. */
export function enforceSingleEntry(entries: SourceEntry[], incoming: SourceEntry): SourceEntry[] {
  return [incoming, ...entries.filter((existing) => existing.id !== incoming.id)].slice(0, 1);
}

/** A fresh stable id for a newly-added source. crypto.randomUUID exists in every engine this app
 * targets; the fallback only covers exotic old WebViews and never collides in practice. */
export function newSourceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `src-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
