// SPEC-REPERTOIRE-READING §2.9 (a), P4: the passage detector on synthetic figures (each rule alone, and what it must
// not call a figure). The library run is tests/techSpans.test.ts (the generated table).
//   TZ=UTC npx vitest run tests/passageFigures.test.ts
import { describe, expect, it } from 'vitest';
import { localKey, passageFigures, rateTier, type Figure } from '../src/engine/piece/passageFigures';
import type { Piece, PieceNote } from '../src/engine/piece/score';
import { rungTargetNps } from '../src/engine/drills/stages';

type N = [midi: number, start: number, dur: number, hand?: 'R' | 'L'];
/** A 4/4 piece from [midi, start (beats), dur, hand] rows; bars cover every note. */
function piece(rows: N[], o: Partial<Piece> = {}): Piece {
  const end = Math.max(4, ...rows.map((r) => r[1] + r[2]));
  const nb = Math.ceil(end / 4 - 1e-9);
  const bars = Array.from({ length: nb }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4, sig: [4, 4] as [number, number], w: i }));
  const notes: PieceNote[] = rows.map(([midi, start, dur, hand]) => ({ midi, start, dur, hand: hand ?? 'R', bar: Math.floor(start / 4 + 1e-9) }));
  return { title: 't', bars, notes, fifths: 0, source: 'musicxml', tempo: 100, ...o };
}
const tags = (fs: Figure[]) => [...new Set(fs.map((f) => f.tag))].sort();
const one = (fs: Figure[], tag: string) => fs.filter((f) => f.tag === tag);

/** C major scale up, 8 notes in 8ths, from C5. */
const CMAJ = [72, 74, 76, 77, 79, 81, 83, 84];
const run = (ms: number[], at: number, step: number, hand: 'R' | 'L' = 'R'): N[] => ms.map((m, i) => [m, at + i * step, step, hand]);

describe('passageFigures: each rule on a synthetic figure', () => {
  it('a scale: 8 stepwise 8ths one way → scales in C, tier by its speed', () => {
    const fs = passageFigures(piece(run(CMAJ, 0, 0.5)));
    const s = one(fs, 'scales');
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ from: 0, to: 0, hand: 'R', family: 'scales', key: 0, minor: false });
    // ♩100 in 8ths = 3.33 n/s: the highest piano tier whose scale target ≤ 3.33
    expect(s[0].nps).toBeCloseTo(3.33, 2);
    expect(s[0].tier).toBe(rateTier(3.33, 'piano'));
    expect(rungTargetNps(s[0].tier, 'piano')).toBeLessThanOrEqual(3.33);
  });
  it('5 steps is not a scale; a change of direction or of note value breaks it', () => {
    expect(one(passageFigures(piece(run(CMAJ.slice(0, 5), 0, 0.5))), 'scales')).toHaveLength(0);
    const zig: N[] = run([72, 74, 76, 74, 76, 77, 79], 0, 0.5);
    expect(one(passageFigures(piece(zig)), 'scales')).toHaveLength(0);
    const mixed: N[] = [...run(CMAJ.slice(0, 3), 0, 0.5), ...run(CMAJ.slice(3, 6), 1.5, 1)];
    expect(one(passageFigures(piece(mixed)), 'scales')).toHaveLength(0);
  });
  it('an arpeggio: C–E–G up over two octaves → arpeggios (arpeggio factor)', () => {
    const fs = passageFigures(piece(run([60, 64, 67, 72, 76, 79, 84], 0, 0.5)));
    const a = one(fs, 'arpeggios');
    expect(a).toHaveLength(1);
    expect(a[0].family).toBe('arpeggios');
    expect(a[0].tier).toBe(rateTier(a[0].nps, 'piano', 0.78));
    expect(one(fs, 'scales')).toHaveLength(0);
  });
  it('broken chords within an octave, repeated: C–E–G–E ×2 → broken-chords', () => {
    const fs = passageFigures(piece(run([60, 64, 67, 64, 60, 64, 67, 64], 0, 0.5)));
    expect(tags(fs)).toContain('broken-chords');
    const b = one(fs, 'broken-chords')[0];
    expect(b.family).toBe('arpeggios');
    expect(b.tier).toBe(rateTier(b.nps, 'piano'));
  });
  it('Alberti bass: C–G–E–G in the left hand for 2 bars → alberti (accomp), not broken chords', () => {
    const alb = [48, 55, 52, 55, 48, 55, 52, 55, 47, 55, 50, 55, 47, 55, 50, 55];
    const fs = passageFigures(piece([...run(alb, 0, 0.5, 'L'), [72, 0, 4, 'R'], [74, 4, 4, 'R']]));
    const a = one(fs, 'alberti');
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ hand: 'L', family: 'accomp', from: 0, to: 1 });
    expect(one(fs, 'broken-chords')).toHaveLength(0);
    // the same shape in the right hand is not Alberti bass
    expect(one(passageFigures(piece(run(alb.map((m) => m + 24), 0, 0.5, 'R'))), 'alberti')).toHaveLength(0);
  });
  it('Alberti shorter than 2 beats is not a figure', () => {
    expect(one(passageFigures(piece(run([48, 55, 52, 55], 0, 0.25, 'L'))), 'alberti')).toHaveLength(0);
  });
  it('octaves: 3 onsets of exact octaves in one hand → octaves (advanced); 2 is not enough', () => {
    const oct = (n: number): N[] => Array.from({ length: n }, (_, i) => [[60 + 2 * i, i, 1, 'R'] as N, [72 + 2 * i, i, 1, 'R'] as N]).flat();
    const fs = passageFigures(piece(oct(3)));
    expect(one(fs, 'octaves')[0]).toMatchObject({ family: 'advanced', hand: 'R' });
    expect(one(passageFigures(piece(oct(2))), 'octaves')).toHaveLength(0);
  });
  it('double thirds and sixths: 3 onsets in a row → double-notes; a 5th is not', () => {
    const d = (iv: number): N[] => [0, 1, 2].flatMap((i) => [[64 + 2 * i, i, 1, 'R'] as N, [64 + 2 * i + iv, i, 1, 'R'] as N]);
    expect(one(passageFigures(piece(d(4))), 'double-notes')).toHaveLength(1);
    expect(one(passageFigures(piece(d(9))), 'double-notes')).toHaveLength(1);
    expect(one(passageFigures(piece(d(7))), 'double-notes')).toHaveLength(0);
  });
  it('repeated notes at speed: 4 × the same note in 16ths → repeated-notes (fingers); slow repeats are not', () => {
    expect(one(passageFigures(piece(run([67, 67, 67, 67], 0, 0.25))), 'repeated-notes')[0]).toMatchObject({ family: 'fingers' });
    // ♩100 in 8ths = 3.33 n/s < 4
    expect(one(passageFigures(piece(run([67, 67, 67, 67], 0, 0.5))), 'repeated-notes')).toHaveLength(0);
  });
  it('a written trill → trills; a written mordent → ornaments; a measured alternation at ≥ 6 n/s → trills', () => {
    const p = piece(run([72, 74, 72, 74, 72, 74, 72, 74], 0, 0.125), { ornaments: [{ beat: 4, dur: 1, hand: 'R', pitch: 76, kind: 'prall' }] });
    p.notes.push({ midi: 76, start: 4, dur: 1, hand: 'R', bar: 1 });
    p.bars.push({ number: '2', start: 4, beats: 4, sig: [4, 4], w: 1 });
    const fs = passageFigures(p);
    expect(one(fs, 'trills')[0]).toMatchObject({ family: 'fingers', from: 0 });
    expect(one(fs, 'ornaments')[0]).toMatchObject({ family: 'fingers', from: 1 });
  });
  it('leaps: two skips of ≥ 9 semitones within a beat → leaps; one skip is not a figure', () => {
    const fs = passageFigures(piece([[36, 0, 1, 'L'], [52, 1, 1, 'L'], [36, 2, 1, 'L'], [52, 3, 1, 'L']]));
    expect(one(fs, 'leaps')[0]).toMatchObject({ family: 'advanced', hand: 'L' });
    expect(one(passageFigures(piece([[36, 0, 1, 'L'], [52, 1, 1, 'L'], [50, 2, 1, 'L']])), 'leaps')).toHaveLength(0);
  });
  it('hand crossing: the left hand above the right hand → hand-crossing; a one-staff score is never crossed', () => {
    const rows: N[] = [[60, 0, 4, 'R'], [72, 1, 1, 'L'], [74, 2, 1, 'L']];
    expect(one(passageFigures(piece(rows)), 'hand-crossing')).toHaveLength(1);
    expect(one(passageFigures(piece(rows, { oneStaff: true })), 'hand-crossing')).toHaveLength(0);
  });
  it('voicing: 3 chords whose top note is longer → voicing (control)', () => {
    const rows: N[] = [0, 1, 2].flatMap((i) => [[76 + i, i * 2, 2, 'R'] as N, [64, i * 2, 0.5, 'R'] as N, [67, i * 2, 0.5, 'R'] as N]);
    expect(one(passageFigures(piece(rows)), 'voicing')[0]).toMatchObject({ family: 'control', hand: 'R' });
  });
  it('two voices in one hand: a held note under moving notes → polyphony-hand (k-indep)', () => {
    const rows: N[] = [[60, 0, 4, 'R'], [67, 0, 1, 'R'], [69, 1, 1, 'R'], [71, 2, 1, 'R'], [72, 3, 1, 'R']];
    expect(one(passageFigures(piece(rows)), 'polyphony-hand')[0]).toMatchObject({ family: 'k-indep', hand: 'R' });
  });
  it('independence: both hands moving, mostly apart, in contrary motion → independence; hands in rhythmic unison are not', () => {
    const rh = run([72, 74, 76, 77, 79, 77, 76, 74], 0, 1, 'R');
    const lhOff = run([48, 47, 45, 43, 41, 43, 45, 47], 0.5, 1, 'L');
    expect(one(passageFigures(piece([...rh, ...lhOff])), 'independence')).toHaveLength(1);
    const lhSame = run([48, 50, 52, 53, 55, 53, 52, 50], 0, 1, 'L');
    expect(one(passageFigures(piece([...rh, ...lhSame])), 'independence')).toHaveLength(0);
  });
  it('five-finger: a melody in one hand position (C–G) → five-finger (fingers); a scale and a broken chord are not', () => {
    const ode = run([64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64], 0, 1);
    expect(one(passageFigures(piece(ode)), 'five-finger')[0]).toMatchObject({ family: 'fingers', hand: 'R', key: 0 });
    expect(one(passageFigures(piece(run([...CMAJ, ...[...CMAJ].reverse()], 0, 0.5))), 'five-finger')).toHaveLength(0);
    expect(one(passageFigures(piece(run([60, 64, 67, 64, 60, 64, 67, 64, 60], 0, 0.5))), 'five-finger')).toHaveLength(0);
  });
  it('cross-rhythm: triplets against 8ths for 2 beats → cross-rhythm', () => {
    const r: N[] = [0, 1].flatMap((b) => [0, 1 / 3, 2 / 3].map((x, i) => [72 + i, b + x, 1 / 3, 'R'] as N));
    const l: N[] = [0, 1].flatMap((b) => [0, 0.5].map((x) => [48, b + x, 0.5, 'L'] as N));
    expect(one(passageFigures(piece([...r, ...l])), 'cross-rhythm')[0]).toMatchObject({ family: 'k-indep', hand: 'RL' });
  });
});

describe('passageFigures: spans, keys, repeats, guitar', () => {
  it('the local key: a G major scale reads as G; an A harmonic minor figure as A minor', () => {
    expect(localKey(run([67, 69, 71, 72, 74, 76, 78, 79], 0, 0.5).map(([midi, , dur]) => ({ midi, dur })))).toEqual({ key: 7, minor: false });
    expect(localKey(run([69, 71, 72, 74, 76, 77, 80, 81, 69, 72, 76, 69], 0, 0.5).map(([midi, , dur]) => ({ midi, dur })))).toEqual({ key: 9, minor: true });
    expect(one(passageFigures(piece(run([67, 69, 71, 72, 74, 76, 78, 79], 0, 0.5))), 'scales')[0].key).toBe(7);
  });
  it('the same figure in neighbouring bars is one span (≤ 8 bars); a gap of 2 bars splits it', () => {
    const up = (at: number) => run(CMAJ, at, 0.5);
    const joined = passageFigures(piece([...up(0), ...up(4)]));
    expect(one(joined, 'scales').map((f) => [f.from, f.to])).toEqual([[0, 1]]);
    const split = passageFigures(piece([...up(0), [60, 4, 8, 'R'], ...up(12)]));
    expect(one(split, 'scales').map((f) => [f.from, f.to])).toEqual([[0, 0], [3, 3]]);
    const long = passageFigures(piece(Array.from({ length: 12 }, (_, i) => up(i * 4)).flat()));
    for (const f of one(long, 'scales')) expect(f.to - f.from + 1).toBeLessThanOrEqual(8);
  });
  it('a repeated bar (same written bar played again) gives its figure once', () => {
    const p = piece([...run(CMAJ, 0, 0.5), ...run(CMAJ, 4, 0.5)]);
    p.bars[1].w = 0; // bar 2 is bar 1 played again
    expect(one(passageFigures(p), 'scales').map((f) => [f.from, f.to])).toEqual([[0, 0]]);
  });
  it('the target tempo moves the speed and the tier, never the figure', () => {
    const p = piece(run(CMAJ, 0, 0.25));
    const slow = one(passageFigures(p, { target: 60 }), 'scales')[0];
    const fast = one(passageFigures(p, { target: 132 }), 'scales')[0];
    expect(fast.nps).toBeGreaterThan(slow.nps);
    expect(fast.tier).toBeGreaterThanOrEqual(slow.tier);
  });
  it('guitar: scales and arpeggios on the guitar families and bench; piano-only figures are left out', () => {
    const fs = passageFigures(piece([...run(CMAJ, 0, 0.5), [36, 8, 1, 'L'], [52, 9, 1, 'L'], [36, 10, 1, 'L'], [52, 11, 1, 'L']]), { instrument: 'guitar' });
    expect(tags(fs)).toEqual(['scales']);
    expect(fs[0].family).toBe('g-scales');
    expect(fs[0].tier).toBe(rateTier(fs[0].nps, 'guitar'));
  });
  it('deterministic and empty-safe', () => {
    const p = piece([...run(CMAJ, 0, 0.5), ...run([48, 55, 52, 55, 48, 55, 52, 55], 0, 0.5, 'L')]);
    expect(passageFigures(p)).toEqual(passageFigures(p));
    expect(passageFigures({ ...p, notes: [] })).toEqual([]);
  });
});
