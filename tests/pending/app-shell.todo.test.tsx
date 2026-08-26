import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { screen, fireEvent, render, cleanup, act, within } from '@testing-library/react';
import { AppShell } from '../../src/App';
import { NavItem } from 'design-system';
import { renderWithLibrary, buildPhotoFixture } from '../testUtils/renderWithLibrary';

// Converted from it.todo() stubs as the real app shell landed (Cmok, core-photo-library build).
// See tech-plan.md's AC-to-test mapping table for the original stub names these replace.

function setViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  act(() => {
    window.dispatchEvent(new Event('resize'));
  });
}

describe('App shell (spec.md AC1-AC2)', () => {
  afterEach(() => {
    cleanup();
    setViewportWidth(1024);
  });

  it('AC1: renders title bar + sidebar NavItem rows for Library/Favourites/Albums/Sources', async () => {
    setViewportWidth(1440);
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    expect(screen.getByText('Flux Gallery')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /All photos/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Favourites' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Albums' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sources' })).toBeInTheDocument();
  });

  it('AC1: Favourites/Albums route to a "not built yet" placeholder, not a broken link', async () => {
    setViewportWidth(1440);
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    fireEvent.click(screen.getByRole('button', { name: 'Favourites' }));
    expect(screen.getByText('Favourites is not built yet')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Albums' }));
    expect(screen.getByText('Albums is not built yet')).toBeInTheDocument();

    // Sources left the placeholder set in the settings-screen feature (its AC16 turns the
    // destination into the real source manager; its own todo suite covers that screen).
  });

  it('AC2: sidebar collapses to the 64px icon rail at the documented breakpoint and expands back', async () => {
    setViewportWidth(900); // 768-1119px: rail range
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    const sidebar = () => within(screen.getByTestId('app-sidebar'));
    // Collapsed rows are icon-only — NavItem drops the visible label span entirely and moves the
    // text to aria-label instead (still accessible, just not rendered as text content). Scoped to
    // the sidebar specifically since LibraryScreen's own toolbar also renders "All photos".
    expect(sidebar().queryByText('All photos')).not.toBeInTheDocument();
    expect(sidebar().getByRole('button', { name: 'All photos' })).toBeInTheDocument();

    setViewportWidth(1440); // full sidebar range
    expect(sidebar().getByText('All photos')).toBeInTheDocument();
  });

  it('AC2: shows the bottom TabBar instead of the sidebar at mobile/folded widths', async () => {
    setViewportWidth(390);
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    // AppSidebar's Library row is labelled "All photos" (with a photo-count badge); AppTabBar's
    // is labelled "Library" — distinct accessible names, so their presence disambiguates which
    // nav is actually rendered.
    expect(screen.queryByRole('button', { name: /All photos/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Library' })).toBeInTheDocument();
  });

  it('spec D9: informational states render flat and centered — no glass card chrome', async () => {
    setViewportWidth(1440);
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    fireEvent.click(screen.getByRole('button', { name: 'Favourites' }));
    // The placeholder container must be a plain centered box, not a GlassPanel: GlassPanel always
    // carries the `lm-glass` class (hairline + shadow + backdrop blur), so its absence here is
    // the regression guard for D9's "flat, no card chrome".
    const title = screen.getByText('Favourites is not built yet');
    const container = title.parentElement as HTMLElement;
    expect(container).not.toHaveClass('lm-glass');
    expect(container.style.display).toBe('flex');
    expect(container.style.flexDirection).toBe('column');
    expect(container.style.alignItems).toBe('center');
    expect(container.style.justifyContent).toBe('center');

    // Pixel-audit follow-up (2026-08-26): on narrow shells the flat-center text clipped past the
    // right edge unwrapped — the container was content-box, so width:100% + the 32px paddings put
    // its border box at viewport+64px. These structural guards pin the fix; jsdom does no layout,
    // so the *rendered* wrap itself cannot be asserted here — box-sizing:border-box +
    // padding-compensated max-width is what makes the border box fit the viewport while keeping
    // desktop's exact 380px text column inside a 444px box.
    expect(container.style.boxSizing).toBe('border-box');
    expect(container.style.maxWidth).toBe('calc(380px + 2 * var(--space-8))');
    // Text children clamp to the container so long single-line spans wrap instead of overflowing.
    expect(title.style.maxWidth).toBe('100%');
    expect(title.style.overflowWrap).toBe('break-word');
  });
});

describe('Collapsed nav rail (rail-fix round, 2026-08-26)', () => {
  // User-reported defect: in the 768–1119px icon rail the nav glyphs sat off-centre with dead
  // space to the right, and read small. Root cause: `.lm-nav--collapsed` overrode the base row's
  // `width:100%` with a hardcoded 40px — inside the rail's 48px inner width
  // (--sidebar-w-collapsed 64 minus 2×8 padding) flex-column cross-start alignment parked the
  // button against the left edge — while NavItem rendered its glyph at the expanded variant's
  // size={17}. jsdom does no layout, so these pins assert the structural preconditions: the rule
  // spans the full inner width and the collapsed glyph is sized up.
  const uiCss = () =>
    readFileSync(resolve(process.cwd(), 'design-system/components/ui.css'), 'utf-8');

  afterEach(() => cleanup());

  it('structural pin: .lm-nav--collapsed keeps centering but carries width:100%, never a fixed px width', () => {
    const rule = uiCss().match(/\.lm-nav--collapsed\{([^}]*)\}/);
    expect(rule).toBeTruthy();
    expect(rule![1]).toMatch(/justify-content:center/);
    expect(rule![1]).toMatch(/width:100%/);
    // The regression this guards: consumers size the rail (--sidebar-w-collapsed), not the
    // button — re-hardcoding any px width here reintroduces the off-centre row.
    expect(rule![1]).not.toMatch(/width:\d+px/);
  });

  it('collapsed NavItem renders its icon span at 20×20; expanded stays 17×17', () => {
    const { container, rerender } = render(<NavItem icon="image" label="Favourites" collapsed />);
    const icon = container.querySelector('.lm-icon') as HTMLElement;
    // Icon sets its box inline (`style={{width: size, height: size}}`), so jsdom can assert the
    // rendered values without layout.
    expect(icon.style.width).toBe('20px');
    expect(icon.style.height).toBe('20px');

    rerender(<NavItem icon="image" label="Favourites" />);
    const expandedIcon = container.querySelector('.lm-icon') as HTMLElement;
    expect(expandedIcon.style.width).toBe('17px');
    expect(expandedIcon.style.height).toBe('17px');
  });
});
