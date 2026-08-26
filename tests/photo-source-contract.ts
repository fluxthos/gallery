import { describe, it, expect, vi } from 'vitest';
import type { PhotoAsset, PhotoSource } from '../src/photo-source/types';

/** Fixture variants a runner's factory can be asked for. `'standard'` (the default) yields a
 * source whose library has at least one asset; `'empty'` yields a legitimately-granted source
 * whose library contains zero assets (an empty folder / a pick with no supported files / a device
 * with no media) — used by the A9 onBatch empty-library guarantee below. */
export type PhotoSourceContractVariant = 'standard' | 'empty';

export interface PhotoSourceContractFixture {
  source: PhotoSource;
  knownAssetId: string;
  unknownAssetId: string;
}

/**
 * Reusable contract test suite — the behavioural guarantee every PhotoSource implementation
 * must satisfy, regardless of channel. Run against the mock now (see
 * tests/photo-source.contract.test.ts); Cmok should run this same suite against each of the
 * four real implementations (Tauri-desktop, Tauri-Android, Tauri-iOS, Browser) as it builds
 * them, so swapping/adding an implementation is verified the same way every time.
 *
 * IMPORTANT assumption (Bagnik F4, core-photo-library build): every `factory()` call below MUST
 * return a *pristine* source — no prior grant, as if this were the very first launch. The first
 * two tests assert `queryAccess().granted === false` and `list()` rejects before any access call,
 * which is correct for a fresh source but WRONG for `browserSource.ts`'s AC18 path, where a
 * returning visit restores an already-granted directory handle from IndexedDB. When wiring the
 * contract suite against `browserSource.ts`, pass a factory that clears any persisted handle
 * first (or a dedicated "fresh" constructor path) — do not "fix" these two assertions to expect
 * `granted: true`, since that would break the suite's meaning for the other three channels, which
 * are genuinely pristine on every launch until the user acts.
 *
 * The onBatch (A9, spec.md AC21) assertions below were graduated here from a mock-only block in
 * tests/photo-source.contract.test.ts once all four real implementations wired `onBatch`
 * (Cmok's AC21/AC22 build) — exactly the move architecture-planning's addendum prescribed.
 */
export function testPhotoSourceContract(
  label: string,
  factory: (variant?: PhotoSourceContractVariant) => PhotoSourceContractFixture,
) {
  describe(`PhotoSource contract: ${label}`, () => {
    it('reports access as not granted until requestAccess() is called', async () => {
      const { source } = factory();
      const state = await source.queryAccess();
      expect(state.granted).toBe(false);
    });

    it('list() rejects before access is granted', async () => {
      const { source } = factory();
      await expect(source.list()).rejects.toThrow();
    });

    it('list() rejects immediately when called with an already-aborted signal', async () => {
      const { source } = factory();
      await source.requestAccess();
      const controller = new AbortController();
      controller.abort();
      await expect(source.list({ signal: controller.signal })).rejects.toThrow();
    });

    it('list() reports progress via onProgress when provided', async () => {
      const { source } = factory();
      await source.requestAccess();
      const calls: Array<[number, number | null]> = [];
      await source.list({ onProgress: (loaded, total) => calls.push([loaded, total]) });
      expect(calls.length).toBeGreaterThan(0);
    });

    // A9 (spec.md AC21): graduated from the mock-only block that used to live in
    // tests/photo-source.contract.test.ts — these now run against every implementation via this
    // suite's runners, matching how F5's onProgress is covered.

    it('list() delivers assets via onBatch before it resolves, and the union of all batches equals the final array', async () => {
      const { source } = factory();
      await source.requestAccess();
      const batches: PhotoAsset[][] = [];
      const assets = await source.list({ onBatch: (batch) => batches.push(batch) });
      expect(batches.length).toBeGreaterThan(0);
      const batchedIds = new Set(batches.flat().map((a) => a.id));
      const finalIds = new Set(assets.map((a) => a.id));
      expect(batchedIds).toEqual(finalIds);
    });

    it('list() never calls onBatch with more assets in one call than the final result contains', async () => {
      const { source } = factory();
      await source.requestAccess();
      const batches: PhotoAsset[][] = [];
      const assets = await source.list({ onBatch: (batch) => batches.push(batch) });
      for (const batch of batches) expect(batch.length).toBeLessThanOrEqual(assets.length);
    });

    it('list() does not call onBatch at all for an empty library', async () => {
      const { source } = factory('empty');
      await source.requestAccess();
      const batches: PhotoAsset[][] = [];
      await source.list({ onBatch: (batch) => batches.push(batch) });
      expect(batches).toHaveLength(0);
    });

    it('requestAccess() grants access, and queryAccess() reflects it afterwards', async () => {
      const { source } = factory();
      const requested = await source.requestAccess();
      expect(requested.granted).toBe(true);
      const queried = await source.queryAccess();
      expect(queried.granted).toBe(true);
    });

    it('list() returns assets once access is granted', async () => {
      const { source } = factory();
      await source.requestAccess();
      const assets = await source.list();
      expect(Array.isArray(assets)).toBe(true);
      expect(assets.length).toBeGreaterThan(0);
    });

    it('thumbnail() returns a Blob for a known asset id', async () => {
      const { source, knownAssetId } = factory();
      await source.requestAccess();
      // vitest.setup.ts gives jsdom an inert Worker stub (so Yaga's authorized instrumentation
      // can subclass window.Worker at module load). The browser channel's thumbnail() routes
      // through src/thumbnail/client.ts, whose documented test-environment path requires
      // Worker's ABSENCE — withdraw the stub for this call, as tests/thumbnail.test.ts does.
      vi.stubGlobal('Worker', undefined);
      const blob = await source.thumbnail(knownAssetId, 220);
      expect(blob).toBeInstanceOf(Blob);
    });

    it('thumbnail() rejects for an unknown asset id', async () => {
      const { source, unknownAssetId } = factory();
      await source.requestAccess();
      await expect(source.thumbnail(unknownAssetId, 220)).rejects.toThrow();
    });

    it('read() returns a Blob for a known asset id', async () => {
      const { source, knownAssetId } = factory();
      await source.requestAccess();
      const blob = await source.read(knownAssetId);
      expect(blob).toBeInstanceOf(Blob);
    });

    it('read() rejects for an unknown asset id', async () => {
      const { source, unknownAssetId } = factory();
      await source.requestAccess();
      await expect(source.read(unknownAssetId)).rejects.toThrow();
    });

    it('exposes a channel identifier', async () => {
      const { source } = factory();
      expect(['tauri-desktop', 'tauri-android', 'tauri-ios', 'browser']).toContain(source.channel);
    });
  });
}
