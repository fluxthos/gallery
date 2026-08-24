import type { CSSProperties } from 'react';

export interface TabBarItem {
  value: string;
  label: string;
  icon: string;
  /** Optional filled variant shown when active. */
  activeIcon?: string;
}

/** Bottom navigation for mobile and folded devices — 3 to 5 destinations.
 */
export interface TabBarProps {
  items: TabBarItem[];
  value?: string;
  onChange?: (value: string) => void;
  /** Drop labels — only for widths under 320px. */
  iconOnly?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function TabBar(props: TabBarProps): JSX.Element;
