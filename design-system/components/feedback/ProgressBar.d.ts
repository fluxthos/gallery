import type { CSSProperties } from 'react';

/** Determinate or indeterminate 4px bar for uploads, downloads and sync passes. */
export interface ProgressBarProps {
  /** 0–100. Ignored when indeterminate. */
  value?: number;
  label?: string;
  /** Right-aligned mono readout, e.g. "18 of 42". */
  valueLabel?: string;
  indeterminate?: boolean;
  /** Override fill colour, e.g. "var(--provider-gdrive)". */
  tone?: string;
  className?: string;
  style?: CSSProperties;
}
export function ProgressBar(props: ProgressBarProps): JSX.Element;
