import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { screen, fireEvent, cleanup } from '@testing-library/react';
import { AppShell } from '../src/App';
import { saveLibraryScrollTop, getLibraryScrollTop } from '../src/lib/scrollMemory';
import { renderWithLibrary, buildPhotoFixture } from './testUtils/renderWithLibrary';

// AC10: "Close ... returns to Library at the same scroll position the user left."
//
// src/lib/scrollMemory.ts is unit-tested directly below — save/get is the actual mechanism AC10
// depends on. The AppShell-level test after it is a real, honest regression guard for the
// user-visible behaviour, but with a caveat worth stating: in the current architecture
// (src/App.tsx), LibraryScreen never unmounts while the Viewer is open — the Viewer renders as
// an overlay on top of it — so the grid's `scrollTop` survives the round trip by simply never
// being touched, independent of whether scrollMemory.ts's save/restore fires. That still proves
// AC10's user-visible contract holds; it does not by itself prove the save/restore code path is
// what's carrying it, which is why the mechanism gets its own direct unit test too — the same
// module is what LibraryScreen would need if it ever legitimately unmounts and remounts (e.g. a
// future change routes through Favourites and back).

describe('scrollMemory (AC10 mechanism)', () => {
  it('getLibraryScrollTop() returns whatever was last saved', () => {
    saveLibraryScrollTop(340);
    expect(getLibraryScrollTop()).toBe(340);
    saveLibraryScrollTop(0);
    expect(getLibraryScrollTop()).toBe(0);
  });
});

function stubElementSize(width: number, height: number) {
  for (const prop of ['clientWidth', 'offsetWidth'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, value: width });
  }
  for (const prop of ['clientHeight', 'offsetHeight'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, value: height });
  }
}

describe('AC10: Library scroll position survives opening and closing the Viewer (AppShell)', () => {
  beforeEach(() => {
    stubElementSize(1200, 800);
  });

  afterEach(() => {
    cleanup();
  });

  it('the grid keeps its scrollTop across an Esc-closed Viewer round trip', async () => {
    const assets = buildPhotoFixture();
    await renderWithLibrary(<AppShell />, { assets });

    const grid = screen.getByRole('grid', { name: 'Photo library' });
    grid.scrollTop = 340;
    fireEvent.scroll(grid);

    const tile = screen.getAllByRole('button', { name: /IMG_/ })[0];
    fireEvent.click(tile);
    expect(screen.getByRole('button', { name: 'Back to library' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Back to library' })).not.toBeInTheDocument();

    const gridAfterClose = screen.getByRole('grid', { name: 'Photo library' });
    expect(gridAfterClose.scrollTop).toBe(340);
  });
});
