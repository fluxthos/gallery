import { describe, it, expect, afterEach } from 'vitest';
import contract from '../android/bridge.contract.json';
import { createAndroidShellSource } from '../src/photo-source/androidShellSource';
import { getPhotoSource } from '../src/photo-source';
import { installFakeShell, removeFakeShell } from './testUtils/fakeShell';

const image = contract.capabilities.listMedia.example.items[0]!;
const page = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ ...image, id: `i${from + i}` }));

afterEach(removeFakeShell);

describe('channel choice (AC6, AC16)', () => {
  it('picks android-shell only when the bridge is present', () => {
    expect(getPhotoSource().channel).toBe('browser');
    installFakeShell();
    expect(getPhotoSource().channel).toBe('android-shell');
  });
});

describe('access states (AC7, AC8)', () => {
  it.each([
    ['all', { granted: true }],
    ['denied', { granted: false }],
    ['blocked', { granted: false, blocked: true }],
    ['not-asked', { granted: false, neverAsked: true }],
  ])('maps %s', async (state, expected) => {
    installFakeShell({ access: () => ({ state }) });
    expect(await createAndroidShellSource().queryAccess()).toMatchObject(expected);
  });

  it('every contract access state is covered above', () => {
    expect(contract.accessStates).toEqual(['all', 'denied', 'blocked', 'not-asked']);
  });
});

describe('listing (AC7, AC10, AC11)', () => {
  it('sends the contract version (AC5)', async () => {
    const shell = installFakeShell();
    await createAndroidShellSource().list();
    expect(shell.versions).toEqual([contract.contractVersion]);
  });

  it('pages through the library with a cursor, keeps ids, reports batches and progress', async () => {
    const shell = installFakeShell({
      listMedia: ({ cursor }) =>
        cursor ? { items: page(500, 20), total: 520 } : { items: page(0, 500), total: 520, nextCursor: 'c1' },
    });
    const batched: string[] = [];
    const progress: number[] = [];
    const assets = await createAndroidShellSource().list({
      onBatch: (b) => batched.push(...b.map((a) => a.id)),
      onProgress: (n) => progress.push(n),
    });
    expect(assets).toHaveLength(520);
    expect(batched).toEqual(assets.map((a) => a.id));
    expect(progress.at(-1)).toBe(520);
    expect(shell.calls.map((c) => c.args.cursor)).toEqual([undefined, 'c1']);
    expect(shell.calls.every((c) => (c.args.limit as number) <= 500)).toBe(true);
  });

  it('maps video fields', async () => {
    installFakeShell();
    const video = (await createAndroidShellSource().list()).find((a) => a.id === 'v7');
    expect(video).toMatchObject({ isVideo: true, durationSeconds: 42, filename: 'VID_0317.mp4', widthPx: 1920 });
  });

  it('stops paging when aborted', async () => {
    const controller = new AbortController();
    const shell = installFakeShell({
      listMedia: () => {
        controller.abort();
        return { items: page(0, 1), total: 9, nextCursor: 'more' };
      },
    });
    await expect(createAndroidShellSource().list({ signal: controller.signal })).rejects.toThrow(/abort/i);
    expect(shell.calls).toHaveLength(1);
  });

  it('serves video from a same-origin URL, not through the bridge (AC10)', () => {
    const shell = installFakeShell();
    expect(createAndroidShellSource().mediaUrl!('v7')).toBe(`${import.meta.env.BASE_URL}_media/file/v7`);
    expect(shell.calls).toHaveLength(0);
  });
});

describe('trash (AC13-AC15)', () => {
  it.each(['trashed', 'cancelled'])('passes the %s outcome through', async (outcome) => {
    const shell = installFakeShell({ trash: () => ({ outcome }) });
    expect(await createAndroidShellSource().trash!('i42')).toBe(outcome);
    expect(shell.calls).toEqual([{ cap: 'trash', args: { id: 'i42' } }]);
  });

  it.each(contract.errors)('rejects on the %s error', async (code) => {
    installFakeShell({
      trash: () => {
        throw code;
      },
    });
    await expect(createAndroidShellSource().trash!('i42')).rejects.toThrow(code);
  });

  it('the contract has no permanent delete', () => {
    expect(Object.keys(contract.capabilities).filter((c) => /delete|remove/i.test(c))).toEqual([]);
  });
});
