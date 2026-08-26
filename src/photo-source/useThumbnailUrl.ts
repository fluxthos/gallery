import { useEffect, useState } from 'react';
import type { PhotoSource } from './types';
import { yagaLog, yagaSample } from '../thumbnail/yagaProbes'; // DEBUG:2026-08-25-relaunch-and-thumbnails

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
    const yagaT0 = Date.now(); const yagaShortId = id.split(/[\\/]/).pop() ?? id; let yagaSettled = false; window.__yagaCounts && window.__yagaCounts.thumbStarted++; const yagaStartLog = yagaSample('p4.start'); if (yagaStartLog) yagaLog('p4.start', { id: yagaShortId }); // DEBUG:2026-08-25-relaunch-and-thumbnails

    source
      .thumbnail(id, maxDimensionPx)
      .then((blob) => {
        yagaSettled = true; window.__yagaCounts && window.__yagaCounts.thumbResolved++; yagaLog('p4.resolved', { id: yagaShortId, ms: Date.now() - yagaT0, bytes: blob.size, alreadyCancelled: cancelled }); // DEBUG:2026-08-25-relaunch-and-thumbnails
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch((yagaErr) => { const err = yagaErr as Error; yagaSettled = true; window.__yagaCounts && window.__yagaCounts.thumbRejected++; yagaLog('p4.rejected', { id: yagaShortId, ms: Date.now() - yagaT0, name: err?.name, message: String(err?.message ?? yagaErr), stack0: String(err?.stack ?? '').split('\n')[0] }); throw yagaErr; }) // DEBUG:2026-08-25-relaunch-and-thumbnails
      .catch(() => {
        if (!cancelled) setUrl(null);
      });

    return () => {
      cancelled = true;
      if (!yagaSettled) { window.__yagaCounts && window.__yagaCounts.thumbCleanupBeforeResolve++; yagaLog('p4.cleanupBeforeResolve', { id: yagaShortId, msInFlight: Date.now() - yagaT0 }); } // DEBUG:2026-08-25-relaunch-and-thumbnails
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source, id, maxDimensionPx]);

  return url;
}
