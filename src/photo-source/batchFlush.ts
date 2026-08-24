import type { PhotoAsset } from './types';

/**
 * tech-plan.md A9's batching policy, as one shared helper every PhotoSource implementation drives
 * during its `list()` walk. Each implementation owns its own flusher *instance* (created fresh per
 * `list()` call, so no state survives between scans) — this module only owns the policy itself so
 * all four channels batch identically.
 */

/** Flush once the buffer holds this many assets… */
export const ON_BATCH_MAX_ASSETS = 40;
/** …or this many milliseconds have passed since the last flush, whichever comes first. */
export const ON_BATCH_FLUSH_INTERVAL_MS = 200;

export interface BatchFlusher {
  /** Record a newly-discovered asset; flushes when either policy threshold is met. */
  add: (asset: PhotoAsset) => void;
  /**
   * Deliver any buffered remainder. Implementations MUST call this once after their walk
   * completes and before `list()` returns, or the last few discovered assets never reach the
   * caller. Not called on abort/error paths — a scan that didn't complete has no authoritative
   * remainder to deliver.
   */
  flush: () => void;
}

/**
 * A9 (spec.md AC21): buffer newly-discovered assets and hand them to the caller's `onBatch` in
 * bounded groups instead of once per single file. Against A7's 50,000-photo target a per-asset
 * callback would mean up to 50,000 context re-renders per scan (`PhotoLibraryContext` re-renders,
 * then LibraryScreen's two `useMemo`s over `photos` recompute); the count threshold bounds that to
 * roughly 1,250 worst case, and the time threshold keeps a small library (or a slow source) from
 * ever waiting on the count to see anything at all.
 *
 * The time clause is checked eagerly at each discovery point rather than via a timer: every `add`
 * compares the clock against the last flush. Delivery latency on a stalled source is therefore
 * bounded by one discovery interval (the next arrival flushes everything held), with none of the
 * timer-lifecycle complexity — clearing pending timers on abort/error paths, fake-timer
 * interactions in tests — a scheduled-flush design would push into every implementation.
 *
 * With no `onBatch` listener both methods are no-ops, so a plain `await source.list()` behaves
 * exactly as before (types.ts's additive-options contract) and no buffer is allocated.
 */
export function createBatchFlusher(onBatch?: (assets: PhotoAsset[]) => void): BatchFlusher {
  let buffer: PhotoAsset[] = [];
  // Initialised at creation, not at first add — so a source whose *first* discovery arrives late
  // (slow stat call, cold MediaStore) still flushes promptly via the time clause.
  let lastFlushMs = Date.now();

  const flush = () => {
    lastFlushMs = Date.now();
    if (!onBatch || buffer.length === 0) return;
    const batch = buffer;
    buffer = [];
    onBatch(batch);
  };

  return {
    add(asset) {
      if (!onBatch) return;
      buffer.push(asset);
      if (
        buffer.length >= ON_BATCH_MAX_ASSETS ||
        Date.now() - lastFlushMs >= ON_BATCH_FLUSH_INTERVAL_MS
      ) {
        flush();
      }
    },
    flush,
  };
}
