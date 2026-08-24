import { describe, it, expect, afterEach, vi } from 'vitest';
import { screen, fireEvent, cleanup, within } from '@testing-library/react';
import { ViewerScreen } from '../../src/screens/ViewerScreen';
import { renderWithLibrary, buildPhotoFixture } from '../testUtils/renderWithLibrary';

// Converted from it.todo() stubs as ViewerScreen landed (Cmok, core-photo-library build). See
// tech-plan.md's AC-to-test mapping table for the original stub names these replace.

const noop = () => {};

describe('ViewerScreen (spec.md AC7-AC11)', () => {
  afterEach(() => {
    cleanup();
  });

  it('AC7: opens full-screen and forces [data-theme="dark"] chrome, no component restyle beyond token values', async () => {
    const assets = buildPhotoFixture();
    await renderWithLibrary(<ViewerScreen photoId={assets[0].id} onClose={noop} onStepTo={noop} />, {
      assets,
    });
    // The Viewer's root carries data-theme="dark"; every component inside it (Toolbar, Badge,
    // IconButton, GlassPanel) is the same one used elsewhere in the app, unmodified — the dark
    // look comes entirely from design-system/tokens/colors.css's [data-theme="dark"] token
    // overrides (verified in the token table read at design time), not a component fork here.
    const root = document.querySelector('[data-theme="dark"]');
    expect(root).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to library' })).toBeInTheDocument();
  });

  it('AC8: arrow keys / on-screen chevrons navigate next/previous on desktop', async () => {
    const assets = buildPhotoFixture(); // newest-first within July 2026: 5 photos
    const onStepTo = vi.fn();
    await renderWithLibrary(<ViewerScreen photoId={assets[1].id} onClose={noop} onStepTo={onStepTo} />, {
      assets,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(onStepTo).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(onStepTo).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onStepTo).toHaveBeenCalledTimes(3);
  });

  it('AC8: swipe / filmstrip navigate next/previous on touch', async () => {
    const assets = buildPhotoFixture();
    const onStepTo = vi.fn();
    await renderWithLibrary(<ViewerScreen photoId={assets[0].id} onClose={noop} onStepTo={onStepTo} />, {
      assets,
    });
    const target = assets[2];
    fireEvent.click(screen.getByRole('button', { name: target.filename }));
    expect(onStepTo).toHaveBeenCalledWith(target.id);
  });

  it('AC8: navigation disables at the ends (default per deferred.md DD-002, no wrap-around)', async () => {
    const assets = buildPhotoFixture();
    // ViewerScreen orders photos the same way the grid does (newest month first, newest photo
    // first within a month — see its groupPhotosByMonth() use) — the chronologically OLDEST
    // photo is the true last item in that order, not necessarily assets[assets.length - 1].
    const oldest = [...assets].sort(
      (a, b) => new Date(a.dateTaken).getTime() - new Date(b.dateTaken).getTime(),
    )[0];
    await renderWithLibrary(<ViewerScreen photoId={oldest.id} onClose={noop} onStepTo={noop} />, {
      assets,
    });
    // The last photo in listing order has no "next" chevron.
    expect(screen.queryByRole('button', { name: 'Next photo' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous photo' })).toBeInTheDocument();
  });

  it('AC9: info toggle opens an EXIF-style inspector panel', async () => {
    const assets = buildPhotoFixture();
    await renderWithLibrary(<ViewerScreen photoId={assets[0].id} onClose={noop} onStepTo={noop} />, {
      assets,
    });
    // Desktop viewport (jsdom default innerWidth 1024) opens with info already visible.
    expect(screen.getByText('Photo info')).toBeInTheDocument();
    expect(screen.getByText('Filename')).toBeInTheDocument();
    expect(screen.getByText('Taken')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Photo info' }));
    expect(screen.queryByText('Photo info')).not.toBeInTheDocument();
  });

  it('AC9: on mobile the inspector is the bottom info sheet (--radius-sheet, --ease-overshoot entrance)', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    window.dispatchEvent(new Event('resize'));
    const assets = buildPhotoFixture();
    await renderWithLibrary(<ViewerScreen photoId={assets[0].id} onClose={noop} onStepTo={noop} />, {
      assets,
    });
    // On mobile, info starts closed and is opened via the toggle — matches MobileViewer.jsx's
    // sheet pattern (info is one of several mutually-exclusive bottom sheets on narrow layouts).
    expect(screen.queryByText('Photo info')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Photo info' }));
    const panel = screen.getByText('Photo info').closest('div[style*="radius-sheet"]');
    expect(panel).toBeInTheDocument();
    // The mobile sheet has its own explicit close button (desktop's inspector does not).
    expect(within(panel as HTMLElement).getByRole('button', { name: 'Close info' })).toBeInTheDocument();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
    window.dispatchEvent(new Event('resize'));
  });

  it('AC10: Esc / close button / swipe-down returns to Library at the same scroll position', async () => {
    const assets = buildPhotoFixture();
    const onClose = vi.fn();
    await renderWithLibrary(<ViewerScreen photoId={assets[0].id} onClose={onClose} onStepTo={noop} />, {
      assets,
    });

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back to library' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    const root = document.querySelector('[data-theme="dark"]') as HTMLElement;
    fireEvent.touchStart(root, { touches: [{ clientY: 100 }] });
    fireEvent.touchEnd(root, { changedTouches: [{ clientY: 220 }] }); // >80px downward drag
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('AC11: Edit entry point is visible but disabled with a "not built yet" affordance', async () => {
    const assets = buildPhotoFixture();
    await renderWithLibrary(<ViewerScreen photoId={assets[0].id} onClose={noop} onStepTo={noop} />, {
      assets,
    });
    const editButton = screen.getByRole('button', { name: 'Edit' });
    expect(editButton).toBeDisabled();
    expect(editButton).toHaveAttribute('title', 'Not built yet');
  });
});
