import { describe, it, expect } from 'vitest';
import { checkContentVoice, formatCount, formatMetadata } from '../src/lib/assertContentVoice';

// Real, runnable coverage of the content-voice helper itself (spec.md AC13). The full
// assertion against actual rendered UI copy is pending -- see tests/pending/cross-cutting.todo.test.tsx --
// because that copy does not exist until Cmok builds the screens.
describe('checkContentVoice', () => {
  it('flags exclamation marks', () => {
    expect(checkContentVoice('Successfully backed up 42 photos!')).toContain('contains an exclamation mark');
  });

  it('flags Title Case', () => {
    expect(checkContentVoice('Enable Automatic Backup Now')).toContain('looks like Title Case, not sentence case');
  });

  it('flags a trailing full stop on a short label', () => {
    expect(checkContentVoice('Back up now.')).toContain('trailing full stop on a short label/button-length string');
  });

  it('flags "click here"', () => {
    expect(checkContentVoice('Click here to continue')).toContain('contains "click here"');
  });

  it('flags "please"', () => {
    expect(checkContentVoice('Please select a folder')).toContain('contains "please"');
  });

  it('flags emoji', () => {
    expect(checkContentVoice('Nothing here yet ' + String.fromCodePoint(0x1F4F7))).toContain('contains an emoji');
  });

  it('accepts compliant copy', () => {
    expect(checkContentVoice('Nothing here yet')).toEqual([]);
    expect(checkContentVoice('42 photos backed up')).toEqual([]);
    expect(checkContentVoice('Back up new photos automatically')).toEqual([]);
  });

  it('does not flag uppercase file-format tokens', () => {
    expect(checkContentVoice('RAW')).toEqual([]);
    expect(checkContentVoice('HEIC')).toEqual([]);
  });

  // Bagnik F6: three rules AC13 names explicitly that the original helper did not check.
  it('flags a comma thousands separator', () => {
    expect(checkContentVoice('12,480 photos')).toContain(
      'uses a comma thousands separator — use formatCount() (thin space, U+2009)',
    );
  });

  it('flags a 5+ digit number with no thousands separator at all', () => {
    expect(checkContentVoice('12480 photos')).toContain(
      'a 5+ digit number has no thousands separator — use formatCount()',
    );
  });

  it('does not flag a bare 4-digit year as an unformatted count', () => {
    expect(checkContentVoice('Photos from 2026')).toEqual([]);
  });

  it('does not flag a correctly thin-space-formatted count', () => {
    expect(checkContentVoice(`${formatCount(12480)} photos`)).toEqual([]);
  });

  it('flags a hyphen or pipe used as a metadata separator', () => {
    expect(checkContentVoice('ana@outlook.com - 12 480 photos')).toContain(
      'uses "-" or "|" between clauses — use a middle dot (·) for metadata separators',
    );
    expect(checkContentVoice('ana@outlook.com | 12 480 photos')).toContain(
      'uses "-" or "|" between clauses — use a middle dot (·) for metadata separators',
    );
  });

  it('does not flag a hyphenated compound word', () => {
    expect(checkContentVoice('This device')).toEqual([]);
    expect(checkContentVoice('on-device photos')).toEqual([]);
  });
});

describe('formatCount', () => {
  const THIN_SPACE = String.fromCodePoint(0x2009);

  it('separates thousands with a thin space (U+2009), not a comma', () => {
    expect(formatCount(12480)).toBe(`12${THIN_SPACE}480`);
  });

  it('leaves numbers under 1000 unchanged', () => {
    expect(formatCount(42)).toBe('42');
  });

  it('handles larger counts (AC7 target: 50,000 photos)', () => {
    expect(formatCount(50000)).toBe(`50${THIN_SPACE}000`);
  });
});

describe('formatMetadata', () => {
  const MIDDLE_DOT = String.fromCodePoint(0x00B7);

  it('joins fragments with a middle dot', () => {
    expect(formatMetadata(['ana@outlook.com', '12 480 photos'])).toBe(
      `ana@outlook.com ${MIDDLE_DOT} 12 480 photos`,
    );
  });

  it('drops falsy fragments without leaving stray separators', () => {
    expect(formatMetadata(['Minsk', undefined, null, false, '24 photos'])).toBe(
      `Minsk ${MIDDLE_DOT} 24 photos`,
    );
  });

  it('returns an empty string for no fragments', () => {
    expect(formatMetadata([])).toBe('');
  });
});
