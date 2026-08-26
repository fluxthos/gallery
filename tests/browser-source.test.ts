import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { testPhotoSourceContract } from './photo-source-contract';
import type { PhotoSourceContractVariant } from './photo-source-contract';
import { createBrowserSource } from '../src/photo-source/browserSource';
import type { PhotoAsset } from '../src/photo-source/types';

/**
 * Runs the shared PhotoSource contract suite (tests/photo-source-contract.ts) against both real
 * browserSource.ts implementations — architecture-planning's explicit instruction ("Cmok runs
 * this exact same suite against each of the four real implementations as it builds them").
 *
 * Fakes stand in for two browser APIs jsdom does not implement: the File System Access API
 * (`showDirectoryPicker`, `FileSystemDirectoryHandle`) and `<input type=file>`'s native picker
 * dialog (there is no real OS dialog to drive in a test environment — intercepting `.click()` to
 * synchronously populate `.files` and fire `change` is the standard technique for this).
 */

const DB_NAME = 'flux-gallery-browser-source';
const STORE_NAME = 'handles';

/**
 * Resets the persisted-handle store between tests. Uses a `clear()` transaction rather than
 * `indexedDB.deleteDatabase()` — the latter waits on a versionchange handshake that hung
 * indefinitely against fake-indexeddb in this environment whenever a prior connection had done a
 * write (observed directly: every test after the first `saveHandle()` call timed out its
 * beforeEach/afterEach hook at 10s). `clear()` is a plain readwrite transaction with none of that
 * ceremony and reliably fires `oncomplete`.
 */
function resetHandleDb(): Promise<void> {
  return new Promise((resolve, reject) => {
    const openReq = indexedDB.open(DB_NAME, 1);
    openReq.onupgradeneeded = () => {
      if (!openReq.result.objectStoreNames.contains(STORE_NAME)) {
        openReq.result.createObjectStore(STORE_NAME);
      }
    };
    openReq.onsuccess = () => {
      const db = openReq.result;
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to clear handle store'));
      };
    };
    openReq.onerror = () => reject(openReq.error ?? new Error('Failed to open handle DB'));
  });
}

// --- Fake File System Access API (Chromium path) -----------------------------------------------

interface FakeFile {
  name: string;
  content: string;
  lastModified: number;
  /** Optional per-file stall in getFile(), for exercising A9's 200ms time-clause flush. */
  delayMs?: number;
}

function makeFakeDirectoryHandle(files: FakeFile[]) {
  const fileHandles = files.map((f) => ({
    kind: 'file' as const,
    name: f.name,
    getFile: async () => {
      if (f.delayMs) await new Promise((resolve) => setTimeout(resolve, f.delayMs));
      return new File([f.content], f.name, { lastModified: f.lastModified });
    },
  }));

  let permissionState: PermissionState = 'granted';

  const handle = {
    kind: 'directory' as const,
    name: 'fake-library',
    queryPermission: async () => permissionState,
    requestPermission: async () => permissionState,
    async *entries(): AsyncIterableIterator<[string, unknown]> {
      for (const fh of fileHandles) yield [fh.name, fh];
    },
    // Test-only escape hatch to simulate the API's own revoke behaviour (used by the AC18 test).
    __setPermission(state: PermissionState) {
      permissionState = state;
    },
  };
  return handle;
}

describe('PhotoSource contract: browser channel (File System Access API)', () => {
  const knownFile: FakeFile = { name: 'IMG_0001.jpg', content: 'known', lastModified: Date.now() };
  const files: FakeFile[] = [
    knownFile,
    { name: 'IMG_0002.HEIC', content: 'heic', lastModified: Date.now() },
    { name: 'not-a-photo.txt', content: 'skip me', lastModified: Date.now() },
  ];

  // Read at picker-call time so the shared suite's 'empty' fixture variant can reshape the
  // directory a factory-created source will pick (see the runner below).
  let currentPickerFiles: FakeFile[];

  beforeEach(async () => {
    await resetHandleDb();
    currentPickerFiles = files;
    (window as unknown as { showDirectoryPicker: unknown }).showDirectoryPicker = vi
      .fn()
      .mockImplementation(async () => makeFakeDirectoryHandle(currentPickerFiles));
  });

  afterEach(async () => {
    delete (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker;
    await resetHandleDb();
  });

  testPhotoSourceContract('browser channel, File System Access API', (variant: PhotoSourceContractVariant = 'standard') => {
    // The contract suite's 'empty' fixture = a granted folder containing nothing supported.
    // The beforeEach-installed picker mock reads this at call time, so flipping it here shapes
    // the NEXT requestAccess()'s directory.
    currentPickerFiles = variant === 'empty'
      ? [{ name: 'not-a-photo.txt', content: 'skip', lastModified: Date.now() }]
      : files;
    return {
      source: createBrowserSource(),
      knownAssetId: `${knownFile.name}::${knownFile.lastModified}::${knownFile.content.length}`,
      unknownAssetId: 'does-not-exist.jpg::0::0',
    };
  });

  it('A9/AC21: batches a large folder into groups of at most 40 while the walk runs, with the remainder flushed at the end', async () => {
    const manyFiles: FakeFile[] = Array.from({ length: 95 }, (_, i) => ({
      name: `IMG_${String(i + 1).padStart(4, '0')}.jpg`,
      content: 'x',
      lastModified: Date.now(),
    }));
    (window as unknown as { showDirectoryPicker: unknown }).showDirectoryPicker = vi
      .fn()
      .mockResolvedValue(makeFakeDirectoryHandle(manyFiles));

    const source = createBrowserSource();
    await source.requestAccess();
    const batches: PhotoAsset[][] = [];
    const assets = await source.list({ onBatch: (batch) => batches.push(batch) });

    expect(assets.length).toBe(95);
    // More than one batch — delivery happened during the walk, not once at the end.
    expect(batches.length).toBeGreaterThan(1);
    for (const batch of batches) {
      expect(batch.length).toBeGreaterThan(0);
      expect(batch.length).toBeLessThanOrEqual(40); // A9's count threshold (tech-plan.md)
    }
    // The remainder flush completed the delivery: union of batches == final array.
    expect(batches.flat().length).toBe(95);
    expect(new Set(batches.flat().map((a) => a.id))).toEqual(new Set(assets.map((a) => a.id)));
  });

  it('A9/AC21: flushes early on a slow source — the 200ms time clause delivers before the walk finishes', async () => {
    // Four files whose getFile() stalls ~80ms each: the count threshold (40) can never fire with
    // so few assets, so any pre-completion batch can only be the 200ms time clause. Adds land at
    // ~80/160/240/320ms; at ~240ms the elapsed-since-last-flush check fires with three assets
    // buffered — before list() resolves.
    const slowFiles: FakeFile[] = Array.from({ length: 4 }, (_, i) => ({
      name: `SLOW_${i + 1}.jpg`,
      content: 'x',
      lastModified: Date.now(),
      delayMs: 80,
    }));
    (window as unknown as { showDirectoryPicker: unknown }).showDirectoryPicker = vi
      .fn()
      .mockResolvedValue(makeFakeDirectoryHandle(slowFiles));

    const source = createBrowserSource();
    await source.requestAccess();
    const batches: PhotoAsset[][] = [];
    const assets = await source.list({ onBatch: (batch) => batches.push(batch) });

    expect(assets.length).toBe(4);
    expect(batches.length).toBeGreaterThanOrEqual(2);
    // No single batch could have carried everything except a final remainder flush — every batch
    // delivered mid-walk was strictly smaller than the whole library.
    for (const batch of batches.slice(0, -1)) expect(batch.length).toBeLessThan(4);
    expect(new Set(batches.flat().map((a) => a.id))).toEqual(new Set(assets.map((a) => a.id)));
  }, 15000);

  it('filters out non-media files from list()', async () => {
    const source = createBrowserSource();
    await source.requestAccess();
    const assets = await source.list();
    expect(assets.map((a) => a.filename).sort()).toEqual(['IMG_0001.jpg', 'IMG_0002.HEIC']);
  });

  it('classifies HEIC files via isHeic', async () => {
    const source = createBrowserSource();
    await source.requestAccess();
    const assets = await source.list();
    const heic = assets.find((a) => a.filename === 'IMG_0002.HEIC');
    expect(heic?.isHeic).toBe(true);
  });

  it('AC18: within the same session, queryAccess() reflects a just-granted access without re-prompting', async () => {
    const source = createBrowserSource();
    const requested = await source.requestAccess();
    expect(requested.granted).toBe(true);
    const state = await source.queryAccess();
    expect(state.granted).toBe(true);
    const assets = await source.list();
    expect(assets.length).toBeGreaterThan(0);
  });

  it('AC18: re-checks permission and reports not-granted if it has since been revoked', async () => {
    const picker = makeFakeDirectoryHandle(files) as ReturnType<typeof makeFakeDirectoryHandle> & {
      __setPermission: (s: PermissionState) => void;
    };
    (window as unknown as { showDirectoryPicker: unknown }).showDirectoryPicker = vi
      .fn()
      .mockResolvedValue(picker);

    const source = createBrowserSource();
    await source.requestAccess();

    picker.__setPermission('denied');
    const state = await source.queryAccess();
    expect(state.granted).toBe(false);
  });

  // Fix A.3 (investigation 2026-08-26-thumbnails-recurrence): list() used to CLEAR the file
  // handle cache at scan end, so every tile's first thumbnail() re-walked the whole directory
  // per uncached id — an O(folder) walk competing with the running scan (Yaga's pA2 evidence).
  // The walk now banks each media file's handle as it goes and nothing clears them at scan end.
  it('A.3 fix: handles banked during list() serve thumbnail()/read() without a directory re-walk', async () => {
    // Count how many times the fake directory is iterated at all.
    let entriesCalls = 0;
    const handle = makeFakeDirectoryHandle(files);
    const originalEntries = handle.entries.bind(handle);
    Object.defineProperty(handle, 'entries', {
      value: async function* countingEntries() {
        entriesCalls += 1;
        yield* originalEntries();
      },
    });
    (window as unknown as { showDirectoryPicker: unknown }).showDirectoryPicker = vi.fn().mockResolvedValue(handle);

    const source = createBrowserSource();
    await source.requestAccess();

    const assets = await source.list();
    const walksAfterScan = entriesCalls;
    expect(walksAfterScan).toBeGreaterThan(0); // sanity: the scan itself walked once

    // Every discovered asset's thumbnail resolves from the banked cache — zero extra iterations.
    for (const asset of assets) {
      await expect(source.thumbnail(asset.id, 320)).resolves.toBeInstanceOf(Blob);
    }
    expect(entriesCalls).toBe(walksAfterScan);

    // read() shares the same cache.
    await expect(source.read(assets[0].id)).resolves.toBeInstanceOf(Blob);
    expect(entriesCalls).toBe(walksAfterScan);

    // A SECOND full scan still walks (that is its job) but re-banking keeps serving afterwards…
    await source.list({ signal: undefined });
    expect(entriesCalls).toBe(walksAfterScan + 1);
    await expect(source.thumbnail(assets[0].id, 320)).resolves.toBeInstanceOf(Blob);
    expect(entriesCalls).toBe(walksAfterScan + 1);
  });

  // NOT covered above, deliberately: restoring a handle from IndexedDB across a brand-new
  // FileSystemAccessSource instance (simulating an app restart). Real `FileSystemDirectoryHandle`
  // objects are structured-cloneable as a browser-native special case (documented on MDN); a
  // plain-object fake standing in for one is not, so fake-indexeddb correctly rejects storing it
  // — there is no way to simulate this specific round trip faithfully without a real browser.
  // The save/load code path itself (saveHandle/loadHandle in browserSource.ts) is exercised by
  // every test above; only the "does a real browser's structured clone actually preserve a live,
  // callable FileSystemDirectoryHandle" question is untested here. Verify this on a real
  // browser/manual QA pass before relying on it — flagged in this feature's Known gaps rather
  // than silently assumed to work.
});

// --- Fake <input type=file webkitdirectory> (Safari/Firefox path) ------------------------------

describe('PhotoSource contract: browser channel (manual picker fallback)', () => {
  const knownFile = new File(['known'], 'IMG_0001.jpg', { lastModified: Date.now() });
  const files: File[] = [
    knownFile,
    new File(['heic'], 'IMG_0002.HEIC', { lastModified: Date.now() }),
    new File(['skip'], 'not-a-photo.txt', { lastModified: Date.now() }),
  ];
  // The shared suite's 'empty' fixture = a pick containing only non-media files (the source
  // filters them, leaving a legitimately-granted but asset-less library).
  const emptyPick: File[] = [new File(['skip'], 'not-a-photo.txt', { lastModified: Date.now() })];
  let pickerFiles: File[];

  let clickSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // No File System Access API on this path — matches real Safari/Firefox.
    delete (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker;
    pickerFiles = files;
    clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
      this: HTMLInputElement,
    ) {
      Object.defineProperty(this, 'files', { value: pickerFiles, configurable: true });
      this.dispatchEvent(new Event('change'));
    });
  });

  afterEach(() => {
    clickSpy.mockRestore();
  });

  testPhotoSourceContract('browser channel, manual picker fallback', (variant = 'standard') => {
    pickerFiles = variant === 'empty' ? emptyPick : files;
    return {
      source: createBrowserSource(),
      knownAssetId: `${knownFile.name}::${knownFile.lastModified}::${knownFile.size}`,
      unknownAssetId: 'does-not-exist.jpg::0::0',
    };
  });

  it('AC19: queryAccess() always reports canRequest: false — no persistent handle on this path', async () => {
    const source = createBrowserSource();
    expect((await source.queryAccess()).canRequest).toBe(false);
    await source.requestAccess();
    expect((await source.queryAccess()).canRequest).toBe(false);
  });

  it('A9/AC21: chunks a large pick into batches of at most 40 ([40, 40, remainder] for 95 files) — discovery is a single synchronous pass here, so the count threshold governs', async () => {
    pickerFiles = Array.from(
      { length: 95 },
      (_, i) => new File(['x'], `IMG_${String(i + 1).padStart(4, '0')}.jpg`, { lastModified: Date.now() + i }),
    );

    const source = createBrowserSource();
    await source.requestAccess();
    const batches: PhotoAsset[][] = [];
    const assets = await source.list({ onBatch: (batch) => batches.push(batch) });

    expect(assets.length).toBe(95);
    expect(batches.map((b) => b.length)).toEqual([40, 40, 15]);
    expect(new Set(batches.flat().map((a) => a.id))).toEqual(new Set(assets.map((a) => a.id)));
  });
});
