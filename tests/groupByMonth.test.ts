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

  // Fix A.4 (investigation 2026-08-26-thumbnails-recurrence): mid-scan merges used the full
  // newest-first sort, so every newly discovered photo INSERTED at its sorted position and
  // re-keyed the already-painted rows behind it — remounting their tiles and cancelling their
  // in-flight thumbnail loads (~97% of loads cancelled per Yaga's measurement). appendStable
  // keeps arrival order WITHIN a month so new photos append at the end; the authoritative sort
  // applies once the scan settles (flag off).

  it('appendStable: preserves batch-arrival order within a month even against date order', () => {
    const groups = groupPhotosByMonth(
      [
        photo('arrived-1st-oldest', '2026-07-01T09:00:00Z'),
        photo('arrived-2nd-middle', '2026-07-15T09:00:00Z'),
        photo('arrived-3rd-newest', '2026-07-28T09:00:00Z'),
      ],
      { appendStable: true },
    );
    expect(groups[0].photos.map((p) => p.id)).toEqual([
      'arrived-1st-oldest',
      'arrived-2nd-middle',
      'arrived-3rd-newest',
    ]);
  });

  it('appendStable: months themselves still order newest-first (header rows never churn)', () => {
    const groups = groupPhotosByMonth(
      [
        photo('old', '2026-01-01T09:00:00Z'),
        photo('new', '2026-07-28T09:00:00Z'),
        photo('mid', '2026-04-01T09:00:00Z'),
      ],
      { appendStable: true },
    );
    expect(groups.map((g) => g.key)).toEqual(['2026-07', '2026-04', '2026-01']);
  });

  it('appendStable: appends into EXISTING months at the end across successive merges (already-painted rows keep position)', () => {
    const firstMerge = [photo('m1-a', '2026-06-10T09:00:00Z'), photo('m1-b', '2026-06-11T09:00:00Z')];
    const afterSecondMerge = [...firstMerge, photo('m2-late-discovery', '2026-06-28T09:00:00Z'), photo('m2-july', '2026-07-02T09:00:00Z')];
    const before = groupPhotosByMonth(firstMerge, { appendStable: true });
    const after = groupPhotosByMonth(afterSecondMerge, { appendStable: true });
    const juneBefore = before.find((g) => g.key === '2026-06')!.photos.map((p) => p.id);
    const juneAfter = after.find((g) => g.key === '2026-06')!.photos.map((p) => p.id);
    // Every previously-painted June row keeps its exact position; the newcomer appended.
    expect(juneAfter.slice(0, juneBefore.length)).toEqual(juneBefore);
    expect(juneAfter).toContain('m2-late-discovery');
  });

  it('settled mode (default) still sorts newest-first after an append-stable scan', () => {
    const scannedArrivalOrder = [
      photo('arrived-1st-oldest', '2026-07-01T09:00:00Z'),
      photo('arrived-2nd-newest', '2026-07-28T09:00:00Z'),
      photo('arrived-3rd-middle', '2026-07-15T09:00:00Z'),
    ];
    const midScan = groupPhotosByMonth(scannedArrivalOrder, { appendStable: true });
    const settled = groupPhotosByMonth(scannedArrivalOrder);
    expect(midScan[0].photos.map((p) => p.id)).not.toEqual(settled[0].photos.map((p) => p.id));
    expect(settled[0].photos.map((p) => p.id)).toEqual([
      'arrived-2nd-newest',
      'arrived-3rd-middle',
      'arrived-1st-oldest',
    ]);
  });
});
