import { describe, it } from 'vitest';

// Pending — needs SpecSheet, WallGrid, and Badge's `pulse` prop built (Cmok), per
// .tlk/features/2026-08-21-adapt-lumina-galeria-style/tech-plan.md. Written against the
// shared Vite/Vitest toolchain (package.json, design-system/index.js) rather than the
// design-system's generated `_ds_bundle.js` guideline-card mechanism, which has a fixed
// 21-component allowlist and no local regeneration path — it cannot render components this
// feature adds. Import everything through design-system/index.js/.d.ts (add SpecSheet/WallGrid
// there once built, or these imports fail) — never from component internals directly.
describe.todo('Editorial theme new primitives (adapt-lumina-galeria-style)', () => {
  it.todo('SpecSheet: renders label/value rows separated by --stroke-hairline dividers, no background/shadow');
  it.todo('SpecSheet: rows are readable against the editorial canvas (jsdom cannot assert real contrast — assert the rendered hairline colour token resolves, not the pixel result)');
  it.todo('WallGrid: renders children with independent column offsets (asymmetric, not row-aligned)');
  it.todo('WallGrid: AlbumCard/PhotoTile children render unmodified inside WallGrid (layout wrapper only, no prop injection)');
  it.todo('Badge: pulse prop adds the lm-badge--pulse class when variant="dot" pulse is set');
  it.todo('Badge: pulse prop is a no-op class-wise when omitted (existing dot/label/count behaviour unchanged)');
  it.todo('useRevealOnScroll: returns a ref + a boolean/state that flips true once the element intersects (mock IntersectionObserver)');
  it.todo('useRevealOnScroll: reveal is immediate (no transition delay) when prefers-reduced-motion is set');
});
