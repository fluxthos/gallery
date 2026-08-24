import { describe, it, expect } from 'vitest';
import { getTileMinPx, getGridGapPx } from '../src/lib/tileSize';

// AC3: "tile size and grid gap following the documented density steps per breakpoint (desktop
// 220/156/112px, mobile 104px, folded 84px; gap 8px default / 3px dense)".
describe('getTileMinPx', () => {
  it('desktop density steps: small 112, medium 156, large 220', () => {
    expect(getTileMinPx('full', 's', 1440)).toBe(112);
    expect(getTileMinPx('full', 'm', 1440)).toBe(156);
    expect(getTileMinPx('full', 'l', 1440)).toBe(220);
  });

  it('the collapsed-rail shell mode uses the same desktop density steps as full', () => {
    expect(getTileMinPx('rail', 'm', 900)).toBe(156);
  });

  it('mobile (not folded) is 104px regardless of density', () => {
    expect(getTileMinPx('mobile', 's', 390)).toBe(104);
    expect(getTileMinPx('mobile', 'l', 390)).toBe(104);
  });

  it('folded (below the ~340px narrow threshold) is 84px', () => {
    expect(getTileMinPx('mobile', 'm', 320)).toBe(84);
  });

  it('320 (the documented folded breakpoint) resolves to the folded tile size', () => {
    expect(getTileMinPx('mobile', 'm', 320)).toBe(84);
  });
});

describe('getGridGapPx', () => {
  it('desktop (full and rail) always uses the 8px default gap, regardless of density', () => {
    expect(getGridGapPx('full')).toBe(8);
    expect(getGridGapPx('rail')).toBe(8);
  });

  it('mobile/folded always uses the 3px tight gap', () => {
    expect(getGridGapPx('mobile')).toBe(3);
  });
});
