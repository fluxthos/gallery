import type { CSSProperties, ChangeEventHandler } from 'react';

export interface SelectOption { value: string; label: string }

/** Native select in the Lumina field shell — sort order, quality, sync scope. */
export interface SelectProps {
  label?: string;
  hint?: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: ChangeEventHandler<HTMLSelectElement>;
  size?: 'md' | 'lg';
  glass?: boolean;
  /** Leading Lucide icon id. */
  icon?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Select(props: SelectProps): JSX.Element;
