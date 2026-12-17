// The answer-button text-fit rule (src/ui/answerFit.ts) and the half-diminished name that fits a two-column button.
import { describe, it, expect } from 'vitest';
import { longPad, noHyphenBreak } from '../../src/ui/answerFit';
import { qualityName, qualityWord } from '../../src/engine/voicing';
import { speakable } from '../../src/speech/speakable';

describe('answer button text fit', () => {
  it('a hyphen between letters never breaks the line; digits, dashes and spaces are untouched', () => {
    expect(noHyphenBreak('minor-major 7th')).toBe('minor‑major 7th');
    expect(noHyphenBreak('7–3–7 and 2-5')).toBe('7–3–7 and 2-5');
  });
  it('seven choices with a long label go two to a row; short ones and four-choice pads stay', () => {
    expect(longPad(['maj7 (major 7th)', '7', 'm7', 'x', 'y', 'z', 'w'])).toBe(true);
    expect(longPad(['Home', 'Third', 'Five', '♭7', '2', '4', '6'])).toBe(false);
    expect(longPad(['maj7 (major 7th)', '7', 'm7', 'x'])).toBe(false);
  });
  it('the half-diminished name is one short line; its sentence word and speech stay whole', () => {
    expect(qualityName('m7b5').en).toBe('m7♭5 (half-dim.)');
    expect(qualityName('m7b5').en.length).toBeLessThanOrEqual(16);
    expect(qualityWord('m7b5').en).toBe('half-diminished');
    expect(speakable(qualityName('m7b5').en, 'en')).toMatch(/half diminished/);
  });
});
