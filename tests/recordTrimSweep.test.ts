// Coordinator 2026-12-09: the item's capped logs (the cold record's 60 checks, the take log's 300 takes) must never change
// a pass result for a heavy user — no pass appears because old checks were dropped, none disappears because the check
// it was decided at was dropped. A learner with 3 sessions a day for 40 days (random clean / missed checks) is played
// through the app's applyTake (which trims); after every take its itemPass equals the same item with every check and
// every take kept (the reference).
import { describe, expect, it } from 'vitest';
import { applyTake, itemPass, newItem } from '../src/engine/drills/ladder';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';

const T = 100;
const H = (h: number) => new Date(Date.UTC(2026, 10, 1, 0) + h * 3_600_000).toISOString();
const metrics = (clean: boolean, bpm: number): TakeMetrics =>
  ({ verdict: clean ? 'clean' : 'not', bpm, nps: (bpm * 4) / 60, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: 0.05, handsMean: 0, handsAbs: 0, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: [], why: { en: '', he: '' } }) as unknown as TakeMetrics;
const fresh = (): ItemState => ({ ...newItem({ itemId: 'scales:scale:0:RL:major:o2', spec: { family: 'scales', key: 0, hands: 'RL' }, startBpm: 60 } as never), key: 0 });

/** Appends the entries `next` has that `acc` lacks (by time): the reference keeps everything the capped state drops. */
const grow = <X extends { at: string }>(acc: X[], next: X[] | undefined): X[] => {
  const seen = new Set(acc.map((x) => x.at));
  return [...acc, ...(next ?? []).filter((x) => !seen.has(x.at))];
};

describe('the capped logs never change a pass result', () => {
  it('3 sessions a day, 40 days, 30 learners (p 0.35–0.65 per check): trimmed and full agree after every take', () => {
    let trimmedOnce = 0;
    let passes = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const rng = mulberry32(seed);
      const p = 0.35 + 0.3 * rng();
      let st = fresh();
      let cold: NonNullable<ItemState['cold']> = [];
      let checks: NonNullable<ItemState['checks']> = [];
      let takes: NonNullable<ItemState['takeLog']> = [];
      let passed = false;
      for (let day = 0; day < 40 && !passed; day++)
        for (let si = 0; si < 3 && !passed; si++) {
          const h0 = day * 24 + 7 + si * 3 + rng() * 2;
          const dayForm = rng() < p;
          for (let k = 0; k < 4; k++) {
            const clean = k === 0 ? dayForm : rng() < 0.85;
            st = applyTake(st, metrics(clean, T), T, H(h0 + k / 30), undefined, { targetBpm: T, coldOk: true, ...(k === 0 ? { measure: true } : {}) }).state;
            cold = grow(cold, st.cold);
            checks = grow(checks, st.checks);
            takes = grow(takes, st.takeLog);
            const full = { ...st, cold, checks, takeLog: takes } as ItemState;
            const a = itemPass(st, 60, T).target;
            const b = itemPass(full, 60, T).target;
            if ((st.cold?.length ?? 0) < cold.length || (st.takeLog?.length ?? 0) < takes.length) trimmedOnce++;
            expect(a, `seed ${seed} day ${day} session ${si} take ${k}: trimmed ${a}, full ${b}`).toBe(b);
            if (b) passed = true;
          }
        }
      if (passed) passes++;
    }
    // the cap was at work, and the learners pass and fail
    expect(trimmedOnce).toBeGreaterThan(100);
    expect(passes).toBeGreaterThan(0);
    expect(passes).toBeLessThan(30);
  }, 120_000);
});
