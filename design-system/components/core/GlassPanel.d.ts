import type { CSSProperties, ReactNode } from 'react';

/**
 * The core Lumina surface: a blurred, hairline-stroked pane that lets the photography behind it show through.
 */
export interface GlassPanelProps {
  children?: ReactNode;
  /** soft 12px blur / default 20px / strong 78% white + 32px / dim dark glass over photos / flat opaque card (no blur). */
  level?: 'soft' | 'default' | 'strong' | 'dim' | 'flat';
  /** none | tight (12px) | default (20px). */
  padding?: 'none' | 'tight' | 'default';
  /** Override border-radius, e.g. "var(--radius-sheet)". */
  radius?: string | number;
  /** Element tag. Default "div". */
  as?: string;
  className?: string;
  style?: CSSProperties;
}
export function GlassPanel(props: GlassPanelProps): JSX.Element;
