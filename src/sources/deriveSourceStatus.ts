import type { SourceStatus } from './types';

/**
 * D7 (settings-screen tech-plan): the status derivation is a PURE function so the honest-report
 * rules (AC16/AC22) are unit-testable without any channel behind them. The caller gathers the
 * two inputs with channel-appropriate checks:
 *
 * - `accessGranted` — the adapter's queryAccess() verdict. False covers BOTH documented
 *   "not found" shapes: a desktop path that no longer exists on disk, and a browser directory
 *   handle whose permission lapsed.
 * - `probeReadOk` — result of an actual bounded read against the source (undefined = no probe
 *   ran). This is what catches the desktop persisted-scope gap: the adapter still reports
 *   "granted" for a remembered path, but file reads fail until the user re-picks — AC22's
 *   requirement that this surface as Needs attention, never an unqualified Connected.
 */
export interface SourceChecks {
  accessGranted: boolean;
  probeReadOk?: boolean;
}

export function deriveSourceStatus(checks: SourceChecks): SourceStatus {
  if (!checks.accessGranted) return 'folder-not-found';
  if (checks.probeReadOk === false) return 'needs-attention';
  return 'connected';
}
