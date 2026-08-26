import '@testing-library/jest-dom/vitest';
// jsdom has no IndexedDB implementation — browserSource.ts's FileSystemAccessSource needs one to
// persist a granted directory handle (AC18's re-grant model). fake-indexeddb/auto installs a
// spec-compliant in-memory IndexedDB onto the global object, used only by tests.
import 'fake-indexeddb/auto';

// jsdom does not implement Element.scrollIntoView at all (every real browser/webview does) —
// ViewerScreen's filmstrip (AC8) calls it to keep the active thumbnail visible. A no-op stub is
// the standard fix; it means tests can't assert scroll *position*, but no code in this project
// asserts that — only that scrollIntoView was invoked with the right `behavior` (AC15/reduced
// motion).
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}

// jsdom has no Worker implementation either. src/thumbnail/yagaProbes.ts (Yaga's authorized
// instrumentation, investigation 2026-08-25-relaunch-and-thumbnails) subclasses window.Worker at
// module load, so under vitest `class ... extends undefined` threw "Class extends value undefined"
// and every suite transitively importing the thumbnail chain died at collection. This minimal
// inert stub exists only so that module-load subclassing works — no project code may rely on it
// doing anything: suites that exercise worker behaviour mock at a higher level and simply
// overwrite this global when they do. Guarded, so real browsers/Tauri (which have Worker) are
// untouched.
if (typeof window !== 'undefined' && !window.Worker) {
  class StubWorker {
    onmessage: ((ev: MessageEvent) => void) | null = null;
    onerror: ((ev: ErrorEvent) => void) | null = null;
    onmessageerror: ((ev: MessageEvent) => void) | null = null;
    postMessage(): void {}
    terminate(): void {}
    addEventListener(): void {}
    removeEventListener(): void {}
    dispatchEvent(): boolean {
      return false;
    }
  }
  (window as unknown as { Worker: unknown }).Worker = StubWorker;
}
