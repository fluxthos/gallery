import { useEffect, useState } from 'react';

/**
 * AC15: `prefers-reduced-motion` collapses all durations to 0. For CSS transitions this is
 * already handled globally by design-system/tokens/motion.css's own
 * `@media (prefers-reduced-motion: reduce)` block (every `--duration-*` token becomes 0ms) — no
 * JS is needed there. This hook exists for the handful of places motion is driven from JS
 * instead of a CSS token, e.g. `Element.scrollIntoView({ behavior })` in the Viewer's filmstrip
 * (AC8/AC9), which does not read CSS custom properties at all.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (event: MediaQueryListEvent) => setReduced(event.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  return reduced;
}
