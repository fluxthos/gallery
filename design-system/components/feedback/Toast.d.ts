import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';

/** Transient glass notification — sync results, uploads finished, undo affordances. */
export interface ToastProps {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  /** Second line with the detail or consequence. */
  description?: string;
  /** Override the tone's default Lucide icon. */
  icon?: string;
  /** Trailing action, usually `<Button variant="ghost" size="sm">Undo</Button>`. */
  action?: ReactNode;
  onDismiss?: MouseEventHandler;
  className?: string;
  style?: CSSProperties;
}
export function Toast(props: ToastProps): JSX.Element;
