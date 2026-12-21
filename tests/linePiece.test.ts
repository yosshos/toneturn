import { describe, expect, it } from 'vitest';
import { fifthsOfKey, linePiece, lineScore } from '../src/engine/notation/linePiece';
import { layoutPiece } from '../src/engine/piece/layout';
import { spellIn } from '../src/engine/aids';
import type { PitchClass } from '../src/engine/pitch';

// One staff renderer (owner rule: one shared engine per concern): a lesson's line, a chord and a grand-staff chord are
// drawn by ScoreView through linePiece. Parity with the old line staff (NoteStaff / GrandStaff, both deleted): the same notes, the same
// spelling, the same lengths, rests and ties, the same staff for each hand.

const pc = (letter: PitchClass['letter'], acc: PitchClass['acc'] = 0): PitchClass => ({ letter, acc });
/** The old staff's key spelling (NoteViews vfKey): the note in the key the line was given. */
const oldKey = (m: number, k: PitchClass | null) => {
  const s = spellIn(m, k);
  return `${s.letter}${s.acc}/${s.octave}`;
};
/** ScoreView's spelling: the key from the piece's fifths (ScoreView keyPcOf). */
const FIFTHS_KEY = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
const keyOfFifths = (f: number): PitchClass => {
  const k = FIFTHS_KEY[f + 7];
  return { letter: k[0] as PitchClass['letter'], acc: (k[1] === 'b' ? -1 : k[1] === '#' ? 1 : 0) as PitchClass['acc'] };
};
const newKey = (m: number, fifths: number) => {
  const s = spellIn(m, keyOfFifths(fifths));
  return `${s.letter}${s.acc}/${s.octave}`;
};

describe('linePiece: the line as a piece', () => {
  it('every key the old staff wrote is the same key signature, so every note is spelled the same', () => {
    const keys = FIFTHS_KEY.map((k) => pc(k[0] as PitchClass['letter'], (k[1] === 'b' ? -1 : k[1] === '#' ? 1 : 0) as PitchClass['acc']));
    for (const k of keys) {
      const f = fifthsOfKey(k);
      expect(keyOfFifths(f)).toEqual(k);
      for (let m = 36; m <= 84; m++) expect(newKey(m, f)).toBe(oldKey(m, k));
    }
    expect(fifthsOfKey(null)).toBe(0);
  });

  it('notes in order with their lengths; bar lines every `meter` beats; the last bar as long as what is left', () => {
    const p = linePiece({ notes: [60, 62, 64, 65, 67, 69], durs: [1, 1, 1, 1, 2, 1], meter: 4 });
    expect(p.notes.map((n) => [n.midi, n.start, n.dur, n.bar])).toEqual([
      [60, 0, 1, 0],
      [62, 1, 1, 0],
      [64, 2, 1, 0],
      [65, 3, 1, 0],
      [67, 4, 2, 1],
      [69, 6, 1, 1],
    ]);
    expect(p.bars.map((b) => [b.start, b.beats, b.sig.join('/')])).toEqual([
      [0, 4, '4/4'],
      [4, 3, '4/4'],
    ]);
  });

  it('no meter: one bar holding the whole line (no bar lines, as the old staff drew it)', () => {
    const p = linePiece({ notes: [60, 64, 67, 72, 76] });
    expect(p.bars).toHaveLength(1);
    expect(p.bars[0].beats).toBe(5);
    expect(layoutPiece(p)[0].hands.R.map((e) => e.midis)).toEqual([[60], [64], [67], [72], [76]]);
  });

  it('rests are gaps (drawn as rests by the layout), ties are one written note', () => {
    const p = linePiece({ notes: [60, 0, 62, 62, 64], durs: [1, 1, 1, 1, 1], rests: [false, true, false, false, false], ties: [false, false, true, false, false], meter: 4 });
    expect(p.notes.map((n) => [n.midi, n.start, n.dur])).toEqual([
      [60, 0, 1],
      [62, 2, 2],
      [64, 4, 1],
    ]);
    const evs = layoutPiece(p)[0].hands.R;
    expect(evs.map((e) => (e.midis.length ? e.midis[0] : 'r'))).toEqual([60, 'r', 62]);
    expect(evs[2].dur).toBe(2);
  });

  it('a tie across the bar line is drawn as two tied notes', () => {
    const p = linePiece({ notes: [60, 62, 62], durs: [3, 1, 1], ties: [false, true, false], meter: 4 });
    const lay = layoutPiece(p);
    expect(lay[0].hands.R.at(-1)).toMatchObject({ midis: [62], tie: true });
    expect(lay[1].hands.R[0]).toMatchObject({ midis: [62], cont: true });
  });

  it('a chord: every note at once, a whole note', () => {
    const p = linePiece({ notes: [67, 60, 64], chord: true });
    const lay = layoutPiece(p);
    expect(lay[0].hands.R).toHaveLength(1);
    expect(lay[0].hands.R[0]).toMatchObject({ midis: [60, 64, 67], dur: 4 });
    expect(lay[0].hands.L.every((e) => !e.midis.length)).toBe(true);
  });

  it('a grand-staff chord: middle C and up in the treble (right hand), the rest in the bass — as GrandStaff split it', () => {
    const s = lineScore({ notes: [48, 55, 60, 64], grand: true, clef: 'bass' });
    expect(s.grand).toBe(true);
    expect(s.clef).toBe('treble');
    const lay = layoutPiece(s.piece);
    expect(lay[0].hands.R[0].midis).toEqual([60, 64]);
    expect(lay[0].hands.L[0].midis).toEqual([48, 55]);
    // a silent left hand: its staff still drawn (ScoreView `grand`), with a whole rest
    const one = layoutPiece(lineScore({ notes: [60, 67], grand: true }).piece)[0];
    expect(one.hands.L).toEqual([{ at: 0, dur: 4, midis: [], refs: [], tie: false }]);
  });

  it('the clef goes to ScoreView (bass, alto, tenor lines), the notes stay in the right hand', () => {
    for (const clef of ['bass', 'alto', 'tenor'] as const) {
      const s = lineScore({ notes: [48, 50], clef });
      expect(s.clef).toBe(clef);
      expect(s.piece.notes.every((n) => n.hand === 'R' && n.clef === undefined)).toBe(true);
    }
  });

  it('each item of the line maps to the note it is drawn as (labels, marks, the played head and the cursor follow it)', () => {
    const s = lineScore({ notes: [60, 0, 62, 62, 64], durs: [1, 1, 1, 1, 2], rests: [false, true, false, false, false], ties: [false, false, true, false, false] });
    expect(s.noteOf).toEqual([0, null, 1, 1, 2]);
    expect(s.starts).toEqual([0, 1, 2, 3, 4]);
    expect(s.end).toBe(6);
  });
});
