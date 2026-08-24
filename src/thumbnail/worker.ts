import { resizeImage } from './resize';

export interface ThumbnailRequest {
  id: string;
  blob: Blob;
  maxDimensionPx: number;
}

export interface ThumbnailResponse {
  id: string;
  blob: Blob;
  width: number;
  height: number;
  error?: string;
}

// Locally shadows the ambient `self` for just this module with the minimal worker-scope shape
// this file needs, instead of adding the "webworker" lib to tsconfig.json's project-wide `lib`
// array — that would conflict with the "DOM" lib every other file in this project needs (the two
// declare incompatible globals, e.g. `self`, and TypeScript does not support mixing them in one
// program). This keeps the worker's own message handling fully typed without touching the
// project-wide compiler options.
declare const self: {
  onmessage: ((event: MessageEvent<ThumbnailRequest>) => void) | null;
  postMessage: (message: ThumbnailResponse) => void;
};

self.onmessage = (event: MessageEvent<ThumbnailRequest>) => {
  const { id, blob, maxDimensionPx } = event.data;
  resizeImage(blob, maxDimensionPx)
    .then((result) => {
      self.postMessage({ id, blob: result.blob, width: result.width, height: result.height });
    })
    .catch((err: unknown) => {
      self.postMessage({
        id,
        blob,
        width: 0,
        height: 0,
        error: err instanceof Error ? err.message : String(err),
      });
    });
};
