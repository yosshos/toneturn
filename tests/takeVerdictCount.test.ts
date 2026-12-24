// SPEC-TAKE-VERDICT §1–§2, §5 (owner 2026-12-23): the count itself (each kind and its place), the words, what is no error,
// what stays a measure of its own, and the exercises whose unit is a decision.
import { describe, expect, it } from 'vitest';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { generate } from '../src/engine/drills/generate';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { decisionShare, errorsAllowed, verdictOf } from '../src/engine/verdict/bar';
import { countErrors, type CountKey, type CountNote } from '../src/engine/verdict/count';
import { errorSay } from '../src/engine/verdict/say';
import { rightShareOf } from '../src/engine/verdict/take';
import { drillOf, faulty, lineNotes, perfect } from './takeVerdictSweep.test';

const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const say = { name: (m: number) => NAMES[m % 12], where: (b: number) => ({ en: `bar ${Math.floor(b / 4) + 1}`, he: `תיבה ${Math.floor(b / 4) + 1}` }) };
const n = (beat: number, pitch: number, o: Partial<CountNote> = {}): CountNote => ({ beat, pitch, hand: 'R', ok: true, played: { pitch, on: beat * 500, vel: 70 }, ...o });
const gone = (beat: number, pitch: number, hand = 'R'): CountNote => ({ beat, pitch, hand, ok: false, played: null });
const k = (beat: number, pitch: number, vel = 70): CountKey => ({ beat, pitch, on: beat * 500, vel });
const kinds = (xs: CountNote[], ks: CountKey[]) => countErrors(xs, ks).list.map((e) => e.kind);

describe('the count: each kind once, by its place', () => {
  it('replaced, missing, added, late, corrected; the words name the kind and the place', () => {
    const notes = [n(0, 60), gone(1, 62), n(2, 64), gone(3, 65), n(4, 67, { late: 180, played: { pitch: 67, on: 2180, vel: 70 } }), n(5, 69), n(6, 71, { late: 130, played: { pitch: 71, on: 3130, vel: 70 } }), n(7, 72)];
    const e = countErrors(notes, [k(1, 61), k(6, 70), k(7.05, 79)]);
    expect(e.list.map((x) => x.kind)).toEqual(['replaced', 'missing', 'time', 'corrected', 'added']);
    expect([e.n, e.of, e.share]).toEqual([5, 8, 1 - 5 / 8]);
    expect(e.list.map((x) => errorSay(x, say).en)).toEqual(['D♭ instead of D, bar 1', 'F missing, bar 1', 'G late, bar 2', 'B♭ before B, bar 2', 'an extra G, bar 2']);
    expect(errorSay(e.list[0], say).he).toBe('⁨D♭⁩ במקום ⁨D⁩, תיבה 1');
    // each name in an isolate of its own, never a list in one
    for (const x of e.list) expect(errorSay(x, say).he).not.toMatch(/⁨[^⁩]*[,;][^⁩]*⁩/);
  });
  it('a key is never counted twice, and a note never pairs with two', () => {
    expect(kinds([n(0, 60), gone(1, 62), n(2, 64)], [k(1, 61), k(1.1, 63)])).toEqual(['replaced', 'added']);
    expect(kinds([n(0, 60), gone(1, 62), gone(1, 65), n(2, 64)], [k(1, 61)])).toEqual(['replaced', 'missing']);
  });
  it('a unison both hands write is one key: one error', () => {
    expect(kinds([n(0, 60), { ...gone(1, 62) }, { ...gone(1, 62, 'L') }, n(2, 64)], [])).toEqual(['missing']);
  });
  it('a soft brush is no error only when it is very soft, a step away and beside a right note', () => {
    const line = [n(0, 60), n(1, 62), n(2, 64)];
    expect(countErrors(line, [k(1.02, 61, 12)])).toMatchObject({ n: 0, brushes: [0] });
    expect(kinds(line, [k(1.02, 61, 40)])).toEqual(['added']); // not soft
    expect(kinds(line, [k(1.02, 66, 12)])).toEqual(['added']); // not a neighbour
    expect(kinds(line, [k(1.5, 61, 12)])).toEqual(['added']); // beside nothing
  });
});

describe('what is a measure of its own', () => {
  it('a stop moves everything after it: a stop, never clean; one note late is an error and no stop', () => {
    const ns = lineNotes(57);
    const stop = perfect(ns).map((p, i) => (i >= 54 ? { ...p, on: p.on + 300, off: p.off! + 300 } : p));
    const m = analyzeTake(drillOf(ns), 80, stop);
    expect(m.hesitations).toBe(1);
    expect(m.verdict).not.toBe('clean');
    const one = analyzeTake(drillOf(ns), 80, faulty(ns, '0.4 beat late'));
    expect([one.hesitations, one.errors!.n, one.verdict]).toEqual([0, 1, 'clean']);
  });
  it('a loose take is named by its timing and the limit, not by one of its notes', () => {
    const ns = lineNotes(40);
    const m = analyzeTake(drillOf(ns), 80, perfect(ns).map((p, i) => ({ ...p, on: p.on + [110, -100, 90, -120, 20][i % 5] })));
    expect(m.verdict).toBe('not');
    expect(missWhy(m).en).toMatch(/^Timing unsteady, by about \d+ ms; aim under \d+ ms$/);
    expect(m.worst).toBeGreaterThan(1.5); // the tempo's drop still reads how loose it was
  });
});

describe('the line and the data for the step', () => {
  it('how many, how many are allowed, the first by kind and place; short lines say the count alone', () => {
    const ns = lineNotes(40);
    const m = analyzeTake(drillOf(ns, { keySig: 'C' } as Partial<Drill>), 80, faulty(ns, 'another key', 3));
    expect(missWhy(m).en).toMatch(/^3 errors, 2 allowed: \S+ instead of \S+, bar 2$/);
    expect(m.errors!.list).toHaveLength(3);
    const s = analyzeTake(drillOf(lineNotes(12)), 80, faulty(lineNotes(12), 'left out'));
    expect(missWhy(s).en).toMatch(/^1 error: \S+ missing, bar 1$/);
    expect(missWhy(s).aim!.en).toBe('no errors');
  });
  it('rightShareOf: the share the quality of the step reads (quality-step-2 rightShare calls it)', () => {
    const ns = lineNotes(57);
    expect(rightShareOf(analyzeTake(drillOf(ns), 80, faulty(ns, 'another key', 2)))).toBeCloseTo(1 - 2 / 57, 9);
    expect(rightShareOf({ errors: countErrors([], []) })).toBeNull();
    expect(rightShareOf({ accuracy: 0.97 })).toBe(0.97);
  });
});

describe('§5 the unit is a decision: the same bar, of the decisions', () => {
  it('with 4 to 8 of them that means all; from 20 one may miss; one too many is one error', () => {
    for (const of of [4, 6, 8, 19]) expect([of, verdictOf({ right: decisionShare(of, of) }), verdictOf({ right: decisionShare(of - 1, of) }) === 'clean']).toEqual([of, 'clean', false]);
    expect(verdictOf({ right: decisionShare(19, 20) })).toBe('clean');
    expect(verdictOf({ right: decisionShare(8, 8, 1) })).not.toBe('clean');
  });
});

describe('voice leading: note by note, on the same bar (§5: no exception)', () => {
  const d = generate({ family: 'k-vl', kind: 'vl-triads', key: 0, hands: 'R', option: 0 } as never);
  const bpm = d.startBpm;
  const model = (): PlayedNote[] => d.notes.map((x) => ({ pitch: x.pitch, on: expTimeMs(d, x.beat, bpm), off: expTimeMs(d, x.beat + x.dur, bpm) - 40, vel: 70 }));
  it('the written path is clean; one wrong key is one error of all its notes', () => {
    const ok = analyzeTake(d, bpm, model());
    expect([ok.verdict, ok.errors!.n, ok.errors!.of]).toEqual(['clean', 0, d.notes.length]);
    const i = 1;
    const bad = analyzeTake(d, bpm, model().map((p, j) => (j === i ? { ...p, pitch: p.pitch + 1 } : p)));
    expect(bad.errors!.n).toBe(1);
    expect(bad.accuracy).toBeCloseTo(1 - 1 / d.notes.length, 9);
    if (errorsAllowed(d.notes.length) < 1) expect(bad.verdict).not.toBe('clean');
    const less = analyzeTake(d, bpm, model().filter((_, j) => j !== i));
    expect(less.errors!.n).toBe(1);
  });
});
