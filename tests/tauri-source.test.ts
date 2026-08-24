import { describe, it, expect, beforeEach, vi } from 'vitest';
import { testPhotoSourceContract } from './photo-source-contract';
import type { PhotoSourceContractVariant } from './photo-source-contract';
import type { PhotoAsset } from '../src/photo-source/types';
import { createTauriDesktopSource } from '../src/photo-source/tauriDesktopSource';
import { createTauriAndroidSource } from '../src/photo-source/tauriAndroidSource';
import { createTauriIosSource } from '../src/photo-source/tauriIosSource';

/**
 * Runs the shared PhotoSource contract suite (tests/photo-source-contract.ts) against the three
 * Tauri-channel implementations — completing architecture-planning's A2 instruction ("run this
 * same suite against each of the four real implementations") alongside
 * tests/browser-source.test.ts's two browser runners and the mock runner.
 *
 * The Tauri plugins cannot run in jsdom, so their JS modules are faked at the module boundary:
 * `@tauri-apps/plugin-fs`/`plugin-dialog` (desktop) and `@tauri-apps/api/core`'s generic
 * `invoke()` bridge (Android/iOS). What is under test here is each implementation's own logic —
 * walking/batching/classifying, option handling, error mapping — NOT the native plugin commands'
 * real response shapes (those remain unverified until a device build; see the doc comments in
 * tauriAndroidSource.ts/tauriIosSource.ts and this feature's Known gaps).
 *
 * The desktop channel's thumbnail()/read() reach the shared resize pipeline through
 * ../src/thumbnail/client — faked too, since jsdom has no createImageBitmap/OffscreenCanvas.
 */

/** Mutable state read by the hoisted vi.mock factories below. vi.mock factories are lifted to
 * the top of the file before any const initialises, so shared state MUST live in vi.hoisted. */
const h = vi.hoisted(() => ({
  /** Shared-suite 'empty' fixture switch: next list()/access call sees a library with zero media. */
  emptyLibrary: false,
  /** Modelled permission state for the two mobile channels — a pristine device starts
   * unauthorised, and the native plugins genuinely reject queries before consent (the contract
   * suite asserts exactly that), so the fakes gate on these rather than answering blindly. */
  androidGranted: false,
  iosGranted: false,
}));

const DESKTOP_ROOT = 'C:\\Photos';
const DESKTOP_FILE_COUNT = 85;

vi.mock('@tauri-apps/plugin-fs', async () => {
  const names = Array.from({ length: DESKTOP_FILE_COUNT }, (_, i) => `IMG_${String(i + 1).padStart(4, '0')}.jpg`);
  return {
    readDir: async (dir: string) => {
      if (h.emptyLibrary) return [];
      if (dir.endsWith('sub')) {
        // Second walk level: the remaining files.
        return names.slice(60).map((name) => ({ name, isFile: true, isDirectory: false }));
      }
      return [
        ...names.slice(0, 60).map((name) => ({ name, isFile: true, isDirectory: false })),
        { name: 'sub', isFile: false, isDirectory: true },
        { name: 'notes.txt', isFile: true, isDirectory: false }, // filtered out by the source
      ];
    },
    stat: async () => ({ mtime: new Date('2026-05-01T10:00:00Z') }),
    exists: async () => true,
    readFile: async (path: string) => {
      if (!/IMG_\d{4}\.jpg$/.test(path)) throw new Error(`File not found: ${path}`);
      return new Uint8Array([1, 2, 3]);
    },
  } as unknown as typeof import('@tauri-apps/plugin-fs');
});

vi.mock('@tauri-apps/plugin-dialog', async () => {
  return {
    open: async () => DESKTOP_ROOT,
  } as unknown as typeof import('@tauri-apps/plugin-dialog');
});

const MOBILE_ITEM_COUNT = 45; // → A9 chunking produces exactly [40, 5]

const androidItems = Array.from({ length: MOBILE_ITEM_COUNT }, (_, i) => ({
  id: `media-${i + 1}`,
  displayName: `IMG_${String(i + 1).padStart(4, '0')}.jpg`,
  dateTakenMs: Date.parse('2026-04-15T08:30:00Z'),
  mimeType: 'image/jpeg',
  widthPx: 4000,
  heightPx: 3000,
}));

const iosItems = Array.from({ length: MOBILE_ITEM_COUNT }, (_, i) => ({
  localIdentifier: `asset-${i + 1}`,
  filename: `IMG_${String(i + 1).padStart(4, '0')}.HEIC`,
  creationDateMs: Date.parse('2026-03-20T12:00:00Z'),
  pixelWidth: 4032,
  pixelHeight: 3024,
  mediaType: 'image',
  mediaSubtype: 'photo.heic',
}));

vi.mock('@tauri-apps/api/core', async () => {
  return {
    invoke: async (
      command: string,
      args?: { id?: string; localIdentifier?: string },
    ) => {
      if (command.startsWith('plugin:android-mediastore|')) {
        switch (command) {
          case 'plugin:android-mediastore|request_permission':
            h.androidGranted = true;
            return true;
          case 'plugin:android-mediastore|has_permission':
            return h.androidGranted;
          case 'plugin:android-mediastore|query_media':
            // Real MediaStore rejects before consent; the source maps that to "Access not granted".
            if (!h.androidGranted) throw new Error('READ_MEDIA_IMAGES permission not granted');
            return h.emptyLibrary ? [] : androidItems;
          case 'plugin:android-mediastore|get_thumbnail':
          case 'plugin:android-mediastore|read_original':
            if (!h.androidGranted) throw new Error('permission not granted');
            if (args?.id !== 'media-1') throw new Error(`No MediaStore item: ${args?.id}`);
            return [1, 2, 3];
          default:
            throw new Error(`Unexpected command: ${command}`);
        }
      }
      if (command.startsWith('plugin:ios-photos|')) {
        switch (command) {
          case 'plugin:ios-photos|request_authorization':
            h.iosGranted = true;
            return true;
          case 'plugin:ios-photos|authorization_status':
            return h.iosGranted;
          case 'plugin:ios-photos|fetch_assets':
            if (!h.iosGranted) throw new Error('PHPhotoLibrary authorization not determined');
            return h.emptyLibrary ? [] : iosItems;
          case 'plugin:ios-photos|request_thumbnail':
          case 'plugin:ios-photos|request_original':
            if (!h.iosGranted) throw new Error('not authorized');
            // The iOS plugin keys on localIdentifier, not id.
            if (args?.localIdentifier !== 'asset-1') {
              throw new Error(`No Photos asset: ${args?.localIdentifier}`);
            }
            return [4, 5, 6];
          default:
            throw new Error(`Unexpected command: ${command}`);
        }
      }
      throw new Error(`Unexpected plugin command: ${command}`);
    },
  } as unknown as typeof import('@tauri-apps/api/core');
});

vi.mock('../src/thumbnail/client', async () => {
  return {
    generateThumbnail: async () => new Blob(['thumb'], { type: 'image/jpeg' }),
  } as unknown as typeof import('../src/thumbnail/client');
});

// jsdom's localStorage is shared per file, and TauriDesktopSource restores a persisted library
// path from it at construction — without a per-test wipe the contract suite's "pristine source"
// assumption (Bagnik F4) breaks from the second test onward.
beforeEach(() => {
  localStorage.clear();
  h.emptyLibrary = false;
  h.androidGranted = false;
  h.iosGranted = false;
});

function fixtureFor(variant: PhotoSourceContractVariant) {
  h.emptyLibrary = variant === 'empty';
}

describe('PhotoSource contract: tauri-desktop channel (@tauri-apps/plugin-fs)', () => {
  testPhotoSourceContract('tauri-desktop channel', (variant = 'standard') => {
    fixtureFor(variant);
    return {
      source: createTauriDesktopSource(),
      knownAssetId: `${DESKTOP_ROOT}\\IMG_0001.jpg`,
      unknownAssetId: `${DESKTOP_ROOT}\\missing.jpg`,
    };
  });

  it('A9/AC21: batches a large folder walk into groups of at most 40, remainder flushed at the end', async () => {
    const source = createTauriDesktopSource();
    await source.requestAccess();
    const batches: PhotoAsset[][] = [];
    const assets = await source.list({ onBatch: (batch) => batches.push(batch) });

    expect(assets.length).toBe(DESKTOP_FILE_COUNT); // notes.txt filtered out, sub/ recursed
    expect(batches.length).toBeGreaterThan(1);
    for (const batch of batches) expect(batch.length).toBeLessThanOrEqual(40);
    expect(batches.flat().length).toBe(DESKTOP_FILE_COUNT);
    expect(new Set(batches.flat().map((a) => a.id))).toEqual(new Set(assets.map((a) => a.id)));
  });
});

describe('PhotoSource contract: tauri-android channel (MediaStore via invoke())', () => {
  testPhotoSourceContract('tauri-android channel', (variant = 'standard') => {
    fixtureFor(variant);
    return {
      source: createTauriAndroidSource(),
      knownAssetId: 'media-1',
      unknownAssetId: 'media-does-not-exist',
    };
  });

  it('A9/AC21: chunks a single-shot MediaStore result through the same policy ([40, remainder] for 45 items)', async () => {
    const source = createTauriAndroidSource();
    await source.requestAccess();
    const batches: PhotoAsset[][] = [];
    const assets = await source.list({ onBatch: (batch) => batches.push(batch) });

    // Fully synchronous mapping over the fetched items — the count threshold alone governs,
    // so the exact chunk shape is deterministic.
    expect(assets.length).toBe(MOBILE_ITEM_COUNT);
    expect(batches.map((b) => b.length)).toEqual([40, 5]);
    expect(new Set(batches.flat().map((a) => a.id))).toEqual(new Set(assets.map((a) => a.id)));
  });
});

describe('PhotoSource contract: tauri-ios channel (Photos via invoke())', () => {
  testPhotoSourceContract('tauri-ios channel', (variant = 'standard') => {
    fixtureFor(variant);
    return {
      source: createTauriIosSource(),
      knownAssetId: 'asset-1',
      unknownAssetId: 'asset-does-not-exist',
    };
  });

  it('A9/AC21: chunks a single-shot Photos result through the same policy ([40, remainder] for 45 items)', async () => {
    const source = createTauriIosSource();
    await source.requestAccess();
    const batches: PhotoAsset[][] = [];
    const assets = await source.list({ onBatch: (batch) => batches.push(batch) });

    expect(assets.length).toBe(MOBILE_ITEM_COUNT);
    expect(batches.map((b) => b.length)).toEqual([40, 5]);
    expect(batches.every((b) => b.every((a) => a.isHeic))).toBe(true);
    expect(new Set(batches.flat().map((a) => a.id))).toEqual(new Set(assets.map((a) => a.id)));
  });
});
