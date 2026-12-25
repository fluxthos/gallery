import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { Badge, Button, GlassPanel, IconButton, Toolbar } from 'design-system';
import { usePhotoLibrary } from '../photo-source/PhotoLibraryContext';
import { useThumbnailUrl } from '../photo-source/useThumbnailUrl';
import { useShellMode } from '../lib/breakpoint';
import { useBackLayer } from '../app/useBackLayer';
import { useToast } from '../app/ToastHost';
import { TrashConfirm } from './TrashConfirm';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import { formatMetadata } from '../lib/assertContentVoice';
import { groupPhotosByMonth } from '../lib/groupByMonth';
import type { PhotoAsset, PhotoSource } from '../photo-source/types';

const VIEWER_IMAGE_MAX_DIMENSION_PX = 2048;
const FILMSTRIP_THUMB_MAX_DIMENSION_PX = 104;
const FILMSTRIP_LIMIT = 200;
/** DD-002 (deferred.md): no wrap-around at the ends by default — matches most native photo
 * viewers. Revisit if user testing flags it as surprising. */
const WRAP_AROUND = false;

export interface ViewerScreenProps {
  photoId: string;
  /** AC10: returns to Library. Owned by the caller (App.tsx), which also remembers scroll
   * position via src/lib/scrollMemory.ts. */
  onClose: () => void;
  /** AC8: replaces the open photo (arrow keys, chevrons, filmstrip, swipe). */
  onStepTo: (photoId: string) => void;
}

/** AC7-AC11: the full-screen dark Viewer. */
export function ViewerScreen({ photoId, onClose, onStepTo }: ViewerScreenProps) {
  const { source, photos: libraryPhotos, trashPhoto } = usePhotoLibrary();
  const { showToast } = useToast();
  const inShell = source.channel === 'android-shell';
  const shellMode = useShellMode();
  const reducedMotion = usePrefersReducedMotion();
  const [info, setInfo] = useState(shellMode !== 'mobile');
  const filmstripRef = useRef<HTMLDivElement>(null);
  const deleteRef = useRef<HTMLSpanElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  /** 'busy': Android is asking; the confirm stays up with its buttons disabled. */
  const [confirm, setConfirm] = useState<'closed' | 'open' | 'busy'>('closed');
  const cancelConfirm = () => {
    if (confirm !== 'open') return;
    setConfirm('closed');
  };

  // AC8's "next/previous" must step through the same order the grid displays (month-grouped,
  // newest-first) — not usePhotoLibrary()'s raw source-list order, which a PhotoSource
  // implementation is free to return in any order (filesystem readdir order, MediaStore query
  // order, etc). Without this, "next" in the Viewer could jump somewhere visually unrelated to
  // "next tile" in the grid the user just came from.
  const photos = useMemo(() => groupPhotosByMonth(libraryPhotos).flatMap((m) => m.photos), [libraryPhotos]);

  const index = useMemo(() => photos.findIndex((p) => p.id === photoId), [photos, photoId]);
  const photo = index >= 0 ? photos[index] : undefined;

  // The open item left the library (trashed here, or removed outside the app): step to the item
  // that took its place, else the previous one, else close.
  const lastIndexRef = useRef(index);
  useEffect(() => {
    if (index >= 0) {
      lastIndexRef.current = index;
      return;
    }
    if (lastIndexRef.current < 0) return;
    const next = photos[Math.min(lastIndexRef.current, photos.length - 1)];
    if (next) onStepTo(next.id);
    else onClose();
  }, [index, photos, onStepTo, onClose]);

  useBackLayer(true, onClose);
  useBackLayer(info && shellMode === 'mobile', () => setInfo(false));
  useBackLayer(confirm !== 'closed', cancelConfirm);

  // Focus returns to Delete on cancel or failure, and moves to the image after a delete.
  const focusTarget = useRef<'delete' | 'image' | null>(null);
  useEffect(() => {
    if (confirm !== 'closed' || !focusTarget.current || !photo) return;
    const target = focusTarget.current === 'delete' ? deleteRef.current?.querySelector('button') : imageRef.current;
    target?.focus();
    focusTarget.current = null;
  }, [confirm, photo]);

  async function confirmTrash() {
    if (!photo) return;
    setConfirm('busy');
    focusTarget.current = 'delete';
    try {
      if ((await trashPhoto(photo.id)) === 'trashed') {
        focusTarget.current = 'image';
        showToast({ tone: 'success', title: 'Moved to trash' });
      }
    } catch {
      showToast({ tone: 'danger', title: 'Not moved to trash' });
    }
    setConfirm('closed');
  }

  const canGoPrevious = photos.length > 0 && (WRAP_AROUND ? photos.length > 1 : index > 0);
  const canGoNext = photos.length > 0 && (WRAP_AROUND ? photos.length > 1 : index >= 0 && index < photos.length - 1);

  function step(delta: 1 | -1) {
    if (index < 0) return;
    let nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= photos.length) {
      if (!WRAP_AROUND) return;
      nextIndex = (nextIndex + photos.length) % photos.length;
    }
    const next = photos[nextIndex];
    if (next) onStepTo(next.id);
  }

  // AC8: arrow keys navigate; AC10: Esc closes.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // The confirm owns the keyboard while it is up.
      if (confirm !== 'closed') {
        if (event.key === 'Escape') {
          focusTarget.current = 'delete';
          cancelConfirm();
        }
        return;
      }
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft' && canGoPrevious) step(-1);
      else if (event.key === 'ArrowRight' && canGoNext) step(1);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, canGoPrevious, canGoNext, confirm]);

  // AC8: keep the filmstrip's active thumbnail in view as the current photo changes.
  useEffect(() => {
    const active = filmstripRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    active?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [photoId, reducedMotion]);

  // AC10: swipe-down (touch) closes. A simple vertical-drag threshold on the image area — no
  // gesture library needed for one direction.
  const touchStartY = useRef<number | null>(null);
  function handleTouchStart(event: React.TouchEvent) {
    // Drags that start on the video belong to its controls.
    touchStartY.current =
      event.target instanceof HTMLVideoElement ? null : (event.touches[0]?.clientY ?? null);
  }
  function handleTouchEnd(event: React.TouchEvent) {
    const startY = touchStartY.current;
    touchStartY.current = null;
    if (startY == null) return;
    const endY = event.changedTouches[0]?.clientY ?? startY;
    if (endY - startY > 80 && confirm === 'closed') onClose();
  }

  if (!photo) return null;

  return (
    <div
      data-theme="dark"
      style={{
        position: 'absolute',
        inset: 0,
        background: 'var(--surface-media)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 20,
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <Toolbar variant="dim" flush style={{ background: 'var(--glass-dim)' }}>
        <Toolbar.Group>
          <IconButton icon="arrow-left" label="Back to library" variant="onMedia" onClick={onClose} />
        </Toolbar.Group>
        <span className="lm-toolbar__title" style={{ color: 'var(--text-on-media)' }}>
          {new Date(photo.dateTaken).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
        </span>
        {photo.place ? (
          <Badge tone="onMedia" pill>
            {photo.place}
          </Badge>
        ) : null}
        {photo.isRaw ? (
          <Badge tone="onMedia" pill>
            RAW
          </Badge>
        ) : null}
        <Toolbar.Spacer />
        {/* AC19: in the shell the file is already on the device, and WebView ignores <a download>. */}
        {inShell ? null : (
          <IconButton
            icon="download"
            label="Download original"
            variant="onMedia"
            onClick={() => downloadOriginal(source, photo)}
          />
        )}
        <IconButton
          icon="info"
          label="Photo info"
          variant="onMedia"
          active={info}
          onClick={() => setInfo((v) => !v)}
        />
        {source.trash ? (
          <span ref={deleteRef} style={{ display: 'contents' }}>
            <IconButton
            icon="trash-2"
            label="Move to trash"
            variant="onMedia"
            size="lg"
            disabled={confirm !== 'closed'}
            onClick={() => setConfirm('open')}
            />
          </span>
        ) : null}
        {/* The shell's phone toolbar stays on one line without the Edit stub. */}
        {inShell && shellMode === 'mobile' ? null : (
          <>
            <Toolbar.Divider />
            <Button variant="onMedia" icon="sliders-horizontal" disabled title="Not built yet">
              Edit
            </Button>
          </>
        )}
      </Toolbar>

      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <ViewerMedia
          imageRef={imageRef}
          source={source}
          photo={photo}
          canGoPrevious={canGoPrevious}
          canGoNext={canGoNext}
          onPrevious={() => step(-1)}
          onNext={() => step(1)}
        />
        {info ? <InfoPanel photo={photo} mobile={shellMode === 'mobile'} onClose={() => setInfo(false)} /> : null}
      </div>

      {confirm !== 'closed' ? (
        <TrashConfirm
          photo={photo}
          busy={confirm === 'busy'}
          onCancel={() => {
            focusTarget.current = 'delete';
            cancelConfirm();
          }}
          onConfirm={() => void confirmTrash()}
        />
      ) : null}

      <div
        ref={filmstripRef}
        className="lm-scroll"
        style={{
          flex: 'none',
          display: 'flex',
          gap: 4,
          padding: '10px 16px',
          background: 'var(--glass-dim)',
          backdropFilter: 'blur(var(--blur-md))',
          WebkitBackdropFilter: 'blur(var(--blur-md))',
          borderTop: '1px solid var(--stroke-on-media)',
        }}
      >
        {photos.slice(0, FILMSTRIP_LIMIT).map((p) => (
          <FilmstripThumb key={p.id} source={source} photo={p} active={p.id === photo.id} onSelect={() => onStepTo(p.id)} />
        ))}
      </div>
    </div>
  );
}

function ViewerMedia({
  imageRef,
  source,
  photo,
  canGoPrevious,
  canGoNext,
  onPrevious,
  onNext,
}: {
  imageRef: Ref<HTMLDivElement>;
  source: PhotoSource;
  photo: PhotoAsset;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  // A source with media URLs serves video and originals directly. WebView cannot decode HEIC or
  // RAW, so those stills still go through thumbnail().
  const mediaUrl = source.mediaUrl && (photo.isVideo || !(photo.isHeic || photo.isRaw)) ? source.mediaUrl(photo.id) : null;
  let media: ReactNode;
  if (!mediaUrl) media = <DecodedImage key={photo.id} source={source} photo={photo} />;
  else if (photo.isVideo) media = <ViewerVideo key={photo.id} source={source} photo={photo} src={mediaUrl} />;
  else media = <OriginalImage key={photo.id} source={source} photo={photo} src={mediaUrl} />;

  return (
    <div
      ref={imageRef}
      tabIndex={-1}
      style={{ flex: 1, minWidth: 0, minHeight: 0, position: 'relative', display: 'grid', gridTemplate: 'minmax(0, 1fr) / minmax(0, 1fr)', placeItems: 'center', padding: 28 }}
    >
      {media}
      {canGoPrevious ? (
        <IconButton
          icon="chevron-left"
          label="Previous photo"
          variant="onMedia"
          size="lg"
          round
          onClick={onPrevious}
          style={{ position: 'absolute', left: 20, top: '50%', marginTop: -22 }}
        />
      ) : null}
      {canGoNext ? (
        <IconButton
          icon="chevron-right"
          label="Next photo"
          variant="onMedia"
          size="lg"
          round
          onClick={onNext}
          style={{ position: 'absolute', right: 20, top: '50%', marginTop: -22 }}
        />
      ) : null}
    </div>
  );
}

const MEDIA_STYLE = {
  maxWidth: '100%',
  maxHeight: '100%',
  borderRadius: 'var(--radius-md)',
  boxShadow: 'var(--shadow-media)',
} as const;

function MediaError({ text }: { text: string }) {
  return <span style={{ font: 'var(--type-body-sm)', color: 'var(--text-on-media)' }}>{text}</span>;
}

/** A still shown through thumbnail(); keyed by photo id so a failure does not outlive its photo. */
function DecodedImage({ source, photo }: { source: PhotoSource; photo: PhotoAsset }) {
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const url = useThumbnailUrl(source, photo.id, VIEWER_IMAGE_MAX_DIMENSION_PX, fail);
  if (failed) return <MediaError text="This photo can't be opened" />;
  return url ? <img src={url} alt={formatMetadata([photo.filename, photo.place])} onError={fail} style={MEDIA_STYLE} /> : null;
}

/** The original by URL, with the filmstrip-size thumbnail until it arrives. */
function OriginalImage({ source, photo, src }: { source: PhotoSource; photo: PhotoAsset; src: string }) {
  const placeholder = useThumbnailUrl(source, photo.id, FILMSTRIP_THUMB_MAX_DIMENSION_PX);
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading');
  if (state === 'failed') return <MediaError text="This photo can't be opened" />;
  return (
    <>
      {state === 'loading' && placeholder ? (
        <img src={placeholder} alt="" style={{ ...MEDIA_STYLE, gridArea: '1 / 1', height: '100%', objectFit: 'contain', boxShadow: 'none' }} />
      ) : null}
      <img
        src={src}
        alt={formatMetadata([photo.filename, photo.place])}
        onLoad={() => setState('loaded')}
        onError={() => setState('failed')}
        style={{ ...MEDIA_STYLE, gridArea: '1 / 1', opacity: state === 'loaded' ? 1 : 0 }}
      />
    </>
  );
}

/** Keyed by photo id: stepping or closing unmounts it, which stops playback. */
function ViewerVideo({ source, photo, src }: { source: PhotoSource; photo: PhotoAsset; src: string }) {
  const poster = useThumbnailUrl(source, photo.id, VIEWER_IMAGE_MAX_DIMENSION_PX);
  const [failed, setFailed] = useState(false);
  if (failed) return <MediaError text="This video can't be played here" />;
  return (
    <video
      src={src}
      poster={poster ?? undefined}
      controls
      playsInline
      aria-label={photo.filename}
      onError={() => setFailed(true)}
      style={MEDIA_STYLE}
    />
  );
}

function FilmstripThumb({
  source,
  photo,
  active,
  onSelect,
}: {
  source: PhotoSource;
  photo: PhotoAsset;
  active: boolean;
  onSelect: () => void;
}) {
  const url = useThumbnailUrl(source, photo.id, FILMSTRIP_THUMB_MAX_DIMENSION_PX);
  return (
    <button
      type="button"
      data-active={active}
      onClick={onSelect}
      aria-label={photo.filename}
      aria-current={active ? 'true' : undefined}
      style={{
        width: 52,
        height: 52,
        flex: 'none',
        padding: 0,
        border: 0,
        cursor: 'pointer',
        borderRadius: 'var(--radius-sm)',
        overflow: 'hidden',
        opacity: active ? 1 : 0.55,
        outline: active ? '2px solid var(--accent)' : 'none',
        outlineOffset: 1,
      }}
    >
      {url ? (
        <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <span style={{ display: 'block', width: '100%', height: '100%', background: 'var(--surface-sunken)' }} />
      )}
    </button>
  );
}

function InfoPanel({ photo, mobile, onClose }: { photo: PhotoAsset; mobile: boolean; onClose: () => void }) {
  const row = (label: string, value: string) => (
    <div
      key={label}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 12,
        padding: '7px 0',
        borderBottom: '1px solid var(--stroke-hairline)',
      }}
    >
      <span style={{ font: 'var(--type-body-sm)', color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ font: 'var(--type-mono-sm)', color: 'var(--text-primary)' }}>{value}</span>
    </div>
  );

  const dimensions = photo.widthPx && photo.heightPx ? `${photo.widthPx} × ${photo.heightPx}` : 'Unknown';
  const kind = photo.isVideo ? 'Video' : photo.isRaw ? 'RAW photo' : photo.isHeic ? 'HEIC photo' : 'Photo';

  // AC9: on mobile the inspector is the bottom info sheet (--radius-sheet, --ease-overshoot entrance).
  const content = (
    <>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span style={{ font: 'var(--type-title-sm)', flex: 1 }}>Photo info</span>
        {mobile ? <IconButton icon="x" label="Close info" onClick={onClose} /> : null}
      </div>
      <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', margin: '4px 0 14px' }}>
        {formatMetadata([kind, dimensions])}
      </div>
      {row('Filename', photo.filename)}
      {row('Taken', new Date(photo.dateTaken).toLocaleString('en-GB'))}
      {photo.durationSeconds != null ? row('Duration', `${photo.durationSeconds}s`) : null}
      {photo.place ? row('Place', photo.place) : null}
    </>
  );

  if (mobile) {
    return (
      <GlassPanel
        level="strong"
        padding="none"
        radius="var(--radius-sheet)"
        style={{
          position: 'absolute',
          left: 8,
          right: 8,
          bottom: 8,
          padding: 16,
          zIndex: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          transition: 'var(--t-sheet)',
        }}
      >
        {content}
      </GlassPanel>
    );
  }

  return (
    <GlassPanel
      level="strong"
      padding="none"
      style={{
        width: 'var(--inspector-w)',
        flex: 'none',
        borderRadius: 0,
        borderTop: 0,
        borderBottom: 0,
        borderRight: 0,
        padding: 20,
        overflow: 'auto',
      }}
    >
      {content}
    </GlassPanel>
  );
}

async function downloadOriginal(source: PhotoSource, photo: PhotoAsset): Promise<void> {
  const blob = await source.read(photo.id);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = photo.filename;
  link.click();
  URL.revokeObjectURL(url);
}
