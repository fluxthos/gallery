import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useState } from 'react';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { SegmentedControl } from 'design-system';
import { AppShell } from '../../src/App';
import { SettingsProvider } from '../../src/settings/SettingsContext';
import { useSettings } from '../../src/settings/SettingsContext';
import {
  createBrowserSourcesStore,
  createTauriSourcesStore,
  enforceSingleEntry,
} from '../../src/sources/sourcesStore';
import { deriveSourceStatus } from '../../src/sources/deriveSourceStatus';
import type { SourceEntry } from '../../src/sources/types';
import type { PhotoAsset, PhotoListOptions, PhotoSource, PhotoSourceChannel, PhotoSourcePermissionState } from '../../src/photo-source/types';
import type { PhotoMetadataCache } from '../../src/storage/types';
import { createNoopCache } from '../../src/storage/types';
import { renderWithLibrary, buildPhotoFixture } from '../testUtils/renderWithLibrary';

// Converted from it.todo() stubs as the pieces landed (Cmok, settings-screen build).
// See tech-plan.md §4 — the authoritative AC-to-test map; each name here must keep matching it.

/** jsdom exposes no matchMedia at all; SettingsProvider guards its absence (readSystemPrefersDark
 * falls back to light), so tests that exercise Auto mode install this controllable fake. The
 * returned handle flips the OS preference and fires the registered change listeners the way a
 * real MediaQueryList would when the user switches their system theme mid-session. */
function stubMatchMedia(initialDark: boolean) {
  const listeners = new Set<(event: { matches: boolean }) => void>();
  const mql = {
    matches: initialDark,
    addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => {
      listeners.delete(listener);
    },
  };
  vi.stubGlobal('matchMedia', vi.fn(() => mql));
  return {
    flip(nextDark: boolean) {
      mql.matches = nextDark;
      for (const listener of listeners) listener({ matches: nextDark });
    },
  };
}

function setViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  act(() => {
    window.dispatchEvent(new Event('resize'));
  });
}

/** jsdom never lays elements out; the virtualized grid renders nothing unless element sizes are
 * stubbed (same helper shape as library-screen.todo.test.tsx). */
function stubElementSize(width: number, height: number) {
  for (const prop of ['clientWidth', 'offsetWidth'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, value: width });
  }
  for (const prop of ['clientHeight', 'offsetHeight'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, value: height });
  }
}

beforeEach(() => {
  // jsdom localStorage and documentElement persist across tests in a file — every test here
  // starts from the fresh-install state it means to exercise.
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

/** Sources-store isolation: fake-indexeddb (and localStorage with it) outlives a single test. */
beforeEach(async () => {
  window.localStorage.removeItem('fluxgallery.sources');
  await createBrowserSourcesStore().clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  setViewportWidth(1024);
  stubElementSize(0, 0);
});

describe('settings: navigation & shell (AC1)', () => {
  it('fifth Settings destination renders in sidebar and tab bar with active-state treatment', async () => {
    setViewportWidth(1440); // desktop sidebar
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });

    // Sidebar: the gear sits in the same NavItem group as the existing four (same active-state
    // mechanism — aria-current="page" once routed).
    const sidebar = () => within(screen.getByTestId('app-sidebar'));
    const gear = sidebar().getByRole('button', { name: 'Settings' });
    expect(gear).toBeInTheDocument();
    expect(gear.getAttribute('aria-current')).toBeNull();

    fireEvent.click(gear);
    // Routed like any other destination: the real Settings screen renders (Slice 2) and the
    // active state matches the other four items' mechanism.
    expect(screen.getByTestId('settings-screen')).toBeInTheDocument();
    expect(sidebar().getByRole('button', { name: 'Settings' }).getAttribute('aria-current')).toBe('page');
    const favourites = sidebar().getByRole('button', { name: 'Favourites' });
    expect(favourites.getAttribute('aria-current')).toBeNull();

    cleanup();
    setViewportWidth(390); // mobile tab bar
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    const tabs = screen.getAllByRole('button', { name: 'Settings' });
    expect(tabs.length).toBe(1);
    expect(tabs[0].getAttribute('aria-current')).toBeNull();

    fireEvent.click(tabs[0]);
    expect(screen.getByTestId('settings-screen')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Settings' }).getAttribute('aria-current')).toBe('page');
    // OQ3: five destinations — the TabBar contract's maximum.
    const tabBarItems = tabs[0].parentElement!.querySelectorAll('button');
    expect(tabBarItems.length).toBe(5);
  });
});

describe('settings: Settings screen (AC2, AC3, AC8, D9)', () => {
  async function openSettings(width = 1440) {
    setViewportWidth(width);
    stubElementSize(1200, 800);
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
  }

  it('Settings screen renders Appearance, Library and About sections', async () => {
    await openSettings();
    const settingsScreen = within(screen.getByTestId('settings-screen'));
    // The three section headings (AC2), desktop shell shows all of them.
    for (const heading of ['Appearance', 'Library', 'About']) {
      expect(settingsScreen.getByText(heading)).toBeInTheDocument();
    }
    // About's three rows (OQ2 resolved minimal).
    expect(settingsScreen.getByText('App')).toBeInTheDocument();
    expect(settingsScreen.getByText('Flux Gallery')).toBeInTheDocument();
    expect(settingsScreen.getByText('Channel')).toBeInTheDocument();
  });

  it('Appearance offers Style (Classic|Editorial) and Mode (Light|Dark|Auto) segmented controls', async () => {
    await openSettings();
    const settingsScreen = within(screen.getByTestId('settings-screen'));

    const styleGroup = settingsScreen.getByRole('radiogroup', { name: 'Style' });
    expect(within(styleGroup).getByRole('radio', { name: 'Classic' }).getAttribute('aria-checked')).toBe('true');
    expect(within(styleGroup).getByRole('radio', { name: 'Editorial' }).getAttribute('aria-checked')).toBe('false');

    const modeGroup = settingsScreen.getByRole('radiogroup', { name: 'Mode' });
    for (const option of ['Light', 'Dark', 'Auto']) {
      expect(within(modeGroup).getByRole('radio', { name: option })).toBeInTheDocument();
    }
    expect(within(modeGroup).getByRole('radio', { name: 'Auto' }).getAttribute('aria-checked')).toBe('true');

    // Selecting applies through the shared setters immediately (AC4 carries the root write).
    fireEvent.click(within(styleGroup).getByRole('radio', { name: 'Editorial' }));
    expect(within(styleGroup).getByRole('radio', { name: 'Editorial' }).getAttribute('aria-checked')).toBe('true');

    // While Auto is active the helper names the live resolution (ux-design §3) and the control
    // points at it via aria-describedby (ux-design §9). Bare jsdom reads the OS as light.
    expect(modeGroup.getAttribute('aria-describedby')).toBe('settings-mode-help');
    expect(document.getElementById('settings-mode-help')?.textContent).toContain(
      'Auto — following your OS (light)',
    );

    // A fixed Mode swaps the helper to the plain explanation and writes the combined root value.
    fireEvent.click(within(modeGroup).getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('editorial dark');
    expect(document.getElementById('settings-mode-help')?.textContent).toBe(
      'Auto follows your operating system',
    );

    // Returning to Auto re-states the live resolution.
    fireEvent.click(within(modeGroup).getByRole('radio', { name: 'Auto' }));
    expect(document.getElementById('settings-mode-help')?.textContent).toContain(
      'Auto — following your OS (light)',
    );
  });

  it('fresh install defaults to Classic + Auto', () => {
    render(<SettingsProvider><SettingsProbe /></SettingsProvider>);
    expect(JSON.parse(screen.getByTestId('probe').textContent ?? '{}')).toEqual({
      style: 'classic',
      mode: 'auto',
      resolvedMode: 'light', // no matchMedia in bare jsdom → OS reads as light
      density: 'm',
      sidebarCollapsed: false,
    });
    // Classic+Light boots with NO data-theme attribute at all (absent, not empty).
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('About shows app name, build version and channel', async () => {
    const pkgVersion = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8'),
    ).version as string;
    await openSettings();
    let about = within(screen.getByTestId('settings-screen'));
    expect(about.getByText('App')).toBeInTheDocument();

    // Version is the real build version (vite define from package.json — D9), rendered as mono.
    const versionRow = about.getByText('Version').parentElement!;
    expect(within(versionRow).getByText(pkgVersion)).toBeInTheDocument();

    // jsdom has no __TAURI_INTERNALS__ → Browser PWA.
    expect(about.getByText('Browser PWA')).toBeInTheDocument();

    // Inside a Tauri webview the same row reads Tauri desktop.
    cleanup();
    Object.defineProperty(window, '__TAURI_INTERNALS__', { configurable: true, value: {} });
    try {
      await openSettings();
      about = within(screen.getByTestId('settings-screen'));
      expect(about.getByText('Tauri desktop')).toBeInTheDocument();
    } finally {
      Reflect.deleteProperty(window, '__TAURI_INTERNALS__');
    }
  });
});

describe('settings: theme application (AC4, AC5, AC6, AC10)', () => {
  it('changing Style/Mode writes the combined data-theme on documentElement', () => {
    render(<SettingsProvider><ThemeControls /></SettingsProvider>);

    // Classic + Light → attribute absent entirely ("no stale attribute lingers on switch").
    fireEvent.click(screen.getByRole('button', { name: 'mode-dark' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: 'style-editorial' }));
    // Editorial + Dark → the curated combined value the DS same-element block resolves.
    expect(document.documentElement.getAttribute('data-theme')).toBe('editorial dark');

    fireEvent.click(screen.getByRole('button', { name: 'mode-light' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('editorial');

    fireEvent.click(screen.getByRole('button', { name: 'style-classic' }));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'mode-auto' }));
    // Auto resolves against matchMedia — unstubbed jsdom has none → light → still absent.
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('Mode=Auto follows live OS changes via matchMedia while the app runs', () => {
    const os = stubMatchMedia(false); // OS starts light
    render(<SettingsProvider><ThemeControls /></SettingsProvider>);

    fireEvent.click(screen.getByRole('button', { name: 'mode-auto' }));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    // OS flips to dark mid-session — no relaunch, root follows.
    act(() => os.flip(true));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    act(() => os.flip(false));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    // Leaving Auto disarms the listener: an OS flip must not move a fixed mode.
    fireEvent.click(screen.getByRole('button', { name: 'mode-light' }));
    act(() => os.flip(true));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    // Returning to Auto re-syncs from the OS first (the flip happened while disarmed).
    fireEvent.click(screen.getByRole('button', { name: 'mode-auto' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('Viewer keeps forced-dark chrome under editorial ancestor', async () => {
    window.localStorage.setItem(
      'fluxgallery.settings.appearance',
      JSON.stringify({ style: 'editorial', mode: 'light' }),
    );
    setViewportWidth(1440);
    stubElementSize(1200, 800);
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    // Root carries the editorial value...
    expect(document.documentElement.getAttribute('data-theme')).toBe('editorial');

    // ...and the Viewer's own element keeps its local forced-dark attribute — the designed
    // ancestor-editorial × descendant-dark token stack (AC6/D3; DS pins cover the values).
    fireEvent.click(screen.getAllByRole('button', { name: /IMG_/ })[0]);
    const viewer = document.querySelector('[data-theme="dark"]');
    expect(viewer).not.toBeNull();
    expect(viewer!.parentElement).not.toBe(document.documentElement);
    expect(within(viewer as HTMLElement).getByRole('button', { name: 'Back to library' })).toBeInTheDocument();

    // Closing returns to the plain editorial app chrome.
    fireEvent.click(screen.getByRole('button', { name: 'Back to library' }));
    expect(document.querySelector('[data-theme="dark"]')).toBeNull();
    expect(document.documentElement.getAttribute('data-theme')).toBe('editorial');
  });

  it('index.html boot script applies stored theme before first paint (structural)', () => {
    // jsdom never loads index.html (canvas-reset.test.ts precedent): pin the inline head script
    // structurally — placement, storage key, resolution inputs, and guarded application.
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8');
    const headStart = html.indexOf('<head>');
    const headEnd = html.indexOf('</head>');
    const moduleScriptAt = html.indexOf('<script type="module"');
    const bodyStart = html.indexOf('<body');
    const bootStart = html.indexOf('fluxgallery.settings.appearance');
    const bootScriptStart = html.lastIndexOf('<script>', bootStart);

    // It lives inline in <head>, before both the body and the deferred module/PWA scripts.
    expect(bootStart).toBeGreaterThan(headStart);
    expect(bootStart).toBeLessThan(headEnd);
    expect(bootScriptStart).toBeGreaterThan(headStart);
    expect(bootScriptStart).toBeLessThan(bodyStart);
    expect(moduleScriptAt).toBeGreaterThan(bootScriptStart);

    const script = html.slice(bootScriptStart, html.indexOf('</script>', bootScriptStart));
    // Same namespaced key the provider persists (D1).
    expect(script).toContain("localStorage.getItem('fluxgallery.settings.appearance')");
    // Auto resolves against the live OS preference at boot.
    expect(script).toContain("'(prefers-color-scheme: dark)'");
    // Writes the COMBINED value ('editorial dark') onto the root — not two separate attributes.
    expect(script).toContain("'editorial'");
    expect(script).toMatch(/setAttribute\('data-theme'/);
    // Classic+Light stays absent, and a storage failure boots defaults instead of breaking.
    expect(script).toMatch(/if \(theme\)/);
    expect(script).toMatch(/catch\s*\(/);
  });
});

describe('settings: persistence (AC9, AC15)', () => {
  it('settings persist across provider remount (relaunch simulation)', () => {
    const first = render(<SettingsProvider><ThemeControls /><SettingsProbe /></SettingsProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'style-editorial' }));
    fireEvent.click(screen.getByRole('button', { name: 'mode-dark' }));
    fireEvent.click(screen.getByRole('button', { name: 'density-l' }));
    first.unmount();

    // "Relaunch": brand-new provider tree over the same profile storage.
    render(<SettingsProvider><SettingsProbe /></SettingsProvider>);
    expect(JSON.parse(screen.getByTestId('probe').textContent ?? '{}')).toEqual({
      style: 'editorial',
      mode: 'dark',
      resolvedMode: 'dark',
      density: 'l',
      sidebarCollapsed: false,
    });
    // And the relaunched root paints the stored combination without any interaction.
    expect(document.documentElement.getAttribute('data-theme')).toBe('editorial dark');
  });

  it('manual sidebar collapse persists; rail collapse stays computed', async () => {
    setViewportWidth(1440); // full sidebar range
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });

    // Manual collapse writes through to the store (AC15).
    fireEvent.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    expect(window.localStorage.getItem('fluxgallery.settings.sidebarCollapsed')).toBe('true');
    expect(within(screen.getByTestId('app-sidebar')).queryByText('All photos')).not.toBeInTheDocument();

    // Remount (relaunch simulation) restores the user's choice.
    cleanup();
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    expect(within(screen.getByTestId('app-sidebar')).queryByText('All photos')).not.toBeInTheDocument();

    // The rail range collapses by viewport computation, never by the store...
    cleanup();
    window.localStorage.removeItem('fluxgallery.settings.sidebarCollapsed');
    setViewportWidth(900); // 768–1119px rail range, stored choice = expanded
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    expect(within(screen.getByTestId('app-sidebar')).queryByText('All photos')).not.toBeInTheDocument();
    // ...and riding through the rail never persists anything.
    expect(window.localStorage.getItem('fluxgallery.settings.sidebarCollapsed')).toBeNull();

    // Back at full width the sidebar expands again — the computed collapse left no trace.
    setViewportWidth(1440);
    expect(within(screen.getByTestId('app-sidebar')).getByText('All photos')).toBeInTheDocument();
  });
});

describe('settings: density (AC12, AC13, AC14)', () => {
  async function openSettings(width = 1440) {
    setViewportWidth(width);
    stubElementSize(1200, 800);
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    return within(screen.getByTestId('settings-screen'));
  }

  function toolbarDensityButton(name: string) {
    // The Library toolbar's density control is iconOnly — its labels ride on aria-label.
    return screen.getByRole('radio', { name });
  }

  it('toolbar and Settings density controls write one shared value', async () => {
    const settingsScreen = await openSettings();

    // Settings writes L...
    const gridGroup = settingsScreen.getByRole('radiogroup', { name: 'Grid size' });
    fireEvent.click(within(gridGroup).getByRole('radio', { name: 'L' }));
    expect(window.localStorage.getItem('fluxgallery.settings.density')).toBe('"l"');

    // ...and the Library toolbar — a different component in a different screen — reads the same
    // shared value (Large tiles active) and writes it back the other way. (Regex name: the
    // sidebar NavItem appends the photo count to its accessible name.)
    fireEvent.click(screen.getByRole('button', { name: /All photos/ }));
    expect(toolbarDensityButton('Medium tiles').getAttribute('aria-checked')).toBe('false');
    expect(toolbarDensityButton('Large tiles').getAttribute('aria-checked')).toBe('true');
    fireEvent.click(toolbarDensityButton('Small tiles'));
    expect(window.localStorage.getItem('fluxgallery.settings.density')).toBe('"s"');

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    const gridGroupAgain = within(screen.getByTestId('settings-screen')).getByRole('radiogroup', { name: 'Grid size' });
    expect(within(gridGroupAgain).getByRole('radio', { name: 'S' }).getAttribute('aria-checked')).toBe('true');
  });

  it('density survives remount and relaunch', async () => {
    const settingsScreen = await openSettings();
    fireEvent.click(within(settingsScreen.getByRole('radiogroup', { name: 'Grid size' })).getByRole('radio', { name: 'L' }));

    cleanup();
    // "Relaunch": fresh shell over the same profile storage; the Library toolbar shows L.
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    expect(toolbarDensityButton('Large tiles').getAttribute('aria-checked')).toBe('true');

    // And a plain remount of just the screen keeps it too (the old reset-on-remount bug).
    cleanup();
    await renderWithLibrary(<AppShell />, { assets: buildPhotoFixture() });
    expect(toolbarDensityButton('Small tiles').getAttribute('aria-checked')).toBe('false');
    expect(toolbarDensityButton('Large tiles').getAttribute('aria-checked')).toBe('true');
  });

  it('Library density section hidden on the mobile shell', async () => {
    // Mobile (<768px): the LIBRARY section is absent entirely — hidden, not disabled (AC14).
    let settingsScreen = await openSettings(390);
    expect(settingsScreen.getByText('Appearance')).toBeInTheDocument();
    expect(settingsScreen.queryByText('Library')).not.toBeInTheDocument();
    expect(settingsScreen.queryByRole('tablist', { name: 'Grid size' })).not.toBeInTheDocument();
    expect(settingsScreen.getByText('About')).toBeInTheDocument();

    // Desktop: present again. Rows also switch layout register between shells.
    cleanup();
    settingsScreen = await openSettings(1440);
    expect(settingsScreen.getByText('Library')).toBeInTheDocument();
    expect(settingsScreen.getByText('Grid size')).toBeInTheDocument();
  });
});

describe('settings: sources store (AC20)', () => {
  const entryA = (id: string, addedAt: number, name = 'Pictures'): SourceEntry => ({
    id,
    kind: 'local-folder',
    name,
    path: `D:\\${name}`,
    addedAt,
  });

  it('SourcesStore is list-shaped with stable ids; v1 enforces at most one entry', async () => {
    // Both channel implementations agree on the list contract. Browser first (IndexedDB):
    const browser = createBrowserSourcesStore();
    await browser.put(entryA('src-a', 200));
    await browser.put(entryA('src-b', 100, 'Archive'));
    expect((await browser.list()).map((entry) => entry.id)).toEqual(['src-b', 'src-a']); // oldest first
    // Same id replaces IN PLACE — stable identity, never a duplicate row.
    await browser.put(entryA('src-b', 100, 'Archive v2'));
    const afterReplace = await browser.list();
    expect(afterReplace.length).toBe(2);
    expect(afterReplace.find((entry) => entry.id === 'src-b')?.name).toBe('Archive v2');
    await browser.clear();
    expect(await browser.list()).toEqual([]);

    // Tauri (namespaced localStorage JSON) mirrors the exact same shape:
    const tauri = createTauriSourcesStore();
    await tauri.put(entryA('src-a', 200));
    await tauri.put(entryA('src-b', 100, 'Archive'));
    expect((await tauri.list()).map((entry) => entry.id)).toEqual(['src-b', 'src-a']);
    await tauri.clear();
    expect(await tauri.list()).toEqual([]);
    // Corrupt payload resolves as "nothing configured", never a throw.
    window.localStorage.setItem('fluxgallery.sources', '{oops');
    expect(await tauri.list()).toEqual([]);

    // v1 policy helper: at most one entry survives, newest incoming wins.
    expect(enforceSingleEntry([entryA('old', 1)], entryA('new', 2)).map((entry) => entry.id)).toEqual(['new']);

    // The pure status derivation (D7) pinned beside the store shape it feeds:
    expect(deriveSourceStatus({ accessGranted: true })).toBe('connected');
    expect(deriveSourceStatus({ accessGranted: true, probeReadOk: false })).toBe('needs-attention');
    expect(deriveSourceStatus({ accessGranted: false })).toBe('folder-not-found');
  });
});

describe('settings: Sources screen (AC16, AC18, AC19, AC22)', () => {
  function seedEntry(overrides: Partial<SourceEntry> = {}): SourceEntry {
    return {
      id: 's1',
      kind: 'local-folder',
      name: 'Pictures',
      path: 'D:\\Pictures',
      addedAt: Date.parse('2026-08-01T10:00:00Z'),
      ...overrides,
    };
  }

  async function openSources(source: PhotoSource, cache?: PhotoMetadataCache, harnessGranted = true) {
    setViewportWidth(1440);
    stubElementSize(1200, 800);
    await renderWithLibrary(<AppShell />, { source, assets: buildPhotoFixture(), cache, granted: harnessGranted });
    fireEvent.click(screen.getByRole('button', { name: 'Sources' }));
  }

  it('Sources rows render with Connected / Needs attention / Folder not found', async () => {
    // Connected — the happy row, with its verified count in the meta line (mockup: "Local
    // folder · N photos"; the fixture carries 10 photos across its three months).
    await createBrowserSourcesStore().put(seedEntry());
    await openSources(buildSourceMock({ queryGranted: true }));
    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(screen.getByText('Pictures')).toBeInTheDocument();
    expect(await screen.findByText(/10 photos/)).toBeInTheDocument();

    cleanup();
    window.localStorage.removeItem('fluxgallery.sources');
    await createBrowserSourcesStore().clear();

    // Folder not found — the adapter reports not-granted (path gone on disk, or handle lapsed).
    await createBrowserSourcesStore().put(seedEntry());
    await openSources(buildSourceMock({ queryGranted: false }), undefined, false);
    expect(await screen.findByText('Folder not found')).toBeInTheDocument();
    // A broken source must NOT quote a count it cannot verify (scoped to this screen — the
    // sidebar's "All photos" nav row legitimately matches a bare /photos/).
    const sourcesArea = within(screen.getByTestId('sources-screen'));
    expect(sourcesArea.queryByText(/photos/)).not.toBeInTheDocument();

    cleanup();
    window.localStorage.removeItem('fluxgallery.sources');
    await createBrowserSourcesStore().clear();

    // Needs attention — exercised end-to-end in the dedicated AC22 test below; the pure
    // derivation for all three states is pinned in the store test above.
  }, 20000);

  it('Sources empty state offers the choose-folder onboarding', async () => {
    // Spy delegates to the real mock method so the pick flips the internal grant exactly like
    // a native picker flow would.
    const base = buildSourceMock({ queryGranted: false, descriptor: { name: 'Pictures', path: 'D:\\Pictures' } });
    const requestAccessSpy = vi.fn(base.requestAccess);
    const source: PhotoSource = { ...base, requestAccess: requestAccessSpy };
    await openSources(source, undefined, false);

    // D9 register: flat and centered, no card chrome (same guard as the app-shell D9 test).
    const title = await screen.findByText('Choose a folder to start your library');
    const container = title.parentElement as HTMLElement;
    expect(container).not.toHaveClass('lm-glass');
    expect(container.style.justifyContent).toBe('center');
    expect(screen.getByText('Photos stay on this device. Flux indexes the folder you pick.')).toBeInTheDocument();

    // AC18: the CTA IS the existing requestAccess() onboarding path — and a completed pick
    // lands as a row (F1). Exactly one picker invocation for one click (the harness's own
    // pre-grant is off in this scenario).
    fireEvent.click(screen.getByRole('button', { name: 'Choose folder…' }));
    expect(requestAccessSpy).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Now browsing Pictures')).toBeInTheDocument(); // success toast
    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(screen.getByText('Pictures')).toBeInTheDocument();
    // List-ready affordance shows where source #2 will slot in later (D8).
    expect(screen.getByText(/one source supported for now/)).toBeInTheDocument();
  }, 20000);

  it('mobile consent card replaces rows; manual-picker note with Select button', async () => {
    // Android/iOS: no folders — one consent card instead of rows (AC19), reflecting live consent.
    // Not-granted first (no harness pre-grant): the card says so and offers Re-grant.
    await openSources(buildSourceMock({ channel: 'tauri-ios', queryGranted: false }), undefined, false);
    expect(await screen.findByText('All photos in your Photos library')).toBeInTheDocument();
    expect(screen.getByText('Device photos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Re-grant access' })).toBeInTheDocument();
    expect(screen.getByText('Not granted')).toBeInTheDocument();
    expect(screen.queryByText('Change')).not.toBeInTheDocument();
    expect(screen.queryByText(/Add source/)).not.toBeInTheDocument();

    cleanup();
    await createBrowserSourcesStore().clear();
    await openSources(buildSourceMock({ channel: 'tauri-ios', queryGranted: true }));
    expect(await screen.findByText('All photos in your Photos library')).toBeInTheDocument();
    expect(await screen.findByText('Connected')).toBeInTheDocument();

    cleanup();
    await createBrowserSourcesStore().clear();

    // Safari/Firefox manual picker: explicit per-session note + Select button (AC19).
    await openSources(
      buildSourceMock({ channel: 'browser', canRequest: false, descriptor: null }),
      undefined,
      false,
    );
    expect(
      await screen.findByText(/can't keep access between visits/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select photos…' })).toBeInTheDocument();
    // No folder rows or add-hint exist on this channel at all.
    expect(screen.queryByRole('button', { name: 'Forget source' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Add source/)).not.toBeInTheDocument();
  }, 20000);

  it('granted-but-failing reads surface Needs attention with re-pick, not Connected', async () => {
    // AC22: the desktop persisted-scope gap — queryAccess says "granted" but actual reads fail.
    await createBrowserSourcesStore().put(seedEntry());
    await openSources(buildSourceMock({ queryGranted: true, listError: 'scope revoked mid-read' }));

    expect(await screen.findByText('Needs attention')).toBeInTheDocument();
    // Never an unqualified "authorized": no Connected badge anywhere on the screen.
    expect(screen.queryByText('Connected')).not.toBeInTheDocument();
    // And the recovery action is right there inline (ux-design F3).
    expect(screen.getByRole('button', { name: 'Change' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Forget source' })).toBeInTheDocument();
  }, 20000);
});

describe('settings: Forget / Change (AC17, AC21)', () => {
  function buildFlowingSource(options: { descriptorName?: string } = {}): PhotoSource {
    return buildSourceMock({
      queryGranted: true,
      descriptor: { name: options.descriptorName ?? 'Pictures', path: 'D:\\Pictures' },
    });
  }

  /** A PhotoMetadataCache that counts clears — the AC21 assertion target. */
  function countingCache(): PhotoMetadataCache & { clearCount: number } {
    const state = { clearCount: 0 };
    return {
      getAll: createNoopCache().getAll,
      putAll: createNoopCache().putAll,
      clear: async () => {
        state.clearCount += 1;
      },
      get clearCount() {
        return state.clearCount;
      },
    };
  }

  async function openSourcesReady(cache?: PhotoMetadataCache) {
    setViewportWidth(1440);
    stubElementSize(1200, 800);
    const source = buildFlowingSource();
    await createBrowserSourcesStore().put({
      id: 's1',
      kind: 'local-folder',
      name: 'Pictures',
      path: 'D:\\Pictures',
      addedAt: Date.parse('2026-08-01T10:00:00Z'),
    });
    await renderWithLibrary(<AppShell />, { source, assets: buildPhotoFixture(), cache });
    fireEvent.click(screen.getByRole('button', { name: 'Sources' }));
    await screen.findByText('Connected'); // row resolved before interactions
    return source;
  }

  it('Change replaces the entry in place; Forget confirms (focus trap, Esc) then clears', async () => {
    await openSourcesReady();

    // --- Change: re-pick through the native flow, SAME list slot/id (AC17). ---
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    expect(await screen.findByText('Now browsing Pictures')).toBeInTheDocument();
    const entries = await createBrowserSourcesStore().list();
    expect(entries.length).toBe(1);
    expect(entries[0].id).toBe('s1');

    // --- Forget: destructive, so it confirms first (UX spec-feedback #1 → AC17). ---
    fireEvent.click(screen.getByRole('button', { name: 'Forget source' }));
    const dialog = await screen.findByTestId('forget-confirm');
    expect(within(dialog).getByText('Forget this source?')).toBeInTheDocument();
    expect(within(dialog).getByText(/will no longer be scanned/)).toBeInTheDocument();
    // Initial focus sits on Cancel — a destructive action is never one accidental Enter away.
    expect(document.activeElement?.textContent).toBe('Cancel');

    // Focus trap: Shift+Tab from the first focusable wraps to the last (and stays inside).
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(document.activeElement?.textContent).toBe('Forget');

    // Escape cancels without clearing anything.
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByTestId('forget-confirm')).not.toBeInTheDocument();
    expect((await createBrowserSourcesStore().list()).length).toBe(1);

    // Confirming destroys the entry and returns the library to onboarding (AC17's second half).
    fireEvent.click(screen.getByRole('button', { name: 'Forget source' }));
    await screen.findByTestId('forget-confirm');
    await act(async () => {
      fireEvent.click(within(screen.getByTestId('forget-confirm')).getByRole('button', { name: 'Forget' }));
    });
    expect(await screen.findByText('Source forgotten')).toBeInTheDocument();
    expect((await createBrowserSourcesStore().list()).length).toBe(0);
    // Library back at the empty/onboarding state:
    fireEvent.click(screen.getByRole('button', { name: /All photos/ }));
    expect(await screen.findByText('Browse the photos on this device')).toBeInTheDocument();
  }, 30000);

  it('Forget/Change invalidates the metadata cache', async () => {
    // Change invalidates + rescans:
    const changeCache = countingCache();
    await openSourcesReady(changeCache);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    });
    expect(await screen.findByText('Now browsing Pictures')).toBeInTheDocument();
    expect(changeCache.clearCount).toBeGreaterThanOrEqual(1);
    // The rescan actually repopulated: back in Library the grid is real again, not empty.
    fireEvent.click(screen.getByRole('button', { name: /All photos/ }));
    expect(await screen.findAllByRole('button', { name: /IMG_/ }).then((tiles) => tiles.length)).toBeGreaterThan(0);

    cleanup();
    window.localStorage.removeItem('fluxgallery.sources');
    await createBrowserSourcesStore().clear();

    // Forget invalidates too:
    const forgetCache = countingCache();
    await openSourcesReady(forgetCache);
    fireEvent.click(screen.getByRole('button', { name: 'Forget source' }));
    await screen.findByTestId('forget-confirm');
    await act(async () => {
      fireEvent.click(within(screen.getByTestId('forget-confirm')).getByRole('button', { name: 'Forget' }));
    });
    expect(await screen.findByText('Source forgotten')).toBeInTheDocument();
    expect(forgetCache.clearCount).toBeGreaterThanOrEqual(1);
  }, 30000);
});

describe('settings: a11y (ux-design §9)', () => {
  /** Controlled harness — arrow-key traversal moves selection through the parent's state, so
   * wrap-around can be asserted across renders. */
  function SegmentedHarness() {
    const [value, setValue] = useState('light');
    return (
      <SegmentedControl
        ariaLabel="Mode"
        describedBy="mode-help"
        value={value}
        onChange={setValue}
        items={[
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
          { value: 'auto', label: 'Auto' },
        ]}
      />
    );
  }

  it('SegmentedControl arrow-key traversal with roving tabindex (DS-level behaviour)', () => {
    const { container } = render(<SegmentedHarness />);
    const group = container.querySelector('[role="radiogroup"]');
    expect(group).not.toBeNull();
    // Radiogroup semantics per ux-design §9 / mockups markup (was tablist before this build).
    expect(group!.getAttribute('aria-label')).toBe('Mode');
    expect(group!.getAttribute('aria-describedby')).toBe('mode-help');

    const options = () => Array.from(group!.querySelectorAll('button'));
    // Roving tabindex: exactly ONE Tab stop, sitting on the active option.
    expect(options().map((button) => button.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(options()[0].getAttribute('aria-checked')).toBe('true');
    expect(options()[0].getAttribute('role')).toBe('radio');

    // ArrowRight moves focus AND selection together...
    fireEvent.keyDown(group!, { key: 'ArrowRight' });
    expect(options()[1].getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(options()[1]);
    expect(options().map((button) => button.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);

    // ...wraps forward past the end...
    fireEvent.keyDown(group!, { key: 'ArrowRight' });
    fireEvent.keyDown(group!, { key: 'ArrowRight' });
    expect(options()[0].getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(options()[0]);

    // ...and wraps backward too. Vertical arrows behave identically (kit uses these in dense
    // toolbars as well).
    fireEvent.keyDown(group!, { key: 'ArrowLeft' });
    expect(options()[2].getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(options()[2]);
    fireEvent.keyDown(group!, { key: 'ArrowDown' });
    expect(options()[0].getAttribute('aria-checked')).toBe('true');
    fireEvent.keyDown(group!, { key: 'ArrowUp' });
    expect(options()[2].getAttribute('aria-checked')).toBe('true');

    // Pointer clicks keep working unchanged alongside the keyboard path.
    fireEvent.click(options()[1]);
    expect(options()[1].getAttribute('aria-checked')).toBe('true');

    // Other keys pass through untouched (no preventDefault side effects on unrelated handlers).
    fireEvent.keyDown(group!, { key: 'End' });
    expect(document.activeElement).toBe(options()[2]);
  });
});

// --- sources test harnesses --------------------------------------------------------------------

/** Channel-configurable PhotoSource mock whose failure modes are exactly the ones
 * deriveSourceStatus distinguishes: not-granted (folder-not-found), granted-but-list-throws
 * (needs attention — the desktop persisted-scope gap), all-good (connected). requestAccess flips
 * the internal grant like a real adapter would. describeSource is optional in the contract, so
 * mocks may omit it too — hence the conditional spread. */
function buildSourceMock(options: {
  channel?: PhotoSourceChannel;
  queryGranted?: boolean;
  canRequest?: boolean;
  listError?: string;
  descriptor?: { name: string; path?: string } | null;
}): PhotoSource {
  const canRequest = options.canRequest ?? true;
  let accessGranted = options.queryGranted ?? false;
  const assets = buildPhotoFixture();
  const source: PhotoSource = {
    channel: options.channel ?? 'tauri-desktop',
    requestAccess: async (): Promise<PhotoSourcePermissionState> => {
      accessGranted = true;
      return { granted: true, canRequest };
    },
    queryAccess: async (): Promise<PhotoSourcePermissionState> => ({ granted: accessGranted, canRequest }),
    list: async (listOptions?: PhotoListOptions): Promise<PhotoAsset[]> => {
      if (!accessGranted) throw new Error('Access not granted');
      if (options.listError) throw new Error(options.listError);
      if (assets.length > 0) listOptions?.onBatch?.(assets);
      return assets;
    },
    thumbnail: async () => new Blob(['t']),
    read: async () => new Blob(['r']),
  };
  if (options.descriptor !== undefined) {
    return { ...source, describeSource: async () => options.descriptor ?? null };
  }
  return source;
}

// --- settings provider harnesses ---------------------------------------------------------------

/** Reads the live context value out as JSON so assertions stay declarative. */
function SettingsProbe() {
  const settings = useSettings();
  return (
    <div data-testid="probe">
      {JSON.stringify({
        style: settings.style,
        mode: settings.mode,
        resolvedMode: settings.resolvedMode,
        density: settings.density,
        sidebarCollapsed: settings.sidebarCollapsed,
      })}
    </div>
  );
}

/** Buttons driving every setter, so tests interact the way the UI will. */
function ThemeControls() {
  const { style, mode, setStyle, setMode, density, setDensity } = useSettings();
  return (
    <div>
      <span data-testid="current">{`${style}/${mode}/${density}`}</span>
      <button type="button" onClick={() => setStyle('classic')}>style-classic</button>
      <button type="button" onClick={() => setStyle('editorial')}>style-editorial</button>
      <button type="button" onClick={() => setMode('light')}>mode-light</button>
      <button type="button" onClick={() => setMode('dark')}>mode-dark</button>
      <button type="button" onClick={() => setMode('auto')}>mode-auto</button>
      <button type="button" onClick={() => setDensity('s')}>density-s</button>
      <button type="button" onClick={() => setDensity('m')}>density-m</button>
      <button type="button" onClick={() => setDensity('l')}>density-l</button>
    </div>
  );
}
