// Second-order adaptation (owner 2026-12-08): the simulation that gates wiring the learner's RATE into drills and ear.
// Simulated learners (slow / average / fast / very fast, plus noisy; scenario B adds "mismatch": fast on pieces, average
// here) practise one skill area 5 days a week, with and without pace, on the real engine pieces:
//   drills: select.ts pickSet (newMax), spiral.ts (acquire / visit length), tempoRule upNps (stepMul), the gate to the next
//           element (gap <= gateGap), ladder.ts applyTake + itemPass (the pass standard: 2 measuring takes on 2 days at
//           >= 95 % of the target) - the rate measured by rateEvents (cold gain from ItemState.cold + activeMs, acquisition)
//           and the shared estimator (learnerRate: shrinkage, >= 3 days / 2 elements, down at once, up as far as the
//           shrunk estimate's lower side supports - no calendar cap since 2026-12-08), plus the pass-log backfill
//           (rateEvents.drillLogEvents: day-to-day gains without minutes, the first day's best share of the target);
//   ear:    earLevel earReadiness / roundOffer (the offer knobs) and the real SPRT promotion round; the rate from
//           rateEvents.earRateEvents (each day's smoothed accuracy against the expected curve, weighted by the day's answers).
// Scenario A: a new learner (no evidence anywhere). Scenario B: the learner already earned a pace on pieces (a ready
// `piece:piano` record at 1.15 / 1.25): the area starts at half that speed-up (inheritedPace) as the prior of its own
// shrinkage, so its first own events pull it back when they disagree (mismatch).
// Each arm runs the same 64 seeds (common random numbers), so a difference is the pace's. SIM_OUT=<file> writes the table.
//
// Results, 3 weeks (TZ=UTC, 64 learners a kind; "takes to pass" = takes on an element from its first take to its pass):
//
// DRILLS A new  | passed off->on | takes to pass | 3rd-pass day | tempo share wk1->wk3 (on) | pace (z)
//   slow        | 0.0 -> 0.0     | -             | -            | 0.44 -> 0.65 -> 0.74      | 0.72 (-0.31)
//   average     | 1.5 -> 1.5     | 119 -> 119    | -            | 0.48 -> 0.76 -> 0.87      | 0.92 (-0.08)
//   fast        | 4.11 -> 4.03   | 82 -> 82      | 14.7 -> 14.7 | 0.53 -> 0.87 -> 0.98      | 1.13 (0.14)
//   very fast   | 6.8 -> 7.0     | 71 -> 70      | 10.0 -> 9.8  | 0.55 -> 0.94 -> 1.00      | 1.26 (0.25)
//   noisy       | 1.3 -> 1.3     | 129 -> 129    | -            | 0.47 -> 0.75 -> 0.85      | 0.86 (-0.14)
// DRILLS B hist
//   fast        | 4.11 -> 4.08   | 82 -> 82      | 14.7 -> 14.6 |                           | 1.13 (0.14)
//   very fast   | 6.8 -> 6.9     | 71 -> 70      | 10.0 -> 9.8  |                           | 1.26 (0.25)
//   mismatch    | 1.5 -> 1.5     | 119 -> 119    | -            |                           | 0.93 (-0.08)
// EAR A new     | tiers off->on | 1st-pass day | answers to 1st pass | failed rounds | pace (z)
//   slow        | 0.7 -> 0.7    | 17.8 -> 17.8 | 465 -> 465          | 0.1 -> 0.1    | 0.88 (-0.12)
//   average     | 1.0 -> 1.0    | 11.8 -> 11.7 | 327 -> 327          | 0.1 -> 0.1    | 0.95 (-0.04)
//   fast        | 1.5 -> 1.6    | 9.1 -> 9.0   | 255 -> 251          | 0.0 -> 0.0    | 1.04 (0.06)
//   very fast   | 2.0 -> 2.0    | 7.9 -> 7.8   | 215 -> 210          | 0.0 -> 0.0    | 1.12 (0.13)
//   noisy       | 1.0 -> 1.0    | 12.3 -> 12.2 | 341 -> 340          | 0.1 -> 0.1    | 0.96 (-0.03)
// EAR B hist
//   fast        | 1.5 -> 1.6    | 9.1 -> 9.0   | 255 -> 251          | 0.0 -> 0.0    | 1.04 (0.06)
//   very fast   | 2.0 -> 2.0    | 7.9 -> 7.6   | 215 -> 208          | 0.0 -> 0.0    | 1.12 (0.13)
//   mismatch    | 1.0 -> 1.0    | 11.8 -> 11.7 | 327 -> 327          | 0.1 -> 0.1    | 0.96 (-0.04)
//
// Reading it: without the weekly cap a new learner's pace reaches its level inside 3 weeks (fast 1.13, very fast 1.26;
// under the cap both stayed <= 1.05 and on = off). The very fast learner gains in drills (3rd pass 0.2 days earlier,
// more passed) and both gain in ear (earlier round, fewer answers). The fast learner gains nothing measurable in
// drills: every drill knob, tried alone at pace 1.05-1.15, cost this kind passes in the first 3 weeks (more breadth, less
// depth), so the drill knobs start at DRILL_KNOB_FROM 1.18 and the fast learner's pace mostly stays below them (its small
// difference is a few learners crossing 1.18 by noise; a 160-seed run read it as 0). Nobody slower is sped up.
//
// The gates (asserted):
//   G1 very fast learners reach their edge sooner with pace in drills (new and with history); fast and very fast learners
//      sooner in ear; a new fast learner's pace rises past KNOB_FROM within 3 weeks; never fewer passed beyond the noise
//      of a few divergent learners (PASS_NOISE);
//   G2 slow, average and noisy learners show no regression (A, and 6 weeks), and their pace never reaches a knob;
//   G3 the pass standard never changes (every pass re-checked against the frozen rule; the constants are the same; the
//      ear round's SPRT is untouched);
//   G4 challenge still rises: the area's tempo reached rises week on week in both arms.

import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mulberry32, normal, childSeed, type Rng } from '../src/engine/measure/sim/prng';
import { pickSet, sessionSlots, type SelectCand } from '../src/engine/drills/select';
import { spiralDone, spiralStart, spiralTake, type Spiral } from '../src/engine/drills/spiral';
import { upNps } from '../src/engine/drills/tempoRule';
import { applyTake, itemPass, PASS_DAYS, PASS_SHARE, PASS_TAKES } from '../src/engine/drills/ladder';
import { measureBpm, measureDue, MEASURE_DAYS, MEASURE_TAKES } from '../src/engine/drills/warmUp';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';
import { drillKnobs, earKnobs, DRILL_DEFAULTS, EAR_DEFAULTS, KNOB_FROM, rateEstimate, rateOf, type RateBook } from '../src/engine/mastery/learnerRate';
import { derivedPace, drillPaceOf, earRateEvents } from '../src/engine/mastery/rateEvents';
import { answerRound, earLevelOf, markCold, newRound, roundOffer, sprtBounds, type EarRound, type EarTierEntry, type EarTrial } from '../src/engine/earLevel';

const DAY0 = Date.parse('2026-01-05T00:00:00Z'); // a Monday
const dayStr = (d: number) => new Date(DAY0 + d * 86_400_000).toISOString().slice(0, 10);
const PRACTICE = (d: number) => d % 7 < 5; // five days a week
const DAYS = 21;
const SEEDS = 64;

interface Kind {
  name: string;
  rate: number;
  noise: number;
  /** Scenario B: the pace the learner already earned on earlier pieces (a ready `piece:piano` record); absent = none. */
  history?: number;
}
const KINDS: Kind[] = [
  { name: 'slow', rate: 0.6, noise: 0.02 },
  { name: 'average', rate: 1.0, noise: 0.02 },
  { name: 'fast', rate: 1.6, noise: 0.02, history: 1.15 },
  { name: 'very fast', rate: 2.2, noise: 0.02, history: 1.25 },
  { name: 'noisy', rate: 1.0, noise: 0.07 },
  // rates are task-specific: fast on pieces, only average here — the inherited pace must cost nothing
  { name: 'mismatch', rate: 1.0, noise: 0.02, history: 1.25 },
];

/** Scenario B's book: a ready piece area at the learner's earlier pace (8 cold pairs on 4 days over 2 units). */
function historyBook(h: number | undefined): RateBook | undefined {
  if (!h) return undefined;
  const events = [-12, -10, -8, -6].flatMap((d) => [0, 1].map((u) => ({ item: `piece:p:U${u}`, day: dayStr(d), z: Math.log(h) * 1.4 })));
  return { 'piece:piano': { area: 'piece:piano', events, applied: h, appliedDay: dayStr(-5) } };
}

// ------------------------------------------------------------------------------------------------------------- drills

const N_ITEMS = 8;
const TARGET = 120; // ♩, eighths: 4 notes a second at the target
const NPB = 2;
const TAKE_MS = 30_000;
const TAKES_PER_SESSION = 40; // a 20-minute session
const SESSION_MIN = 20;
const G_TAKE = 0.015; // the average learner's gain a take, × the distance to its ceiling (log nps)
const LN_T = Math.log((TARGET * NPB) / 60);

function freshItem(i: number): ItemState {
  return { itemId: `sim:${i}`, family: 'sim' as ItemState['family'], key: 0, hands: 'RL', cleanBpm: 0, goalBpm: 60, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 0, last: '', history: [], passLog: [] };
}
const metricsOf = (clean: boolean, bpm: number): TakeMetrics =>
  ({ verdict: clean ? 'clean' : 'not', bpm, nps: (bpm * NPB) / 60, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: [], why: { en: '', he: '' } }) as unknown as TakeMetrics;

/** The frozen pass standard (G3): 2 clean measuring takes at ≥ 95 % of the target on 2 days. */
const frozenPass = (st: ItemState): boolean => {
  const m = (st.passLog ?? []).filter((x) => x.meas && x.bpm >= 0.95 * TARGET - 1e-9);
  return m.length >= 2 && new Set(m.map((x) => x.at.slice(0, 10))).size >= 2;
};

interface DrillOut {
  passed: number;
  takes: number;
  third: number; // day of the 3rd pass (DAYS + 1 when never)
  pace: number;
  weekly: number[]; // the area's mean clean share of the target at each week's end
  falsePass: number;
  chal: number;
  /** Takes on an element from its first take to its pass (passed elements). */
  ttc: number[];
  z: number;
  ev: number;
}

function runDrills(kind: Kind, seed: number, usePace: boolean, days = DAYS, withHistory = false): DrillOut {
  const rng: Rng = mulberry32(seed);
  const items: Record<string, ItemState> = {};
  for (let i = 0; i < N_ITEMS; i++) items[`sim:${i}`] = freshItem(i);
  // the learner: skill (log nps) per element, a ceiling a little above the target; later elements start lower
  const theta = [...Array(N_ITEMS).keys()].map((i) => LN_T + Math.log(0.6 - 0.025 * i));
  const ceil = LN_T + Math.log(1.18);
  let book: RateBook | undefined = withHistory ? historyBook(kind.history) : undefined;
  let takes = 0;
  const itemTakes: Record<string, number> = {};
  let third = days + 1;
  let pace = 1;
  let chal = 0;
  const passedAt: Record<string, number> = {};
  const weekly: number[] = [];
  for (let d = 0; d < days; d++) {
    // overnight: a little is lost
    for (let i = 0; i < N_ITEMS; i++) theta[i] -= 0.01;
    if (PRACTICE(d)) {
      const today = dayStr(d);
      const t0 = DAY0 + d * 86_400_000 + 18 * 3_600_000;
      const r = drillPaceOf(book, items, 'drill:sim', today, () => 'sim');
      book = r.book;
      pace = usePace ? r.pace : 1;
      const kn = drillKnobs(pace);
      const open = [...Array(N_ITEMS).keys()].filter((i) => !passedAt[`sim:${i}`]);
      const cands: SelectCand[] = open.map((i) => {
        const st = items[`sim:${i}`];
        const gapOf = (s: ItemState) => Math.max(0, 1 - s.cleanBpm / TARGET);
        const prev = i > 0 ? items[`sim:${i - 1}`] : null;
        const week = new Set(st.history.filter((h) => Date.parse(h.at) >= t0 - 7 * 86_400_000).map((h) => h.at.slice(0, 10))).size;
        const due = st.takes > 0 && st.cleanBpm >= PASS_SHARE * TARGET && measureDue(st, t0);
        return { id: String(i), order: i, gap: gapOf(st), last: st.last.slice(0, 10), week, ready: !prev || !!passedAt[prev.itemId] || gapOf(prev) <= kn.gateGap, ...(due ? { due: true } : {}) };
      });
      if (!cands.length) {
        weekly.push(1);
        continue;
      }
      const sel = pickSet(cands, sessionSlots(SESSION_MIN), today, kn.newMax, true);
      let sp: Spiral = spiralStart('topic', sel.order, (id) => items[`sim:${id}`].cleanBpm > 0, sel.set.length, kn);
      const at: Record<string, number> = {};
      const measured = new Set<string>();
      let sinceChal = 99;
      for (let k = 0; k < TAKES_PER_SESSION && sp.cur; k++) {
        const id = sp.cur;
        const i = Number(id);
        const st = items[`sim:${i}`];
        const now = t0 + k * 40_000;
        const iso = new Date(now).toISOString();
        let bpm = at[id];
        let measure = false;
        if (!measured.has(id) && measureDue(st, now)) {
          bpm = measureBpm(st, now);
          measure = true;
        }
        measured.add(id);
        if (bpm === undefined) bpm = st.cleanBpm > 0 ? Math.max(40, Math.round(0.94 * st.cleanBpm)) : 60;
        // a challenge take (CHAL_P 1/3 after CHAL_GAP 6 takes): one above the tempo reached
        const isChal = !measure && sinceChal >= 6 && st.cleanBpm > 0 && rng() < 1 / 3 && bpm >= st.cleanBpm * 0.95;
        if (isChal) {
          bpm = Math.round(Math.max(bpm, st.cleanBpm) * 1.12);
          sinceChal = 0;
          chal++;
        } else sinceChal++;
        const perf = theta[i] + kind.noise * normal(rng);
        const margin = perf - Math.log((bpm * NPB) / 60);
        const clean = rng() < 1 / (1 + Math.exp(-margin / 0.03));
        const q = Math.max(0.1, Math.min(1, 0.5 + margin / 0.12));
        const res = applyTake(st, metricsOf(clean, bpm), bpm, iso, undefined, { targetBpm: TARGET, coldOk: !isChal, activeMs: TAKE_MS, ...(measure ? { measure: true } : {}) });
        items[`sim:${i}`] = res.state;
        takes++;
        itemTakes[id] = (itemTakes[id] ?? 0) + 1;
        // practice: the skill moves toward its ceiling, faster for a faster learner; a near-edge take teaches most
        const edge = Math.exp(-Math.abs(margin) / 0.15);
        theta[i] += kind.rate * G_TAKE * Math.max(0, ceil - theta[i]) * (0.5 + edge);
        if (i + 1 < N_ITEMS) theta[i + 1] += 0.15 * kind.rate * G_TAKE * Math.max(0, ceil - theta[i + 1]);
        // the next tempo: a clean take climbs (upNps with the pace's stepMul), a miss drops 5 %
        const nps = (bpm * NPB) / 60;
        at[id] = isChal ? (at[id] ?? bpm) : clean ? Math.min(Math.round(TARGET * 1.1), Math.max(bpm + 2, Math.round((upNps(nps, q, { target: (TARGET * 1.1 * NPB) / 60, ...(kn.stepMul > 1 ? { stepMul: kn.stepMul } : {}) }) * 60) / NPB))) : Math.max(40, Math.round(bpm * 0.95));
        if (itemPass(items[`sim:${i}`], 60, TARGET).target && !passedAt[`sim:${i}`]) {
          passedAt[`sim:${i}`] = d;
          if (Object.keys(passedAt).length === 3) third = d;
          const dn = spiralDone(sp, id);
          sp = dn.s;
          if (dn.move) {
            if (dn.move !== id && dn.at !== undefined) at[dn.move] = Math.max(at[dn.move] ?? 0, dn.at);
            continue;
          }
          if (!sp.set.some((x) => !sp.slots.find((y) => y.id === x)?.done)) break;
          continue;
        }
        const mv = spiralTake(sp, clean && !isChal, true, at[id], NPB, 0);
        sp = mv.s;
        if (mv.move && mv.at !== undefined) at[mv.move] = mv.at;
      }
    }
    if (d % 7 === 6) weekly.push(Object.values(items).reduce((a, s) => a + Math.min(1, s.cleanBpm / TARGET), 0) / N_ITEMS);
  }
  const passed = Object.keys(passedAt);
  const falsePass = passed.filter((id) => !frozenPass(items[id])).length;
  const est = rateEstimate(rateOf(book, 'drill:sim'), dayStr(days));
  return { passed: passed.length, takes, third, pace, weekly, falsePass, chal, ttc: passed.map((id) => itemTakes[id.slice(4)] ?? 0), z: est.z, ev: est.n };
}

// ------------------------------------------------------------------------------------------------------------- ear

const AREA = 'melody' as const;
const TABLE: EarTierEntry[] = [1, 2, 3, 4, 5].flatMap((t) => [0, 1, 2].map((j) => ({ area: AREA, topic: `sim${j}`, level: t, tier: t, inRound: true })));
const K = 4;
const A_TRIAL = 0.022; // the average learner's accuracy gain a trial, × the distance to 1

interface EarOut {
  tiers: number;
  first: number; // day of the first passed round (DAYS + 1 when never)
  failed: number;
  pace: number;
  /** Practice answers before the first passed round (all of them when none passed). */
  toFirst: number;
  z: number;
  ev: number;
}

function runEar(kind: Kind, seed: number, usePace: boolean, days = DAYS, withHistory = false): EarOut {
  const rng = mulberry32(seed);
  // guess-corrected accuracy per exercise (topic j at tier t)
  const q = new Map<string, number>();
  const qOf = (ex: string) => q.get(ex) ?? Math.max(0.05, 0.3 - 0.04 * (Number(ex.split(':')[1]) - 1));
  let trials: EarTrial[] = [];
  let rounds: EarRound[] = [];
  let book: RateBook | undefined = withHistory ? historyBook(kind.history) : undefined;
  let practised = 0;
  let toFirst = 0;
  let first = days + 1;
  let pace = 1;
  let n = 0;
  for (let d = 0; d < days; d++) {
    for (const [k, v] of q) q.set(k, Math.max(0, v - 0.01));
    if (!PRACTICE(d)) continue;
    const today = dayStr(d);
    const t0 = DAY0 + d * 86_400_000 + 18 * 3_600_000;
    const r = derivedPace(book, `ear:${AREA}`, earRateEvents(trials, (ts) => new Date(ts).toISOString().slice(0, 10)), today);
    book = r.book;
    pace = usePace ? r.pace : 1;
    const level = earLevelOf(rounds, AREA);
    // the round on offer at the session's start (cold), else practice
    const offer = roundOffer({ table: TABLE, area: AREA, level, placed: null, trials, rounds, me: 'sim', now: t0, today, warmth: [], dueToday: () => false, inEarSession: true, dayOf: (ts) => new Date(ts).toISOString().slice(0, 10), pace });
    let ts = t0;
    if (offer.kind === 'new' && offer.t !== null) {
      let rd = newRound({ area: AREA, t: offer.t, deviceId: 'sim', startedAt: ts, localDay: today, retry: offer.retry });
      const exs = TABLE.filter((e) => e.tier === offer.t).map((e) => `${e.topic}:${e.level}`);
      for (let k = 0; rd.status === 'open' && k < 40; k++) {
        const ex = exs[k % exs.length];
        const p = 1 / K + (1 - 1 / K) * qOf(ex);
        rd = answerRound(rd, { k: K, correct: rng() < p }, (ts += 8000));
      }
      rounds = [...rounds, rd];
      if (rd.status === 'passed' && first > days) {
        first = d;
        toFirst = practised;
      }
    }
    const lv = earLevelOf(rounds, AREA);
    const wt = TABLE.filter((e) => e.tier > (lv ?? 0)).map((e) => e.tier).sort((a, b) => a - b)[0];
    if (wt === undefined) continue;
    // practice: 12 trials on each exercise of the working tier (the first 5 per 8 h are the cold, counted ones)
    for (const e of TABLE.filter((x) => x.tier === wt)) {
      const ex = `${e.topic}:${e.level}`;
      for (let k = 0; k < 12; k++) {
        const qq = Math.max(0, Math.min(1, qOf(ex) + kind.noise * 2 * normal(rng)));
        const ok = rng() < 1 / K + (1 - 1 / K) * qq;
        trials.push({ id: `sim:${n++}`, area: AREA, t: wt, ex, k: K, s: ok ? 1 : 0, v: 1, aided: false, twoChoice: false, inRound: true, roundAnswer: false, cold: false, ch: 'lesson', ts: (ts += 9000), deviceId: 'sim' });
        q.set(ex, qOf(ex) + kind.rate * A_TRIAL * (1 - qOf(ex)));
        practised++;
      }
    }
    trials = markCold(trials);
  }
  const est = rateEstimate(rateOf(book, `ear:${AREA}`), dayStr(days));
  return { tiers: earLevelOf(rounds, AREA) ?? 0, first, failed: rounds.filter((x) => x.status === 'failed').length, pace, toFirst: first > days ? practised : toFirst, z: est.z, ev: est.n };
}

// ------------------------------------------------------------------------------------------------------------- runs

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const seeds = [...Array(SEEDS).keys()].map((i) => childSeed(20261208, i));

function drillAgg(xs: DrillOut[]) {
  return {
    passed: mean(xs.map((x) => x.passed)),
    ttc: mean(xs.flatMap((x) => x.ttc)),
    third: mean(xs.map((x) => x.third)),
    pace: mean(xs.map((x) => x.pace)),
    maxPace: Math.max(...xs.map((x) => x.pace)),
    weekly: [0, 1, 2].map((w) => mean(xs.map((x) => x.weekly[w] ?? 0))),
    falsePass: xs.reduce((a, x) => a + x.falsePass, 0),
    z: mean(xs.map((x) => x.z)),
  };
}
function drillRow(kind: Kind, days = DAYS, withHistory = false) {
  return { kind: kind.name, off: drillAgg(seeds.map((s) => runDrills(kind, s, false, days, withHistory))), on: drillAgg(seeds.map((s) => runDrills(kind, s, true, days, withHistory))) };
}
function earAgg(xs: EarOut[]) {
  return { tiers: mean(xs.map((x) => x.tiers)), first: mean(xs.map((x) => x.first)), toFirst: mean(xs.map((x) => x.toFirst)), failed: mean(xs.map((x) => x.failed)), pace: mean(xs.map((x) => x.pace)), maxPace: Math.max(...xs.map((x) => x.pace)), z: mean(xs.map((x) => x.z)) };
}
function earRow(kind: Kind, days = DAYS, withHistory = false) {
  return { kind: kind.name, off: earAgg(seeds.map((s) => runEar(kind, s, false, days, withHistory))), on: earAgg(seeds.map((s) => runEar(kind, s, true, days, withHistory))) };
}

const f = (x: number, d = 1) => x.toFixed(d);
const NL = String.fromCharCode(10);
type DRow = ReturnType<typeof drillRow>;
type ERow = ReturnType<typeof earRow>;
const drillTable = (title: string, rows: DRow[]) =>
  [`${title} | passed off→on | takes to pass off→on | 3rd-pass day off→on | tempo share wk1→wk3 (on) | pace (z)`, ...rows.map((r) => `${r.kind.padEnd(9)} | ${f(r.off.passed)} → ${f(r.on.passed)} | ${f(r.off.ttc, 0)} → ${f(r.on.ttc, 0)} | ${f(r.off.third)} → ${f(r.on.third)} | ${r.on.weekly.map((x) => f(x, 2)).join(' → ')} | ${f(r.on.pace, 2)} (${f(r.on.z, 2)})`)].join(NL);
const earTable = (title: string, rows: ERow[]) =>
  [`${title} | tiers off→on | 1st-pass day off→on | answers to 1st pass off→on | failed rounds off→on | pace (z)`, ...rows.map((r) => `${r.kind.padEnd(9)} | ${f(r.off.tiers)} → ${f(r.on.tiers)} | ${f(r.off.first)} → ${f(r.on.first)} | ${f(r.off.toFirst, 0)} → ${f(r.on.toFirst, 0)} | ${f(r.off.failed)} → ${f(r.on.failed)} | ${f(r.on.pace, 2)} (${f(r.on.z, 2)})`)].join(NL);

describe('learner rate in drills and ear: the 3-week simulation (owner 2026-12-08)', () => {
  const plain = KINDS.filter((k) => k.name !== 'mismatch');
  const histK = KINDS.filter((k) => k.history);
  // A: a new learner (no evidence anywhere); B: a learner with an earlier pace on pieces
  const dA = plain.map((k) => drillRow(k));
  const dB = histK.map((k) => drillRow(k, DAYS, true));
  const eA = plain.map((k) => earRow(k));
  const eB = histK.map((k) => earRow(k, DAYS, true));
  // information: the new learners over 6 weeks (the pace rises at most 0.05 a week)
  const d6 = plain.map((k) => drillRow(k, 42));
  const e6 = plain.map((k) => earRow(k, 42));
  const table = [drillTable('DRILLS A new  ', dA), drillTable('DRILLS B hist ', dB), drillTable('DRILLS A 6 wk ', d6), earTable('EAR A new  ', eA), earTable('EAR B hist ', eB), earTable('EAR A 6 wk ', e6)].join(NL + NL);
  console.log(table);
  // (`SIM_OUT=<file>` writes the table: vitest hides a passing test's console)
  if (process.env.SIM_OUT) writeFileSync(process.env.SIM_OUT, table);
  const by = <T extends { kind: string }>(rows: T[]) => Object.fromEntries(rows.map((r) => [r.kind, r])) as Record<string, T>;
  const DA = by(dA);
  const DB = by(dB);
  const EA = by(eA);
  const EB = by(eB);
  const D6 = by(d6);
  const E6 = by(e6);
  // sooner: fewer takes to a pass, more passed, or an earlier 3rd pass (over 32 learners; never fewer passed — asserted)
  const sooner = (o: DRow['off'], n: DRow['on']) => n.ttc < o.ttc - 1e-9 || n.passed > o.passed + 1e-9 || n.third < o.third - 1e-9;
  // a few learners whose paths diverge (a pace crossing a knob by noise): 0.1 passes a learner on average
  const PASS_NOISE = 0.1;

  it('G1 drills: the pace rises within 3 weeks; very fast learners reach their edge sooner (new and with history)', () => {
    for (const k of ['fast', 'very fast']) {
      for (const rows of [DA, DB]) {
        expect(rows[k].on.pace).toBeGreaterThan(KNOB_FROM);
        expect(rows[k].on.passed).toBeGreaterThanOrEqual(rows[k].off.passed - PASS_NOISE);
      }
      expect(D6[k].on.pace).toBeGreaterThan(1);
    }
    expect(sooner(DA['very fast'].off, DA['very fast'].on)).toBe(true);
    expect(sooner(DB['very fast'].off, DB['very fast'].on)).toBe(true);
  });
  it('G2 drills: slow, average and noisy learners show no regression; pace never speeds them up wrongly', () => {
    for (const rows of [DA, D6]) {
      for (const k of ['slow', 'average', 'noisy']) {
        expect(rows[k].on.passed).toBeGreaterThanOrEqual(rows[k].off.passed - 1e-9);
        expect(rows[k].on.ttc).toBeLessThanOrEqual(rows[k].off.ttc * 1.03 + 1e-9);
      }
      expect(drillKnobs(rows.slow.on.maxPace)).toEqual(DRILL_DEFAULTS);
    }
    // fast on pieces, average here: the inherited pace costs nothing
    expect(DB.mismatch.on.passed).toBeGreaterThanOrEqual(DB.mismatch.off.passed - 3 / SEEDS);
    expect(DB.mismatch.on.ttc).toBeLessThanOrEqual(DB.mismatch.off.ttc * 1.03);
    // and no learner of any kind is worse with pace in the new-learner runs
    for (const r of dA) expect(r.on.passed).toBeGreaterThanOrEqual(r.off.passed - PASS_NOISE);
  });
  it('G3 drills: the pass standard never changes', () => {
    expect([PASS_TAKES, PASS_DAYS, PASS_SHARE, MEASURE_TAKES, MEASURE_DAYS]).toEqual([3, 2, 0.95, 2, 2]);
    for (const r of [...dA, ...dB, ...d6]) expect(r.on.falsePass + r.off.falsePass).toBe(0);
    // at a pace of 1 or below the knobs are today's constants exactly; above, the climb stays within 1.15
    expect(drillKnobs(1)).toEqual(DRILL_DEFAULTS);
    expect(drillKnobs(0.7)).toEqual(DRILL_DEFAULTS);
    expect(drillKnobs(1.28).stepMul).toBeLessThanOrEqual(1.15);
  });
  it('G4 drills: challenge still rises week on week in both arms', () => {
    for (const r of [...dA, ...dB]) {
      for (const a of [r.off, r.on]) {
        expect(a.weekly[1]).toBeGreaterThan(a.weekly[0]);
        expect(a.weekly[2]).toBeGreaterThanOrEqual(a.weekly[1]);
      }
    }
  });

  it('G1 ear: fast and very fast learners are offered (and pass) their promotion round sooner', () => {
    for (const k of ['fast', 'very fast']) {
      expect(EA[k].on.pace).toBeGreaterThan(1);
      expect(EA[k].on.first < EA[k].off.first - 0.1 || EA[k].on.toFirst < EA[k].off.toFirst * 0.98 || EA[k].on.tiers > EA[k].off.tiers + 0.05).toBe(true);
      expect(EB[k].on.pace).toBeGreaterThan(1);
      expect(EB[k].on.tiers).toBeGreaterThanOrEqual(EB[k].off.tiers - 1e-9);
      expect(EB[k].on.first < EB[k].off.first - 0.1 || EB[k].on.toFirst < EB[k].off.toFirst * 0.98 || EB[k].on.tiers > EB[k].off.tiers + 0.05).toBe(true);
    }
  });
  it('G2 ear: slow, average and noisy learners show no regression', () => {
    for (const rows of [EA, E6]) {
      for (const k of ['slow', 'average', 'noisy']) {
        // (a tolerance of one learner in SEEDS: a single seed's divergent path, 6 weeks out)
        expect(rows[k].on.tiers).toBeGreaterThanOrEqual(rows[k].off.tiers - 1 / SEEDS - 1e-9);
        expect(rows[k].on.first).toBeLessThanOrEqual(rows[k].off.first + 1e-9);
        expect(rows[k].on.failed).toBeLessThanOrEqual(rows[k].off.failed + 0.15);
      }
      // a slow learner's pace may wobble within the estimate's noise, never into a knob
      expect(earKnobs(rows.slow.on.maxPace)).toEqual(EAR_DEFAULTS);
    }
    expect(EB.mismatch.on.tiers).toBeGreaterThanOrEqual(EB.mismatch.off.tiers - 1e-9);
    expect(EB.mismatch.on.failed).toBeLessThanOrEqual(EB.mismatch.off.failed + 0.15);
  });
  it('G3 ear: the round and its standard never change', () => {
    expect(earKnobs(1)).toEqual(EAR_DEFAULTS);
    expect(earKnobs(0.7)).toEqual(EAR_DEFAULTS);
    expect(sprtBounds(false).alpha).toBe(0.05);
    expect(sprtBounds(true).alpha).toBe(0.005);
  });
});
