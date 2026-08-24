import type { CSSProperties, MouseEventHandler } from 'react';

/**
 * Album, folder, person or place entry: 4:3 cover with title and item count.
 */
export interface AlbumCardProps {
  cover?: string;
  title: string;
  /** Item count — rendered as "128 items" when subtitle is omitted. */
  count?: number;
  /** Overrides the generated count line. */
  subtitle?: string;
  /** below (default) = caption under the cover; overlay = caption on the cover behind a scrim. */
  layout?: 'below' | 'overlay';
  /** Corner badge text, e.g. "OneDrive" or "Shared". */
  chip?: string;
  onClick?: MouseEventHandler;
  className?: string;
  style?: CSSProperties;
}
export function AlbumCard(props: AlbumCardProps): JSX.Element;
