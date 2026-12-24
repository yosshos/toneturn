// The adaptive challenge, one policy for every module that climbs a tempo (SPEC-PRACTICE-LOOP §3.6, v1.2; owner
// 2026-12-10, all 13 questions of §11.2 approved). Its users: the key session (drills/keyCoach.ts), the family coach on both
// spiral axes — By topic and the daily workout's list runs (drills/coach.ts; Licks and Encore run on the same Drills run)
// and the piece coach (piece/bps.ts, the whole run included). Level tests,
// promotion rounds and voice never get one (a test measures).
//
// A challenge is a MEASUREMENT: one announced take above the working tempo, where the evidence says the learner might just
// hold it; the answer is graded (where it broke, by how much) and used — a jump, a closer second try, a spot, or nothing.
// It never costs progress (I9).
//
//   §3.6.2 how often: a hazard per eligible clean take, P = 1 − exp(−t/τ), t = active minutes since the last episode ended,
//          τ = τ0 / (g_clean · g_streak · g_rate · g_lag · g_stuck) (chalTau); a deterministic draw (chalDraw) so a session
//          replays; with no episode yet and t ≥ 1.5·τ the next eligible take is one; CHAL_GAP normal takes between episodes
//          (per module, and across modules per material: chalMem.gap); none in the last CHAL_TAIL_MIN minutes, none after
//          CHAL_FAILS big misses on a span today, none in a slump (chalDue).
//   §3.6.3 how big: the soft minimum of the evidence jump Δ_E and the material jump Δ_M (the speed curve read at the
//          effective speed ν_eff = ν̂·(1 + η·λ/8)), then the bisection under a known ceiling, the 120 % target cap, and no
//          challenge under base + 2 steps (chalSize).
//   §3.6.4 grading: clean / big miss / localized / near miss → a follow-up strictly between, at most CHAL_FOLLOW; the slope
//          measured from two graded points; exits for timing-only misses and "slower, not better" (chalGrade).
//   β: the learner's calibration per course area (chalMem.beta), moved after every episode (chalClose).
//   The episode log (chalMem.log): every episode as the calibration plan needs (§3.6.7).
// Pure apart from chalMem (the one challenge memory every module shares; the app seeds it from the learner-rate book and
// writes it back — mastery/chalBook.ts), chalTrace (which module asked: tests/challengeEverywhere.test.ts) and the sweep's
// switch chalOff.

import { MAELZEL, STEP_MAX, stepCap, stepVerdict, typicalUpNps, type Ease, type MissGrade, type MissGradeName } from './tempo/step';
import type { TakeMetrics } from './drills/types';
import { tempoMark } from './drills/isoLatin';
import { matItemId } from './practice/materialAlias';
import { COURSE_DEFS, COURSE_IDS, INSTRUMENT_DEFS, type IdsIn, type InstrumentId } from './registry';
import { BOUNDARY_DEFAULTS, mapInstruments } from './registry/owner';

// ------------------------------------------------------------------------------------------------ constants (§3.6.7)
/** Normal takes between two episodes (kept from v1). */
export const CHAL_GAP = 6;
/** Big misses on one span in a day before no more challenges there today (now counting big misses only). */
export const CHAL_FAILS = 2;
/** No challenge in the session's last this many minutes (kept). */
export const CHAL_TAIL_MIN = 5;
/** A short run (a daily-workout block is 2-9 minutes) closes at most this share of its length at the end: a flat 5 minutes would close a
 *  run of 5 minutes or less altogether and the workout would never offer a challenge. Runs of 15 minutes or more are unchanged. */
export const CHAL_TAIL_SHARE = 1 / 3;
/** The hazard's time constant (minutes; guess, the old second-challenge minute). */
export const CHAL_TAU0 = 8;
/** The guarantee: with no episode yet this session and t ≥ this × τ, the next eligible take is one. */
export const CHAL_SURE_TAU = 1.5;
/** The aimed clean chance at the challenge (guess). */
export const CHAL_P0 = 0.45;
/** The error slope at 3 notes a second: wrong-note share per log unit above the clean edge (guess). */
export const CHAL_S0 = 1.2;
/** The slope's speed factor bounds (sqrt(stepCap(3)/stepCap(ν_eff)), clamped). */
export const CHAL_S_LO = 0.7;
export const CHAL_S_HI = 1.6;
/** Follow-ups per episode. */
export const CHAL_FOLLOW = 2;
/** Localization: the worst 2-unit window holds at least L0 of the wrong notes and at most NW of the notes. */
export const CHAL_L0 = 0.6;
export const CHAL_NW = 0.35;
/** The calibration term's step and bound. */
export const CHAL_BETA_STEP = 0.2;
export const CHAL_BETA_MAX = 0.15;
/** Complexity as extra speed (a level-8 texture counts as 1 + η times its speed; guess). */
export const CHAL_ETA = 1;
/** The calibration grid's switch (tests/chalCalibration.test.ts; never set by the app): τ0, p0, s0 and η in use. */
export const chalTune = { tau0: CHAL_TAU0, p0: CHAL_P0, s0: CHAL_S0, eta: CHAL_ETA };
/** The soft minimum's sharpness (guess). */
export const CHAL_K = 4;
/** A microphone path's false-wrong rate until measured from the device's calibration takes (guess). */
export const CHAL_E_MIC = 0.03;
/** The hazard's boost on a plateau (owner's "feels stuck"). */
export const CHAL_STUCK = 2;
/** The largest challenge as a share of the target (the pass rule's own margin line). */
export const CHAL_CAP = 1.2;
/** The logistic width of the shared estimator (mastery/tempoEstimate EST_DEFAULT.w). */
export const CHAL_W = 0.08;
/** The across-module gap for one material: the CHAL_GAP takes in minutes (≈ 3 min, §3.6.2's estimate of the gap). */
export const CHAL_GAP_MIN = 3;
/** The slump line (§3.6.2: under 60 % clean of the last 10 timed takes). */
export const CHAL_SLUMP = 0.6;
/** A grid step (log units) when a module does not give its own: ≈ 4 %. */
export const CHAL_STEP = Math.log(1.04);

/** The modules that climb a tempo. */
export type ChalModule = 'keySession' | 'topic' | 'workout' | 'list' | 'piece';
export type ChalInst = IdsIn<'inLadderInst'>;
/** An instrument id (a DrillSpec's, a piece's; absent = the keyboard) as the challenge's speed scale, through the registry:
 *  a mode instrument reads its main one (organ → piano, upright → bass); one without a scale of its own is on piano's. */
export function chalInstOfId(i: string | undefined): ChalInst {
  const def = i !== undefined && i in INSTRUMENT_DEFS ? INSTRUMENT_DEFS[i as InstrumentId] : null;
  const main: string = def ? (def.variantOf ?? i!) : '';
  return main in CHAL_NPS_REF ? (main as ChalInst) : CHAL_INST_KEYS;
}
/** The course area of β for a speed scale (per learner and course area, shared by the piece coach and the drills): the
 *  registry's course whose main mode is that instrument. */
export function chalAreaOfInst(i: ChalInst): string {
  return COURSE_IDS.find((c) => COURSE_DEFS[c].modes[0].instrument === i) ?? i;
}
/** The instruments' speed standards (registry speed.line; memory top-tiers-decisions). */
export const CHAL_NPS_REF = mapInstruments('inLadderInst', (p) => p.speed!.line);
/** The keyboard's scale: the one every instrument without a scale of its own reads. */
const CHAL_INST_KEYS: ChalInst = BOUNDARY_DEFAULTS.instrumentDefault;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const logit = (p: number) => Math.log(p / (1 - p));

/** A deterministic draw in [0, 1) from the session start and the take number (SPEC-CLIMB-SYNC §2.2). */
export function chalDraw(startedAt: number, takes: number): number {
  let h = (Math.floor(startedAt / 1000) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (takes + 0x7f4a7c15), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------------------------------------ the shared memory
/** One episode, as the calibration plan needs it (§3.6.7): the module, the material, the base and the probes. */
export interface ChalLogEntry {
  /** When it ended (ms). */
  at: number;
  mod: ChalModule;
  mat: string;
  area: string;
  /** The base and the challenge (♩), the aimed clean chance, the effective speed, λ, the slope it started with. */
  base: number;
  bpm: number;
  pc: number;
  nu: number;
  lam: number;
  s0: number;
  /** Δ_E and Δ_M (log units) and the size taken. */
  dE: number;
  dM: number;
  /** Every graded probe: its tempo (♩), wrong-note share (after the mic subtraction), worst window's share of the wrong
   *  notes (L) and of the notes (Nw), and its grade. */
  probes: { bpm: number; e: number; L: number; Nw: number; g: ChalGradeKind }[];
  /** The episode's outcome, y (the share of the jump that held) and the slope measured from two points (if any). */
  out: ChalGradeKind;
  y: number;
  s?: number;
  /** The click setting and the input path (the calibration's splits). */
  click?: string;
  src?: 'midi' | 'mic';
  /** §3.7: a self-announced challenge (the learner's own tempo above the coach's ask `ask`, ♩); `pc` is then the evidence's
   *  own prediction at that tempo. */
  own?: { ask: number };
}
/** §3.7: one take at the learner's own tempo, chosen against suggested (the calibration's record of every choice). */
export interface OwnLogEntry {
  at: number;
  mod: ChalModule;
  mat: string;
  /** The coach's ask and the tempo played (♩). */
  ask: number;
  bpm: number;
  k: 'fast' | 'slow';
  clean: boolean;
}
/** The one challenge memory every module shares (§3.6.2 "one gap across modules", §3.6.4 β, §3.6.7 the log). */
export interface ChalMemory {
  /** β per learner course area (`keys`, `guitar`, …): the calibration term and its episode count. */
  beta: Record<string, { b: number; n: number }>;
  /** Per material (`matKey` or the item id): when its last episode ended (ms) and in which module. */
  gap: Record<string, { at: number; mod: ChalModule }>;
  /** The newest episodes (at most CHAL_LOG_MAX). */
  log: ChalLogEntry[];
  /** §3.7: the newest own-tempo takes, chosen against suggested (at most CHAL_LOG_MAX). */
  own: OwnLogEntry[];
  /** Bumped on every change (the app writes the memory back when it moved). */
  rev: number;
}
export const CHAL_LOG_MAX = 200;
export const chalMem: ChalMemory = { beta: {}, gap: {}, log: [], own: [], rev: 0 };
/** Replace the memory (the app's load from the learner-rate book; tests reset it). */
export function chalMemSet(m: Partial<ChalMemory> | null): void {
  chalMem.beta = { ...(m?.beta ?? {}) };
  chalMem.gap = { ...(m?.gap ?? {}) };
  chalMem.log = [...(m?.log ?? [])].slice(-CHAL_LOG_MAX);
  chalMem.own = [...(m?.own ?? [])].slice(-CHAL_LOG_MAX);
  chalMem.rev = m?.rev ?? 0;
  chalSess = { at: 0, v: [], start: 0, had: 0, since: CHAL_GAP };
}
export const chalBeta = (area: string): number => chalMem.beta[area]?.b ?? 0;

/** One session's last timed verdicts across its coach runs (SPEC-PRACTICE-LOOP I18, "none in a slump"): a workout is one
 *  coach run per block and each run's `chal.recent` starts empty, so a block opening right after a slump read an empty
 *  window and could open an episode (the owner's rule is the session's last 10 takes, not the block's). Each run notes its
 *  window after every take and the next block of the same session starts from it (CoachBackground.recent). Under
 *  SESSION_MS apart is one session (SPEC-WORKOUT-SUBAREA §5 test 6, the cold-session rule). */
export const CHAL_SESSION_MS = 2 * 3_600_000;
/** Owner 2026-12-22: the hazard's clock is the session's too (§3.6.2: "t = active minutes since the last episode ended, or
 *  since the session started"). Each block of a workout started its own clock, and in a block of 5–9 minutes it never ran
 *  long enough: a Level 7 player met 5 challenges in 25 workouts. `start`: the session's first take; `lastMs` / `had` / `since`:
 *  when its last episode ended, how many it had, and the takes played since. */
interface ChalSess {
  at: number;
  v: boolean[];
  start: number;
  lastMs?: number;
  had: number;
  since: number;
}
let chalSess: ChalSess = { at: 0, v: [], start: 0, had: 0, since: CHAL_GAP };
const inChalSess = (now: number): boolean => now - chalSess.at < CHAL_SESSION_MS && now >= chalSess.at;
/** A run's window and episode counters after its take (`takes`: the run's takes so far), told at `now`. */
export function chalSessionNote(recent: readonly boolean[] | undefined, now: number, ch?: Pick<ChalCount, 'lastAt' | 'had' | 'lastMs'>, takes = 0): void {
  if (!recent?.length) return;
  const start = inChalSess(now) ? chalSess.start : now;
  chalSess = { at: now, v: recent.slice(-10), start, had: ch?.had ?? 0, since: ch ? Math.max(0, takes - ch.lastAt) : CHAL_GAP, ...(ch?.lastMs !== undefined ? { lastMs: ch.lastMs } : {}) };
}
/** The session so far at `now`, for the next run of it: the last verdicts and the challenge counters to start from (`takes`
 *  counted from 0 again); null past a session's gap. */
export function chalSessionStart(now: number): (ChalCount & { recent: boolean[] }) | null {
  if (!inChalSess(now) || !chalSess.v.length) return null;
  return { lastAt: -Math.min(CHAL_GAP, chalSess.since), eligible: 0, had: chalSess.had, lastMs: chalSess.lastMs ?? chalSess.start, recent: [...chalSess.v] };
}
/** Told after every change of the memory (the app writes it back into the learner-rate book: mastery/chalBook.ts). */
export const chalMemListeners = new Set<() => void>();
function chalBump(): void {
  chalMem.rev++;
  for (const f of chalMemListeners) f();
}

/** Which module asked, and how many challenges it was given (the principle sweep's proof of the shared path). */
export const chalTrace: Record<string, { asked: number; given: number }> = {};
/** The sweep's counterfactual: no challenge anywhere (never set by the app). */
export const chalOff = { on: false };

// ------------------------------------------------------------------------------------------------ §3.6.2 how often
export interface ChalFreqIn {
  /** Clean share of the last 10 timed takes. */
  r10: number;
  /** Clean takes in a row on this span. */
  streak: number;
  /** The learner's pace m (learnerRate, 0.67–1.28; 1 = the defaults). */
  pace?: number;
  /** Whole runs: how far the run's 70 % point sits above its last clean tempo (log units; ≤ 0 = no lag). */
  lag?: number;
  /** The module's run step (log units) for g_lag. */
  runStep?: number;
  /** The span is on a plateau (the module's own stall signal). */
  stuck?: boolean;
}
/** The hazard's time constant (minutes); Infinity when struggling (g_clean 0: no challenge). */
export function chalTau(f: ChalFreqIn): number {
  const gClean = clamp((f.r10 - CHAL_SLUMP) / 0.3, 0, 1);
  if (gClean <= 0) return Infinity;
  const gStreak = Math.min(1, Math.max(0, f.streak) / 4);
  if (gStreak <= 0) return Infinity;
  const gRate = clamp(f.pace ?? 1, 0.5, 1.5);
  const gLag = 1 + Math.max(0, f.lag ?? 0) / Math.max(1e-6, f.runStep ?? 0.04);
  const gStuck = f.stuck ? CHAL_STUCK : 1;
  return chalTune.tau0 / (gClean * gStreak * gRate * gLag * gStuck);
}
/** The chance that an eligible take turns into a challenge, t minutes after the last episode. */
export const chalHazard = (tMin: number, tau: number): number => (Number.isFinite(tau) && tau > 0 ? 1 - Math.exp(-Math.max(0, tMin) / tau) : 0);

/** The session's challenge counters (each module keeps them in its own state). */
export interface ChalCount {
  /** The take number when the last episode ended (the gap counts normal takes from it). */
  lastAt: number;
  /** Eligible takes so far. */
  eligible: number;
  /** Episodes started this session. */
  had: number;
  /** The clock (the module's `now`, ms) when the last episode ended; absent = the session's start. */
  lastMs?: number;
}
export const chalCountStart = (): ChalCount => ({ lastAt: -CHAL_GAP, eligible: 0, had: 0 });

/** The eligibility and the draw (§3.6.2). Counts the eligible take and, on yes, the episode (mutates `ch`). */
export interface ChalDueIn {
  module: ChalModule;
  /** Clean takes in a row on this span (2 needed). */
  tidy: number;
  /** The session's take number (normal takes; the gap counts them). */
  takes: number;
  /** Big misses on this span today. */
  fails: number;
  /** The draw's seed (the session's start) and the session's clock (ms) and length (minutes). */
  seed: number;
  startedAt: number;
  now: number;
  minutes: number;
  /** The last timed takes' verdicts (newest last; at most 10 are read). Absent: treated as all clean. */
  recent?: readonly boolean[];
  pace?: number;
  lag?: number;
  runStep?: number;
  stuck?: boolean;
  /** The material's identity across modules (practice/material.ts matKey, or the item id): one gap for all. */
  mat?: string;
  /** The wall clock (ms) for the across-module gap (absent: `now`). */
  wall?: number;
  /** The day's cold or measuring take is still to come (no challenge before it, §3.6.2 v1.2). */
  coldPending?: boolean;
  /** A teacher switched challenges off for this item (§3.6.8, Q12). */
  teacherOff?: boolean;
}
/** Why chalDue said no (the sweeps read it). */
export let chalWhyNot = '';
/** DEV ONLY (screenshots, e2e): `window.__ttChal = n` (or `true` = 1) makes the next n draws a challenge — chalDue says
 *  yes past its own gates (cold take, streak, gap, fails, tail, slump, the draw); the switches (chalOff, a teacher's
 *  "off") and each module's own checks before it (a clean timed take, room above the climb) still hold. Every module
 *  asks the one chalDue (key session, By topic, the workout, lists, licks, pieces), so one hook forces any of them.
 *  Inert in a production build: import.meta.env.DEV is false there and the branch is dropped. */
function chalForced(): boolean {
  if (!import.meta.env?.DEV || typeof window === 'undefined') return false;
  const w = window as unknown as { __ttChal?: number | boolean };
  const n = w.__ttChal === true ? 1 : typeof w.__ttChal === 'number' ? w.__ttChal : 0;
  if (n <= 0) return false;
  w.__ttChal = n - 1;
  return true;
}
export function chalDue(ch: ChalCount, o: ChalDueIn): boolean {
  const tr = (chalTrace[o.module] ??= { asked: 0, given: 0 });
  tr.asked++;
  const no = (w: string) => ((chalWhyNot = w), false);
  if (chalOff.on) return no('off');
  if (o.teacherOff) return no('teacher');
  if (chalForced()) {
    ch.had++;
    tr.given++;
    ch.lastAt = o.takes;
    ch.lastMs = o.now;
    chalWhyNot = '';
    return true;
  }
  if (o.coldPending) return no('cold');
  if (o.tidy < 2) return no('streak');
  // (I18: the streak is the session's last two timed takes too — a rung's own streak can span another visit's misses)
  const last2 = (o.recent ?? []).slice(-2);
  if (last2.length === 2 && !(last2[0] && last2[1])) return no('streak');
  if (o.takes - ch.lastAt < CHAL_GAP) return no('gap');
  if (o.fails >= CHAL_FAILS) return no('fails');
  const el = (o.now - o.startedAt) / 60_000;
  if (el > o.minutes - Math.min(CHAL_TAIL_MIN, o.minutes * CHAL_TAIL_SHARE)) return no('tail');
  const rec = (o.recent ?? []).slice(-10);
  const r10 = rec.length ? rec.filter(Boolean).length / rec.length : 1;
  if (rec.length >= 10 && r10 < CHAL_SLUMP) return no('slump');
  const wall = o.wall ?? o.now;
  const g = o.mat ? chalMem.gap[matItemId(o.mat)] : undefined;
  if (g && g.mod !== o.module && wall >= g.at && wall - g.at < CHAL_GAP_MIN * 60_000) return no('gapX');
  ch.eligible++;
  const tau = chalTau({ r10, streak: o.tidy, pace: o.pace, lag: o.lag, runStep: o.runStep, stuck: o.stuck });
  const t = (o.now - (ch.lastMs ?? o.startedAt)) / 60_000;
  const P = chalHazard(t, tau);
  const sure = ch.had === 0 && Number.isFinite(tau) && t >= CHAL_SURE_TAU * tau;
  if (!(sure || chalDraw(o.seed, o.takes) < P)) return no('draw');
  ch.had++;
  tr.given++;
  // (the gap counts from the episode's start until chalEnd moves it to its end: follow-ups are the same episode)
  ch.lastAt = o.takes;
  ch.lastMs = o.now;
  chalWhyNot = '';
  return true;
}
/** The episode ended: the gap and the hazard's clock start again from here (mutates `ch`); the across-module clock. */
export function chalEnd(ch: ChalCount, takes: number, now: number, mat?: string, module?: ChalModule, wall?: number): void {
  ch.lastAt = Math.max(ch.lastAt, takes);
  ch.lastMs = Math.max(ch.lastMs ?? now, now);
  if (mat && module) {
    chalMem.gap = { ...chalMem.gap, [matItemId(mat)]: { at: wall ?? now, mod: module } };
    const keys = Object.keys(chalMem.gap);
    if (keys.length > 300) delete chalMem.gap[keys[0]];
    chalBump();
  }
}

// ------------------------------------------------------------------------------------------------ §3.6.3 how big
/** The material jump (§3.6.3 steps 1–4): the speed `nps` at the base, the complexity λ (levels of the D scale, 0–8), the
 *  instrument's speed scale → the effective speed and Δ_M = ln(1 + 1.6·stepCap(ν_eff) + 0.04). */
export function chalMaterial(nps: number, lam: number, inst: ChalInst = 'piano', eta = chalTune.eta): { nuHat: number; nuEff: number; dM: number } {
  const nuHat = (Math.max(0.05, nps) * 7) / CHAL_NPS_REF[inst];
  const nuEff = nuHat * (1 + (eta * clamp(lam, 0, 8)) / 8);
  return { nuHat, nuEff, dM: Math.log(1 + 1.6 * stepCap(nuEff) + 0.04) };
}
/** λ from a tempo-free D (700 + 90 per level), clamped 0…8. */
export const chalLambda = (dFree: number): number => clamp((dFree - 700) / 90, 0, 8);
/** The aimed clean chance p_c = clamp(p0 − 0.5·ln m − β, 0.30, 0.60). */
export const chalPc = (pace = 1, beta = 0, p0 = chalTune.p0): number => clamp(p0 - 0.5 * Math.log(Math.max(0.1, pace)) - beta, 0.3, 0.6);
/** The evidence jump Δ_E = μ + w_eff·logit(1 − p_c) − u_b (log units), w_eff = sqrt(w² + (3/π²)·σ²). */
export function chalDeltaE(mu: number, sigma: number, ub: number, pc: number, w = CHAL_W): number {
  const wEff = Math.sqrt(w * w + (3 / (Math.PI * Math.PI)) * sigma * sigma);
  return mu + wEff * logit(1 - pc) - ub;
}
/** The soft minimum (Δ_E^−k + Δ_M^−k)^(−1/k): never above either; a non-positive one decides. */
export function softMin(a: number, b: number, k = CHAL_K): number {
  if (a <= 0 || b <= 0) return Math.min(a, b);
  return Math.pow(Math.pow(a, -k) + Math.pow(b, -k), -1 / k);
}

/** Everything the size reads (§3.6.1), tempos as ♩ against one target. */
export interface ChalSizeIn {
  /** The base: the clean take the challenge follows (♩). */
  base: number;
  /** The target (♩): log units are ln(♩ / target), the 120 % cap is read from it (a teacher's tempo when set). */
  target: number;
  /** The span's 50 % point (log units of the target) and its spread. */
  mu: number;
  sigma: number;
  /** The base speed (notes a second) and the tempo-free complexity λ. */
  nps: number;
  lam: number;
  inst?: ChalInst;
  pace?: number;
  beta?: number;
  /** A known ceiling on this span: the missed challenge's tempo and its graded edge (♩), ≤ 30 days old. */
  ceil?: { m: number; e: number } | null;
  /** A module's hard top (♩), e.g. Encore's goal. */
  cap?: number;
  /** The grid step (log units). */
  st?: number;
  /** Overrides for the calibration sim. */
  p0?: number;
  eta?: number;
}
export interface ChalSize {
  /** The challenge tempo (♩), or 0: no challenge (nothing harder to try than the normal climb). */
  bpm: number;
  u: number;
  dE: number;
  dM: number;
  d: number;
  pc: number;
  nuEff: number;
}
export function chalSize(x: ChalSizeIn): ChalSize {
  const T = x.target;
  const ub = Math.log(x.base / T);
  const st = x.st ?? CHAL_STEP;
  const pc = chalPc(x.pace, x.beta, x.p0);
  const dE = chalDeltaE(x.mu, x.sigma, ub, pc);
  const { nuEff, dM } = chalMaterial(x.nps, x.lam, x.inst, x.eta);
  const d = softMin(dE, dM);
  let u = ub + d;
  // 1. the bisection under a known ceiling (never at or over a missed challenge's tempo)
  if (x.ceil && x.ceil.m > 0) {
    const um = Math.log(x.ceil.m / T);
    const ue = Math.log(Math.max(x.base, x.ceil.e) / T);
    if (ue < u) u = Math.min(u, (ue + um) / 2);
  }
  // 2. the target cap, and a module's hard top
  u = Math.min(u, Math.log(CHAL_CAP), x.cap ? Math.log(x.cap / T) : Infinity);
  // 3. the floor: nothing harder to try than the normal climb
  const bpm = Math.round(T * Math.exp(u));
  const ok = u >= ub + 2 * st - 1e-9 && bpm >= x.base + 2;
  return { bpm: ok ? bpm : 0, u, dE, dM, d, pc, nuEff };
}

// ------------------------------------------------------------------------------------------------ §3.6.4 grading
export type ChalGradeKind = 'clean' | 'big' | 'local' | 'near' | 'timing' | 'slower' | 'end';
/** The starting error slope at this effective speed: s0 · clamp(sqrt(stepCap(3)/stepCap(ν_eff)), 0.7, 1.6). */
export const chalSlope0 = (nuEff: number, s0 = chalTune.s0): number => s0 * clamp(Math.sqrt(stepCap(3) / stepCap(Math.max(0.05, nuEff))), CHAL_S_LO, CHAL_S_HI);

/** One graded take of an episode. */
export interface ChalTakeIn {
  clean: boolean;
  /** Stopped before the end. */
  stopped?: boolean;
  /** Share of notes right. */
  acc: number;
  /** The pulse held (absent: true). */
  timingOk?: boolean;
  /** Wrong notes and notes per unit (bar; a progression's chord): e, L and N_w are read from them. Absent: e = 1 − acc,
   *  no localization. */
  unitErrors?: Record<number, number>;
  unitNotes?: Record<number, number>;
  /** A microphone take: the input path's false-wrong rate is subtracted (CHAL_E_MIC until measured). */
  mic?: boolean;
  eMic?: number;
  /** Graded on notes only: an uncalibrated output path, or a flexible piece (a timing failure never sets a ceiling). */
  notesOnly?: boolean;
}
/** An episode in flight (the module keeps it with its queued take). Tempos in log units of `target`. */
export interface ChalEpisode {
  mod: ChalModule;
  mat: string;
  area: string;
  target: number;
  ub: number;
  /** The probe being played. */
  uc: number;
  st: number;
  pc: number;
  nuEff: number;
  lam: number;
  s: number;
  /** The slope was measured from two points. */
  sMeasured?: boolean;
  dE: number;
  dM: number;
  follow: number;
  probes: { u: number; e: number; L: number; Nw: number; g: ChalGradeKind }[];
  /** The lowest missed probe and the last edge (log units). */
  um?: number;
  ue?: number;
  click?: string;
  src?: 'midi' | 'mic';
  /** §3.7: a self-announced challenge at the learner's own tempo (the coach asked `ask` ♩): graded the same, never a
   *  follow-up (the tempo is the learner's), never a big miss toward CHAL_FAILS (it costs nothing). */
  own?: { ask: number };
}
/** Open an episode from its size. */
export function chalOpen(sz: ChalSize, x: { module: ChalModule; mat: string; area: string; base: number; target: number; lam: number; st?: number; click?: string; src?: 'midi' | 'mic'; s0?: number }): ChalEpisode {
  const T = x.target;
  return {
    mod: x.module,
    mat: x.mat,
    area: x.area,
    target: T,
    ub: Math.log(x.base / T),
    uc: Math.log(sz.bpm / T),
    st: x.st ?? CHAL_STEP,
    pc: sz.pc,
    nuEff: sz.nuEff,
    lam: x.lam,
    s: chalSlope0(sz.nuEff, x.s0),
    dE: sz.dE,
    dM: sz.dM,
    follow: 0,
    probes: [],
    ...(x.click ? { click: x.click } : {}),
    ...(x.src ? { src: x.src } : {}),
  };
}
/** e, L and N_w of a take (§3.6.4): the wrong-note share and the worst window of 2 neighbouring units. */
export function chalMeasures(r: ChalTakeIn): { e: number; L: number; Nw: number; win: [number, number] | null } {
  const er = r.unitErrors;
  const nt = r.unitNotes;
  let e = 1 - r.acc;
  let L = 0;
  let Nw = 1;
  let win: [number, number] | null = null;
  if (er && nt) {
    const us = Object.keys(nt).map(Number).sort((a, b) => a - b);
    const N = us.reduce((s, u) => s + (nt[u] ?? 0), 0);
    const E = us.reduce((s, u) => s + (er[u] ?? 0), 0);
    if (N > 0) e = E / N;
    if (E > 0 && us.length > 1) {
      let best = -1;
      for (let i = 0; i + 1 < us.length; i++) {
        const w = (er[us[i]] ?? 0) + (er[us[i + 1]] ?? 0);
        if (w > best) {
          best = w;
          win = [us[i], us[i + 1]];
          Nw = ((nt[us[i]] ?? 0) + (nt[us[i + 1]] ?? 0)) / N;
        }
      }
      L = best / E;
    }
  }
  if (r.mic) e = Math.max(0, e - (r.eMic ?? CHAL_E_MIC));
  return { e, L, Nw, win };
}
/** The grade of one take of an episode and what follows. Returns the updated episode (a copy). */
export interface ChalGraded {
  ep: ChalEpisode;
  g: ChalGradeKind;
  /** The episode is over (no follow-up). */
  done: boolean;
  /** A follow-up at this tempo (♩) when not done. */
  next?: number;
  /** The ceiling to keep (♩: the lowest missed probe and the edge), when one is set. */
  ceil?: { m: number; e: number };
  /** A big miss (counts toward CHAL_FAILS). */
  big: boolean;
  /** A localized miss: its window of units. */
  win?: [number, number] | null;
  /** The share of the jump that held (β's y), when done. */
  y?: number;
}
export function chalGrade(ep0: ChalEpisode, r: ChalTakeIn): ChalGraded {
  const ep: ChalEpisode = { ...ep0, probes: [...ep0.probes] };
  const T = ep.target;
  const bpmOf = (u: number) => Math.round(T * Math.exp(u));
  const jump = Math.max(1e-6, ep0.probes.length ? Math.log(Math.exp(ep.uc)) - ep.ub : ep.uc - ep.ub);
  const firstJump = (ep.probes[0]?.u ?? ep.uc) - ep.ub || jump;
  const m = chalMeasures(r);
  const prev = ep.probes[ep.probes.length - 1];
  const ceilOut = (): { m: number; e: number } | undefined => (ep.um !== undefined ? { m: bpmOf(ep.um), e: bpmOf(Math.max(ep.ub, ep.ue ?? ep.ub)) } : undefined);
  const finish = (g: ChalGradeKind, y: number, big0: boolean, extra: Partial<ChalGraded> = {}): ChalGraded => {
    ep.probes.push({ u: ep.uc, e: m.e, L: m.L, Nw: m.Nw, g });
    // (§3.7: an own-tempo take costs nothing — never a big miss toward the day's limit)
    const big = big0 && !ep.own;
    return { ep, g, done: true, big, y: clamp(y, 0, 1), ...(ep.um !== undefined && !extra.ceil ? { ceil: ceilOut() } : {}), ...extra };
  };
  if (r.clean) {
    // the existing path: evidence at u_c; a ceiling at or under it is cleared (the module does it)
    const y = (ep.uc - ep.ub) / firstJump;
    return finish('clean', ep.probes.length ? y : 1, false);
  }
  const timing = r.acc >= 0.9 && r.timingOk === false && m.e < 0.02;
  if (timing && r.notesOnly) {
    // graded on notes only (an uncalibrated output, a flexible piece): the notes held, so no ceiling, no big miss
    return finish('timing', (ep.uc - ep.ub) / firstJump, false, { ceil: undefined });
  }
  const noteMiss = (): boolean => {
    ep.um = Math.min(ep.um ?? Infinity, ep.uc);
    return true;
  };
  if (timing) {
    // no error size: a plain bisection between the base and this probe
    noteMiss();
    const uf = (ep.ub + ep.uc) / 2;
    if (ep.own || ep.follow >= CHAL_FOLLOW || uf < ep.ub + ep.st - 1e-9 || uf > ep.uc - ep.st + 1e-9) {
      ep.ue = Math.max(ep.ue ?? ep.ub, ep.ub);
      return finish('timing', 0, false);
    }
    ep.probes.push({ u: ep.uc, e: m.e, L: m.L, Nw: m.Nw, g: 'timing' });
    ep.follow++;
    ep.ue = ep.ub;
    ep.uc = uf;
    return { ep, g: 'timing', done: false, next: bpmOf(uf), big: false };
  }
  const notesOnly = !!r.notesOnly;
  // a follow-up no better than the probe before it: the errors are not tempo-driven — the episode ends (a big miss for the
  // ceiling; the measured slope is not kept)
  if (prev && m.e >= prev.e && !r.stopped) {
    noteMiss();
    ep.ue = Math.max(ep.ub, Math.min(ep.ue ?? ep.ub, ep.uc));
    ep.s = ep0.s;
    return finish('slower', 0, !notesOnly, notesOnly ? { ceil: undefined } : {});
  }
  // the slope from the episode's two graded points (a secant)
  let s = ep.s;
  if (prev && m.e < prev.e && prev.u > ep.uc) {
    s = Math.max(0.05, (prev.e - m.e) / (prev.u - ep.uc));
    ep.s = s;
    ep.sMeasured = true;
  }
  const edge = ep.uc - m.e / s;
  if (r.stopped || r.acc < 0.5 || edge <= ep.ub + ep.st + 1e-9) {
    noteMiss();
    ep.ue = Math.max(ep.ub, edge);
    return finish('big', 0, !notesOnly, notesOnly ? { ceil: undefined } : {});
  }
  if (m.L >= CHAL_L0 && m.Nw <= CHAL_NW) {
    noteMiss();
    ep.ue = Math.max(ep.ub, edge);
    return finish('local', 1 - m.e, false, { win: m.win });
  }
  // a near miss: a follow-up strictly between the base and this probe
  noteMiss();
  ep.ue = Math.max(ep.ub, edge);
  const uf = clamp(edge, ep.ub + ep.st, ep.uc - ep.st);
  if (ep.own || ep.follow >= CHAL_FOLLOW || ep.uc - ep.st < ep.ub + ep.st - 1e-9 || bpmOf(uf) >= bpmOf(ep.uc) || bpmOf(uf) <= bpmOf(ep.ub)) {
    return finish('near', (edge - ep.ub) / firstJump, false);
  }
  ep.probes.push({ u: ep.uc, e: m.e, L: m.L, Nw: m.Nw, g: 'near' });
  ep.follow++;
  ep.uc = uf;
  return { ep, g: 'near', done: false, next: bpmOf(uf), big: false, win: m.win };
}
/** The episode is over: β moves (y against the aim), the log gets its entry. Returns the log entry. */
export function chalClose(ep: ChalEpisode, g: ChalGraded, now: number): ChalLogEntry {
  const y = g.y ?? 0;
  const cur = chalMem.beta[ep.area] ?? { b: 0, n: 0 };
  const b = clamp(cur.b + CHAL_BETA_STEP * (y - ep.pc), -CHAL_BETA_MAX, CHAL_BETA_MAX);
  chalMem.beta = { ...chalMem.beta, [ep.area]: { b, n: cur.n + 1 } };
  const T = ep.target;
  const bpmOf = (u: number) => Math.round(T * Math.exp(u));
  const first = ep.probes[0];
  const entry: ChalLogEntry = {
    at: now,
    mod: ep.mod,
    mat: ep.mat,
    area: ep.area,
    base: bpmOf(ep.ub),
    bpm: bpmOf(first?.u ?? ep.uc),
    pc: Math.round(ep.pc * 1000) / 1000,
    nu: Math.round(ep.nuEff * 100) / 100,
    lam: Math.round(ep.lam * 100) / 100,
    s0: Math.round(chalSlope0(ep.nuEff) * 1000) / 1000,
    dE: Math.round(ep.dE * 10000) / 10000,
    dM: Math.round(ep.dM * 10000) / 10000,
    probes: ep.probes.map((p) => ({ bpm: bpmOf(p.u), e: Math.round(p.e * 1000) / 1000, L: Math.round(p.L * 100) / 100, Nw: Math.round(p.Nw * 100) / 100, g: p.g })),
    out: g.g,
    y: Math.round(y * 1000) / 1000,
    ...(ep.sMeasured ? { s: Math.round(ep.s * 1000) / 1000 } : {}),
    ...(ep.click ? { click: ep.click } : {}),
    ...(ep.src ? { src: ep.src } : {}),
    ...(ep.own ? { own: { ask: Math.round(ep.own.ask) } } : {}),
  };
  chalMem.log = [...chalMem.log, entry].slice(-CHAL_LOG_MAX);
  chalBump();
  return entry;
}

// ------------------------------------------------------------------------------------------------ the drills' evidence
/** One stored take of an item for the evidence adapter: its tempo (♩), clean or not, when (ms). */
export interface ChalHistTake {
  bpm: number;
  clean: boolean;
  at: number;
}
/** §3.6.1 the drills' evidence adapter: the shared tempo estimator (mastery/tempoEstimate.ts, the same logistic update
 *  the piece's bars use — not a second scorer) replayed over the item's stored takes. μ and σ in log units of `target`. */
export function chalEvidenceOf(takes: readonly ChalHistTake[], target: number, now: number, w = CHAL_W): { mu: number; sigma: number; n: number } {
  const xs = [...takes].filter((t) => t.bpm > 0).sort((a, b) => a.at - b.at);
  if (!xs.length) return { mu: 0, sigma: 0.15, n: 0 };
  // the same constants as EST_DEFAULT (w, D, q, qTake) and a new element's v0 (EST_V0)
  const D = 0.08;
  const q = 0.002;
  const qTake = 0.03 ** 2;
  let mu = Math.log(xs[0].bpm / target);
  let v = 0.15 ** 2;
  let S = 1;
  let day = Math.floor(xs[0].at / 86_400_000);
  for (const t of xs) {
    const d = Math.floor(t.at / 86_400_000);
    if (d > day) {
      const R = (1 + ((19 / 81) * (d - day)) / S) ** -0.5;
      mu -= D * (1 - R);
      v += q * (d - day);
      S = t.clean ? S * 2 : Math.max(1, S / 2);
      day = d;
    }
    const u = Math.log(t.bpm / target);
    const p = 1 / (1 + Math.exp(-(mu - u) / w));
    v += qTake;
    v = 1 / (1 / v + (p * (1 - p)) / (w * w));
    mu += (v * ((t.clean ? 1 : 0) - p)) / w;
  }
  const dn = Math.floor(now / 86_400_000);
  if (dn > day) {
    const R = (1 + ((19 / 81) * (dn - day)) / S) ** -0.5;
    mu -= D * (1 - R);
    v += q * (dn - day);
  }
  return { mu, sigma: Math.sqrt(v), n: xs.length };
}

// ------------------------------------------------------------------------------------------------ legacy helpers
/** The material jump at a speed alone (piano, no complexity): `at` × exp(Δ_M), or halfway to a known ceiling above it —
 *  the v1 jump (SPEC-CLIMB-SYNC §2.3), kept as the bound the key session's tests read. */
export function chalTarget(at: number, ceil: number): number {
  const jump = 1.6 * stepCap(at) + 0.04;
  if (ceil > at * (1 + jump * 0.7)) return (at + ceil) / 2;
  return at * (1 + jump);
}

// ------------------------------------------------------------------------------------------------ lines (en / he)
/** The announcement before the count-in (the tempo bar's "Challenge" chip with the ♩). */
export const chalLabel = (bpm: number, lang: 'he' | 'en'): string => (lang === 'he' ? `אתגר: ${tempoMark(bpm, lang)}` : `Challenge: ${tempoMark(bpm, lang)}`);
/** A follow-up's announcement (§3.6.4): it says it is a follow-up and its tempo. */
export const chalFollowLabel = (bpm: number, lang: 'he' | 'en'): string => (lang === 'he' ? `שוב קצת לאט יותר: ${tempoMark(bpm, lang)}` : `Again a little slower: ${tempoMark(bpm, lang)}`);
/** The chip/line of a challenge or a follow-up. */
export const chalLine = (bpm: number, follow: boolean, lang: 'he' | 'en'): string => (follow ? chalFollowLabel(bpm, lang) : chalLabel(bpm, lang));

// ------------------------------------------------------------------------------------------------ §3.7 own tempo
// The learner's own tempo (owner 2026-12-10): one `− ♩ +` control in every module, kept as a number of metronome marks
// above (+) or below (−) the coach's ask. One resolver (ownResolve) for every module; faster than the coach is a
// self-announced challenge (chalOwnOpen: §3.6.4's grading, no follow-up, no big miss, the CHAL_GAP spacing but not the
// hazard's episode: chalOwnEnd); slower is practice only (the modules' `own: 'slow'` path). Every own take is logged.

/** The lowest own tempo (the metronome's lowest mark). */
export const OWN_MIN = MAELZEL[0];
/** The own-tempo grid: the metronome's marks, carried on past ♩208 in eighths' steps of 8 (fast pieces and the key
 *  session's note values ask over the dial's top: 216, 224, … — about 4 % a step, as the dial's top marks). */
export const OWN_GRID: readonly number[] = [...MAELZEL, ...Array.from({ length: 30 }, (_, i) => 216 + 8 * i)];
/**
 * Owner 2026-12-13 (the Minuet, target ♩140: + jumped 138 → 144, the target could not be set): the one tempo stepper's
 * stops — the metronome marks, the target itself, and fine stops (1 ♩ under ♩100, else 2 ♩) in the last typical clean
 * step under the target. That window comes from the base tempo and the density (tempoRule.typicalUpNps at the target's
 * notes per second, npb = notes per beat; memory tempo-step-inputs: never a flat %), at least 4 ♩.
 */
export function ownGrid(target?: number, npb = 2): readonly number[] {
  if (!target || !(target > 0)) return OWN_GRID;
  const T = Math.round(target);
  const n = Math.max(0.25, npb);
  const w = Math.max(4, (typicalUpNps((T * n) / 60) * 60) / n - T);
  const f = T < 100 ? 1 : 2;
  const fine: number[] = [T];
  for (let x = T - f; x >= T - w - 1e-6; x -= f) fine.push(x);
  return [...new Set([...OWN_GRID, ...fine])].sort((a, b) => a - b);
}
/** `steps` stops away from `bpm` (+ above, − below; off the grid the first stop past it counts as one); with a target,
 *  the stops are ownGrid's (the target and fine stops near it). */
export function ownMarks(bpm: number, steps: number, target?: number, npb?: number): number {
  const G = ownGrid(target, npb);
  let b = bpm;
  for (let i = 0; i < Math.abs(steps); i++) {
    const m = steps > 0 ? G.find((x) => x > b + 0.5) : [...G].reverse().find((x) => x < b - 0.5);
    if (m === undefined) break;
    b = m;
  }
  return b;
}
/** The highest own tempo: 120 % of the module's one target (the strip's; the challenge cap's), and a module's hard top. */
export const ownTop = (target: number, cap?: number): number => Math.min(target > 0 ? CHAL_CAP * target : Infinity, cap && cap > 0 ? cap : Infinity);
export type OwnKind = 'coach' | 'measure' | 'fast' | 'slow';
export interface OwnIn {
  /** The coach's ask (♩, as played). */
  coach: number;
  /** The learner's choice: marks above (+) or below (−) the coach's ask; 0 = the coach's tempo. */
  steps: number;
  /** The module's one target (♩, in the played note value) and its hard top (Encore's goal). */
  target: number;
  /** Notes per beat of the material (the fine stops' window; default 2). */
  npb?: number;
  cap?: number;
  /** A plain working take (timed, not a probe, warm-up, challenge, follow-up or variation): only these take an own tempo. */
  plain: boolean;
  /** A measuring take is due: the coach's tempo is used, and one line says so. */
  measuring?: boolean;
  /** Owner 2026-12-11: why a take that is not plain keeps the coach's tempo (the control says it in one line; the
   *  choice is kept and applies from the next plain take — never silently ignored). */
  hold?: OwnHold;
}
/** Why the next take keeps the coach's tempo although the learner chose another (owner 2026-12-11: never silent). */
export type OwnHold = 'untimed' | 'warm' | 'probe' | 'challenge' | 'variation' | 'review' | 'promotion' | 'measure';
export interface OwnPlan {
  /** The take's tempo (♩). */
  bpm: number;
  kind: OwnKind;
  /** The cap held the choice down. */
  capped: boolean;
  /** `+` and `−` can move (the control's buttons). */
  up: boolean;
  down: boolean;
  /** Owner 2026-12-11: the learner's choice waits on this take (the reason the control shows); absent = it applies. */
  hold?: OwnHold;
  /** `+` stopped at the cap (120 % of the target, ♩): the control says so (never silently disabled). */
  top?: number;
  /** The stepper's stops (ownGrid): the target and its fine stops, for the control's own marks and typed entry. */
  target?: number;
  npb?: number;
}
/** §3.7: the take's tempo and kind from the coach's ask and the learner's marks (every module). */
export function ownResolve(o: OwnIn): OwnPlan {
  const top = ownTop(o.target, o.cap);
  const at = (k: number): number => {
    let b = ownMarks(o.coach, k, o.target, o.npb);
    if (k > 0 && b > top + 1e-6) b = Math.max(o.coach, [...ownGrid(o.target, o.npb)].reverse().find((x) => x <= top + 1e-6) ?? o.coach);
    return b;
  };
  const cur = at(o.steps);
  const up = at(o.steps + 1) > cur + 0.5;
  const down = at(o.steps - 1) < cur - 0.5;
  const capped = o.steps > 0 && ownMarks(o.coach, o.steps, o.target, o.npb) > top + 1e-6;
  const lim = { ...(!up && Number.isFinite(top) ? { top: Math.round(top) } : {}), ...(o.target > 0 ? { target: o.target } : {}), ...(o.npb ? { npb: o.npb } : {}) };
  if (!o.steps) return { bpm: o.coach, kind: 'coach', capped: false, up, down, ...lim };
  if (!o.plain) return { bpm: o.coach, kind: 'coach', capped: false, up, down, hold: o.hold ?? 'review', ...lim };
  if (o.measuring) return { bpm: o.coach, kind: 'measure', capped: false, up, down, hold: 'measure', ...lim };
  const kind: OwnKind = cur > o.coach + 0.5 ? 'fast' : cur < o.coach - 0.5 ? 'slow' : 'coach';
  return { bpm: kind === 'coach' ? o.coach : cur, kind, capped, up, down, ...lim };
}
/** Typed entry (owner 2026-12-13: tap the number, type ♩140): the stops from the coach's ask to the stop nearest the typed
 *  tempo (within OWN_MIN and the cap), as the stepper's marks — the one stepper keeps marks, so a typed tempo is a mark. */
export function ownStepsTo(coach: number, bpm: number, target?: number, npb?: number): number {
  if (!Number.isFinite(bpm)) return 0;
  const top = ownTop(target ?? 0);
  const want = Math.max(OWN_MIN, Math.min(bpm, Number.isFinite(top) ? top : bpm));
  const G = ownGrid(target, npb);
  let best = 0;
  let gap = Math.abs(coach - want);
  for (const dir of [1, -1]) {
    for (let k = 1; k <= G.length; k++) {
      const b = ownMarks(coach, dir * k, target, npb);
      const g = Math.abs(b - want);
      if (g < gap - 1e-6) {
        gap = g;
        best = dir * k;
      }
      if (dir > 0 ? b >= want : b <= want) break;
    }
  }
  return best;
}
/** The one short line of a held choice (owner 2026-12-11: the control is never silently locked). */
export function ownHoldLine(h: OwnHold, lang: 'he' | 'en'): string {
  const T: Record<OwnHold, [string, string]> = {
    untimed: ['Untimed take: your tempo from the next timed one.', 'טייק חופשי: הקצב שלכם מהטייק הבא בקצב.'],
    warm: ['Warm-up: your tempo from the next take.', 'חימום: הקצב שלכם מהטייק הבא.'],
    probe: ["Quick check at the coach's tempo; yours next.", 'בדיקה קצרה בקצב המאמן; שלכם בטייק הבא.'],
    challenge: ["Coach's challenge: your tempo after it.", 'אתגר של המאמן: הקצב שלכם אחריו.'],
    variation: ["A variation at the coach's tempo; yours next.", 'וריאציה בקצב המאמן; שלכם בטייק הבא.'],
    review: ["This take at the coach's tempo; yours next.", 'הטייק הזה בקצב המאמן; שלכם בטייק הבא.'],
    promotion: ["Promotion round: the coach's tempo.", 'סבב קידום: בקצב המאמן.'],
    measure: ["Measuring take: the coach's tempo.", 'טייק מדידה: בקצב של המאמן.'],
  };
  return T[h][lang === 'he' ? 1 : 0];
}
/** `+` at the cap: one short line (♩ = the cap). */
export const ownTopLine = (bpm: number, lang: 'he' | 'en'): string => (lang === 'he' ? `עד ⁦♩${bpm}⁩ (120% מהיעד).` : `Up to ♩${bpm} (120% of the target).`);
/** The note a measuring take shows when the learner's own tempo waits (one line). */
export const ownMeasureLine = (lang: 'he' | 'en'): string => (lang === 'he' ? 'טייק מדידה: בקצב של המאמן.' : "Measuring take: the coach's tempo.");

/** §3.7: a self-announced challenge at `bpm` (♩) over the coach's ask `base`: sized by the shared size (its Δ_E, Δ_M and
 *  ν_eff go in the log), its aimed chance the evidence's own prediction at that tempo, p = σ((μ − u)/w_eff). */
export function chalOwnOpen(x: { module: ChalModule; mat: string; area: string; base: number; bpm: number; target: number; mu: number; sigma: number; nps: number; lam: number; inst?: ChalInst; pace?: number; beta?: number; st?: number; click?: string; src?: 'midi' | 'mic' }): ChalEpisode {
  const T = x.target > 0 ? x.target : x.bpm;
  const sz = chalSize({ base: x.base, target: T, mu: x.mu, sigma: x.sigma, nps: x.nps, lam: x.lam, inst: x.inst, pace: x.pace, beta: x.beta, st: x.st });
  const u = Math.log(x.bpm / T);
  const wEff = Math.sqrt(CHAL_W * CHAL_W + (3 / (Math.PI * Math.PI)) * x.sigma * x.sigma);
  const p = clamp(1 / (1 + Math.exp(-(x.mu - u) / wEff)), 0.05, 0.95);
  const ep = chalOpen({ ...sz, bpm: x.bpm, u, pc: p }, { module: x.module, mat: x.mat, area: x.area, base: x.base, target: T, lam: x.lam, st: x.st, click: x.click, src: x.src });
  return { ...ep, own: { ask: x.base } };
}
/** §3.7: an own-tempo episode ended — the CHAL_GAP spacing counts from here (per module and across modules per material),
 *  the hazard's episode does not (no `had`, its clock unmoved). */
export function chalOwnEnd(ch: ChalCount, takes: number, mat?: string, module?: ChalModule, wall?: number): void {
  ch.lastAt = Math.max(ch.lastAt, takes);
  if (mat && module) {
    chalMem.gap = { ...chalMem.gap, [matItemId(mat)]: { at: wall ?? Date.now(), mod: module } };
    const keys = Object.keys(chalMem.gap);
    if (keys.length > 300) delete chalMem.gap[keys[0]];
    chalBump();
  }
}
/** An episode ended, the own or the coach's way. */
export function chalEndEp(ep: ChalEpisode, ch: ChalCount, takes: number, now: number, mat?: string, module?: ChalModule, wall?: number): void {
  if (ep.own) chalOwnEnd(ch, takes, mat, module, wall ?? now);
  else chalEnd(ch, takes, now, mat, module, wall);
}
/** §3.7: one own-tempo take logged, chosen against suggested. */
export function chalOwnLog(e: OwnLogEntry): void {
  chalMem.own = [...chalMem.own, { ...e, ask: Math.round(e.ask), bpm: Math.round(e.bpm) }].slice(-CHAL_LOG_MAX);
  chalBump();
}
/** The own tempo's lines: the chip before the take and the line after a faster one. */
export const ownLabel = (bpm: number, lang: 'he' | 'en'): string => (lang === 'he' ? `הקצב שלכם: ${tempoMark(bpm, lang)}` : `Your tempo: ${tempoMark(bpm, lang)}`);
/**
 * Owner 2026-12-13 (Melody in F: asked ♩110, his own ♩120 clean; the Minuet: asked ♩110, his own ♩138 clean run): a clean
 * take at the learner's own tempo above the ask is acknowledged in one line, and it is the reached tempo from now on —
 * the next ask (`next`, never under it, capped at the target) is named.
 */
export const ownReachedLine = (bpm: number, ask: number, next: number, lang: 'he' | 'en', target?: number): string => {
  // above the target: a bonus, never the level (owner 2026-12-13) — the next ask is the target, and the line says why
  if (target !== undefined && bpm > target) return overTargetLine(bpm, target, lang);
  const more = next > bpm ? (lang === 'he' ? ` הבא: ${tempoMark(next, lang)}.` : ` Next: ${tempoMark(next, lang)}.`) : '';
  return lang === 'he'
    ? `נקי ב־${tempoMark(bpm, lang)}, בקצב שלכם — מעל ${tempoMark(ask, lang)} שביקשתי. זו הרמה שלכם כאן עכשיו.${more}`
    : `Clean at ${tempoMark(bpm, lang)}, your own tempo, above the ${tempoMark(ask, lang)} asked. That's your level here now.${more}`;
};
/**
 * Owner 2026-12-13 (Melody in F, target ♩120: a challenge passed at ♩144, "that's your level now", then "now ♩120"): a clean
 * take above the piece's target is a bonus — said so, and the level stays the target, which the next ask returns to.
 */
export const overTargetLine = (bpm: number, target: number, lang: 'he' | 'en'): string =>
  lang === 'he'
    ? `נקי ב־${tempoMark(bpm, lang)}, מעל היעד ${tempoMark(target, lang)} — בונוס. הרמה שלכם כאן היא היעד: ממשיכים ב־${tempoMark(target, lang)}.`
    : `Clean at ${tempoMark(bpm, lang)}, above the ${tempoMark(target, lang)} target — a bonus. Your level here is the target: on at ${tempoMark(target, lang)}.`;
export const ownAfterLine = (clean: boolean, bpm: number, back: number, lang: 'he' | 'en'): string =>
  clean
    ? lang === 'he'
      ? `נקי ב־${tempoMark(bpm, lang)}, בקצב שלכם.`
      : `Clean at ${tempoMark(bpm, lang)}, your tempo.`
    : lang === 'he'
      ? `מהיר מדי בינתיים — שום דבר לא ירד. המאמן נשאר ב־${tempoMark(back, lang)}.`
      : `Too fast for now — nothing lost. The coach stays at ${tempoMark(back, lang)}.`;

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// SPEC-VARIATION-STEPS §2–§3 (owner 2026-12-14, all 4 defaults approved): ONE practice run per unit — clean in a row for
// the challenge (chalDue reads runClean), missed in a row for its mirror, the step-down (stepDue) — and the step-down's
// easier takes and their required return (stepEasy), with the owed carry when the session ends first. Every module asks
// these: the key session, By topic, the daily workout, the lists, the piece coach and the improvisation stages.

/** T1: not-clean takes in a row AT the unit's floor (owner Q1: 2 everywhere). */
export const STEP_FLOOR_MISSES = 2;
/** T2: counted misses in a row on the unit [A]. */
export const STEP_RUN_MISSES = 3;
/** Easier takes at most per step-down before the unit is left with the return owed (guess, §2.6). */
export const STEP_MAX_EASY = 3;
export { STEP_MAX };

/** The take's verdict as the run reads it (§2.1): 'neutral' (excused, the own slower take, not counted by the grade)
 *  neither adds nor clears. */
export type RunVerdict = 'clean' | 'almost' | 'miss' | 'neutral';
/** Per unit: clean (> 0) or missed (< 0) takes in a row; not-clean in a row; not-clean in a row at the floor. */
export type PracticeRun = Record<string, { n: number; notClean: number; floor: number }>;

/** The run after a graded take on `unit` (pure). 'almost' clears n and adds to notClean; only clean clears notClean;
 *  `floor` counts notClean over takes at the floor (a take above the floor resets it). */
export function runNext(run: PracticeRun | undefined, unit: string, v: RunVerdict, atFloor: boolean): PracticeRun {
  const r0 = run?.[unit] ?? { n: 0, notClean: 0, floor: 0 };
  if (v === 'neutral') return { ...(run ?? {}), [unit]: r0 };
  const n = v === 'clean' ? Math.max(0, r0.n) + 1 : v === 'miss' ? Math.min(0, r0.n) - 1 : 0;
  const notClean = v === 'clean' ? 0 : r0.notClean + 1;
  const floor = v === 'clean' || !atFloor ? 0 : r0.floor + 1;
  return { ...(run ?? {}), [unit]: { n, notClean, floor } };
}
/** Clean takes in a row on the unit (the challenge's streak: today's `tidy`). */
export const runClean = (run: PracticeRun | undefined, unit: string): number => Math.max(0, run?.[unit]?.n ?? 0);
/** Counted misses in a row on the unit. */
export const runMiss = (run: PracticeRun | undefined, unit: string): number => Math.max(0, -(run?.[unit]?.n ?? 0));
/** Not-clean takes in a row on the unit ('almost' included). */
export const runNotClean = (run: PracticeRun | undefined, unit: string): number => run?.[unit]?.notClean ?? 0;
/** A clean run cut short (the challenge's own slump guard: a missed easier take clears the clean run, §2.4). */
/** The run's verdict of a graded take (§2.1): clean only past the module's quality gate (`gate` false: a clean take
 *  that is not tidy clears the clean run like "almost"); a miss the grade does not count (octave, one hand, drift,
 *  warm) is neutral; else the one stepVerdict. */
export function runVerdict(m: Pick<TakeMetrics, 'verdict'> & Partial<Pick<TakeMetrics, 'octave' | 'slip' | 'drift' | 'ratio' | 'oneHand'>>, g: Pick<MissGrade, 'grade' | 'counts'> | null | undefined, gate = true): Exclude<RunVerdict, 'neutral'> | 'neutral' {
  if (m.verdict === 'clean') return gate ? 'clean' : 'almost';
  if (m.verdict !== 'almost' && g && !g.counts) return 'neutral';
  return stepVerdict(m, g);
}
export const runCut = (run: PracticeRun | undefined, unit: string): PracticeRun => ({ ...(run ?? {}), [unit]: { ...(run?.[unit] ?? { notClean: 0, floor: 0 }), n: Math.min(0, run?.[unit]?.n ?? 0) } });

/** The practice verdict of a take (§2.1, owner Q2): on an improvisation constraint take whose stage verdict is clean, a
 *  scored constraint not kept makes it a miss — for the run only (the stage verdict, its history and marks stay). An
 *  unscored constraint (`kept` null) is ignored. */
export function practiceVerdict(stage: Exclude<RunVerdict, 'neutral'>, cons?: readonly { kept: boolean | null }[]): Exclude<RunVerdict, 'neutral'> {
  if (stage !== 'clean' || !cons?.length) return stage;
  return cons.some((c) => c.kept === false) ? 'miss' : 'clean';
}

export type StepModule = ChalModule | 'improv';
/** Where a step-down never fires (§2.7): it measures, it is not practice of a combination, or a teacher fixed it. */
export type StepNever = 'test' | 'placement' | 'round' | 'cold' | 'review' | 'challenge' | 'warm' | 'closing' | 'teacher' | 'baseline' | 'closerLast';
export interface StepDueIn {
  module: StepModule;
  /** The take was at the unit's floor (the module's own floor: musicalFloor, MIN_BPM). */
  atFloor: boolean;
  /** A step-down is already open on this unit (never nested). */
  open?: boolean;
  /** The take's context, when it is one of §2.7's. */
  never?: StepNever | null;
  /** The grade suggested a break (FATIGUE: the break comes first, the run starts again). */
  rest?: boolean;
  mat?: string;
}
/** Why stepDue said no (the sweeps read it). */
export let stepWhyNot = '';
/** Which module asked and how many step-downs it was given (the principle sweep's proof of the shared path). */
export const stepTrace: Record<string, { asked: number; given: number }> = {};
/** The sweep's counterfactual: no step-down anywhere (never set by the app). */
export const stepOff = { on: false };

/** The mirror of chalDue (§2.2): is a step-down due after this take? 'floor' (T1: STEP_FLOOR_MISSES not clean in a row
 *  at the floor), 'run' (T2: STEP_RUN_MISSES misses in a row), else null. Pure apart from the trace. */
export function stepDue(run: PracticeRun | undefined, unit: string, o: StepDueIn): 'floor' | 'run' | null {
  const tr = (stepTrace[o.module] ??= { asked: 0, given: 0 });
  tr.asked++;
  const no = (w: string) => ((stepWhyNot = w), null);
  if (stepOff.on) return no('off');
  if (o.never) return no(o.never);
  if (o.open) return no('open');
  if (o.rest) return no('rest');
  const r = run?.[unit];
  const why = o.atFloor && (r?.floor ?? 0) >= STEP_FLOOR_MISSES ? 'floor' : runMiss(run, unit) >= STEP_RUN_MISSES ? 'run' : null;
  if (!why) return no('count');
  tr.given++;
  stepWhyNot = '';
  return why;
}

/** RETURN_CLEAN (§2.5): 1 clean easier take when the trigger graded hold / one (≥ 75 % right), else 2. */
export const returnClean = (g: MissGradeName | undefined): 1 | 2 => (g === 'hold' || g === 'one' ? 1 : 2);

/** An open step-down on a unit: what came off, how many clean easier takes bring it back, and the easier takes so far. */
export interface StepOpen {
  unit: string;
  /** The hard combination (its item id or mark) owed back. */
  combo: string;
  ease: Ease;
  trigger: 'floor' | 'run';
  need: 1 | 2;
  clean: number;
  easy: number;
  /** The tempo the hard combination left at (the return comes back there). */
  bpm?: number;
}
export function stepOpen(unit: string, combo: string, ease: Ease, trigger: 'floor' | 'run', grade: MissGradeName | undefined, bpm?: number): StepOpen {
  return { unit, combo, ease, trigger, need: returnClean(grade), clean: 0, easy: 0, ...(bpm !== undefined ? { bpm } : {}) };
}
/** One easier take's outcome (§2.5–§2.6, pure): 'return' after `need` clean in a row (the hard combination is next,
 *  exempt from "never twice in a row"); 'again' another easier take; 'leave' after STEP_MAX_EASY without the return —
 *  the unit is left by its ladder's own leave and the return is owed (stepOwe). A neutral take changes nothing. */
export function stepEasy(s: StepOpen, v: RunVerdict): { step: 'return' | 'again' | 'leave'; s: StepOpen } {
  if (v === 'neutral') return { step: 'again', s };
  const easy = s.easy + 1;
  const clean = v === 'clean' ? s.clean + 1 : 0;
  const nx = { ...s, easy, clean };
  if (clean >= s.need) return { step: 'return', s: nx };
  return { step: easy >= STEP_MAX_EASY ? 'leave' : 'again', s: nx };
}

/** The owed returns (§2.6): per unit, the hard combination still owed — paid once at the unit's first visit of the next
 *  session (after its cold take), dropped when it can no longer be played (`stepWhyNot = 'owedGone'`). */
export interface OwedEntry {
  combo: string;
  ease: Ease['kind'];
  at: number;
  /** The tempo the hard combination left at (♩ of the take, in the note value `per`): the return comes back there. */
  bpm?: number;
  per?: number;
  /** The item the record is saved on (ItemState.owed): the unit's own item, so the next session finds it with the item. */
  item?: string;
  /** A variation take's owed combination: the Variation itself (JSON) and its speed (notes per second). */
  v?: unknown;
  nps?: number;
  /** The axis that came off, for the line that announces the return ("First, swing again: it came off last time."). */
  off?: { en: string; he: string };
}
export type StepOwed = Record<string, OwedEntry>;
/** The return owed on `s.unit` (one per unit; a later one replaces it). `extra`: what the return needs to be paid. */
export const stepOwe = (owed: StepOwed | undefined, s: StepOpen, at: number, extra: Partial<Pick<OwedEntry, 'item' | 'per' | 'v' | 'nps' | 'bpm' | 'off'>> = {}): StepOwed => ({
  ...(owed ?? {}),
  [s.unit]: { combo: s.combo, ease: s.ease.kind, at, ...(s.bpm !== undefined ? { bpm: s.bpm } : {}), ...extra },
});
/** The key an owed return is stored under: the unit, made unique by the item when the unit (a rung) is shared by many. */
export const owedKey = (unit: string, item: string): string => (unit === item ? unit : `${unit}|${item}`);
/** The owed returns saved with the items they belong to (ItemState.owed): every item's own, by unit. */
export function owedOfItems(items: Record<string, { owed?: StepOwed }>): StepOwed | undefined {
  let out: StepOwed | undefined;
  for (const it of Object.values(items)) if (it.owed) out = { ...(out ?? {}), ...it.owed };
  return out;
}
/** What to save after a take: per item whose owed returns changed, its new record (null: none left). */
export function owedChanges(prev: StepOwed | undefined, next: StepOwed | undefined): { itemId: string; owed: StepOwed | null }[] {
  if (prev === next) return [];
  const ids = new Set<string>();
  for (const u of new Set([...Object.keys(prev ?? {}), ...Object.keys(next ?? {})])) {
    if (JSON.stringify(prev?.[u]) === JSON.stringify(next?.[u])) continue;
    for (const e of [prev?.[u], next?.[u]]) if (e?.item) ids.add(e.item);
  }
  return [...ids].map((itemId) => {
    const mine = Object.fromEntries(Object.entries(next ?? {}).filter(([, e]) => e.item === itemId));
    return { itemId, owed: Object.keys(mine).length ? mine : null };
  });
}
/** The owed return of `unit` to pay now, or null; `playable` false drops it (logged for the sweeps). Returns the rest. */
export function stepPay(owed: StepOwed | undefined, unit: string, playable: boolean): { pay: string | null; owed: StepOwed } {
  const o = owed?.[unit];
  if (!o) return { pay: null, owed: owed ?? {} };
  const rest = { ...owed };
  delete rest[unit];
  if (!playable) {
    stepWhyNot = 'owedGone';
    return { pay: null, owed: rest };
  }
  return { pay: o.combo, owed: rest };
}
