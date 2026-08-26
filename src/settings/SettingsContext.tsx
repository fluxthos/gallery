import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { DesktopDensity } from '../lib/tileSize';
import * as settingsStore from './settingsStore';
import type { AppearanceSettings, ResolvedMode, SettingsMode, SettingsStyle } from './settingsStore';
import { applyDataTheme, combinedDataTheme, readSystemPrefersDark } from './theme';

/**
 * D3 (tech-plan.md): one context for every persisted preference —
 * `{appearance:{style,mode,resolvedMode}, density, sidebarCollapsed}` plus write-through setters.
 *
 * The root `documentElement[data-theme]` attribute is the single source of truth at runtime
 * (AC4): an effect re-applies the combined value whenever style or resolved mode changes, and
 * Classic+Light removes the attribute outright so no stale value lingers after a switch. The
 * index.html boot script has already applied the stored combination before this provider mounts;
 * the first effect run recomputes the identical value (src/settings/theme.ts is shared), so the
 * handover is invisible.
 *
 * Mode=Auto live-follows the OS (AC5): a matchMedia change listener recomputes the resolved mode
 * while the app runs. The listener is armed only while mode === 'auto' and re-syncs from the OS
 * at (re)arm time, so a flip that happened while a fixed mode was active cannot leave a stale
 * reading behind when the user returns to Auto. Legacy `addListener`/`removeListener` fallback
 * covers old WebViews whose MediaQueryList predates EventTarget.
 */

export interface SettingsValue {
  appearance: AppearanceSettings;
  style: SettingsStyle;
  mode: SettingsMode;
  resolvedMode: ResolvedMode;
  density: DesktopDensity;
  sidebarCollapsed: boolean;
  setStyle: (style: SettingsStyle) => void;
  setMode: (mode: SettingsMode) => void;
  setDensity: (density: DesktopDensity) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

const SettingsContext = createContext<SettingsValue | null>(null);

interface MediaQueryListLike {
  matches: boolean;
  addEventListener?: (type: 'change', listener: (event: { matches: boolean }) => void) => void;
  removeEventListener?: (type: 'change', listener: (event: { matches: boolean }) => void) => void;
  addListener?: (listener: (event: { matches: boolean }) => void) => void;
  removeListener?: (listener: (event: { matches: boolean }) => void) => void;
}

function subscribeToSystemDark(onChange: (dark: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const mql = window.matchMedia('(prefers-color-scheme: dark)') as MediaQueryListLike;
  const handler = (event: { matches: boolean }) => onChange(event.matches);
  // Modern engines: addEventListener. Legacy WebViews: the deprecated addListener pair.
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener?.('change', handler);
  }
  if (typeof mql.addListener === 'function') {
    mql.addListener(handler);
    return () => mql.removeListener?.(handler);
  }
  return () => {};
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  // useState lazy initializers read the store synchronously exactly once per mount — the same
  // pattern PhotoLibraryProvider uses for its source/cache instances. The refs mirror the same
  // reads so setters can compute and persist a new value synchronously without a stale-closure
  // risk (and without write-on-mount effects, which would materialise defaults into storage on
  // every fresh launch — AC15 requires the rail/computed collapse in particular to never land
  // in the store unless the user actually chose it).
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => settingsStore.readAppearance());
  const [density, setDensityState] = useState<DesktopDensity>(() => settingsStore.readDensity());
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(() => settingsStore.readSidebarCollapsed());
  const [systemDark, setSystemDark] = useState<boolean>(() => readSystemPrefersDark());
  const appearanceRef = useRef(appearance);

  const resolvedMode: ResolvedMode =
    appearance.mode === 'auto' ? (systemDark ? 'dark' : 'light') : appearance.mode;

  // AC4: keep the root attribute in lockstep with the combined value; null removes it.
  useEffect(() => {
    applyDataTheme(document.documentElement, combinedDataTheme(appearance.style, resolvedMode));
  }, [appearance.style, resolvedMode]);

  // AC5: while Auto is active, follow live OS changes. Re-arms on leaving/returning to Auto and
  // re-syncs from the OS when arming, so the resolved value never survives a disarmed flip.
  useEffect(() => {
    if (appearance.mode !== 'auto') return;
    setSystemDark(readSystemPrefersDark());
    return subscribeToSystemDark(setSystemDark);
  }, [appearance.mode]);

  // Write-through persistence (AC9): each setter writes the store synchronously as part of the
  // user action that produced the change. Nothing is persisted merely by launching.
  const setStyle = useCallback((style: SettingsStyle) => {
    const next = { ...appearanceRef.current, style };
    appearanceRef.current = next;
    settingsStore.writeAppearance(next);
    setAppearance(next);
  }, []);
  const setMode = useCallback((mode: SettingsMode) => {
    const next = { ...appearanceRef.current, mode };
    appearanceRef.current = next;
    settingsStore.writeAppearance(next);
    setAppearance(next);
  }, []);
  const setDensity = useCallback((next: DesktopDensity) => {
    setDensityState(next);
    settingsStore.writeDensity(next);
  }, []);
  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
    settingsStore.writeSidebarCollapsed(collapsed);
  }, []);

  const value = useMemo<SettingsValue>(
    () => ({
      appearance,
      style: appearance.style,
      mode: appearance.mode,
      resolvedMode,
      density,
      sidebarCollapsed,
      setStyle,
      setMode,
      setDensity,
      setSidebarCollapsed,
    }),
    [appearance, resolvedMode, density, sidebarCollapsed, setStyle, setMode, setDensity, setSidebarCollapsed],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings() must be called within a <SettingsProvider>');
  return ctx;
}
