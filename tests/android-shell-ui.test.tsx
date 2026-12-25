import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { screen, cleanup, fireEvent, act, waitFor } from '@testing-library/react';
import { renderWithLibrary } from './testUtils/renderWithLibrary';
import { ViewerScreen } from '../src/screens/ViewerScreen';
import { LibraryScreen } from '../src/screens/LibraryScreen';
import { AppShell } from '../src/App';
import { ToastHost } from '../src/app/ToastHost';
import { saveFavouriteIds, loadFavouriteIds, clearFavouritesForTests } from '../src/favourites/store';
import { createNoopCache } from '../src/storage/types';
import type { PhotoAsset, PhotoSource, PhotoSourcePermissionState } from '../src/photo-source/types';

// Screens are driven through a hand-rolled source so these tests do not depend on the bridge
// adapter (covered in android-shell-source.test.ts). Casts cover members the build adds.

const asset = (id: string, extra: Partial<PhotoAsset> = {}): PhotoAsset => ({
  id,
  filename: `${id}.jpg`,
  dateTaken: `2026-12-${id === 'i1' ? '24' : '23'}T10:00:00Z`,
  widthPx: 10,
  heightPx: 10,
  isRaw: false,
  isHeic: false,
  isVideo: false,
  ...extra,
});

function shellSource(
  assets: PhotoAsset[],
  access: Record<string, unknown> = { granted: true },
  extra: Record<string, unknown> = {},
) {
  const source = {
    channel: 'android-shell',
    requestAccess: vi.fn(async () => ({ granted: true, canRequest: true })),
    queryAccess: vi.fn(async () => ({ canRequest: true, ...access }) as PhotoSourcePermissionState),
    list: vi.fn(async () => assets),
    thumbnail: async () => new Blob(['x']),
    read: async () => new Blob(['x']),
    mediaUrl: (id: string) => `/_media/file/${id}`,
    openSettings: vi.fn(async () => {}),
    trash: vi.fn(async () => 'trashed'),
    ...extra,
  };
  return source;
}
const as = (s: ReturnType<typeof shellSource>) => s as unknown as PhotoSource;

const noop = () => {};
const click = async (name: RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

async function viewer(source: ReturnType<typeof shellSource>, onStepTo = vi.fn(), onClose = vi.fn()) {
  await renderWithLibrary(
    <>
      <ViewerScreen photoId="i1" onClose={onClose} onStepTo={onStepTo} />
      <ToastHost />
    </>,
    { source: as(source), granted: false },
  );
  return { onStepTo, onClose };
}

beforeEach(() => clearFavouritesForTests());
afterEach(() => {
  cleanup();
  clearFavouritesForTests();
});

describe('access (AC7, AC8)', () => {
  it('asks Android at once on first launch', async () => {
    const source = shellSource([], { granted: false, neverAsked: true });
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      source: as(source),
      granted: false,
    });
    expect(source.requestAccess).toHaveBeenCalledTimes(1);
  });

  it('after a denial shows the prompt and asks only when pressed', async () => {
    const source = shellSource([], { granted: false });
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      source: as(source),
      granted: false,
    });
    expect(source.requestAccess).not.toHaveBeenCalled();
    await click(/allow access/i);
    expect(source.requestAccess).toHaveBeenCalledTimes(1);
  });

  it('when Android no longer asks, offers the system settings', async () => {
    const source = shellSource([], { granted: false, blocked: true });
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      source: as(source),
      granted: false,
    });
    await click(/open settings/i);
    expect(source.openSettings).toHaveBeenCalled();
  });

  it('re-queries access and rescans when the app returns to the foreground', async () => {
    const source = shellSource([asset('i1')]);
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      source: as(source),
      granted: false,
    });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(source.list).toHaveBeenCalledTimes(2));
    expect(source.queryAccess).toHaveBeenCalledTimes(2);
  });
});

describe('failures', () => {
  it('a failed listing keeps every star and the cached library', async () => {
    saveFavouriteIds(['i1', 'i9']);
    const cache = { ...createNoopCache(), putAll: vi.fn(async () => {}) };
    const list = vi.fn(async () => {
      throw new Error('failed');
    });
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      source: as(shellSource([], { granted: true }, { list })),
      cache,
      granted: false,
    });
    expect(screen.getByText('Photos did not load')).toBeInTheDocument();
    expect(loadFavouriteIds()).toEqual(['i1', 'i9']);
    expect(cache.putAll).not.toHaveBeenCalled();
  });

  it('an undecodable HEIC says it cannot be opened', async () => {
    const thumbnail = async () => {
      throw new Error('404');
    };
    await viewer(shellSource([asset('i1', { isHeic: true })], { granted: true }, { thumbnail }));
    expect(screen.getByText("This photo can't be opened")).toBeInTheDocument();
  });
});

describe('favourites without access (AC18)', () => {
  it('keeps every star', async () => {
    saveFavouriteIds(['i1', 'i9']);
    await renderWithLibrary(<div />, { source: as(shellSource([], { granted: false })), granted: false });
    expect(loadFavouriteIds()).toEqual(['i1', 'i9']);
  });
});

describe('viewer delete (AC13, AC14, AC19)', () => {
  const two = [asset('i1'), asset('i2')];

  it('confirms, trashes, unstars, steps on and reports', async () => {
    saveFavouriteIds(['i1']);
    const source = shellSource(two, { granted: true });
    const { onStepTo } = await viewer(source);
    await click(/move to trash/i);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('i1.jpg');
    expect(document.activeElement).toHaveTextContent(/cancel/i);
    expect(source.trash).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(dialog.querySelectorAll('button')[1]!);
    });
    expect(source.trash).toHaveBeenCalledWith('i1');
    expect(onStepTo).toHaveBeenCalledWith('i2');
    expect(loadFavouriteIds()).toEqual([]);
    expect(screen.getByText('Moved to trash')).toBeInTheDocument();
  });

  it('closes after trashing the last item', async () => {
    const { onClose } = await viewer(shellSource([asset('i1')]));
    await click(/move to trash/i);
    await act(async () => {
      fireEvent.click(screen.getByRole('alertdialog').querySelectorAll('button')[1]!);
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('Cancel and Escape change nothing and do not close the viewer', async () => {
    const source = shellSource(two);
    const { onClose } = await viewer(source);
    await click(/move to trash/i);
    await click(/cancel/i);
    await click(/move to trash/i);
    await act(async () => {
      fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(source.trash).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each([
    ['Android refusal', async () => 'cancelled', null],
    [
      'failure',
      async () => {
        throw new Error('failed');
      },
      'Not moved to trash',
    ],
  ])('%s keeps the item', async (_name, trash, message) => {
    saveFavouriteIds(['i1']);
    const { onStepTo, onClose } = await viewer(shellSource(two, { granted: true }, { trash: vi.fn(trash) }));
    await click(/move to trash/i);
    await act(async () => {
      fireEvent.click(screen.getByRole('alertdialog').querySelectorAll('button')[1]!);
    });
    expect(onStepTo).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(loadFavouriteIds()).toEqual(['i1']);
    expect(screen.queryByText('Moved to trash')).toBeNull();
    if (message) expect(screen.getByText(message)).toBeInTheDocument();
  });

  it('hides Download original in the shell', async () => {
    await viewer(shellSource(two));
    expect(screen.queryByRole('button', { name: /download original/i })).toBeNull();
  });
});

describe('video (AC10)', () => {
  it('plays from the media URL with controls and no autoplay', async () => {
    await viewer(shellSource([asset('i1', { isVideo: true, filename: 'clip.mp4' })]));
    const video = document.querySelector('video')!;
    expect(video).not.toBeNull();
    expect(video.getAttribute('src')).toBe('/_media/file/i1');
    expect(video.controls).toBe(true);
    expect(video.autoplay).toBe(false);
    await act(async () => {
      fireEvent.error(video);
    });
    expect(screen.getByText("This video can't be played here")).toBeInTheDocument();
  });
});

describe('sources (AC12)', () => {
  it('shows the device with no folder actions', async () => {
    await renderWithLibrary(<AppShell />, { source: as(shellSource([])), granted: false });
    await click(/sources/i);
    expect(screen.getByText('Device photos')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /choose folder|forget source/i })).toBeNull();
  });
});

describe('Android Back through history (AC17)', () => {
  it('returns from another destination to Library', async () => {
    await renderWithLibrary(<AppShell />, { source: as(shellSource([])), granted: false });
    await click(/sources/i);
    expect(screen.getByTestId('sources-screen')).toBeInTheDocument();
    await act(async () => {
      window.history.back();
    });
    await waitFor(() => expect(screen.queryByTestId('sources-screen')).toBeNull());
  });
});
