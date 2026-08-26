import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { PhotoAsset, PhotoSource, PhotoSourcePermissionState } from './types';
import { getPhotoSource } from './index';
import { getMetadataCache } from '../storage';
import type { PhotoMetadataCache } from '../storage/types';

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
  /** Settings-screen Forget flow (AC17/AC21): clears cached metadata AND drops the session back
   * to the pre-grant onboarding state — photos emptied, access revoked, status idle. The Sources
   * screen calls this after removing its own store entry. */
  forgetActiveSource: () => Promise<void>;
  /** Settings-screen Change flow (AC21): invalidates cached metadata, empties the grid, and
   * rescans the just re-picked source in the background. The caller has already re-granted
   * access and replaced its own store entry under the same id. */
  rescanAfterSourceChange: () => void;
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

  // Fix A.2 (investigation 2026-08-26-thumbnails-recurrence): ONE scan at a time. Every scan entry
  // point (mount restore, requestAccess, rescanAfterSourceChange) goes through here, which aborts
  // whatever scan is still running before starting the next one. Yaga measured nine overlapping
  // un-aborted list() calls racing through one session (runtime.jsonl :191-202) — each kept
  // merging batches into shared state and burning IO long after its result was obsolete. Aborting
  // is enough: load() checks `controller.signal.aborted` before every state write, so a superseded
  // scan silently stops without ever touching `photos`/status.
  const scanControllerRef = useRef<AbortController | null>(null);
  const beginScan = useCallback((): AbortController => {
    scanControllerRef.current?.abort();
    const controller = new AbortController();
    scanControllerRef.current = controller;
    return controller;
  }, []);
  /** Unmount path only: drop the registration before aborting so a late beginScan() never adopts a dead controller. */
  const endScan = useCallback((controller: AbortController) => {
    if (scanControllerRef.current === controller) scanControllerRef.current = null;
    controller.abort();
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

  // On mount: resolve access FIRST (AC18 — a returning visit restoring a persisted,
  // already-granted handle should not re-prompt), and only then paint cached metadata (A4).
  // Order matters (DEF-1, investigation 2026-08-25-relaunch-and-thumbnails): the old code read
  // the cache before the access check and painted it unconditionally, so a warm start whose fs
  // scope lapsed (Tauri v2's dialog-granted runtime scope is session-scoped → granted:false)
  // rendered the cached count beside the AccessPrompt over an empty grid. A prompt state must
  // always render over an empty library — count, grid, and prompt agree.
  useEffect(() => {
    const controller = beginScan();
    let cancelled = false;
    (async () => {
      const state = await source.queryAccess();
      if (cancelled) return;
      setAccess(state);
      if (!state.granted) {
        return;
      }
      // Granted: paint the cache now (stale-while-revalidate — the grid restores instantly while
      // load() re-scans beneath it), then refresh from the live scan whose result is
      // authoritative.
      const cached = await cache.getAll().catch(() => []);
      if (cancelled) return;
      if (cached.length > 0) {
        setPhotos(cached);
        setStatus('ready');
      }
      await load(controller);
    })();
    return () => {
      cancelled = true;
      endScan(controller);
    };
  }, [source, cache, load, beginScan, endScan]);

  // "The pick succeeded" and "the library finished loading" are different events: this resolves
  // once the picker/permission flow has answered and the context state reflects it, and kicks a
  // fresh scan off in the background. Blocking callers until a 50k-photo walk finished made the
  // Sources screen's Change/Add flows wait minutes before they could write their entry or toast.
  const requestAccess = useCallback(async () => {
    setStatus('requesting');
    setError(null);
    try {
      const state = await source.requestAccess();
      setAccess(state);
      if (state.granted) {
        void load(beginScan());
      } else {
        setStatus('idle');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus('error');
    }
  }, [source, load, beginScan]);

  const forgetActiveSource = useCallback(async () => {
    // AC21: Forget invalidates the associated metadata cache (whole-cache clear is legitimate
    // while exactly one source exists), then resets to the exact fresh-launch state so Library
    // renders its onboarding prompt over an empty grid — count, grid, and prompt agree (the
    // DEF-1 invariant).
    await cache.clear().catch(() => {});
    setPhotos([]);
    setAccess({ granted: false, canRequest: true });
    setStatus('idle');
    setError(null);
    setLoadedCount(0);
  }, [cache, setPhotos]);

  const rescanAfterSourceChange = useCallback(() => {
    // AC21 on Change: same cache invalidation, but access stays granted (the new folder was just
    // picked) and a fresh scan starts immediately. Emptied first so the merge pool cannot carry
    // the previous folder's rows into the new scan's progressive paint.
    void (async () => {
      await cache.clear().catch(() => {});
      setPhotos([]);
      await load(beginScan());
    })();
  }, [cache, load, beginScan, setPhotos]);

  const getPhotoById = useCallback((id: string) => photos.find((p) => p.id === id), [photos]);

  const value = useMemo<PhotoLibraryValue>(
    () => ({
      source,
      access,
      photos,
      status,
      error,
      loadedCount,
      requestAccess,
      forgetActiveSource,
      rescanAfterSourceChange,
      getPhotoById,
    }),
    [source, access, photos, status, error, loadedCount, requestAccess, forgetActiveSource, rescanAfterSourceChange, getPhotoById],
  );

  return <PhotoLibraryContext.Provider value={value}>{children}</PhotoLibraryContext.Provider>;
}

export function usePhotoLibrary(): PhotoLibraryValue {
  const ctx = useContext(PhotoLibraryContext);
  if (!ctx) throw new Error('usePhotoLibrary() must be called within a <PhotoLibraryProvider>');
  return ctx;
}
