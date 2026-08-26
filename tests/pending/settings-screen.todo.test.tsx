import { describe, it } from 'vitest';

// Settings-screen AC stubs — architecture-planning 2026-08-26 (tech-plan.md §4 is the
// authoritative AC-to-test map). Cmok converts each it.todo() to a real test as the piece
// lands; Bagnik's gate blocks on any AC whose test is still todo after the build round.
// Convention precedent: editorial-theme.todo.test.tsx (converted from the same pattern).

describe('settings: navigation & shell (AC1)', () => {
  it.todo('fifth Settings destination renders in sidebar and tab bar with active-state treatment');
});

describe('settings: Settings screen (AC2, AC3, AC8, D9)', () => {
  it.todo('Settings screen renders Appearance, Library and About sections');
  it.todo('Appearance offers Style (Classic|Editorial) and Mode (Light|Dark|Auto) segmented controls');
  it.todo('fresh install defaults to Classic + Auto');
  it.todo('About shows app name, build version and channel');
});

describe('settings: theme application (AC4, AC5, AC6, AC10)', () => {
  it.todo('changing Style/Mode writes the combined data-theme on documentElement');
  it.todo('Mode=Auto follows live OS changes via matchMedia while the app runs');
  it.todo('Viewer keeps forced-dark chrome under editorial ancestor');
  it.todo('index.html boot script applies stored theme before first paint (structural)');
});

describe('settings: persistence (AC9, AC15)', () => {
  it.todo('settings persist across provider remount (relaunch simulation)');
  it.todo('manual sidebar collapse persists; rail collapse stays computed');
});

describe('settings: density (AC12, AC13, AC14)', () => {
  it.todo('toolbar and Settings density controls write one shared value');
  it.todo('density survives remount and relaunch');
  it.todo('Library density section hidden on the mobile shell');
});

describe('settings: sources store (AC20)', () => {
  it.todo('SourcesStore is list-shaped with stable ids; v1 enforces at most one entry');
});

describe('settings: Sources screen (AC16, AC18, AC19, AC22)', () => {
  it.todo('Sources rows render with Connected / Needs attention / Folder not found');
  it.todo('Sources empty state offers the choose-folder onboarding');
  it.todo('mobile consent card replaces rows; manual-picker note with Select button');
  it.todo('granted-but-failing reads surface Needs attention with re-pick, not Connected');
});

describe('settings: Forget / Change (AC17, AC21)', () => {
  it.todo('Change replaces the entry in place; Forget confirms (focus trap, Esc) then clears');
  it.todo('Forget/Change invalidates the metadata cache');
});

describe('settings: a11y (ux-design §9)', () => {
  it.todo('SegmentedControl arrow-key traversal with roving tabindex (DS-level behaviour)');
});
