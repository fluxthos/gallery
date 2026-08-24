import type { PhotoAsset } from '../photo-source/types';
import type { PhotoMetadataCache } from './types';

/** A4, Tauri channel: `tauri-plugin-sql` (official `tauri-apps` org plugin, sqlite backend) —
 * chosen over raw `rusqlite` per tech-plan.md A4, matching how the desktop photo-source
 * implementation already uses official `@tauri-apps/plugin-*` packages rather than a bespoke
 * layer. One database file, shared across all three Tauri sub-channels (desktop/Android/iOS) —
 * the schema doesn't vary by platform, only which PhotoSource populates it. */
const DB_PATH = 'sqlite:flux-gallery.db';

interface PhotoAssetRow {
  id: string;
  filename: string;
  date_taken: string;
  width_px: number;
  height_px: number;
  is_raw: number;
  is_heic: number;
  is_video: number;
  duration_seconds: number | null;
  place: string | null;
}

function rowToAsset(row: PhotoAssetRow): PhotoAsset {
  return {
    id: row.id,
    filename: row.filename,
    dateTaken: row.date_taken,
    widthPx: row.width_px,
    heightPx: row.height_px,
    isRaw: row.is_raw !== 0,
    isHeic: row.is_heic !== 0,
    isVideo: row.is_video !== 0,
    durationSeconds: row.duration_seconds ?? undefined,
    place: row.place ?? undefined,
  };
}

// Lazily imported (see the other storage/photo-source modules for the same pattern) so
// @tauri-apps/plugin-sql is never touched outside the Tauri channel, and connecting/creating the
// table happens once per session rather than per call.
let dbPromise: Promise<import('@tauri-apps/plugin-sql').default> | null = null;

async function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const { default: Database } = await import('@tauri-apps/plugin-sql');
      const db = await Database.load(DB_PATH);
      await db.execute(`CREATE TABLE IF NOT EXISTS photo_assets (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        date_taken TEXT NOT NULL,
        width_px INTEGER NOT NULL,
        height_px INTEGER NOT NULL,
        is_raw INTEGER NOT NULL,
        is_heic INTEGER NOT NULL,
        is_video INTEGER NOT NULL,
        duration_seconds REAL,
        place TEXT
      )`);
      return db;
    })();
  }
  return dbPromise;
}

export function createSqliteCache(): PhotoMetadataCache {
  return {
    async getAll(): Promise<PhotoAsset[]> {
      const db = await getDb();
      const rows = await db.select<PhotoAssetRow[]>('SELECT * FROM photo_assets');
      return rows.map(rowToAsset);
    },

    async putAll(assets: PhotoAsset[]): Promise<void> {
      const db = await getDb();
      // No transaction API is exposed by this plugin version beyond individual execute() calls;
      // DELETE-then-INSERT keeps the cache a plain mirror of the last successful scan rather
      // than accumulating stale rows for assets that no longer exist (deleted/moved files).
      await db.execute('DELETE FROM photo_assets');
      for (const asset of assets) {
        await db.execute(
          `INSERT INTO photo_assets
            (id, filename, date_taken, width_px, height_px, is_raw, is_heic, is_video, duration_seconds, place)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            asset.id,
            asset.filename,
            asset.dateTaken,
            asset.widthPx,
            asset.heightPx,
            asset.isRaw ? 1 : 0,
            asset.isHeic ? 1 : 0,
            asset.isVideo ? 1 : 0,
            asset.durationSeconds ?? null,
            asset.place ?? null,
          ],
        );
      }
    },

    async clear(): Promise<void> {
      const db = await getDb();
      await db.execute('DELETE FROM photo_assets');
    },
  };
}
