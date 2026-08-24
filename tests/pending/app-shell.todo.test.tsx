import { describe, it, expect, afterEach } from 'vitest';
import { screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { AppShell } from '../../src/App';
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

  it('AC1: Favourites/Albums/Sources route to a "not built yet" placeholder, not a broken link', async () => {
    setViewportWidth(1440);
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    fireEvent.click(screen.getByRole('button', { name: 'Favourites' }));
    expect(screen.getByText('Favourites is not built yet')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Albums' }));
    expect(screen.getByText('Albums is not built yet')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sources' }));
    expect(screen.getByText('Sources is not built yet')).toBeInTheDocument();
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
});
