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

export function groupPhotosByMonth(photos: PhotoAsset[]): MonthGroup[] {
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
    const photosNewestFirst = [...groupPhotos].sort(
      (a, b) => new Date(b.dateTaken).getTime() - new Date(a.dateTaken).getTime(),
    );
    return { key, label, photos: photosNewestFirst };
  });

  groups.sort((a, b) => (a.key < b.key ? 1 : -1));
  return groups;
}
