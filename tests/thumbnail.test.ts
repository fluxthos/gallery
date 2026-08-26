import { describe, it, expect, vi, afterEach } from 'vitest';
import { resizeImage } from '../src/thumbnail/resize';
import { generateThumbnail } from '../src/thumbnail/client';

// jsdom has no createImageBitmap/OffscreenCanvas, so most of this file exercises the documented
// fallback path (A5, tech-plan.md): an undecodable source resolves with the original bytes
// rather than throwing. The success path is exercised separately with fakes standing in for the
// browser APIs jsdom does not implement, matching how this same pipeline behaves in a real
// Tauri webview or browser tab (all of which do implement createImageBitmap/OffscreenCanvas).
describe('resizeImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('falls back to the original blob when createImageBitmap is unavailable (this test environment)', async () => {
    const source = new Blob(['fake-photo-bytes'], { type: 'image/jpeg' });
    const result = await resizeImage(source, 220);
    expect(result.blob).toBe(source);
    expect(result.width).toBe(0);
    expect(result.height).toBe(0);
  });

  it('falls back to the original blob when createImageBitmap rejects (corrupt/unsupported bytes)', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('unsupported format')));
    const source = new Blob(['not-really-an-image'], { type: 'image/heic' });
    const result = await resizeImage(source, 220);
    expect(result.blob).toBe(source);
    expect(result.width).toBe(0);
    expect(result.height).toBe(0);
  });

  it('resizes to fit maxDimensionPx on the longest edge when decoding succeeds', async () => {
    const closeSpy = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 4000, height: 3000, close: closeSpy }),
    );
    const resizedBlob = new Blob(['resized'], { type: 'image/jpeg' });
    const drawImage = vi.fn();
    const convertToBlob = vi.fn().mockResolvedValue(resizedBlob);
    class FakeOffscreenCanvas {
      width: number;
      height: number;
      constructor(w: number, h: number) {
        this.width = w;
        this.height = h;
      }
      getContext() {
        return { drawImage };
      }
      convertToBlob(opts: unknown) {
        return convertToBlob(opts);
      }
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);

    const source = new Blob(['original'], { type: 'image/jpeg' });
    const result = await resizeImage(source, 220);

    // 4000x3000 at maxDimension 220 on the longest edge (4000) -> scale 220/4000 = 0.055
    expect(result.width).toBe(220);
    expect(result.height).toBe(165);
    expect(result.blob).toBe(resizedBlob);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 220, 165);
    expect(closeSpy).toHaveBeenCalled();
  });

  it('never upscales a source smaller than maxDimensionPx', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 100, height: 80, close: vi.fn() }),
    );
    class FakeOffscreenCanvas {
      constructor(
        public width: number,
        public height: number,
      ) {}
      getContext() {
        return { drawImage: vi.fn() };
      }
      convertToBlob() {
        return Promise.resolve(new Blob(['x']));
      }
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);

    const result = await resizeImage(new Blob(['x']), 220);
    expect(result.width).toBe(100);
    expect(result.height).toBe(80);
  });
});

describe('generateThumbnail (client)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('falls back to the same-thread resize path when Worker is unavailable (this test environment)', async () => {
    // vitest.setup.ts installs an inert Worker stub on jsdom so the Yaga instrumentation
    // (src/thumbnail/yagaProbes.ts, authorized side-loop) can subclass window.Worker at module
    // load instead of dying on `class extends undefined`. This test's premise is Worker's
    // ABSENCE — withdraw the stub for the duration of the call, exactly how the resizeImage
    // suite above fakes the other browser globals jsdom lacks.
    vi.stubGlobal('Worker', undefined);
    const source = new Blob(['fake-photo-bytes'], { type: 'image/jpeg' });
    const blob = await generateThumbnail(source, 220);
    // No createImageBitmap in jsdom either, so this exercises resizeImage's own fallback too —
    // proving the two modules compose correctly end-to-end, not just in isolation.
    expect(blob).toBe(source);
  });
});
