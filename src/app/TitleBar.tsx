import { useEffect, useState } from 'react';
import { IconButton } from 'design-system';

const SCREEN_LABELS: Record<string, string> = {
  library: 'Library',
  favourites: 'Favourites',
  albums: 'Albums',
  sources: 'Sources',
  settings: 'Settings',
};

/**
 * AC1: title bar. Window controls are only wired up (and only rendered) inside the Tauri shell —
 * a browser tab has no window to minimise/maximise/close, and pretending otherwise would be a
 * dead button, which the content-voice rules treat the same as any other broken affordance.
 */
export function TitleBar({ route }: { route: string }) {
  const isTauri = useIsTauri();

  return (
    <div
      style={{
        height: 'var(--titlebar-h)',
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3)',
        padding: '0 var(--space-2) 0 var(--space-4)',
        borderBottom: '1px solid var(--stroke-hairline)',
        background: 'var(--glass-strong)',
        backdropFilter: 'blur(var(--blur-lg)) saturate(180%)',
        WebkitBackdropFilter: 'blur(var(--blur-lg)) saturate(180%)',
        zIndex: 30,
      }}
    >
      <span style={{ font: '200 19px/1 var(--font-sans)', letterSpacing: '-0.03em' }}>Flux Gallery</span>
      <span style={{ width: 1, height: 18, background: 'var(--stroke)' }} />
      <span style={{ font: 'var(--type-label-sm)', color: 'var(--text-muted)' }}>
        {SCREEN_LABELS[route] ?? 'Library'}
      </span>
      {isTauri ? <TauriWindowControls /> : null}
    </div>
  );
}

function useIsTauri(): boolean {
  const [isTauri, setIsTauri] = useState(false);
  useEffect(() => {
    setIsTauri(typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window);
  }, []);
  return isTauri;
}

function TauriWindowControls() {
  const handle = (action: 'minimize' | 'toggleMaximize' | 'close') => async () => {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    await win[action]();
  };

  return (
    <span style={{ display: 'flex', gap: 2, marginLeft: 'auto' }}>
      <IconButton icon="minus" label="Minimise" size="sm" onClick={handle('minimize')} />
      <IconButton icon="square" label="Maximise" size="sm" onClick={handle('toggleMaximize')} />
      <IconButton icon="x" label="Close" size="sm" onClick={handle('close')} />
    </span>
  );
}
