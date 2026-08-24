import { useRef } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { PhotoTile } from 'design-system';
import type { PhotoAsset, PhotoSource } from '../photo-source/types';
import { useThumbnailUrl } from '../photo-source/useThumbnailUrl';
import { useLongPress } from '../lib/useLongPress';
import { formatMetadata } from '../lib/assertContentVoice';

export interface PhotoGridTileProps {
  source: PhotoSource;
  photo: PhotoAsset;
  tileWidthPx: number;
  selected: boolean;
  /** True once at least one tile anywhere in the grid is selected — touch taps add to the
   * selection instead of opening the Viewer while this is true (AC4's "tap-to-add"). */
  selectionModeActive: boolean;
  onToggleSelect: (id: string) => void;
  onOpen: (id: string) => void;
}

/** One AC3/AC4/AC5 grid cell: lazy thumbnail, hover/long-press selection mark, click-to-open. */
export function PhotoGridTile({
  source,
  photo,
  tileWidthPx,
  selected,
  selectionModeActive,
  onToggleSelect,
  onOpen,
}: PhotoGridTileProps) {
  const thumbnailUrl = useThumbnailUrl(source, photo.id, Math.max(1, Math.round(tileWidthPx)));
  const longPress = useLongPress(() => onToggleSelect(photo.id));
  const rootRef = useRef<HTMLDivElement>(null);

  const badges = [photo.isRaw ? 'RAW' : null, photo.isHeic ? 'HEIC' : null].filter(
    (b): b is string => Boolean(b),
  );

  function handleOpen(event: ReactMouseEvent) {
    if (longPress.consumeSuppressedClick()) return; // AC4: a completed long-press already selected
    // AC4: click+shift/ctrl multi-selects on desktop instead of opening the Viewer.
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      onToggleSelect(photo.id);
      return;
    }
    // AC4: once any tile is selected, subsequent taps add to the selection (tap-to-add) rather
    // than opening the Viewer — mirrors how every reference photo picker behaves once in
    // selection mode.
    if (selectionModeActive) {
      onToggleSelect(photo.id);
      return;
    }
    onOpen(photo.id);
  }

  return (
    <div
      ref={rootRef}
      onPointerDown={longPress.onPointerDown}
      onPointerMove={longPress.onPointerMove}
      onPointerUp={longPress.onPointerUp}
      onPointerCancel={longPress.onPointerCancel}
      onPointerLeave={longPress.onPointerLeave}
    >
      <PhotoTile
        src={thumbnailUrl ?? undefined}
        alt={formatMetadata([photo.filename, new Date(photo.dateTaken).toLocaleDateString('en-GB')])}
        selectable
        selected={selected}
        onToggleSelect={() => onToggleSelect(photo.id)}
        onOpen={handleOpen}
        badges={badges}
        duration={photo.isVideo && photo.durationSeconds != null ? formatDuration(photo.durationSeconds) : undefined}
        meta={new Date(photo.dateTaken).toLocaleDateString('en-GB')}
      />
    </div>
  );
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
