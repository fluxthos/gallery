import type { PhotoAsset, PhotoListOptions, PhotoSource, PhotoSourcePermissionState, SourceDescriptor } from './types';
import { createBatchFlusher } from './batchFlush';

/**
 * Tauri iOS channel — spec.md's mobile access path via `tauri-plugin-ios-photos`
 * (research-brief.md; re-verified per tech-plan.md A3 and again in this build: the npm package
 * `@gbyte/tauri-plugin-ios-photos` v0.3.0 (published 2025-12-31) exists and matches
 * github.com/Gbyte-Group/tauri-plugin-ios-photos, listed in Tauri's own `awesome-tauri` index).
 *
 * That npm package is not added as a dependency here, deliberately: its exact JS API surface was
 * not independently verified against source in this build (no iOS/Xcode toolchain is available
 * in this sandbox to install and exercise it against a real device or simulator), and depending
 * on an unverified wrapper's shape would be more fragile than the one thing that is guaranteed to
 * work regardless — Tauri's generic `invoke()` bridge against the plugin's Rust-side commands
 * (Photos framework / `PHPickerViewController` underneath, per research-brief.md). The command
 * names below follow this plugin's documented surface at build time and Tauri's own
 * `plugin:<name>|<command>` convention; re-verify against the actual repo
 * (github.com/Gbyte-Group/tauri-plugin-ios-photos) before a real device build — if they've
 * drifted, only this file's three private helper calls need to change.
 *
 * iOS's Photos framework, like Android's MediaStore, already classifies media — no raw
 * filesystem walk here, unlike the desktop/browser channels.
 */

interface PhotosAsset {
  localIdentifier: string;
  filename: string;
  creationDateMs: number;
  pixelWidth: number;
  pixelHeight: number;
  mediaType: 'image' | 'video';
  mediaSubtype?: string;
  durationSeconds?: number;
}

function toPhotoAsset(item: PhotosAsset): PhotoAsset {
  const subtype = (item.mediaSubtype ?? '').toLowerCase();
  return {
    id: item.localIdentifier,
    filename: item.filename,
    dateTaken: new Date(item.creationDateMs).toISOString(),
    widthPx: item.pixelWidth,
    heightPx: item.pixelHeight,
    isRaw: subtype.includes('raw'),
    isHeic: subtype.includes('heif') || subtype.includes('heic') || /\.heic$|\.heif$/i.test(item.filename),
    isVideo: item.mediaType === 'video',
    durationSeconds: item.mediaType === 'video' ? item.durationSeconds : undefined,
  };
}

class TauriIosSource implements PhotoSource {
  readonly channel = 'tauri-ios' as const;

  async requestAccess(): Promise<PhotoSourcePermissionState> {
    const { invoke } = await import('@tauri-apps/api/core');
    // PHPhotoLibrary.requestAuthorization under the hood; the plugin surfaces the resulting
    // PHAuthorizationStatus collapsed to a boolean here (limited-access counts as granted, since
    // the app only ever needs to read what the user has shared, never the whole library by
    // right).
    const granted = await invoke<boolean>('plugin:ios-photos|request_authorization');
    return { granted, canRequest: true };
  }

  async queryAccess(): Promise<PhotoSourcePermissionState> {
    const { invoke } = await import('@tauri-apps/api/core');
    const granted = await invoke<boolean>('plugin:ios-photos|authorization_status');
    return { granted, canRequest: true };
  }

  /** settings-screen D8: the device IS the source on this channel — one whole-library
   * authorization, not a per-folder configuration, so the descriptor is static. */
  async describeSource(): Promise<SourceDescriptor | null> {
    return { name: 'Device photos' };
  }

  async list(options?: PhotoListOptions): Promise<PhotoAsset[]> {
    const { invoke } = await import('@tauri-apps/api/core');
    if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const items = await invoke<PhotosAsset[]>('plugin:ios-photos|fetch_assets').catch(
      (cause: unknown) => {
        throw new Error('Access not granted — call requestAccess() first', { cause });
      },
    );
    // A9 (spec.md AC21): the Photos framework returns the whole fetch in one shot — no staggered
    // walk to flush mid-way. The result still goes through the shared batcher so large libraries
    // arrive in bounded groups under the same policy as the other channels (chunks of 40 flushed
    // during the loop, remainder before return), never one huge callback.
    const batcher = createBatchFlusher(options?.onBatch);
    const assets: PhotoAsset[] = [];
    for (const item of items) {
      const asset = toPhotoAsset(item);
      assets.push(asset);
      batcher.add(asset);
    }
    options?.onProgress?.(assets.length, assets.length);
    batcher.flush();
    return assets;
  }

  async thumbnail(id: string, maxDimensionPx: number): Promise<Blob> {
    const { invoke } = await import('@tauri-apps/api/core');
    // PHImageManager's own thumbnail request — cheaper than pulling the full-resolution asset
    // through the shared JS resize pipeline (A5) just to shrink it back down.
    const bytes = await invoke<number[]>('plugin:ios-photos|request_thumbnail', {
      localIdentifier: id,
      maxDimensionPx,
    }).catch((cause: unknown) => {
      throw new Error(`Unknown asset id: ${id}`, { cause });
    });
    return new Blob([new Uint8Array(bytes)]);
  }

  async read(id: string): Promise<Blob> {
    const { invoke } = await import('@tauri-apps/api/core');
    const bytes = await invoke<number[]>('plugin:ios-photos|request_original', {
      localIdentifier: id,
    }).catch((cause: unknown) => {
      throw new Error(`Unknown asset id: ${id}`, { cause });
    });
    return new Blob([new Uint8Array(bytes)]);
  }
}

export function createTauriIosSource(): PhotoSource {
  return new TauriIosSource();
}
