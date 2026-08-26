/**
 * Source-manager data model (settings-screen tech-plan D6/D8). The storage shape is a LIST from
 * day one (AC20) even though v1's UI enforces at most one entry — multi-folder later becomes
 * additive, with no schema migration and no screen redesign.
 */

/** What kind of access this entry represents. v1 uses local-folder (desktop + browser FSA),
 * device (mobile consent), manual (Safari/Firefox per-session picks). */
export type SourceKind = 'local-folder' | 'device' | 'manual';

/** One configured photo source. `path` is set on channels where the source IS a filesystem path
 * (desktop); `handle` exists in the shape because FileSystemDirectoryHandle structured-clones
 * only into IndexedDB — the browser channel keeps its own authoritative persisted handle
 * (src/photo-source/browserSource.ts) and does NOT duplicate it into the store today, but a
 * future multi-source UI will need per-entry handles, so the field is part of the contract. */
export interface SourceEntry {
  /** Stable identity — Change replaces an entry in place under the SAME id (AC17). */
  id: string;
  kind: SourceKind;
  /** Human-facing name: folder basename, handle name, or a device label. */
  name: string;
  path?: string;
  handle?: unknown;
  /** Epoch ms — when this source was added (Change preserves the original). */
  addedAt: number;
}

/** The three display states, named consistently everywhere (AC16/AC22):
 * connected = authorized and reading; needs-attention = granted but reads fail; folder-not-found =
 * path missing / permission lost. */
export type SourceStatus = 'connected' | 'needs-attention' | 'folder-not-found';
