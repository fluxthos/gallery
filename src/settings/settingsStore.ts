import type { DesktopDensity } from '../lib/tileSize';

/**
 * D1 (tech-plan.md): the settings persistence layer — namespaced localStorage keys read and
 * written synchronously. Synchronous reads are load-bearing for AC10: the index.html boot script
 * must resolve the stored theme before the first paint, which no async backend (sqlite kv,
 * IndexedDB) can do without a boot-round-trip flash for ~6 small values. localStorage persists
 * per profile on both channels (WebView2 profile dir / PWA origin), matching AC11's per-device
 * semantics.
 *
 * Every read validates its shape and falls back to the documented fresh-install defaults
 * (AC8: Classic + Auto, density 'm', sidebar expanded) — corrupt or half-written JSON boots
 * defaults instead of throwing, on both channels, exactly like the boot script's guard.
 *
 * PII note (Bagnik): these values are non-PII UI preferences only — style/mode enums, a density
 * letter, a boolean. No filesystem paths or user content ever enters this namespace; source
 * paths live in the SourcesStore (src/sources/) and the desktop channel's own access key.
 */

export type SettingsStyle = 'classic' | 'editorial';
export type SettingsMode = 'light' | 'dark' | 'auto';
/** Mode=Auto resolves against the OS at runtime; this is what actually lands on the root. */
export type ResolvedMode = 'light' | 'dark';

export interface AppearanceSettings {
  style: SettingsStyle;
  mode: SettingsMode;
}

export const DEFAULT_APPEARANCE: AppearanceSettings = { style: 'classic', mode: 'auto' };
export const DEFAULT_DENSITY: DesktopDensity = 'm';

const APPEARANCE_KEY = 'fluxgallery.settings.appearance';
const DENSITY_KEY = 'fluxgallery.settings.density';
const SIDEBAR_COLLAPSED_KEY = 'fluxgallery.settings.sidebarCollapsed';

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode, quota) — settings keep working for this session,
    // they just won't be remembered across a relaunch (same trade as the photo sources).
  }
}

const STYLES: readonly SettingsStyle[] = ['classic', 'editorial'];
const MODES: readonly SettingsMode[] = ['light', 'dark', 'auto'];
const DENSITIES: readonly DesktopDensity[] = ['s', 'm', 'l'];

/** Per-field validation: an object carrying only a valid `mode` still yields the default
 * style, never a partially-corrupt combined state. */
export function readAppearance(): AppearanceSettings {
  const raw = readJson(APPEARANCE_KEY);
  if (raw === null || typeof raw !== 'object') return { ...DEFAULT_APPEARANCE };
  const record = raw as Record<string, unknown>;
  return {
    style: STYLES.includes(record.style as SettingsStyle) ? (record.style as SettingsStyle) : DEFAULT_APPEARANCE.style,
    mode: MODES.includes(record.mode as SettingsMode) ? (record.mode as SettingsMode) : DEFAULT_APPEARANCE.mode,
  };
}

export function writeAppearance(appearance: AppearanceSettings): void {
  writeJson(APPEARANCE_KEY, appearance);
}

export function readDensity(): DesktopDensity {
  const raw = readJson(DENSITY_KEY);
  return DENSITIES.includes(raw as DesktopDensity) ? (raw as DesktopDensity) : DEFAULT_DENSITY;
}

export function writeDensity(density: DesktopDensity): void {
  writeJson(DENSITY_KEY, density);
}

export function readSidebarCollapsed(): boolean {
  return readJson(SIDEBAR_COLLAPSED_KEY) === true;
}

export function writeSidebarCollapsed(collapsed: boolean): void {
  writeJson(SIDEBAR_COLLAPSED_KEY, collapsed);
}
