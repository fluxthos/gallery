import type { PhotoAsset, PhotoListOptions, PhotoSource, PhotoSourcePermissionState, SourceDescriptor, TrashOutcome } from './types';
import { createBatchFlusher } from './batchFlush';

/**
 * Android channel: the page runs inside the native WebView shell (android/), which injects
 * `window.FluxShell`. Metadata and actions travel over that bridge (android/bridge.contract.json);
 * media bytes come from same-origin `_media/` URLs the shell serves, never over the bridge.
 */

const CONTRACT_VERSION = 1;
const PAGE_SIZE = 500;

interface ShellBridge {
  postMessage(message: string): void;
  onmessage: ((event: { data: string }) => void) | null;
}

declare global {
  interface Window {
    FluxShell?: ShellBridge;
  }
}

export const getShellBridge = (): ShellBridge | undefined => window.FluxShell;

type Call = <T>(cap: string, args?: Record<string, unknown>) => Promise<T>;

/** One request/reply client per injected bridge object — it has a single `onmessage` slot. */
const clients = new WeakMap<ShellBridge, Call>();

function clientFor(bridge: ShellBridge): Call {
  const existing = clients.get(bridge);
  if (existing) return existing;

  const pending = new Map<string, { resolve: (result: never) => void; reject: (error: Error) => void }>();
  let counter = 0;
  bridge.onmessage = (event) => {
    const reply = JSON.parse(event.data) as { id: string; ok: boolean; result?: never; error?: string };
    const entry = pending.get(reply.id);
    if (!entry) return;
    pending.delete(reply.id);
    if (reply.ok) entry.resolve(reply.result as never);
    else entry.reject(new Error(reply.error ?? 'failed'));
  };
  const call: Call = (cap, args = {}) =>
    new Promise((resolve, reject) => {
      const id = `r${++counter}`;
      pending.set(id, { resolve, reject });
      bridge.postMessage(JSON.stringify({ v: CONTRACT_VERSION, id, cap, args }));
    });
  clients.set(bridge, call);
  return call;
}

interface ShellItem {
  id: string;
  kind: 'image' | 'video';
  name: string;
  dateTaken: string;
  width: number;
  height: number;
  durationSeconds?: number;
}

function toPhotoAsset(item: ShellItem): PhotoAsset {
  const asset: PhotoAsset = {
    id: item.id,
    filename: item.name,
    dateTaken: item.dateTaken,
    widthPx: item.width,
    heightPx: item.height,
    isRaw: /\.(dng|cr2|cr3|nef|arw|orf|rw2|raf)$/i.test(item.name),
    isHeic: /\.(heic|heif)$/i.test(item.name),
    isVideo: item.kind === 'video',
  };
  if (item.durationSeconds != null) asset.durationSeconds = item.durationSeconds;
  return asset;
}

const ACCESS: Record<string, PhotoSourcePermissionState> = {
  all: { granted: true, canRequest: true },
  denied: { granted: false, canRequest: true },
  blocked: { granted: false, canRequest: false, blocked: true },
  'not-asked': { granted: false, canRequest: true, neverAsked: true },
};

const mediaPath = (kind: 'file' | 'thumb', id: string) => `${import.meta.env.BASE_URL}_media/${kind}/${id}`;

async function fetchMedia(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Media request failed: ${response.status}`);
  return response.blob();
}

export function createAndroidShellSource(): PhotoSource {
  const call = clientFor(getShellBridge()!);
  const access = async (cap: 'access' | 'requestAccess') => ACCESS[(await call<{ state: string }>(cap)).state] ?? ACCESS.denied!;

  return {
    channel: 'android-shell',
    requestAccess: () => access('requestAccess'),
    queryAccess: () => access('access'),
    openSettings: async () => {
      await call('openSettings');
    },
    describeSource: async (): Promise<SourceDescriptor> => ({ name: 'Device photos' }),

    async list(options?: PhotoListOptions): Promise<PhotoAsset[]> {
      const throwIfAborted = () => {
        if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      };
      const batcher = createBatchFlusher(options?.onBatch);
      const assets: PhotoAsset[] = [];
      let cursor: string | undefined;
      do {
        throwIfAborted();
        const page = await call<{ items: ShellItem[]; total: number; nextCursor?: string }>('listMedia', {
          limit: PAGE_SIZE,
          cursor,
        });
        throwIfAborted();
        for (const item of page.items) {
          const asset = toPhotoAsset(item);
          assets.push(asset);
          batcher.add(asset);
        }
        batcher.flush();
        options?.onProgress?.(assets.length, page.total);
        cursor = page.nextCursor;
      } while (cursor);
      return assets;
    },

    thumbnail: (id, maxDimensionPx) => fetchMedia(`${mediaPath('thumb', id)}?s=${Math.round(maxDimensionPx)}`),
    read: (id) => fetchMedia(mediaPath('file', id)),
    mediaUrl: (id) => mediaPath('file', id),
    trash: async (id) => (await call<{ outcome: TrashOutcome }>('trash', { id })).outcome,
  };
}
