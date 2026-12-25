import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { loadFavouriteIds, saveFavouriteIds } from './store';

/**
 * D2 (tech-plan.md): the one favourites source of truth for every surface — tile marker,
 * pill unanimity, viewer star, Favourites screen membership, sidebar count all derive from
 * this context value.
 *
 * Toggling is optimistic write-through (spec D4): the state flip and the localStorage persist
 * happen synchronously inside the same call, so every consumer re-renders instantly and the
 * store is already up to date when the next relaunch reads it. Persistence failures are
 * best-effort (ux-design §6 Retry: console + retry-on-next-toggle; no blocking UI) — see
 * store.ts's saveFavouriteIds().
 *
 * Composition contract: this provider sits ABOVE PhotoLibraryProvider (App.tsx). The library
 * hydrates PhotoAsset.isFavorite from `isFavourite`/`ids` and calls pruneOrphans() once a scan
 * settles — the reverse dependency (photos -> favourites) would be a cycle.
 */

export interface FavouritesValue {
  /** Starred photo ids in first-starred order (implementation detail, not a display sort). */
  ids: readonly string[];
  /** Live count for the desktop sidebar NavItem (AC7). */
  count: number;
  isFavourite: (id: string) => boolean;
  /** Flips ONE photo (viewer star; equivalent to toggleFavourites([id]) by D4's unanimity rule). */
  toggleFavourite: (id: string) => void;
  /**
   * D4 unanimity toggle over a whole selection, ONE store write: if EVERY id given is already
   * favourited the action is "remove all"; otherwise it is "add all". The selection pill computes
   * nothing itself beyond which ids to pass — the button's label/pressed visual reads
   * `isFavourite` per id, this call applies the matching action to the whole set.
   */
  toggleFavourites: (targetIds: readonly string[]) => void;
  /**
   * D7 lazy orphan prune: called by PhotoLibraryProvider once a scan SETTLES (status === 'ready')
   * with the authoritative painted set. Ids absent from that set no longer resolve (forgotten or
   * changed source, deleted files) and drop out of the store. Never called mid-scan — progressive
   * batches are a partial view and pruning against one would delete stars for photos simply not
   * discovered yet — and never on empty/idle states, so Forget keeps stars until the NEXT
   * successful scan proves them orphaned (spec D5: re-picking the same folder restores them).
   * No-op (no state change, no write) while every id still resolves.
   */
  pruneOrphans: (validIds: ReadonlySet<string>) => void;
}

const FavouritesContext = createContext<FavouritesValue | null>(null);

export function FavouritesProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: the stored list is read exactly once at mount. A ref mirror of the same
  // array gives toggle/prune a current-value read without adding `ids` to their useCallback deps
  // or side-effecting inside a state updater (this app runs StrictMode — double-invoked updaters
  // must stay pure; same pattern as PhotoLibraryContext's photosRef, fix A9).
  const [ids, setIds] = useState<readonly string[]>(() => loadFavouriteIds());
  const idsRef = useRef<readonly string[]>(ids);

  const apply = useCallback((next: readonly string[]) => {
    idsRef.current = next;
    setIds(next);
    saveFavouriteIds(next);
  }, []);

  const idSet = useMemo(() => new Set(ids), [ids]);

  const isFavourite = useCallback((id: string) => idSet.has(id), [idSet]);

  const toggleFavourites = useCallback(
    (targetIds: readonly string[]) => {
      if (targetIds.length === 0) return;
      const current = idsRef.current;
      const currentSet = new Set(current);
      const allFavourited = targetIds.every((id) => currentSet.has(id));
      if (allFavourited) {
        const remove = new Set(targetIds);
        apply(current.filter((id) => !remove.has(id)));
      } else {
        const next = [...current];
        for (const id of targetIds) {
          if (!currentSet.has(id)) next.push(id);
        }
        apply(next);
      }
    },
    [apply],
  );

  const toggleFavourite = useCallback((id: string) => toggleFavourites([id]), [toggleFavourites]);

  const pruneOrphans = useCallback(
    (validIds: ReadonlySet<string>) => {
      const current = idsRef.current;
      const kept = current.filter((id) => validIds.has(id));
      if (kept.length === current.length) return; // everyone still resolves — no write, no render
      apply(kept);
    },
    [apply],
  );

  const value = useMemo<FavouritesValue>(
    () => ({ ids, count: ids.length, isFavourite, toggleFavourite, toggleFavourites, pruneOrphans }),
    [ids, isFavourite, toggleFavourite, toggleFavourites, pruneOrphans],
  );

  return <FavouritesContext.Provider value={value}>{children}</FavouritesContext.Provider>;
}

export function useFavourites(): FavouritesValue {
  const ctx = useContext(FavouritesContext);
  if (!ctx) throw new Error('useFavourites() must be called within a <FavouritesProvider>');
  return ctx;
}
