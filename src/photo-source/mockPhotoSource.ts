import type {
  PhotoAsset,
  PhotoListOptions,
  PhotoSource,
  PhotoSourceChannel,
  PhotoSourcePermissionState,
} from './types';

/**
 * In-memory fake satisfying the PhotoSource contract, for tests only. Not a stand-in for any
 * real channel's actual behaviour (permission dialogs, MediaStore queries, filesystem reads) —
 * those are Cmok's four real implementations, verified against the same contract test suite
 * this file's factory is built to run (see tests/photo-source.contract.test.ts).
 */
export function createMockPhotoSource(
  assets: PhotoAsset[] = defaultAssets,
  channel: PhotoSourceChannel = 'browser',
): PhotoSource {
  let granted = false;

  return {
    channel,
    async requestAccess(): Promise<PhotoSourcePermissionState> {
      granted = true;
      return { granted, canRequest: true };
    },
    async queryAccess(): Promise<PhotoSourcePermissionState> {
      return { granted, canRequest: true };
    },
    async list(options?: PhotoListOptions): Promise<PhotoAsset[]> {
      if (!granted) throw new Error('Access not granted — call requestAccess() first');
      if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      options?.onProgress?.(assets.length, assets.length);
      // No real walk to stagger here — one batch covering every asset satisfies the contract
      // (onBatch's union must equal the final returned array) without inventing fake timing.
      if (assets.length > 0) options?.onBatch?.(assets);
      return assets;
    },
    async thumbnail(id: string, maxDimensionPx: number): Promise<Blob> {
      if (!granted) throw new Error('Access not granted — call requestAccess() first');
      if (!assets.some((a) => a.id === id)) throw new Error(`Unknown asset id: ${id}`);
      return new Blob([`thumbnail:${id}:${maxDimensionPx}`], { type: 'image/jpeg' });
    },
    async read(id: string): Promise<Blob> {
      if (!granted) throw new Error('Access not granted — call requestAccess() first');
      if (!assets.some((a) => a.id === id)) throw new Error(`Unknown asset id: ${id}`);
      return new Blob([`original:${id}`], { type: 'image/jpeg' });
    },
  };
}

export const defaultAssets: PhotoAsset[] = [
  {
    id: 'photo-1',
    filename: 'IMG_0001.HEIC',
    dateTaken: '2026-07-14T09:22:00Z',
    widthPx: 4032,
    heightPx: 3024,
    isRaw: false,
    isHeic: true,
    isVideo: false,
    place: 'Minsk',
  },
  {
    id: 'photo-2',
    filename: 'DSC_0002.NEF',
    dateTaken: '2026-06-01T16:05:00Z',
    widthPx: 6000,
    heightPx: 4000,
    isRaw: true,
    isHeic: false,
    isVideo: false,
    place: 'Vilnius',
  },
  {
    id: 'photo-3',
    filename: 'VID_0003.MP4',
    dateTaken: '2026-06-01T16:10:00Z',
    widthPx: 1920,
    heightPx: 1080,
    isRaw: false,
    isHeic: false,
    isVideo: true,
    durationSeconds: 24,
    place: 'Vilnius',
  },
];
