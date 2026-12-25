import { useState } from 'react';
import { FavouritesProvider } from './favourites/FavouritesContext';
import { PhotoLibraryProvider, usePhotoLibrary } from './photo-source/PhotoLibraryContext';
import { useSettings } from './settings/SettingsContext';
import { ToastProvider, ToastHost } from './app/ToastHost';
import { TitleBar } from './app/TitleBar';
import { AppSidebar } from './app/AppSidebar';
import { AppTabBar } from './app/AppTabBar';
import { PlaceholderScreen } from './app/PlaceholderScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { ViewerScreen } from './screens/ViewerScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SourcesScreen } from './screens/SourcesScreen';
import { useShellMode, useViewportWidth, isNarrowMobile } from './lib/breakpoint';
import type { Route } from './app/routes';
import { useBackLayer } from './app/useBackLayer';

/**
 * The real app shell (spec.md AC1-AC2), replacing architecture-planning's placeholder. Composed
 * from design-system primitives via the index.js/.d.ts barrel only — no code copied from
 * design-system/ui_kits/gallery-desktop/{Sidebar,LibraryScreen,ViewerScreen}.jsx or
 * gallery-mobile/MobileApp.jsx, which are the UX reference, per spec.md's explicit instruction.
 */
export function App() {
  // favourites D2: FavouritesProvider sits ABOVE PhotoLibraryProvider — the library hydrates
  // isFavorite from it and drives its orphan prune; the reverse edge would be a cycle.
  return (
    <FavouritesProvider>
      <PhotoLibraryProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </PhotoLibraryProvider>
    </FavouritesProvider>
  );
}

/** Exported (in addition to `App`) so tests can wrap it with a `PhotoLibraryProvider` carrying a
 * deterministic mock source instead of the real channel-detected one — see
 * tests/testUtils/renderWithLibrary.tsx. */
export function AppShell() {
  const { photos } = usePhotoLibrary();
  // AC15 (settings-screen): the MANUAL collapse choice persists across relaunches via the
  // settings context; the rail range below stays computed from the viewport and is never
  // written back (D5 — the store only ever records what the user chose at full width).
  const { sidebarCollapsed: manualCollapse, setSidebarCollapsed } = useSettings();
  const shellMode = useShellMode();
  const viewportWidth = useViewportWidth();
  const [route, setRoute] = useState<Route>('library');
  const [openPhotoId, setOpenPhotoId] = useState<string | null>(null);

  function handleRoute(nextRoute: Route) {
    setRoute(nextRoute);
    setOpenPhotoId(null);
  }

  useBackLayer(route !== 'library', () => handleRoute('library'));

  // AC2: 768-1119px collapses to the rail automatically; the user can still manually collapse
  // the full sidebar at >=1120px via the toggle button.
  const sidebarCollapsed = shellMode === 'rail' || (shellMode === 'full' && manualCollapse);

  return (
    <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <TitleBar route={route} />
      <div style={{ flex: 1, minHeight: 0, display: 'flex', position: 'relative' }}>
        {shellMode === 'mobile' ? null : (
          <AppSidebar
            route={route}
            onRoute={handleRoute}
            collapsed={sidebarCollapsed}
            photoCount={photos.length}
          />
        )}

        {route === 'library' ? (
          <LibraryScreen
            onToggleSidebar={() => setSidebarCollapsed(!manualCollapse)}
            onOpenPhoto={setOpenPhotoId}
          />
        ) : route === 'settings' ? (
          /* settings-screen AC2: the fifth destination's real screen (Slice 2). */
          <SettingsScreen />
        ) : route === 'sources' ? (
          /* settings-screen AC16: the fourth destination becomes the real source manager. */
          <SourcesScreen />
        ) : (
          <PlaceholderScreen route={route} />
        )}

        {openPhotoId ? (
          <ViewerScreen
            photoId={openPhotoId}
            onClose={() => setOpenPhotoId(null)}
            onStepTo={setOpenPhotoId}
          />
        ) : null}

        {/* D11: Forget/Change confirmations render bottom-center inside the shell. */}
        <ToastHost />

        {shellMode === 'mobile' ? (
          <AppTabBar route={route} onRoute={handleRoute} iconOnly={isNarrowMobile(viewportWidth)} />
        ) : null}
      </div>
    </div>
  );
}
