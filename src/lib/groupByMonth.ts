import type { PhotoAsset } from '../photo-source/types';

/** AC3: "month sections" — photos grouped under sticky month headers, newest month first, newest
 * photo first within a month (matches how every reference photo app orders a library). */
export interface MonthGroup {
  /** Sortable "YYYY-MM" key. */
  key: string;
  /** Rendered header text, e.g. "July 2026". */
  label: string;
  photos: PhotoAsset[];
}

export interface GroupByMonthOptions {
  /**
   * Fix A.4 (investigation 2026-08-26-thumbnails-recurrence; UX decision approved by the
   * coordinator on 2026-08-26): while a scan is RUNNING, keep each month's rows in batch-arrival
   * order — newly discovered photos append to the END of their month instead of being inserted at
   * their sorted position mid-scan. The full newest-first-within-month sort is a pure function of
   * the settled photo set, so every merge that shifted an already-painted photo's position also
   * re-keyed its row (`photos:<month>:<firstId>:<length>`), remounted the tile, and cancelled its
   * in-flight thumbnail load — Yaga measured ~97% of loads cancelled this way for the whole scan.
   * Appending touches only the last partial row of one month, so already-painted rows keep their
   * keys (and their React identity) until the scan settles and the authoritative sort applies.
   * Months themselves stay newest-first in both modes: header rows are keyed by month alone and
   * never churn on photo arrival.
   */
  appendStable?: boolean;
}

export function groupPhotosByMonth(photos: PhotoAsset[], options?: GroupByMonthOptions): MonthGroup[] {
  const byKey = new Map<string, PhotoAsset[]>();
  for (const photo of photos) {
    const date = new Date(photo.dateTaken);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const bucket = byKey.get(key);
    if (bucket) bucket.push(photo);
    else byKey.set(key, [photo]);
  }

  const groups: MonthGroup[] = Array.from(byKey.entries()).map(([key, groupPhotos]) => {
    const [year, month] = key.split('-').map(Number);
    const label = new Date(year, month - 1, 1).toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric',
    });
    if (options?.appendStable) {
      // Mid-scan: keep arrival order untouched — see GroupByMonthOptions.appendStable.
      return { key, label, photos: [...groupPhotos] };
    }
    // Newest first; ties broken by id so the order is a pure function of the photo set. A plain
    // stable sort would preserve Map-insertion (= batch arrival) order for equal timestamps,
    // which varies between scan merges and churns row content that did not actually change
    // (DEF-2 follow-through, investigation 2026-08-25-relaunch-and-thumbnails).
    const photosNewestFirst = [...groupPhotos].sort(
      (a, b) =>
        new Date(b.dateTaken).getTime() - new Date(a.dateTaken).getTime() ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
    return { key, label, photos: photosNewestFirst };
  });

  groups.sort((a, b) => (a.key < b.key ? 1 : -1));
  return groups;
}
