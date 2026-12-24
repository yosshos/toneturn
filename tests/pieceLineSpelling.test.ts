// A piece's error line names its notes as the staff above it spells them: in the key of the note's own bar, with the score's
// own sharps (played run 2026-12-24: the Minuet in G said "B♭ instead of A" under a drawn A♯).
import { describe, expect, it } from 'vitest';
import { saidErrors } from '../src/engine/piece/judge';
import type { Piece } from '../src/engine/piece/score';
import type { TakeErrors } from '../src/engine/verdict/count';

const piece = (fifths: number, extra: Partial<Piece> = {}): Piece => ({
  title: 'T', fifths, source: 'musicxml',
  bars: [0, 1].map((b) => ({ number: String(b + 1), start: b * 4, beats: 4, sig: [4, 4] as [number, number] })),
  notes: [0, 1].map((b) => ({ midi: 69, start: b * 4, dur: 1, bar: b, hand: 'R' as const })),
  ...extra,
});
const said = (p: Piece, want: number, got: number, beat = 0, from = 0): string =>
  saidErrors(p, from, { n: 1, of: 20, list: [{ kind: 'replaced', beat, want, got }] } as unknown as TakeErrors)!.first.en;

describe('a piece names a wrong note as its staff spells it', () => {
  it('a sharp key says the sharp, a flat key the flat', () => {
    expect(said(piece(1), 69, 70)).toBe('A♯ instead of A, bar 1');
    expect(said(piece(-1), 69, 70)).toBe('B♭ instead of A, bar 1');
    expect(said(piece(-3), 67, 68)).toBe('A♭ instead of G, bar 1');
  });
  it('the score’s own sharps win (G♯ in A minor)', () => {
    expect(said(piece(0, { sharps: [8] }), 69, 68)).toBe('G♯ instead of A, bar 1');
    expect(said(piece(0), 69, 68)).toBe('A♭ instead of A, bar 1');
  });
  it('after a key change the new key’s names, also when the passage starts there', () => {
    const p = piece(1);
    p.bars[1].fifths = -2;
    expect(said(p, 69, 70, 0)).toBe('A♯ instead of A, bar 1');
    expect(said(p, 69, 70, 4)).toBe('B♭ instead of A, bar 2');
    expect(said(p, 69, 70, 0, 1)).toBe('B♭ instead of A, bar 2');
  });
});
