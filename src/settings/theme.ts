import type { ResolvedMode, SettingsStyle } from './settingsStore';

/**
 * AC4: the root element's combined `data-theme` value is the single source of truth at runtime —
 * four states: absent (Classic+Light), "dark", "editorial", "editorial dark". The DS resolves all
 * four (the same-element `[data-theme~="editorial"][data-theme~="dark"]` block added by the
 * editorial rebuild serves the combined value).
 *
 * Shared by SettingsProvider (runtime writes) and the AC10 structural test (which pins that the
 * index.html boot script computes the identical combination before first paint) — one function,
 * so the two implementations cannot drift.
 */
export function combinedDataTheme(style: SettingsStyle, resolvedMode: ResolvedMode): string | null {
  const tokens: string[] = [];
  if (style === 'editorial') tokens.push('editorial');
  if (resolvedMode === 'dark') tokens.push('dark');
  return tokens.length > 0 ? tokens.join(' ') : null;
}

/** Writes the combined value onto an element root; Classic+Light REMOVES the attribute entirely
 * (spec.md "Architecture & Test Implications": default-classic means absent attributes — verify
 * no stale attribute lingers on switch). */
export function applyDataTheme(root: HTMLElement, theme: string | null): void {
  if (theme === null) root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
}

/** Reads the OS preference once, guarded — jsdom (and very old WebViews) expose no matchMedia;
 * callers treat "unknown" as light, which is also the boot script's fallback. */
export function readSystemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}
