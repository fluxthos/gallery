import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';

/** One row of the library sidebar: Photos, Albums, People, a cloud source, a folder. */
export interface NavItemProps {
  /** Lucide icon id. */
  icon?: string;
  label: string;
  /** Trailing count, right-aligned in mono figures. */
  count?: number | string;
  active?: boolean;
  /** Icon-only, full-rail-width form for the collapsed rail. */
  collapsed?: boolean;
  /** Nested child row (a folder inside a source). */
  indent?: boolean;
  endSlot?: ReactNode;
  onClick?: MouseEventHandler;
  className?: string;
  style?: CSSProperties;
}
export function NavItem(props: NavItemProps): JSX.Element;
