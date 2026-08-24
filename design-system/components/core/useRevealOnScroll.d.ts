import type { RefObject } from 'react';

/**
 * Scroll-triggered ghost→solid reveal (editorial theme's signature motion). Attach `ref` to
 * the element and compose `.lm-reveal` + `is-revealed` (ui.css) from the returned boolean.
 * Reveals once; stays revealed. Short-circuits to immediately-revealed under
 * prefers-reduced-motion or where IntersectionObserver is unavailable.
 */
export function useRevealOnScroll(
  options?: IntersectionObserverInit,
): readonly [RefObject<HTMLElement>, boolean];
