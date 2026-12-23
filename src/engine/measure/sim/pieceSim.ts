// The balanced-piece-practice simulation (.claude/docs-src/pedagogy/balanced-piece-practice.md §4): synthetic learners
// with per-bar difficulty, learning, forgetting, sleep consolidation, reactive inhibition and a context gap; three
// schedulers on the same learner and seed — A the app's piece plan (src/engine/piece/coach.ts, driven through initPlan /
// nextTask / recordRep / startDay: since SPEC-PRACTICE-LOOP P5 the one loop, the balanced scheduler as the screens run it;
// before P5 it was the classic coach), B the scheduler driven directly (bps.ts), C = B without zoom-outs — and the §4.3
// metrics.
// Plus the replay of the owner's minuet log: a per-bar fit, the estimator's validity, the fitted learner for days 1–14.
// Measurement only: nothing here is used by the app.

import { barFloors, initPlan, nextTask, recordRep, startDay, repClean, sectionStarts, type PlanState, type RepResult } from '../../piece/coach';
import type { Piece } from '../../piece/score';
import { canonOf } from '../../practice/material';
import { mulberry32, normal, type Rng } from './prng';
import { chalMemSet } from '../../challenge';
import { notesQuality, Q_MIN } from '../../tempo/step';
import { Bps, type BpsConfig, type BpsTake } from './pieceBps';
import { addRateEvent, stepPace, type RateRecord } from '../../mastery/learnerRate';
import { dayString } from '../../mastery/tempoEstimate';

const sig = (x: number) => 1 / (1 + Math.exp(-x));
export const MASTERY = Math.log(0.9);

// ------------------------------------------------------------------ the piece's shape

export interface PieceShape {
  piece: Piece;
  target: number;
  nBars: number;
  notes: number[];
  beats: number[];
  units: { from: number; to: number }[];
  sections: number[];
  /** The motor skill each bar is: bars with the same notes (a written repeat, expanded in performance order) share one —
   *  the minuet's A and B sections are each played twice, so its 64 bars are 32 skills. */
  skill: number[];
  nSkills: number;
  /** Per bar, its written bar's first played copy (practice/material.ts canonOf: identical material; every bar its own without shared repeats):
   *  the scheduler's written-bar map (BpsState.canon). */
  canon: number[];
}
export function shapeOf(piece: Piece, target: number, shareRepeats = true): PieceShape {
  const plan = initPlan(piece, { target }, '2026-12-01');
  const units = plan.order.map((id) => plan.chunks.find((c) => c.id === id)!).map((c) => ({ from: c.from, to: c.to })).sort((a, b) => a.from - b.from);
  const nBars = piece.bars.length;
  const notes = piece.bars.map((_, i) => Math.max(1, piece.notes.filter((n) => n.bar === i).length));
  const keys = new Map<string, number>();
  const skill = piece.bars.map((b, i) => {
    const k = shareRepeats ? JSON.stringify(piece.notes.filter((n) => n.bar === i).map((n) => [n.midi, Math.round((n.start - b.start) * 48), n.hand])) : String(i);
    if (!keys.has(k)) keys.set(k, keys.size);
    return keys.get(k)!;
  });
  const canon = shareRepeats ? canonOf(piece) : piece.bars.map((_, i) => i);
  return { piece, target, nBars, notes, beats: piece.bars.map((b) => b.beats), units, sections: sectionStarts(piece), skill, nSkills: keys.size, canon };
}
/** The first `bars` bars of a piece, or the piece followed by its own opening until `bars` (a synthetic length). */
export function resizePiece(p: Piece, bars: number): Piece {
  const n = p.bars.length;
  const outBars: Piece['bars'] = [];
  const outNotes: Piece['notes'] = [];
  let start = 0;
  for (let i = 0; i < bars; i++) {
    const src = i % n;
    const b = p.bars[src];
    outBars.push({ ...b, start, boundary: i === 0 ? b.boundary : src === 0 ? true : b.boundary });
    for (const x of p.notes) if (x.bar === src) outNotes.push({ ...x, bar: i, start: start + (x.start - b.start) });
    start += b.beats;
  }
  return { ...p, bars: outBars, notes: outNotes };
}

// ------------------------------------------------------------------ the learner (§4.1)

export interface LearnerProfile {
  name: string;
  etaMul: number;
  dMul: number;
  sMul: number;
  /** Hard spots: pairs of adjacent bars 0.25 slower, η × 0.5, context gap ln(1/0.85). */
  hard: number;
  /** Context gap ln(1/0.85) on every bar. */
  ctxWeak?: boolean;
}
export const PROFILES: LearnerProfile[] = [
  { name: 'fast', etaMul: 1.5, dMul: 1, sMul: 1, hard: 0 },
  { name: 'slow', etaMul: 0.6, dMul: 1, sMul: 1, hard: 0 },
  { name: 'one-hard-spot', etaMul: 1, dMul: 1, sMul: 1, hard: 1 },
  { name: 'two-hard-spots', etaMul: 1, dMul: 1, sMul: 1, hard: 2 },
  { name: 'forgetful', etaMul: 1, dMul: 2, sMul: 0.5, hard: 0 },
  { name: 'context-weak', etaMul: 1, dMul: 1, sMul: 1, hard: 0, ctxWeak: true },
];
export interface LearnerParams {
  /** True logistic width. */
  w: number;
  /** Learning per take at the challenge point. */
  eta: number;
  /** Forgetting depth. */
  D: number;
  /** Reactive inhibition per covering take (with a leak, so it saturates near inhib / (1 − inhibLeak) ≈ 1.7 tempo steps),
   *  and its decay a take not covering the bar (half-life 3 takes). */
  inhib: number;
  inhibLeak: number;
  inhibDecay: number;
  /** Day-form noise sd. */
  dayNoise: number;
  /** Sleep consolidation: share of the day's gain added overnight, scaled by the day's clean share on the bar. */
  sleep: number;
  /** Start: in-context clean tempo share of the target, bar-to-bar sd, base context gap. */
  start: number;
  startSd: number;
  gap: number;
  /** Share of an isolated take's gain that reaches the in-context skill (the rest widens the context gap). 1 = the doc's
   *  §4.1 model (the gap only shrinks); < 1 = part practice transfers partly to the whole (Naylor & Briggs 1963). */
  isoTransfer: number;
}
export const LEARNER_DEFAULT: LearnerParams = { isoTransfer: 1, w: 0.04, eta: 0.04, D: 0.08, inhib: 0.01, inhibLeak: 0.85, inhibDecay: 0.5 ** (1 / 3), dayNoise: 0.02, sleep: 0.3, start: 0.55, startSd: 0.05, gap: 0.05 };

export interface PlayOut {
  barErrors: Record<number, number>;
  barNotes: Record<number, number>;
  acc: number;
  clean: boolean;
  errorBar: number | null;
  dur: number;
  /** Every covered bar had ≥ 2 tempo steps of headroom (known material). */
  known: boolean;
  /** How clean the playing was (tempo/step.ts takeQuality): tight well under the weakest bar's clean tempo, rough near it. */
  q: number;
  /** Share of the covered bars already at mastery in context. */
  masteredShare: number;
}

export class PieceLearner {
  /** Per skill (shape.skill): in-context clean tempo, context gap, learning rate, stability, inhibition, last day played. */
  c: number[];
  g: number[];
  eta: number[];
  S: number[];
  I: number[];
  last: number[];
  floor: number[];
  private gainToday: number[];
  private cleanToday: number[];
  private takesToday: number[];
  private eps = 0;
  private day = -1;
  constructor(
    readonly shape: PieceShape,
    readonly rng: Rng,
    readonly prof: LearnerProfile,
    readonly lp: LearnerParams = LEARNER_DEFAULT,
    init?: { c?: number[]; g?: number[]; eta?: number[] },
  ) {
    const n = shape.nSkills;
    this.c = init?.c ? [...init.c] : Array.from({ length: n }, () => Math.log(lp.start) + lp.startSd * normal(rng));
    this.g = init?.g ? [...init.g] : Array.from({ length: n }, () => (prof.ctxWeak ? Math.log(1 / 0.85) : Math.max(0, lp.gap + 0.02 * normal(rng))));
    this.eta = init?.eta ? [...init.eta] : Array.from({ length: n }, () => lp.eta * prof.etaMul * Math.exp(0.2 * normal(rng)));
    if (!init?.c) {
      // hard spots: two adjacent bars (as skills), never in the first unit
      const used = new Set<number>();
      const nb = shape.nBars;
      for (let h = 0; h < prof.hard; h++) {
        let b = 4 + Math.floor(rng() * Math.max(1, nb - 6));
        const bad = (x: number) => [x - 1, x, x + 1, x + 2].some((y) => y >= 0 && y < nb && used.has(shape.skill[y]));
        for (let tries = 0; tries < 30 && bad(b); tries++) b = 4 + Math.floor(rng() * Math.max(1, nb - 6));
        for (const k of new Set([shape.skill[b], shape.skill[b + 1]])) {
          used.add(k);
          this.c[k] -= 0.25;
          this.eta[k] *= 0.5;
          this.g[k] = Math.log(1 / 0.85);
        }
      }
    }
    this.S = new Array(n).fill(1);
    this.I = new Array(n).fill(0);
    this.last = new Array(n).fill(-1);
    this.floor = this.c.map((x) => x - 0.05);
    this.gainToday = new Array(n).fill(0);
    this.cleanToday = new Array(n).fill(0);
    this.takesToday = new Array(n).fill(0);
  }
  /** The in-context clean tempo of every bar (log units). */
  barC(): number[] {
    return this.shape.skill.map((k) => this.c[k]);
  }
  /** A new day: overnight consolidation of yesterday's gain (by its accuracy), stability growth, FSRS-like forgetting. */
  startDay(day: number): void {
    for (let k = 0; k < this.shape.nSkills; k++) {
      if (this.takesToday[k] > 0) {
        const cs = this.cleanToday[k] / this.takesToday[k];
        this.c[k] += this.lp.sleep * this.gainToday[k] * cs;
        if (this.cleanToday[k] > 0) this.S[k] *= 1 + 0.6 * this.prof.sMul;
      }
      if (this.last[k] >= 0 && day > this.last[k]) {
        const R = (d: number) => (1 + ((19 / 81) * d) / this.S[k]) ** -0.5;
        const d1 = day - this.last[k];
        const d0 = Math.max(0, (this.day < 0 ? day : this.day) - this.last[k]);
        const loss = this.lp.D * this.prof.dMul * (R(Math.min(d0, d1)) - R(d1));
        this.c[k] = Math.max(this.floor[k], this.c[k] - loss);
      }
      this.gainToday[k] = 0;
      this.cleanToday[k] = 0;
      this.takesToday[k] = 0;
      this.I[k] = 0;
    }
    this.eps = this.lp.dayNoise * normal(this.rng);
    this.day = day;
  }
  /** Every bar's in-context clean tempo at least `thr` (log units; 90 % of the target). */
  mastered(thr = MASTERY): boolean {
    return this.c.every((x) => x >= thr);
  }
  /** Play bars from–to at `bpm` (null: an untimed pass at a tempo the player chooses). */
  play(from: number, to: number, bpm: number | null): PlayOut {
    const { lp } = this;
    const sk = this.shape.skill;
    const span = to - from + 1;
    const iso = span <= 4 ? 1 : span <= 8 ? 0.5 : 0;
    const barErrors: Record<number, number> = {};
    const barNotes: Record<number, number> = {};
    let notes = 0;
    let errs = 0;
    let beats = 0;
    let known = bpm !== null;
    let mast = 0;
    let minC = Infinity;
    let worst = -1;
    const u0 = bpm === null ? null : Math.log(bpm / this.shape.target);
    const cleanBar: boolean[] = [];
    let room = Infinity;
    for (let b = from; b <= to; b++) {
      const k = sk[b];
      const cb = this.c[k] + this.g[k] * iso;
      minC = Math.min(minC, cb);
      const u = u0 ?? cb - 0.2;
      if (u0 !== null && cb < u + 0.08) known = false;
      if (this.c[k] >= MASTERY) mast++;
      const p = sig((cb - u - this.I[k] + this.eps) / lp.w);
      room = Math.min(room, cb - u - this.I[k] + this.eps);
      const ok = this.rng() < p;
      cleanBar.push(ok);
      const nb = this.shape.notes[b];
      barNotes[b] = nb;
      notes += nb;
      beats += this.shape.beats[b];
      if (!ok) {
        const e = Math.min(nb, Math.max(1, Math.round(nb * (1 - p) * 0.6 + this.rng())));
        barErrors[b] = e;
        errs += e;
        if (worst < 0 || e > barErrors[worst]) worst = b;
      }
    }
    const acc = notes ? 1 - errs / notes : 1;
    const clean = repClean({ acc, timingOk: true });
    // learning (§4.1): a gain peaking just above the clean tempo (challenge point), 0.3 of it on a miss, less as the day's
    // takes on the skill pile up; untimed passes teach the notes a little. In-context clean takes shrink the context gap.
    const covered = new Set<number>();
    for (let b = from; b <= to; b++) {
      const k = sk[b];
      covered.add(k);
      const ok = cleanBar[b - from];
      const cb = this.c[k] + this.g[k] * iso;
      const sat = 1 / (1 + this.takesToday[k] / 40);
      let gain: number;
      if (u0 === null) gain = this.eta[k] * 0.4 * sat;
      else {
        const d = u0 - cb;
        const peak = d < -0.15 || d > 0.1 ? 0 : Math.exp(-(((d - 0.02) / 0.08) ** 2));
        gain = this.eta[k] * peak * (ok ? 1 : 0.3) * sat;
        if (ok && iso < 1) this.g[k] *= 1 - 0.04 * (1 - iso);
      }
      if (iso > 0 && lp.isoTransfer < 1) {
        const kept = gain * (1 - (1 - lp.isoTransfer) * iso);
        this.g[k] += gain - kept;
        gain = kept;
      }
      this.c[k] += gain;
      this.gainToday[k] += gain;
      this.takesToday[k]++;
      if (ok) this.cleanToday[k]++;
      this.last[k] = this.day;
    }
    for (let k = 0; k < this.shape.nSkills; k++) this.I[k] = covered.has(k) ? this.I[k] * lp.inhibLeak + lp.inhib : this.I[k] * lp.inhibDecay;
    const playBpm = bpm ?? Math.max(30, this.shape.target * Math.exp(minC - 0.2));
    const dur = (beats * 60) / playBpm + 10;
    return { barErrors, barNotes, acc, clean, errorBar: worst < 0 ? null : worst, dur, known, q: Math.round(100 * Math.min(notesQuality(acc), Math.max(Q_MIN, Math.min(1, 0.3 + room / 0.16)))) / 100, masteredShare: mast / span };
  }
}

// ------------------------------------------------------------------ running a policy

export type Policy = 'A' | 'B' | 'C';
export interface TakeRec {
  day: number;
  sess: number;
  dur: number;
  from: number;
  to: number;
  bpm: number | null;
  clean: boolean;
  zoom: boolean;
  known: boolean;
  masteredShare: number;
}
export interface RunOpts {
  days: number;
  /** Seconds a session (daily), or takes a day (the replay). */
  sessionSec?: number;
  takesPerDay?: number[];
  bps?: Partial<BpsConfig>;
  stopAtMastery?: boolean;
  /** B / C with the learner-rate estimator: this record is carried in (an earlier piece's), fed with the run's cold-pair
   *  events and its pace applied at every session start; the final record comes back in RunResult.rate. */
  rate?: RateRecord;
  /** Day index of day 0 on the rate record's calendar (a second piece starts after the first one's days). */
  rateDay0?: number;
  /** The musical floor per passage (owner 2026-12-09; coach barFloors): on by default; false = the raw ♩30 of before. */
  floors?: boolean;
}
export interface RunResult {
  recs: TakeRec[];
  /** Minutes and sessions until every bar's in-context clean tempo ≥ 90 % of the target (null: not in the horizon). */
  reached: { minutes: number; sessions: number } | null;
  learner: PieceLearner;
  opened: number;
  bps?: Bps;
  plan?: PlanState;
  rate?: RateRecord;
}
const dayStr = (d: number) => new Date(Date.UTC(2026, 11, 1 + d)).toISOString().slice(0, 10);
const lastBarOf = (s: PlanState) => Math.max(...s.chunks.filter((c) => c.kind === 'chunk' || c.kind === 'spot').map((c) => c.to));

export function runPolicy(policy: Policy, shape: PieceShape, learner: PieceLearner, o: RunOpts): RunResult {
  // each simulated learner starts with an empty challenge memory (β, the cross-module gap): runs never leak into each other
  chalMemSet(null);
  const recs: TakeRec[] = [];
  let reached: RunResult['reached'] = null;
  let minutes = 0;
  let plan = policy === 'A' ? initPlan(shape.piece, { target: shape.target }, dayStr(0)) : undefined;
  if (plan && o.floors === false) {
    // before the musical floor: every bar at the raw ♩30, the start share as it was
    const p0 = plan;
    plan = { ...p0, barFloor: p0.barFloor?.map(() => 30), chunks: p0.chunks.map((c) => ({ ...c, tempo: Math.max(30, Math.round(shape.target * (c.kind === 'spot' ? 0.4 : 0.55))) })), ...(p0.bps ? { bps: { ...p0.bps, floor: p0.bps.nBars ? Array(p0.bps.nBars).fill(30) : p0.bps.floor } } : {}) };
  }
  const bps = policy === 'A' ? undefined : new Bps(shape.units, shape.sections, shape.target, { ...o.bps, ...(policy === 'C' ? { zoom: false } : {}) }, undefined, shape.canon);
  let rate: RateRecord | undefined = o.rate ? { ...o.rate, events: [...o.rate.events] } : undefined;
  if (bps && rate) bps.st.rateItem = `sim${o.rateDay0 ?? 0}`;
  if (bps && o.floors !== false) bps.st.floor = barFloors(shape.piece, shape.units, shape.target);
  for (let d = 0; d < o.days && !(reached && o.stopAtMastery); d++) {
    learner.startDay(d);
    const budget = o.sessionSec ?? Infinity;
    const takes = o.takesPerDay ? (o.takesPerDay[d] ?? o.takesPerDay[o.takesPerDay.length - 1]) : Infinity;
    if (takes <= 0) continue;
    if (plan) plan = startDay(plan, dayStr(d));
    bps?.startSession(d, Number.isFinite(budget) ? budget : takes * 25);
    if (bps && rate) {
      rate = stepPace(rate, dayString(20_000 + (o.rateDay0 ?? 0) + d));
      bps.st.pace = rate.applied;
    }
    let el = 0;
    let n = 0;
    while (el < budget && n < takes) {
      let from: number;
      let to: number;
      let bpm: number | null;
      let zoom = false;
      let out: PlayOut;
      if (plan) {
        const t = nextTask(plan);
        if (!t) break;
        from = t.from;
        to = Math.min(t.to, lastBarOf(plan));
        bpm = t.spot === 'free' ? null : t.tempo;
        out = learner.play(from, to, bpm);
        const res: RepResult = { acc: out.acc, timingOk: true, errorBar: out.errorBar, barErrors: out.barErrors, barNotes: out.barNotes, q: out.q };
        plan = recordRep(plan, t, res, new Date(Date.UTC(2026, 11, 1 + d, 17, 0, Math.round(el)))).state;
      } else {
        const t: BpsTake = bps!.next(budget - el);
        from = t.from;
        to = t.to;
        bpm = t.bpm;
        zoom = t.zoom;
        out = learner.play(from, to, bpm);
        bps!.record(t, { barErrors: out.barErrors, barNotes: out.barNotes, acc: out.acc, clean: out.clean, dur: out.dur, q: out.q });
      }
      el += out.dur;
      n++;
      minutes += out.dur / 60;
      recs.push({ day: d, sess: d, dur: out.dur, from, to, bpm, clean: out.clean, zoom, known: out.known, masteredShare: out.masteredShare });
      if (!reached && learner.mastered()) {
        reached = { minutes, sessions: d + 1 };
        if (o.stopAtMastery) break;
      }
    }
    bps?.endSession();
    if (bps && rate) {
      for (const ev of bps.st.rateEvents) rate = addRateEvent(rate, { ...ev, day: dayString(20_000 + (o.rateDay0 ?? 0) + d) });
      bps.st.rateEvents = [];
    }
  }
  const opened = plan ? Math.max(-1, ...plan.chunks.filter((c) => (c.kind === 'chunk' || c.kind === 'spot') && c.status !== 'locked').map((c) => c.to)) + 1 : bps!.openEnd + 1;
  return { recs, reached, learner, opened, bps, plan, ...(rate ? { rate } : {}) };
}

// ------------------------------------------------------------------ metrics (§4.3)

export interface Metrics {
  reached: number;
  /** Even mastery within 14 daily sessions. */
  reached14: number;
  minutes: number;
  sessions: number;
  knownShare: number;
  masteredShare: number;
  longestSpot: number;
  runsPerSession: number;
  zoomsPerSession: number;
  maxMissStreak: number;
  streaks3PerSession: number;
  lowRateShare: number;
  bandShare: number;
  cleanRate: number;
  partsWholeGap: number;
  endMinPct: number;
  endSpreadPct: number;
  openedShare: number;
}
export function metricsOf(r: RunResult, horizonMinutes: number, horizonSessions: number): Metrics {
  const recs = r.recs;
  const timed = recs.filter((x) => x.bpm !== null);
  const tTot = timed.reduce((a, x) => a + x.dur, 0) || 1;
  const all = recs.reduce((a, x) => a + x.dur, 0) || 1;
  const sessions = new Set(recs.map((x) => x.sess)).size || 1;
  // longest run of consecutive takes on one spot (≤ 4 bars, all sharing a bar)
  let longest = 0;
  let cur = 0;
  let lo = 0;
  let hi = -1;
  for (const x of recs) {
    const short = x.to - x.from + 1 <= 4;
    if (short && cur > 0 && x.from <= hi && x.to >= lo) {
      lo = Math.max(lo, x.from);
      hi = Math.min(hi, x.to);
      cur++;
    } else if (short) {
      lo = x.from;
      hi = x.to;
      cur = 1;
    } else cur = 0;
    longest = Math.max(longest, cur);
  }
  // misses, rolling clean rate (10 takes, within the session)
  let ms = 0;
  let maxMs = 0;
  let streaks3 = 0;
  let low = 0;
  let band = 0;
  let bandN = 0;
  const bySess = new Map<number, TakeRec[]>();
  for (const x of recs) bySess.set(x.sess, [...(bySess.get(x.sess) ?? []), x]);
  for (const xs of bySess.values()) {
    ms = 0;
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i];
      if (!x.clean) {
        ms++;
        if (ms === 3) streaks3++;
      } else ms = 0;
      maxMs = Math.max(maxMs, ms);
      const win = xs.slice(Math.max(0, i - 9), i + 1);
      if (win.length >= 5) {
        const rate = win.filter((y) => y.clean).length / win.length;
        if (rate < 0.7) low += x.dur;
        bandN++;
        if (rate >= 0.7 && rate <= 0.9) band++;
      }
    }
  }
  // parts-vs-whole tempo gap over the last 3 practice days: per bar, best clean isolated (≤ 4 bars) vs in-context (≥ 8)
  const days = [...new Set(recs.map((x) => x.day))].slice(-3);
  const iso = new Map<number, number>();
  const ctx = new Map<number, number>();
  for (const x of recs) {
    if (!days.includes(x.day) || !x.clean || x.bpm === null) continue;
    const span = x.to - x.from + 1;
    const m = span <= 4 ? iso : span >= 8 ? ctx : null;
    if (!m) continue;
    for (let b = x.from; b <= x.to; b++) m.set(b, Math.max(m.get(b) ?? 0, x.bpm));
  }
  const gaps: number[] = [];
  for (const [b, v] of iso) if (ctx.has(b)) gaps.push(1 - ctx.get(b)! / v);
  gaps.sort((a, b) => a - b);
  const c = r.learner.barC();
  const nOpen = Math.max(1, r.opened);
  const open = c.slice(0, nOpen);
  return {
    reached: r.reached ? 1 : 0,
    reached14: r.reached && r.reached.sessions <= 14 ? 1 : 0,
    minutes: r.reached ? r.reached.minutes : horizonMinutes,
    sessions: r.reached ? r.reached.sessions : horizonSessions,
    knownShare: timed.filter((x) => x.known && !x.zoom).reduce((a, x) => a + x.dur, 0) / tTot,
    masteredShare: recs.reduce((a, x) => a + x.dur * x.masteredShare, 0) / all,
    longestSpot: longest,
    runsPerSession: recs.filter((x) => x.to - x.from + 1 >= 8).length / sessions,
    zoomsPerSession: recs.filter((x) => x.zoom).length / sessions,
    maxMissStreak: maxMs,
    streaks3PerSession: streaks3 / sessions,
    lowRateShare: low / all,
    bandShare: bandN ? band / bandN : 0,
    cleanRate: recs.filter((x) => x.clean).length / Math.max(1, recs.length),
    partsWholeGap: gaps.length ? gaps[gaps.length >> 1] : NaN,
    endMinPct: 100 * Math.exp(Math.min(...c)),
    endSpreadPct: 100 * (Math.exp(Math.max(...open)) - Math.exp(Math.min(...open))),
    openedShare: r.opened / c.length,
  };
}

export interface Agg {
  mean: number;
  sd: number;
  p10: number;
  p90: number;
}
export function agg(xs: number[]): Agg {
  const v = xs.filter((x) => Number.isFinite(x));
  if (!v.length) return { mean: NaN, sd: NaN, p10: NaN, p90: NaN };
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, v.length - 1));
  const s = [...v].sort((a, b) => a - b);
  return { mean, sd, p10: s[Math.floor(0.1 * (s.length - 1))], p90: s[Math.ceil(0.9 * (s.length - 1))] };
}

/** One cell: `seeds` learners of a profile, the same seed for every policy. */
export function runCell(shape: PieceShape, prof: LearnerProfile, policy: Policy, seeds: number, o: RunOpts, seed0 = 20261208, lp: LearnerParams = LEARNER_DEFAULT): Metrics[] {
  const out: Metrics[] = [];
  for (let i = 0; i < seeds; i++) {
    const seed = (seed0 + 7919 * i) >>> 0;
    const learner = new PieceLearner(shape, mulberry32(seed), prof, lp);
    // the learner's draws during practice come from its own stream; the profile draws above are identical per seed
    const r = runPolicy(policy, shape, learner, o);
    const hm = (o.days * (o.sessionSec ?? 0)) / 60;
    out.push(metricsOf(r, hm, o.days));
  }
  return out;
}

// ------------------------------------------------------------------ the replay (§4.2)

export interface LogTake {
  at: string;
  chunk: string;
  tempo: number;
  acc: number;
  clean: boolean;
  bar?: number | null;
}
export type ChunkMap = Record<string, [number, number]>;
const dayIdx = (at: string, first: string) => Math.round((Date.parse(at.slice(0, 10)) - Date.parse(first.slice(0, 10))) / 86_400_000);
const isoOf = (span: number) => (span <= 4 ? 1 : span <= 8 ? 0.5 : 0);

/** Takes over which the fitted learning saturates (1 − 1/e of it). */
export const FIT_HALF = 30;
export interface LogFit {
  /** Per skill (the shape's skill index). */
  c0: number[];
  a: number;
  g: number;
  w: number;
  ll: number;
  /** Fitted in-context tempo at the end of the log. */
  cEnd: number[];
  observed: boolean[];
}
/**
 * Max-likelihood fit per skill (shape.skill; with a N(ln 0.55, 0.1²) prior) of c_b(t) = c0_b + a·(1 − e^(−n/FIT_HALF)), n = takes covering b
 * so far (a saturating curve: ln(1 + n) let the much-played opening bars float to 112 % of the target), a
 * shared context gap g (isolated takes play g faster) and the width w (grid). A clean take: every covered bar clean; a
 * miss with its worst bar known: that bar failed (the others unknown); a miss without a bar: not all clean.
 */
export function fitLog(log: LogTake[], chunks: ChunkMap, target: number, skill: number[], ws = [0.04, 0.06]): LogFit {
  const nBars = Math.max(...skill) + 1;
  const sk = (b: number) => skill[b];
  // (a burst at the target is a one-note taste of it, never evidence: coach.ts)
  const takes = log.filter((x) => chunks[x.chunk] && x.tempo < target).map((x) => ({ ...x, from: chunks[x.chunk][0], to: chunks[x.chunk][1], u: Math.log(x.tempo / target) }));
  const counts: number[][] = [];
  const nb = new Array(nBars).fill(0);
  for (const t of takes) {
    const row: number[] = [];
    for (let b = t.from; b <= t.to; b++) row.push(1 - Math.exp(-nb[sk(b)] / FIT_HALF));
    counts.push(row);
    for (let b = t.from; b <= t.to; b++) nb[sk(b)]++;
  }
  const observed = nb.map((x) => x > 0);
  const m = Math.log(0.55);
  let best: LogFit | null = null;
  for (const w of ws) {
    const x = [...new Array(nBars).fill(m), 0.15, 0.05];
    const mo = new Array(x.length).fill(0);
    const vo = new Array(x.length).fill(0);
    let ll = 0;
    for (let it = 1; it <= 2500; it++) {
      const grad = new Array(x.length).fill(0);
      ll = 0;
      const a = x[nBars];
      const g = x[nBars + 1];
      takes.forEach((t, i) => {
        const iso = isoOf(t.to - t.from + 1);
        const zs: number[] = [];
        for (let b = t.from; b <= t.to; b++) zs.push((x[sk(b)] + a * counts[i][b - t.from] + g * iso - t.u) / w);
        const ps = zs.map(sig);
        const dz = new Array(zs.length).fill(0);
        if (t.clean) {
          ps.forEach((p, k) => {
            ll += Math.log(Math.max(p, 1e-9));
            dz[k] = 1 - p;
          });
        } else if (t.bar !== null && t.bar !== undefined && t.bar >= t.from && t.bar <= t.to) {
          ps.forEach((p, k) => {
            // the worst bar failed; nothing is assumed about the others (they may have failed too — crediting them clean
            // let every bar never blamed drift up to 84–112 % of the target)
            if (t.from + k === t.bar) {
              ll += Math.log(Math.max(1 - p, 1e-9));
              dz[k] = -p;
            }
          });
        } else {
          const P = ps.reduce((q, p) => q * p, 1);
          ll += Math.log(Math.max(1 - P, 1e-9));
          ps.forEach((p, k) => (dz[k] = (-P / Math.max(1 - P, 1e-9)) * (1 - p)));
        }
        dz.forEach((d, k) => {
          const b = sk(t.from + k);
          grad[b] += d / w;
          grad[nBars] += (d * counts[i][k]) / w;
          grad[nBars + 1] += (d * iso) / w;
        });
      });
      for (let b = 0; b < nBars; b++) {
        ll -= (x[b] - m) ** 2 / (2 * 0.1 ** 2);
        grad[b] -= (x[b] - m) / 0.1 ** 2;
      }
      // a prior on the learning amount: N(0.15, 0.04²) (the log's evidence on it is one-sided: only a miss's worst bar is
      // stored, so bars never blamed drift up without it)
      ll -= (x[nBars] - 0.15) ** 2 / (2 * 0.04 ** 2);
      grad[nBars] -= (x[nBars] - 0.15) / 0.04 ** 2;
      // Adam
      const lr = 0.003;
      for (let j = 0; j < x.length; j++) {
        mo[j] = 0.9 * mo[j] + 0.1 * grad[j];
        vo[j] = 0.999 * vo[j] + 0.001 * grad[j] ** 2;
        const mh = mo[j] / (1 - 0.9 ** it);
        const vh = vo[j] / (1 - 0.999 ** it);
        x[j] += (lr * mh) / (Math.sqrt(vh) + 1e-8);
      }
      x[nBars] = Math.max(0, Math.min(0.6, x[nBars]));
      x[nBars + 1] = Math.max(0, Math.min(0.3, x[nBars + 1]));
    }
    const c0 = x.slice(0, nBars);
    const fit: LogFit = { c0, a: x[nBars], g: x[nBars + 1], w, ll, cEnd: c0.map((c, b) => c + x[nBars] * (1 - Math.exp(-nb[b] / FIT_HALF))), observed };
    if (!best || fit.ll > best.ll) best = fit;
  }
  return best!;
}

export interface Validity {
  logLoss: number;
  auc: number;
  /** Deciles: mean predicted, observed clean share, takes. */
  calib: [number, number, number][];
}
function scoreOf(ps: number[], ys: boolean[]): Validity {
  const ll = -ps.reduce((a, p, i) => a + Math.log(Math.max(1e-6, ys[i] ? p : 1 - p)), 0) / ps.length;
  const pos = ps.filter((_, i) => ys[i]);
  const neg = ps.filter((_, i) => !ys[i]);
  let auc = 0;
  for (const p of pos) for (const q of neg) auc += p > q ? 1 : p === q ? 0.5 : 0;
  auc /= Math.max(1, pos.length * neg.length);
  const idx = ps.map((p, i) => [p, i] as [number, number]).sort((a, b) => a[0] - b[0]);
  const calib: [number, number, number][] = [];
  for (let k = 0; k < 10; k++) {
    const part = idx.slice(Math.floor((k * idx.length) / 10), Math.floor(((k + 1) * idx.length) / 10));
    if (!part.length) continue;
    calib.push([part.reduce((a, x) => a + x[0], 0) / part.length, part.filter((x) => ys[x[1]]).length / part.length, part.length]);
  }
  return { logLoss: ll, auc, calib };
}
/**
 * §4.2 step 1: the log in time order through the BPS estimator, scoring each take's predicted clean chance before its
 * evidence is added (P = min_b σ((μ_b − u_eff)/w)), against the current model (the chunk's best clean tempo so far:
 * σ((ln best − u)/w), 0.5 before any clean take).
 */
export function estimatorValidity(log: LogTake[], chunks: ChunkMap, units: { from: number; to: number }[], sections: number[], target: number, cfg: Partial<BpsConfig>): { bps: Validity; base: Validity } {
  const bps = new Bps(units, sections, target, cfg);
  bps.opened = units.length;
  const first = log[0].at;
  let day = -1;
  const pB: number[] = [];
  const pA: number[] = [];
  const ys: boolean[] = [];
  const best = new Map<string, number>();
  const w = bps.cfg.w;
  for (const x of log) {
    const ch = chunks[x.chunk];
    if (!ch) continue;
    const d = dayIdx(x.at, first);
    if (d !== day) {
      bps.startSession(d, 1e9);
      day = d;
    }
    const [from, to] = ch;
    const ctx = to - from + 1 > 4 || (cfg.joinCtx !== false && x.chunk.startsWith('s'));
    const u = Math.log(x.tempo / target);
    const ueff = ctx ? u : u + Math.log(bps.rho);
    // the take as good as its weakest bar (the doc's segment rule); the product of per-bar chances (independent bars)
    // under-predicts long runs badly (a 48-bar run → 0.00 while 63 % were clean)
    let P = 1;
    for (let b = from; b <= to; b++) P = Math.min(P, sig((bps.est[b].mu - ueff) / w));
    pB.push(P);
    const bt = best.get(x.chunk);
    pA.push(bt === undefined ? 0.5 : sig(Math.log(bt / x.tempo) / w));
    ys.push(x.clean);
    if (x.clean) best.set(x.chunk, Math.max(bt ?? 0, x.tempo));
    // evidence: a clean take every bar clean; a miss with its worst bar known that bar wrong; a miss without a bar: skipped
    if (!x.clean && (x.bar === null || x.bar === undefined)) continue;
    const barErrors: Record<number, number> = {};
    const barNotes: Record<number, number> = {};
    for (let b = from; b <= to; b++) barNotes[b] = 1;
    if (!x.clean && x.bar !== null && x.bar !== undefined) barErrors[x.bar] = 1;
    bps.observe({ from, to, bpm: x.tempo, ctx }, { barErrors, barNotes });
  }
  return { bps: scoreOf(pB, ys), base: scoreOf(pA, ys) };
}

/** Takes per log day (index 0 = the log's first day). */
export function takesPerDay(log: LogTake[]): number[] {
  const first = log[0].at;
  const out: number[] = [];
  for (const x of log) {
    const d = dayIdx(x.at, first);
    while (out.length <= d) out.push(0);
    out[d]++;
  }
  return out;
}
