import type { CSSProperties } from 'react';

export interface SegmentedItem { value: string; label: string; icon?: string }

/** 2–4 mutually exclusive views or modes — grid density, timeline scope, edit tool group. */
export interface SegmentedControlProps {
  items: SegmentedItem[];
  value?: string;
  onChange?: (value: string) => void;
  /** Glass track for headers over imagery. */
  glass?: boolean;
  pill?: boolean;
  /** Hide labels, keep icons (density switches). */
  iconOnly?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function SegmentedControl(props: SegmentedControlProps): JSX.Element;
