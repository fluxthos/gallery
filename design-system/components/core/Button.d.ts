import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';

/** Text action control. Secondary is the workhorse; one primary per view at most.
 */
export interface ButtonProps {
  children?: ReactNode;
  /** primary = the single committing action; secondary = default glass button; ghost = toolbars and dense rows; soft = tinted low-emphasis; danger = destructive; onMedia = sitting on a photo. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger' | 'onMedia';
  /** sm 28px, md 34px (default), lg 44px (mobile / marketing). */
  size?: 'sm' | 'md' | 'lg';
  /** Leading Lucide icon id. */
  icon?: string;
  /** Trailing Lucide icon id — chevrons, external links. */
  iconEnd?: string;
  pill?: boolean;
  block?: boolean;
  disabled?: boolean;
  /** Renders an anchor instead of a button. */
  href?: string;
  /** Native tooltip — Button.jsx spreads unrecognised props onto the underlying element/anchor,
   * so this (and any other native attribute) already worked at runtime; declaring it here just
   * lets it typecheck. Useful paired with `disabled` for a "not built yet" affordance (spec.md
   * AC11) where a full custom tooltip component would be overkill. */
  title?: string;
  onClick?: MouseEventHandler;
  className?: string;
  style?: CSSProperties;
}
export function Button(props: ButtonProps): JSX.Element;
