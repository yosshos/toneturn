// The musical floor in the simulation (owner 2026-12-09): the classic coach (A) and the scheduler (B) with the raw ♩30
// (before) and the per-passage floor (after), six learner types × 8 seeds, on the Minuet (8ths, ♩140) and Behr "In May"
// (quarters, its derived ♩96). PIECE_SIM_PRINT=1 prints the table. The simulated learner has no "too slow is harder"
// term (its clean chance only rises as the tempo falls), so the floor can only cost it here: the check is that it costs
// little where the floor binds, and nothing where it does not. 2026-12-09 (8 seeds): minuet A 542 → 538 min, B 443 → 451;
// In May B 320 → 374 min, struggle 11 % → 57 % (a miss at the floor now goes to an untimed pass); In May A 315 → 295 min,
// reach 1.00 → 0.85 (0.00 before the classic coach's untimed fallback at the floor).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { BPS_TUNED } from '../src/engine/piece/bps';
import { metricsOf, PieceLearner, PROFILES, runPolicy, shapeOf, type Metrics } from '../src/engine/measure/sim/pieceSim';
import { mulberry32 } from '../src/engine/measure/sim/prng';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const inMay = parseMusicXml(readFileSync('src/content/library/behr-in-may.musicxml', 'utf8'));
// 2026-12-24: "In May" on 32 seeds, the same bar: at 8 its reach moved by a single learner (0.6875 against 0.7).
const seedsOf = (n: number) => Array.from({ length: n }, (_, i) => (20261209 + 7919 * (i + 1)) >>> 0);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const H = 42;

function pooled(sh: ReturnType<typeof shapeOf>, pol: 'A' | 'B', floors: boolean, n: number) {
  const ms: Metrics[] = [];
  for (const p of PROFILES)
    for (const s of seedsOf(n)) {
      const learner = new PieceLearner(sh, mulberry32(s), p);
      ms.push(metricsOf(runPolicy(pol, sh, learner, { days: H, sessionSec: 25 * 60, stopAtMastery: true, floors, ...(pol === 'B' ? { bps: BPS_TUNED } : {}) }), H * 25, H));
    }
  return { minutes: mean(ms.map((m) => m.minutes)), reached: mean(ms.map((m) => m.reached)), struggle: mean(ms.map((m) => m.lowRateShare)), missRun: mean(ms.map((m) => m.maxMissStreak)) };
}

describe('the musical floor in the simulation', () => {
  for (const [name, piece, target] of [['minuet', minuet, 140], ['in-may', inMay, 96]] as const)
    it(`${name}: minutes to even mastery and the struggle share, before → after`, { timeout: 600_000 }, () => {
      const sh = shapeOf(piece, target);
      for (const pol of ['A', 'B'] as const) {
        const n = name === 'in-may' ? 32 : 8;
        const b = pooled(sh, pol, false, n);
        const a = pooled(sh, pol, true, n);
        if (process.env.PIECE_SIM_PRINT)
          console.log(`${name} ${pol}: minutes ${b.minutes.toFixed(0)} → ${a.minutes.toFixed(0)}, reached ${b.reached.toFixed(2)} → ${a.reached.toFixed(2)}, struggle ${(b.struggle * 100).toFixed(1)}% → ${(a.struggle * 100).toFixed(1)}%, longest miss run ${b.missRun.toFixed(1)} → ${a.missRun.toFixed(1)}`);
        // In May on the classic coach (A, the app's backward-chaining plans): a miss at the floor goes untimed (floorFree,
        // spotRep); 2026-12-09 reach 0.00 → 0.85, 315 → 295 min. Its hard-spot learners still stall at the ♩77 floor (the
        // sim learner learns only near its clean tempo and has no "too slow is harder" term) — the check holds that gain.
        // SPEC-PRACTICE-LOOP P5: A is now the app's plan on the loop (the classic coach is gone); 2026-12-11, 8 seeds: reach
        // with the floor 0.73 (the classic coach's untimed fallback held 0.85; the loop's untimed pass at the floor teaches
        // this sim learner nothing — it learns only near its clean tempo). Open, reported: the check holds the 0.7.
        if (name === 'in-may' && pol === 'A') expect(a.reached).toBeGreaterThanOrEqual(0.7);
        else expect(a.reached).toBeGreaterThanOrEqual(b.reached - 0.05);
      }
    });
});
