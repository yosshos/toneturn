// The balanced-piece-practice simulation (scripts/measure-piece-balance.ts; .claude/docs-src/pedagogy/
// balanced-piece-practice.md §4/§6) stays compiling and running: a tiny run of each scheduler on the minuet.
// Measurement only — nothing here is app behaviour.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { fitLog, metricsOf, PieceLearner, PROFILES, resizePiece, runPolicy, shapeOf, type LogTake } from '../src/engine/measure/sim/pieceSim';
import { Bps } from '../src/engine/measure/sim/pieceBps';
import { BPS_TUNED } from '../src/engine/piece/bps';
import { emptyRate } from '../src/engine/mastery/learnerRate';
import { mulberry32 } from '../src/engine/measure/sim/prng';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));

describe('piece balance simulation (tiny)', () => {
  it('the minuet shape: 16 units, its repeats share skills', () => {
    const sh = shapeOf(minuet, 140);
    expect(sh.units).toHaveLength(16);
    expect(sh.nSkills).toBeLessThan(sh.nBars);
    expect(sh.skill[16]).toBe(sh.skill[0]);
    expect(shapeOf(resizePiece(minuet, 32), 140, false).nSkills).toBe(32);
  });

  it('A (the coach), B and C each run two short days on the same learner and give finite metrics', () => {
    const sh = shapeOf(minuet, 140);
    for (const pol of ['A', 'B', 'C'] as const) {
      const learner = new PieceLearner(sh, mulberry32(7), PROFILES[2]);
      const r = runPolicy(pol, sh, learner, { days: 2, sessionSec: 4 * 60, bps: { openWhenAlone: true } });
      expect(r.recs.length).toBeGreaterThan(5);
      const m = metricsOf(r, 8, 2);
      expect(m.cleanRate).toBeGreaterThanOrEqual(0);
      expect(m.cleanRate).toBeLessThanOrEqual(1);
      expect(m.longestSpot).toBeGreaterThan(0);
      if (pol === 'C') expect(m.zoomsPerSession).toBe(0);
    }
  });

  it('the BPS estimate rises on clean takes and falls on a miss in one bar only', () => {
    const b = new Bps([{ from: 0, to: 3 }, { from: 4, to: 7 }], [0], 100);
    b.startSession(0, 600);
    const mu0 = b.est[1].mu;
    const notes = { 0: 4, 1: 4, 2: 4, 3: 4 };
    b.observe({ from: 0, to: 3, bpm: 60, ctx: false }, { barErrors: {}, barNotes: notes });
    expect(b.est[1].mu).toBeGreaterThan(mu0);
    const before = b.est.map((e) => e.mu);
    b.observe({ from: 0, to: 3, bpm: 60, ctx: false }, { barErrors: { 2: 3 }, barNotes: notes });
    expect(b.est[2].mu).toBeLessThan(before[2]);
    expect(b.est[0].mu).toBeGreaterThanOrEqual(before[0]);
  });

  it('the log fit runs on a tiny log', () => {
    const log: LogTake[] = [
      { at: '2026-12-01T10:00:00Z', chunk: 'c0', tempo: 70, acc: 1, clean: true },
      { at: '2026-12-01T10:01:00Z', chunk: 'c0', tempo: 80, acc: 0.8, clean: false, bar: 2 },
      { at: '2026-12-02T10:00:00Z', chunk: 'c0', tempo: 75, acc: 1, clean: true },
    ];
    const f = fitLog(log, { c0: [0, 3] }, 140, [0, 1, 2, 3], [0.04]);
    expect(f.c0).toHaveLength(4);
    expect(f.observed.every(Boolean)).toBe(true);
    expect(Number.isFinite(f.ll)).toBe(true);
  });
});

// 2026-12-08: the built scheduler (piece/bps.ts BPS_TUNED, what the app runs) against the classic coach, and the learner
// rate. Full numbers: scripts/measure-piece-rate.ts.
describe('the built Balanced Piece Spiral vs the classic coach (small sim)', () => {
  const sh64 = shapeOf(minuet, 140);
  const sh32 = shapeOf(resizePiece(minuet, 32), 140, false);
  const run = (sh: ReturnType<typeof shapeOf>, prof: (typeof PROFILES)[number], pol: 'A' | 'B', seed: number, o: Partial<Parameters<typeof runPolicy>[3]> = {}) => {
    const learner = new PieceLearner(sh, mulberry32(seed), prof);
    const r = runPolicy(pol, sh, learner, { days: 42, sessionSec: 25 * 60, stopAtMastery: true, ...o });
    return { m: metricsOf(r, 42 * 25, 42), rate: r.rate };
  };
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const seeds = [1, 2, 3, 4].map((i) => (20261208 + 7919 * i) >>> 0);
  // (one profile alone: 24 seeds. On 4 to 6 the noise of the step that follows how clean a take was is larger than what is compared)
  const many = Array.from({ length: 24 }, (_, i) => (20261208 + 7919 * (i + 1)) >>> 0);

  // SPEC-PRACTICE-LOOP P5: A is no longer the classic coach — it is the app's plan, which runs on the loop (the same
  // scheduler B models). The classic-vs-B gate is retired; the check is now that the app (A) and the sim's model of its
  // scheduler (B) agree, pooled over the six profiles (2026-12-11, 4 seeds: reach 1.00 / 1.00, 301 / 285 min, struggle
  // 25.5 % / 23.9 %, longest miss run 3.6 / 3.6, longest spot 11.7 / 11.5). (The classic coach was 542 min here.)
  it('A (the app, on the loop) agrees with B (the sim’s model of the scheduler) on mastery and frustration, pooled over the six profiles', () => {
    const A = PROFILES.flatMap((p) => seeds.map((s) => run(sh64, p, 'A', s).m));
    const B = PROFILES.flatMap((p) => seeds.map((s) => run(sh64, p, 'B', s, { bps: BPS_TUNED }).m));
    const [a, b] = [A, B].map((ms) => ({ reached: mean(ms.map((m) => m.reached)), minutes: mean(ms.map((m) => m.minutes)), low: mean(ms.map((m) => m.lowRateShare)), miss: mean(ms.map((m) => m.maxMissStreak)), spot: mean(ms.map((m) => m.longestSpot)) }));
    const msg = JSON.stringify({ a, b });
    expect(a.reached, msg).toBeGreaterThanOrEqual(b.reached - 0.05);
    expect(a.minutes, msg).toBeLessThanOrEqual(b.minutes * 1.1);
    expect(a.low, msg).toBeLessThanOrEqual(b.low + 0.03);
    expect(a.miss, msg).toBeLessThanOrEqual(b.miss + 0.5);
    expect(a.spot, msg).toBeLessThanOrEqual(b.spot + 1.5);
  }, 120_000);

  it('fast learners: B is as fast as A, and the rate carried from an earlier piece keeps it there on the next piece', () => {
    const fast = PROFILES.find((p) => p.name === 'fast')!;
    const ss = many;
    const carried = ss.map((s) => run(sh32, fast, 'B', s ^ 0x55, { bps: BPS_TUNED, rate: emptyRate('piece'), stopAtMastery: false }).rate!);
    expect(mean(carried.map((r) => r.applied))).toBeGreaterThan(1.03);
    const A = mean(ss.map((s) => run(sh64, fast, 'A', s).m.minutes));
    const B = mean(ss.map((s) => run(sh64, fast, 'B', s, { bps: BPS_TUNED }).m.minutes));
    const BR = mean(ss.map((s, i) => run(sh64, fast, 'B', s, { bps: BPS_TUNED, rate: carried[i], rateDay0: 42 }).m.minutes));
    // 2026-12-09: the gate was "B alone is slower than A"; with weakest-first, the carry rule and the run ladder B alone is
    // as fast as A (289 vs 294 min), so the rate's job is no longer to close that gap — it must still not slow the fast
    // learner down, and B with it stays within A's minutes
    const msg = `A ${A.toFixed(0)} B ${B.toFixed(0)} B+rate ${BR.toFixed(0)}`;
    expect(B, msg).toBeLessThanOrEqual(A * 1.03);
    expect(BR, msg).toBeLessThanOrEqual(B * 1.02);
    expect(BR, msg).toBeLessThanOrEqual(A * 1.03);
  }, 300_000);

  // 1.15, was 1.1 (2026-12-20): the nested-run floor (bps.ts NEST_FLOOR_WEIGHT) makes this slow learner reach
  // mastery genuinely faster (~329 vs 364 min), and the rate reads it (the mean over the seeds; one seed's noise is about
  // +-0.1). Still guards a slow learner from being treated as fast.
  const SLOW_RATE_CEIL = 1.15;
  it('a slow learner never gets a speed-up (no false fast)', () => {
    const slow = PROFILES.find((p) => p.name === 'slow')!;
    expect(mean(many.map((s) => run(sh64, slow, 'B', s, { bps: BPS_TUNED, rate: emptyRate('piece'), stopAtMastery: false }).rate!.applied))).toBeLessThanOrEqual(SLOW_RATE_CEIL);
  }, 300_000);
});
