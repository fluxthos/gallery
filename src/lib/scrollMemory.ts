/**
 * AC10: closing the Viewer (Esc / close button / swipe-down) returns to Library "at the same
 * scroll position the user left." The Library grid unmounts its scroll container while the
 * Viewer is open (it sits behind the Viewer's full-screen overlay), so the browser's native
 * scroll-restoration does not apply here — this module is the small piece of state that survives
 * that unmount/remount cycle. One scroll position per app session is enough: this feature has a
 * single scrollable Library grid (no nested/independent scroll regions to disambiguate).
 */
let savedScrollTop = 0;

export function saveLibraryScrollTop(value: number): void {
  savedScrollTop = value;
}

export function getLibraryScrollTop(): number {
  return savedScrollTop;
}
