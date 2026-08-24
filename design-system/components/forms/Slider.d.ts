import type { CSSProperties, ChangeEventHandler } from 'react';

/** Continuous control — the editor's adjustment rows (exposure, contrast, warmth) and grid density. */
export interface SliderProps {
  label?: string;
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  /** Suffix on the readout, e.g. "%" or "\u00b0". */
  unit?: string;
  showValue?: boolean;
  /** Fill grows from zero in both directions — correct for editor adjustments (-100…100). */
  bipolar?: boolean;
  /** Light-on-dark labels for the editor / viewer. */
  onMedia?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Slider(props: SliderProps): JSX.Element;
