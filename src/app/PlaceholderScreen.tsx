import { GlassPanel, Icon } from 'design-system';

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
 */
export function PlaceholderScreen({ route }: { route: string }) {
  const copy = COPY[route] ?? COPY.sources;
  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <GlassPanel
        level="soft"
        padding="default"
        style={{
          maxWidth: 360,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--space-3)',
        }}
      >
        <Icon name={copy.icon} size={24} style={{ color: 'var(--text-faint)' }} />
        <span style={{ font: 'var(--type-title-sm)', color: 'var(--text-primary)' }}>{copy.title}</span>
        <span style={{ font: 'var(--type-body-sm)', color: 'var(--text-secondary)' }}>{copy.body}</span>
      </GlassPanel>
    </div>
  );
}
