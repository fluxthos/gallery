import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { useThumbnailUrl } from '../src/photo-source/useThumbnailUrl';
import { getThumbnail } from '../src/thumbnail/thumbnailCache';
import type { PhotoAsset, PhotoListOptions, PhotoSource } from '../src/photo-source/types';

// Fix A.1 (investigation 2026-08-26-thumbnails-recurrence): every virtualizer remount used to
// issue its own source.thumbnail() call — Yaga measured remount waves cancelling/restarting ~97%
// of in-flight tile loads for the whole scan. The promise/result cache makes concurrent mounts
// share one load and lets remounts reuse the decoded blob; these tests pin that contract at both
// the cache level and through the hook LibraryScreen actually consumes.

/** Counting fake source. Fresh instance per test — the cache keys on source IDENTITY (WeakMap),
 * so a new object here also means a clean cache, keeping suites isolated without reset hooks. */
function makeCountingSource(options?: { latencyMs?: number; failIds?: Set<string> }) {
  const calls: Array<{ id: string; maxDimensionPx: number }> = [];
  const source: PhotoSource = {
    channel: 'browser',
    async requestAccess() {
      return { granted: true, canRequest: true };
    },
    async queryAccess() {
      return { granted: true, canRequest: true };
    },
    async list(_options?: PhotoListOptions): Promise<PhotoAsset[]> {
      return [];
    },
    async thumbnail(id: string, maxDimensionPx: number): Promise<Blob> {
      calls.push({ id, maxDimensionPx });
      if (options?.latencyMs) await new Promise((resolve) => setTimeout(resolve, options.latencyMs));
      if (options?.failIds?.has(id)) throw new Error(`decode failed for ${id}`);
      return new Blob([`thumb:${id}:${maxDimensionPx}`], { type: 'image/jpeg' });
    },
    async read(id: string): Promise<Blob> {
      return new Blob([`original:${id}`], { type: 'image/jpeg' });
    },
  };
  return { source, calls };
}

// jsdom has no blob-URL store; install counting stand-ins so tests can observe the PER-MOUNT
// mint/revoke lifecycle (the part of A.1 that must NOT be shared between mounts).
let mintedUrls: string[];
let revokedUrls: string[];
beforeEach(() => {
  mintedUrls = [];
  revokedUrls = [];
  const urlCtor = URL as unknown as Record<string, unknown>;
  Object.defineProperty(urlCtor, 'createObjectURL', {
    value: (_blob: Blob) => {
      const url = `blob:test-${mintedUrls.length}`;
      mintedUrls.push(url);
      return url;
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(urlCtor, 'revokeObjectURL', {
    value: (url: string) => {
      revokedUrls.push(url);
    },
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  cleanup();
});

describe('getThumbnail cache contract (fix A.1)', () => {
  it('deduplicates concurrent requests for the same asset into ONE source load', async () => {
    const { source, calls } = makeCountingSource({ latencyMs: 20 });
    const [a, b] = [getThumbnail(source, 'x.jpg::1::2', 320), getThumbnail(source, 'x.jpg::1::2', 320)];
    const [blobA, blobB] = await Promise.all([a, b]);
    expect(calls).toHaveLength(1);
    expect(blobA).toBe(blobB); // same shared promise → identical blob
  });

  it('reuses the RESOLVED result on later mounts — decode happens once', async () => {
    const { source, calls } = makeCountingSource();
    const first = await getThumbnail(source, 'y.jpg::1::2', 320);
    const again = await getThumbnail(source, 'y.jpg::1::2', 320);
    expect(calls).toHaveLength(1);
    // The cached promise resolves to the IDENTICAL blob — nothing re-decoded.
    expect(again).toBe(first);
  });

  it('keys on maxDimensionPx — a different size is a different cache entry', async () => {
    const { source, calls } = makeCountingSource();
    await getThumbnail(source, 'z.jpg::1::2', 320);
    await getThumbnail(source, 'z.jpg::1::2', 640);
    expect(calls.map((c) => c.maxDimensionPx)).toEqual([320, 640]);
  });

  it('does not cache failures — a later mount retries the source', async () => {
    const failIds = new Set(['bad.jpg::1::2']);
    const { source, calls } = makeCountingSource({ failIds });
    await expect(getThumbnail(source, 'bad.jpg::1::2', 320)).rejects.toThrow('decode failed');
    // Recovery: once the transient failure clears, the retry goes back to the source…
    failIds.clear();
    await expect(getThumbnail(source, 'bad.jpg::1::2', 320)).resolves.toBeInstanceOf(Blob);
    expect(calls.filter((c) => c.id === 'bad.jpg::1::2')).toHaveLength(2);
  });

  it('evicts least-recently-used RESOLVED entries past the cap (bounded memory over long sessions)', async () => {
    const { source, calls } = makeCountingSource();
    // MAX_RESOLVED_ENTRIES is 512 (src/thumbnail/thumbnailCache.ts) — push 520 through and the
    // eight OLDEST must fall out while everything recent stays warm.
    for (let i = 0; i < 520; i++) {
      await getThumbnail(source, `bulk-${String(i).padStart(3, '0')}.jpg`, 320);
    }
    const callsFor = (id: string) => calls.filter((c) => c.id === id).length;
    expect(callsFor('bulk-000.jpg')).toBe(1);
    // Oldest entry was evicted → this re-load hits the source a second time.
    await getThumbnail(source, 'bulk-000.jpg', 320);
    expect(callsFor('bulk-000.jpg')).toBe(2);
    // Recently-used neighbours survived untouched.
    await getThumbnail(source, 'bulk-519.jpg', 320);
    expect(callsFor('bulk-519.jpg')).toBe(1);
  });
});

describe('useThumbnailUrl over the cache (fix A.1 integration)', () => {
  function Tile({ source, id }: { source: PhotoSource; id: string }) {
    const url = useThumbnailUrl(source, id, 320);
    return <img src={url ?? ''} alt={`tile-${id}`} data-testid="tile" />;
  }

  it('persistent tile does not restart its load across membership-shifting merges (remount waves included)', async () => {
    const { source, calls } = makeCountingSource();

    // First mount: the tile loads normally.
    const first = render(<Tile source={source} id="june-0" />);
    await waitFor(() => expect(screen.getByTestId('tile').getAttribute('src')).toMatch(/^blob:/));
    // A membership-shifting merge re-renders the parent; the tile's element identity survives
    // (same key/position), so its effect must not re-run at all.
    first.rerender(<Tile source={source} id="june-0" />);
    await waitFor(() => expect(screen.getByTestId('tile').getAttribute('src')).toMatch(/^blob:/));
    expect(calls.filter((c) => c.id === 'june-0')).toHaveLength(1);

    // Worst case — the row is unmounted and REMOUNTED entirely (scroll-away + return, or a key
    // churn the upstream fixes did not prevent): the load attaches to the cached blob instead of
    // restarting IO+decode.
    first.unmount();
    render(<Tile source={source} id="june-0" />);
    await waitFor(() => expect(screen.getByTestId('tile').getAttribute('src')).toMatch(/^blob:/));
    expect(calls.filter((c) => c.id === 'june-0')).toHaveLength(1);
  });

  it('each mount mints and revokes its OWN object URL from the shared blob', async () => {
    const { source } = makeCountingSource();
    const first = render(<Tile source={source} id="shared" />);
    await waitFor(() => expect(mintedUrls.length).toBe(1));
    const urlFirstMount = mintedUrls[0];
    first.unmount();
    expect(revokedUrls).toContain(urlFirstMount); // own URL revoked on cleanup…

    render(<Tile source={source} id="shared" />);
    await waitFor(() => expect(mintedUrls.length).toBe(2));
    // …while the SECOND mount got a FRESH URL (revoking a shared URL would blank sibling tiles).
    expect(mintedUrls[1]).not.toBe(urlFirstMount);
    expect(revokedUrls).not.toContain(mintedUrls[1]);
  });
});
