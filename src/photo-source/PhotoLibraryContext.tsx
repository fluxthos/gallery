import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { PhotoAsset, PhotoSource, PhotoSourcePermissionState } from './types';
import { getPhotoSource } from './index';
import { getMetadataCache } from '../storage';
import type { PhotoMetadataCache } from '../storage/types';
// ===== BEGIN Yaga probe p2 helper (investigation 2026-08-25-relaunch-and-thumbnails; strip via debug-strip.sh) ===== // DEBUG:2026-08-25-relaunch-and-thumbnails
function yagaLog(probe: string, data: Record<string, unknown>): void { const line = JSON.stringify({ probe, ...data, t: Date.now() }); try { console.log(`[YAGA] ${line}`); } catch { /* noop */ } try { void fetch('http://127.0.0.1:60141/log', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ msg: line }) }).catch(() => {}); } catch { /* noop */ } } // DEBUG:2026-08-25-relaunch-and-thumbnails
// ===== END Yaga probe p2 helper ===== // DEBUG:2026-08-25-relaunch-and-thumbnails

export type PhotoLibraryStatus = 'idle' | 'requesting' | 'loading' | 'ready' | 'error';

export interface PhotoLibraryValue {
  source: PhotoSource;
  access: PhotoSourcePermissionState;
  photos: PhotoAsset[];
  status: PhotoLibraryStatus;
  error: string | null;
  /** How many assets have been enumerated so far while status === 'loading' (F5's onProgress). */
  loadedCount: number;
  requestAccess: () => Promise<void>;
  getPhotoById: (id: string) => PhotoAsset | undefined;
}

const PhotoLibraryContext = createContext<PhotoLibraryValue | null>(null);

export interface PhotoLibraryProviderProps {
  children: ReactNode;
  /** Overrides the channel-detected source (src/photo-source/index.ts's getPhotoSource()) — used
   * by tests to inject a deterministic mock/fake PhotoSource instead of whatever channel the test
   * runner's jsdom environment would otherwise resolve to. Production code never passes this. */
  source?: PhotoSource;
  /** Overrides the channel-detected metadata cache (src/storage's getMetadataCache(), A4) — used
   * by tests for the same reason as `source`, and defaulted to a no-op cache by
   * tests/testUtils/renderWithLibrary.tsx so test runs stay isolated despite sharing one
   * process-lifetime fake-indexeddb instance. Production code never passes this. */
  cache?: PhotoMetadataCache;
}

export function PhotoLibraryProvider({ children, source: sourceOverride, cache: cacheOverride }: PhotoLibraryProviderProps) {
  // useState's lazy initializer runs exactly once, giving stable instances for the provider's
  // lifetime without the nullable-ref dance useMemo/useRef would need here.
  const [source] = useState<PhotoSource>(() => sourceOverride ?? getPhotoSource());
  const [cache] = useState<PhotoMetadataCache>(() => cacheOverride ?? getMetadataCache());

  const [access, setAccess] = useState<PhotoSourcePermissionState>({ granted: false, canRequest: true });
  const [photos, setPhotosState] = useState<PhotoAsset[]>([]);
  const [status, setStatus] = useState<PhotoLibraryStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [loadedCount, setLoadedCount] = useState(0);

  // A9 (spec.md AC21): a synchronous mirror of `photos`, updated at every write. load()'s batch
  // merge needs to know exactly what is on screen when a scan starts (the stale-while-revalidate
  // cache paint included) without adding `photos` to useCallback deps or seeding from a
  // potentially-stale functional-updater closure — and without side-effectful updater functions,
  // which this app's StrictMode double-invocation would punish.
  const photosRef = useRef<PhotoAsset[]>([]);
  const setPhotos = useCallback((next: PhotoAsset[]) => {
    photosRef.current = next;
    setPhotosState(next);
  }, []);

  const load = useCallback(
    async (controller: AbortController) => {
      setStatus('loading');
      setLoadedCount(0);
      // A9: seed the merge pool from whatever the UI holds right now (cache-painted entries on a
      // warm start, the previous scan's results on a re-scan). Incoming batches UPDATE matching
      // ids in place instead of duplicating them — a blind concat would double every cache-painted
      // asset the fresh scan rediscovers.
      const merged = new Map(photosRef.current.map((asset) => [asset.id, asset]));
      try {
        const assets = await source.list({
          signal: controller.signal,
          onProgress: (loaded) => setLoadedCount(loaded),
          onBatch: (batch) => {
            if (controller.signal.aborted) return;
            for (const asset of batch) merged.set(asset.id, asset);
            setPhotos(Array.from(merged.values()));
          },
        });
        if (controller.signal.aborted) return;
        // The scan's own return value is authoritative — it replaces the merged view outright
        // (correctly dropping anything deleted since the cache/last scan); the merge machinery
        // above only governs what is shown DURING the scan.
        setPhotos(assets);
        setStatus('ready');
        // A4: write-through so the next launch can paint instantly from cache while this same
        // scan re-runs in the background — see storage/types.ts's doc comment on why this is
        // stale-while-revalidate rather than a "never re-scan" cache. Best-effort: a cache
        // write failure (quota, disabled storage) must not turn a successful scan into an error
        // state — the user still gets their photos this session, just not remembered as fast
        // next time.
        void cache.putAll(assets).catch(() => {});
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : String(err));
        setStatus('error');
      }
    },
    [source, cache, setPhotos],
  );

  // On mount: paint cached metadata immediately if any exists (A4), check whether access already
  // exists (AC18 — a returning visit restoring a persisted, already-granted handle should not
  // re-prompt), and re-scan for a fresh result if so.
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    (async () => {
      const cached = await cache.getAll().catch(() => []);
      yagaLog('p2.cachePaint', { cachedLen: cached.length }); // DEBUG:2026-08-25-relaunch-and-thumbnails
      if (cancelled) return;
      if (cached.length > 0) {
        setPhotos(cached);
        setStatus('ready');
      }
      const state = await source.queryAccess();
      yagaLog('p2.accessResult', { granted: state.granted, canRequest: state.canRequest }); // DEBUG:2026-08-25-relaunch-and-thumbnails
      if (cancelled) return;
      setAccess(state);
      if (state.granted) await load(controller);
      yagaLog('p2.branch', { took: state.granted ? 'load-started' : 'prompt-no-load' }); // DEBUG:2026-08-25-relaunch-and-thumbnails
    })();
    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, cache]);

  const requestAccess = useCallback(async () => {
    setStatus('requesting');
    setError(null);
    try {
      const state = await source.requestAccess();
      yagaLog('p2.requestAccess.result', { granted: state.granted }); // DEBUG:2026-08-25-relaunch-and-thumbnails
      setAccess(state);
      if (state.granted) {
        const controller = new AbortController();
        await load(controller);
      } else {
        setStatus('idle');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus('error');
    }
  }, [source, load]);

  const getPhotoById = useCallback((id: string) => photos.find((p) => p.id === id), [photos]);

  const value = useMemo<PhotoLibraryValue>(
    () => ({ source, access, photos, status, error, loadedCount, requestAccess, getPhotoById }),
    [source, access, photos, status, error, loadedCount, requestAccess, getPhotoById],
  );

  return <PhotoLibraryContext.Provider value={value}>{children}</PhotoLibraryContext.Provider>;
}

export function usePhotoLibrary(): PhotoLibraryValue {
  const ctx = useContext(PhotoLibraryContext);
  if (!ctx) throw new Error('usePhotoLibrary() must be called within a <PhotoLibraryProvider>');
  return ctx;
}
