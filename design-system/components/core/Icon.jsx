import React from 'react';

// Vendored locally (Bagnik F3, core-photo-library build): the CDN version of this file fetched
// every glyph from unpkg.com at runtime, which failed silently offline (Icon is a CSS mask with
// no fallback — a PWA install would render blank icon squares across all nav) and required
// allowlisting a third-party host in Tauri's CSP for no per-app benefit. The exact icon set
// (lucide-static@0.469.0, same version this file pinned) is copied into public/icons/ by
// `npm run vendor-assets` (scripts/vendor-assets.mjs) and precached by the service worker
// alongside the JS/CSS app shell — see vite.config.ts's workbox.globPatterns.
/* Lucide (static SVG, 2px stroke) rendered as a CSS mask so the glyph inherits currentColor. */
export function Icon({ name, size = 16, title, className = '', style = {}, ...rest }) {
  // BASE_URL: the web build is also served under a sub-path (GitHub Pages).
  const url = 'url("' + import.meta.env.BASE_URL + 'icons/' + name + '.svg")';
  return (
    <span
      className={('lm-icon ' + className).trim()}
      role={title ? 'img' : 'presentation'}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : 'true'}
      style={{ width: size, height: size, WebkitMaskImage: url, maskImage: url, ...style }}
      {...rest}
    />
  );
}
