import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';

/**
 * A connected photo source — device storage or a cloud account — with its sync state.
 */
export interface CloudSourceRowProps {
  provider?: 'onedrive' | 'gdrive' | 'dropbox' | 'icloud' | 'device';
  /** Account name or path. Falls back to the provider's own name. */
  name?: string;
  /** Second line: account email, folder path, item count, last sync time. */
  meta?: string;
  status?: 'connected' | 'syncing' | 'paused' | 'error' | 'off';
  /** Overrides the default status wording. */
  statusLabel?: string;
  /** Overrides the default status badge icon (settings-screen: folder-x for "Folder not found",
   * triangle-alert for "Needs attention" — status text stays the disambiguator). */
  statusIcon?: string;
  /** Trailing control — usually a Button or IconButton. */
  action?: ReactNode;
  glass?: boolean;
  onClick?: MouseEventHandler;
  className?: string;
  style?: CSSProperties;
}
export function CloudSourceRow(props: CloudSourceRowProps): JSX.Element;
