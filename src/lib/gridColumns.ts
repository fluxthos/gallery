/**
 * Mirrors design-system/components/ui.css's `.lm-photogrid` formula —
 * `grid-template-columns: repeat(auto-fill, minmax(var(--tile-min), 1fr))` — in JS, so the
 * virtualized grid (src/screens/LibraryScreen.tsx, AC16) can split each month's photos into the
 * same fixed-size rows the browser's own CSS grid would have laid out, without actually using a
 * multi-row CSS grid (which virtualization can't cleanly windowed-render row by row).
 */
export function computeColumnsPerRow(containerWidthPx: number, tileMinPx: number, gapPx: number): number {
  if (containerWidthPx <= 0 || tileMinPx <= 0) return 1;
  const columns = Math.floor((containerWidthPx + gapPx) / (tileMinPx + gapPx));
  return Math.max(1, columns);
}

/** The actual rendered tile width once `auto-fill` + `1fr` distributes leftover space across
 * `columns` tracks — matches CSS grid's own sizing so tiles are square (PhotoTile's default
 * aspect-ratio: 1/1) and evenly fill the row, not just `tileMinPx` wide with a dangling gap. */
export function computeTileWidth(containerWidthPx: number, columns: number, gapPx: number): number {
  if (columns <= 0) return containerWidthPx;
  return (containerWidthPx - gapPx * (columns - 1)) / columns;
}
