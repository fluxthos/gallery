import { useState } from 'react';
import { PhotoLibraryProvider, usePhotoLibrary } from './photo-source/PhotoLibraryContext';
import { TitleBar } from './app/TitleBar';
import { AppSidebar } from './app/AppSidebar';
import { AppTabBar } from './app/AppTabBar';
import { PlaceholderScreen } from './app/PlaceholderScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { ViewerScreen } from './screens/ViewerScreen';
import { useShellMode, useViewportWidth, isNarrowMobile } from './lib/breakpoint';
import type { Route } from './app/routes';

/**
 * The real app shell (spec.md AC1-AC2), replacing architecture-planning's placeholder. Composed
 * from design-system primitives via the index.js/.d.ts barrel only — no code copied from
 * design-system/ui_kits/gallery-desktop/{Sidebar,LibraryScreen,ViewerScreen}.jsx or
 * gallery-mobile/MobileApp.jsx, which are the UX reference, per spec.md's explicit instruction.
 */
export function App() {
  return (
    <PhotoLibraryProvider>
      <AppShell />
    </PhotoLibraryProvider>
  );
}

/** Exported (in addition to `App`) so tests can wrap it with a `PhotoLibraryProvider` carrying a
 * deterministic mock source instead of the real channel-detected one — see
 * tests/testUtils/renderWithLibrary.tsx. */
export function AppShell() {
  const { photos } = usePhotoLibrary();
  const shellMode = useShellMode();
  const viewportWidth = useViewportWidth();
  const [route, setRoute] = useState<Route>('library');
  const [collapsed, setCollapsed] = useState(false);
  const [openPhotoId, setOpenPhotoId] = useState<string | null>(null);

  function handleRoute(nextRoute: Route) {
    setRoute(nextRoute);
    setOpenPhotoId(null);
  }

  // AC2: 768-1119px collapses to the rail automatically; the user can still manually collapse
  // the full sidebar at >=1120px via the toggle button.
  const sidebarCollapsed = shellMode === 'rail' || (shellMode === 'full' && collapsed);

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
            onToggleSidebar={() => setCollapsed((v) => !v)}
            onOpenPhoto={setOpenPhotoId}
          />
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

        {shellMode === 'mobile' ? (
          <AppTabBar route={route} onRoute={handleRoute} iconOnly={isNarrowMobile(viewportWidth)} />
        ) : null}
      </div>
    </div>
  );
}
