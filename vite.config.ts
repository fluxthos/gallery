/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// settings-screen D9: the About row's version is a build-time constant baked from package.json —
// no runtime fetch, no second version to drift. Mirrors src/vite-env.d.ts's declaration.
const pkg = JSON.parse(
  readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf-8'),
) as { version: string };

// One build output serves both channels: `tauri build` embeds this dist/ into the
// native shell, and the same dist/ is deployed as-is for the standalone PWA channel
// (AC17-AC20). See tech-plan.md "Build targets" for why a single `vite build` covers both.
//
// Tauri requires a fixed dev-server port and a build target that doesn't clobber the
// dist/ Tauri expects — see src-tauri/tauri.conf.json's build.devUrl/frontendDist.
export default defineConfig({
  // Pages serves the web build under /gallery/; desktop and local builds stay at /.
  base: process.env.VITE_BASE ?? '/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // AC22 (tech-plan.md A10): the default ('auto' → plain `<script src>`) made registerSW.js a
      // synchronous parser-blocking request (~303ms of Lighthouse's ~600ms render-blocking
      // estimate). 'script-defer' emits the same registration script with a defer attribute;
      // behaviourally identical otherwise (window.addEventListener('load', …) still guards the
      // actual register() call inside it).
      injectRegister: 'script-defer',
      manifest: false, // public/manifest.json is hand-authored (icons are a blocked open question — see deferred.md)
      workbox: {
        // App-shell caching covers JS/CSS/HTML plus the vendored icon/font assets (Bagnik F3) —
        // photo bytes are still never cached, they come from the user's own filesystem/
        // MediaStore/Photos/File System Access handle, not a network origin.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        // Android shell: media URLs are answered natively, never by the app shell or a cache.
        navigateFallbackDenylist: [/\/_media\//],
      },
    }),
  ],
  resolve: {
    alias: {
      // Bagnik F7: `.pathname` on a file:// URL yields a leading-slash Windows path
      // ("/D:/Repo/gallery/design-system") that also mis-encodes spaces/non-ASCII
      // characters (%20 etc never gets decoded back). fileURLToPath() is the correct,
      // platform-safe way to turn an import.meta.url into a filesystem path.
      'design-system': fileURLToPath(new URL('./design-system', import.meta.url)),
    },
  },
  server: {
    // Tauri's devUrl (src-tauri/tauri.conf.json) points at this fixed port.
    strictPort: true,
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    css: true,
    // The kit's copies under these folders ship Playwright templates that are not this project's tests.
    exclude: [...configDefaults.exclude, '.claude/**', '.tlk/**', 'talaka/**'],
    // Node 26 defines its own (unusable) localStorage, which shadows jsdom's.
    poolOptions: {
      forks: {
        execArgv: process.allowedNodeEnvironmentFlags.has('--no-experimental-webstorage')
          ? ['--no-experimental-webstorage']
          : [],
      },
    },
  },
});
