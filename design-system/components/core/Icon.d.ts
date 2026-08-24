import type { CSSProperties } from 'react';

/** Lucide glyph rendered via CSS mask — inherits currentColor and any font size context. */
export interface IconProps {
  /** Lucide icon id, kebab-case (e.g. "image", "cloud-upload", "sliders-horizontal"). */
  name: string;
  /** Square size in px. 16 for inline UI, 18–20 for toolbars, 24 for tab bars. */
  size?: number;
  /** Accessible label. Omit for decorative icons (renders aria-hidden). */
  title?: string;
  className?: string;
  style?: CSSProperties;
}
export function Icon(props: IconProps): JSX.Element;
