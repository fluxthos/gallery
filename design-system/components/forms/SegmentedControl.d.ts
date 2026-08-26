import type { CSSProperties } from 'react';

export interface SegmentedItem { value: string; label: string; icon?: string }

/** 2–4 mutually exclusive views or modes — grid density, timeline scope, edit tool group.
 * Renders radiogroup semantics (role=radiogroup / role=radio + aria-checked) with roving
 * tabindex and arrow-key traversal that moves focus AND selection together (Home/End-free,
 * wrapping); Tab reaches the group as one stop on the active option. Behaviour addition from
 * the settings-feature a11y pass — no prop-contract change beyond the two additive ARIA props
 * below. */
export interface SegmentedControlProps {
  items: SegmentedItem[];
  value?: string;
  onChange?: (value: string) => void;
  /** Glass track for headers over imagery. */
  glass?: boolean;
  pill?: boolean;
  /** Hide labels, keep icons (density switches). */
  iconOnly?: boolean;
  /** Accessible name for the group (settings-screen: "Style", "Mode", "Grid size"). */
  ariaLabel?: string;
  /** id of an element describing this control — wired to aria-describedby on the group
   * (settings-screen Mode row's helper text, ux-design §9). */
  describedBy?: string;
  className?: string;
  style?: CSSProperties;
}
export function SegmentedControl(props: SegmentedControlProps): JSX.Element;
