import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Button, CloudSourceRow, Icon, IconButton } from 'design-system';
import { usePhotoLibrary } from '../photo-source/PhotoLibraryContext';
import { useToast } from '../app/ToastHost';
import { getSourcesStore, enforceSingleEntry, newSourceId } from '../sources/sourcesStore';
import { deriveSourceStatus } from '../sources/deriveSourceStatus';
import type { SourceEntry, SourceStatus } from '../sources/types';
import { formatCount, formatMetadata } from '../lib/assertContentVoice';
import type { PhotoSourceChannel, PhotoSourcePermissionState } from '../photo-source/types';

/**
 * Sources manager (settings-screen AC16–AC22; tech-plan D6–D8, D11; approved mockups
 * mockups.html §3 "SOURCES" v2.1 — CloudSourceRow per source, statuses unified on Connected ·
 * Needs attention · Folder not found, destructive Forget behind a flat-centered confirm).
 *
 * Purely an access-management surface: scan progress stays in Library (ux-design spec-feedback
 * #2). Statuses come from deriveSourceStatus() (pure, unit-tested) fed by two honest inputs:
 * queryAccess(), and — unless the library layer is already reading successfully this instant,
 * which makes a second probe redundant — an aborted-on-first-batch probe read that catches the
 * desktop persisted-scope gap (granted but reads fail → Needs attention with Re-pick, AC22).
 *
 * Channel shapes: folder rows on tauri-desktop and the browser's File System Access path; a
 * whole-device consent card on android-shell/tauri-ios (AC19); the Safari/Firefox manual-picker
 * note card with its per-session Select button (AC19).
 */

const COLUMN: CSSProperties = {
  width: '100%',
  maxWidth: 'calc(600px + 2 * var(--space-8))',
  margin: '0 auto',
  padding: 'var(--space-8)',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
};

/** Spec D9: full-screen informational states are flat and centered — no card chrome. Same
 * metrics as LibraryScreen.tsx's FLAT_CENTER (mockups.html `.flat-center`): keep in sync. */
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

const FLAT_CENTER_TEXT: CSSProperties = { maxWidth: '100%', overflowWrap: 'break-word' };

function kindForChannel(channel: PhotoSourceChannel): SourceEntry['kind'] {
  if (channel === 'android-shell' || channel === 'tauri-ios') return 'device';
  return 'local-folder';
}

/**
 * One bounded, channel-appropriate access check. The probe aborts the walk as soon as the first
 * batch arrives — an AbortError is therefore the SUCCESS signal (assets flowed), while any other
 * rejection is a genuine read failure (the persisted-scope gap's signature).
 */
async function checkSourceAccess(source: ReturnType<typeof usePhotoLibrary>['source']): Promise<{
  granted: boolean;
  probeReadOk?: boolean;
}> {
  const access = await source.queryAccess();
  if (!access.granted) return { granted: false };
  const controller = new AbortController();
  try {
    await source.list({ signal: controller.signal, onBatch: () => controller.abort() });
    // Resolved without aborting: the walk finished outright (small or empty source) — reads work.
    return { granted: true, probeReadOk: true };
  } catch (err) {
    const aborted =
      err instanceof DOMException
        ? err.name === 'AbortError'
        : (err as { name?: string })?.name === 'AbortError';
    return { granted: true, probeReadOk: aborted };
  }
}

export function SourcesScreen() {
  const {
    source,
    access,
    photos,
    status: libraryStatus,
    requestAccess,
    forgetActiveSource,
    rescanAfterSourceChange,
  } = usePhotoLibrary();
  const { showToast } = useToast();

  /** null = store not read yet; [] = configured-none; [entry] = v1's single row. */
  const [entries, setEntries] = useState<SourceEntry[] | null>(null);
  const [rowStatus, setRowStatus] = useState<SourceStatus | null>(null);
  const [checking, setChecking] = useState(true);
  const [confirmingForgetId, setConfirmingForgetId] = useState<string | null>(null);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const resolveEntries = useCallback(async () => {
    setChecking(true);
    const store = getSourcesStore();
    const list = await store.list().catch(() => []);
    if (!mountedRef.current) return;
    setEntries(list);
    // Status matters beyond stored rows: the mobile consent card and the manual-picker note
    // reflect live consent even with nothing configured, so only the desktop/FSA empty case
    // (where neither rows nor cards render) skips the access check entirely.
    // The shell's card reads access straight from the library context: no probe walk.
    const needsStatusCheck =
      source.channel !== 'android-shell' && (list.length > 0 || source.channel !== 'tauri-desktop');
    if (!needsStatusCheck) {
      setRowStatus(null);
      setChecking(false);
      return;
    }
    // Trust signal: the library layer is reading this very source successfully right now —
    // skip the redundant probe (it would double-walk large folders on every screen visit).
    if (libraryStatus === 'ready') {
      setRowStatus('connected');
      setChecking(false);
      return;
    }
    const checks = await checkSourceAccess(source);
    if (!mountedRef.current) return;
    setRowStatus(deriveSourceStatus({ accessGranted: checks.granted, probeReadOk: checks.probeReadOk }));
    setChecking(false);
  }, [source, libraryStatus]);

  useEffect(() => {
    void resolveEntries();
  }, [resolveEntries]);

  async function describeActive(): Promise<{ name: string; path?: string } | null> {
    return source.describeSource ? await source.describeSource() : null;
  }

  /** AC18: the add flow — the channel's native picker via the shared context (which also starts
   * the first library scan in the background). A cancelled picker returns silently. */
  async function addSource() {
    await requestAccess();
    const descriptor = await describeActive();
    if (!descriptor) return;
    const store = getSourcesStore();
    const entry: SourceEntry = {
      id: newSourceId(),
      kind: kindForChannel(source.channel),
      name: descriptor.name,
      path: descriptor.path,
      addedAt: Date.now(),
    };
    await store.put(enforceSingleEntry(await store.list().catch(() => []), entry)[0]);
    showToast({ tone: 'success', title: `Now browsing ${descriptor.name}` });
    await resolveEntries();
  }

  /** AC17/AC21: Change re-picks through the native flow and replaces the entry IN PLACE under
   * the same id; cached metadata is invalidated and a fresh scan starts. */
  async function changeSource(entry: SourceEntry) {
    await requestAccess();
    const descriptor = await describeActive();
    if (!descriptor) return;
    const replacement: SourceEntry = {
      ...entry,
      kind: kindForChannel(source.channel),
      name: descriptor.name,
      path: descriptor.path,
    };
    const store = getSourcesStore();
    await store.put(replacement);
    rescanAfterSourceChange();
    showToast({ tone: 'success', title: `Now browsing ${descriptor.name}` });
    await resolveEntries();
  }

  /** AC17/AC21: Forget clears the stored entry AND the metadata cache, returning the library to
   * its onboarding state. */
  async function forgetConfirmed() {
    await getSourcesStore().clear();
    await forgetActiveSource();
    setConfirmingForgetId(null);
    showToast({ tone: 'info', title: 'Source forgotten' });
    await resolveEntries();
  }

  function beginChange(entry: SourceEntry) {
    void changeSource(entry);
  }

  const confirmingEntry = entries?.find((candidate) => candidate.id === confirmingForgetId) ?? null;

  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', position: 'relative' }} data-testid="sources-screen">
      {confirmingEntry ? (
        <ForgetConfirm
          entry={confirmingEntry}
          onCancel={() => setConfirmingForgetId(null)}
          onConfirm={() => void forgetConfirmed()}
        />
      ) : (
        <div style={{ flex: 1, minWidth: 0, overflowY: 'auto' }}>
          <div style={COLUMN}>
            <h3 style={SECTION_HEADING}>Sources</h3>
            {source.channel === 'android-shell' ? (
              <ShellDeviceCard
                access={access}
                onAllow={() => void requestAccess()}
                onOpenSettings={() => void source.openSettings?.()}
              />
            ) : (
            <SourceListBody
              channel={source.channel}
              manualPicker={source.channel === 'browser' && !access.canRequest}
              entries={entries}
              checking={checking}
              rowStatus={rowStatus}
              photoCount={photos.length}
              onAdd={() => void addSource()}
              onChange={beginChange}
              onForget={(entry) => setConfirmingForgetId(entry.id)}
            />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const SECTION_HEADING: CSSProperties = {
  font: 'var(--type-overline)',
  letterSpacing: 'var(--tracking-caps)',
  textTransform: 'uppercase',
  color: 'var(--text-faint)',
  margin: '0 0 4px',
};

function SourceListBody({
  channel,
  manualPicker,
  entries,
  checking,
  rowStatus,
  photoCount,
  onAdd,
  onChange,
  onForget,
}: {
  channel: PhotoSourceChannel;
  /** Browser channel WITHOUT File System Access (Safari/Firefox): canRequest false is its
   * contract-level signature — Chromium's FSA path keeps normal folder rows. */
  manualPicker: boolean;
  entries: SourceEntry[] | null;
  checking: boolean;
  rowStatus: SourceStatus | null;
  photoCount: number;
  onAdd: () => void;
  onChange: (entry: SourceEntry) => void;
  onForget: (entry: SourceEntry) => void;
}) {
  const isMobileConsent = channel === 'tauri-ios';

  // AC19: mobile has no folder concept — one consent card stands in for rows.
  if (isMobileConsent) {
    return (
      <MobileConsentCard connected={rowStatus === 'connected'} checking={checking} onRegrant={onAdd} />
    );
  }

  // AC19: the browser manual-picker fallback — explicit per-session note + Select button.
  if (manualPicker) {
    return (
      <ManualPickerCard
        hasSessionGrant={rowStatus !== null && rowStatus !== 'folder-not-found'}
        onSelect={onAdd}
      />
    );
  }

  if (entries === null || checking) {
    // States matrix, loading: "Checking access…" skeleton row before any status resolves.
    return (
      <div aria-busy="true">
        <CloudSourceRow provider="device" name="" meta="Checking access…" />
      </div>
    );
  }

  if (entries.length === 0) {
    // AC18/D9: flat-centered onboarding, no card chrome.
    return (
      <div style={FLAT_CENTER}>
        <Icon name="images" size={26} style={{ color: 'var(--text-faint)' }} />
        <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-title-sm)' }}>
          Choose a folder to start your library
        </span>
        <span style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-body-sm)', color: 'var(--text-secondary)', maxWidth: '34ch' }}>
          Photos stay on this device. Flux indexes the folder you pick.
        </span>
        <Button variant="primary" onClick={onAdd}>
          Choose folder…
        </Button>
      </div>
    );
  }

  return (
    <>
      {entries.map((entry) => (
        <SourceRow
          key={entry.id}
          entry={entry}
          status={rowStatus}
          photoCount={photoCount}
          onChange={() => onChange(entry)}
          onForget={() => onForget(entry)}
        />
      ))}
      {/* List-ready affordance (D8): shows where a second source will slot in later. */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          marginTop: 12,
          padding: 'var(--space-3)',
          border: '1px dashed var(--stroke)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-faint)',
          font: 'var(--type-label-md)',
        }}
      >
        <Icon name="plus" size={16} />
        <span>
          Add source{' '}
          <em style={{ fontStyle: 'normal', fontWeight: 400 }}>— one source supported for now</em>
        </span>
      </div>
    </>
  );
}

function statusPresentation(status: SourceStatus | null): {
  cloudStatus: 'connected' | 'error' | undefined;
  label: string | undefined;
  icon: string | undefined;
} {
  switch (status) {
    case 'connected':
      return { cloudStatus: 'connected', label: 'Connected', icon: undefined };
    case 'needs-attention':
      return { cloudStatus: 'error', label: 'Needs attention', icon: 'triangle-alert' };
    case 'folder-not-found':
      return { cloudStatus: 'error', label: 'Folder not found', icon: 'folder-x' };
    default:
      return { cloudStatus: undefined, label: undefined, icon: undefined };
  }
}

function SourceRow({
  entry,
  status,
  photoCount,
  onChange,
  onForget,
}: {
  entry: SourceEntry;
  status: SourceStatus | null;
  photoCount: number;
  onChange: () => void;
  onForget: () => void;
}) {
  const presentation = statusPresentation(status);
  // Meta line follows the mockup: "Local folder · 23 270 photos" when connected with a known
  // count, plain kind otherwise (a broken source must not quote a count it cannot verify).
  const kindLabel = entry.kind === 'manual' ? 'Manual selection' : 'Local folder';
  const meta = formatMetadata([
    kindLabel,
    status === 'connected' && photoCount > 0 ? `${formatCount(photoCount)} photos` : null,
  ]);
  return (
    <div style={{ marginBottom: 8 }}>
      <CloudSourceRow
        provider="device"
        name={entry.name}
        meta={meta}
        status={presentation.cloudStatus}
        statusLabel={presentation.label}
        statusIcon={presentation.icon}
        action={
          <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            {/* AC22 recovery: the row's inline re-pick path (F2/F3). */}
            <Button variant="ghost" size="sm" onClick={onChange}>
              Change
            </Button>
            <IconButton icon="trash-2" label="Forget source" onClick={onForget} />
          </span>
        }
      />
    </div>
  );
}

function MobileConsentCard({
  connected,
  checking,
  onRegrant,
}: {
  connected: boolean;
  checking: boolean;
  onRegrant: () => void;
}) {
  return (
    <div>
      {checking ? (
        <CloudSourceRow provider="device" name="Device photos" meta="Checking access…" />
      ) : (
        <CloudSourceRow
          provider="device"
          name="Device photos"
          meta="All photos in your Photos library"
          status={connected ? 'connected' : 'off'}
          statusLabel={connected ? 'Connected' : 'Not granted'}
        />
      )}
      {/* Mockup: a block ghost button under the consent row — re-grant is the retry path. */}
      <Button variant="ghost" block style={{ marginTop: 'var(--space-3)' }} onClick={onRegrant}>
        Re-grant access
      </Button>
      <p style={ROW_NOTE}>iOS has no folders — device access stands in for rows.</p>
    </div>
  );
}

/** AC12: the device is the only source in the Android shell — one card, no folder actions. */
function ShellDeviceCard({
  access,
  onAllow,
  onOpenSettings,
}: {
  access: PhotoSourcePermissionState;
  onAllow: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <div>
      <CloudSourceRow
        provider="device"
        name="Device photos"
        meta="Photos and videos on this device"
        status={access.granted ? 'connected' : 'off'}
        statusLabel={access.granted ? 'Connected' : 'Not granted'}
      />
      {access.granted ? null : (
        <Button variant="ghost" block style={{ marginTop: 'var(--space-3)' }} onClick={access.blocked ? onOpenSettings : onAllow}>
          {access.blocked ? 'Open settings' : 'Allow access'}
        </Button>
      )}
      <p style={ROW_NOTE}>Android decides what Flux can see. Change it in system settings.</p>
    </div>
  );
}

function ManualPickerCard({
  hasSessionGrant,
  onSelect,
}: {
  hasSessionGrant: boolean;
  onSelect: () => void;
}) {
  return (
    <div>
      {hasSessionGrant ? (
        <CloudSourceRow provider="device" name="Chosen photos" meta="Manual selection" status="connected" statusLabel="Connected" />
      ) : null}
      {/* AC19: the plain-truth register — a limitation stated as a fact, never an error. */}
      <div
        style={{
          display: 'flex',
          gap: 'var(--space-2)',
          background: 'var(--warning-soft)',
          color: 'var(--warning)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-3)',
          font: 'var(--type-caption)',
          lineHeight: 1.45,
          margin: '12px 0',
        }}
      >
        <Icon name="triangle-alert" size={14} style={{ flex: 'none', marginTop: 2 }} />
        <span>Your browser can't keep access between visits — you'll re-select your photos each session.</span>
      </div>
      <Button variant="primary" block onClick={onSelect}>
        Select photos…
      </Button>
    </div>
  );
}

const ROW_NOTE: CSSProperties = {
  font: 'var(--type-caption)',
  color: 'var(--text-faint)',
  marginTop: 14,
  maxWidth: '52ch',
};

/**
 * AC17 + ux-design §9: destructive Forget confirms first. The dialog IS the D9 register — flat,
 * centered in the screen area, no card chrome — replacing the list while open (mockups win-short
 * frame). Focus trapped inside, initial focus on Cancel, Escape cancels.
 */
function ForgetConfirm({
  entry,
  onCancel,
  onConfirm,
}: {
  entry: SourceEntry;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    rootRef.current?.querySelector<HTMLButtonElement>('button[data-autofocus]')?.focus();
  }, []);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
      return;
    }
    if (event.key === 'Tab') {
      // Focus trap: exactly two focusables (Cancel / Forget) — cycle at both ends.
      const focusables = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('button') ?? []);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <div
      ref={rootRef}
      onKeyDown={handleKeyDown}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="forget-confirm-title"
      aria-describedby="forget-confirm-body"
      data-testid="forget-confirm"
      style={FLAT_CENTER}
    >
      <span id="forget-confirm-title" style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-title-sm)' }}>
        Forget this source?
      </span>
      <span id="forget-confirm-body" style={{ ...FLAT_CENTER_TEXT, font: 'var(--type-body-sm)', color: 'var(--text-secondary)', maxWidth: '34ch' }}>
        {entry.name} will no longer be scanned; its cached photo data will be removed.
      </span>
      <span style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 4 }}>
        <Button variant="ghost" data-autofocus="" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          Forget
        </Button>
      </span>
    </div>
  );
}
