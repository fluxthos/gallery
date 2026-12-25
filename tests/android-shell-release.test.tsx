import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = (path: string) => resolve(process.cwd(), path);
const text = (path: string) => readFileSync(file(path), 'utf-8');

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('serving under /gallery/ (AC3)', () => {
  it('icons resolve under the base path', async () => {
    vi.stubEnv('BASE_URL', '/gallery/');
    vi.resetModules();
    const { Icon } = await import('../design-system/components/core/Icon.jsx');
    const { container } = render(<Icon name="images" />);
    expect((container.firstChild as HTMLElement).getAttribute('style')).toContain('/gallery/icons/images.svg');
  });

  it('manifest start_url and scope are relative', () => {
    const manifest = JSON.parse(text('public/manifest.json'));
    expect([manifest.start_url, manifest.scope]).toEqual(['./', './']);
  });
});

describe('shell project (AC1, AC2, AC16)', () => {
  it('has a manifest requesting media permissions only, and ships no page assets', () => {
    const manifest = text('android/app/src/main/AndroidManifest.xml');
    for (const p of ['INTERNET', 'READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO']) {
      expect(manifest).toContain(p);
    }
    // Android 11-12 know only the old storage permission.
    expect(manifest).toMatch(/READ_EXTERNAL_STORAGE"\s+android:maxSdkVersion="32"/);
    expect(manifest).not.toMatch(/MANAGE_EXTERNAL_STORAGE|MANAGE_MEDIA|WRITE_EXTERNAL_STORAGE|VISUAL_USER_SELECTED/);
    const shipped = readdirSync(file('android/app/src/main'), { recursive: true }).map(String);
    expect(shipped.filter((f) => /\.(html|css|js)$/i.test(f))).toEqual([]);
  });

  it('the Tauri Android channel is gone', () => {
    expect(existsSync(file('src/photo-source/tauriAndroidSource.ts'))).toBe(false);
    expect(text('src-tauri/Cargo.toml')).not.toContain('android-mediastore');
    expect(text('src-tauri/src/lib.rs')).not.toContain('android_mediastore');
    expect(text('src-tauri/capabilities/mobile.json')).not.toContain('android-mediastore');
  });
});
