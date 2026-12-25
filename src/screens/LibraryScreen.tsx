import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Badge, Button, GlassPanel, Icon, IconButton, SegmentedControl, Toolbar } from 'design-system';
import { usePhotoLibrary } from '../photo-source/PhotoLibraryContext';
import { useSettings } from '../settings/SettingsContext';
import { groupPhotosByMonth } from '../lib/groupByMonth';
import type { MonthGroup } from '../lib/groupByMonth';
import { computeColumnsPerRow, computeTileWidth } from '../lib/gridColumns';
import { isNarrowMobile, useShellMode, useViewportWidth } from '../lib/breakpoint';
import { getTileMinPx, getGridGapPx } from '../lib/tileSize';
import type { DesktopDensity } from '../lib/tileSize';
import { formatCount } from '../lib/assertContentVoice';
import { saveLibraryScrollTop, getLibraryScrollTop } from '../lib/scrollMemory';
import { PhotoGridTile } from './PhotoGridTile';
import type { PhotoAsset } from '../photo-source/types';

const HEADER_ROW_HEIGHT = 44;

/** Spec D9 (app-wide): full-screen informational states are flat and centered — no card chrome.
 * Single container implementing the mockups' `.flat-center` rule (mockups.html:230): flex column,
 * centered both axes, no background/border/shadow; metrics via spacing tokens (--space-8 padding,
 * --space-3 gap) matching the mockup's 32px/12px. PlaceholderScreen mirrors it — keep in sync.
 *
 * Sizing note (pixel-audit follow-up 2026-08-26): nothing in the app sets a global border-box, so
 * the container must declare it explicitly AND compensate the max-width for its own padding —
 * otherwise (content-box) the border box is viewport+64px on narrow shells and long lines clip
 * past the right edge unwrapped. `calc(380px + 2*--space-8)` keeps the DESKTOP geometry exactly
 * as Bagnik pinned it: 380px text column inside a 444px centered box. Text children carry
 * `maxWidth: '100%'` so they wrap instead of overflowing regardless of intrinsic length. */
const FLAT_CENTER: CSSProperties = {
  flex: 1,
  minWidth: 0,
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: 'calc(380px + 2 * var(--space-8))',
  margin: '0 auto',
  padding: 'var(--space-8)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  gap: 'var(--space-3)',
};

/** Clamps D9-state text children to their flat-center container so long lines wrap on narrow
 * shells instead of spilling past the viewport (see FLAT_CENTER's sizing note). */
const FLAT_CENTER_TEXT: CSSProperties = { maxWidth: '100%', overflowWrap: 'break-word' };

type VirtualRow =
  | { key: string; kind: 'header'; month: MonthGroup }
  | { key: string; kind: 'photos'; month: MonthGroup; photos: PhotoAsset[] };

/** Builds the virtualized rows with STABLE content-derived keys (DEF-2, investigation
 * 2026-08-25-relaunch-and-thumbnails). Batch merges during a scan insert rows and shift every
 * downstream index; keys derived from position made react-virtual treat those shifts as new rows,
 * remounting tiles mid-load and cancelling ~93% of in-flight thumbnail loads. Identity now comes
 * from WHAT a row holds — header rows from their month key, photo rows from month + first photo
 * id + length — so unaffected rows keep their React identity across any merge. */
export function buildVirtualRows(months: MonthGroup[], columnsPerRow: number): VirtualRow[] {
  const rows: VirtualRow[] = [];
  for (const month of months) {
    rows.push({ key: `header:${month.key}`, kind: 'header', month });
    for (let i = 0; i < month.photos.length; i += columnsPerRow) {
      const slice = month.photos.slice(i, i + columnsPerRow);
      rows.push({
        key: `photos:${month.key}:${slice[0]?.id ?? 'empty'}:${slice.length}`,
        kind: 'photos',
        month,
        photos: slice,
      });
    }
  }
  return rows;
}

/**
 * Fix B (investigation 2026-08-26-thumbnails-recurrence, DEF-B): decides whether the pinned month
 * bar above the scroller renders at all, and for which month. The old code took
 * `virtualItems[0]` — but overscan can place that row ABOVE the viewport top, so the bar could pin
 * a month whose own header row was also visible at the top of the grid: the same label painted
 * twice, stacked (the reported duplicate). The rule now is visibility: scan the rendered window
 * for the first row whose bottom edge (`end`) extends past the scroll position, i.e. the topmost
 * actually-visible row. If that row is a header, the header IS the section label — no bar (this
 * is what kills the duplicate at every section boundary). If it is a photo row, its month pins
 * into the bar exactly as before.
 */
export function resolvePinnedMonth(
  rows: VirtualRow[],
  items: ReadonlyArray<{ index: number; end: number }>,
  scrollTop: number,
): MonthGroup | null {
  const firstVisible = items.find((item) => item.end > scrollTop);
  if (!firstVisible) return null;
  const row = rows[firstVisible.index];
  return row && row.kind === 'photos' ? row.month : null;
}

export interface LibraryScreenProps {
  onToggleSidebar: () => void;
  onOpenPhoto: (id: string) => void;
}

/** AC3-AC6, AC12, AC16: the on-device Library grid. */
export function LibraryScreen({ onToggleSidebar, onOpenPhoto }: LibraryScreenProps) {
  const { source, access, photos, status, error, loadedCount, requestAccess } = usePhotoLibrary();
  // AC12 (settings-screen): density is one shared persisted value — the toolbar control and the
  // Settings Library section both read and write it through the context (D4). The old local
  // useState reset on every remount; the store fixes exactly that.
  const { density, setDensity } = useSettings();
  const shellMode = useShellMode();
  const mobileShell = shellMode === 'mobile';
  const viewportWidth = useViewportWidth();
  const [selection, setSelection] = useState<Record<string, true>>({});
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    setContainerWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setContainerWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [status]);

  const tileMin = getTileMinPx(shellMode, density, viewportWidth);
  const gap = getGridGapPx(shellMode);
  const columnsPerRow = computeColumnsPerRow(containerWidth, tileMin, gap);
  const tileWidth = computeTileWidth(containerWidth, columnsPerRow, gap);

  // Fix A.4: while a scan is running, months keep batch-arrival order (new photos append to the
  // end of their month — no mid-scan insertion sort, so painted rows never re-key); the full
  // newest-first sort applies once the scan settles and status leaves 'loading'.
  const months = useMemo(
    () => groupPhotosByMonth(photos, { appendStable: status === 'loading' }),
    [photos, status],
  );
  const virtualRows = useMemo(() => buildVirtualRows(months, columnsPerRow), [months, columnsPerRow]);
  const allPhotoIdsInOrder = useMemo(() => months.flatMap((m) => m.photos.map((p) => p.id)), [months]);

  const rowVirtualizer = useVirtualizer({
    count: virtualRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) => (virtualRows[index]?.kind === 'header' ? HEADER_ROW_HEIGHT : tileWidth + gap),
    getItemKey: (index) => virtualRows[index]?.key ?? `index:${index}`,
    // VirtualItem.key (and therefore each rendered row's React key) comes from getItemKey —
    // content-derived, so batch merges stop churning tile identity mid-load (DEF-2).
    overscan: 4,
  });

  // AC10: return to the same scroll position the user left, once photos are ready.
  useLayoutEffect(() => {
    if (status === 'ready' && scrollRef.current) {
      scrollRef.current.scrollTop = getLibraryScrollTop();
    }
  }, [status]);

  function handleScroll() {
    if (scrollRef.current) saveLibraryScrollTop(scrollRef.current.scrollTop);
  }

  const toggleSelect = useCallback((id: string) => {
    setSelection((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  }, []);
  const clearSelection = useCallback(() => setSelection({}), []);
  const selectedCount = Object.keys(selection).length;

  // AC15: full keyboard navigation — arrow keys move focus, Enter/Space open, Esc clears
  // selection (closing the Viewer itself is ViewerScreen's own Esc handler).
  const tileRefs = useRef(new Map<string, HTMLElement>());
  const registerTileRef = useCallback((id: string, el: HTMLElement | null) => {
    if (el) tileRefs.current.set(id, el);
    else tileRefs.current.delete(id);
  }, []);

  useEffect(() => {
    if (!focusedId) return;
    tileRefs.current.get(focusedId)?.focus();
  }, [focusedId, virtualRows]);

  function scrollRowIntoViewFor(photoId: string) {
    const rowIndex = virtualRows.findIndex(
      (row) => row.kind === 'photos' && row.photos.some((p) => p.id === photoId),
    );
    if (rowIndex >= 0) rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
  }

  function handleGridKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (allPhotoIdsInOrder.length === 0) return;
    const currentIndex = focusedId ? allPhotoIdsInOrder.indexOf(focusedId) : -1;
    let nextIndex = currentIndex;

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = Math.min(allPhotoIdsInOrder.length - 1, Math.max(0, currentIndex) + 1);
        break;
      case 'ArrowLeft':
        nextIndex = Math.max(0, currentIndex - 1);
        break;
      case 'ArrowDown':
        nextIndex = Math.min(allPhotoIdsInOrder.length - 1, Math.max(0, currentIndex) + columnsPerRow);
        break;
      case 'ArrowUp':
        nextIndex = Math.max(0, currentIndex - columnsPerRow);
        break;
      case 'Enter':
      case ' ':
        if (focusedId) {
          event.preventDefault();
          onOpenPhoto(focusedId);
        }
        return;
      case 'Escape':
        if (selectedCount > 0) {
          event.preventDefault();
          clearSelection();
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    const nextId = allPhotoIdsInOrder[nextIndex];
    setFocusedId(nextId);
    scrollRowIntoViewFor(nextId);
  }

  const virtualItems = rowVirtualizer.getVirtualItems();
  const pinnedMonth = resolvePinnedMonth(virtualRows, virtualItems, scrollRef.current?.scrollTop ?? 0);

  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <Toolbar flush style={{ position: 'sticky', top: 0, zIndex: 3 }}>
        {/* Kit MobileApp.jsx MobileLibrary header has no sidebar toggle — on mobile the shell
         * renders no sidebar at all (App.tsx), so the control would be dead. */}
        {mobileShell ? null : (
          <Toolbar.Group>
            <IconButton icon="panel-left" label="Toggle sidebar" onClick={onToggleSidebar} />
          </Toolbar.Group>
        )}
        <span className="lm-toolbar__title">All photos</span>
        <Badge tone="neutral">{formatCount(photos.length)}</Badge>
        {status === 'loading' && photos.length > 0 ? (
          // AC21 (tech-plan.md A9): the grid is already painting discovered photos — say so
          // inline instead of a second full-screen state. role="status" announces its appearance
          // to assistive tech once; it stays static while the Badge count beside it ticks up.
          <span
            role="status"
            style={{ font: 'var(--type-label-md)', color: 'var(--text-muted)' }}
          >
            Still looking…
          </span>
        ) : null}
        <Toolbar.Spacer />
        {shellMode !== 'mobile' ? (
          <SegmentedControl
            iconOnly
            glass
            value={density}
            onChange={(value) => setDensity(value as DesktopDensity)}
            items={[
              { value: 's', label: 'Small tiles', icon: 'grid-3x3' },
              { value: 'm', label: 'Medium tiles', icon: 'grid-2x2' },
              { value: 'l', label: 'Large tiles', icon: 'square' },
            ]}
          />
        ) : null}
      </Toolbar>

      {renderBody()}

      {selectedCount > 0 ? (
        <GlassPanel
          level="strong"
          padding="none"
          radius="var(--radius-pill)"
          style={
            mobileShell
              ? {
                  // Kit geometry (ui_kits/gallery-mobile/MobileApp.jsx:70-79): a full-width pill
                  // riding above the floating TabBar (which occupies the bottom ~76px) instead of
                  // the desktop centered float — tighter gap/padding, large hit-target icon
                  // buttons, label-sm type.
                  position: 'absolute',
                  left: 12,
                  right: 12,
                  bottom: 84,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  padding: '6px 8px 6px 14px',
                  zIndex: 6,
                }
              : {
                  // Desktop/rail pill == kit ui_kits/gallery-desktop/LibraryScreen.jsx:49-60.
                  position: 'absolute',
                  left: '50%',
                  bottom: 24,
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 10px 8px 16px',
                  zIndex: 5,
                }
          }
        >
          <span style={{ font: mobileShell ? 'var(--type-label-sm)' : 'var(--type-label-md)' }}>
            {formatCount(selectedCount)} selected
          </span>
          <span style={{ width: 1, height: 20, background: 'var(--stroke)', margin: '0 6px' }} />
          <IconButton icon="star" label="Favourite (not built yet)" disabled size={mobileShell ? 'lg' : undefined} />
          <IconButton icon="share-2" label="Share (not built yet)" disabled size={mobileShell ? 'lg' : undefined} />
          <IconButton icon="folder-plus" label="Add to album (not built yet)" disabled size={mobileShell ? 'lg' : undefined} />
          <IconButton icon="trash-2" label="Delete (not built yet)" disabled size={mobileShell ? 'lg' : undefined} />
          <Button variant="ghost" size="sm" onClick={clearSelection}>
            Done
          </Button>
        </GlassPanel>
      ) : null}
    </div>
  );

  function renderBody() {
    if (!access.granted) {
      if (source.channel === 'android-shell') {
        // Before the first answer, and while Android's first dialog is up, the app shows nothing (AC7).
        if (access.neverAsked) return <div style={{ flex: 1 }} />;
        return (
          <ShellAccessPrompt
            blocked={!!access.blocked}
            busy={status === 'requesting'}
            onAllow={requestAccess}
            onOpenSettings={() => void source.openSettings?.()}
          />
        );
      }
      return (
        <AccessPrompt channel={source.channel} canRequest={access.canRequest} onRequestAccess={requestAccess} />
      );
    }
    if (status === 'error') {
      return <ErrorState error={error} onRetry={requestAccess} />;
    }
    // AC21 (tech-plan.md A9): the full-screen "N photos found" counter is a BEFORE-the-first-photo
    // state only — once any photo has been discovered during a scan, the real grid below renders
    // (this function falls through to it) and the toolbar's "Still looking…" affordance takes
    // over. No new PhotoLibraryStatus value: scroll-restore keys off status === 'ready' and keeps
    // working unchanged.
    if (status === 'requesting' || (status === 'loading' && photos.length === 0)) {
      return <LoadingState loadedCount={loadedCount} />;
    }
    if (photos.length === 0) {
      return <EmptyState onRequestAccess={requestAccess} channel={source.channel} />;
    }
    return (
      <>
        {pinnedMonth ? (
          <div
            className="lm-sectionhead"
            style={{
              position: 'relative',
              zIndex: 2,
              padding: 'var(--space-2) var(--gutter-desktop)',
              background: 'var(--bg-canvas)',
            }}
          >
            <span className="lm-sectionhead__title">{pinnedMonth.label}</span>
            <span className="lm-sectionhead__meta">{formatCount(pinnedMonth.photos.length)} photos</span>
          </div>
        ) : null}
        <div
          ref={scrollRef}
          className="lm-scroll"
          role="grid"
          aria-label="Photo library"
          tabIndex={0}
          onScroll={handleScroll}
          onKeyDown={handleGridKeyDown}
          style={{
            flex: 1,
            minHeight: 0,
            position: 'relative',
            // Grid gutters follow the shell (kit ui_kits/gallery-mobile/MobileApp.jsx:57): narrow
            // folded phones get 10px sides, regular mobile 12/14px sides + 104px bottom clearance
            // for the TabBar; desktop/rail keep the --gutter-desktop column rhythm.
            padding: mobileShell
              ? isNarrowMobile(viewportWidth)
                ? '10px 10px 96px'
                : '12px 14px 104px'
              : '0 var(--gutter-desktop) 96px',
          }}
        >
          <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative' }}>
            {virtualItems.map((virtualItem) => {
              const row = virtualRows[virtualItem.index];
              if (!row) return null;
              return (
                <div
                  key={virtualItem.key}
                  ref={rowVirtualizer.measureElement}
                  data-index={virtualItem.index}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                >
                  {row.kind === 'header' ? (
                    <div className="lm-sectionhead" style={{ marginBottom: 8 }}>
                      <span className="lm-sectionhead__title">{row.month.label}</span>
                      <span className="lm-sectionhead__meta">{formatCount(row.month.photos.length)} photos</span>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${columnsPerRow}, 1fr)`,
                        gap,
                        marginBottom: gap,
                      }}
                    >
                      {row.photos.map((photo) => (
                        <div key={photo.id} ref={(el) => registerTileRef(photo.id, el)}>
                          <PhotoGridTile
                            source={source}
                            photo={photo}
                            tileWidthPx={tileWidth}
                            selected={!!selection[photo.id]}
                            selectionModeActive={selectedCount > 0}
                            onToggleSelect={toggleSelect}
                            onOpen={onOpenPhoto}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </>
    );
  }
}

function AccessPrompt({
  channel,
  canRequest,
  onRequestAccess,
}: {
  channel: string;
  canRequest: boolean;
  onRequestAccess: () => void;
}) {
  // AC19: the manual-picker (Safari/Firefox) path has no persistent handle — the copy says so
  // plainly, never framed as an error.
  const body =
    channel === 'browser' && !canRequest
      ? "Choose your photos each time you visit — this browser can't remember the folder between sessions."
      : 'Choose a folder to browse the photos already on this device.';
  return (
    <div style={FLAT_CENTER}>
      <Icon name="images" size={24} style={{ color: 'var(--text-faint)' }} />
      <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-title-sm)' }}>Browse the photos on this device</span>
      <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-body-sm)', color: 'var(--text-secondary)' }}>{body}</span>
      <Button variant="primary" onClick={onRequestAccess}>
        Choose a folder
      </Button>
    </div>
  );
}

/** The Android shell's prompt, shown only after a denial (AC8). */
function ShellAccessPrompt({
  blocked,
  busy,
  onAllow,
  onOpenSettings,
}: {
  blocked: boolean;
  busy: boolean;
  onAllow: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <div style={FLAT_CENTER}>
      <Icon name="images" size={24} style={{ color: 'var(--text-faint)' }} />
      <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-title-sm)' }}>Browse the photos on this device</span>
      <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-body-sm)', color: 'var(--text-secondary)' }}>
        {blocked
          ? 'Allow photos and videos for Flux Gallery in Android settings.'
          : 'Flux shows the photos and videos on this device. Nothing is uploaded.'}
      </span>
      <Button variant="primary" disabled={busy} onClick={blocked ? onOpenSettings : onAllow}>
        {blocked ? 'Open settings' : 'Allow access'}
      </Button>
    </div>
  );
}

function LoadingState({ loadedCount }: { loadedCount: number }) {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ font: 'var(--type-mono-sm)', color: 'var(--text-muted)' }}>
        {loadedCount > 0 ? `${formatCount(loadedCount)} photos found` : 'Looking for photos'}
      </span>
    </div>
  );
}

function ErrorState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <div style={FLAT_CENTER}>
      <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-title-sm)' }}>Photos did not load</span>
      <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-body-sm)', color: 'var(--text-secondary)' }}>
        {error ?? 'Something interrupted the scan of your photos.'}
      </span>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function EmptyState({ onRequestAccess, channel }: { onRequestAccess: () => void; channel: string }) {
  if (channel === 'android-shell') {
    return (
      <div style={FLAT_CENTER}>
        <Icon name="images" size={24} style={{ color: 'var(--text-faint)' }} />
        <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-title-sm)' }}>No photos on this device</span>
      </div>
    );
  }
  // AC6: names the next step, never a failure/error framing.
  const body =
    channel === 'browser'
      ? 'This folder has no photos. Choose a different one each time you visit.'
      : 'This folder has no photos. Choose a different folder to browse.';
  return (
    <div style={FLAT_CENTER}>
      <Icon name="images" size={24} style={{ color: 'var(--text-faint)' }} />
      <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-title-sm)' }}>Nothing here yet</span>
      <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-body-sm)', color: 'var(--text-secondary)' }}>{body}</span>
      <Button variant="secondary" onClick={onRequestAccess}>
        Choose a different folder
      </Button>
    </div>
  );
}
