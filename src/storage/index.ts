import type { PhotoMetadataCache } from './types';
import { createIndexedDbCache } from './indexedDbCache';
import { createSqliteCache } from './sqliteCache';
import { isRunningInTauri } from '../lib/isTauri';

/** A4: SQLite (via tauri-plugin-sql) on the Tauri channel — desktop, Android and iOS all share
 * the same Rust core and database file — IndexedDB on the browser/PWA channel, which has none. */
export function getMetadataCache(): PhotoMetadataCache {
  return isRunningInTauri() ? createSqliteCache() : createIndexedDbCache();
}

export type { PhotoMetadataCache };
