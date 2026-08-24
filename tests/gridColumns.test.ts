import { describe, it, expect } from 'vitest';
import { computeColumnsPerRow, computeTileWidth } from '../src/lib/gridColumns';

// Mirrors design-system/components/ui.css's `.lm-photogrid` formula:
// grid-template-columns: repeat(auto-fill, minmax(var(--tile-min), 1fr)); gap: var(--grid-gap).
describe('computeColumnsPerRow', () => {
  it('fits as many tile-min + gap steps as possible, matching CSS auto-fill', () => {
    // 1200px container, 156px tiles, 8px gap: floor((1200+8)/(156+8)) = floor(7.36) = 7
    expect(computeColumnsPerRow(1200, 156, 8)).toBe(7);
  });

  it('never returns fewer than 1 column, even for a very narrow container', () => {
    expect(computeColumnsPerRow(50, 220, 8)).toBe(1);
  });

  it('returns 1 for a zero or negative container width (not yet measured)', () => {
    expect(computeColumnsPerRow(0, 156, 8)).toBe(1);
    expect(computeColumnsPerRow(-10, 156, 8)).toBe(1);
  });

  it('a folded 320px width at the 84px folded tile size fits 3 columns with a 3px gap', () => {
    // floor((320+3)/(84+3)) = floor(3.71) = 3
    expect(computeColumnsPerRow(320, 84, 3)).toBe(3);
  });
});

describe('computeTileWidth', () => {
  it('distributes leftover space evenly across columns (1fr behaviour)', () => {
    // 1200px container, 7 columns, 8px gap: (1200 - 8*6) / 7 = (1200-48)/7 = 164.57...
    expect(computeTileWidth(1200, 7, 8)).toBeCloseTo(164.57, 1);
  });

  it('equals the full container width for a single column', () => {
    expect(computeTileWidth(300, 1, 8)).toBe(300);
  });
});
