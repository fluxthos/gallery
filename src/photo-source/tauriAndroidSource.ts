import type { PhotoAsset, PhotoListOptions, PhotoSource, PhotoSourcePermissionState, SourceDescriptor } from './types';
import { createBatchFlusher } from './batchFlush';

/**
 * Tauri Android channel — spec.md's mobile access path via `tauri-plugin-android-mediastore`
 * (research-brief.md; re-verified maintained per tech-plan.md A3: crates.io v0.2.3,
 * github.com/afeather/tauri-plugin-android-mediastore, releases as recent as Apr/Jun 2026).
 *
 * This plugin ships **no npm-published JS binding** (confirmed via `npm search
 * tauri-plugin-android-mediastore` returning no match during this build) — it is a Rust-only
 * crate exposing its commands through Tauri's generic `invoke()` bridge, the standard mechanism
 * every Tauri plugin supports regardless of whether it also publishes a convenience JS wrapper.
 * The command names below (`plugin:android-mediastore|<command>`) follow Tauri's own naming
 * convention for plugin-scoped commands (`plugin:<plugin-name>|<command>`) and this plugin's
 * documented command surface at the time of this build — **not independently executed against a
 * real device or emulator** (no Android SDK/emulator is available in this build environment).
 * Re-verify the exact command names and response shape against the crate's source
 * (github.com/afeather/tauri-plugin-android-mediastore) before shipping a real device build; if
 * they've drifted, only this file's three private helper functions need to change — the
 * PhotoSource contract this class satisfies stays the same either way.
 *
 * Android's MediaStore already classifies media (there is no raw filesystem walk here, unlike
 * the desktop/browser channels) — the plugin is expected to return MIME type and RAW/HEIC intent
 * that supportedFormats.ts's filename-extension heuristics exist to approximate for the two
 * channels that don't get this for free.
 */

interface MediaStoreAsset {
  id: string;
  displayName: string;
  dateTakenMs: number;
  mimeType: string;
  widthPx?: number;
  heightPx?: number;
  durationMs?: number;
}

function toPhotoAsset(item: MediaStoreAsset): PhotoAsset {
  const mime = item.mimeType.toLowerCase();
  const isVideo = mime.startsWith('video/');
  return {
    id: item.id,
    filename: item.displayName,
    dateTaken: new Date(item.dateTakenMs).toISOString(),
    widthPx: item.widthPx ?? 0,
    heightPx: item.heightPx ?? 0,
    isRaw: mime.includes('raw') || mime === 'image/x-adobe-dng',
    isHeic: mime === 'image/heic' || mime === 'image/heif',
    isVideo,
    durationSeconds: isVideo && item.durationMs ? Math.round(item.durationMs / 1000) : undefined,
  };
}

class TauriAndroidSource implements PhotoSource {
  readonly channel = 'tauri-android' as const;

  async requestAccess(): Promise<PhotoSourcePermissionState> {
    const { invoke } = await import('@tauri-apps/api/core');
    // The plugin auto-requests READ_MEDIA_IMAGES/READ_MEDIA_VIDEO (API 33+) or
    // READ_EXTERNAL_STORAGE (below) per Android version, per research-brief.md.
    const granted = await invoke<boolean>('plugin:android-mediastore|request_permission');
    return { granted, canRequest: true };
  }

  async queryAccess(): Promise<PhotoSourcePermissionState> {
    const { invoke } = await import('@tauri-apps/api/core');
    const granted = await invoke<boolean>('plugin:android-mediastore|has_permission');
    return { granted, canRequest: true };
  }

  /** settings-screen D8: the device IS the source on this channel — there is one whole-device
   * consent, not a per-folder configuration, so the descriptor is static. */
  async describeSource(): Promise<SourceDescriptor | null> {
    return { name: 'Device photos' };
  }

  async list(options?: PhotoListOptions): Promise<PhotoAsset[]> {
    const { invoke } = await import('@tauri-apps/api/core');
    if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const items = await invoke<MediaStoreAsset[]>('plugin:android-mediastore|query_media').catch(
      (cause: unknown) => {
        throw new Error('Access not granted — call requestAccess() first', { cause });
      },
    );
    // A9 (spec.md AC21): MediaStore delivers the whole query in one shot, so there is no
    // staggered walk to flush mid-way — the result is still pushed through the shared batcher so
    // large libraries arrive in bounded groups under the same policy as the other channels
    // (chunks of 40 flushed during the loop, remainder before return), never one huge callback.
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
    // MediaStore exposes a system-generated thumbnail directly — cheaper than reading the full
    // original through the shared JS resize pipeline (A5), and consistent with how the platform
    // itself expects thumbnails to be requested.
    const bytes = await invoke<number[]>('plugin:android-mediastore|get_thumbnail', {
      id,
      maxDimensionPx,
    }).catch((cause: unknown) => {
      throw new Error(`Unknown asset id: ${id}`, { cause });
    });
    return new Blob([new Uint8Array(bytes)]);
  }

  async read(id: string): Promise<Blob> {
    const { invoke } = await import('@tauri-apps/api/core');
    const bytes = await invoke<number[]>('plugin:android-mediastore|read_original', { id }).catch(
      (cause: unknown) => {
        throw new Error(`Unknown asset id: ${id}`, { cause });
      },
    );
    return new Blob([new Uint8Array(bytes)]);
  }
}

export function createTauriAndroidSource(): PhotoSource {
  return new TauriAndroidSource();
}
