import type { PhotoAsset, PhotoListOptions, PhotoSource, PhotoSourcePermissionState, SourceDescriptor } from './types';
import { createBatchFlusher } from './batchFlush';
import { isSupportedMediaFile, isRawFile, isHeicFile, isVideoFile } from './supportedFormats';

/**
 * The PWA channel's photo source (spec.md AC18-AC19; research-brief.md "Recommended approach").
 *
 * Two access paths, chosen at construction time (not per-call — a channel doesn't change mid
 * session):
 * - Chromium desktop/Android: File System Access API (`showDirectoryPicker`). A granted
 *   `FileSystemDirectoryHandle` is persisted in IndexedDB so a returning visit can re-check
 *   permission (`queryPermission`/`requestPermission`) instead of re-prompting for a fresh pick
 *   every time (AC18).
 * - Safari (desktop + iOS) and Firefox: no File System Access API at all (verified in
 *   research-brief.md against caniuse.com/testmuai.com) — falls back to a one-shot
 *   `<input type="file" multiple webkitdirectory>` picker. There is no persistent handle on this
 *   path; the caller re-picks every session, and the empty-state/access copy must say so plainly
 *   rather than as an error (AC19) — see src/screens/LibraryScreen.tsx's access prompt copy.
 *
 * Bagnik F4 (core-photo-library build): the shared contract-test suite
 * (tests/photo-source-contract.ts) assumes a pristine source with no prior grant. Do not run it
 * against a factory that restores a persisted handle — clear IndexedDB first, or use a fresh
 * `createBrowserSource()` call, which starts pristine by construction (the persisted-handle
 * restore only happens inside queryAccess()/list(), never in the constructor).
 *
 * The File System Access API (`showDirectoryPicker`, `queryPermission`/`requestPermission`,
 * `FileSystemDirectoryHandle.entries()`) is not yet part of TypeScript's bundled lib.dom.d.ts —
 * these small extension types fill exactly the gap, rather than casting `as unknown as` inline
 * at every call site.
 */
interface PermissionQueryable {
  queryPermission(options: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  requestPermission(options: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
}
interface IterableDirectoryHandle extends FileSystemDirectoryHandle {
  entries(): AsyncIterableIterator<[string, FileSystemHandle]>;
}
type WicgDirectoryHandle = FileSystemDirectoryHandle & PermissionQueryable & IterableDirectoryHandle;
interface DirectoryPickerWindow {
  showDirectoryPicker(options?: { id?: string; mode?: 'read' | 'readwrite' }): Promise<FileSystemDirectoryHandle>;
}

const DB_NAME = 'flux-gallery-browser-source';
const STORE_NAME = 'handles';
const HANDLE_KEY = 'library-directory';
/** Directory recursion depth for both listing and single-file lookup — covers common layouts
 * like "Camera/2026/06/IMG_0001.jpg" without an unbounded, possibly very slow full-tree walk. */
const MAX_WALK_DEPTH = 3;

function supportsFileSystemAccess(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function saveHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openHandleDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(handle, HANDLE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to persist directory handle'));
  });
  db.close();
}

async function loadHandle(): Promise<WicgDirectoryHandle | null> {
  const db = await openHandleDb();
  const handle = await new Promise<WicgDirectoryHandle | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(HANDLE_KEY);
    req.onsuccess = () => resolve((req.result as WicgDirectoryHandle | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to read persisted directory handle'));
  });
  db.close();
  return handle;
}

function assetIdFor(filename: string, file: File): string {
  return `${filename}::${file.lastModified}::${file.size}`;
}

function assetFromFile(filename: string, file: File): PhotoAsset {
  return {
    id: assetIdFor(filename, file),
    filename,
    dateTaken: new Date(file.lastModified).toISOString(),
    widthPx: 0,
    heightPx: 0,
    isRaw: isRawFile(filename),
    isHeic: isHeicFile(filename),
    isVideo: isVideoFile(filename),
  };
}

async function walkForAssets(
  dir: WicgDirectoryHandle,
  depth: number,
  options: PhotoListOptions | undefined,
  scannedRef: { count: number },
  out: PhotoAsset[],
  batcher: ReturnType<typeof createBatchFlusher>,
  fileHandleCache: Map<string, FileSystemFileHandle>,
): Promise<void> {
  for await (const [name, entry] of dir.entries()) {
    if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (entry.kind === 'directory' && depth < MAX_WALK_DEPTH) {
      await walkForAssets(entry as WicgDirectoryHandle, depth + 1, options, scannedRef, out, batcher, fileHandleCache);
      continue;
    }
    if (entry.kind !== 'file' || !isSupportedMediaFile(name)) continue;
    const fileHandle = entry as FileSystemFileHandle;
    // Fix A.3 (investigation 2026-08-26-thumbnails-recurrence): the handle is in hand during the
    // walk — bank it so later thumbnail()/read() calls resolve from this map instead of re-walking
    // the whole tree per uncached id (Yaga measured that per-id O(folder) walk competing with the
    // running scan was a primary aggravator). Keys match resolveFileHandle()'s derivation: the
    // bare filename, which is also asset ids' first `::`-separated segment.
    fileHandleCache.set(name, fileHandle);
    const file = await fileHandle.getFile();
    const asset = assetFromFile(name, file);
    out.push(asset);
    // A9 (spec.md AC21): progressive delivery while the walk runs — see batchFlush.ts.
    batcher.add(asset);
    scannedRef.count++;
    options?.onProgress?.(scannedRef.count, null);
  }
}

async function findFileHandle(
  dir: WicgDirectoryHandle,
  filename: string,
  depth: number,
): Promise<FileSystemFileHandle | null> {
  for await (const [name, entry] of dir.entries()) {
    if (entry.kind === 'file' && name === filename) return entry as FileSystemFileHandle;
    if (entry.kind === 'directory' && depth < MAX_WALK_DEPTH) {
      const found = await findFileHandle(entry as WicgDirectoryHandle, filename, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

class FileSystemAccessSource implements PhotoSource {
  readonly channel = 'browser' as const;
  private handle: WicgDirectoryHandle | null = null;
  private fileHandleCache = new Map<string, FileSystemFileHandle>();

  async requestAccess(): Promise<PhotoSourcePermissionState> {
    let handle: FileSystemDirectoryHandle;
    try {
      handle = await (window as unknown as DirectoryPickerWindow).showDirectoryPicker({
        id: 'flux-gallery-library',
        mode: 'read',
      });
    } catch {
      // User cancelled the picker, or the browser refused (no user gesture, etc).
      return { granted: false, canRequest: true };
    }
    this.handle = handle as WicgDirectoryHandle;
    // Fix A.3: the cached file handles belong to the PREVIOUS directory (same-named files under a
    // different folder are different files) — drop them whenever a fresh pick replaces the root.
    // The cache is intentionally NOT cleared at scan end any more: within one granted directory,
    // FileSystemFileHandles stay valid across rescans, and keeping them is exactly what stops the
    // per-id re-walk from competing with the running scan.
    this.fileHandleCache.clear();
    // A persistence failure (quota, private browsing, IndexedDB disabled) must not undo a grant
    // the user already made — this session still works, it just won't be remembered for the
    // next one, which is strictly better than reporting a successful pick as a denial.
    await saveHandle(handle).catch(() => {});
    return { granted: true, canRequest: true };
  }

  async queryAccess(): Promise<PhotoSourcePermissionState> {
    if (this.handle) {
      const permission = await this.handle.queryPermission({ mode: 'read' });
      return { granted: permission === 'granted', canRequest: true };
    }
    // AC18: a returning visit restores a persisted handle and re-checks permission rather than
    // re-prompting for a fresh folder pick.
    const persisted = await loadHandle().catch(() => null);
    if (!persisted) return { granted: false, canRequest: true };
    const permission = await persisted.queryPermission({ mode: 'read' });
    if (permission === 'granted') {
      this.handle = persisted;
      return { granted: true, canRequest: true };
    }
    // Permission lapsed (the API lets the user revoke it out of band, e.g. via browser site
    // settings) — offer a silent re-request rather than treating this as a first-ever pick.
    const reRequested = await persisted.requestPermission({ mode: 'read' });
    if (reRequested === 'granted') {
      this.handle = persisted;
      return { granted: true, canRequest: true };
    }
    return { granted: false, canRequest: true };
  }

  /** settings-screen D8: the directory handle carries its own display name; null before any
   * successful pick. A persisted-but-lapsed handle still NAMES the configured source (the
   * Sources screen's "Folder not found" row needs a real name) — but this method never restores
   * it into active use: naming must never pop a permission dialog, and queryAccess() keeps its
   * own silent re-grant path. */
  async describeSource(): Promise<SourceDescriptor | null> {
    if (this.handle) return { name: this.handle.name };
    const persisted = await loadHandle().catch(() => null);
    return persisted ? { name: persisted.name } : null;
  }

  async list(options?: PhotoListOptions): Promise<PhotoAsset[]> {
    if (!this.handle) throw new Error('Access not granted — call requestAccess() first');
    const assets: PhotoAsset[] = [];
    // A9 (spec.md AC21): batched delivery during the walk; `assets` stays the complete
    // authoritative array this method resolves with.
    const batcher = createBatchFlusher(options?.onBatch);
    await walkForAssets(this.handle, 0, options, { count: 0 }, assets, batcher, this.fileHandleCache);
    // A9 remainder flush (skipped on abort — the walk throws past this line in that case).
    batcher.flush();
    // Fix A.3: no cache clear here — scan-end clearing used to throw away every handle the walk
    // had just banked, guaranteeing each tile's first thumbnail() re-walked the tree mid-scan.
    return assets;
  }

  private async resolveFileHandle(id: string): Promise<FileSystemFileHandle> {
    if (!this.handle) throw new Error('Access not granted');
    const filename = id.split('::')[0];
    const cached = this.fileHandleCache.get(filename);
    if (cached) return cached;
    const found = await findFileHandle(this.handle, filename, 0);
    if (!found) throw new Error(`Unknown asset id: ${id}`);
    this.fileHandleCache.set(filename, found);
    return found;
  }

  async thumbnail(id: string, maxDimensionPx: number): Promise<Blob> {
    const fileHandle = await this.resolveFileHandle(id);
    const file = await fileHandle.getFile();
    const { generateThumbnail } = await import('../thumbnail/client');
    return generateThumbnail(file, maxDimensionPx);
  }

  async read(id: string): Promise<Blob> {
    const fileHandle = await this.resolveFileHandle(id);
    return fileHandle.getFile();
  }
}

/**
 * AC19: Safari/Firefox fallback. `<input type="file" multiple webkitdirectory>` is triggered
 * programmatically per requestAccess() call; the selected FileList lives only in memory for the
 * session (no persistent handle, no IndexedDB entry) — queryAccess() therefore always reports
 * `canRequest: false`, signalling to the UI that re-prompting (not a silent restore) is the only
 * path, per AC19's "choose your photos each time you visit" copy register.
 */
class ManualPickerSource implements PhotoSource {
  readonly channel = 'browser' as const;
  private files: File[] = [];
  private granted = false;

  async requestAccess(): Promise<PhotoSourcePermissionState> {
    const files = await new Promise<File[]>((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.multiple = true;
      // webkitdirectory is non-standard but supported by every engine that lacks File System
      // Access — exactly the set this fallback targets.
      (input as unknown as { webkitdirectory: boolean }).webkitdirectory = true;
      input.style.display = 'none';
      const finish = () => {
        resolve(input.files ? Array.from(input.files) : []);
        input.remove();
      };
      input.addEventListener('change', finish);
      // 'cancel' fires on modern engines when the user dismisses the dialog without choosing —
      // without it this promise would hang forever on a cancelled pick.
      input.addEventListener('cancel', finish);
      document.body.appendChild(input);
      input.click();
    });
    this.files = files.filter((f) => isSupportedMediaFile(f.name));
    // A user who completes the picker — even over a folder with nothing supported in it — has
    // granted access; an empty result is an empty-state concern for the UI, not an access denial.
    this.granted = true;
    return { granted: this.granted, canRequest: false };
  }

  async queryAccess(): Promise<PhotoSourcePermissionState> {
    return { granted: this.granted, canRequest: false };
  }

  /** settings-screen D8: a manual pick exists only within the session that made it — null on
   * every fresh visit (AC19's re-select-each-session register). */
  async describeSource(): Promise<SourceDescriptor | null> {
    return this.granted ? { name: 'Chosen photos' } : null;
  }

  async list(options?: PhotoListOptions): Promise<PhotoAsset[]> {
    if (!this.granted) throw new Error('Access not granted — call requestAccess() first');
    // A9 (spec.md AC21): same batching policy as the other three implementations. Discovery here
    // is a single synchronous pass (the FileList already exists in memory), so the count
    // threshold governs and large picks still arrive in bounded groups rather than one huge batch.
    const batcher = createBatchFlusher(options?.onBatch);
    const assets: PhotoAsset[] = [];
    this.files.forEach((file, index) => {
      if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const asset = assetFromFile(file.name, file);
      assets.push(asset);
      batcher.add(asset);
      options?.onProgress?.(index + 1, this.files.length);
    });
    batcher.flush();
    return assets;
  }

  private resolveFile(id: string): File {
    const filename = id.split('::')[0];
    const file = this.files.find((f) => f.name === filename);
    if (!file) throw new Error(`Unknown asset id: ${id}`);
    return file;
  }

  async thumbnail(id: string, maxDimensionPx: number): Promise<Blob> {
    const file = this.resolveFile(id);
    const { generateThumbnail } = await import('../thumbnail/client');
    return generateThumbnail(file, maxDimensionPx);
  }

  async read(id: string): Promise<Blob> {
    return this.resolveFile(id);
  }
}

export function createBrowserSource(): PhotoSource {
  return supportsFileSystemAccess() ? new FileSystemAccessSource() : new ManualPickerSource();
}
