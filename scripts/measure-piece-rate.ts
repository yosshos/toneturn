// The built Balanced Piece Spiral + the learner-rate estimator, measured (balanced-piece-practice.md §6, owner 2026-12-08:
// adapt to the learning RATE; a rate shown on earlier pieces speeds the next).
//   A        the classic piece coach (coach.ts without the balanced scheduler);
//   B        the app's scheduler (src/engine/piece/bps.ts, BPS_TUNED);
//   B+rate   B with the learner-rate estimator (mastery/learnerRate.ts) — within the piece, and on a second piece with the
//            record carried over from a first one.
// Usage: npx rolldown scripts/measure-piece-rate.ts --platform node --format esm -o scripts/.measure-piece-rate.mjs && node scripts/.measure-piece-rate.mjs [--seeds=N] [--only=pool,rate,beta]
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { agg, metricsOf, PieceLearner, PROFILES, resizePiece, runPolicy, shapeOf, type Metrics, type PieceShape, type Policy, type RunOpts, type LearnerProfile } from '../src/engine/measure/sim/pieceSim';
import { BPS_TUNED, type BpsConfig } from '../src/engine/piece/bps';
import { emptyRate, paceTarget, rateEstimate, type RateRecord } from '../src/engine/mastery/learnerRate';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { dayString } from '../src/engine/mastery/tempoEstimate';

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SEEDS = Number(arg('seeds') ?? 20);
const only = arg('only') ? new Set(arg('only')!.split(',')) : null;
const want = (s: string) => !only || only.has(s);
const line = (s = '') => console.log(s);
const f0 = (x: number) => (Number.isFinite(x) ? x.toFixed(0) : '–');
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '–');
const pc = (x: number) => (Number.isFinite(x) ? `${(100 * x).toFixed(0)} %` : '–');
const t0 = Date.now();

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const TARGET = 140;
const shape64 = shapeOf(minuet, TARGET);
const shape32 = shapeOf(resizePiece(minuet, 32), TARGET, false);
const HORIZON = 42;
const SESSION = 25 * 60;
/** The simulation's earlier B (§6.5, before the owner's 80 % cap and the day's safe run). */
const B_OLD: Partial<BpsConfig> = { ...BPS_TUNED, capAbove: 0.1, dayRun: false };

interface Out {
  m: Metrics;
  rate?: RateRecord;
}
function run(sh: PieceShape, prof: LearnerProfile, pol: Policy, seed: number, o: Partial<RunOpts>): Out {
  const learner = new PieceLearner(sh, mulberry32(seed), prof);
  const r = runPolicy(pol, sh, learner, { days: HORIZON, sessionSec: SESSION, stopAtMastery: true, ...o });
  return { m: metricsOf(r, (HORIZON * SESSION) / 60, HORIZON), ...(r.rate ? { rate: r.rate } : {}) };
}
const seedOf = (i: number) => (20261208 + 7919 * i) >>> 0;
function row(name: string, ms: Metrics[]) {
  const a = (f: (m: Metrics) => number) => agg(ms.map(f));
  const mins = a((m) => m.minutes);
  line(`| ${name} | ${pc(a((m) => m.reached).mean)} | ${f0(mins.mean)} ± ${f0(mins.sd)} | ${pc(a((m) => m.lowRateShare).mean)} | ${f1(a((m) => m.maxMissStreak).mean)} | ${f1(a((m) => m.streaks3PerSession).mean)} | ${f1(a((m) => m.longestSpot).mean)} | ${pc(a((m) => m.cleanRate).mean)} | ${f1(a((m) => m.zoomsPerSession).mean)} |`);
}
const HEAD = '| | even ≤ 6 wk | min to even | time < 70 % | max miss streak | 3-miss streaks/sess | longest spot run | clean | zoom-outs/sess |\n|---|---|---|---|---|---|---|---|---|';

if (want('pool')) {
  line(`## Pooled over ${PROFILES.length} profiles × ${SEEDS} seeds, minuet, 25-min sessions`);
  line(HEAD);
  for (const [name, pol, o] of [
    ['A (classic coach)', 'A', {}],
    ['B old (§6.5)', 'B', { bps: B_OLD }],
    ['B (built, BPS_TUNED)', 'B', { bps: BPS_TUNED }],
    ['B + rate (within the piece)', 'B', { bps: BPS_TUNED, rate: emptyRate('piece') }],
  ] as [string, Policy, Partial<RunOpts>][]) {
    const ms: Metrics[] = [];
    for (const prof of PROFILES) for (let i = 0; i < SEEDS; i++) ms.push(run(shape64, prof, pol, seedOf(i), o).m);
    row(name, ms);
  }
  line();
  line('Per profile, minutes to even (A · B · B+rate):');
  for (const prof of PROFILES) {
    const mm = (pol: Policy, o: Partial<RunOpts>) => agg(Array.from({ length: SEEDS }, (_, i) => run(shape64, prof, pol, seedOf(i), o).m.minutes)).mean;
    line(`- ${prof.name}: ${f0(mm('A', {}))} · ${f0(mm('B', { bps: BPS_TUNED }))} · ${f0(mm('B', { bps: BPS_TUNED, rate: emptyRate('piece') }))}`);
  }
  line();
}

if (want('rate')) {
  // fast learners: a first piece (the minuet, 6 weeks, B + rate) builds the record; the second piece (32 bars) starts with it
  for (const [prof, first0, second, label] of PROFILES.filter((p) => p.name === 'fast' || p.name === 'slow').flatMap((p) => [
    [p, shape64, shape32, 'the second piece (32 bars) after a 6-week first piece (minuet)'],
    [p, shape32, shape64, 'the second piece (the minuet) after a 6-week first piece (32 bars)'],
  ] as [LearnerProfile, PieceShape, PieceShape, string][])) {
    line(`## ${prof.name} learners, ${label}, ${SEEDS} seeds`);
    line(HEAD);
    const carried: RateRecord[] = [];
    const paces: number[] = [];
    for (let i = 0; i < SEEDS; i++) {
      const first = run(first0, prof, 'B', seedOf(i) ^ 0x55, { bps: BPS_TUNED, rate: emptyRate('piece'), stopAtMastery: false });
      carried.push(first.rate!);
      paces.push(first.rate!.applied);
    }
    const rows: [string, Policy, (i: number) => Partial<RunOpts>][] = [
      ['A (classic coach)', 'A', () => ({})],
      ['B', 'B', () => ({ bps: BPS_TUNED })],
      ['B + rate (fresh record)', 'B', () => ({ bps: BPS_TUNED, rate: emptyRate('piece'), rateDay0: HORIZON })],
      ['B + rate (carried from piece 1)', 'B', (i) => ({ bps: BPS_TUNED, rate: carried[i], rateDay0: HORIZON })],
    ];
    for (const [name, pol, o] of rows) row(name, Array.from({ length: SEEDS }, (_, i) => run(second, prof, pol, seedOf(i), o(i)).m));
    const est = carried.map((r) => rateEstimate(r, dayString(20_000 + HORIZON)));
    line(`Carried pace after piece 1: applied ${f1(100 * agg(paces).mean)} % (sd ${f1(100 * agg(paces).sd)}), target ${f1(100 * agg(est.map(paceTarget)).mean)} %, ẑ ${agg(est.map((e) => e.z)).mean.toFixed(2)}, events ${f0(agg(est.map((e) => e.n)).mean)}, ready ${pc(est.filter((e) => e.ready).length / est.length)}`);
    line();
  }
}

if (want('beta')) {
  // the expected-gain curve's constant: the mean event z per profile (≈ 0 for the default learner, + fast, − slow) and the
  // false-fast rate (a slow learner's pace ever above 1.1)
  line(`## Rate events per profile (B + rate, minuet, 6 weeks, ${SEEDS} seeds)`);
  line('| profile | mean event z | ẑ (shrunk) | applied pace | ready |');
  line('|---|---|---|---|---|');
  for (const prof of PROFILES) {
    const zs: number[] = [];
    const zh: number[] = [];
    const pa: number[] = [];
    let ready = 0;
    for (let i = 0; i < SEEDS; i++) {
      const r = run(shape64, prof, 'B', seedOf(i), { bps: BPS_TUNED, rate: emptyRate('piece'), stopAtMastery: false }).rate!;
      zs.push(...r.events.map((e) => e.z));
      const e = rateEstimate(r, dayString(20_000 + HORIZON));
      zh.push(e.z);
      pa.push(r.applied);
      if (e.ready) ready++;
    }
    line(`| ${prof.name} | ${agg(zs).mean.toFixed(2)} | ${agg(zh).mean.toFixed(2)} | ${agg(pa).mean.toFixed(2)} (max ${Math.max(...pa).toFixed(2)}) | ${pc(ready / SEEDS)} |`);
  }
  line();
}
line(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
