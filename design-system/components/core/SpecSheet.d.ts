import type { CSSProperties, ReactNode } from 'react';

/**
 * Museum-wall-label metadata: vertical label/value rows separated by full-width hairline
 * rules. No background, no shadow — separation comes from the hairlines alone.
 */
export interface SpecSheetProps {
  /** The rows, in display order. Each renders as one hairline-divided row. */
  rows: Array<{ label: string; value: ReactNode }>;
  /** Optional eyebrow heading above the first rule (uppercase, wide-tracked overline). */
  title?: string;
  className?: string;
  style?: CSSProperties;
}
export function SpecSheet(props: SpecSheetProps): JSX.Element;
