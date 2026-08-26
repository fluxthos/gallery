import { TabBar } from 'design-system';
import type { Route } from './routes';

export interface AppTabBarProps {
  route: Route;
  onRoute: (route: Route) => void;
  iconOnly: boolean;
}

/** AC2: mobile/folded widths show the bottom TabBar instead of the sidebar. */
export function AppTabBar({ route, onRoute, iconOnly }: AppTabBarProps) {
  return (
    <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, zIndex: 25 }}>
      <TabBar
        value={route}
        onChange={(value) => onRoute(value as Route)}
        iconOnly={iconOnly}
        items={[
          { value: 'library', label: 'Library', icon: 'images' },
          { value: 'favourites', label: 'Favourites', icon: 'star' },
          { value: 'albums', label: 'Albums', icon: 'folder' },
          { value: 'sources', label: 'Sources', icon: 'cloud' },
          // settings-screen AC1/OQ3: the gear takes the fifth slot (TabBar contract allows 3–5);
          // the existing iconOnly behavior under 320px needs no special casing for it.
          { value: 'settings', label: 'Settings', icon: 'settings' },
        ]}
      />
    </div>
  );
}
