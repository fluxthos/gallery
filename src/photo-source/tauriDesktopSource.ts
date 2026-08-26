import type { PhotoAsset, PhotoListOptions, PhotoSource, PhotoSourcePermissionState, SourceDescriptor } from './types';
import { createBatchFlusher } from './batchFlush';
import { isSupportedMediaFile, isRawFile, isHeicFile, isVideoFile } from './supportedFormats';

/**
 * Tauri desktop channel (Windows/macOS/Linux) — spec.md's primary access path, research-brief.md
 * "Desktop: `@tauri-apps/plugin-fs` + `@tauri-apps/plugin-dialog` — native folder picker, real
 * filesystem reads, first-party." Both are official `tauri-apps` org plugins (A2/A3,
 * tech-plan.md), unlike the community mobile plugins the other two Tauri channels use.
 *
 * Access model: Tauri v2's dialog plugin auto-extends the fs plugin's runtime scope to whatever
 * path the user picks via `open({ directory: true })` — the cooperative mechanism the two
 * official plugins are designed around, so no separate capability-file entry is needed per
 * library folder (src-tauri/capabilities/default.json still needs the two plugins' base
 * permissions, added in this build — see src-tauri/README.md). This is the one part of this file
 * not independently verified against a running Tauri binary in this sandbox (no GUI/webview
 * available here) — see this feature's Known gaps.
 *
 * Known gap: the picked folder path is persisted to localStorage so queryAccess() can report a
 * prior grant on a warm start, but Tauri's runtime fs scope grant is commonly session-scoped
 * unless the path is also added to a *persisted* scope (`tauri-plugin-persisted-scope` or an
 * equivalent). Until that's added and verified on a real build, a cold app restart may need the
 * user to re-pick even though this adapter reports `granted: true` from the persisted path —
 * flagged here rather than silently assumed to work.
 */

const STORAGE_KEY = 'flux-gallery.tauri-desktop.library-path';

function getStoredPath(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredPath(path: string | null): void {
  try {
    if (path) localStorage.setItem(STORAGE_KEY, path);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable (private mode, quota) — access still works for this session, it just
    // won't be remembered across a restart.
  }
}

function joinPath(dir: string, name: string): string {
  const separator = dir.includes('\\') && !dir.includes('/') ? '\\' : '/';
  return dir.endsWith('/') || dir.endsWith('\\') ? `${dir}${name}` : `${dir}${separator}${name}`;
}

/** Last path segment for display, on either separator (settings-screen D8's row naming). */
function basename(path: string): string {
  const segments = path.split(/[\\/]/).filter(Boolean);
  return segments[segments.length - 1] ?? path;
}

class TauriDesktopSource implements PhotoSource {
  readonly channel = 'tauri-desktop' as const;
  private libraryPath: string | null = getStoredPath();

  async requestAccess(): Promise<PhotoSourcePermissionState> {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const picked = await open({
      directory: true,
      multiple: false,
      title: 'Choose your photo folder',
      recursive: true,
    });
    if (!picked || Array.isArray(picked)) return { granted: false, canRequest: true };
    this.libraryPath = picked;
    setStoredPath(picked);
    return { granted: true, canRequest: true };
  }

  async queryAccess(): Promise<PhotoSourcePermissionState> {
    if (!this.libraryPath) return { granted: false, canRequest: true };
    try {
      const { exists } = await import('@tauri-apps/plugin-fs');
      const stillThere = await exists(this.libraryPath);
      return { granted: stillThere, canRequest: true };
    } catch {
      // Scope for the persisted path was never (re-)granted this session — see this file's
      // "Known gap" doc comment. Report not-granted so the UI re-prompts rather than throwing
      // out of a status check.
      return { granted: false, canRequest: true };
    }
  }

  /** settings-screen D8: names the configured source for the Sources row without the screen
   * reaching into this channel's localStorage key. Null before any pick. */
  async describeSource(): Promise<SourceDescriptor | null> {
    if (!this.libraryPath) return null;
    return { name: basename(this.libraryPath), path: this.libraryPath };
  }

  async list(options?: PhotoListOptions): Promise<PhotoAsset[]> {
    if (!this.libraryPath) throw new Error('Access not granted — call requestAccess() first');
    const { readDir, stat } = await import('@tauri-apps/plugin-fs');
    const assets: PhotoAsset[] = [];
    // A9 (spec.md AC21): deliver discovered assets to the caller in bounded batches while the
    // walk runs, so the grid paints progressively on a large folder. `assets` below remains the
    // complete authoritative array this method resolves with.
    const batcher = createBatchFlusher(options?.onBatch);
    let scanned = 0;

    const walk = async (dir: string, depth: number): Promise<void> => {
      const entries = await readDir(dir);
      for (const entry of entries) {
        if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        const entryPath = joinPath(dir, entry.name);
        if (entry.isDirectory && depth < 3) {
          await walk(entryPath, depth + 1);
          continue;
        }
        if (!entry.isFile || !isSupportedMediaFile(entry.name)) continue;
        const info = await stat(entryPath);
        const asset: PhotoAsset = {
          id: entryPath,
          filename: entry.name,
          dateTaken: (info.mtime ?? new Date()).toISOString(),
          widthPx: 0,
          heightPx: 0,
          isRaw: isRawFile(entry.name),
          isHeic: isHeicFile(entry.name),
          isVideo: isVideoFile(entry.name),
        };
        assets.push(asset);
        batcher.add(asset);
        scanned++;
        options?.onProgress?.(scanned, null);
      }
    };

    await walk(this.libraryPath, 0);
    // A9: remainder flush — anything still buffered when the walk finishes reaches the caller
    // before list() resolves. (An abort throws out of the walk and skips this deliberately.)
    batcher.flush();
    return assets;
  }

  async thumbnail(id: string, maxDimensionPx: number): Promise<Blob> {
    const bytes = await this.readBytes(id);
    const { generateThumbnail } = await import('../thumbnail/client');
    return generateThumbnail(bytes, maxDimensionPx);
  }

  async read(id: string): Promise<Blob> {
    return this.readBytes(id);
  }

  private async readBytes(id: string): Promise<Blob> {
    const { readFile } = await import('@tauri-apps/plugin-fs');
    let bytes: Uint8Array;
    try {
      bytes = await readFile(id);
    } catch {
      throw new Error(`Unknown asset id: ${id}`);
    }
    return new Blob([bytes.buffer as ArrayBuffer]);
  }
}

export function createTauriDesktopSource(): PhotoSource {
  return new TauriDesktopSource();
}
