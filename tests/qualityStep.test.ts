// Owner 2026-12-23: the step up follows how clean the take was, from one function in every module. An ordinary clean take keeps its
// module's ordinary step, a very clean one (every note, tight in time, even) gets a bigger one, one that was only just clean a smaller
// one (docs/SPEC-CLIMB-SYNC.md §9.2b, docs/SPEC-TAKE-VERDICT.md §3). And evenness of touch: what is an arc, a pattern or an accent is
// intention; a note that breaks the line is not.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { climbFrom } from '../src/engine/drills/coach';
import { ladderUp } from '../src/engine/drills/ladder';
import { gradedUp } from '../src/engine/drills/keyCoach';
import { families, levelDrills } from '../src/engine/drills/plan';
import type { TakeMetrics } from '../src/engine/drills/types';
import { pieceNextBpm, pieceRunUpBpm } from '../src/engine/tempo/pieceTempo';
import { expectedStep, gradedShare, Q_MIN, Q_PLAIN_FROM, Q_PLAIN_TO, stepCap, takeQuality } from '../src/engine/tempo/step';
import { touchLine, type TouchNote } from '../src/engine/tempo/touchLine';

const SPEEDS = [1, 2, 3, 4, 5, 6, 8, 10];
describe('the one scale of a step', () => {
  it('ordinary: the ordinary step, whatever the speed; cleaner: more, up to the largest step; only just clean: half; never less for a cleaner take', () => {
    for (const nps of SPEEDS)
      for (const plain of [expectedStep(nps), 0.04]) {
        const cap = stepCap(nps);
        for (const q of [Q_PLAIN_FROM, 0.4, Q_PLAIN_TO]) expect(gradedShare(plain, cap, q)).toBeCloseTo(plain, 9);
        expect(gradedShare(plain, cap, 1)).toBeCloseTo(Math.max(plain, cap), 9);
        expect(gradedShare(plain, cap, Q_MIN)).toBeCloseTo(plain / 2, 9);
        let was = 0;
        for (let q = Q_MIN; q <= 1.0001; q += 0.01) {
          const s = gradedShare(plain, cap, q);
          expect(s).toBeGreaterThanOrEqual(was - 1e-12);
          was = s;
        }
      }
  });
  it('the same three takes step apart in the same order in drills, a list run, the key session and a piece', () => {
    const d = levelDrills(families('piano').find((f) => f.id === 'scales')!.levels[0], 'fifths-up')[0];
    const npb = 2;
    const at = 60;
    // every note right and even; an ordinary clean take; 95 % of the notes
    const take = (o: Partial<TakeMetrics>): TakeMetrics => ({ verdict: 'clean', bpm: at, nps: (at * npb) / 60, src: 'midi', accuracy: 1, wrong: 0, missing: 0, hesitations: 0, timingSD: 5, ...o }) as TakeMetrics;
    const three = [take({}), take({ accuracy: 0.97 }), take({ accuracy: 0.95 })];
    const q = three.map((m) => takeQuality(m, d));
    expect(q[0]).toBe(1);
    expect(q[1]).toBeGreaterThanOrEqual(Q_PLAIN_FROM);
    expect(q[1]).toBeLessThanOrEqual(Q_PLAIN_TO);
    expect(q[2]).toBeCloseTo(Q_MIN, 2);
    const modules: Record<string, number[]> = {
      drills: three.map((m) => climbFrom(at, m, d, 300)),
      'a list run': three.map((m) => ladderUp(at, m, at)),
      'the key session': q.map((x) => gradedUp((at * npb) / 60, npb, x, {})),
      'a piece': q.map((x) => pieceNextBpm(at, pieceRunUpBpm(at), npb, x, 120).bpm),
    };
    for (const [name, [very, plain, just]] of Object.entries(modules)) {
      expect(very, name).toBeGreaterThan(plain);
      expect(plain, name).toBeGreaterThanOrEqual(just);
    }
    expect(modules['a piece'][1]).toBe(pieceRunUpBpm(at));
    expect(modules['a piece'][2]).toBeLessThan(modules['a piece'][1]);
    expect(modules.drills[1]).toBeGreaterThan(modules.drills[2]);
  });
  it('a clean take with a note left out, a key added or a note at the wrong moment steps less than a perfect one, like a wrong key', () => {
    const d = levelDrills(families('piano').find((f) => f.id === 'scales')!.levels[0], 'fifths-up')[0];
    const err = (kind: 'replaced' | 'missing' | 'added' | 'time') => ({ n: 2, of: 60, share: 1 - 2 / 60, list: [{ kind, beat: 1 }, { kind, beat: 3 }], brushes: [] });
    const take = (o: Partial<TakeMetrics>) => ({ verdict: 'clean', bpm: 60, nps: 2, src: 'midi', accuracy: 1, hesitations: 0, timingSD: 5, ...o }) as TakeMetrics;
    const perfect = takeQuality(take({ errors: { ...err('replaced'), n: 0, share: 1, list: [] } }), d);
    const qs = (['replaced', 'missing', 'added', 'time'] as const).map((k) => takeQuality(take({ errors: err(k), accuracy: 1 - 2 / 60 }), d));
    expect(perfect).toBe(1);
    for (const q of qs) expect([q, q < 1]).toEqual([qs[0], true]);
  });
  it('a piece: at least one mark, never past its limit', () => {
    expect(pieceNextBpm(58, 60, 4, 1, 60)).toEqual({ bpm: 60, big: false });
    expect(pieceNextBpm(34, 35, 4, 0.15, 60).bpm).toBe(35);
    expect(pieceNextBpm(34, 35, 4, 1, 60)).toEqual({ bpm: 37, big: true });
    // (never over three ordinary steps)
    for (let b = 30; b <= 200; b += 5) expect(pieceNextBpm(b, pieceRunUpBpm(b), 4, 1, 999).bpm).toBeLessThanOrEqual(Math.ceil(b + 3 * (pieceRunUpBpm(b) - b)));
    expect(pieceNextBpm(34, 35, 4, undefined, 60)).toEqual({ bpm: 35, big: false });
  });
});

describe('evenness of touch: the line of a hand', () => {
  const line = (vel: (i: number) => number, n = 32, o: (i: number) => Partial<TouchNote> = () => ({})): TouchNote[] => Array.from({ length: n }, (_, i) => ({ beat: i / 4, pitch: 60 + (i % 8), hand: 'R' as const, vel: vel(i), ...o(i) }));
  it('an arc, a crescendo, an accent every bar and a marked accent are intention', () => {
    for (const [name, notes] of [
      ['an arc', line((i) => 60 + 30 * Math.sin((Math.PI * i) / 31))],
      ['a crescendo', line((i) => 40 + 1.8 * i)],
      ['an accent every bar', line((i) => (i % 16 === 0 ? 92 : 64), 80)],
      ['a marked accent', line((i) => (i === 13 ? 100 : 64), 32, (i) => (i === 13 ? { marked: true } : {}))],
    ] as const) {
      const r = touchLine(notes, 4)!;
      expect(r.out, name).toEqual([]);
      expect(r.dev, name).toBeLessThan(5);
    }
  });
  it('one note that drops out or sticks out breaks the line, and is named', () => {
    expect(touchLine(line((i) => (i === 13 ? 30 : 66)), 4)!.out).toEqual([13]);
    expect(touchLine(line((i) => (i === 18 ? 100 : 66)), 4)!.out).toEqual([18]);
  });
  it('a line too short to have one is not read', () => expect(touchLine(line(() => 64, 5), 4)).toBeNull());
});
