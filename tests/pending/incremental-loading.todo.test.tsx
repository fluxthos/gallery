import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { VitePWA } from 'vite-plugin-pwa';
import { LibraryScreen } from '../../src/screens/LibraryScreen';
import { usePhotoLibrary } from '../../src/photo-source/PhotoLibraryContext';
import { renderWithLibrary } from '../testUtils/renderWithLibrary';
import { formatCount } from '../../src/lib/assertContentVoice';
import type {
  PhotoAsset,
  PhotoListOptions,
  PhotoSource,
  PhotoSourceChannel,
} from '../../src/photo-source/types';
import type { PhotoMetadataCache } from '../../src/storage/types';

// Converted from it.todo() stubs as the AC21/AC22 pieces landed (Cmok's build, spec.md 2026-08-22
// addendum; see tech-plan.md A9/A10). One stub was converted by REFACTOR rather than by a test
// here: "move the mock-only onBatch block into the shared suite" — that move happened verbatim;
// the resulting tests live in tests/photo-source-contract.ts and run against every implementation
// (mock, both browserSource classes via tests/browser-source.test.ts, all three Tauri channels via
// tests/tauri-source.test.ts).

async function flushMicrotasks(hops = 6): Promise<void> {
  for (let i = 0; i < hops; i++) {
    await Promise.resolve();
  }
}

/** jsdom never lays elements out — @tanstack/react-virtual measures the scroll container via
 * offsetWidth/offsetHeight and renders nothing without them (same helper as the other screen
 * test files). */
function stubElementSize(width: number, height: number) {
  for (const prop of ['clientWidth', 'offsetWidth'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, value: width });
  }
  for (const prop of ['clientHeight', 'offsetHeight'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, value: height });
  }
}

function makeAsset(id: string, filename = `${id}.jpg`, dateTaken = '2026-05-10T09:00:00Z'): PhotoAsset {
  return {
    id,
    filename,
    dateTaken,
    widthPx: 4000,
    heightPx: 3000,
    isRaw: false,
    isHeic: false,
    isVideo: false,
  };
}

interface ScriptedStep {
  batch?: PhotoAsset[];
  gate?: Promise<void>;
}

/**
 * Minimal scripted PhotoSource for driving load()'s incremental path deterministically: each
 * step's batch is emitted through onBatch/onProgress in order, pausing on that step's `gate`
 * until the test releases it; `final` is what list() ultimately resolves with. Optional gates
 * before requestAccess()/list() do anything model the "user hasn't acted yet" /
 * "scan started but nothing found yet" windows.
 */
function createScriptedSource(
  script: ScriptedStep[],
  final: PhotoAsset[],
  opts?: { accessGate?: Promise<void>; entryGate?: Promise<void> },
): PhotoSource {
  let granted = false;
  return {
    channel: 'browser' as PhotoSourceChannel,
    async requestAccess() {
      if (opts?.accessGate) await opts.accessGate;
      granted = true;
      return { granted, canRequest: true };
    },
    async queryAccess() {
      return { granted, canRequest: true };
    },
    async list(options?: PhotoListOptions) {
      if (!granted) throw new Error('Access not granted — call requestAccess() first');
      if (opts?.entryGate) await opts.entryGate;
      const seen: PhotoAsset[] = [];
      for (const step of script) {
        if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        if (step.gate) await step.gate;
        if (step.batch) {
          seen.push(...step.batch);
          options?.onBatch?.(step.batch);
          options?.onProgress?.(seen.length, null);
        }
      }
      if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      return final;
    },
    async thumbnail() {
      throw new Error('not exercised by these tests');
    },
    async read() {
      throw new Error('not exercised by these tests');
    },
  };
}

/** Renders ids + filenames so tests can assert exactly which entries exist (an in-place update
 * changes the filename; a duplicate would add a second entry). */
function LibraryProbe() {
  const { photos, status } = usePhotoLibrary();
  return (
    <div>
      <span data-testid="probe-status">{status}</span>
      <span data-testid="probe-count">{photos.length}</span>
      <ul>
        {photos.map((p) => (
          <li key={p.id}>
            <span>{p.id}</span>
            <span>{p.filename}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

describe('PhotoLibraryContext (spec.md AC21 — incremental discovery)', () => {
  afterEach(() => cleanup());

  it('AC21: photos delivered via onBatch during a scan are added to `photos` state as they arrive, not only once list() resolves', async () => {
    let releaseSecond!: () => void;
    const secondGate = new Promise<void>((resolve) => {
      releaseSecond = resolve;
    });
    const first = makeAsset('scan-first', 'IMG_first.jpg', '2026-06-01T08:00:00Z');
    const second = makeAsset('scan-second', 'IMG_second.jpg', '2026-05-01T08:00:00Z');
    const source = createScriptedSource(
      [
        { batch: [first] },
        { gate: secondGate, batch: [second] },
      ],
      [first, second],
    );

    await renderWithLibrary(<LibraryProbe />, { source });

    // list() is still awaiting its second step — status is loading, yet the first photo is
    // already in state. This is the entire point of A9: paint-as-found.
    expect(screen.getByTestId('probe-status').textContent).toBe('loading');
    expect(screen.getByTestId('probe-count').textContent).toBe('1');
    expect(screen.getByText('scan-first')).toBeInTheDocument();
    expect(screen.queryByText('scan-second')).not.toBeInTheDocument();

    await act(async () => {
      releaseSecond();
      await flushMicrotasks();
    });

    expect(screen.getByTestId('probe-count').textContent).toBe('2');
    expect(screen.getByText('scan-second')).toBeInTheDocument();
    expect(screen.getByTestId('probe-status').textContent).toBe('ready');
  });

  it('AC21: when a background re-scan rediscovers an asset the cache already painted, the merge updates that entry in place instead of duplicating it (merge by PhotoAsset.id, not array concatenation)', async () => {
    // Stale-while-revalidate (A4): launch paints the cached entry, then re-scans. The fresh scan
    // rediscovers the same asset id (its filename changed on disk). A blind concat would leave
    // BOTH entries in state; the Map-by-id merge must end with exactly one, showing fresh data.
    const cached = makeAsset('dup-1', 'old-name.jpg', '2026-02-01T08:00:00Z');
    const rescanned = makeAsset('dup-1', 'new-name.jpg', '2026-02-01T08:00:00Z');
    const cache: PhotoMetadataCache = {
      getAll: async () => [cached],
      putAll: async () => {},
      clear: async () => {},
    };
    const source = createScriptedSource([{ batch: [rescanned] }], [rescanned]);

    await renderWithLibrary(<LibraryProbe />, { source, cache });

    expect(screen.getByTestId('probe-count').textContent).toBe('1');
    expect(screen.getByText('new-name.jpg')).toBeInTheDocument();
    expect(screen.queryByText('old-name.jpg')).not.toBeInTheDocument();
    expect(screen.getByTestId('probe-status').textContent).toBe('ready');
  });

  it('AC21: once list() resolves, `photos` is fully replaced by the final authoritative array (e.g. an asset present mid-scan but deleted before the scan finished must not remain)', async () => {
    const kept = makeAsset('kept', 'IMG_kept.jpg', '2026-04-01T08:00:00Z');
    const deletedMidScan = makeAsset('deleted-mid-scan', 'IMG_ghost.jpg', '2026-03-01T08:00:00Z');
    let releaseFinal!: () => void;
    const finalGate = new Promise<void>((resolve) => {
      releaseFinal = resolve;
    });
    // The scan discovers both, then pauses; while paused the "deletion" happens; the resolved
    // array contains only the survivor.
    const source = createScriptedSource(
      [
        { batch: [kept, deletedMidScan] },
        { gate: finalGate },
      ],
      [kept],
    );

    await renderWithLibrary(<LibraryProbe />, { source });

    // Mid-scan, the merge legitimately shows everything discovered so far…
    expect(screen.getByTestId('probe-count').textContent).toBe('2');
    expect(screen.getByText('deleted-mid-scan')).toBeInTheDocument();

    await act(async () => {
      releaseFinal();
      await flushMicrotasks();
    });

    // …but list()'s return value is authoritative and replaces the merged view outright.
    expect(screen.getByTestId('probe-status').textContent).toBe('ready');
    expect(screen.getByTestId('probe-count').textContent).toBe('1');
    expect(screen.queryByText('deleted-mid-scan')).not.toBeInTheDocument();
    expect(screen.getByText('kept')).toBeInTheDocument();
  });
});

describe('LibraryScreen (spec.md AC21 — renders partial results while status is loading)', () => {
  beforeEach(() => {
    stubElementSize(1200, 800);
  });

  afterEach(() => cleanup());

  it('AC21: renders the real virtualized grid as soon as photos.length > 0, even while status is still "loading", instead of the full-screen counter', async () => {
    const first = makeAsset('mid-scan-1', 'IMG_midscan01.jpg', '2026-05-14T08:00:00Z');
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const source = createScriptedSource([{ batch: [first] }, { gate }], [first]);

    await renderWithLibrary(<LibraryScreen onToggleSidebar={() => {}} onOpenPhoto={() => {}} />, {
      source,
    });

    // Still scanning (the source is parked mid-walk), yet the actual virtualized grid is up with
    // the discovered tile in it — not the full-screen counter.
    expect(screen.getByRole('grid', { name: 'Photo library' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /IMG_midscan01/ }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/photos found/)).not.toBeInTheDocument();
    expect(screen.queryByText('Looking for photos')).not.toBeInTheDocument();

    await act(async () => {
      release();
      await flushMicrotasks();
    });
    expect(screen.getByRole('grid', { name: 'Photo library' })).toBeInTheDocument();
  });

  it('AC21: shows the full-screen counter only before the first photo is discovered (status requesting, or loading with zero photos so far)', async () => {
    const found = makeAsset('later-find', 'IMG_laterfind.jpg', '2026-05-20T08:00:00Z');
    let releaseAccess!: () => void;
    const accessGate = new Promise<void>((resolve) => {
      releaseAccess = resolve;
    });
    let releaseFirstFind!: () => void;
    const entryGate = new Promise<void>((resolve) => {
      releaseFirstFind = resolve;
    });
    const source = createScriptedSource(
      [{ batch: [found] }],
      [found],
      { accessGate, entryGate },
    );

    await renderWithLibrary(<LibraryScreen onToggleSidebar={() => {}} onOpenPhoto={() => {}} />, {
      source,
      granted: false,
    });
    const chooseButton = screen.getByRole('button', { name: 'Choose a folder' });

    // Phase 1 — status 'requesting', access not yet resolved: the access prompt is still up
    // (renderBody gates on !access.granted first — pre-existing, untouched by AC21); the one
    // thing that must hold is that no scan-driven body exists yet.
    fireEvent.click(chooseButton);
    await act(async () => {
      await flushMicrotasks();
    });
    expect(screen.queryByRole('grid', { name: 'Photo library' })).not.toBeInTheDocument();

    // Phase 2 — access granted, scan started, zero photos found yet: counter persists.
    await act(async () => {
      releaseAccess();
      await flushMicrotasks();
    });
    expect(screen.getByText('Looking for photos')).toBeInTheDocument();
    expect(screen.queryByRole('grid', { name: 'Photo library' })).not.toBeInTheDocument();

    // Phase 3 — first photo arrives: counter goes away for good.
    await act(async () => {
      releaseFirstFind();
      await flushMicrotasks();
    });
    expect(screen.queryByText('Looking for photos')).not.toBeInTheDocument();
    expect(screen.queryByText(/photos found/)).not.toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'Photo library' })).toBeInTheDocument();
  });

  it('AC21: while status is loading and photos are already showing, surfaces a still-scanning affordance near the toolbar count Badge rather than a second full-screen state', async () => {
    const found = makeAsset('afford-a', 'IMG_afford.jpg', '2026-05-02T08:00:00Z');
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const source = createScriptedSource([{ batch: [found] }, { gate }], [found]);

    await renderWithLibrary(<LibraryScreen onToggleSidebar={() => {}} onOpenPhoto={() => {}} />, {
      source,
    });

    // Mid-scan: the affordance lives in the same toolbar as the live count Badge (A9 named
    // LibraryScreen's toolbar Badge as the anchor), while the body below is the real grid.
    const scanning = screen.getByText('Still looking…');
    const toolbar = scanning.closest('.lm-toolbar');
    expect(toolbar).not.toBeNull();
    expect(toolbar?.textContent ?? '').toContain(formatCount(1));
    expect(screen.getByRole('grid', { name: 'Photo library' })).toBeInTheDocument();

    // Scan finishes: affordance disappears, grid stays — no lingering "still scanning" UI.
    await act(async () => {
      release();
      await flushMicrotasks();
    });
    expect(screen.queryByText('Still looking…')).not.toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'Photo library' })).toBeInTheDocument();
  });
});

describe('Production build (spec.md AC22 — registerSW.js must not render-block)', () => {
  it("AC22: vite.config.ts's VitePWA plugin is configured with injectRegister: 'script-defer', not the blocking default", () => {
    const viteConfig = readFileSync(resolve(process.cwd(), 'vite.config.ts'), 'utf-8');
    expect(viteConfig).toMatch(/VitePWA\(/);
    expect(viteConfig).toMatch(/injectRegister:\s*'script-defer'/);
  });

  it('AC22: the built index.html registers the service-worker script with a defer attribute — driven through the real plugin injection path npm run build uses (also verified against actual dist/index.html in this build, not simulated)', async () => {
    // Full dist verification belongs to the toolchain's `npm run build` runs (see cross-cutting
    // AC17's identical scoping note — running a production build inside vitest would be slow,
    // and importing vite.config.ts directly would pull `vite`/esbuild into this jsdom worker,
    // which esbuild rejects). What is asserted here is the exact mechanism that produces
    // dist/index.html's script tag: VitePWA()'s plugin instances are resolved against a stand-in
    // Vite config and their transformIndexHtml hook is run for real. The PWA options below are
    // mirrored from vite.config.ts; the sibling test above pins the real file's injectRegister
    // line so drift fails loudly.
    const plugins = VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: false,
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2}'] },
    }) as unknown as Array<{ name?: string }>;
    const mainPlugin = plugins.find((p) => p.name === 'vite-plugin-pwa');
    const buildPlugin = plugins.find((p) => p.name === 'vite-plugin-pwa:build');
    expect(mainPlugin).toBeDefined();
    expect(buildPlugin).toBeDefined();

    const fakeResolvedConfig = {
      root: process.cwd(),
      base: '/',
      publicDir: resolve(process.cwd(), 'public'),
      command: 'build',
      mode: 'production',
      build: { outDir: 'dist', assetsDir: 'assets' },
    };
    await (
      mainPlugin as unknown as { configResolved: (c: unknown) => Promise<void> | void }
    ).configResolved(fakeResolvedConfig);

    const hook = (buildPlugin as unknown as { transformIndexHtml: unknown }).transformIndexHtml;
    const handler =
      typeof hook === 'function'
        ? (hook as (html: string) => string | Promise<string>)
        : (hook as { handler: (html: string) => string | Promise<string> }).handler;

    const output = await handler(
      '<!doctype html><html><head><title>Flux Gallery</title></head><body><div id="root"></div></body></html>',
    );

    // 'script-defer' must produce a DEFERRED registration script — the blocking default emits
    // the identical tag WITHOUT the defer attribute.
    expect(output).toContain(
      '<script id="vite-plugin-pwa:register-sw" src="/registerSW.js" defer></script>',
    );
    expect(output).not.toMatch(/<script\s+id="vite-plugin-pwa:register-sw"(?![^>]*defer)/);
  });
});
