// Readable quantising of an improvisation take (owner 2026-12-21, SPEC-IMPROV-FOLD §15): ten crafted takes, each written as
// a plain rhythm — a steady lay-back or push taken off, swing and straight per phrase with a mark where the feel changes,
// legato without rests, grace notes on their main note (never a cluster, never red), a 16th run and a real triplet. Display
// only: the grade reads the raw times.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { STAGES } from '../src/engine/improv/stageLadder';
import { classifyNotes, type StageGoal } from '../src/engine/improv/stageMeasure';
import { quantiseTake, transcriptOf } from '../src/engine/improv/transcript';
import { graceTargets } from '../src/engine/improv/graces';
import type { DrillSpec } from '../src/engine/drills/types';
import { RULE_CARDS, bopGraces, cardKept, checkCard } from '../src/engine/ruleCards';
import { constraintsFor } from '../src/engine/drills/variationAxes';
import { ruleExample } from '../src/engine/improv/ruleExample';
import { playingProfile } from '../src/engine/improv/profile';

// the takes and their builders are shared with the dev gallery (#/dev/improvtx?v=takes)
import { TX_BPM as BPM, TX_TAKES, eighths, jit, msB as ms, R } from '../src/ui/dev/txTakes';
const onGrid = (xs: number[], u: number) => xs.every((x) => Math.abs(x / u - Math.round(x / u)) < 1e-6);
/** Plain: every onset on the eighth grid, no triplet, every length a whole number of eighths. */
function plainEighths(q: { start: number; dur: number; trip?: true }[]) {
  expect(onGrid(q.map((x) => x.start), 0.5)).toBe(true);
  expect(onGrid(q.map((x) => x.dur), 0.5)).toBe(true);
  expect(q.some((x) => x.trip)).toBe(false);
}

const i4c = STAGES.findIndex((s) => s.code === '4c');
const g0: StageGoal = generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i4c, key: 0, tempo: 132 } as DrillSpec).goal.stage!;
const strict: StageGoal = { ...g0, constraints: [{ id: 'pool-ct', card: 'chord-tones' }] } as StageGoal;

describe('ten crafted takes are written plainly', () => {
  it('1. laid back 60–80 ms: the lay-back is taken off, the line is written on the beat', () => {
    for (const late of [60, 70, 80]) {
      const ns = eighths(0, 8, { ratio: 0.64, late });
      const t = quantiseTake(ns, { swing: true, bpm: BPM });
      expect(t.offset).toBeGreaterThan(ms(late) - 0.04);
      expect(t.offset).toBeLessThan(ms(late) + 0.04);
      plainEighths(t.q);
      expect(t.q.map((x) => x.start)).toEqual(ns.map((_, k) => k / 2));
      expect(t.q[0].start).toBe(0); // the first note on beat 1, never moved by the correction
      expect(t.feel).toEqual([]);
    }
  });
  it('2. rushing (50 ms ahead, straight, the take starts on beat 2): written on the beat, not an eighth early', () => {
    const ns = eighths(1, 8, { late: -50 });
    const t = quantiseTake(ns, { swing: false, bpm: BPM });
    expect(t.offset).toBeLessThan(0);
    plainEighths(t.q);
    expect(t.q.map((x) => x.start)).toEqual(ns.map((_, k) => 1 + k / 2));
    expect(t.q[0].start).toBe(1); // starts on beat 2 as played (the caption says so), not moved a beat by the rush correction
  });
  it('3. swing → straight → swing: all eighths straight, a mark at each change, none at the start (the band swings)', () => {
    const a = eighths(0, 8, { ratio: 0.66 });
    const b = eighths(10, 8, { ratio: 0.5 });
    const c = eighths(20, 8, { ratio: 0.66 });
    const t = quantiseTake([...a, ...b, ...c], { swing: true, bpm: BPM });
    plainEighths(t.q);
    expect(t.feel).toEqual([
      { beat: 10, feel: 'straight' },
      { beat: 20, feel: 'swing' },
    ]);
    expect(t.swung).toBe(true);
    // over a straight band, the swung phrase gets the mark
    expect(quantiseTake(a, { swing: false, bpm: BPM }).feel).toEqual([{ beat: 0, feel: 'swing' }]);
  });
  it('4. loose swing (0.56–0.64): plain eighths, read as swing (no flicker, no triplets)', () => {
    const ns = eighths(0, 8, { ratio: (k) => [0.56, 0.64, 0.6, 0.58, 0.62][k % 5] });
    const t = quantiseTake(ns, { swing: true, bpm: BPM });
    plainEighths(t.q);
    expect(t.feel).toEqual([]);
    expect(quantiseTake(ns, { swing: false, bpm: BPM }).feel).toEqual([{ beat: 0, feel: 'swing' }]);
  });
  it('5. legato and staccato eighths: both plain eighths, no rests between the notes', () => {
    for (const dur of [0.46, 0.2]) {
      const t = quantiseTake(eighths(0, 4, { dur }), { swing: false, bpm: BPM });
      plainEighths(t.q);
      expect(t.q.slice(0, -1).every((x) => x.dur === 0.5)).toBe(true);
    }
    // a held half note stays a half note (no rests inside it)
    const held = quantiseTake([R(0, 64, 1.9), R(2, 65)], { swing: false, bpm: BPM });
    expect(held.q[0].dur).toBe(2);
  });
  it('6. a single grace a half step below: drawn small on its main note (slashed), never a cluster or a note of its own', () => {
    const line = [R(0, 62), R(0.5, 65), R(1 - ms(45), 68, ms(35)), R(1, 69), R(1.5, 72), R(2, 74, 1.4)];
    expect(graceTargets(line, BPM)).toEqual([-1, -1, 3, -1, -1, -1]);
    const t = transcriptOf(g0, classifyNotes(g0, line), { meter: 4, key: { fifths: 0, minor: false }, mode: 'graded', bpm: BPM });
    expect(t.piece.notes.map((n) => n.midi)).toEqual([62, 65, 69, 72, 74]);
    expect(t.piece.notes[2].graces).toEqual([{ pitch: 68, slash: true }]);
    expect(t.piece.notes[2].start).toBe(1);
    expect(t.graces).toBe(1);
    expect(t.counts.notes).toBe(5);
  });
  it('7. a double grace: two short notes before the main note, both on it, unslashed', () => {
    const line = [R(0, 60), R(1 - ms(90), 62, ms(35)), R(1 - ms(45), 63, ms(35)), R(1, 64, 0.9), R(2, 67)];
    const t = transcriptOf(g0, classifyNotes(g0, line), { meter: 4, key: { fifths: 0, minor: false }, mode: 'graded', bpm: BPM });
    expect(t.piece.notes.map((n) => n.midi)).toEqual([60, 64, 67]);
    expect(t.piece.notes[1].graces).toEqual([{ pitch: 62 }, { pitch: 63 }]);
    expect(t.piece.notes[1].start).toBe(1);
  });
  it('8. a grace on a strong beat, outside the rules: the main note keeps the beat and its colour; the grace is never red', () => {
    // over Dm7 (chord tones only): C♯ crushed into D on beat 3
    const line = [R(0, 65), R(1, 69), R(2 - ms(40), 61, ms(30)), R(2, 62, 0.9), R(3, 65)];
    const cap = classifyNotes(strict, line);
    expect(cap[2].rule).toBe('out'); // the grade itself is unchanged (raw notes)
    const t = transcriptOf(strict, cap, { meter: 4, key: { fifths: 0, minor: false }, mode: 'graded', bpm: BPM });
    expect(t.piece.notes.map((n) => [n.midi, n.start])).toEqual([
      [65, 0],
      [69, 1],
      [62, 2],
      [65, 3],
    ]);
    expect(t.colour).toEqual(['in', 'in', 'in', 'in']);
    expect(t.why).toEqual([]);
    expect(t.outBars).toEqual([]);
  });
  it('9. a 16th run (staccato or legato): written as 16ths, never read as graces', () => {
    for (const dur of [0.1, 0.22]) {
      const ns = Array.from({ length: 8 }, (_, k) => R(k / 4 + jit(k, 5), 60 + k, dur));
      expect(graceTargets(ns, BPM).every((x) => x < 0)).toBe(true);
      const t = quantiseTake(ns, { swing: false, bpm: BPM });
      expect(t.q.map((x) => x.start)).toEqual(ns.map((_, k) => k / 4));
      expect(t.q.slice(0, -1).every((x) => x.dur === 0.25)).toBe(true);
      expect(t.q.some((x) => x.trip)).toBe(false);
    }
  });
  it('10. a triplet among swung eighths: the triplet is a triplet, the eighths stay eighths', () => {
    const ns = [...eighths(0, 2, { ratio: 0.64 }), R(2 + jit(1), 60), R(2 + 1 / 3 + jit(2), 62), R(2 + 2 / 3 + jit(3), 64), ...eighths(3, 2, { ratio: 0.64 })];
    const t = quantiseTake(ns, { swing: true, bpm: BPM });
    expect(t.q.slice(4, 7).every((x) => x.trip)).toBe(true);
    expect(t.q.slice(4, 7).map((x) => Math.round(x.start * 1000) / 1000)).toEqual([2, 2.333, 2.667]);
    plainEighths([...t.q.slice(0, 4), ...t.q.slice(7)]);
  });
});

describe('every gallery take', () => {
  it('is written on a plain grid, with no cluster of a 2nd and no red note', () => {
    for (const tk of TX_TAKES) {
      const g = tk.strict ? strict : { ...g0, feel: tk.swing ? ('swing' as const) : ('straight' as const) };
      const t = transcriptOf(g, classifyNotes(g, tk.notes), { meter: 4, key: { fifths: 0, minor: false }, mode: tk.strict ? 'graded' : 'open', bpm: BPM });
      for (const n of t.piece.notes) expect(onGrid([n.start], 0.25) || Math.abs(n.start * 3 - Math.round(n.start * 3)) < 1e-4, `${tk.id} ${n.start}`).toBe(true);
      const at = new Map<number, number[]>();
      for (const n of t.piece.notes) at.set(n.start, [...(at.get(n.start) ?? []), n.midi]);
      for (const ms2 of at.values()) expect(ms2.some((m) => ms2.some((x) => Math.abs(x - m) === 1 || Math.abs(x - m) === 2)), tk.id).toBe(false);
      expect(t.colour.includes('out'), tk.id).toBe(false);
    }
  });
});

describe('the feel never flickers', () => {
  it('a straight phrase under two beats prints no mark', () => {
    const t = quantiseTake([...eighths(0, 4, { ratio: 0.66 }), ...eighths(6, 1, { ratio: 0.5 }), ...eighths(9, 4, { ratio: 0.66 })], { swing: true, bpm: BPM });
    expect(t.feel).toEqual([]);
  });
});

describe('ornament rules (SPEC-IMPROV-FOLD §15.4)', () => {
  // G7 for two bars (a dominant), ♩100
  const spans = [{ at: 0, beats: 8, root: 7, iv: [0, 4, 7, 10] }];
  const ctx = (notes: { beat: number; dur: number; midi: number }[]) => ({ notes, spans, meter: 4, bpm: 100 });
  const crushed = (b: number) => [
    { beat: b - 0.06, dur: 0.04, midi: 70 },
    { beat: b, dur: 0.9, midi: 71 },
  ];
  it('the blue third crushed into the 3rd over a dominant is kept; played as two eighths it is an attempt not kept', () => {
    expect(checkCard('blue-crush', ctx([...crushed(1), ...crushed(5)]))).toMatchObject({ ok: 2, total: 2 });
    const slow = [
      { beat: 1, dur: 0.45, midi: 70 },
      { beat: 1.5, dur: 0.45, midi: 71 },
    ];
    expect(checkCard('blue-crush', ctx([...slow, ...crushed(5)]))).toMatchObject({ ok: 1, total: 2 });
    // no minor 3rd at all: nothing to judge (never a zero)
    expect(checkCard('blue-crush', ctx([{ beat: 0, dur: 1, midi: 71 }])).total).toBe(0);
  });
  it('opens on the blues stages from L2 only, and its example passes its own checker', () => {
    const blues = STAGES.findIndex((s) => s.code === '2a');
    const gb = generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: blues, key: 0, tempo: 100 } as DrillSpec).goal.stage!;
    expect(constraintsFor(gb, { harris: false, acquired: true }).some((c) => c.id === 'orn-blue')).toBe(true);
    expect(constraintsFor(g0, { harris: false, acquired: true }).some((c) => c.id === 'orn-blue')).toBe(false);
    expect(constraintsFor({ ...gb, level: 1 }, { harris: false, acquired: true }).some((c) => c.id === 'orn-blue')).toBe(false);
    for (const key of [0, 5, 10]) {
      const ex = ruleExample('blue-crush', key)!;
      expect(ex).not.toBeNull();
      expect(cardKept('blue-crush', checkCard('blue-crush', { notes: ex.notes, spans: ex.spans, meter: 4, bpm: ex.bpm }))).toBe(true);
      expect(graceTargets(ex.notes, ex.bpm).some((x) => x >= 0)).toBe(true);
    }
  });
  it('the bebop grace is detected (a chromatic grace from below into a chord tone on beat 1 or 3), with no card yet', () => {
    const ns = [...crushed(0).map((n) => ({ ...n, midi: n.midi - 1 + 0 })), { beat: 1 - 0.06, dur: 0.04, midi: 73 }, { beat: 1, dur: 0.9, midi: 74 }];
    // G7: F♯ crushed into G (root) on beat 1 is kept; C♯ into D (5th) on beat 2 is not a strong beat
    const hits = bopGraces(ctx([{ beat: -0.06, dur: 0.04, midi: 66 }, { beat: 0, dur: 0.9, midi: 67 }, ...ns.slice(2)]));
    expect(hits.map((h) => h.ok)).toEqual([true, false]);
    expect(RULE_CARDS['bop-grace']).toBeUndefined();
  });
  it('ornament use joins the playing profile (a stat only)', () => {
    const line = [R(0, 62), R(0.5, 65), R(1 - ms(45), 68, ms(35)), R(1, 69), R(1.5, 72), R(2, 74, 1.4)];
    const pf = playingProfile({ strong: { ok: 1, of: 1 } }, classifyNotes(g0, line), BPM)!;
    expect(pf.orn).toBe(0.2);
    expect(pf.range).toBe(12);
  });
});
