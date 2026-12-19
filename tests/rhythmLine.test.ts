import { describe, expect, it } from 'vitest';
import { layoutPiece, tupletValue } from '../src/engine/piece/layout';
import { linePiece, lineScore } from '../src/engine/notation/linePiece';
import { PERC_MIDI, rhythmLine, rhythmNoteStarts } from '../src/engine/notation/rhythmLine';
import { CELLS, type CellId, type Rhythm } from '../src/engine/rhythm';
import type { Piece } from '../src/engine/piece/score';

// One staff renderer, part 2: a rhythm lesson's line is a ScoreView line (RhythmScore → LineScore `perc`), and the shared
// layout writes real tuplets (it used to round triplets to the 16th grid).

const R = (cells: CellId[], extra: Partial<Rhythm> = {}): Rhythm => ({ beatsPerBar: 4, bars: 1, cells, ...extra });
const evs = (r: Rhythm, bar = 0) => layoutPiece(linePiece(rhythmLine(r)))[bar].hands.R;
const third = 1 / 3;

describe('rhythm line (percussion staff)', () => {
  it('every head on the middle line, rests where the cell rests, its starts in drawing order', () => {
    const l = rhythmLine(R(['ere', 'q', 'trip', 'qr']));
    expect(new Set(l.notes)).toEqual(new Set([PERC_MIDI]));
    expect(l.rests).toEqual([true, false, false, false, false, false, true]);
    const s = rhythmNoteStarts(R(['ere', 'q', 'trip', 'qr']));
    expect(s.map((x) => +x.toFixed(4))).toEqual([0, 0.5, 1, 2, +(2 + third).toFixed(4), +(2 + 2 * third).toFixed(4), 3]);
  });

  it('the starts are the cells’ own event starts (CELLS, 12 ticks a quarter) for every cell', () => {
    for (const c of Object.keys(CELLS) as CellId[]) {
      const got = rhythmNoteStarts(R([c]));
      const want = CELLS[c].events.map((e) => e.start / 12);
      expect(got.map((x) => +x.toFixed(4)), c).toEqual(want.map((x) => +x.toFixed(4)));
    }
  });

  it('6/8 and 12/8 are written in eighths: bars of 3 / 6 quarters under a 6/8 / 12/8 signature', () => {
    const p = linePiece(rhythmLine(R(['eee', 'dq', 'qe', 'dqr'], { beatsPerBar: 3, bars: 2, meter: '6/8' })));
    expect(p.bars.map((b) => [b.beats, ...b.sig])).toEqual([
      [3, 6, 8],
      [3, 6, 8],
    ]);
    const p12 = linePiece(rhythmLine(R(['eee', 'eee', 'dq', 'dq'], { beatsPerBar: 6, meter: '12/8' })));
    expect(p12.bars[0].sig).toEqual([12, 8]);
  });

  it('a triplet of eighths is a real 3:2 tuplet: three written eighths at their real onsets, one bracket', () => {
    const e = evs(R(['q', 'trip', 'ee', 'q']));
    const t = e.filter((x) => x.tup);
    expect(t.map((x) => x.dur)).toEqual([0.5, 0.5, 0.5]);
    expect(t.map((x) => +x.at.toFixed(4))).toEqual([1, +(1 + third).toFixed(4), +(1 + 2 * third).toFixed(4)]);
    expect(new Set(t.map((x) => `${x.tup!.n}:${x.tup!.m}@${x.tup!.id}`))).toEqual(new Set(['3:2@1']));
    // the rest of the bar is as before: a quarter, two eighths, a quarter
    expect(e.filter((x) => !x.tup).map((x) => [x.at, x.dur])).toEqual([
      [0, 1],
      [2, 0.5],
      [2.5, 0.5],
      [3, 1],
    ]);
  });

  it('quarter triplets (3:2 over two beats) and the cross-rhythms 5:4, 5:3, 7:4 are written as such', () => {
    const qt = evs(R(['qtrip', 'h'])).filter((x) => x.tup);
    expect(qt.map((x) => x.dur)).toEqual([1, 1, 1]);
    expect(qt[0].tup).toMatchObject({ n: 3, m: 2 });
    const q5 = evs(R(['q5']));
    expect(q5.map((x) => [x.dur, x.tup?.n, x.tup?.m])).toEqual(Array(5).fill([1, 5, 4]));
    const q53 = evs(R(['q5in3'], { beatsPerBar: 3, meter: '3/4' }));
    expect(q53.map((x) => [x.dur, x.tup?.n, x.tup?.m])).toEqual(Array(5).fill([1, 5, 3]));
    const q7 = evs(R(['q7']));
    expect(q7.map((x) => [x.dur, x.tup?.n, x.tup?.m])).toEqual(Array(7).fill([1, 7, 4]));
  });

  it('a 5:3 that starts on beat 2 of a 4/4 bar is still a tuplet (a span may start on any beat)', () => {
    const e = evs(R(['q', 'q5in3']));
    expect(e[0]).toMatchObject({ at: 0, dur: 1 });
    expect(e.slice(1).every((x) => x.tup?.n === 5 && x.tup.m === 3 && x.tup.id === 1)).toBe(true);
  });

  it('no tuplet where the notes sit on the 16th grid (a plain line is laid out exactly as before)', () => {
    expect(evs(R(['ssss', 'es', 'ee', 'se'])).some((x) => x.tup)).toBe(false);
  });

  it('the cursor items of the line are the drawn items (LineScore `now` → the beat of a real onset)', () => {
    const r = R(['ee', 'trip', 'qr', 'q']);
    const s = lineScore(rhythmLine(r));
    expect(s.starts).toEqual(rhythmNoteStarts(r).map((x) => Math.round(x * 1e6) / 1e6));
  });
});

describe('real tuplets in the shared layout (pieces too)', () => {
  const piece = (notes: { midi: number; start: number; dur: number }[], beats = 4): Piece => ({
    title: '',
    source: 'musicxml',
    fifths: 0,
    bars: [{ number: '1', start: 0, beats, sig: [beats, 4] }],
    notes: notes.map((n) => ({ ...n, bar: 0, hand: 'R' as const })),
  });

  it('a triplet with a rest in the middle: the rest is a written eighth inside the bracket', () => {
    const e = layoutPiece(piece([{ midi: 60, start: 0, dur: third }, { midi: 64, start: 2 * third, dur: third }, { midi: 67, start: 1, dur: 3 }]))[0].hands.R;
    const t = e.filter((x) => x.tup);
    expect(t.map((x) => [x.midis.length, x.dur])).toEqual([
      [1, 0.5],
      [0, 0.5],
      [1, 0.5],
    ]);
    expect(t[0].refs).toEqual([0]);
    expect(t[2].refs).toEqual([1]);
    expect(e.find((x) => x.refs.includes(2))).toMatchObject({ at: 1 });
  });

  it('a triplet chord keeps its notes together; a note sounding into the span leaves it rounded (no false bracket)', () => {
    const chord = layoutPiece(piece([{ midi: 60, start: 0, dur: third }, { midi: 64, start: 0, dur: third }, { midi: 62, start: third, dur: third }, { midi: 65, start: 2 * third, dur: third }]))[0].hands.R;
    expect(chord.filter((x) => x.tup).map((x) => x.midis)).toEqual([[60, 64], [62], [65]]);
    const held = layoutPiece(piece([{ midi: 48, start: 0, dur: 1.5 }, { midi: 60, start: 1 + third, dur: third }]))[0].hands.R;
    expect(held.some((x) => x.tup)).toBe(false);
  });

  it('16th triplets (3:2 in half a beat) are written in 16ths', () => {
    const e = layoutPiece(piece([0, 1, 2].map((k) => ({ midi: 60 + k, start: k / 6, dur: 1 / 6 })).concat([{ midi: 72, start: 0.5, dur: 3.5 }])))[0].hands.R;
    expect(e.filter((x) => x.tup).map((x) => x.dur)).toEqual([0.25, 0.25, 0.25]);
  });

  it('the written value of n in a span: m < n ≤ 2m', () => {
    expect(tupletValue(3, 1)).toEqual({ m: 2, w: 0.5 });
    expect(tupletValue(3, 2)).toEqual({ m: 2, w: 1 });
    expect(tupletValue(5, 4)).toEqual({ m: 4, w: 1 });
    expect(tupletValue(5, 3)).toEqual({ m: 3, w: 1 });
    expect(tupletValue(7, 4)).toEqual({ m: 4, w: 1 });
  });
});
