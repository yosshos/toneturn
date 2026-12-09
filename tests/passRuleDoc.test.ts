// Owner 2026-12-09 (final): an item passes on RECORD_MIN (3) independent checks — a rested start ≥ INDEP.quietH, ≥
// INDEP.gapH after the last independent check, in its own session; RECORD_PAIR clean in a row; ≥ RECORD_SHARE of the record
// clean; the target's own session never counts. This file changes nothing in the app: it pins the documentation — "a
// learner who plays clean every day passes on day RECORD_MIN" (day 0 = the session the target was first reached in).
import { describe, expect, it } from 'vitest';
import { applyTake, itemPass, newItem, RECORD_MIN, RECORD_PAIR, RECORD_SHARE } from '../src/engine/drills/ladder';
import { INDEP, SESSION_MIN_TAKES } from '../src/engine/measureSession';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';

const T = 100;
const START = 60;
const metrics = (clean: boolean, bpm: number): TakeMetrics =>
  ({ verdict: clean ? 'clean' : 'not', bpm, nps: (bpm * 4) / 60, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: 0.05, handsMean: 0, handsAbs: 0, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: [], why: { en: '', he: '' } }) as unknown as TakeMetrics;
const fresh = (): ItemState => ({ ...newItem({ itemId: 'scales:scale:0:RL:major:o2', spec: { family: 'scales', key: 0, hands: 'RL' }, startBpm: START } as never), key: 0 });
/** Day `d` at 18:00 + `m` minutes: one practice session a day, a rested start (24 h ≥ INDEP.quietH and ≥ INDEP.gapH). */
const at = (d: number, m = 0) => new Date(Date.UTC(2026, 10, 20, 18) + d * 86_400_000 + m * 60_000).toISOString();
function take(s: ItemState, when: string, bpm: number, clean = true, first = false): ItemState {
  return applyTake(s, metrics(clean, bpm), bpm, when, undefined, { targetBpm: T, coldOk: true, ...(first ? { measure: true } : {}) }).state;
}
/** Day 0: a climb from the start tempo that first reaches the target in this session (its last takes at the target). */
function day0(): ItemState {
  let s = fresh();
  [START, 80, 90, T, T, T].forEach((b, i) => (s = take(s, at(0, i), b)));
  return s;
}
/** Day d ≥ 1: the day's first take (the measuring take / independent check) at the target, `clean` or not, then
 *  clean working takes to fill a counting session (SESSION_MIN_TAKES). */
function day(s: ItemState, d: number, clean = true): ItemState {
  let x = take(s, at(d), T, clean, true);
  for (let i = 1; i < SESSION_MIN_TAKES; i++) x = take(x, at(d, i), T);
  return x;
}

describe('the pass rule as documented (owner 2026-12-09: 3 checks)', () => {
  it('the rule constants', () => {
    // the owner's numbers; tests elsewhere derive from the constants, so changing one is a one-line change here
    expect({ RECORD_MIN, RECORD_PAIR, RECORD_SHARE, ...INDEP }).toEqual({ RECORD_MIN: 3, RECORD_PAIR: 2, RECORD_SHARE: 2 / 3, quietH: 8, gapH: 20 });
    // a daily session is a rested start and an independent check
    expect(24).toBeGreaterThanOrEqual(Math.max(INDEP.quietH, INDEP.gapH));
  });
  it('a clean daily learner passes exactly on day RECORD_MIN (day 0 = the target\'s own session, which never counts)', () => {
    let s = day0();
    expect(itemPass(s, START, T).target, 'day 0').toBe(false);
    let passDay = -1;
    for (let d = 1; d <= RECORD_MIN + 2 && passDay < 0; d++) {
      s = day(s, d);
      if (itemPass(s, START, T).target) passDay = d;
    }
    expect(passDay).toBe(RECORD_MIN);
    expect(itemPass(s, START, T).by).toBe('normal');
  });
  it('a missed first check: the pass waits for the clean pair, RECORD_MIN checks and the share', () => {
    // with 3: miss, clean, clean passes on day 3 (2/3 clean); the expected day from the constants alone
    let expected = RECORD_PAIR + 1;
    while (expected < RECORD_MIN || (expected - 1) / expected < RECORD_SHARE - 1e-9) expected++;
    let s = day(day0(), 1, false);
    let passDay = -1;
    for (let d = 2; d <= RECORD_MIN + 4 && passDay < 0; d++) {
      s = day(s, d);
      if (itemPass(s, START, T).target) passDay = d;
    }
    expect(passDay).toBe(expected);
  });
});
