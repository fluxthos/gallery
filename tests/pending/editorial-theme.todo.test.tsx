import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, within, cleanup, act } from '@testing-library/react';
import type { RefObject } from 'react';
import { SpecSheet, WallGrid, Badge, AlbumCard, PhotoTile, useRevealOnScroll } from 'design-system';

// Converted from it.todo() stubs as the pieces landed (Cmok, adapt-lumina-galeria-style build).
// See tech-plan.md's criteria-to-verification table for the original stub names these replace.
// Component behaviour runs here because _ds_bundle.js cannot: it is generated output with a
// fixed 21-component list and no local regeneration path (tech-plan.md Known gaps), so
// SpecSheet/WallGrid/useRevealOnScroll/pulse exist only as source. Everything imports through
// the design-system barrel — never component internals (_adherence.oxlintrc.json).

const uiCss = () =>
  readFileSync(resolve(__dirname, '../../design-system/components/ui.css'), 'utf8');
const colorsCss = () =>
  readFileSync(resolve(__dirname, '../../design-system/tokens/colors.css'), 'utf8');

/** jsdom resolves neither real CSS cascade nor computed paint, so pixel-level contrast is not
 * assertable here (kept honest per the original stub wording). What IS assertable: the rules
 * exist, wire the right tokens, and the editorial values landed in tokens/colors.css. */
function editorialBlock(css: string): string {
  const start = css.indexOf('[data-theme~="editorial"]{');
  expect(start).toBeGreaterThan(-1);
  const end = css.indexOf('\n}', start);
  return css.slice(start, end);
}

describe('Editorial theme new primitives (adapt-lumina-galeria-style)', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('SpecSheet: renders label/value rows separated by --stroke-hairline dividers, no background/shadow', () => {
    const { container } = render(
      <SpecSheet
        title="Exhibition details"
        rows={[
          { label: 'Photographs', value: '24' },
          { label: 'Camera', value: 'Leica M6' },
          { label: 'On view', value: '14 March – 30 April' },
        ]}
      />,
    );
    // Structure: one row per entry, label + value pairs inside.
    const rows = container.querySelectorAll('.lm-spec-sheet__row');
    expect(rows.length).toBe(3);
    expect(screen.getByText('Photographs')).toBeTruthy();
    expect(screen.getByText('Leica M6')).toBeTruthy();
    expect(container.querySelector('.lm-spec-sheet__title')?.textContent).toBe(
      'Exhibition details',
    );
    // Semantic markup: definition list, dt/dd pairs.
    expect(container.querySelector('dl.lm-spec-sheet')).toBeTruthy();
    expect(rows[0].querySelector('dt')).toBeTruthy();
    expect(rows[0].querySelector('dd')).toBeTruthy();

    // The divider wiring lives in ui.css and reads exactly the hairline token; the sheet
    // itself declares neither background nor shadow anywhere ("spec sheet, not card").
    const css = uiCss();
    expect(css).toMatch(/\.lm-spec-sheet__row\{[^}]*border-top:var\(--border-hairline\) solid var\(--stroke-hairline\)/);
    const sheetRule = css.match(/\.lm-spec-sheet\{([^}]*)\}/);
    expect(sheetRule).toBeTruthy();
    expect(sheetRule![1]).not.toMatch(/background|box-shadow/);
  });

  it('SpecSheet: hairline colour token resolves to ink-based editorial values (jsdom cannot assert real contrast — the rendered rule references the token, the theme block pins its value)', () => {
    // Editorial scope redefines the ladder as ink strokes (#141413-based), visible on white.
    const block = editorialBlock(colorsCss());
    expect(block).toContain('--stroke-hairline:rgba(20,20,19,.14)');
    // Glass edges went quieter (.10) when real frost returned — measured/decided 2026-08-26,
    // see the glass-revision test below.
    expect(block).toContain('--glass-stroke:rgba(20,20,19,.10)');
    // Zero regression: the DEFAULT theme keeps its own blue-grey glass-calibrated value...
    expect(colorsCss()).toContain('--stroke-hairline:rgba(18,23,30,.08)');
    // ...and the dark scope keeps light-on-dark strokes for the immersive viewer.
    expect(colorsCss()).toMatch(/\[data-theme~="dark"\]\{[^}]*--stroke-hairline:rgba\(255,255,255,\.09\)/);
  });

  it('Editorial 2026-08-26 rebuild: monochrome ink accent, achromatic surfaces, measured from luminagaleria.com (guidelines/editorial-source-material.md)', () => {
    const block = editorialBlock(colorsCss());
    // The source site's chrome carries no hue: solid buttons are #111111/white, links are ink.
    expect(block).toContain('--accent:#111111');
    expect(block).toContain('--accent-contrast:#FFFFFF');
    expect(block).toContain('--text-accent:#141413');
    // Achromatic interaction tints and sunken step (no blue cast on the pure-white canvas).
    expect(block).toContain('--surface-sunken:#EDEDEB');
    expect(block).toContain('--surface-hover:rgba(20,20,19,.045)');
    // Azure is NOT redefined here — it simply stops applying under editorial.
    expect(block).not.toContain('--accent:var(--azure');
  });

  it('Editorial × dark curated combination: ink-as-canvas palette resolves on the app root\'s combined "editorial dark" value via a same-element 0,2,0 block', () => {
    const css = colorsCss();
    expect(css).toMatch(/\[data-theme~="editorial"\]\[data-theme~="dark"\]\{[^}]*--bg-canvas:#141413/);
    expect(css).toMatch(/\[data-theme~="editorial"\]\[data-theme~="dark"\]\{[^}]*--text-primary:#F0EEE9/);
    expect(css).toMatch(/\[data-theme~="editorial"\]\[data-theme~="dark"\]\{[^}]*--accent:#F0EEE9/);
    expect(css).toMatch(/\[data-theme~="editorial"\]\[data-theme~="dark"\]\{[^}]*--accent-contrast:#141413/);
    // The ancestor/descendant composition still serves the Viewer's nested dark element.
    expect(css).toContain('[data-theme~="editorial"] [data-theme~="dark"]');
  });

  it('Editorial glass revision (measured/decided 2026-08-26 — chrome is frosted glass on the source site, user UAT correction): light chrome is white frost again, on-media dim stays dark', () => {
    const block = editorialBlock(colorsCss());
    // White frost at the default theme's own strengths — NOT opaque surfaces.
    expect(block).toContain('--glass-strong:rgba(255,255,255,.74)');
    expect(block).toContain('--glass:rgba(255,255,255,.58)');
    expect(block).toContain('--glass-soft:rgba(255,255,255,.42)');
    // On-media controls keep dark ink-alpha (white frost would wash the photo out).
    expect(block).toContain('--glass-dim:var(--gray-900)');
    // Quieter ink edge lines now that they sit against blurred content.
    expect(block).toContain('--glass-stroke:rgba(20,20,19,.10)');
    expect(block).toContain('--glass-stroke-outer:rgba(20,20,19,.06)');
    // The opaque collapse of the first rebuild is gone from the light scope entirely.
    expect(block).not.toMatch(/--glass-(?:strong|soft):var\(--surface/);
  });

  it('Editorial glass revision 2026-08-26: warm dark frost in BOTH editorial-dark compositions; blur ladder restored while shadows stay flat (frost, not cards)', () => {
    const css = colorsCss();
    // Same-element combined block (the app root's "editorial dark" value)...
    expect(css).toMatch(/\[data-theme~="editorial"\]\[data-theme~="dark"\]\{[^}]*--glass-strong:rgba\(27,26,25,\.74\)/);
    expect(css).toMatch(/\[data-theme~="editorial"\]\[data-theme~="dark"\]\{[^}]*--glass:rgba\(27,26,25,\.58\)/);
    expect(css).toMatch(/\[data-theme~="editorial"\]\[data-theme~="dark"\]\{[^}]*--glass-soft:rgba\(27,26,25,\.42\)/);
    // ...and the ancestor/descendant block serving the Viewer's nested dark element — same frost.
    expect(css).toMatch(/\[data-theme~="editorial"\] \[data-theme~="dark"\]\{[^}]*--glass-strong:rgba\(27,26,25,\.74\)/);
    // On-media dim stays near-opaque dark in both blocks.
    expect(css).toMatch(/\[data-theme~="editorial"\]\[data-theme~="dark"\]\{[^}]*--glass-dim:rgba\(10,10,9,\.72\)/);

    const effectsCss = () =>
      readFileSync(resolve(__dirname, '../../design-system/tokens/effects.css'), 'utf8');
    const effects = effectsCss();
    const block = effects.slice(
      effects.indexOf('[data-theme~="editorial"]{'),
      effects.indexOf('\n}', effects.indexOf('[data-theme~="editorial"]{')),
    );
    // Blur is no longer zeroed under editorial — the base :root ladder (12/20/32/48) inherits,
    // which is what makes colors.css's frost actually blur what slides beneath it.
    expect(block).not.toContain('--blur-sm');
    expect(block).not.toContain('--blur-md');
    expect(block).not.toContain('--blur-lg');
    expect(block).not.toContain('--blur-xl');
    expect(effects).toContain('--blur-sm:12px');
    expect(effects).toContain('--blur-xl:48px');
    // Shadows STAY flat: the source's glass has no drop shadows.
    expect(block).toContain('--shadow-glass:0 0 0 transparent');
    expect(block).toContain('--shadow-inset-top:0 0 0 transparent');
    // The descendant reassertion keeps that flattening order-independent for the Viewer's
    // nested dark div (which redefines all seven shadow tokens itself).
    expect(effects).toMatch(/\[data-theme~="editorial"\] \[data-theme~="dark"\]\{[^}]*--shadow-glass:0 0 0 transparent/);
  });

  it('Editorial serif headline roles (measured/decided 2026-08-26 UAT correction): title/display ROLES go Fraunces under [editorial]; body/label/caption stay Manrope', () => {
    const typographyCss = readFileSync(
      resolve(__dirname, '../../design-system/tokens/typography.css'),
      'utf8',
    );
    const start = typographyCss.indexOf('[data-theme~="editorial"]{');
    expect(start).toBeGreaterThan(-1);
    const block = typographyCss.slice(start, typographyCss.indexOf('\n}', start));
    // Titles: weight 500, serif, SAME sizes as the base ladder.
    expect(block).toContain('--type-title-lg:var(--fw-medium) var(--fs-28)/var(--lh-snug) var(--font-serif)');
    expect(block).toContain('--type-title-md:var(--fw-medium) var(--fs-22)/var(--lh-snug) var(--font-serif)');
    expect(block).toContain('--type-title-sm:var(--fw-medium) var(--fs-18)/var(--lh-snug) var(--font-serif)');
    // Displays: weight 400, serif.
    expect(block).toContain('--type-display-xl:var(--fw-regular) var(--fs-60)/var(--lh-tight) var(--font-serif)');
    expect(block).toContain('--type-display-lg:var(--fw-regular) var(--fs-44)/var(--lh-tight) var(--font-serif)');
    expect(block).toContain('--type-display-md:var(--fw-regular) var(--fs-34)/var(--lh-snug) var(--font-serif)');
    // Headline tracking takes the register's character via the tracking tokens components consume.
    expect(block).toContain('--tracking-display:var(--tracking-editorial)');
    expect(block).toContain('--tracking-title:var(--tracking-editorial)');
    // Zero regression: the DEFAULT role ladder stays sans at its original weights/sizes.
    expect(typographyCss).toContain('--type-display-lg:var(--fw-extralight) var(--fs-44)/var(--lh-tight) var(--font-sans)');
    expect(typographyCss).toContain('--type-title-sm:var(--fw-semibold) var(--fs-18)/var(--lh-snug) var(--font-sans)');
    expect(typographyCss).toContain('--tracking-title:-.015em');
  });

  it('Editorial radius rebuild: the sharp ladder is 0px (measured — the source rounds nothing); pill anatomy survives', () => {
    const radiusCss = readFileSync(resolve(__dirname, '../../design-system/tokens/radius.css'), 'utf8');
    const block = radiusCss.slice(
      radiusCss.indexOf('[data-theme~="editorial"]{'),
      radiusCss.indexOf('\n}', radiusCss.indexOf('[data-theme~="editorial"]{')),
    );
    expect(block).toContain('--radius-md:0px');
    expect(block).toContain('--radius-tile:0px');
    expect(block).toContain('--radius-sheet:0px');
    expect(radiusCss).toContain('--radius-pill:999px');
  });

  it('WallGrid: renders children with independent column offsets (asymmetric, not row-aligned)', () => {
    const { container } = render(
      <WallGrid columns={3}>
        {['a', 'b', 'c', 'd', 'e', 'f'].map((id) => (
          <div key={id} data-testid={`wall-${id}`} />
        ))}
      </WallGrid>,
    );
    const cols = Array.from(container.querySelectorAll<HTMLElement>('.lm-wall-grid__col'));
    expect(cols.length).toBe(3);
    // Every child survives the distribution.
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) {
      expect(screen.getByTestId(`wall-${id}`)).toBeTruthy();
    }
    // Offsets step progressively down the page: 0, then one stagger unit per column index —
    // the asymmetry IS the criterion (equal offsets would be a row-aligned grid).
    const steps = cols.map((col) => {
      const raw = col.style.getPropertyValue('--wall-offset');
      const m = raw.match(/calc\((\d+) \*/);
      return m ? Number(m[1]) : NaN;
    });
    expect(steps).toEqual([0, 1, 2]);
    // Fewer children than columns: no phantom empty columns.
    const { container: two } = render(
      <WallGrid columns={4}>
        <div data-testid="only-one" />
      </WallGrid>,
    );
    expect(two.querySelectorAll('.lm-wall-grid__col').length).toBe(1);
  });

  it('WallGrid: AlbumCard/PhotoTile children render unmodified inside WallGrid (layout wrapper only, no prop injection)', () => {
    const { container: soloAlbum } = render(<AlbumCard title="Ocean Spray" count={24} />);
    const { container: soloTile } = render(<PhotoTile src="x.jpg" alt="Dune" />);
    const soloAlbumCls = soloAlbum.querySelector('.lm-album')?.className ?? '';
    const soloTileCls = soloTile.querySelector('.lm-tile')?.className ?? '';

    const { container } = render(
      <WallGrid columns={2}>
        <AlbumCard title="Ocean Spray" count={24} />
        <PhotoTile src="x.jpg" alt="Dune" />
        <div data-testid="plain">Plain</div>
      </WallGrid>,
    );
    // Same classes rendered standalone vs wrapped — WallGrid changed nothing about them.
    expect(container.querySelector('.lm-album')?.className).toBe(soloAlbumCls);
    expect(container.querySelector('.lm-tile')?.className).toBe(soloTileCls);
    // Scoped to this render: the solo reference renders above are still mounted document-wide.
    expect(within(container).getByText('Ocean Spray')).toBeTruthy();
    expect(within(container).getByText('Plain').getAttribute('data-testid')).toBe('plain');
  });

  it('Badge: pulse prop adds the lm-badge--pulse class when variant="dot" pulse is set', () => {
    const { container } = render(<Badge variant="dot" tone="success" pulse />);
    const el = container.querySelector('.lm-badge');
    expect(el).toBeTruthy();
    expect(el!.className).toContain('lm-badge--pulse');
    expect(el!.className).toContain('lm-badge--dot');
    // Destructured, not spread: the boolean must never reach the DOM span as an attribute
    // (React warns on non-boolean DOM attributes — the carry-forward behind this assertion).
    expect(el!.hasAttribute('pulse')).toBe(false);
  });

  it('Badge: pulse prop is a no-op class-wise when omitted (existing dot/label/count behaviour unchanged)', () => {
    const { container } = render(
      <>
        <Badge>Synced</Badge>
        <Badge variant="count">12</Badge>
        <Badge variant="dot" tone="success" />
        <Badge variant="dot" tone="warning" pulse={false} />
      </>,
    );
    const badges = Array.from(container.querySelectorAll('.lm-badge'));
    expect(badges.length).toBe(4);
    expect(badges.every((el) => !el.className.includes('lm-badge--pulse'))).toBe(true);
    // Existing behaviour intact: count renders its number, dot stays an empty marker.
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Synced')).toBeTruthy();
    for (const dot of badges.filter((el) => el.className.includes('lm-badge--dot'))) {
      expect(dot.textContent).toBe('');
    }
  });

  it('useRevealOnScroll: returns a ref + a boolean/state that flips true once the element intersects (mock IntersectionObserver)', () => {
    class MockIntersectionObserver {
      static instances: MockIntersectionObserver[] = [];
      callback: IntersectionObserverCallback;
      observed: Element[] = [];
      disconnected = false;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        MockIntersectionObserver.instances.push(this);
      }
      observe(el: Element) {
        this.observed.push(el);
      }
      unobserve() {}
      disconnect() {
        this.disconnected = true;
      }
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));

    function RevealHarness() {
      const [ref, revealed] = useRevealOnScroll();
      return (
        <div ref={ref as RefObject<HTMLDivElement>} data-testid="reveal-target">
          {revealed ? 'revealed' : 'ghost'}
        </div>
      );
    }
    const { unmount } = render(<RevealHarness />);
    const target = screen.getByTestId('reveal-target');
    expect(target.textContent).toBe('ghost');

    expect(MockIntersectionObserver.instances.length).toBe(1);
    const instance = MockIntersectionObserver.instances[0];
    expect(instance.observed).toContain(target);

    act(() => {
      instance.callback(
        [{ isIntersecting: true } as unknown as IntersectionObserverEntry],
        instance as unknown as IntersectionObserver,
      );
    });
    expect(target.textContent).toBe('revealed');

    unmount();
    expect(instance.disconnected).toBe(true);
  });

  it('useRevealOnScroll: reveal is immediate (no transition delay) when prefers-reduced-motion is set', () => {
    const observerSpy = vi.fn();
    vi.stubGlobal('IntersectionObserver', observerSpy);
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({ matches: true }),
    );

    function RevealHarness() {
      const [ref, revealed] = useRevealOnScroll();
      return (
        <div ref={ref as RefObject<HTMLDivElement>} data-testid="rm-target">
          {revealed ? 'revealed' : 'ghost'}
        </div>
      );
    }
    render(<RevealHarness />);
    // Revealed synchronously at mount, and no IntersectionObserver was ever constructed —
    // the scroll effect must not stand between a reduced-motion user and the content.
    expect(screen.getByTestId('rm-target').textContent).toBe('revealed');
    expect(observerSpy).not.toHaveBeenCalled();
  });
});
