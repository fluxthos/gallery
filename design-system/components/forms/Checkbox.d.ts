import type { CSSProperties, ChangeEventHandler } from 'react';

/** Checkbox — settings lists, and (as `round onMedia`) the selection mark on photo tiles. */
export interface CheckboxProps {
  checked?: boolean;
  indeterminate?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  label?: string;
  /** Circular mark — the photo-selection form. */
  round?: boolean;
  /** Glass treatment for use over imagery. */
  onMedia?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Checkbox(props: CheckboxProps): JSX.Element;
