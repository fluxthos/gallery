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
