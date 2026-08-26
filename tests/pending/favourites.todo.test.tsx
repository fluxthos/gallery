import { describe, it } from 'vitest';

// Favourites AC stubs — architecture-planning 2026-08-26 (tech-plan.md §4 is the
// authoritative AC-to-test map). Cmok converts each it.todo() to a real test as the piece
// lands; Bagnik's gate blocks on any AC whose test is still todo after the build round.
// Convention precedent: editorial-theme.todo.test.tsx / settings-screen.todo.test.tsx.

describe('favourites: core (AC1, AC8)', () => {
  it.todo('toggling from any surface updates all surfaces instantly');
  it.todo('favourites persist across relaunch and survive source forget');
});

describe('favourites: tile marker (AC2 — amended: passive DS marker)', () => {
  it.todo('favourited tiles render the DS star marker; tile has no toggle control');
});

describe('favourites: pill unanimity (AC3)', () => {
  it.todo('pill unanimity: all-favourited selection flips to remove-from-favourites');
});

describe('favourites: viewer star (AC4)', () => {
  it.todo('viewer star reflects and toggles the open photo');
});

describe('favourites: screen (AC5, AC6, AC9)', () => {
  it.todo('favourites screen filters to favourites with its own scroll memory');
  it.todo('empty favourites renders the D9 flat state with Open Library');
  it.todo('un-favouriting removes the tile and re-flows the grid');
});

describe('favourites: navigation count (AC7)', () => {
  it.todo('sidebar count updates live; mobile tab bar has no count');
});

describe('favourites: mobile path (AC10)', () => {
  it.todo('mobile star path: long-press select then pill favourite');
});

describe('favourites: a11y (AC11)', () => {
  it.todo('star controls carry aria-pressed and action-reflecting names');
});
