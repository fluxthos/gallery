import { useEffect, useState } from 'react';

/**
 * design-system/readme.md line 106: "Breakpoints: 320 (folded) - 480 - 768 (tablet, sidebar
 * collapses to rail) - 1120 (full sidebar) - 1440." Matches spec.md AC2/AC12.
 */
export const BREAKPOINTS = {
  fold: 320,
  mobile: 480,
  tablet: 768,
  desktop: 1120,
  wide: 1440,
} as const;

/**
 * "TabBar switches to iconOnly under ~340px" (design-system/ui_kits/gallery-mobile/README.md),
 * and the mobile ui kit's own demo only sets `narrow` at its 320px folded frame, not at 390px —
 * so the folded/narrow threshold sits between those two, not at the 480 "mobile" breakpoint.
 */
const NARROW_MOBILE_MAX = 340;

export type ShellMode = 'mobile' | 'rail' | 'full';

/** AC2: below `tablet` the shell shows the bottom TabBar; from `tablet` to `desktop` the sidebar
 * collapses to the 64px icon rail; at `desktop` and above it shows the full 264px sidebar. */
export function getShellMode(width: number): ShellMode {
  if (width < BREAKPOINTS.tablet) return 'mobile';
  if (width < BREAKPOINTS.desktop) return 'rail';
  return 'full';
}

/** AC3/AC12: folded devices (Galaxy Z Fold closed, ~320px) get the 84px tile / iconOnly TabBar
 * treatment; everything else in the mobile shell (phone, unfolded, small tablet) gets 104px. */
export function isNarrowMobile(width: number): boolean {
  return width < NARROW_MOBILE_MAX;
}

function readWidth(): number {
  return typeof window === 'undefined' ? BREAKPOINTS.wide : window.innerWidth;
}

/** Live viewport width, updated on resize (covers desktop window resize, mobile rotation, and a
 * folded device's fold/unfold transition, all real ways AC12's five breakpoints get exercised). */
export function useViewportWidth(): number {
  const [width, setWidth] = useState(readWidth);
  useEffect(() => {
    function onResize() {
      setWidth(window.innerWidth);
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return width;
}

export function useShellMode(): ShellMode {
  return getShellMode(useViewportWidth());
}
