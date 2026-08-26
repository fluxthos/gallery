import { describe, it } from 'vitest';

// Viewer-actions AC stubs — architecture-planning 2026-08-26 (tech-plan.md §4 is the
// authoritative AC-to-test map). Cmok converts each it.todo() to a real test as the piece
// lands; Bagnik's gate blocks on any AC whose test is still todo after the build round.

describe('viewer-actions: share (AC1)', () => {
  it.todo('share uses Web Share where available and downloads otherwise');
});

describe('viewer-actions: delete (AC2, AC3, AC10)', () => {
  it.todo('delete confirms per channel, deletes the file, unindexes, steps the viewer');
  it.todo('deletion survives rescans; in-flight rescan race is tombstoned');
  it.todo('confirm copy names file+folder and the channel permanence level');
});

describe('viewer-actions: zoom pill (AC4, AC5)', () => {
  it.todo('zoom pill clamps 10-400, steps 25, readout updates, double-click resets');
  it.todo('rotate steps 90 and resets on photo change');
});

describe('viewer-actions: fullscreen + keyboard (AC6, AC7)', () => {
  it.todo('fullscreenchange gives Esc exit-fullscreen precedence over close');
  it.todo('keyboard +/-/0/r mirror the pill');
});

describe('viewer-actions: mobile (AC8)', () => {
  it.todo('mobile pill above filmstrip; swipe-close gated while zoomed');
});

describe('viewer-actions: a11y (AC9)', () => {
  it.todo('pill and confirm carry names, aria-live readout, focus trap');
});

describe('viewer-actions: refactor (tech-plan D3)', () => {
  it.todo('SourcesScreen ForgetConfirm moves to ConfirmDialog without behaviour change');
});
