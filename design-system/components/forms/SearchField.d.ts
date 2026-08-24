import type { CSSProperties, ChangeEventHandler, MouseEventHandler } from 'react';

/** Pill search field for the library header and mobile search sheet. */
export interface SearchFieldProps {
  value?: string;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  onClear?: MouseEventHandler;
  placeholder?: string;
  /** Translucent by default — it usually sits in the glass header. */
  glass?: boolean;
  size?: 'md' | 'lg';
  /** Keyboard hint shown when empty, e.g. "Ctrl K". */
  shortcut?: string;
  className?: string;
  style?: CSSProperties;
}
export function SearchField(props: SearchFieldProps): JSX.Element;
