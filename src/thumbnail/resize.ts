/**
 * The actual pixel-resizing logic, decision A5 (tech-plan.md): a shared JS routine used
 * identically by all four PhotoSource implementations via src/thumbnail/client.ts's Web Worker —
 * chosen over a Rust pipeline specifically because it's the only approach that works uniformly
 * across the browser/PWA channel too, which has no Rust core to decode in.
 *
 * Pulled out as a plain, dependency-free function (no `self`/worker globals) so it is unit
 * testable on its own, and so src/thumbnail/client.ts can call it directly as a same-thread
 * fallback when Worker isn't available (SSR, the Vitest/jsdom test environment).
 */
export interface ThumbnailResult {
  blob: Blob;
  /** 0 when the source could not be decoded (RAW, an engine without HEIC support, or a test
   * environment with no `createImageBitmap`) — the original bytes are returned unresized rather
   * than failing the whole operation; see supportedFormats.ts's isBrowserDecodable(). */
  width: number;
  height: number;
}

const JPEG_QUALITY = 0.82;

export async function resizeImage(source: Blob, maxDimensionPx: number): Promise<ThumbnailResult> {
  if (typeof createImageBitmap !== 'function') {
    return { blob: source, width: 0, height: 0 };
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(source);
  } catch {
    // Undecodable by this engine (RAW, unsupported HEIC variant, corrupt bytes) — degrade to
    // the original bytes rather than throwing; the Library grid still has something to show
    // (the browser's own <img> fallback / format badge covers the rest).
    return { blob: source, width: 0, height: 0 };
  }

  try {
    const scale = Math.min(1, maxDimensionPx / Math.max(bitmap.width, bitmap.height));
    const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

    if (typeof OffscreenCanvas === 'undefined') {
      return { blob: source, width: bitmap.width, height: bitmap.height };
    }
    const canvas = new OffscreenCanvas(targetWidth, targetHeight);
    const ctx = canvas.getContext('2d');
    if (!ctx) return { blob: source, width: bitmap.width, height: bitmap.height };

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: JPEG_QUALITY });
    return { blob, width: targetWidth, height: targetHeight };
  } finally {
    bitmap.close();
  }
}
