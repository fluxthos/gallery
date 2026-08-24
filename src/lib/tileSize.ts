import type { ShellMode } from './breakpoint';
import { isNarrowMobile } from './breakpoint';

export type DesktopDensity = 's' | 'm' | 'l';

/** AC3: "tile size... following the documented density steps per breakpoint (desktop
 * 220/156/112px, mobile 104px, folded 84px...)". Pulled out as pure functions (rather than
 * inlined in LibraryScreen.tsx) so the density/breakpoint → pixel mapping is unit-testable
 * without needing a rendered, laid-out DOM. */
export const DESKTOP_TILE_MIN_PX: Record<DesktopDensity, number> = { s: 112, m: 156, l: 220 };
export const MOBILE_TILE_MIN_PX = 104;
export const FOLDED_TILE_MIN_PX = 84;

/** "gap 8px default / 3px dense" — the mobile/folded shell always uses the tight gap; desktop
 * always uses the default gap regardless of density (matches
 * design-system/ui_kits/gallery-desktop/LibraryScreen.jsx, which never varies `.lm-photogrid`'s
 * gap by density — only gallery-mobile/MobileApp.jsx overrides it, for every mobile width). */
export const DESKTOP_GRID_GAP_PX = 8;
export const MOBILE_GRID_GAP_PX = 3;

export function getTileMinPx(shellMode: ShellMode, density: DesktopDensity, viewportWidthPx: number): number {
  if (shellMode === 'mobile') return isNarrowMobile(viewportWidthPx) ? FOLDED_TILE_MIN_PX : MOBILE_TILE_MIN_PX;
  return DESKTOP_TILE_MIN_PX[density];
}

export function getGridGapPx(shellMode: ShellMode): number {
  return shellMode === 'mobile' ? MOBILE_GRID_GAP_PX : DESKTOP_GRID_GAP_PX;
}
