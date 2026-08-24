/**
 * Shared by src/photo-source/index.ts and src/storage/index.ts — both need to pick a Tauri vs.
 * browser implementation, and both should agree on how "running inside Tauri" is detected.
 * `__TAURI_INTERNALS__` is the marker `@tauri-apps/api/core`'s own `isTauri()` checks internally;
 * reading it directly here avoids a hard dependency on that package resolving cleanly in every
 * environment this module might load in (e.g. a plain Vitest/jsdom run with no Tauri present).
 */
export function isRunningInTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}
