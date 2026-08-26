import { Icon } from 'design-system';

const COPY: Record<string, { title: string; body: string; icon: string }> = {
  favourites: {
    title: 'Favourites is not built yet',
    body: 'Starring photos in Library will show them here once this screen ships.',
    icon: 'star',
  },
  albums: {
    title: 'Albums is not built yet',
    body: 'Grouping photos into albums will show them here once this screen ships.',
    icon: 'folder',
  },
  sources: {
    title: 'Sources is not built yet',
    body: 'Connecting cloud storage will show up here once this screen ships.',
    icon: 'cloud',
  },
};

/**
 * AC1: Favourites/Albums/Sources route to a "not built yet" placeholder, not a broken link.
 * Content voice (AC13): names the next step / states the fact plainly, no failure framing, no
 * exclamation marks, sentence case.
 *
 * Spec D9 (app-wide): informational states are flat and centered — no card chrome. The single
 * container below is the mockups' `.flat-center` pattern (mockups.html:230): flex column,
 * centered both axes, no background/border/shadow. Same metrics as LibraryScreen's FLAT_CENTER —
 * keep the two in sync if either changes.
 *
 * Sizing note (pixel-audit follow-up 2026-08-26): border-box + padding-compensated max-width so
 * narrow shells wrap text inside the viewport while desktop keeps its exact 380px text column in
 * a 444px box — see FLAT_CENTER in LibraryScreen.tsx for the full rationale.
 */
export function PlaceholderScreen({ route }: { route: string }) {
  const copy = COPY[route] ?? COPY.sources;
  return (
    <div
      style={{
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
      }}
    >
      <Icon name={copy.icon} size={24} style={{ color: 'var(--text-faint)' }} />
      <span style={{ maxWidth: '100%', overflowWrap: 'break-word', font: 'var(--type-title-sm)', color: 'var(--text-primary)' }}>
        {copy.title}
      </span>
      <span style={{ maxWidth: '100%', overflowWrap: 'break-word', font: 'var(--type-body-sm)', color: 'var(--text-secondary)' }}>
        {copy.body}
      </span>
    </div>
  );
}
