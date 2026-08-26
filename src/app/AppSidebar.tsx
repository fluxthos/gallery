import { GlassPanel, NavItem } from 'design-system';
import { formatCount } from '../lib/assertContentVoice';
import type { Route } from './routes';

export interface AppSidebarProps {
  route: Route;
  onRoute: (route: Route) => void;
  collapsed: boolean;
  photoCount: number;
}

/**
 * AC1: title bar + sidebar navigation, NavItem rows for Library/Favourites/Albums/Sources.
 * AC2: collapses to the 64px icon rail at the documented breakpoint.
 *
 * Unlike design-system/ui_kits/gallery-desktop/Sidebar.jsx (the UX reference, not copied — see
 * spec.md), this sidebar does not show cloud-source rows, a backup progress bar, or a storage
 * meter under an account row: none of that data is real in this feature (cloud connections are
 * explicitly out of scope — spec.md's "Explicitly out of scope" list), and inventing numbers for
 * a screen that doesn't exist yet would misrepresent what the app actually does, which the
 * content-voice rules this project holds itself to would not let through in copy form either.
 */
export function AppSidebar({ route, onRoute, collapsed, photoCount }: AppSidebarProps) {
  const item = (key: Route, icon: string, label: string, count?: string) => (
    <NavItem
      key={key}
      icon={icon}
      label={label}
      count={collapsed ? undefined : count}
      collapsed={collapsed}
      active={route === key}
      onClick={() => onRoute(key)}
    />
  );

  return (
    <GlassPanel
      level="strong"
      padding="none"
      data-testid="app-sidebar"
      style={{
        width: collapsed ? 'var(--sidebar-w-collapsed)' : 'var(--sidebar-w)',
        flex: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        padding: 8,
        borderRadius: 0,
        borderTop: 0,
        borderBottom: 0,
        borderLeft: 0,
        boxShadow: 'none',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {item('library', 'images', 'All photos', formatCount(photoCount))}
        {item('favourites', 'star', 'Favourites')}
        {item('albums', 'folder', 'Albums')}
        {item('sources', 'cloud', 'Sources')}
        {/* settings-screen AC1/ux-design §2: the gear is the last row of the group — no count,
         * no endSlot; reads cleanly as a 40px icon in the collapsed rail. */}
        {item('settings', 'settings', 'Settings')}
      </div>
    </GlassPanel>
  );
}
