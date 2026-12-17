// Owner 2026-12-18 (the chart's Extensions switch): a chord named with the extensions of the voicing that sounds it,
// through the voicing engine only (tensionsOf + the one quality-name table).
import { describe, expect, it } from 'vitest';
import { extQuality, extendedSymbol, vchord, voicedTensions } from '../../src/engine/voicing';

const G7 = vchord(7, [0, 4, 7, 10]);
const Dm7 = vchord(2, [0, 3, 7, 10]);
const Cmaj7 = vchord(0, [0, 4, 7, 11]);
const C = { next: Cmaj7 };

describe('extension names per quality', () => {
  it('rootless A: G7 → G13, Dm7 → Dm9, Cmaj7 → Cmaj9 (the owner examples)', () => {
    expect(extendedSymbol('G7', G7, [53, 57, 59, 64], C)).toBe('G13'); // F A B E
    expect(extendedSymbol('Dm7', Dm7, [53, 57, 60, 64])).toBe('Dm9'); // F A C E
    expect(extendedSymbol('Cmaj7', Cmaj7, [52, 55, 59, 62])).toBe('Cmaj9'); // E G B D
  });
  it('rootless B names the same chords', () => {
    expect(extendedSymbol('G7', G7, [59, 64, 65, 69], C)).toBe('G13'); // B E F A
    expect(extendedSymbol('Dm7', Dm7, [48, 52, 53, 57])).toBe('Dm9'); // C E F A
    expect(extendedSymbol('Cmaj7', Cmaj7, [59, 62, 64, 67])).toBe('Cmaj9'); // B D E G
  });
  it('a shell or chord tones only keep the written name', () => {
    expect(extendedSymbol('G7', G7, [43, 53, 59])).toBe('G7');
    expect(extendedSymbol('Cmaj7', Cmaj7, [48, 52, 55, 59])).toBe('Cmaj7');
    expect(extQuality(G7, [])).toBeNull();
  });
  it('altered colour on a resolving dominant: ♭9, ♯9, ♭9 + 13, alt, ♯11', () => {
    const Cm = { next: vchord(0, [0, 3, 7, 10]) };
    expect(extendedSymbol('G7', G7, [53, 56, 59, 64], C)).toBe('G13♭9'); // F A♭ B E
    expect(extendedSymbol('G7', G7, [53, 56, 59], Cm)).toBe('G7♭9');
    expect(extendedSymbol('G7', G7, [53, 58, 59, 63], Cm)).toBe('G7alt'); // F B♭(♯9) B E♭(♭13)
    expect(extendedSymbol('G7', G7, [53, 57, 59, 61])).toBe('G9♯11');
    expect(extendedSymbol('G7', G7, [53, 57, 59, 61, 64])).toBe('G13♯11');
    expect(extendedSymbol('G7', G7, [53, 57, 59, 63], C)).toBe('G9♭13'); // F A B E♭
  });
  it('minor, six and half-diminished chords', () => {
    expect(extendedSymbol('Dm7', Dm7, [53, 55, 60, 64])).toBe('Dm11'); // F G C E
    expect(extendedSymbol('Dm7', Dm7, [53, 59, 60, 64])).toBe('Dm13'); // F B C E
    expect(extendedSymbol('C6', vchord(0, [0, 4, 7, 9]), [52, 57, 62, 67])).toBe('C6/9');
    expect(extendedSymbol('Bm7b5', vchord(11, [0, 3, 6, 10]), [57, 61, 62, 65])).toBe('Bm9♭5');
  });
  it('a wrong note is never named, the root spelling and the slash stay', () => {
    expect(voicedTensions(Cmaj7, [53])).toEqual([]); // F over Cmaj7: an avoid note
    expect(extendedSymbol('Cmaj7', Cmaj7, [52, 53, 59])).toBe('Cmaj7');
    expect(extendedSymbol('B♭7', vchord(10, [0, 4, 7, 10]), [56, 60, 62, 67])).toBe('B♭13');
    expect(extendedSymbol('Dm7/C', vchord(2, [0, 3, 7, 10], 0), [53, 57, 60, 64])).toBe('Dm9/C');
  });
});
