import type { CSSProperties, ReactNode } from 'react';

/** Small status or metadata marker: sync state, counts, RAW/video flags on tiles. */
export interface BadgeProps {
  children?: ReactNode;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'onMedia';
  /** label = text chip (default); count = numeric pill; dot = 8px status dot. */
  variant?: 'label' | 'count' | 'dot';
  /** Leading Lucide icon id (label variant only). */
  icon?: string;
  pill?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Badge(props: BadgeProps): JSX.Element;
