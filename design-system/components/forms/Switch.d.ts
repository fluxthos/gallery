import type { CSSProperties, ChangeEventHandler } from 'react';

/** Instant-effect toggle (no Save button). Use Checkbox when the change is submitted later. */
export interface SwitchProps {
  checked?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  label?: string;
  /** Second line explaining the consequence of turning it on. */
  description?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Switch(props: SwitchProps): JSX.Element;
