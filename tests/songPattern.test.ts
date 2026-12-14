import { describe, expect, it } from 'vitest';
import { degreeToken, patternFromChart } from '../src/engine/songPattern';
import { songNotes } from '../src/content/songbook';

describe('songPattern', () => {
  it('tokens', () => {
    expect(degreeToken(0)).toBe('1');
    expect(degreeToken(10)).toBe('7b');
    expect(degreeToken(6)).toBe('4#');
    expect(degreeToken(-5)).toBe('5,');
    expect(degreeToken(16)).toBe("3'");
  });
  it('a chart becomes a chord-tone arpeggio that fills every bar and ends on the root', () => {
    const m = patternFromChart('Cmaj7 | Am7 | G7 | C6', 4);
    expect(m).toBe('1 3 5 7 | 5 3 1 6, | 5, 7, 2 4 | 1w');
    expect(() => songNotes({ id: 't', melody: m, meter: 4 })).not.toThrow();
  });
  it('a ballad takes half notes: one tone a chord', () => {
    expect(patternFromChart('Cmaj7 Am7 | Dm7 G7 | C6', 4, false, true)).toBe("1h 1h | 1'h 2h | 1w");
  });
  it('3/4 and a minor key', () => {
    const m = patternFromChart('Cm | Fm | G7 | Cm', 3, true);
    expect(() => songNotes({ id: 't', melody: m, meter: 3, minor: true })).not.toThrow();
    expect(m.endsWith('1h.')).toBe(true);
  });
});
