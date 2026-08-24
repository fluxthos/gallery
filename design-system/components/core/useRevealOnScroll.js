import { useEffect, useRef, useState } from 'react';

/**
 * Scroll-triggered ghost→solid "approach" reveal (editorial theme's signature motion —
 * adapt-lumina-galeria-style). Attach the returned ref to the element to reveal; apply the
 * visual state with the `.lm-reveal` utility classes in components/ui.css:
 *
 *   const [ref, revealed] = useRevealOnScroll();
 *   <section ref={ref} className={cx('lm-reveal', revealed && 'is-revealed')}>…</section>
 *
 * The boolean flips true once the element first intersects the viewport and stays true (the
 * reveal never un-plays). Timing/opacity come from the --reveal-* tokens in tokens/motion.css,
 * so the motion is tunable per theme without touching this file.
 *
 * Reduced motion: when `prefers-reduced-motion: reduce` is set at mount the hook short-circuits
 * — no observer is created and `revealed` is immediately true, so content is simply there (the
 * CSS side of the same guarantee lives in motion.css' reduced-motion block). Same immediate
 * fallback applies where IntersectionObserver is unavailable (very old webviews), so content
 * can never be stranded invisible.
 *
 * Zero dependencies. `options` passes straight through to IntersectionObserver
 * (e.g. `{ rootMargin: '-10% 0px' }` to reveal slightly after entry).
 */
export function useRevealOnScroll(options) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const reduceQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const reducedMotion = reduceQuery ? reduceQuery.matches : false;
    // Reveal instantly under reduced motion, or where IntersectionObserver doesn't exist:
    // a scroll effect must never be the thing standing between a user and the content.
    if (reducedMotion || typeof IntersectionObserver !== 'function') {
      setRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setRevealed(true);
        observer.disconnect();
      }
    }, options);
    observer.observe(el);
    return () => observer.disconnect();
    // Options are read once at mount, like an IntersectionObserverInit passed to setup code;
    // changing them dynamically is not a supported pattern for a one-shot reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return [ref, revealed];
}
