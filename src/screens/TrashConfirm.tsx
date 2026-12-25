import { useEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { Button } from 'design-system';
import type { PhotoAsset } from '../photo-source/types';

/**
 * The app's own confirm before Android's (AC13), same anatomy as the Sources Forget confirm: focus
 * trapped, initial focus on Cancel. Escape and Back are handled by the Viewer. While `busy`,
 * Android's dialog is up and both buttons stay disabled.
 */
export function TrashConfirm({
  photo,
  busy,
  onCancel,
  onConfirm,
}: {
  photo: PhotoAsset;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rootRef.current?.querySelector('button')?.focus();
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab') return;
    // Exactly two focusables: cycle between them.
    const [cancel, confirm] = Array.from(rootRef.current?.querySelectorAll('button') ?? []);
    event.preventDefault();
    (document.activeElement === cancel ? confirm : cancel)?.focus();
  }

  return (
    <div
      ref={rootRef}
      onKeyDown={handleKeyDown}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="trash-confirm-title"
      aria-describedby="trash-confirm-body"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 10,
        background: 'var(--surface-media)',
        color: 'var(--text-primary)',
        padding: 'var(--space-8)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: 'var(--space-3)',
      }}
    >
      <span id="trash-confirm-title" style={{ font: 'var(--type-title-sm)' }}>
        Move this {photo.isVideo ? 'video' : 'photo'} to trash?
      </span>
      <span
        id="trash-confirm-body"
        style={{ font: 'var(--type-body-sm)', color: 'var(--text-secondary)', maxWidth: '34ch', overflowWrap: 'anywhere' }}
      >
        {photo.filename} goes to the Android trash. It can be restored for 30 days.
      </span>
      <span style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 4 }}>
        <Button variant="ghost" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="danger" disabled={busy} onClick={onConfirm}>
          Move to trash
        </Button>
      </span>
    </div>
  );
}
