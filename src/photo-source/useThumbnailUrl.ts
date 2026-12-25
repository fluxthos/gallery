import { useEffect, useState } from 'react';
import type { PhotoSource } from './types';
import { getThumbnail } from '../thumbnail/thumbnailCache';

/**
 * Loads one tile's thumbnail lazily and turns it into an object URL for `<img src>`. Called only
 * by mounted (virtualized) tiles — see src/screens/LibraryScreen.tsx — so a 50,000-photo library
 * (A7, tech-plan.md) never decodes more than what's actually on screen.
 *
 * Since fix A.1 (investigation 2026-08-26-thumbnails-recurrence) the load itself goes through
 * src/thumbnail/thumbnailCache.ts: concurrent mounts share one in-flight promise and resolved
 * results are reused across mounts/remounts, so a virtualizer remount wave no longer re-issues
 * (and re-pays for) the underlying IO+decode. What stays PER MOUNT is the object URL: this effect
 * mints its own URL from the shared Blob and revokes exactly that URL on cleanup — revoking a
 * shared URL here would pull the image out from under every other tile showing the same blob.
 * A mount that unmounts before resolution simply opts out (`cancelled`) without cancelling the
 * shared load its siblings may still be waiting on.
 */
export function useThumbnailUrl(
  source: PhotoSource,
  id: string,
  maxDimensionPx: number,
  /** Called when the load fails; must be stable. */
  onError?: () => void,
): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;

    getThumbnail(source, id, maxDimensionPx)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (cancelled) return;
        setUrl(null);
        onError?.();
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source, id, maxDimensionPx, onError]);

  return url;
}
