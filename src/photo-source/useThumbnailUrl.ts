import { useEffect, useState } from 'react';
import type { PhotoSource } from './types';

/**
 * Loads one tile's thumbnail lazily and turns it into an object URL for `<img src>`. Called only
 * by mounted (virtualized) tiles — see src/screens/LibraryScreen.tsx — so a 50,000-photo library
 * (A7, tech-plan.md) never decodes more than what's actually on screen.
 */
export function useThumbnailUrl(source: PhotoSource, id: string, maxDimensionPx: number): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;

    source
      .thumbnail(id, maxDimensionPx)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setUrl(null);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source, id, maxDimensionPx]);

  return url;
}
