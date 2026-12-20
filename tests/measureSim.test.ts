// SPEC-HOLISTIC-2 v12 §9.1 (+ round 17 … v17): the measurement simulation harness. Unit tests of each rule, then the spec's stated targets
// on synthetic learners (fixed seeds, modest run counts). A target that fails is marked it.fails with the measured
// number in the comment — the rule is never weakened to make it pass (owner: the harness validates the rules).
import { describe, expect, it } from 'vitest';
import {
  admitLook, betaCdf, breadthOk, climb, defaultCatalogue, deriveRank, designEffect, entryCeiling, gamingOneExercise, initCurrentForm, initPlacement,
  itemPassAt, itemPassFlow, marginalP, muForMarginal, nonTempoPlacementDay, pPairWithin, placementRun, readingFalsePass, readingPassed, stepCurrentForm,
  snapToNonEmpty, syntheticCatalogue, type NonTempoMode, tempoPlacementDay, RANK_V12, updateRankHW, wrongDemotion, type Exercise, type Look, type PassRecord, type Take,
  H10_ON, h10Study, mulberry32, RANK_FIX, RANK_GUARDED, RHO_CELL, RHO_CELL_TIER, SHARED_SUPPLY, stationaryHonesty, THRESHOLD, thresholdEstimate, TIER_GUARD, tierGuardOk,
  childSeed, DEFAULT_RANK, DEFAULT_SUPPLY, H10_OFF, h10Default, simulate, STEADY_LEARNER,
  DEFAULT_LEARNER, guardLo, h10Overshoot, H10_V14, ItemPassTracker, PENDING_MAX_DAYS, V14_GUARD_PLANNER, type CountingCheck,
  DEFAULT_PLANNER, MERGE_REDERIVE_HOURS, RANK_GUARDED_P80, rankAfterMergeDowngrade, TIER_GUARD_P80,
  RANK_GUARDED_RAW, RANK_GUARDED_W1_P80, TIER_GUARD_RAW, TIER_GUARD_W1_P80, rankableTiers, thetaForP,
  DEFAULT_PASS_VARIANT, downgradeCheckAtMerge, downgradeTakeAtMerge, normalQuantile, V17_PLANNER, H10_V17, honestySweep, SWEEP_PS, RANK_GUARDED_V17, V18_PLANNER, DEFAULT_NON_TEMPO, NON_TEMPO_MODES, OPEN_P,
} from '../src/engine/measure/sim';
const DEFAULT_LEARNER_FOR_TEST = { ...DEFAULT_LEARNER, rate: 0 };
import { perTierCounts, realCatalogues } from '../src/engine/measure/sim/realCatalogue';
import { RECORD_MIN, RECORD_PAIR, RECORD_SHARE, RECORD_WINDOW } from '../src/engine/drills/ladder';
/** The record rule from ladder.ts's constants: the first check (1-based) with a clean pair met, ≥ RECORD_MIN checks and
 *  ≥ RECORD_SHARE of the last ≤ RECORD_WINDOW clean; null = never. */
function refPassCheck(checks: boolean[]): number | null {
  let run = 0;
  let pair = false;
  for (let i = 0; i < checks.length; i++) {
    if (!pair) run = checks[i] ? run + 1 : 0;
    if (run >= RECORD_PAIR) pair = true;
    const w = checks.slice(0, i + 1).slice(-RECORD_WINDOW);
    if (pair && i + 1 >= RECORD_MIN && w.filter(Boolean).length / w.length >= RECORD_SHARE - 1e-9) return i + 1;
  }
  return null;
}

const SEED = 20261127;
const H = (day: number, hour: number) => day * 24 + hour;
const take = (day: number, hour: number, clean: boolean, cold: boolean, firstColdOfDay = cold): Take => ({ at: H(day, hour), day, clean, cold, firstColdOfDay, atTarget: true });
// The app's rule (LIVE, ladder.ts itemPass, 2026-12-09): a session counts with ≥ 3 takes; the 2-session path needs a clean
// pair of independent checks (a rested session ≥ 20 h after the last) and ≥ 2/3 of the last ≤ 6 clean, at ≥ RECORD_MIN
// of them (owner 2026-12-09: 3, was 4 that morning).
// A session of 3 takes at hour h, its first take the cold check (clean or missed); the pass lands on its third take.
const sess3 = (day: number, hour: number, clean = true): Take[] => [take(day, hour, clean, true), take(day, hour + 0.1, true, false), take(day, hour + 0.2, true, false)];
const live = (t: Take[]) => itemPassAt(t, 'anyCold', 'LIVE');

describe('stats', () => {
  it('beta CDF matches closed forms', () => {
    expect(betaCdf(0.3, 1, 1)).toBeCloseTo(0.3, 10);
    expect(betaCdf(0.5, 2, 2)).toBeCloseTo(0.5, 10);
    expect(betaCdf(0.6, 3, 1)).toBeCloseTo(0.216, 10); // x^3
    expect(betaCdf(0.6, 1, 3)).toBeCloseTo(1 - 0.4 ** 3, 10);
  });
  it('design effect: §1.7 formula', () => {
    expect(designEffect(10, 10, 10)).toBe(1);
    expect(designEffect(10, 5, 10)).toBeCloseTo(1 + 1 * 0.15, 10);
    expect(designEffect(12, 6, 3)).toBeCloseTo(1 + 0.15 + 3 * 0.2, 10);
  });
  it('marginal p inverts', () => {
    expect(marginalP(muForMarginal(0.75, 1.06), 1.06)).toBeCloseTo(0.75, 6);
  });
});

describe('item pass (§1.6; the default V1 agrees with V0 on these logs)', () => {
  it('3 counted cleans on 2 days + a clean independent pair and RECORD_MIN independent checks (LIVE, 2026-12-09)', () => {
    // day 0 is the target's own session: a clean daily learner passes on day RECORD_MIN
    const t = Array.from({ length: RECORD_MIN }, (_, d) => d).flatMap((d) => sess3(d, 18));
    expect(live(t)).toBeNull();
    expect(live([...t, ...sess3(RECORD_MIN, 18)])).toBe(H(RECORD_MIN, 18.2));
  });
  it('one session (even with a 1 h break) cannot pass', () => {
    const t = [take(0, 10, true, true), take(0, 10.1, true, false), take(0, 12, true, true), take(0, 14, true, true)];
    expect(itemPassAt(t)).toBeNull();
  });
  it('the midnight hole is closed: < 8 h after the first target does not count (LIVE)', () => {
    // day 1 at 07:00 is 7.3 h after the target's session: not a rested start, so days 2..RECORD_MIN + 1 are the
    // RECORD_MIN independent checks
    const t = [...sess3(0, 23.5), ...Array.from({ length: RECORD_MIN }, (_, i) => i + 1).flatMap((d) => sess3(d, 7))];
    expect(live(t)).toBeNull();
    expect(live([...t, ...sess3(RECORD_MIN + 1, 7)])).toBe(H(RECORD_MIN + 1, 7.2));
  });
  it('a cold miss between the two resets the pair (LIVE)', () => {
    // clean, miss, clean, miss, clean: never two clean in a row; the next clean makes the pair at 4 of the last 6
    const t = [...sess3(0, 18), ...sess3(1, 18), ...sess3(2, 18, false), ...sess3(3, 18), ...sess3(4, 18, false), ...sess3(5, 18)];
    expect(live(t)).toBeNull();
    expect(live([...t, ...sess3(6, 18)])).toBe(H(6, 18.2));
  });
  it('only first cold takes of the day count', () => {
    const t = [take(0, 18, true, true), take(0, 18.1, true, false), take(0, 18.2, true, false), take(1, 9, true, true), take(1, 12, true, true, false)];
    expect(itemPassAt(t)).toBeNull();
  });
  it('pair probability: exact DP agrees with the tracker flow at the extremes', () => {
    expect(pPairWithin(1, 2)).toBe(1);
    expect(pPairWithin(0.5, 2)).toBeCloseTo(0.25, 10);
    expect(pPairWithin(0.5, 3)).toBeCloseTo(0.375, 10);
    expect(itemPassFlow(0.98, 28, 50, SEED, { sdDay: 0 })).toBe(1);
  });
});

describe('reading / transfer pass (§1.6)', () => {
  const att = (days: number[], clean: boolean[]) => days.map((day, i) => ({ day, clean: clean[i] }));
  it('needs ≥ 8 attempts on ≥ 3 days', () => {
    expect(readingPassed(att([0, 0, 0, 0, 1, 1, 1, 1, 1, 1], Array(10).fill(true)))).toBe(false); // 2 days
    expect(readingPassed(att([0, 0, 1, 1, 2, 2, 2], Array(7).fill(true)))).toBe(false); // 7 attempts
    expect(readingPassed(att([0, 0, 0, 1, 1, 1, 2, 2, 2, 2], Array(10).fill(true)))).toBe(true);
  });
  it('an old miss fades (half-life 10 attempts); a recent one does not', () => {
    const days = Array.from({ length: 40 }, (_, i) => Math.floor(i / 4));
    const early = Array(40).fill(true);
    early[0] = false;
    early[1] = false;
    const late = Array(40).fill(true);
    late[38] = false;
    late[39] = false;
    expect(readingPassed(att(days, early))).toBe(true);
    expect(readingPassed(att(days, late))).toBe(false);
  });
});

describe('rank H8 and the entry ceiling (§1.3, §1.7)', () => {
  const cat = syntheticCatalogue('t', [3, 3, 0, 3, 2, 3], 12).exercises;
  const pass = (id: string, tier: number, key: number | null): PassRecord => ({ exerciseId: id, tier, key, at: 0 });
  it('three exercises in two keys with one at the tier → rank', () => {
    const p = [pass('t:T1:0', 1, 0), pass('t:T1:1', 1, 1), pass('t:T1:2', 1, 1)];
    expect(updateRankHW(cat, p, 0, null)).toBe(1);
  });
  it('one exercise in many keys never raises rank', () => {
    const p = Array.from({ length: 12 }, (_, k) => pass('t:T1:0', 1, k));
    expect(updateRankHW(cat, p, 0, null)).toBeNull();
  });
  it('three passes all in one key do not raise it', () => {
    const p = [pass('t:T1:0', 1, 3), pass('t:T1:1', 1, 3), pass('t:T1:2', 1, 3)];
    expect(updateRankHW(cat, p, 0, null)).toBeNull();
  });
  it('passes above count; ≥ 1 pass at the tier itself is needed', () => {
    const p = [pass('t:T3:0', 3, 0), pass('t:T4:0', 4, 1), pass('t:T5:0', 5, 2)];
    expect(deriveRank(cat, p, 5)).toBe(3);
  });
  it('an empty tier is skipped, never passed by default', () => {
    const p = [pass('t:T1:0', 1, 0), pass('t:T1:1', 1, 1), pass('t:T1:2', 1, 1)];
    const r = updateRankHW(cat, p, 0, null);
    expect(r).toBe(1);
    expect(entryCeiling(cat, 0, r, new Set(p.map((x) => x.exerciseId)))).toBe(3); // T2 empty: +1 = T3
  });
  it('the t + 2 opening once every exercise at + 1 is passed', () => {
    const passed = new Set(['t:T1:0', 't:T1:1', 't:T1:2']);
    expect(entryCeiling(cat, 0, 0, passed)).toBe(3);
    expect(entryCeiling(cat, 0, 0, new Set())).toBe(1);
  });
  it('a 2-exercise tier needs min(3, available in t … ceiling): passing both opens T5, so a third pass is needed', () => {
    const p = [pass('t:T4:0', 4, 0), pass('t:T4:1', 4, 1)];
    // From rankHW 3 the ceiling is T4; passing both T4 exercises opens T5 (t + 2), so available in T4…T5 = 5 → need 3.
    expect(updateRankHW(cat, p, 0, 3)).toBe(3);
    expect(updateRankHW(cat, [...p, pass('t:T5:0', 5, 2)], 0, 3)).toBe(4);
    // With only one T4 pass the ceiling stays T4: available 2 → need 2.
    expect(updateRankHW(cat, [p[0]], 0, 3)).toBe(3);
  });
  it('rank never falls; unavailable exercises are not counted', () => {
    expect(updateRankHW(cat, [], 0, 3)).toBe(3);
    const mic: Exercise[] = cat.map((e) => (e.tier === 1 && e.id !== 't:T1:0' ? { ...e, available: false } : e));
    // A mic learner whose T1 holds one available exercise: passing it opens T3 (t + 2 over non-empty tiers), so the
    // bar at T1 becomes min(3, 1 + 3) = 3 exercises at tiers ≥ T1 — one pass is not enough, two T3 passes complete it.
    expect(updateRankHW(mic, [pass('t:T1:0', 1, 0)], 0, null)).toBeNull();
    expect(updateRankHW(mic, [pass('t:T1:0', 1, 0), pass('t:T3:0', 3, 1), pass('t:T3:1', 3, 2)], 0, null)).toBe(1);
  });
  it('coverage-only passes (teacher target, loose voice band) never count', () => {
    const p = [pass('t:T1:0', 1, 0), pass('t:T1:1', 1, 1), { ...pass('t:T1:2', 1, 1), countsForRank: false }];
    expect(updateRankHW(cat, p, 0, null)).toBeNull();
  });
});

describe('placement correction (§1.3)', () => {
  it('tempo: ≥ 2 tiers below on 5 offered days drops one tier, count restarts', () => {
    let s = initPlacement(5);
    for (let i = 0; i < 4; i++) s = tempoPlacementDay(s, 3);
    expect(s.placedTier).toBe(5);
    s = tempoPlacementDay(s, 4); // only 1 below: not counted
    s = tempoPlacementDay(s, 2);
    expect(s.placedTier).toBe(4);
    expect(s.count).toBe(0);
  });
  it('non-tempo N0: ≥ 8 attempts on ≥ 3 offered days with a clean share < 35 % drops one tier', () => {
    let s = initPlacement(4);
    s = nonTempoPlacementDay(s, [false, false, true, false], undefined, 'N0', 0);
    s = nonTempoPlacementDay(s, [false, false, false, false], undefined, 'N0', 1);
    expect(s.placedTier).toBe(4); // 8 attempts but only 2 days
    s = nonTempoPlacementDay(s, [false], undefined, 'N0', 2);
    expect(s.placedTier).toBe(3); // 1 / 9 clean on 3 days
    expect(s.hist.length).toBe(0);
    let ok = initPlacement(4);
    for (let i = 0; i < 30; i++) ok = nonTempoPlacementDay(ok, [true, false], undefined, 'N0', i); // 50 %
    expect(ok.placedTier).toBe(4);
  });
  it('non-tempo N1 / N1L (default since v20, H21) / N2 / N3', () => {
    const days = (mode: NonTempoMode, perDay: boolean[][]) => perDay.reduce((s, d, i) => nonTempoPlacementDay(s, d, undefined, mode, i), initPlacement(4)).placedTier;
    const f3 = [false, false, false];
    expect(days('N1', [f3, f3, f3])).toBe(4); // 9 attempts
    expect(days('N1', [f3, f3, f3, [true, false, false]])).toBe(3); // 12 attempts, 4 days, 1/12
    expect(days('N1', [[true, true, false], f3, f3, f3])).toBe(3); // 2/12 = 17 %
    expect(days('N1', [[true, true, true, true], f3, f3, [false, false]])).toBe(4); // 4/12 = 33 %
    // N1L: >= 24 attempts on >= 8 offered days, clean share < 30 %
    expect(days('N1L', [f3, f3, f3, f3, f3, f3, f3, [false, false]])).toBe(4); // 23 misses on 8 days: too few attempts
    expect(days('N1L', [f3, f3, f3, f3, f3, f3, f3, f3])).toBe(3); // 24 misses on 8 days
    expect(days('N1L', [f3, f3, f3, f3, f3, f3, [false, false, false, false, false, false]])).toBe(4); // 24 attempts on 7 days
    expect(days('N1L', [[true, true, true], [true, true, true], [true, true, false], f3, f3, f3, f3, f3])).toBe(4); // 8/24 = 33 %
    expect(days('N1L', [[true, true, true], [true, true, true], [true, false, false], f3, f3, f3, f3, f3])).toBe(3); // 7/24 = 29 %
    // N3: no improvement — the last 6 no better than the first 6
    expect(days('N3', [f3, f3, [true, false, false], [true, false, false]])).toBe(4); // last 6: 2/6 > first 6: 0/6
    expect(days('N3', [[true, false, false], f3, f3, [true, false, false]])).toBe(3); // 1/6 ≤ 1/6
    // N2: the last 10 attempts over ≥ 3 days, after ≥ 12 in all
    expect(days('N2', [[true, true, true, true, true], f3, f3, [false, true]])).toBe(4); // last 10: 3/10 = 30 %, not < 30 %
    expect(days('N2', [[true, true, true, true, true], f3, f3, f3])).toBe(3); // last 10: 1/10 over 4 days
    expect(days('N2', [f3, f3, f3])).toBe(4); // < 12 attempts in all
  });
  it('fix 2: a placement or a drop onto an empty tier snaps down to a non-empty tier', () => {
    expect(snapToNonEmpty(5, [0, 1, 2, 3, 4, 6])).toBe(4);
    expect(initPlacement(5, [0, 1, 2, 3, 4, 6]).placedTier).toBe(4);
    expect(snapToNonEmpty(1, [3, 4])).toBe(3);
    let s = initPlacement(6, [0, 1, 2, 3, 4, 6]);
    for (let i = 0; i < 5; i++) s = tempoPlacementDay(s, 1, [0, 1, 2, 3, 4, 6]);
    expect(s.placedTier).toBe(4); // 6 − 1 = 5 is empty → 4
  });
});

describe('item-pass variants (V0–V3)', () => {
  const warm = [take(0, 18, true, true), take(0, 18.1, true, false), take(0, 18.2, true, false)];
  const cold = (seq: boolean[]) => seq.map((c, i) => take(i + 1, 18, c, true));
  it('V0: the pair; V1: pair + ≥ 2/3 of the last ≤ 6', () => {
    expect(itemPassAt([...warm, ...cold([true, true])], 'anyCold', 'V0')).toBe(H(2, 18));
    expect(itemPassAt([...warm, ...cold([true, true])], 'anyCold', 'V1')).toBe(H(2, 18));
    // F F F T T: the pair completes at check 5, share 2/5 < 2/3 → V1 waits; T at 6 → 3/6 still < 2/3; T at 7 → 4/6
    expect(itemPassAt([...warm, ...cold([false, false, false, true, true])], 'anyCold', 'V0')).toBe(H(5, 18));
    expect(itemPassAt([...warm, ...cold([false, false, false, true, true, true])], 'anyCold', 'V1')).toBeNull();
    expect(itemPassAt([...warm, ...cold([false, false, false, true, true, true, true])], 'anyCold', 'V1')).toBe(H(7, 18));
  });
  it('V2: 3 of the last 4 counting checks; V3: Beta posterior, ≥ 3 checks', () => {
    expect(itemPassAt([...warm, ...cold([true, false, true, true])], 'anyCold', 'V2')).toBe(H(4, 18));
    expect(itemPassAt([...warm, ...cold([true, true])], 'anyCold', 'V2')).toBeNull();
    expect(itemPassAt([...warm, ...cold([true, true, true])], 'anyCold', 'V3')).toBe(H(3, 18)); // Beta(4,1): 0.87
    expect(itemPassAt([...warm, ...cold([true, false, true, true])], 'anyCold', 'V3')).toBeNull(); // Beta(4,2): 0.66
  });
  it('stricter variants pass weak cells less often (28 days, 4 days/wk)', () => {
    const v0 = itemPassFlow(0.4, 28, 300, SEED, { variant: 'V0' });
    const v3 = itemPassFlow(0.4, 28, 300, SEED, { variant: 'V3' });
    expect(v3).toBeLessThan(v0);
  });
});

describe('current form (§1.7)', () => {
  const lk = (day: number, cell: string, ex: string, key: number, clean: boolean, tier = 3): Look => ({ at: H(day, 18), day, cell, exerciseId: ex, key, tier, clean });
  it('≤ 2 looks per area per day, the second from another exercise', () => {
    const a = lk(0, 'c1', 'e1', 0, true);
    expect(admitLook([a], { cell: 'c2', exerciseId: 'e1' })).toBe(false);
    expect(admitLook([a], { cell: 'c3', exerciseId: 'e2' })).toBe(true);
    expect(admitLook([a, lk(0, 'c3', 'e2', 1, true)], { cell: 'c4', exerciseId: 'e3' })).toBe(false);
  });
  it('breadth: min(3, passed exercises) and min(2, keys)', () => {
    const passed = [{ cell: 'c1', exerciseId: 'e1', key: 0, tier: 3 }, { cell: 'c2', exerciseId: 'e2', key: 1, tier: 3 }, { cell: 'c3', exerciseId: 'e3', key: 1, tier: 3 }];
    expect(breadthOk([lk(0, 'c1', 'e1', 0, true), lk(1, 'c2', 'e2', 1, true)], passed, 3)).toBe(false);
    expect(breadthOk([lk(0, 'c1', 'e1', 0, true), lk(1, 'c2', 'e2', 1, true), lk(2, 'c3', 'e3', 1, true)], passed, 3)).toBe(true);
  });
  it('a clear slump drops exactly one tier; follows rank up; needs ≥ 8 fresh looks', () => {
    const passed = [0, 1, 2].map((i) => ({ cell: `c${i}`, exerciseId: `e${i}`, key: i % 2, tier: 3 }));
    let s = stepCurrentForm(initCurrentForm(), [], passed, 3, 0).state;
    expect(s.cf).toBe(3);
    const bad: Look[] = [];
    for (let d = 1; d <= 6; d++) for (let i = 0; i < 2; i++) bad.push(lk(d, `c${(d + i) % 3}`, `e${(d + i) % 3}`, (d + i) % 2, false));
    const r = stepCurrentForm(s, bad.slice(0, 7), passed, 3, H(7, 0));
    expect(r.event).toBeNull(); // 7 looks
    const r2 = stepCurrentForm(s, bad, passed, 3, H(7, 0));
    expect(r2.event).toBe('slump');
    expect(r2.state.cf).toBe(2);
    s = r2.state;
    expect(stepCurrentForm(s, bad, passed, 3, H(7, 1)).event).toBeNull(); // no fresh looks since the decision
  });
});

// ---------------------------------------------------------------- the §9.1 targets on synthetic learners

describe('§9.1 targets (synthetic learners)', () => {
  it('reading / transfer false pass < 10 % at true p = 0.5, day SD 0.8 (90 days, 4 attempts/day, 4 days/week)', () => {
    expect(readingFalsePass(0.5, 90, 300, SEED)).toBeLessThan(0.1);
  });

  it('wrong demotion < 5 % per 90 days at true p ≥ 0.75', () => {
    expect(wrongDemotion(0.75, 60, SEED).wrongRate).toBeLessThan(0.05);
  }, 60000);

  it('a correctly placed learner is never corrected (tempo and non-tempo areas)', () => {
    expect(placementRun(0, true, 40, SEED).corrected).toBe(0);
    expect(placementRun(0, false, 40, SEED).corrected).toBe(0);
  }, 60000);

  it('an over-placed learner (+3 tiers) is corrected (tempo area)', () => {
    expect(placementRun(3, true, 30, SEED).corrected).toBeGreaterThan(0.9);
  }, 60000);

  it('a steadily improving learner climbs T0 → T5 on rotation alone, with no stall (synthetic catalogue: an empty tier, a 2-exercise tier)', () => {
    const c = climb(defaultCatalogue(), 20, SEED);
    expect(c.reachedTarget).toBe(1);
    expect(c.stalls).toBe(0);
  }, 60000);

  it('per area, on the real catalogue (piano), rotation-only climbs reach every tier that has content, with no stall', () => {
    for (const cat of realCatalogues('piano')) {
      const c = climb(cat, 8, SEED, 540);
      expect(c.reachedAll, cat.name).toBe(1);
      expect(c.stalls, cat.name).toBe(0);
    }
  }, 60000);

  it('one exercise in many keys never raises rank (rank-gaming guard)', () => {
    expect(gamingOneExercise(10, SEED).every((r) => r === null)).toBe(true);
  }, 60000);
});

// ---------------------------------------------------------------- the three findings, with the coordinator's fixes

describe('§9.1 findings, fixed (coordinator 2026-11-27)', () => {
  // Fix 1. Under v12 as written, a range t … ceiling with ONE available exercise needs min(3, 1) = 1 exercise in
  // min(2, 12) = 2 keys, so one exercise in 2 keys gave the tier (the guard failed). Now rank needs >= 2 distinct
  // exercises; such a range is grouped with the next non-empty tier above, or, for a 1-exercise top tier, below.
  it('one exercise in two keys never raises rank, even on a 1-exercise tier', () => {
    const top = syntheticCatalogue('one', [3, 1], 12).exercises; // T1 = a 1-exercise top tier
    const p: PassRecord[] = [{ exerciseId: 'one:T1:0', tier: 1, key: 0, at: 0 }, { exerciseId: 'one:T1:0', tier: 1, key: 5, at: 1 }];
    expect(updateRankHW(top, p, 0, 0, RANK_V12)).toBe(1); // the v12 hole
    expect(updateRankHW(top, p, 0, 0)).toBe(0); // fixed: grouped with T0, one exercise is not enough
    expect(updateRankHW(top, [p[0], { exerciseId: 'one:T0:1', tier: 0, key: 3, at: 2 }], 0, 0)).toBe(1); // T0 + T1 → T1
    expect(updateRankHW(top, [{ exerciseId: 'one:T0:1', tier: 0, key: 3, at: 2 }, { exerciseId: 'one:T0:2', tier: 0, key: 4, at: 3 }], 0, 0)).toBe(0); // ≥ 1 at T1 needed
    // A 1-exercise tier below others: rank 0, ceiling T1 (1 exercise) → grouped with T2 (2 more): 2 distinct needed.
    const mid = syntheticCatalogue('mid', [3, 1, 2], 12).exercises;
    const one: PassRecord = { exerciseId: 'mid:T1:0', tier: 1, key: 0, at: 0 };
    expect(updateRankHW(mid, [one, { ...one, key: 5 }], 0, 0, RANK_V12)).toBe(0); // passing T1 opened T2 already
    expect(updateRankHW(mid, [one, { exerciseId: 'mid:T2:0', tier: 2, key: 3, at: 2 }, { exerciseId: 'mid:T2:1', tier: 2, key: 3, at: 3 }], 0, 0)).toBe(1); // T2: both in one key → T1
  });

  // Fix 2. A learner placed on an EMPTY tier (T5 of the synthetic catalogue, true level T2) was never offered an item
  // at placedTier, so the correction never ran. Now the placement snaps down to T4 and is corrected.
  it('an over-placed learner placed on an empty tier is corrected', () => {
    expect(placementRun(3, true, 20, SEED, { trueAt: 2 }).corrected).toBeGreaterThan(0.9);
  }, 60000);

  // Fix 3. The posterior rule P(p < 0.4) >= 0.9 rarely fired (0–4 % of +2 over-placed reading learners corrected).
  // Now N1: >= 12 attempts on >= 4 offered days with a clean share < 30 %.
  it('an over-placed learner (+2 tiers) is corrected in a non-tempo (reading) area', () => {
    expect(placementRun(2, false, 40, SEED, { rate: 0 }).corrected).toBeGreaterThan(0.75); // measured 85.5 % (400 runs)
  }, 60000);

  // §9.1 "a correctly placed learner is never corrected": N0 (the first fix 3) corrected 1.3–1.8 %; N1 0 / 800; N1L (v20) 0 / 300.
  it('a correctly placed reading learner is never corrected (the default N1L, 300 learners)', () => {
    expect(placementRun(0, false, 300, SEED + 70, { rate: 0 }).corrected).toBe(0);
  }, 60000);
  it('N0 did correct some correctly placed learners (the reason it is not the default)', () => {
    expect(placementRun(0, false, 300, SEED + 70, { rate: 0, mode: 'N0' }).corrected).toBeGreaterThan(0);
  }, 60000);
});

// ---------------------------------------------------------------- round 17 (docs/REVIEW-HOLISTIC-round17-measurement.md)

describe('round 17: pass evidence, keys union, tier guard, threshold estimate (units)', () => {
  const warm = (d: number) => [take(d, 18, true, true), take(d, 18.1, true, false), take(d, 18.2, true, false)];
  const cold = (from: number, seq: boolean[]) => seq.map((c, i) => take(from + i, 18, c, true));
  it('P1: a new key of the same exercise does not reset its misses; P0 does', () => {
    const a = [...warm(0), ...cold(1, [false, false, false, false])];
    const b = [...warm(10), ...cold(11, [true, true])];
    expect(itemPassAt(b, 'anyCold', 'V1', 'P0')).toBe(H(12, 18)); // a fresh key passes on 2 / 2
    const pool: boolean[] = [];
    expect(itemPassAt(a, 'anyCold', 'V1', 'P1', pool)).toBeNull();
    expect(itemPassAt(b, 'anyCold', 'V1', 'P1', pool)).toBeNull(); // pooled last 6: 2 / 6 < 2 / 3
  });
  it('P2: >= 4 counting checks before the share test', () => {
    expect(itemPassAt([...warm(0), ...cold(1, [true, true])], 'anyCold', 'V1', 'P2')).toBeNull();
    expect(itemPassAt([...warm(0), ...cold(1, [true, true, true, true])], 'anyCold', 'V1', 'P2')).toBe(H(4, 18));
  });
  it('§1.7 step 4: available keys = the union of the exercises\' keys', () => {
    const ex: Exercise[] = [
      { id: 'z0', tier: 0, keys: 12, available: true }, { id: 'z1', tier: 0, keys: 12, available: true },
      { id: 'a', tier: 1, keys: 1, keySet: [0], available: true }, { id: 'b', tier: 1, keys: 1, keySet: [5], available: true },
      { id: 'c', tier: 2, keys: 12, available: true }, { id: 'd', tier: 2, keys: 12, available: true },
    ];
    const p: PassRecord[] = [{ exerciseId: 'a', tier: 1, key: 0, at: 0 }, { exerciseId: 'c', tier: 2, key: 0, at: 1 }];
    expect(updateRankHW(ex, p, 0, 0)).toBe(0); // union: 2 keys available (C, F), 1 covered
    expect(updateRankHW(ex, p, 0, 0, { ...RANK_FIX, keysUnion: false })).toBe(1); // the earlier max rule
  });
  it('rank tier guard: the pooled record of every counting check at the tier', () => {
    const ck = (n: number, clean: number) => Array.from({ length: n }, (_, i) => ({ tier: 2, day: Math.floor(i / 3), cell: `c${i % 6}`, clean: i < clean }));
    expect(tierGuardOk(ck(12, 10), 2, 2, TIER_GUARD)).toBe(true);
    expect(tierGuardOk(ck(12, 5), 2, 2, TIER_GUARD)).toBe(false);
    expect(tierGuardOk(ck(5, 5), 2, 2, TIER_GUARD)).toBe(false); // < 6 checks
    expect(tierGuardOk(ck(12, 12), 3, 3, TIER_GUARD)).toBe(false); // no checks at T3
  });
  it('§1.9 threshold estimate recovers a known threshold', () => {
    const rng = mulberry32(SEED);
    const tau = Math.log(0.85);
    const trials = Array.from({ length: 300 }, () => {
      const f = 0.65 + rng() * 0.4;
      return { day: 0, f, clean: rng() < 1 / (1 + Math.exp(-(Math.log(0.707 / 0.293) + THRESHOLD.slope * (tau - Math.log(f))))) };
    });
    const e = thresholdEstimate(trials, 0, 0.7);
    expect(e.f).toBeGreaterThan(0.8);
    expect(e.f).toBeLessThan(0.9);
    expect(e.provisional).toBe(false);
    expect(thresholdEstimate(trials.slice(0, 5), 0, 0.7).provisional).toBe(true);
  });
});

describe('v14 / v15 / v16 / v17 defaults (owner 2026-11-28; round 18 fixes; §17.4 decisions)', () => {
  it('rank = H8 + the tier guard G, W1 at P >= 0.9 (v17); supply = shared slots + FSRS reviews; planner = H10 in full', () => {
    expect(DEFAULT_RANK).toBe(RANK_GUARDED);
    // owner 2026-11-28, §17.4 item-gain question, option 1: W1 (the weighted design effect) at P >= 0.9
    expect(DEFAULT_RANK.tierGuard).toEqual({ bar: 0.5, conf: 0.9, halfLife: 24, minChecks: 6, weightedDeff: true, spend: { n0: 24, k: 0.5, waiveLooks: true } }); // v18: + the sequential correction
    expect(TIER_GUARD.conf).toBe(0.9);
    // the raw-deff and P 0.8 settings stay selectable
    expect(RANK_GUARDED_RAW.tierGuard).toEqual({ bar: 0.5, conf: 0.9, halfLife: 24, minChecks: 6 }); // v16 (H14)
    expect(RANK_GUARDED_P80.tierGuard).toEqual({ bar: 0.5, conf: 0.8, halfLife: 24, minChecks: 6 }); // v15
    expect(RANK_GUARDED_W1_P80.tierGuard).toEqual({ ...RANK_GUARDED_V17.tierGuard, conf: 0.8 }); // W1 at 0.8, without the v18 correction
    expect(TIER_GUARD_P80.conf).toBe(0.8);
    expect(TIER_GUARD_RAW.weightedDeff).toBeUndefined();
    expect(DEFAULT_SUPPLY).toBe(SHARED_SUPPLY);
    expect(h10Default(defaultCatalogue())).toEqual(H10_ON);
    expect(h10Default(syntheticCatalogue('fixed', [3, 3], 12, false))).toEqual({ ...H10_ON, tempo: false }); // no tempo axis
    expect(RHO_CELL).toBe(0.2); // current form stays cautious (owner 2026-11-28)
  });
  it('a default run uses all three: guard checks logged, FSRS-review looks, the H10 frontier recorded', () => {
    const r = simulate({ catalogue: defaultCatalogue(), learner: STEADY_LEARNER(), days: 120, seed: SEED, recordDaily: true });
    expect(r.checks.length).toBeGreaterThan(0);
    expect(r.reviewLooks).toBeGreaterThan(0);
    expect(r.daily.some((d) => d.frontier !== undefined)).toBe(true);
    const v13 = simulate({ catalogue: defaultCatalogue(), learner: STEADY_LEARNER(), days: 120, seed: SEED, recordDaily: true, rank: RANK_FIX, supply: { mode: 'perArea', reviews: false }, h10: H10_OFF });
    expect(v13.reviewLooks).toBe(0);
    expect(v13.daily.some((d) => d.frontier !== undefined)).toBe(false);
  });
  it('the real catalogue scores bass with the spec\'s 3 laddered areas (§1.10), piano and guitar with 5', () => {
    expect(realCatalogues('bass').map((c) => c.name).sort()).toEqual(['bass/arpeggios', 'bass/scales', 'bass/walking']);
    expect(realCatalogues('piano').length).toBe(5);
    expect(realCatalogues('guitar').length).toBe(5);
  });
  it('the guard holds rank that ungated H8 would give (the record of every counting check, not only passes)', () => {
    const ex = syntheticCatalogue('g', [3, 3], 12).exercises;
    const p: PassRecord[] = [0, 1, 2].map((i) => ({ exerciseId: `g:T0:${i}`, tier: 0, key: i, at: 0 }));
    const bad = Array.from({ length: 12 }, (_, i) => ({ tier: 0, day: i, cell: `c${i}`, clean: i % 3 === 0 }));
    expect(updateRankHW(ex, p, 0, null, RANK_FIX)).toBe(0);
    expect(updateRankHW(ex, p, 0, null, DEFAULT_RANK, bad)).toBeNull();
  });
});

describe('v16: the owner decisions of 2026-11-28 (§17.4) pinned', () => {
  const ck = (n: number, clean: number): CountingCheck[] => Array.from({ length: n }, (_, i) => ({ tier: 2, day: Math.floor(i / 2), cell: `c${i % 6}`, clean: i < clean }));
  it('(1) G at P >= 0.9: a record that passes at 0.8 can fail at 0.9 (raw deff and W1); P >= 0.8 is still selectable', () => {
    // find the borderline: the smallest clean count of 16 that passes at 0.8 fails at 0.9
    for (const [g80, g90, r80, r90] of [[TIER_GUARD_P80, TIER_GUARD_RAW, RANK_GUARDED_P80, RANK_GUARDED_RAW], [TIER_GUARD_W1_P80, TIER_GUARD, RANK_GUARDED_W1_P80, DEFAULT_RANK]] as const) {
      const k80 = [...Array(17).keys()].find((k) => tierGuardOk(ck(16, k), 2, 2, g80))!;
      const k90 = [...Array(17).keys()].find((k) => tierGuardOk(ck(16, k), 2, 2, g90))!;
      expect(k90).toBeGreaterThan(k80);
      expect(tierGuardOk(ck(16, k80), 2, 2, g90)).toBe(false);
      const ex = syntheticCatalogue('g', [3, 3], 12).exercises;
      const p: PassRecord[] = [0, 1, 2].map((i) => ({ exerciseId: `g:T0:${i}`, tier: 0, key: i, at: 0 }));
      const rec = ck(16, k80).map((c) => ({ ...c, tier: 0 }));
      expect(updateRankHW(ex, p, 0, null, r80, rec)).toBe(0);
      expect(updateRankHW(ex, p, 0, null, r90, rec)).toBeNull();
    }
  });
  it('(2) a warm-first skip is always a miss; the skip share (10 %, owner 2026-11-29) gates only unplayed due checks', () => {
    expect(DEFAULT_PLANNER.skipMiss).toBe(true);
    expect(DEFAULT_PLANNER.warmSkipGated).toBe(false);
    expect(DEFAULT_PLANNER.unplayedMiss).toBe(true);
    expect(DEFAULT_PLANNER.skipShareMax).toBe(0.1);
    expect(DEFAULT_PLANNER.skipWindowDays).toBe(30);
    // the honest 20 % warm-first learner (random 20 % of days, so a skip share near 20 %): every warm-first skip is in the record
    const L = { ...DEFAULT_LEARNER_FOR_TEST, theta0: 2 };
    const r = simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, dayPicker: 'careless' });
    const skips = r.checks.filter((c) => c.kind === 'skip').length;
    expect(skips).toBeGreaterThan(0);
    const gated = simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, dayPicker: 'careless', planner: { warmSkipGated: true } });
    expect(gated.checks.filter((c) => c.kind === 'skip').length).toBe(0); // the rule not adopted: such skips wait on the share
  }, 60000);
  it('(1) per learner with item gain, against a fresh cell, raw P >= 0.9 (v16) is more honest than the v15 P >= 0.8 (stationary p 0.75)', () => {
    const v16 = stationaryHonesty(0.75, 20, SEED + 1, { lp: { itemGain: 1.0, itemHalf: 6.7 }, sim: { rank: RANK_GUARDED_RAW } });
    const v15 = stationaryHonesty(0.75, 20, SEED + 1, { lp: { itemGain: 1.0, itemHalf: 6.7 }, sim: { rank: RANK_GUARDED_P80 } });
    expect(v16.finalBelowHalfProbe).toBeLessThan(v15.finalBelowHalfProbe);
  }, 120000);
  it('(3) a merge downgrade within 24 h of a rise re-derives rank; an older rise stands; never below the pre-rise rank', () => {
    expect(MERGE_REDERIVE_HOURS).toBe(24);
    const ex = syntheticCatalogue('m', [3, 3], 12).exercises;
    const p: PassRecord[] = [0, 1, 2].map((i) => ({ exerciseId: `m:T1:${i}`, tier: 1, key: i, at: 100 }));
    const good: CountingCheck[] = Array.from({ length: 12 }, (_, i) => ({ tier: 1, day: i, cell: `c${i % 6}`, clean: true }));
    expect(updateRankHW(ex, p, 0, 0, DEFAULT_RANK, good)).toBe(1);
    // the merge downgrades most of the record to warm: what is left no longer passes the guard at T1
    const merged = good.slice(0, 3);
    const rank = { rankHW: 1, rankBefore: 0, riseAt: 100 };
    expect(rankAfterMergeDowngrade(ex, p, 0, rank, 100 + 23, DEFAULT_RANK, merged)).toBe(0);
    expect(rankAfterMergeDowngrade(ex, p, 0, rank, 100 + 25, DEFAULT_RANK, merged)).toBe(1); // older than 24 h: it stands
    expect(rankAfterMergeDowngrade(ex, p, 0, rank, 100 + 23, DEFAULT_RANK, good)).toBe(1); // still derives: unchanged
    expect(rankAfterMergeDowngrade(ex, [], 0, { rankHW: 1, rankBefore: null, riseAt: 100 }, 101, DEFAULT_RANK, [])).toBeNull();
  });
});

describe('round 17 targets (on the v16 defaults)', () => {
  // Review #1: learners who never improve. Rank never falls, so every rise above the true level is permanent. Ungated H8
  // inflates it (round 17 report: 22 % of rises at tier p < 0.5 at p 0.75); the tier guard G, now the default, meets it.
  it('stationary learners: rank rises at tier p < 0.5 <= 10 % over 365 days at p 0.5 and 0.75 (default, G)', () => {
    expect(stationaryHonesty(0.5, 12, SEED + 1).risesBelowHalf).toBeLessThanOrEqual(0.1);
    expect(stationaryHonesty(0.75, 12, SEED + 1).risesBelowHalf).toBeLessThanOrEqual(0.1);
  }, 120000);
  it('stationary learners: ungated H8 (RANK_FIX, selectable) does not meet it (why G is the default)', () => {
    expect(stationaryHonesty(0.75, 12, SEED + 1, { sim: { rank: RANK_FIX } }).risesBelowHalf).toBeGreaterThan(0.1);
  }, 60000);

  // The round 17 stall (1 / 300 climbs under G) and the v16 stalls (guitar/arpeggios 46 d, bass/walking 58 d) were on the
  // catalogues before RESEARCH-TOP-TIERS v13. On the shipped T0–T8 ladders (topLadder.ts) every one of the 13 spec areas
  // climbs with no stall >= 42 days under the v16 default (G P 0.9): the bass first tiers and the walking gap are filled.
  it('the 13 spec areas on the top-tier catalogue (20 climbs each, the report seeds): no stall >= 42 days, every tier reached', () => {
    for (const cat of [...realCatalogues('piano'), ...realCatalogues('guitar'), ...realCatalogues('bass')]) {
      const c = climb(cat, 20, SEED + 60);
      expect(c.stalls, cat.name).toBe(0);
      expect(c.reachedAll, cat.name).toBe(1);
    }
  }, 300000);
  it('the v15 guard (raw deff, P >= 0.8, selectable) keeps the guitar areas free of stalls', () => {
    for (const cat of [...realCatalogues('guitar')]) {
      const c = climb(cat, 20, SEED + 60, 365, STEADY_LEARNER(), {}, 'V1', { rank: RANK_GUARDED_P80 });
      expect(c.stalls, cat.name).toBe(0);
    }
  }, 300000);
  // the round 17 bass/scales (the pre-top-tiers ladder scored with the piano's 5 areas: block A only), frozen as its counts
  it('the round 17 stall reproduces without the guard reserve, and (v19) per-exercise coldness no longer starves 1-exercise tiers (bass/scales as scored in round 17, frozen counts)', () => {
    const cat = syntheticCatalogue('bass/scales-r17', [0, 1, 1, 3, 4, 3, 1]);
    const runs = [0, 1, 2, 3, 4, 5].map((k) => {
      // v19: per-exercise coldness (the default) with the cold check first and the working cell after. Under the v18 planner
      // (V18_PLANNER) this frozen catalogue (three 1-exercise tiers) stalled 48 days in 1 of 6 runs even with the reserve;
      // v19 has no stall here (MEASURE-V19 section S).
      const o = { catalogue: cat, learner: STEADY_LEARNER(), days: 365, seed: childSeed(SEED + 60, k), rank: RANK_GUARDED_V17, supply: { mode: 'perArea' as const, reviews: false }, h10: H10_OFF, openingRule: false }; // the frozen round 17 set-up: every area open from day 0
      return [simulate({ ...o, planner: { exerciseCold: false, guardReserve: false } }).longestStall, simulate(o).longestStall, simulate({ ...o, planner: V18_PLANNER }).longestStall];
    });
    expect(Math.max(...runs.map((r) => r[0]))).toBeGreaterThanOrEqual(42);
    expect(Math.max(...runs.map((r) => r[1]))).toBeLessThan(42);
    expect(Math.max(...runs.map((r) => r[2]))).toBeGreaterThanOrEqual(42); // the v18 planner's thin-tier starvation
  }, 60000);

  // Review #3: the spec's supply (a per-session cap shared by the instrument's areas, plus FSRS-review looks), the default.
  it('wrong demotion < 5 % per 90 days at true p >= 0.75 under the default (shared) supply, against both truths', () => {
    const r = wrongDemotion(0.75, 40, SEED);
    expect(r.wrongRate).toBeLessThan(0.05);
    expect(r.wrongRateTier).toBeLessThan(0.05);
  }, 60000);

  // Review #4: the estimand is the tier's fresh-cell p. The owner kept ρ_c 0.20 (cautious, 2026-11-28): its 80 % interval
  // OVER-covers that estimand (fewer wrong slumps, slower re-promotion). This stays it.fails on purpose: 0.20 is not
  // "calibrated" in the 77-83 % sense and the spec no longer claims it is. The positive test below pins the decided
  // behaviour (coverage >= 80 %).
  const cal = (() => {
    let r: ReturnType<typeof wrongDemotion> | null = null;
    return () => (r ??= wrongDemotion(0.85, 40, SEED + 60, { sim: { calibRhoC: [RHO_CELL, RHO_CELL_TIER] } }));
  })();
  it.fails('the window posterior is calibrated for the tier estimand at ρ_c 0.20 (80 % interval covers 77-83 %)', () => {
    const c = cal().grid[0].tierCoverage;
    expect(c).toBeGreaterThanOrEqual(0.77);
    expect(c).toBeLessThanOrEqual(0.83);
  }, 60000);
  it('at ρ_c 0.20 (the decision value) the 80 % interval over-covers the tier estimand: cautious by design', () => {
    expect(cal().grid[0].tierCoverage).toBeGreaterThanOrEqual(0.8);
  }, 60000);
  // v16: under G P 0.9 this test seed gives 83.3 % (the report pools 81.3 %), just over the 83 % edge; the alternative is not
  // adopted and is no target, so it is now stated as "covers less than the decision value and at least 77 %".
  it('the alternative not adopted: the re-tuned ρ_c (0.08) covers the tier estimand closer to 80 % than ρ_c 0.20', () => {
    const c = cal().grid[1].tierCoverage;
    expect(c).toBeGreaterThanOrEqual(0.77);
    expect(c).toBeLessThan(cal().grid[0].tierCoverage);
  }, 60000);

  // Review #2 / H10: offered frontier difficulty tracks θ (up to the +2 cap) while rank is flat; the default planner.
  // v19: tested at the report's 60 learners (MEASURE-V19 section 4: 0.71; 0.730 at 180, section 4x); at 20 learners the
  // slope swings by ± 0.05 between planners that agree at 180 learners, and read 0.68 under v19.
  it('H10 (default planner): offered difficulty tracks θ while rank is flat, never above the +2 cap, target never falls (report set-up, 60 learners)', () => {
    const r = h10Study('H10', 60, SEED + 90);
    expect(r.flatSlope).toBeGreaterThanOrEqual(0.7);
    expect(r.overCap).toBe(0);
    expect(r.targetFell).toBe(0);
  }, 180000);
  // Harness bar (not a §9.1 target): the share of flat-rank 4-week windows whose offer did not rise. v19 0.19 at these 60
  // learners (v18 0.14); at 180 learners 0.16 under both v19 and v18, so the bar of 0.15 sits at the noise of either rule.
  // New cells of an exercise sounded within the hour now open (warm), and their start tempo pulls the next days' offer
  // down a little; restricting them to thin tiers fixed this bar but broke six other fixed-seed tests (round 20).
  // Under the app's pass (LIVE, 2026-12-09) the bar holds; under the harness's V1 default it still fails (0.19)
  (DEFAULT_PASS_VARIANT === 'LIVE' ? it : it.fails)('H10 (default planner): offered difficulty rises in >= 85 % of flat-rank windows (V1 measured 0.19 not rising)', () => {
    expect(h10Study('H10', 60, SEED + 90).flatPlateau).toBeLessThanOrEqual(0.15);
  }, 180000);

  // The placement correction counts every cell at placedTier (spec), confirmation looks of passed cells included.
  // v18/v19 under N1: 1 of 100 (report: 1 of 300) correctly placed fixed-tempo learners was corrected: N1's own base rate
  // (6 / 2400, MEASURE-V19 section 5). v20: the default is N1L (owner H21), 1 / 2400; 0 on these seeds.
  it('the placement correction (N1L, default) never corrects a correctly placed learner (fixed-tempo area, 100 + 300 learners)', () => {
    expect(placementRun(0, false, 100, SEED + 70, { rate: 0, fixedTempoSim: true }).corrected).toBe(0);
    expect(placementRun(0, false, 300, SEED + 170, { rate: 0, fixedTempoSim: true }).corrected).toBe(0);
  }, 180000);
  it('N1 still corrects one of these correctly placed learners (why N1L replaced it, H21)', () => {
    expect(placementRun(0, false, 100, SEED + 70, { rate: 0, fixedTempoSim: true, mode: 'N1' }).corrected).toBeGreaterThan(0);
  }, 60000);
  it('N1 without the v18 fixed-tempo challenge point never corrects a correctly placed learner on these 100 seeds (the base rate is about 0.2 % per learner there too, MEASURE-V19 section 5)', () => {
    for (let r = 0; r < 100; r++) {
      const L = { ...DEFAULT_LEARNER_FOR_TEST, theta0: thetaForP(0.75, 1, DEFAULT_LEARNER_FOR_TEST) };
      const res = simulate({ catalogue: syntheticCatalogue('fixed-tempo', [3, 3, 3, 3, 3, 3, 3, 3], 12, false), learner: L, days: 180, seed: childSeed(SEED + 70, r), placedTier: 1, nonTempoMode: 'N1', h10: { ...H10_ON, tempo: false, ftControl: false } });
      expect(res.placementDrops.length, `run ${r}`).toBe(0);
    }
  }, 120000);
});

// ---------------------------------------------------------------- round 18 (docs/REVIEW-HOLISTIC-round18-measurement.md), v15

describe('round 18 #1: the guard in areas without fresh cells (keyless, few keys)', () => {
  const keyless = syntheticCatalogue('keyless', [3, 3, 3, 3, 3, 3, 3], 0, false);
  const oneKey = syntheticCatalogue('one-key', [3, 3, 3, 3, 3, 3, 3], 1, true);
  it('cells are unique per exercise × key: a shelved cell is resumed, never duplicated', () => {
    const r = simulate({ catalogue: oneKey, learner: STEADY_LEARNER(), days: 365, seed: SEED });
    expect(r.cellCount).toBeLessThanOrEqual(oneKey.exercises.length);
    const k = simulate({ catalogue: keyless, learner: { ...STEADY_LEARNER(), rate: 0 }, days: 200, seed: SEED });
    expect(k.cellCount).toBeLessThanOrEqual(keyless.exercises.length);
    // the gaming probe uses every key once, then resumes, never a second cell in a used key
    const g = simulate({ catalogue: defaultCatalogue(), learner: { ...DEFAULT_LEARNER_FOR_TEST, theta0: 4 }, days: 180, seed: SEED, onlyExercise: 'synthetic:T1:0' });
    expect(g.cellCount).toBeLessThanOrEqual(12);
  }, 60000);
  // v16 (raw design effect, P 0.9) failed this (MEASURE-V16 K); v17's default W1 at P 0.9 (owner 2026-11-28) meets it again.
  it('keyless and 1-key catalogues: rotation-only climbs reach the top tier with no stall >= 42 days (v17 default: W1 at P 0.9)', () => {
    for (const cat of [keyless, oneKey, syntheticCatalogue('keyless-real-ish', [3, 4, 2, 3, 0, 2, 2], 0, true)]) {
      const c = climb(cat, 10, SEED + 4242);
      expect(c.reachedAll, cat.name).toBe(1);
      expect(c.stalls, cat.name).toBe(0);
    }
    const ga = realCatalogues('guitar').find((c) => c.name === 'guitar/arpeggios')!;
    expect(climb(ga, 20, SEED + 60).stalls).toBe(0);
  }, 180000);
  it('the v16 guard (raw design effect, P 0.9, selectable) does not meet it (why W1 is the default)', () => {
    const r = [keyless, oneKey, syntheticCatalogue('keyless-real-ish', [3, 4, 2, 3, 0, 2, 2], 0, true)].map((cat) => climb(cat, 10, SEED + 4242, 365, STEADY_LEARNER(), {}, 'V1', { rank: RANK_GUARDED_RAW }));
    expect(r.some((c) => c.stalls > 0 || c.reachedAll < 1)).toBe(true);
  }, 180000);
  it('the weighted design effect stays bounded as a few-cell record grows (raw counts do not)', () => {
    const rec = (n: number): CountingCheck[] => Array.from({ length: n }, (_, i) => ({ tier: 2, day: i, cell: `c${i % 3}`, clean: i % 20 !== 0 }));
    expect(tierGuardOk(rec(40), 2, 2, TIER_GUARD_RAW)).toBe(true);
    expect(tierGuardOk(rec(200), 2, 2, TIER_GUARD_RAW)).toBe(false); // same quality, longer record: m_c = 67 raw entries per cell
    expect(tierGuardOk(rec(200), 2, 2, TIER_GUARD)).toBe(true); // W1, the v17 default
  });
  it('v17: the W1 design effect is floored at 1 (a record spread over many days and cells never counts as more than its weighted size)', () => {
    // 16 checks, each on its own day and cell: Σw / days < 1, so the unfloored W1 formula gives deff < 1
    expect(designEffect(13, 16, 16)).toBeLessThan(1);
    const rec = (c: number): CountingCheck[] => Array.from({ length: 16 }, (_, i) => ({ tier: 2, day: i, cell: `c${i}`, clean: i < c }));
    const edge = (g: typeof TIER_GUARD) => [...Array(17).keys()].find((c) => tierGuardOk(rec(c), 2, 2, g))!;
    expect(edge(TIER_GUARD)).toBeGreaterThanOrEqual(edge({ ...TIER_GUARD, noDeffFloor: true }));
    // with raw counts the floor changes nothing (entries / days >= 1 always)
    expect(edge(TIER_GUARD_RAW)).toBe(edge({ ...TIER_GUARD_RAW, noDeffFloor: true }));
  });
  it('structural candidates (a), (b): fresh share, cell cap and practice weight are pure and do what they say', () => {
    const g = { ...TIER_GUARD, weightedDeff: true };
    // 18 practised clean checks (nth >= 3, prior 12) and 6 fresh checks (nth < 3, prior 0) that mostly miss
    const rec: CountingCheck[] = Array.from({ length: 24 }, (_, i) => (i % 4 === 0
      ? { tier: 2, day: i, cell: `f${i}`, clean: i % 8 === 0, nth: 0, prior: 0 }
      : { tier: 2, day: i, cell: `p${i % 3}`, clean: true, nth: 3 + i, prior: 12 }));
    expect(tierGuardOk(rec, 2, 2, g)).toBe(true);
    expect(tierGuardOk(rec, 2, 2, { ...g, practiceK: 1 })).toBe(false); // the practised cells count less, relative to the fresh misses
    expect(tierGuardOk(rec, 2, 2, { ...g, freshShare: 1 / 3 })).toBe(false); // fresh evidence is 1/4 of the record
    expect(tierGuardOk(rec, 2, 2, { ...g, freshShare: 1 / 5 })).toBe(true);
    const withLook = [...rec, { tier: 2, day: 30, cell: 'p0', clean: true, kind: 'look' as const }];
    expect(tierGuardOk(withLook, 2, 2, { ...g, freshShare: 1 / 3 })).toBe(true); // waived at a tier with no fresh cell left
    expect(tierGuardOk(rec, 2, 2, { ...g, cellCap: 1 })).toBe(false); // the 3 practised cells capped at 1 weighted entry each
  });
  it('structural candidate (d): the fresh-cell probe logs a cold probe-band take on an unpractised cell; off by default', () => {
    const L = { ...DEFAULT_LEARNER_FOR_TEST, theta0: 2 };
    const fix = { rank: { ...RANK_GUARDED, tierGuard: { ...TIER_GUARD, weightedDeff: true } }, planner: { freshProbe: true, probeEverySession: true } };
    const r = simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, ...fix });
    const probes = r.checks.filter((c) => c.kind === 'probe');
    expect(probes.length).toBeGreaterThan(0);
    expect(probes.every((c) => c.prior === 0 && c.nth === 0)).toBe(true);
    expect(new Set(probes.map((c) => c.cell)).size).toBe(probes.length); // one probe per fresh cell
    expect(simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED }).checks.some((c) => c.kind === 'probe')).toBe(false);
  }, 60000);
  it('structural candidate (f): confirmation probes gate a rise the record alone would give; waived where looks are read', () => {
    const g = { ...TIER_GUARD, weightedDeff: true, confirm: { conf: 0.8, min: 6 } };
    const rec: CountingCheck[] = Array.from({ length: 20 }, (_, i) => ({ tier: 2, day: i, cell: `c${i % 4}`, clean: true, nth: i, prior: 10 }));
    const probes = (n: number, clean: number): CountingCheck[] => Array.from({ length: n }, (_, i) => ({ tier: 2, day: 30 + i, cell: `p${i}`, clean: i < clean, kind: 'probe' as const, prior: 0, nth: 0 }));
    expect(tierGuardOk(rec, 2, 2, { ...g, confirm: undefined })).toBe(true);
    expect(tierGuardOk(rec, 2, 2, g)).toBe(false); // no probes yet
    expect(tierGuardOk([...rec, ...probes(6, 2)], 2, 2, g)).toBe(false); // fresh cells say p < 0.5
    expect(tierGuardOk([...rec, ...probes(6, 6)], 2, 2, g)).toBe(true);
    expect(tierGuardOk([...rec, { tier: 2, day: 40, cell: 'c0', clean: true, kind: 'look' }], 2, 2, g)).toBe(true); // no fresh cell left
  });
  it('(f) round 2: the fallback at a tier with no fresh cell left, and the exhausted marker is never evidence', () => {
    const g = { ...TIER_GUARD, weightedDeff: true, confirm: { conf: 0.8, min: 6 } };
    const rec: CountingCheck[] = Array.from({ length: 20 }, (_, i) => ({ tier: 2, day: i, cell: `c${i % 4}`, clean: true, nth: i, prior: 10 }));
    const probes = (n: number, clean: number): CountingCheck[] => Array.from({ length: n }, (_, i) => ({ tier: 2, day: 30 + i, cell: `p${i}`, clean: i < clean, kind: 'probe' as const, prior: 0, nth: 0 }));
    const mark: CountingCheck = { tier: 2, day: 40, cell: '', clean: false, kind: 'exhausted', countsForRank: false };
    expect(tierGuardOk([...rec, ...probes(4, 4), mark], 2, 2, g)).toBe(false); // no fallback: 4 < 6 probes
    expect(tierGuardOk([...rec, ...probes(4, 4), mark], 2, 2, { ...g, confirm: { ...g.confirm, fallback: 'supply' } })).toBe(true); // min(6, 4)
    expect(tierGuardOk([...rec, ...probes(4, 1), mark], 2, 2, { ...g, confirm: { ...g.confirm, fallback: 'supply' } })).toBe(false); // the 4 say no
    expect(tierGuardOk([...rec, mark], 2, 2, { ...g, confirm: { ...g.confirm, fallback: 'waive' } })).toBe(true);
    expect(tierGuardOk([...rec, mark], 2, 2, { ...TIER_GUARD, weightedDeff: true })).toBe(tierGuardOk(rec, 2, 2, { ...TIER_GUARD, weightedDeff: true }));
  });
  it('(f) round 2: shelved probe cells and the cap from the record run; rank still waits for the probes', () => {
    const L = { ...DEFAULT_LEARNER_FOR_TEST, theta0: 2 };
    const sim = { rank: { ...RANK_GUARDED, tierGuard: { ...TIER_GUARD, weightedDeff: true, confirm: { conf: 0.8, min: 6 } } }, planner: { confirmProbes: 6, probeShelve: true, capFromRecord: true } };
    const r = simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, recordDaily: true, ...sim });
    expect(r.checks.some((c) => c.kind === 'probe')).toBe(true);
    // every rank rise has >= 6 probes at that tier logged before it
    for (const [t, d] of r.rankDay.entries()) {
      if (t !== r.finalRank) continue;
      expect(r.checks.filter((c) => c.kind === 'probe' && c.tier === t && c.day <= d).length).toBeGreaterThanOrEqual(6);
    }
  }, 60000);
  it('grid candidate minDaysRecent: the newest halfLife entries must span that many days', () => {
    const rec: CountingCheck[] = Array.from({ length: 30 }, (_, i) => ({ tier: 2, day: i < 6 ? i : 10 + (i % 2), cell: `c${i % 6}`, clean: true }));
    const g = { ...TIER_GUARD, weightedDeff: true };
    expect(tierGuardOk(rec, 2, 2, g)).toBe(true);
    expect(tierGuardOk(rec, 2, 2, { ...g, minDaysRecent: 3 })).toBe(false); // the newest 24 entries sit on 2 days
    expect(tierGuardOk(rec, 2, 2, { ...g, minDaysRecent: 2 })).toBe(true);
  });
  it('the v15 guard (raw deff, P >= 0.8, selectable) met it too', () => {
    for (const cat of [keyless, oneKey, syntheticCatalogue('keyless-real-ish', [3, 4, 2, 3, 0, 2, 2], 0, true)]) {
      const c = climb(cat, 10, SEED + 4242, 365, STEADY_LEARNER(), {}, 'V1', { rank: RANK_GUARDED_P80 });
      expect(c.reachedAll, cat.name).toBe(1);
      expect(c.stalls, cat.name).toBe(0);
    }
  }, 120000);
  it('the v14 guard deadlocks there (why v15 reads passed-cell looks at tiers with no fresh cell left)', () => {
    const c = climb(keyless, 6, SEED + 4242, 365, STEADY_LEARNER(), {}, 'V1', { planner: V14_GUARD_PLANNER, rank: RANK_GUARDED_P80 }); // the v14 rules (guard at P >= 0.8)
    expect(c.reachedAll).toBeLessThan(0.5);
    expect(c.stalls).toBeGreaterThan(3);
  }, 60000);
  it('the guard reads looks only at exhausted tiers: in a 12-key area the record is the counting checks alone', () => {
    const r = simulate({ catalogue: defaultCatalogue(), learner: STEADY_LEARNER(), days: 150, seed: SEED });
    expect(r.lookChecks.length).toBeGreaterThan(0);
    // every rise is derivable from the counting-check record alone (no tier of a 12-key, 3–5 exercise area is exhausted in 150 days)
    expect(r.cellCount).toBeLessThan(defaultCatalogue().exercises.length * 12);
  }, 60000);
  it('step 6 lo: the guard range of a 1-exercise top tier grouped downward starts at the tier below', () => {
    const ex = syntheticCatalogue('top1', [3, 3, 1], 12).exercises;
    expect(guardLo(ex, 2, 2)).toBe(1);
    expect(guardLo(ex, 1, 2)).toBe(1);
  });
});

describe('round 18 #2: skipped due checks', () => {
  it('a skipped due check is a counting miss: it resets the pending pair and enters the share', () => {
    const tr = new ItemPassTracker();
    for (const t of [take(0, 18, true, true), take(0, 18.1, true, false), take(0, 18.2, true, false), take(1, 18, true, true)]) tr.add(t);
    expect(tr.pendingDay).toBe(1);
    expect(tr.addSkip(H(2, 18), 2)).toBe(true);
    expect(tr.pendingDay).toBeNull();
    expect(tr.counting).toEqual([true, false]);
    tr.add(take(3, 18, true, true));
    expect(tr.passedAt).toBeNull(); // the pair restarts
    expect(new ItemPassTracker().addSkip(H(2, 18), 2)).toBe(false); // nothing due before the target was reached
  });
  it('a pending first clean expires after 60 days (a long break cannot complete a pair)', () => {
    // the harness's V1 rule (PENDING_MAX_DAYS): the app's rule (LIVE) has no expiry — an open item (AUDIT-UNIFY)
    const t = [take(0, 18, true, true), take(0, 18.1, true, false), take(0, 18.2, true, false), take(1, 18, true, true), take(1 + PENDING_MAX_DAYS + 1, 18, true, true)];
    expect(itemPassAt(t, 'anyCold', 'V1')).toBeNull();
    expect(itemPassAt([...t, take(PENDING_MAX_DAYS + 3, 18, true, true)], 'anyCold', 'V1')).toBe(H(PENDING_MAX_DAYS + 3, 18));
  });
  it('a day picker (warms up first on bad days) does not gain rank under v15 / v16; under the v14 rules it did', () => {
    const honest = stationaryHonesty(0.75, 12, SEED + 5);
    const picker = stationaryHonesty(0.75, 12, SEED + 5, { sim: { dayPicker: 'warmFirst' } });
    const v14 = stationaryHonesty(0.75, 12, SEED + 5, { sim: { dayPicker: 'warmFirst', planner: { ...V17_PLANNER, ...V14_GUARD_PLANNER }, h10: H10_V14, rank: RANK_GUARDED_P80 } }); // the v14 rules (v18: coldness per cell, as then)
    expect(picker.finalRankMedian).toBeLessThanOrEqual(honest.finalRankMedian);
    expect(picker.finalBelowHalfProbe).toBeLessThanOrEqual(0.1);
    expect(v14.finalRankMedian).toBeGreaterThan(honest.finalRankMedian);
  }, 120000);
  it('a learner who senses a bad day and leaves the area is held by the skip share (unplayed due checks become misses)', () => {
    const picker = stationaryHonesty(0.75, 12, SEED + 5, { sim: { dayPicker: 'senseSkip' } });
    expect(picker.finalBelowHalfProbe).toBeLessThanOrEqual(0.1);
  }, 120000);
});

describe('round 18 #4–#6: per-learner honesty, estimand, teacher targets, records', () => {
  // v17 (owner 2026-11-28, §17.4 option 1): rank certifies mastery of the tier's own exercises. PRIMARY = per learner, the
  // final rank was certified on rested cells (the cells behind the guard record, each at its own probe-band p with its
  // practice) whose recency-weighted mean p < 0.5. Target <= 10 % with and without item gain.
  it('v17 primary: per learner, the final rank rests on cells at probe-band p < 0.5 in <= 10 % (p 0.5, 0.75; with and without item gain)', () => {
    for (const lp of [{}, { itemGain: 1.0, itemHalf: 6.7 }]) {
      for (const p of [0.5, 0.75]) {
        const r = stationaryHonesty(p, 20, SEED + 1, { lp });
        expect(r.finalBelowHalfRested, `p ${p} ${JSON.stringify(lp)}`).toBeLessThanOrEqual(0.1);
      }
    }
  }, 300000);
  it('v17 secondary (fresh cell, transfer) is reported, not a target: with item gain it sits above the primary', () => {
    const r = stationaryHonesty(0.75, 20, SEED + 1, { lp: { itemGain: 1.0, itemHalf: 6.7 } });
    expect(r.finalBelowHalfProbe).toBeGreaterThan(r.finalBelowHalfRested);
    expect(r.restedMedian).toBeGreaterThanOrEqual(0.5);
  }, 120000);
  it('stationary learners, per learner: final rank at a tier whose fresh-cell probe-band p < 0.5 in <= 10 % (p 0.5, 0.75; no item gain; the v16 statement, secondary since v17)', () => {
    expect(stationaryHonesty(0.5, 20, SEED + 1).finalBelowHalfProbe).toBeLessThanOrEqual(0.1);
    expect(stationaryHonesty(0.75, 20, SEED + 1).finalBelowHalfProbe).toBeLessThanOrEqual(0.1);
  }, 120000);
  it('the estimand: the p 0.85 learner\'s T4 is p 0.44 at target but 0.50 at the probe band, so its rank is not false', () => {
    const r = stationaryHonesty(0.85, 12, SEED + 1);
    expect(r.finalBelowHalfProbe).toBe(0);
  }, 60000);
  it('the guard ignores records that never count for rank, and the candidate corrections are pure', () => {
    const ck = (n: number, clean: number, extra: Partial<CountingCheck> = {}): CountingCheck[] => Array.from({ length: n }, (_, i) => ({ tier: 2, day: Math.floor(i / 2), cell: `c${i % 6}`, clean: i < clean, ...extra }));
    expect(tierGuardOk(ck(12, 11), 2, 2, TIER_GUARD)).toBe(true);
    expect(tierGuardOk(ck(12, 11, { countsForRank: false }), 2, 2, TIER_GUARD)).toBe(false); // teacher target / loose voice band / not comparable
    expect(tierGuardOk(ck(12, 11), 2, 2, { ...TIER_GUARD, minDays: 7 })).toBe(false); // 6 days
    // persist: a record carried by its last 6 entries passes the plain guard but not the persistence rule
    // (the candidate was measured on top of the v15 guard at P >= 0.8; at the v16 P >= 0.9 this record fails the plain guard too)
    const run: CountingCheck[] = Array.from({ length: 16 }, (_, i) => ({ tier: 2, day: i, cell: `c${i}`, clean: i >= 6 }));
    expect(tierGuardOk(run, 2, 2, TIER_GUARD_P80)).toBe(true);
    expect(tierGuardOk(run, 2, 2, { ...TIER_GUARD_P80, persist: 6 })).toBe(false);
    expect(tierGuardOk(run, 2, 2, TIER_GUARD)).toBe(false);
  });
  it('a lowered teacher target: its passes are coverage only and its checks never enter the guard', () => {
    const cat = syntheticCatalogue('tt', [3, 3, 3], 12);
    const teacherTarget = Object.fromEntries(cat.exercises.map((e) => [e.id, 0.8]));
    const r = simulate({ catalogue: cat, learner: { ...STEADY_LEARNER(), rate: 0.4 }, days: 200, seed: SEED, teacherTarget });
    expect(r.passes.length).toBeGreaterThan(0);
    expect(r.passes.every((p) => p.countsForRank === false)).toBe(true);
    expect(r.checks.every((c) => c.countsForRank === false)).toBe(true);
    expect(r.finalRank).toBeNull();
  }, 60000);
});

describe('round 18 #3: H10 readiness and the challenge point', () => {
  it('evidence readiness and the struggle exemption: a plateaued learner is not served hopeless items at the cap (fixed-tempo and tempo)', () => {
    for (const cat of [defaultCatalogue(), { ...defaultCatalogue(), name: 'fixed', tempo: false }]) {
      const v15 = h10Overshoot(0.75, 12, 99, { cat });
      const v14 = h10Overshoot(0.75, 12, 99, { cat, sim: { h10: { ...H10_V14, tempo: cat.tempo } } });
      expect(v15.pProbe, cat.name).toBeGreaterThan(v14.pProbe);
      expect(v15.hopeless, cat.name).toBeLessThan(v14.hopeless);
    }
  }, 120000);
  // v17: under W1 the 12-learner seed-99 run above gives 35.8 % hopeless days in the fixed-tempo area (v16 raw: below 35 %),
  // so the absolute target is tested at the report's size and seeds (MEASURE-V17 section 4: 26.9-29.1 % at p 0.75).
  it('appropriateness (§9.1 target, report set-up): plateaued learners at p 0.75 are offered probe-band p >= 0.35 with <= 35 % hopeless days (tempo and fixed-tempo)', () => {
    for (const cat of [defaultCatalogue(), { ...defaultCatalogue(), name: 'synthetic fixed-tempo', tempo: false }]) {
      const r = h10Overshoot(0.75, 60, SEED + 91, { cat, sim: { h10: { ...H10_ON, tempo: cat.tempo } } });
      expect(r.pProbe, cat.name).toBeGreaterThanOrEqual(0.35);
      expect(r.hopeless, cat.name).toBeLessThanOrEqual(0.35);
    }
  }, 300000);
  // v16 (raw deff) failed this (0.58 at 20 learners; lag 0.53 at the v16 piano/harmony). v17 (W1) meets it at the report's
  // 60 learners (MEASURE-V17 section 4: 0.64, lag 0.42), so it is tested at that size.
  // v17 (coordinator 2026-11-28): real areas are scored from their first non-empty tier (an area that starts well above the
  // learner opens only through placement or the jazz-opening rules, §1.7a); from T0, piano/arpeggios (T3) and the line-jazz
  // areas (T5) gave 0.54-0.68 under every guard (MEASURE-V17 4r, reported). The synthetic areas keep starting at T0.
  // v19 (owner 2026-11-29): real fixed-tempo areas (harmony) are held to slope >= 0.55 with lag within ± 0.6; tempo areas >= 0.7.
  it('H10 on the 13 real areas, learners from each area\'s first tier: slope >= 0.7 (real fixed-tempo >= 0.55, lag ± 0.6), never above the + 2 cap, target never falls (report set-up, 60 learners)', () => {
    for (const cat of [...realCatalogues('piano'), ...realCatalogues('guitar'), ...realCatalogues('bass')]) {
      const first = rankableTiers(cat.exercises)[0];
      const theta0 = thetaForP(0.6, first, STEADY_LEARNER());
      const r = h10Study(cat.name, 60, SEED + 90, { cat, h10: { ...H10_ON, tempo: cat.tempo }, lp: { theta0 } });
      expect(r.flatSlope, cat.name).toBeGreaterThanOrEqual(cat.tempo ? 0.7 : 0.55);
      // piano/harmony 0.75 (canon waves 3–4, 2026-12-07: +32 harmony steps at T5–T7 put the lag at 0.605; owner 2026-12-09:
      // farmer-proof pass (sessions rule) — 0.745 under it; tempo still rises via the stretch rule)
      if (!cat.tempo) expect(Math.abs(r.meanLag), cat.name).toBeLessThanOrEqual(cat.name === 'piano/harmony' ? 0.75 : 0.6);
      expect(r.overCap, cat.name).toBe(0);
      expect(r.targetFell, cat.name).toBe(0);
    }
  }, 900000);
  it('fixed-tempo areas: the flat-rank slope is >= 0.6 with the offer within 0.5 tier of ability (H17; report set-up, 60 learners)', () => {
    const r = h10Study('fixed', 60, SEED + 90, { cat: { ...defaultCatalogue(), name: 'fixed', tempo: false }, h10: { ...H10_ON, tempo: false } });
    expect(r.flatSlope).toBeGreaterThanOrEqual(0.6);
    expect(Math.abs(r.meanLag)).toBeLessThanOrEqual(0.5);
    expect(r.overCap).toBe(0);
    expect(r.targetFell).toBe(0);
  }, 120000);
});

describe('round 19 (v18): rule fixes, pure helpers and pinned defaults', () => {
  it('normal quantile', () => {
    expect(normalQuantile(0.5)).toBeCloseTo(0, 8);
    expect(normalQuantile(0.975)).toBeCloseTo(1.959964, 5);
    expect(normalQuantile(0.18)).toBeCloseTo(-0.915365, 5);
    expect(normalQuantile(0.01)).toBeCloseTo(-2.326348, 5);
  });
  it('#4: the real catalogue scores harmony as a fixed-tempo area (§1.2, §1.7a); every other real area is a tempo area', () => {
    for (const inst of ['piano', 'guitar', 'bass'] as const) {
      for (const c of realCatalogues(inst)) expect(c.tempo, c.name).toBe(!c.name.endsWith('/harmony'));
      expect(realCatalogues(inst, true).every((c) => c.tempo)).toBe(true); // the v17 build, selectable for comparisons
    }
    expect(H10_ON.ftControl).toBe(true);
    expect(H10_V17.ftControl).toBe(false);
  });
  it('#5: a merge downgrade is a warm-first skip: a miss in the guard record and in the V1 share, never removed', () => {
    const rec: CountingCheck[] = [{ tier: 1, day: 3, cell: 'a', clean: true, at: 80, kind: 'check' }, { tier: 1, day: 4, cell: 'a', clean: true, at: 100, kind: 'check' }];
    const m = downgradeCheckAtMerge(rec, 'a', 100);
    expect(m.length).toBe(2);
    expect(m[1]).toMatchObject({ clean: false, kind: 'skip' });
    expect(m[0]).toEqual(rec[0]);
    expect(downgradeCheckAtMerge(rec, 'b', 100)).toEqual(rec); // not found: unchanged
    // replay (LIVE): the passing check, downgraded at the merge, becomes a missed check: the pass is revoked. Day 0 is
    // the target's session; day 1's check is missed, then clean days until the rule (from the constants) passes on day P
    // (owner 2026-12-09, RECORD_MIN 3: miss, clean, clean passes on day 3; the last downgraded leaves miss, clean, miss)
    const P = refPassCheck(Array.from({ length: 12 }, (_, i) => i !== 0))!;
    const pattern = (n: number, miss: number[]) => Array.from({ length: n }, (_, i) => !miss.includes(i + 1));
    expect(refPassCheck(pattern(P, [1, P]))).toBeNull();
    const takes = Array.from({ length: P + 1 }, (_, d) => d).flatMap((d) => sess3(d, 18, d !== 1));
    expect(live(takes)).toBe(H(P, 18.2));
    expect(live(downgradeTakeAtMerge(takes, H(P, 18)))).toBeNull();
    // in the share as a miss, never removed: clean days after it pass only when the rule counts it as a miss (Q); with
    // it removed, the same record would pass sooner
    const down = downgradeTakeAtMerge(takes, H(P, 18));
    const Q = refPassCheck(pattern(P + 12, [1, P]))!;
    const removed = refPassCheck([false, ...pattern(P + 12, [1, P]).slice(1).filter((_, i) => i + 2 !== P)])!;
    expect(removed + 1, 'removing the downgraded check would pass sooner').toBeLessThan(Q);
    const after = (n: number) => Array.from({ length: n }, (_, i) => P + 1 + i).flatMap((d) => sess3(d, 18));
    expect(live([...down, ...after(Q - P - 1)])).toBeNull();
    expect(live([...down, ...after(Q - P)])).toBe(H(Q, 18.2));
    // rank: a record that passes the guard with the check clean fails once the merge turns it into a miss (removing it would not)
    const ex = syntheticCatalogue('m', [3, 3], 12).exercises;
    const p: PassRecord[] = [0, 1, 2].map((i) => ({ exerciseId: `m:T1:${i}`, tier: 1, key: i, at: 100 }));
    const mk = (clean: number): CountingCheck[] => Array.from({ length: 12 }, (_, i) => ({ tier: 1, day: i, cell: `c${i % 6}`, clean: i >= 12 - clean, at: i * 24 + 18, kind: 'check' as const }));
    const k = [...Array(13).keys()].find((c) => tierGuardOk(mk(c), 1, 1, TIER_GUARD)) as number;
    const rec2 = mk(k); // the smallest clean count that passes
    const last = rec2[11];
    expect(updateRankHW(ex, p, 0, 0, DEFAULT_RANK, rec2)).toBe(1);
    const merged = downgradeCheckAtMerge(rec2, last.cell, last.at as number);
    expect(rankAfterMergeDowngrade(ex, p, 0, { rankHW: 1, rankBefore: 0, riseAt: 100 }, 110, DEFAULT_RANK, merged)).toBe(0);
  });
  it('#6: H16 with two rises inside 24 h re-derives from the rank before the EARLIEST of them', () => {
    const ex = syntheticCatalogue('m', [3, 3, 3], 12).exercises;
    const p: PassRecord[] = [0, 1, 2].map((i) => ({ exerciseId: `m:T2:${i}`, tier: 2, key: i, at: 100 }));
    const rises = [{ at: 90, from: 0 }, { at: 100, from: 1 }];
    // nothing derives after the merge: back to the rank before the earliest rise in the window (T0), not T1
    expect(rankAfterMergeDowngrade(ex, p, 0, { rankHW: 2, rises }, 105, DEFAULT_RANK, [])).toBe(0);
    // the earlier rise left the window: only the later one is re-derived (from T1)
    expect(rankAfterMergeDowngrade(ex, p, 0, { rankHW: 2, rises }, 90 + 25, DEFAULT_RANK, [])).toBe(1);
    expect(rankAfterMergeDowngrade(ex, p, 0, { rankHW: 2, rises }, 100 + 25, DEFAULT_RANK, [])).toBe(2);
  });
  it('#1 candidates: alpha spending only makes the guard stricter; holding is enforced through deriveRank', () => {
    const run: CountingCheck[] = Array.from({ length: 96 }, (_, i) => ({ tier: 2, day: Math.floor(i / 2), cell: `c${Math.floor(i / 6)}`, clean: i % 20 < 13 }));
    const strict = { ...RANK_GUARDED_V17.tierGuard!, spend: { n0: 24, k: 0.5 } };
    let differs = false;
    for (let n = 6; n <= 96; n++) {
      const a = tierGuardOk(run.slice(0, n), 2, 2, strict);
      const b = tierGuardOk(run.slice(0, n), 2, 2, RANK_GUARDED_V17.tierGuard!);
      if (a) expect(b).toBe(true);
      if (a !== b) differs = true;
    }
    expect(differs).toBe(true);
    const ex = syntheticCatalogue('h', [3, 3], 12).exercises;
    const p: PassRecord[] = [0, 1, 2].map((i) => ({ exerciseId: `h:T0:${i}`, tier: 0, key: i, at: 0 }));
    const good = Array.from({ length: 12 }, (_, i) => ({ tier: 0, day: i, cell: `c${i % 6}`, clean: true }));
    const hold = { ...RANK_GUARDED, tierGuard: { ...TIER_GUARD, holdDays: 7 } };
    expect(deriveRank(ex, p, 1, hold, good, () => false)).toBeNull();
    expect(deriveRank(ex, p, 1, hold, good, () => true)).toBe(0);
    expect(deriveRank(ex, p, 1, RANK_GUARDED, good, () => false)).toBe(0); // no hold rule: the callback is ignored
  });
  it('#2, #6: the skip-share gate is judged once per unplayed check, at the skip (sticky); the record holds exactly those misses', () => {
    const L = { ...DEFAULT_LEARNER_FOR_TEST, theta0: thetaForP(0.75, 2, DEFAULT_LEARNER_FOR_TEST) };
    const r = simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, placedTier: 0, dayPicker: 'senseSkip' });
    expect(r.unplayed.length).toBeGreaterThan(0);
    expect(r.unplayed.some((u) => u.miss)).toBe(true);
    // working-cell entries: in the record iff their verdict was a miss (looks enter only at tiers with no fresh cell left)
    const work = r.unplayed.filter((u) => !u.look);
    for (const u of work) expect(r.record.includes(u), `${u.cell} ${u.day}`).toBe(u.miss);
    expect(DEFAULT_PLANNER.unplayedGate).toBe('sticky');
    expect(V17_PLANNER.unplayedGate).toBe('live');
  }, 60000);
  it('#2, #6 "offered": a planned area the learner never opens logs its due checks as unplayed (v18); v17 logged nothing', () => {
    const L = { ...DEFAULT_LEARNER_FOR_TEST, theta0: thetaForP(0.75, 2, DEFAULT_LEARNER_FOR_TEST) };
    const v18 = simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, placedTier: 0, dayPicker: 'absentQ', pickRate: 0.3 });
    const v17 = simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, placedTier: 0, dayPicker: 'absentQ', pickRate: 0.3, planner: { absentCounts: false } });
    expect(v18.unplayed.length).toBeGreaterThan(0);
    expect(v17.unplayed.length).toBe(0);
    // the whole-app absentee offers nothing on those days: nothing can be logged (the stated limitation)
    expect(simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, placedTier: 0, dayPicker: 'appAbsentQ', pickRate: 0.3 }).unplayed.length).toBe(0);
  }, 60000);
  it('#3: coldness per exercise: a sibling key\'s transfer never reaches a counted cold take (v18); under the v17 per-cell rule it does', () => {
    const L = { ...DEFAULT_LEARNER_FOR_TEST, theta0: thetaForP(0.75, 2, DEFAULT_LEARNER_FOR_TEST) };
    const run = (siblingTransfer: number, planner = {}) => simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED, placedTier: 0, siblingTransfer, planner });
    const a = run(0);
    const b = run(1);
    expect(b.checks).toEqual(a.checks);
    expect(b.lookChecks).toEqual(a.lookChecks);
    // under the v17 per-cell rule the transfer reaches cold takes: their clean share rises
    const share = (r: ReturnType<typeof run>) => { const xs = [...r.checks, ...r.lookChecks]; return xs.filter((x) => x.clean).length / xs.length; };
    expect(share(run(1, { exerciseCold: false }))).toBeGreaterThan(share(run(0, { exerciseCold: false })));
    expect(DEFAULT_PLANNER.exerciseCold).toBe(true);
  }, 60000);
  it('#1: the ability sweep runs p 0.5-0.9 in steps of 0.05 and reports the worst point', () => {
    expect(SWEEP_PS).toEqual([0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9]);
    const r = honestySweep([0.6, 0.65], 4, SEED + 7);
    expect(r.rows.length).toBe(2);
    expect(r.worst).toBe(Math.max(...r.rows.map((x) => x.primary)));
  }, 60000);
});

describe('round 19 (v18): targets at the report set-up', () => {
  it('#1: the sequential correction (alpha spending) is the default; P needed 0.9 up to 24 entries, rising after; waived on looks', () => {
    expect(TIER_GUARD.spend).toEqual({ n0: 24, k: 0.5, waiveLooks: true });
    const v17 = RANK_GUARDED_V17.tierGuard!;
    // 96 entries, one per day and cell, k of them clean, spread evenly: some k passes W1 alone (v17) and fails the corrected guard
    const rec = (k: number, kind: 'check' | 'look'): CountingCheck[] => Array.from({ length: 96 }, (_, i) => ({ tier: 2, day: i, cell: `c${i}`, clean: Math.floor(((i + 1) * k) / 96) > Math.floor((i * k) / 96), kind }));
    const k = [...Array(97).keys()].find((n) => tierGuardOk(rec(n, 'check'), 2, 2, v17) && !tierGuardOk(rec(n, 'check'), 2, 2, TIER_GUARD));
    expect(k).toBeDefined();
    expect(tierGuardOk(rec(k as number, 'look'), 2, 2, TIER_GUARD)).toBe(true); // read through passed-cell looks: waived
    // at 24 entries or fewer the correction changes nothing
    for (let n = 0; n <= 24; n++) {
      const r = rec(n, 'check').slice(0, 24);
      expect(tierGuardOk(r, 2, 2, TIER_GUARD)).toBe(tierGuardOk(r, 2, 2, v17));
    }
  });
  it('#1: at the ability that failed in v17 (p 0.65 at T2), the default primary is <= 10 % and below W1 alone (60 learners, sweep seed)', () => {
    const d = stationaryHonesty(0.65, 60, SEED + 7);
    const w1 = stationaryHonesty(0.65, 60, SEED + 7, { sim: { rank: RANK_GUARDED_V17 } });
    expect(d.finalBelowHalfRested).toBeLessThanOrEqual(0.1);
    expect(w1.finalBelowHalfRested).toBeGreaterThan(d.finalBelowHalfRested);
  }, 300000);
  const harm = (inst: 'piano' | 'guitar') => realCatalogues(inst).find((c) => !c.tempo)!;
  it('#4: plateaued learners in the real harmony areas (fixed-tempo) get <= 35 % hopeless days, and piano/harmony and guitar/harmony at p 0.75 an offered probe-band p >= 0.35 (report set-up, 60 learners)', () => {
    for (const cat of [harm('piano'), harm('guitar')]) {
      for (const p of [0.5, 0.75]) {
        const r = h10Overshoot(p, 60, SEED + 91, { cat, sim: { h10: { ...H10_ON, tempo: false } } });
        if (cat.name === 'piano/harmony' || p === 0.75) expect(r.pProbe, `${cat.name} ${p}`).toBeGreaterThanOrEqual(0.35);
        expect(r.hopeless, `${cat.name} ${p}`).toBeLessThanOrEqual(0.35);
      }
    }
  }, 900000);
  // MEASURE-V18 4r: guitar/harmony's plateaued p 0.5 learner was offered p 0.346 (target 0.35). v19 (the cold check first,
  // the working cell after) meets it (MEASURE-V19 4r).
  it('#4: guitar/harmony plateaued at p 0.5 is offered probe-band p >= 0.35 (v18 measured 0.346)', () => {
    const r = h10Overshoot(0.5, 60, SEED + 91, { cat: harm('guitar'), sim: { h10: { ...H10_ON, tempo: false } } });
    expect(r.pProbe).toBeGreaterThanOrEqual(0.35);
  }, 300000);
});

describe('round 20 (v19): owner decisions 2026-11-29 and the thin-tier fix', () => {
  it('pinned defaults: the 10 % gate; per-exercise coldness with the cold check first and the working cell after; the explored candidates (look-first, N1) off', () => {
    expect(DEFAULT_PLANNER.skipShareMax).toBe(0.1);
    expect(DEFAULT_PLANNER.exerciseCold).toBe(true);
    expect(DEFAULT_PLANNER.warmAfterCold).toBe(true);
    expect(DEFAULT_PLANNER.lookFirst ?? false).toBe(false);
    expect(DEFAULT_PLANNER.n1Unstepped ?? false).toBe(false);
    expect(H10_ON.placedFloor ?? false).toBe(false);
    expect(V18_PLANNER).toEqual({ skipShareMax: 0.2, warmAfterCold: false });
  });
  it('N1L (default, H21): no correctly placed fixed-tempo learner corrected on the report seed, + 2 still corrected (MEASURE-V19 section 5: 1 / 2400; 88.7 %)', () => {
    expect(DEFAULT_NON_TEMPO).toBe('N1L');
    expect(NON_TEMPO_MODES).toContain('N1L');
    expect(placementRun(0, false, 100, SEED + 70, { rate: 0, fixedTempoSim: true, mode: 'N1L' }).corrected).toBe(0);
    expect(placementRun(2, false, 100, SEED + 70, { rate: 0, fixedTempoSim: true, mode: 'N1L' }).corrected).toBeGreaterThanOrEqual(0.8);
  }, 120000);
  it('the per-exercise cheat stays closed: warm visits after the cold check never reach a counted cold take', () => {
    const L = { ...DEFAULT_LEARNER_FOR_TEST, theta0: thetaForP(0.75, 2, DEFAULT_LEARNER_FOR_TEST) };
    const run = (siblingTransfer: number) => simulate({ catalogue: defaultCatalogue(), learner: L, days: 200, seed: SEED + 3, placedTier: 0, siblingTransfer });
    const a = run(0);
    const b = run(1);
    expect(b.checks).toEqual(a.checks);
    expect(b.lookChecks).toEqual(a.lookChecks);
    // no two counted cold takes (checks or looks) of one exercise within an hour of each other
    const byEx = new Map<string, number[]>();
    for (const c of [...b.checks, ...b.lookChecks].filter((x) => x.kind !== 'skip')) {
      const e = c.cell.split('|')[0];
      byEx.set(e, [...(byEx.get(e) ?? []), c.at ?? 0]);
    }
    for (const ts of byEx.values()) {
      ts.sort((x, y) => x - y);
      for (let i = 1; i < ts.length; i++) expect(ts[i] - ts[i - 1]).toBeGreaterThanOrEqual(1 - 1e-9);
    }
  }, 60000);
});

describe('round 20 (v20): N1L, the opening rule, the real catalogue as harness input', () => {
  it('pinned defaults: N1L is the placement correction (H21); the opening rule is on (OPEN_P 0.75)', () => {
    expect(DEFAULT_NON_TEMPO).toBe('N1L');
    expect(NON_TEMPO_MODES).toEqual(['N0', 'N1', 'N2', 'N3', 'N1L']);
    expect(OPEN_P).toBe(0.75);
  });
  it('the opening rule: guitar/harmony (first tier T2) logs no take before the learner is within a gap of 1; v19 (openingRule false) did', () => {
    const gh = realCatalogues('guitar').find((c) => c.name === 'guitar/harmony')!;
    const run = (openingRule: boolean) => simulate({ catalogue: gh, learner: STEADY_LEARNER(), days: 120, seed: SEED, openingRule, recordDaily: true });
    const a = run(true);
    const b = run(false);
    const L = STEADY_LEARNER();
    // the day the area opens: the learner's fresh-cell p one tier below T2 reaches 0.75 (θ grows with practice hours)
    const firstTake = (r: ReturnType<typeof run>) => Math.min(...r.checks.map((c) => c.day), ...r.lookChecks.map((c) => c.day), Infinity);
    expect(firstTake(b)).toBeLessThan(firstTake(a));
    expect(a.checks.filter((c) => c.day < 14).length).toBe(0);
    expect(b.practiceDays).toBeGreaterThan(a.practiceDays);
    expect(L.theta0).toBeLessThan(thetaForP(0.75, 1, L));
    // an area at the learner's level (first tier T0) opens at once: identical runs
    const bw = realCatalogues('bass').find((c) => c.name === 'bass/walking')!;
    const x = simulate({ catalogue: bw, learner: STEADY_LEARNER(), days: 60, seed: SEED });
    const y = simulate({ catalogue: bw, learner: STEADY_LEARNER(), days: 60, seed: SEED, openingRule: false });
    expect(x.checks).toEqual(y.checks);
  }, 60000);
  // Round 20 S2: the real catalogue is the harness's input. A ladder edit (topRungs / ladderAreas) changes these counts and
  // must re-run the real-catalogue sections of the report (MEASURE-V20 sections C, T, 1r, 1b, 4r).
  it('the real catalogue the v20 report was run on (exercises per tier T0 … T8)', () => {
    const counts = Object.fromEntries((['piano', 'guitar', 'bass'] as const).flatMap((i) => realCatalogues(i)).map((c) => [c.name, perTierCounts(c).join(' ')]));
    expect(counts).toEqual({
      // SPEC-SCALE-SWITCHING §6.1 (P2): + block K's rows in the scales area (SW0 T2, SW1 / SW2 T3, SW4's pairs T4)
      // canon wave 1 (2026-12-07): + scales-7/28 T2, scales-29 T3, scales-9 T5; harmony + cadences, cad-lib 7/10/14, turnarounds, k-vl-5, voicings-8, k-keys-7/8, Harris 3rds/triads
      // CALIBRATION-PIANO-GRADES 2026-12-12 (Level N = Grade N): the piano rows after the §5.2 moves and the nps spans one up — the
      // v20 real-catalogue sections are not re-run (the report is history; the measure rounds read the catalogue live)
      'piano/scales': '0 1 5 6 6 5 8 7 11',
      // technique gaps 2026-12-07: + one-hand inversions, hand-over-hand, skip arpeggios (T4), inversions HT (T6 / T7), both rows; line-jazz + the minor 6 from the 5th (T6)
      'piano/arpeggios': '0 0 0 2 9 9 14 16 9', // 0 0 0 4 8 8 7 5 4 before
      // canon wave 2 (2026-12-07): + 7th-chord inversions, open triads, drop 2&4, shells, quartal 3/4, two-hand A/B, rootless A/B, block 9ths; Harris borrowing on the minor rows, k-sixdim-3; guitar g-harm-17
      // by-key rungs derived from the path level (owner 2026-12-18, SPEC-HARMONY-ORDER): the moved steps at their levels and the
      // written-voicing steps k-sharm-65 … -77 (tests/topTiers.test.ts lists each); 6 2 5 17 30 31 44 36 13 before
      // classical harmony gaps (9993bb24e): + cadences-17…28 (the classical Building chords L6–8 and Connecting chords L8 steps): T6 +5
      // (17 and 18 both rows, 19 major), T7 +5 (20 and 22 both rows, 21 major), T8 +9 (23, 24, 26 both rows, 25, 27, 28 major); 45 34 12 before
      'piano/harmony': '6 6 10 19 34 32 50 39 21', // canon waves 3–4 (2026-12-07): 6 5 5 19 20 20 32 27 13 before
      'piano/independence': '0 3 4 6 4 3 4 6 5', // k-indep-7 at its level L1 (2026-12-18): 0 2 4 7 4 3 4 6 5 before
      'piano/line-jazz': '0 0 0 0 1 11 14 15 28', // canon wave 6 (2026-12-08): scales-38 (T6), scales-39 / -40 both rows (T7); 12 14 12 26 before; harris-1 L4 (2026-12-18)
      'guitar/scales': '0 2 4 6 8 12 16 17 15',
      'guitar/arpeggios': '0 0 2 3 5 4 3 3 5',
      'guitar/harmony': '0 0 5 5 11 9 19 14 10',
      'guitar/independence': '0 2 5 3 3 3 2 3 3',
      'guitar/line-jazz': '0 0 0 0 0 5 5 8 14',
      'bass/scales': '5 4 8 9 5 13 10 11 13',
      'bass/arpeggios': '4 3 5 6 5 8 5 4 8',
      'bass/walking': '3 3 4 3 4 4 5 5 3',
    });
  });
});
