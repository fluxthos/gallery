import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';

/**
 * One photo in the library grid: cover-cropped thumbnail, hover scrim, selection mark and format badges.
 */
export interface PhotoTileProps {
  src?: string;
  /** Description used as the a11y name. */
  alt?: string;
  /** square (default) | wide 3:2 | tall 2:3 | free (fills its container height). */
  ratio?: 'square' | 'wide' | 'tall' | 'free';
  selected?: boolean;
  /** Shows the round selection mark on hover / when selected. */
  selectable?: boolean;
  onToggleSelect?: MouseEventHandler;
  onOpen?: MouseEventHandler;
  favorite?: boolean;
  /** Format flags, uppercase: ["RAW"], ["HEIC"]. */
  badges?: string[];
  /** Bottom-left hover metadata (date, camera, source). */
  meta?: ReactNode;
  /** Video length, e.g. "0:24". */
  duration?: string;
  className?: string;
  style?: CSSProperties;
}
export function PhotoTile(props: PhotoTileProps): JSX.Element;
