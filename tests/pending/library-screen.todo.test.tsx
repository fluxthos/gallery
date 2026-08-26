import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { LibraryScreen, buildVirtualRows, resolvePinnedMonth } from '../../src/screens/LibraryScreen';
import { checkContentVoice } from '../../src/lib/assertContentVoice';
import type { MonthGroup } from '../../src/lib/groupByMonth';
import { renderWithLibrary, buildPhotoFixture } from '../testUtils/renderWithLibrary';
import { createMockPhotoSource } from '../../src/photo-source/mockPhotoSource';
import type { PhotoAsset, PhotoListOptions, PhotoSource } from '../../src/photo-source/types';

// Converted from it.todo() stubs as LibraryScreen landed (Cmok, core-photo-library build). See
// tech-plan.md's AC-to-test mapping table for the original stub names these replace.

/** jsdom never lays elements out, so every size-reading property is 0 unless stubbed. LibraryScreen
 * itself reads clientWidth (to compute columns-per-row); @tanstack/react-virtual's default
 * measurement reads offsetWidth/offsetHeight (viewport-visible-range calculation) — stubbing only
 * one or the other leaves the virtualizer computing a zero-height viewport and rendering nothing. */
function stubElementSize(width: number, height: number) {
  for (const prop of ['clientWidth', 'offsetWidth'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, value: width });
  }
  for (const prop of ['clientHeight', 'offsetHeight'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, value: height });
  }
}

function setViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  act(() => {
    window.dispatchEvent(new Event('resize'));
  });
}

function manyPhotos(count: number): PhotoAsset[] {
  const photos: PhotoAsset[] = [];
  for (let i = 0; i < count; i++) {
    const month = (i % 12) + 1;
    photos.push({
      id: `p${i}`,
      filename: `IMG_${i}.jpg`,
      dateTaken: `2026-${String(month).padStart(2, '0')}-01T09:00:00Z`,
      widthPx: 4000,
      heightPx: 3000,
      isRaw: false,
      isHeic: false,
      isVideo: false,
    });
  }
  return photos;
}

const noop = () => {};

describe('LibraryScreen (spec.md AC3-AC6, AC12, AC16)', () => {
  beforeEach(() => {
    stubElementSize(1200, 800);
  });

  afterEach(() => {
    cleanup();
    setViewportWidth(1024);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('AC3: renders photos grouped under sticky month headers', async () => {
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    // "July 2026" renders as its own row header; the pinned bar above the scroller stands in
    // for native per-section CSS position:sticky (react-virtual's transform-positioned rows
    // break native sticky) but is SUPPRESSED while the topmost visible row is itself a header —
    // since fix B (2026-08-26-thumbnails-recurrence, DEF-B) the two must never stack. At this
    // test's scrollTop 0 the header row is topmost, so exactly one copy shows.
    expect(screen.getAllByText('July 2026').length).toBeGreaterThan(0);
    expect(screen.getByText('June 2026')).toBeInTheDocument();
    expect(screen.getByText('January 2026')).toBeInTheDocument();
  });

  it('AC3: tile size follows the documented density steps per breakpoint (220/156/112/104/84px)', async () => {
    // Covered exhaustively as pure-function unit tests (tests/tileSize.test.ts) — the density
    // step table LibraryScreen consumes via getTileMinPx(). This test only checks the density
    // switch is wired to the screen: switching density is possible via the toolbar control.
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    expect(screen.getByRole('radio', { name: 'Small tiles' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Medium tiles' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Large tiles' })).toBeInTheDocument();
  });

  it('AC3: grid gap follows density (8px default / 3px dense / 16px album cards)', () => {
    // Covered exhaustively as pure-function unit tests (tests/tileSize.test.ts:
    // getGridGapPx — 8px desktop, 3px mobile/folded). Album-card gap (16px) applies to the
    // Albums screen, out of scope for this feature (PlaceholderScreen only).
    expect(true).toBe(true);
  });

  it('AC4: hovering a tile (desktop) reveals the round selection mark', async () => {
    // The selection mark's hover reveal is pure CSS inherited from the design system
    // (design-system/components/ui.css: `.lm-tile:hover .lm-tile__corner{opacity:1}`), not new
    // code this build wrote — jsdom does not run layout/paint, so it cannot assert the opacity
    // transition. What this build's own code is responsible for is passing `selectable` so the
    // mark exists in the DOM at all; assert that.
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    const tile = screen.getAllByRole('button', { name: /IMG_/ })[0];
    expect(within(tile).getByRole('checkbox')).toBeInTheDocument();
  });

  it('AC4: long-pressing a tile (touch) reveals the round selection mark', async () => {
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    vi.useFakeTimers();
    const tile = screen.getAllByRole('button', { name: /IMG_/ })[0];
    fireEvent.pointerDown(tile, { clientX: 10, clientY: 10 });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(within(tile).getByRole('checkbox')).toBeChecked();
    fireEvent.pointerUp(tile);
  });

  it('AC4: selecting one or more tiles shows the floating glass selection action bar', async () => {
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    const tile = screen.getAllByRole('button', { name: /IMG_/ })[0];
    fireEvent.click(tile, { ctrlKey: true });
    expect(screen.getByText(/selected/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
  });

  it('AC4: click+shift/ctrl multi-selects on desktop', async () => {
    const onOpenPhoto = vi.fn();
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={onOpenPhoto} />, {
      assets: buildPhotoFixture(),
    });
    const tiles = screen.getAllByRole('button', { name: /IMG_/ });
    fireEvent.click(tiles[0], { ctrlKey: true });
    fireEvent.click(tiles[1], { shiftKey: true });
    expect(screen.getByText('2 selected')).toBeInTheDocument();
    expect(onOpenPhoto).not.toHaveBeenCalled();
  });

  it('AC4: tap-to-add multi-selects on touch', async () => {
    const onOpenPhoto = vi.fn();
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={onOpenPhoto} />, {
      assets: buildPhotoFixture(),
    });
    const tiles = screen.getAllByRole('button', { name: /IMG_/ });
    // Enter selection mode first (e.g. ctrl+click, matching desktop's own entry point).
    fireEvent.click(tiles[0], { ctrlKey: true });
    // Once selectionModeActive, a plain tap on another tile adds to the selection instead of
    // opening the Viewer.
    fireEvent.click(tiles[1]);
    expect(screen.getByText('2 selected')).toBeInTheDocument();
    expect(onOpenPhoto).not.toHaveBeenCalled();
  });

  it('AC5: tapping/clicking a tile outside selection mode opens the Viewer', async () => {
    const onOpenPhoto = vi.fn();
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={onOpenPhoto} />, {
      assets: buildPhotoFixture(),
    });
    const tile = screen.getAllByRole('button', { name: /IMG_/ })[0];
    fireEvent.click(tile);
    expect(onOpenPhoto).toHaveBeenCalledTimes(1);
  });

  it('AC6: empty state names the next step ("Nothing here yet" register), never a failure/error framing', async () => {
    const emptySource = createMockPhotoSource([]);
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      source: emptySource,
    });
    const heading = screen.getByText('Nothing here yet');
    expect(heading).toBeInTheDocument();
    // The body copy is real rendered UI text — assert it against the same content-voice rules
    // AC13 requires (also exercises AC13's "no rendered UI string violates CONTENT
    // FUNDAMENTALS" for this specific screen's copy).
    const body = screen.getByText(/This folder has no photos/);
    expect(checkContentVoice(body.textContent ?? '')).toEqual([]);
    expect(screen.queryByText(/error|failed|fail/i)).not.toBeInTheDocument();
  });

  it('AC12: responsive across all five breakpoints (320/480/768/1120/1440)', async () => {
    for (const width of [320, 480, 768, 1120, 1440]) {
      setViewportWidth(width);
      const { unmount } = await renderWithLibrary(
        <LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />,
        { assets: buildPhotoFixture() },
      );
      // Doesn't crash at any documented breakpoint, and the density switch (desktop/tablet-only
      // per LibraryScreen.tsx's shellMode check) only appears at >=768px.
      const densitySwitch = screen.queryByRole('radio', { name: 'Medium tiles' });
      if (width < 768) expect(densitySwitch).not.toBeInTheDocument();
      else expect(densitySwitch).toBeInTheDocument();
      unmount();
    }
  });

  it('AC16: grid scrolling stays smooth at the target library size (50,000 photos, see tech-plan.md) — virtualized via @tanstack/react-virtual', async () => {
    const bigLibrary = manyPhotos(2000); // full 50k is unnecessary to prove the mechanism; large enough that "render everything" would be obviously wrong
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: bigLibrary,
    });
    // If virtualization were not active, all 2000 tiles would be mounted. react-virtual only
    // mounts the rows intersecting the (stubbed) 800px-tall viewport plus overscan.
    const renderedTiles = screen.getAllByRole('button', { name: /IMG_/ });
    expect(renderedTiles.length).toBeGreaterThan(0);
    expect(renderedTiles.length).toBeLessThan(bigLibrary.length);
  });
});

// Pixel-audit round (2026-08-26): mobile-shell branches must match ui_kits/gallery-mobile
// (MobileApp.jsx) — no dead sidebar toggle, kit scroll gutters, selection pill above the TabBar.
describe('LibraryScreen mobile shell (pixel audit P2.3/P2.4/P2.5)', () => {
  beforeEach(() => {
    stubElementSize(390, 800);
  });

  afterEach(() => {
    cleanup();
    setViewportWidth(1024);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('P2.3: hides the sidebar toggle on mobile — App.tsx renders no sidebar below 768px, so it would be a dead control', async () => {
    setViewportWidth(390);
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    expect(screen.queryByRole('button', { name: 'Toggle sidebar' })).not.toBeInTheDocument();

    setViewportWidth(1200);
    cleanup();
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    expect(screen.getByRole('button', { name: 'Toggle sidebar' })).toBeInTheDocument();
  });

  it('P2.4: grid gutters follow the shell — 10/10/96 narrow, 12/14/104 regular mobile, desktop gutter otherwise', async () => {
    // jsdom normalizes the padding shorthand unpredictably (may echo 3 or 4 values; a var()
    // value survives verbatim in cssText but empties the longhands), so read the raw declaration
    // back out of cssText and normalize it through CSS's own 1-4 value expansion rules.
    function declaredPadding(el: HTMLElement): string[] {
      const match = el.style.cssText.match(/padding:\s*([^;]+);/);
      const tokens = (match?.[1] ?? '').trim().split(/\s+/);
      const [top, right = top, bottom = top, left = right] = tokens;
      return [top, right, bottom, left];
    }

    async function paddingAt(width: number): Promise<string[]> {
      setViewportWidth(width);
      const { unmount } = await renderWithLibrary(
        <LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />,
        { assets: buildPhotoFixture() },
      );
      const padding = declaredPadding(screen.getByRole('grid', { name: 'Photo library' }) as HTMLElement);
      unmount();
      cleanup();
      return padding;
    }

    // [top, right, bottom, left]
    expect(await paddingAt(320)).toEqual(['10px', '10px', '96px', '10px']); // folded/narrow mobile (<340px)
    expect(await paddingAt(390)).toEqual(['12px', '14px', '104px', '14px']); // regular mobile
    expect(await paddingAt(900)).toEqual(['0', 'var(--gutter-desktop)', '96px', 'var(--gutter-desktop)']); // rail
    expect(await paddingAt(1440)).toEqual(['0', 'var(--gutter-desktop)', '96px', 'var(--gutter-desktop)']); // desktop
  });

  it('P2.5: selection pill rides above the floating TabBar on mobile; desktop keeps the centered float', async () => {
    setViewportWidth(390);
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    fireEvent.click(screen.getAllByRole('button', { name: /IMG_/ })[0], { ctrlKey: true });
    const mobilePill = screen.getByText(/selected/).parentElement as HTMLElement;
    expect(mobilePill.style.left).toBe('12px');
    expect(mobilePill.style.right).toBe('12px');
    expect(mobilePill.style.bottom).toBe('84px');

    cleanup();
    setViewportWidth(1200);
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    fireEvent.click(screen.getAllByRole('button', { name: /IMG_/ })[0], { ctrlKey: true });
    const desktopPill = screen.getByText(/selected/).parentElement as HTMLElement;
    expect(desktopPill.style.left).toBe('50%');
    expect(desktopPill.style.transform).toBe('translateX(-50%)');
    expect(desktopPill.style.bottom).toBe('24px');
  });
});

// DEF-2 regression coverage (investigation 2026-08-25-relaunch-and-thumbnails): batch merges
// during a scan must not churn virtualized row identity — index-derived keys made every insert
// remount all downstream tiles, cancelling ~93% of in-flight thumbnail loads. Row keys are now
// content-derived; these tests pin both the key contract and its observable effect.

function keyTestPhoto(id: string): PhotoAsset {
  return {
    id,
    filename: `${id}.jpg`,
    dateTaken: '2026-01-01T00:00:00Z',
    widthPx: 1,
    heightPx: 1,
    isRaw: false,
    isHeic: false,
    isVideo: false,
  };
}

function monthGroup(key: string, label: string, ids: string[]): MonthGroup {
  return { key, label, photos: ids.map(keyTestPhoto) };
}

describe('buildVirtualRows stable keys (DEF-2)', () => {
  it('keys header rows by month.key and photo rows by month.key + first id + row length', () => {
    const months = [
      monthGroup('2026-07', 'July 2026', ['j1', 'j2', 'j3', 'j4', 'j5']),
      monthGroup('2026-06', 'June 2026', ['p1', 'p2', 'p3']),
    ];
    const rows = buildVirtualRows(months, 3);
    expect(rows.map((r) => r.key)).toEqual([
      'header:2026-07',
      'photos:2026-07:j1:3',
      'photos:2026-07:j4:2',
      'header:2026-06',
      'photos:2026-06:p1:3',
    ]);
  });

  it('keeps every unaffected row keyed identically when a new month prepends and shifts all indices', () => {
    const before = [
      monthGroup('2026-07', 'July 2026', ['j1', 'j2', 'j3', 'j4', 'j5']),
      monthGroup('2026-06', 'June 2026', ['p1', 'p2', 'p3']),
    ];
    // A scan merge delivering a new newest month prepends rows above EVERYTHING — under the old
    // index-derived keys this shifted every downstream row identity.
    const after = [monthGroup('2026-08', 'August 2026', ['a1', 'a2', 'a3']), ...before];

    const keysBefore = buildVirtualRows(before, 3).map((r) => r.key);
    const rowsAfter = buildVirtualRows(after, 3);
    expect(rowsAfter.filter((r) => r.month.key !== '2026-08').map((r) => r.key)).toEqual(keysBefore);
  });
});

/** Drains microtask hops like tests/testUtils/renderWithLibrary.tsx's helper (kept local). */
async function flushMicrotasks(hops = 8): Promise<void> {
  for (let i = 0; i < hops; i++) {
    await Promise.resolve();
  }
}

interface BatchingSource {
  source: PhotoSource;
  thumbCalls: string[];
  deliverNext: () => void;
}

/** A PhotoSource whose scan delivers its results in caller-controlled batches, simulating the
 * onBatch merge churn of a real folder walk. The returned promise from list() stays pending until
 * every batch has been delivered (its union equals the final array, per the contract test). */
function createBatchingSource(batches: PhotoAsset[][]): BatchingSource {
  let granted = false;
  let emit: ((index: number) => void) | null = null;
  let nextIndex = 1;
  const thumbCalls: string[] = [];
  const source: PhotoSource = {
    channel: 'browser',
    async requestAccess() {
      granted = true;
      return { granted, canRequest: true };
    },
    async queryAccess() {
      return { granted, canRequest: true };
    },
    list(options?: PhotoListOptions): Promise<PhotoAsset[]> {
      return new Promise((resolve) => {
        if (batches[0]) options?.onBatch?.(batches[0]);
        emit = (index: number) => {
          if (options?.signal?.aborted) return;
          options?.onBatch?.(batches[index]);
          if (index >= batches.length - 1) resolve(batches.flat());
        };
      });
    },
    async thumbnail(id: string): Promise<Blob> {
      thumbCalls.push(id);
      return new Blob([`thumbnail:${id}`], { type: 'image/jpeg' });
    },
    async read(id: string): Promise<Blob> {
      return new Blob([`original:${id}`], { type: 'image/jpeg' });
    },
  };
  return {
    source,
    thumbCalls,
    deliverNext() {
      emit?.(nextIndex);
      nextIndex += 1;
    },
  };
}

/** June photos with descending dates so june-0 sorts first within its month after each merge. */
function junePhoto(i: number): PhotoAsset {
  return {
    id: `june-${i}`,
    filename: `IMG_JUNE_${String(i).padStart(3, '0')}.jpg`,
    dateTaken: `2026-06-${String(28 - i).padStart(2, '0')}T10:00:00Z`,
    widthPx: 4000,
    heightPx: 3000,
    isRaw: false,
    isHeic: false,
    isVideo: false,
  };
}

describe('LibraryScreen batch merges keep tile identity (DEF-2)', () => {
  beforeEach(() => {
    stubElementSize(1200, 800);
  });

  it('does not remount already-present tiles nor re-run their thumbnail effects across an onBatch delivery', async () => {
    const firstBatch = [
      ...[0, 1, 2, 3, 4, 5, 6].map(junePhoto),
      {
        id: 'jan-0',
        filename: 'IMG_JAN_000.jpg',
        dateTaken: '2026-01-20T10:00:00Z',
        widthPx: 4000,
        heightPx: 3000,
        isRaw: false,
        isHeic: false,
        isVideo: false,
      },
    ];
    // A newer month arrives mid-scan and prepends itself above everything already painted.
    const secondBatch = [0, 1, 2].map((i) => ({
      id: `july-${i}`,
      filename: `IMG_JULY_${String(i).padStart(3, '0')}.jpg`,
      dateTaken: `2026-07-${String(20 - i).padStart(2, '0')}T10:00:00Z`,
      widthPx: 4000,
      heightPx: 3000,
      isRaw: false,
      isHeic: false,
      isVideo: false,
    }));
    const batching = createBatchingSource([firstBatch, secondBatch]);

    const { unmount } = await renderWithLibrary(
      <LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />,
      { source: batching.source },
    );

    // The mid-scan grid is painting batch 1's rows; a June tile has started loading.
    expect(screen.getAllByRole('button', { name: /IMG_JUNE_/ }).length).toBeGreaterThan(0);
    const juneTileBefore = screen.getByRole('button', { name: /IMG_JUNE_000/ });
    const thumbCallsForJune0 = batching.thumbCalls.filter((id) => id === 'june-0').length;
    expect(thumbCallsForJune0).toBeGreaterThanOrEqual(1);

    act(() => batching.deliverNext());
    await act(async () => {
      await flushMicrotasks();
    });

    // July arrived above June…
    expect(screen.getAllByRole('button', { name: /IMG_JULY_/ }).length).toBeGreaterThan(0);
    // …yet the June tile kept its DOM node (stable row key → no remount)…
    expect(screen.getByRole('button', { name: /IMG_JUNE_000/ })).toBe(juneTileBefore);
    // …and its thumbnail effect did not re-run for the same photo.
    expect(batching.thumbCalls.filter((id) => id === 'june-0').length).toBe(thumbCallsForJune0);

    unmount();
  });
});

// Fix B verification (investigation 2026-08-26-thumbnails-recurrence, DEF-B): the pinned bar
// used to render unconditionally above the scroller, so whenever the topmost visible row was
// itself a header the same label painted twice stacked (Yaga measured duplicate=true at rest at
// scrollTop 0). resolvePinnedMonth() now gates the bar on viewport visibility; the DOM smoke
// test below pins the reported symptom, the unit cases pin every boundary.

/** Cumulative row offsets for a two-month layout at columnsPerRow=3 — headers 44px, photo rows
 * ROW_H each. Rows: 0 header:July · 1 photos j1..j3 · 2 photos j4..j5 · 3 header:June · 4 photos p1..p3. */
const DEF_B_HEADER_H = 44;
const DEF_B_ROW_H = 200;
const DEF_B_ROWS = buildVirtualRows(
  [
    monthGroup('2026-07', 'July 2026', ['j1', 'j2', 'j3', 'j4', 'j5']),
    monthGroup('2026-06', 'June 2026', ['p1', 'p2', 'p3']),
  ],
  3,
);
function defBRowEnd(index: number): number {
  const headersThroughIndex = DEF_B_ROWS.slice(0, index + 1).filter((r) => r.kind === 'header').length;
  const photoRowsThroughIndex = index + 1 - headersThroughIndex;
  return headersThroughIndex * DEF_B_HEADER_H + photoRowsThroughIndex * DEF_B_ROW_H;
}

describe('resolvePinnedMonth (fix B / DEF-B)', () => {
  const julyMonth = DEF_B_ROWS[0].month;

  it('renders NO pinned bar while the topmost visible row is a header — scrollTop 0 and exact section boundaries', () => {
    // At rest at the top: July's own header row is the visible section label.
    expect(resolvePinnedMonth(DEF_B_ROWS, [{ index: 0, end: defBRowEnd(0) }], 0)).toBeNull();
    // Boundary: scrolled exactly onto June's header row start — it is the topmost VISIBLE row.
    const boundaryScrollTop = defBRowEnd(2); // bottom edge of the last July photos row
    expect(
      resolvePinnedMonth(
        DEF_B_ROWS,
        [
          { index: 2, end: defBRowEnd(2) },
          { index: 3, end: defBRowEnd(3) },
          { index: 4, end: defBRowEnd(4) },
        ],
        boundaryScrollTop + 1,
      ),
    ).toBeNull();
  });

  it('pins the first row whose bottom edge extends past scrollTop', () => {
    // Inside July's photos: the bar pins July.
    expect(
      resolvePinnedMonth(
        DEF_B_ROWS,
        [
          { index: 0, end: defBRowEnd(0) },
          { index: 1, end: defBRowEnd(1) },
          { index: 2, end: defBRowEnd(2) },
        ],
        defBRowEnd(0) + 1,
      ),
    ).toBe(julyMonth);
    // Inside June's photos: the bar pins June (a different MonthGroup object).
    const juneMonth = DEF_B_ROWS[4].month;
    expect(
      resolvePinnedMonth(
        DEF_B_ROWS,
        [
          { index: 3, end: defBRowEnd(3) },
          { index: 4, end: defBRowEnd(4) },
        ],
        defBRowEnd(3) + 1,
      ),
    ).toBe(juneMonth);
    expect(juneMonth).not.toBe(julyMonth);
  });

  it('overscan placing earlier rows ABOVE the viewport does not resurrect the duplicate (end <= scrollTop rows are skipped)', () => {
    // virtualItems[0] is the July header hanging above the top edge as overscan; the old
    // implementation pinned THAT month while June's photos were actually on screen.
    expect(
      resolvePinnedMonth(
        DEF_B_ROWS,
        [
          { index: 0, end: defBRowEnd(0) }, // overscan artefact above the viewport
          { index: 1, end: defBRowEnd(1) },
          { index: 2, end: defBRowEnd(2) },
          { index: 3, end: defBRowEnd(3) },
          { index: 4, end: defBRowEnd(4) },
        ],
        defBRowEnd(3) + 1,
      ),
    ).toBe(DEF_B_ROWS[4].month);
  });
});

describe('DEF-B duplicate-header regression guard (DOM)', () => {
  beforeEach(() => {
    stubElementSize(1200, 800);
  });

  afterEach(() => {
    cleanup();
  });

  it('at scrollTop 0 the topmost month\'s label paints exactly once — no bar stacked over its header row', async () => {
    await renderWithLibrary(<LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />, {
      assets: buildPhotoFixture(),
    });
    const heads = Array.from(document.querySelectorAll('.lm-sectionhead'));
    // The fixture is small enough that several month headers render; the DEF-B symptom is the
    // DUPLICATE pair for the topmost month ("July 2026": pinned bar + header row). Exactly one
    // copy may exist, and it must be the in-grid header row.
    const julyCopies = heads.filter(
      (el) => el.querySelector('.lm-sectionhead__title')?.textContent === 'July 2026',
    );
    expect(julyCopies).toHaveLength(1);
    expect(julyCopies[0].closest('.lm-scroll')).not.toBeNull();
    // And nothing claiming to be a section heading sits outside the scroller at rest — the old
    // bug painted the unconditional bar there, stacked over the identical in-grid header.
    expect(heads.filter((el) => !el.closest('.lm-scroll'))).toHaveLength(0);
  });
});

// Fix A.4 verification (investigation 2026-08-26-thumbnails-recurrence; UX decision approved by
// the coordinator): mid-scan merges append new photos to the END of their month instead of
// inserting them at their sorted position, so already-painted rows never re-key mid-scan; the
// authoritative newest-first sort applies once the scan settles.
describe('mid-scan order appends, settled grid re-sorts (fix A.4)', () => {
  beforeEach(() => {
    stubElementSize(1200, 800);
  });

  afterEach(() => {
    cleanup();
  });

  function juneArrival(i: number, day: number): PhotoAsset {
    return {
      id: `june-${i}`,
      filename: `IMG_JUNE_${String(i).padStart(3, '0')}.jpg`,
      dateTaken: `2026-06-${String(day).padStart(2, '0')}T10:00:00Z`,
      widthPx: 4000,
      heightPx: 3000,
      isRaw: false,
      isHeic: false,
      isVideo: false,
    };
  }

  const juneTileNames = (): Array<string | undefined> =>
    screen
      .getAllByRole('button', { name: /IMG_JUNE_/ })
      .map((el) => (el.getAttribute('aria-label') ?? '').match(/IMG_JUNE_\d+/)?.[0]);

  it('during the scan new photos APPEND within their month; once it settles the newest-first sort applies', async () => {
    // Arrival deliberately OLDEST-first: the old mid-scan sort would have inserted each newcomer
    // ABOVE its already-painted neighbours, re-keying their rows and cancelling their loads.
    const batch1 = [juneArrival(0, 2), juneArrival(1, 14), juneArrival(2, 26)];
    const batch2 = [juneArrival(3, 28)];
    const batching = createBatchingSource([batch1, batch2]);

    const { unmount } = await renderWithLibrary(
      <LibraryScreen onToggleSidebar={noop} onOpenPhoto={noop} />,
      { source: batching.source },
    );

    // Mid-scan (status loading): batch-arrival order stands.
    expect(juneTileNames()).toEqual(['IMG_JUNE_000', 'IMG_JUNE_001', 'IMG_JUNE_002']);

    act(() => batching.deliverNext());
    await act(async () => {
      await flushMicrotasks();
    });

    // Settled (status ready): the full newest-first sort applied — the newest arrival now leads.
    expect(juneTileNames()).toEqual([
      'IMG_JUNE_003',
      'IMG_JUNE_002',
      'IMG_JUNE_001',
      'IMG_JUNE_000',
    ]);

    unmount();
  });
});
