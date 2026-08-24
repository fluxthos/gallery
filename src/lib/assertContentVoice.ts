/**
 * Checks a UI string against design-system/readme.md's CONTENT FUNDAMENTALS (spec.md AC13).
 * Returns a list of violated rules (empty = compliant). Screens call this in dev/test, not in
 * production — it's a lint-shaped helper, not a runtime guard.
 *
 * Scope note (Bagnik F6, core-photo-library build): AC13 names six rules total. Three are
 * mechanically checkable from a string alone and are covered below (added in this build: thin
 * space thousands separators, comma-thousands rejection, middle-dot metadata separators). A
 * fourth — "mono figures for counts" — is NOT a textual property; it's a rendering requirement
 * (the count must sit inside an element styled with `--type-mono-sm`/`--type-mono-md`, e.g.
 * Badge's count variant or a `font: var(--type-mono-sm)` span, per ViewerScreen.jsx's EXIF rows).
 * This helper cannot see CSS, so it cannot check that rule — screens satisfy it structurally
 * instead (see src/screens/*.tsx's use of the mono type tokens for every count/EXIF value), and
 * that structural approach is the intentional fix for F6's "undisclosed gap" — it's disclosed
 * here, not silently absent.
 */
export function checkContentVoice(text: string): string[] {
  const violations: string[] = [];

  if (/!/.test(text)) violations.push('contains an exclamation mark');
  if (/^[A-Z][a-z]*(\s[A-Z][a-z]*){2,}/.test(text) && !/^[A-Z0-9]+$/.test(text)) {
    // Title Case heuristic: 3+ consecutive capitalised words outside all-caps file-format tokens
    violations.push('looks like Title Case, not sentence case');
  }
  if (/[.]{1}$/.test(text.trim()) && text.trim().split(/\s+/).length <= 4) {
    violations.push('trailing full stop on a short label/button-length string');
  }
  if (/click here/i.test(text)) violations.push('contains "click here"');
  if (/please/i.test(text)) violations.push('contains "please"');
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(text)) violations.push('contains an emoji');
  if (/\d,\d{3}/.test(text)) {
    violations.push('uses a comma thousands separator — use formatCount() (thin space, U+2009)');
  }
  if (/\d{5,}/.test(text)) {
    // 5+ consecutive digits: a correctly thin-spaced or comma-grouped count never has this run
    // (both break every 3 digits). Threshold is 5, not 4, so a bare 4-digit year ("Photos from
    // 2026") isn't misflagged as an unformatted count.
    violations.push('a 5+ digit number has no thousands separator — use formatCount()');
  }
  if (/\s[-|]\s/.test(text)) {
    violations.push('uses "-" or "|" between clauses — use a middle dot (·) for metadata separators');
  }

  return violations;
}

const THIN_SPACE = ' ';

/**
 * Formats a count the way design-system/readme.md's CONTENT FUNDAMENTALS requires: thin-space
 * (U+2009) thousands separators, e.g. formatCount(12480) === "12 480" (with a thin space, not a
 * regular one — the design-system prototypes approximate this with a plain space via
 * `.replace(/,/g, ' ')`; this helper uses the typographically correct character the rule
 * actually names). Pair with a mono type token (`--type-mono-sm`/`--type-mono-md`) when
 * rendering — see this file's doc comment above on why that half isn't checked here.
 */
export function formatCount(n: number): string {
  return n.toLocaleString('en-GB').replace(/,/g, THIN_SPACE);
}

/**
 * Joins metadata fragments with the design system's middle-dot separator
 * (` · `), e.g. formatMetadata(['ana@outlook.com', '12 480 photos']) === "ana@outlook.com · 12 480 photos".
 * Drops empty/falsy fragments so callers don't need to filter first.
 */
export function formatMetadata(parts: Array<string | null | undefined | false>): string {
  return parts.filter((p): p is string => Boolean(p)).join(' · ');
}
