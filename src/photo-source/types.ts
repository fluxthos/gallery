/**
 * The one interface all four photo-access channels implement (research-brief.md
 * "Recommended approach"): tauri-desktop, tauri-ios, android-shell, browser.
 * Library/Viewer UI code depends only on this interface, never on a specific channel —
 * swapping or adding an implementation must never touch screen code.
 */

export interface PhotoAsset {
  id: string;
  filename: string;
  /** ISO 8601. Library grid groups by this (spec.md AC3, "sticky month headers"). */
  dateTaken: string;
  widthPx: number;
  heightPx: number;
  isRaw: boolean;
  isHeic: boolean;
  isVideo: boolean;
  durationSeconds?: number;
  /** Capture location label, if the source can supply one. Never geocoded client-side. */
  place?: string;
  /**
   * favourites feature (tech-plan.md D2): hydrated onto painted assets by PhotoLibraryContext
   * from the favourites store (src/favourites/) — PhotoSource implementations never set it.
   * Always treat as possibly undefined; the authoritative lookup is useFavourites().isFavourite.
   */
  isFavorite?: boolean;
}

export interface PhotoSourcePermissionState {
  granted: boolean;
  /**
   * false on channels with no re-request mechanism (spec.md AC19 — Safari/Firefox manual
   * picker fallback: no persistent handle, the user re-selects every session).
   */
  canRequest: boolean;
  /** android-shell: Android no longer shows its dialog; only the app's system settings can grant. */
  blocked?: boolean;
  /** android-shell: nothing has been asked yet, so the app asks at once, with no screen of its own. */
  neverAsked?: boolean;
}

export type TrashOutcome = 'trashed' | 'cancelled';

/**
 * Names what is currently configured WITHOUT exposing channel internals to UI code
 * (settings-screen D6/D8): the Sources screen labels its row from this instead of reaching into
 * each channel's own persistence. Null = nothing configured/granted right now.
 */
export interface SourceDescriptor {
  /** Human-facing name — folder basename, directory-handle name, or a device label. */
  name: string;
  /** Absolute path on channels where the source is a filesystem path (desktop). */
  path?: string;
}

export type PhotoSourceChannel = 'tauri-desktop' | 'tauri-ios' | 'android-shell' | 'browser';

/**
 * Options for `PhotoSource.list()`. Both optional and additive — a call with no options behaves
 * exactly as before (Bagnik F5, core-photo-library build): a plain `await source.list()` still
 * returns the full `PhotoAsset[]`, so the existing contract-test suite and every mock-driven
 * caller keep working unmodified.
 *
 * F5 flagged that a single un-cancellable, no-progress call is untenable against A7's
 * 50,000-photo target (tech-plan.md), worst case on Android MediaStore / iOS Photos. Full
 * cursor-based pagination would touch all four implementations' return *shape* and the contract
 * suite's assertions for comparatively little gain here — @tanstack/react-virtual (A7) already
 * solves the DOM-rendering half of "50k photos" regardless of how the array arrived. What F5
 * actually named as broken — "un-cancellable" and "no-progress" — is addressed directly instead:
 * a caller can now abort a slow enumeration and can render a progress affordance while it runs.
 * A cursor/limit redesign stays an explicit option if a future feature needs true pagination
 * (e.g. infinite-scroll fetching less than the whole library) — logged as a deferred decision,
 * not silently dropped.
 */
export interface PhotoListOptions {
  /** Aborts an in-flight enumeration. Implementations should stop scanning and reject promptly. */
  signal?: AbortSignal;
  /** Called as assets are discovered, so a caller can show "1,204 of ~8,214 found" instead of a blank grid. */
  onProgress?: (loaded: number, estimatedTotal: number | null) => void;
  /**
   * Called with newly-discovered assets as `list()`'s scan progresses, so a caller can paint
   * photos into the grid as they're found instead of waiting for the whole scan to finish
   * (architecture-planning A9, 2026-08-22 addendum — spec.md AC21). Additive alongside
   * `onProgress`, same contract as `onProgress` itself: optional, a call with no options behaves
   * exactly as before, `list()`'s eventual return value is still the complete, authoritative
   * result.
   *
   * Implementations MUST batch — call this with a *group* of newly-found assets, not once per
   * single asset. Target policy (tech-plan.md A9): flush every 40 assets or every 200ms since the
   * last flush, whichever comes first, plus one final flush of any remainder immediately before
   * `list()` returns. A per-asset call would mean tens of thousands of callback invocations (and
   * caller re-renders) against this project's 50,000-photo target (A7) for no benefit `onBatch`
   * doesn't already give in batched form.
   */
  onBatch?: (assets: PhotoAsset[]) => void;
}

export interface PhotoSource {
  readonly channel: PhotoSourceChannel;
  /** Prompts the platform picker/permission flow (folder picker, MediaStore/Photos consent, showDirectoryPicker). */
  requestAccess(): Promise<PhotoSourcePermissionState>;
  /** Re-checks a previously granted permission without prompting (AC18's queryPermission/requestPermission re-grant model), where the channel supports it. */
  queryAccess(): Promise<PhotoSourcePermissionState>;
  /**
   * Describes the currently-configured source, or null when none is configured/granted this
   * session. OPTIONAL + additive (settings-screen): implementations with no persistent notion of
   * "configured" may omit it; callers must treat it as possibly undefined and possibly null.
   */
  describeSource?(): Promise<SourceDescriptor | null>;
  list(options?: PhotoListOptions): Promise<PhotoAsset[]>;
  thumbnail(id: string, maxDimensionPx: number): Promise<Blob>;
  read(id: string): Promise<Blob>;
  /** Same-origin URL of the original, for sources that serve media by URL (video, large images). */
  mediaUrl?(id: string): string;
  /** Moves the item to the system trash after the platform's own confirmation; rejects on failure. */
  trash?(id: string): Promise<TrashOutcome>;
  /** Opens the app's page in the system settings. */
  openSettings?(): Promise<void>;
}
