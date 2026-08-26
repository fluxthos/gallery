import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Pixel audit 2026-08-26 P1.1: the app painted on bare browser defaults — 8px body margin,
// transparent background, Times New Roman — and because App.tsx's root div is height:'100%',
// the shell collapsed to content height (#root had no height of its own; user-visible symptom:
// TabBar near the top, states "centered" in a ~300px strip). The fix lives as an inline <style>
// in index.html — there is no app CSS file (main.tsx imports only design-system/styles.css,
// which carries no body rules) — so this pins the block structurally: jsdom never loads
// index.html, meaning no runtime/render test can see it. Same file-reading approach as
// tests/manifest.test.ts.
describe('index.html canvas reset (pixel audit P1.1)', () => {
  const style = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8').match(
    /<style>([\s\S]*?)<\/style>/,
  )?.[1];

  it('exists as an inline head style', () => {
    expect(style).toBeTruthy();
  });

  it('puts html, body AND #root in the 100% height chain and resets margin', () => {
    const flat = (style ?? '').replace(/\s+/g, ' ');
    // #root is load-bearing: without it, height:'100%' on the app root resolves against auto
    // and the whole shell collapses to content height.
    expect(flat).toMatch(/html\s*,\s*body\s*,\s*#root\s*\{\s*height:\s*100%;?\s*\}/);
    expect(flat).toMatch(/html\s*,\s*body\s*\{\s*margin:\s*0;?\s*\}/);
  });

  it('paints the kit canvas on body (sans font, primary text, bg-canvas + bg-mesh, antialiased)', () => {
    for (const required of [
      'var(--font-sans)',
      'var(--text-primary)',
      'var(--bg-canvas)',
      'var(--bg-mesh)',
      '-webkit-font-smoothing',
    ]) {
      expect(style).toContain(required);
    }
  });
});
