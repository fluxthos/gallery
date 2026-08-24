import type { CSSProperties } from 'react';

export interface StorageSegment {
  label: string;
  value: number;
  /** Any CSS colour — use provider tokens (--provider-onedrive) or semantic ones. */
  color?: string;
}

/** Segmented capacity bar for device and cloud storage. */
export interface StorageMeterProps {
  total?: number;
  /** Total consumed. Defaults to the sum of the segments. */
  used?: number;
  segments?: StorageSegment[];
  /** Unit suffix, default " GB". */
  unit?: string;
  label?: string;
  showLegend?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function StorageMeter(props: StorageMeterProps): JSX.Element;
