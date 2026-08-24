import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Structural validity only — icons are intentionally empty pending a user-supplied asset
// (design-system/readme.md: "no logo drawn... a mark must not be invented"; see deferred.md).
// This test does NOT assert installability, only that the manifest is well-formed and will
// become installable the moment icons are added — no other field needs to change.
// Path is resolved from the Vitest process cwd (repo root), not import.meta.url — the latter
// isn't a plain file:// URL under Vitest's transformed test modules on all platforms.
describe('PWA manifest (spec.md AC17)', () => {
  const manifestPath = resolve(process.cwd(), 'public/manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));

  it('has the required Web App Manifest fields', () => {
    expect(manifest.name).toBe('Flux Gallery');
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(manifest.theme_color).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it('scope is a superset of start_url (both resolve within the app)', () => {
    expect(manifest.start_url.startsWith(manifest.scope) || manifest.scope === '/').toBe(true);
  });

  it.todo('has at least a 192px and 512px icon once app icon assets are decided (blocked — see deferred.md)');
});
