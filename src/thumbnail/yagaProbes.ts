// Yaga instrumentation — investigation 2026-08-25-relaunch-and-thumbnails. This ENTIRE file is // DEBUG:2026-08-25-relaunch-and-thumbnails
// probe code: `debug-strip.sh 2026-08-25-relaunch-and-thumbnails` empties it and the cleanup pass deletes the husk. // DEBUG:2026-08-25-relaunch-and-thumbnails
export type YagaCounts = { workerConstructs: number; workerConstructOk: number; workerConstructThrows: number; workerErrors: number; windowErrors: number; unhandledRejections: number; thumbStarted: number; thumbResolved: number; thumbRejected: number; thumbCleanupBeforeResolve: number }; // DEBUG:2026-08-25-relaunch-and-thumbnails
declare global { interface Window { __yagaCounts?: YagaCounts } } // DEBUG:2026-08-25-relaunch-and-thumbnails
export const yagaCounts: YagaCounts = { workerConstructs: 0, workerConstructOk: 0, workerConstructThrows: 0, workerErrors: 0, windowErrors: 0, unhandledRejections: 0, thumbStarted: 0, thumbResolved: 0, thumbRejected: 0, thumbCleanupBeforeResolve: 0 }; // DEBUG:2026-08-25-relaunch-and-thumbnails
if (typeof window !== 'undefined') (window as unknown as { __yagaCounts?: YagaCounts }).__yagaCounts = yagaCounts; // DEBUG:2026-08-25-relaunch-and-thumbnails
export function yagaLog(probe: string, data: Record<string, unknown>): void { const line = JSON.stringify({ probe, ...data, t: Date.now() }); try { console.log(`[YAGA] ${line}`); } catch { /* noop */ } try { void fetch('http://127.0.0.1:60141/log', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ msg: line }) }).catch(() => {}); } catch { /* noop */ } } // DEBUG:2026-08-25-relaunch-and-thumbnails
const yagaSampleState: Record<string, { n: number }> = {}; // DEBUG:2026-08-25-relaunch-and-thumbnails
export function yagaSample(key: string, firstN = 40, everyNth = 25): boolean { const s = (yagaSampleState[key] ??= { n: 0 }); s.n++; return s.n <= firstN || s.n % everyNth === 0; } // DEBUG:2026-08-25-relaunch-and-thumbnails
if (typeof window !== 'undefined') { // DEBUG:2026-08-25-relaunch-and-thumbnails
  window.addEventListener('error', (e) => { yagaCounts.windowErrors++; yagaLog('p3.windowError', { message: e.message, filename: e.filename, lineno: e.lineno }); }); // DEBUG:2026-08-25-relaunch-and-thumbnails
  window.addEventListener('unhandledrejection', (e) => { yagaCounts.unhandledRejections++; const r = e.reason as Error | undefined; yagaLog('p3.unhandledRejection', { name: r?.name, message: String(r?.message ?? e.reason), stack0: String(r?.stack ?? '').split('\n')[0] }); }); // DEBUG:2026-08-25-relaunch-and-thumbnails
  const OrigWorker = window.Worker; // DEBUG:2026-08-25-relaunch-and-thumbnails
  class YagaLoggedWorker extends OrigWorker { // DEBUG:2026-08-25-relaunch-and-thumbnails
    constructor(scriptURL: string | URL, options?: WorkerOptions) { // DEBUG:2026-08-25-relaunch-and-thumbnails
      yagaCounts.workerConstructs++; // DEBUG:2026-08-25-relaunch-and-thumbnails
      yagaLog('p3.workerConstruct', { url: String(scriptURL), type: options?.type ?? null }); // DEBUG:2026-08-25-relaunch-and-thumbnails
      super(scriptURL, options); // DEBUG:2026-08-25-relaunch-and-thumbnails
      yagaCounts.workerConstructOk++; // DEBUG:2026-08-25-relaunch-and-thumbnails
      yagaLog('p3.workerConstructedOk', {}); // DEBUG:2026-08-25-relaunch-and-thumbnails
      this.addEventListener('error', (ev) => { yagaCounts.workerErrors++; const ee = ev as ErrorEvent; yagaLog('p3.workerErrorEvent', { message: ee.message, filename: ee.filename, lineno: ee.lineno }); }); // DEBUG:2026-08-25-relaunch-and-thumbnails
      this.addEventListener('messageerror', () => yagaLog('p3.workerMessageError', {})); // DEBUG:2026-08-25-relaunch-and-thumbnails
    } // DEBUG:2026-08-25-relaunch-and-thumbnails
  } // DEBUG:2026-08-25-relaunch-and-thumbnails
  window.Worker = YagaLoggedWorker as unknown as typeof Worker; // DEBUG:2026-08-25-relaunch-and-thumbnails
  setInterval(() => yagaLog('p3.agg', { ...yagaCounts }), 2000); // DEBUG:2026-08-25-relaunch-and-thumbnails
} // DEBUG:2026-08-25-relaunch-and-thumbnails
