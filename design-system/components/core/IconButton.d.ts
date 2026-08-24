import type { CSSProperties, MouseEventHandler } from 'react';

/** Square glyph-only button. Always give it a label — it becomes the tooltip and the a11y name. */
export interface IconButtonProps {
  /** Lucide icon id. */
  icon: string;
  /** Required. Tooltip + aria-label, e.g. "Add to favourites". */
  label: string;
  /** sm 28px, md 34px, lg 44px (touch). */
  size?: 'sm' | 'md' | 'lg';
  /** ghost = inside toolbars; glass = floating over content; onMedia = over photography. */
  variant?: 'ghost' | 'glass' | 'onMedia';
  round?: boolean;
  /** Toggled-on state (tinted accent). */
  active?: boolean;
  disabled?: boolean;
  onClick?: MouseEventHandler;
  className?: string;
  style?: CSSProperties;
}
export function IconButton(props: IconButtonProps): JSX.Element;
