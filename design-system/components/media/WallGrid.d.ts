import type { CSSProperties, ReactNode } from 'react';

/**
 * Curated "gallery wall" layout wrapper: distributes children into columns that stagger
 * progressively down the page — asymmetric, deliberately not row-aligned. Children render
 * unmodified (no props injected); it is a layout primitive only.
 */
export interface WallGridProps {
  children?: ReactNode;
  /** Column count. Default 3. */
  columns?: number;
  /** Vertical offset added per column index (CSS length). Default var(--space-8) = 32px. */
  stagger?: string;
  className?: string;
  style?: CSSProperties;
}
export function WallGrid(props: WallGridProps): JSX.Element;
