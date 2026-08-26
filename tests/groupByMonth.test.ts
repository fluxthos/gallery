import { describe, it, expect } from 'vitest';
import { groupPhotosByMonth } from '../src/lib/groupByMonth';
import type { PhotoAsset } from '../src/photo-source/types';

function photo(id: string, dateTaken: string): PhotoAsset {
  return {
    id,
    filename: `${id}.jpg`,
    dateTaken,
    widthPx: 100,
    heightPx: 100,
    isRaw: false,
    isHeic: false,
    isVideo: false,
  };
}

describe('groupPhotosByMonth', () => {
  it('groups photos into one bucket per calendar month', () => {
    const groups = groupPhotosByMonth([
      photo('a', '2026-07-14T09:00:00Z'),
      photo('b', '2026-07-02T09:00:00Z'),
      photo('c', '2026-06-01T09:00:00Z'),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => g.photos.length)).toEqual([2, 1]);
  });

  it('orders months newest first', () => {
    const groups = groupPhotosByMonth([
      photo('a', '2026-01-01T09:00:00Z'),
      photo('b', '2026-07-01T09:00:00Z'),
      photo('c', '2026-04-01T09:00:00Z'),
    ]);
    expect(groups.map((g) => g.key)).toEqual(['2026-07', '2026-04', '2026-01']);
  });

  it('orders photos within a month newest first', () => {
    const groups = groupPhotosByMonth([
      photo('early', '2026-07-01T09:00:00Z'),
      photo('late', '2026-07-28T09:00:00Z'),
    ]);
    expect(groups[0].photos.map((p) => p.id)).toEqual(['late', 'early']);
  });

  it('breaks equal-timestamp ties deterministically by id — order is independent of arrival (batch merge) order (DEF-2)', () => {
    const a = photo('aaa', '2026-07-14T09:00:00Z');
    const b = photo('bbb', '2026-07-14T09:00:00Z');
    const forward = groupPhotosByMonth([b, a]).flatMap((g) => g.photos.map((p) => p.id));
    const backward = groupPhotosByMonth([a, b]).flatMap((g) => g.photos.map((p) => p.id));
    expect(forward).toEqual(backward);
    expect(forward).toEqual(['aaa', 'bbb']);
  });

  it('renders a human-readable label per month', () => {
    const groups = groupPhotosByMonth([photo('a', '2026-07-14T09:00:00Z')]);
    expect(groups[0].label).toBe('July 2026');
  });

  it('returns an empty array for an empty library', () => {
    expect(groupPhotosByMonth([])).toEqual([]);
  });
});
