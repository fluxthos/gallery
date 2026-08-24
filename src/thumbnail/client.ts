import { resizeImage } from './resize';
import type { ThumbnailRequest, ThumbnailResponse } from './worker';

type PendingEntry = { resolve: (blob: Blob) => void; reject: (error: unknown) => void };

let worker: Worker | null = null;
let requestCounter = 0;
const pending = new Map<string, PendingEntry>();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null; // SSR / Vitest-jsdom: no Worker global at all
  if (worker) return worker;

  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (event: MessageEvent<ThumbnailResponse>) => {
    const entry = pending.get(event.data.id);
    if (!entry) return;
    pending.delete(event.data.id);
    if (event.data.error) entry.reject(new Error(event.data.error));
    else entry.resolve(event.data.blob);
  };
  worker.onerror = (event: ErrorEvent) => {
    // A worker-level failure (e.g. the module itself failed to load) isn't attributable to any
    // one pending request — reject everything outstanding rather than hanging callers forever.
    for (const entry of pending.values()) entry.reject(event.error ?? event);
    pending.clear();
  };
  return worker;
}

/**
 * Resizes `source` down to `maxDimensionPx` on its longest edge, off the main thread when a
 * Worker is available (every real browser/webview target) and on the calling thread otherwise
 * (test environments). Same behavioural contract either way: an undecodable source (RAW, an
 * unsupported HEIC variant) resolves with the original bytes rather than rejecting — see
 * resize.ts.
 */
export async function generateThumbnail(source: Blob, maxDimensionPx: number): Promise<Blob> {
  const w = getWorker();
  if (!w) {
    const result = await resizeImage(source, maxDimensionPx);
    return result.blob;
  }

  const id = `thumb-${++requestCounter}`;
  return new Promise<Blob>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    const request: ThumbnailRequest = { id, blob: source, maxDimensionPx };
    w.postMessage(request);
  });
}
