#!/usr/bin/env node
/**
 * Vendors third-party assets the design system previously fetched at runtime from remote CDNs
 * (Bagnik F3, core-photo-library build): Lucide icons from unpkg.com and Manrope/JetBrains Mono
 * from Google Fonts. Both were confirmed to break PWA offline (silent blank icon squares — Icon
 * is a CSS mask with no fallback) and to require CSP allowlisting two third-party hosts in the
 * Tauri shell for zero benefit (no per-app customization is taken from either CDN).
 *
 * This script copies a curated, exact set of files into public/ once; the copies are committed
 * like any other static asset (not regenerated on every install/build) so the app never depends
 * on network access to those CDNs, in dev or in production, on either channel.
 *
 * Re-run manually (`npm run vendor-assets`) only if the icon vocabulary grows — see the ICONS
 * list below, sourced from design-system/readme.md's "Vocabulary used by the product" plus every
 * icon name actually referenced across design-system/ and src/.
 */
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

// --- Icons -----------------------------------------------------------------------------------
// design-system/readme.md's documented vocabulary, plus every icon name grepped from
// design-system/ui_kits/**/*.jsx, design-system/components/**/*.jsx and src/**/*.tsx.
const ICONS = [
  'arrow-left', 'battery-full', 'check', 'chevron-down', 'chevron-left', 'chevron-right',
  'cloud', 'cloud-check', 'cloud-off', 'cloud-upload', 'copy', 'crop', 'download', 'eraser',
  'eye', 'folder', 'folder-plus', 'folder-x', 'grid-2x2', 'grid-3x3', 'hard-drive', 'heart', 'image',
  'images', 'info', 'lock', 'mail', 'maximize', 'minus', 'more-horizontal', 'more-vertical',
  'palette', 'panel-left', 'pause', 'plus', 'redo-2', 'refresh-cw', 'rotate-ccw', 'rotate-cw',
  'rows-3', 'search', 'settings', 'share-2', 'shield-check', 'signal', 'sliders-horizontal',
  'smartphone', 'square', 'star', 'sun', 'trash-2', 'triangle-alert', 'undo-2', 'upload',
  'users', 'wand-sparkles', 'wifi', 'x', 'zoom-in', 'zoom-out',
];

const lucideDir = join(root, 'node_modules', 'lucide-static', 'icons');
const iconsOutDir = join(root, 'public', 'icons');
mkdirSync(iconsOutDir, { recursive: true });

let iconsCopied = 0;
for (const name of ICONS) {
  const src = join(lucideDir, `${name}.svg`);
  const dest = join(iconsOutDir, `${name}.svg`);
  if (!existsSync(src)) {
    console.warn(`[vendor-assets] MISSING lucide icon: ${name} (checked ${src})`);
    continue;
  }
  copyFileSync(src, dest);
  iconsCopied++;
}
console.log(`[vendor-assets] copied ${iconsCopied}/${ICONS.length} icons -> public/icons/`);

// --- Fonts -------------------------------------------------------------------------------------
// Manrope: the variable-weight package (200-800, matching the original Google Fonts
// `wght@200..800` range) — latin + cyrillic subsets only (RU is a shipping locale per
// design-system/readme.md's content fundamentals; AC14 requires layout to tolerate it even
// before real translation lands).
// JetBrains Mono: static weights 400/500 only — the only two the design system's type tokens
// use (--fw-regular, --fw-medium via --type-mono-sm/--type-mono-md) — latin + cyrillic.
// Fraunces: variable weight, normal + italic (the italic cut is load-bearing — it IS
// --type-title-editorial). Latin + latin-ext; Fraunces has no cyrillic upstream, so serif
// display copy in Cyrillic script falls through --font-serif's Georgia fallback by design.
const fontsOutDir = join(root, 'public', 'fonts');
mkdirSync(fontsOutDir, { recursive: true });

const FONT_FILES = [
  ['@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', 'manrope-latin-wght-normal.woff2'],
  ['@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2', 'manrope-cyrillic-wght-normal.woff2'],
  ['@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2', 'jetbrains-mono-latin-400-normal.woff2'],
  ['@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2', 'jetbrains-mono-latin-500-normal.woff2'],
  ['@fontsource/jetbrains-mono/files/jetbrains-mono-cyrillic-400-normal.woff2', 'jetbrains-mono-cyrillic-400-normal.woff2'],
  ['@fontsource/jetbrains-mono/files/jetbrains-mono-cyrillic-500-normal.woff2', 'jetbrains-mono-cyrillic-500-normal.woff2'],
  ['@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2', 'fraunces-latin-wght-normal.woff2'],
  ['@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2', 'fraunces-latin-wght-italic.woff2'],
  ['@fontsource-variable/fraunces/files/fraunces-latin-ext-wght-normal.woff2', 'fraunces-latin-ext-wght-normal.woff2'],
  ['@fontsource-variable/fraunces/files/fraunces-latin-ext-wght-italic.woff2', 'fraunces-latin-ext-wght-italic.woff2'],
];

let fontsCopied = 0;
for (const [rel, outName] of FONT_FILES) {
  const src = join(root, 'node_modules', rel);
  const dest = join(fontsOutDir, outName);
  if (!existsSync(src)) {
    console.warn(`[vendor-assets] MISSING font file: ${rel}`);
    continue;
  }
  copyFileSync(src, dest);
  fontsCopied++;
}
console.log(`[vendor-assets] copied ${fontsCopied}/${FONT_FILES.length} font files -> public/fonts/`);
