import type { CSSProperties, ReactNode, InputHTMLAttributes } from 'react';

/** Single-line text field with optional label, leading icon, hint and error. */
export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  /** Helper copy under the field. */
  hint?: string;
  /** Error copy — replaces hint and reddens the border. */
  error?: string;
  /** Leading Lucide icon id. */
  icon?: string;
  /** Trailing node (unit, button, kbd hint). */
  endSlot?: ReactNode;
  /** md 36px (default) | lg 44px. */
  size?: 'md' | 'lg';
  /** Translucent variant for use inside glass panels over imagery. */
  glass?: boolean;
  pill?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Input(props: InputProps): JSX.Element;
