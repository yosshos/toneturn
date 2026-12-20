// Ear levels (docs/SPEC-PROGRESS-MODEL.md v12.18 §3, §3A.4; phase E engine). Pure: no store, no clock, no UI.
//
// An Ear level comes only from a passed promotion round (§3.1). This file holds the rules; the content table (`EAR_TIER`,
// one audited tier per topic level, with `inRound`) is an INPUT (`EarTierEntry[]`), so the phase-E audit can land it
// without touching the rules. Units: an Ear exercise = one topic level `topic:level` (v11 M1).
//
// API (consumed by the UI pass and by DA's Ear segment):
//   Content (§3.4): `eligibleSet`, `roundTiers` (grouping: tiers with |E| = 0 fold upward), `workingTier`, `isPlacedOnly`,
//     `readinessThreshold` (0.9 for |E| ≤ 4, 0.8 for |E| ≥ 5, v12.4), `contentReport` (Ear-MAP-2 warnings).
//   Trials (§3.2a): `EarTrial`, `earTrialId`, `markCold` (first 5 per exercise per 8 h, re-evaluated at merge),
//     `mergeEarTrials`, `countedTrial` (the readiness selection), `trialRows` (row ids), `retainTrials`.
//   Readiness (§3.2): `exerciseRecord`, `earReadiness` (per-exercise records, plain mean, harmonic n_eff, Beta posterior).
//   Rounds (§3.3): `sprtBounds`, `sprtStep`, `sprtDecide` (SPRT with min 10 / max 30 items, α 0.05 first, 0.005 retry,
//     β 0.25, ½ / ¾ truncation), `EarRound` records, `newRound`, `answerRound`, `abandonRound`, `resumeRound`,
//     `ageRound` (the 7-offerable-day close), `mergeRounds` (per id and across devices), `roundView` (k, cooldown, retry,
//     freshness boundary), `isRetryAt`, `cooldownUntil`, `compactRounds`.
//   Offer (§3.3 Offered, §3A.4): `coldRuleOk`, `itemFloorOk`, `roundOffer` (highest ready tier, resume first, seeded cap).
//   Coverage (A-DA-COV): `coveragePicks` (least-covered-first on the working tier, never stopping until ready).
//   Level and row (§3.1, §3.5): `earLevelOf` (highest passed round, never falls), `earAreaLevel` (`AreaLevel` + state).
// Not here: the SPRT harness (`measure/ear-gate.py`, phase E), item generation, DA's minutes, the Ear hint gate.

import { betaCdf } from './measure/sim/stats';
import type { AreaLevel } from './progressModel';
import { earKnobs } from './mastery/learnerRate';
import { retryWait, RETRY_FLOOR_H } from './promotion';
import { COLD_GAP_MS, qualifies, sessionsOf, type Session } from './measure/sessionsAdapter';
import { EAR_AREA_IDS, type EarArea } from './earAreas';

/** The Ear areas: the one Ear area map (earAreas.ts). */
export const EAR_AREAS = EAR_AREA_IDS;
export type { EarArea };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// ---------------------------------------------------------------------------------------------------------------------
// Content (§3.1, §3.4)

/** One topic level's audited tier (SM §4.1 `TierEntry` for Ear). */
export interface EarTierEntry {
  area: EarArea;
  topic: string;
  level: number;
  tier: number;
  /** Quick-answer format (≥ 3 choices, place one note, tap ≤ 2 bars, name one chord): round- and readiness-eligible. */
  inRound: boolean;
  basis?: string;
}
export const exId = (topic: string, level: number): string => `${topic}:${level}`;
export const exOf = (e: Pick<EarTierEntry, 'topic' | 'level'>): string => exId(e.topic, e.level);

/** E(t): the round-eligible exercises placed at tier t in the area (§3.2 condition 1). */
export function eligibleSet(table: readonly EarTierEntry[], area: EarArea, t: number): string[] {
  return table.filter((e) => e.area === area && e.tier === t && e.inRound).map(exOf);
}

/**
 * §3.4 grouping: the tiers a round can be for, ascending = the tiers with |E| ≥ 1. A tier with |E| = 0 is grouped with
 * the next one above that has content; passing gives that top once; the tiers inside a group are never awarded.
 */
export function roundTiers(table: readonly EarTierEntry[], area: EarArea): number[] {
  return [...new Set(table.filter((e) => e.area === area && e.inRound).map((e) => e.tier))].sort((a, b) => a - b);
}

/** The group lo … hi a round at `hi` stands for (lo = the previous round tier + 1, or the area's first tier). */
export function groupOf(table: readonly EarTierEntry[], area: EarArea, hi: number): { lo: number; hi: number } | null {
  const ts = roundTiers(table, area);
  const k = ts.indexOf(hi);
  if (k < 0) return null;
  return { lo: k === 0 ? Math.min(hi, ...table.filter((e) => e.area === area).map((e) => e.tier)) : ts[k - 1] + 1, hi };
}

/**
 * §3.4 placed-only (the one definition): no level and no round-eligible tier at or above the placed tier, or anywhere in
 * the area when it has no placement. Never `material-top`, never offered a round, outside the course majority.
 */
export function isPlacedOnly(table: readonly EarTierEntry[], area: EarArea, level: number | null, placed: number | null): boolean {
  if (level !== null) return false;
  const ts = roundTiers(table, area);
  return placed === null ? ts.length === 0 : !ts.some((t) => t >= placed);
}

/**
 * §3.2 the working tier: with level L, the next round tier above L; with no level, the lowest round tier; with a placed
 * tier p above L, the round tier at or above p (the first round confirms the placement). None at the top of the content
 * (`material-top`) or when placed-only.
 */
export function workingTier(table: readonly EarTierEntry[], area: EarArea, level: number | null, placed: number | null): number | null {
  if (isPlacedOnly(table, area, level, placed)) return null;
  const ts = roundTiers(table, area);
  const floor = Math.max(level === null ? -1 : level + 1, placed !== null && (level === null || placed > level) ? placed : -1);
  return ts.find((t) => t >= floor) ?? null;
}

/** §3.2 (v12.4, option (d)): P(q ≥ 0.70) ≥ 0.9, or ≥ 0.8 when the tier has 5 or more eligible exercises. */
export const readinessThreshold = (eligible: number): number => (eligible >= 5 ? 0.8 : 0.9);

/** Ear-MAP-2 (§3.4, §9.10): content gaps (|E| < 2) and placed-only areas are warnings, never build failures. */
export function contentReport(table: readonly EarTierEntry[]): { gaps: { area: EarArea; tier: number; eligible: number }[]; placedOnly: EarArea[]; errors: string[] } {
  const gaps: { area: EarArea; tier: number; eligible: number }[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const e of table) {
    if (typeof e.inRound !== 'boolean') errors.push(`${exOf(e)}: no inRound`);
    const k = `${e.area}|${exOf(e)}`;
    if (seen.has(k)) errors.push(`${exOf(e)}: more than one tier`);
    seen.add(k);
  }
  const placedOnly: EarArea[] = [];
  for (const area of EAR_AREAS) {
    const tiers = [...new Set(table.filter((e) => e.area === area).map((e) => e.tier))].sort((a, b) => a - b);
    if (!tiers.length) continue;
    for (const t of tiers) {
      const n = eligibleSet(table, area, t).length;
      if (n < 2) gaps.push({ area, tier: t, eligible: n });
    }
    if (isPlacedOnly(table, area, null, null)) placedOnly.push(area);
  }
  return { gaps, placedOnly, errors };
}

// ---------------------------------------------------------------------------------------------------------------------
// The trial store (§3.2a)

/** §3.2a verbatim. Written for every Ear answer at a placed tier; readiness then selects (`countedTrial`). */
export interface EarTrial {
  id: string;
  area: EarArea;
  t: number;
  /** `topic:level`. */
  ex: string;
  /** Choices; 0 = open answer. */
  k: number;
  /** Score 0..1. */
  s: number;
  /** Weight: 1, or 0.5 for §3A.2 rows 4 and 6. */
  v: number;
  /** A hint, a demo or a replay beyond the allowance: practice only, never the level (R-hint, M7). */
  aided: boolean;
  twoChoice: boolean;
  inRound: boolean;
  /** Answered inside a promotion round (completed or abandoned): never readiness (m9). */
  roundAnswer: boolean;
  /** First 5 per exercise per 8 hours across all devices; re-evaluated at merge (`markCold`). */
  cold: boolean;
  /** Channel (`ear-fresh`, `page-sight`, …) or 'lesson'. */
  ch: string;
  /** Epoch ms. */
  ts: number;
  deviceId: string;
}

export const earTrialId = (deviceId: string, ts: number, ex: string, n = 0): string => `${deviceId}:${ts.toString(36)}:${ex}:${n}`;

/** Readiness selects `inRound && !aided && !twoChoice && !roundAnswer && cold` (§3.2a). */
export const countedTrial = (x: EarTrial): boolean => x.inRound && !x.aided && !x.twoChoice && !x.roundAnswer && x.cold;

export const COLD_PER_WINDOW = 5;
export const COLD_WINDOW_MS = 8 * HOUR;

/**
 * §3.2 / §3.2a `cold`, re-evaluated over the merged `ts` order: per exercise, a window opens at a trial ≥ 8 h after the
 * previous window opened; its first 5 trials are cold. (H2 §1.4's "first 5 of a contrast after ≥ 8 h", with the
 * contrast = the exercise.) Two offline devices therefore cannot each bank 5.
 */
export function markCold(trials: readonly EarTrial[]): EarTrial[] {
  const sorted = [...trials].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
  const win = new Map<string, { start: number; n: number }>();
  return sorted.map((x) => {
    let w = win.get(x.ex);
    if (!w || x.ts - w.start >= COLD_WINDOW_MS) {
      w = { start: x.ts, n: 0 };
      win.set(x.ex, w);
    }
    w.n++;
    const cold = w.n <= COLD_PER_WINDOW;
    return cold === x.cold ? x : { ...x, cold };
  });
}

/** The A-SM-10 branch for trial rows: union by id, sorted by ts, `cold` re-evaluated. */
export function mergeEarTrials(a: readonly EarTrial[], b: readonly EarTrial[]): EarTrial[] {
  const m = new Map<string, EarTrial>();
  for (const x of [...a, ...b]) if (!m.has(x.id)) m.set(x.id, x);
  return markCold([...m.values()]);
}

/** Row id of a trial: `ax:ear:log:trial:<area>:<t>` (sharded `…:<n>` by the caller when a row passes 24 KB). */
export const trialRowId = (area: EarArea, t: number, shard?: number): string => `ax:ear:log:trial:${area}:${t}${shard ? `:${shard}` : ''}`;

export const TRIAL_KEEP_PER_EX = 400;

/**
 * §3.2a retention for one (area, t): everything since the freshness boundary (the last failed round; when that round was
 * warm, resumed-then-abandoned or closed with LLR ≥ 0, the failed round before it, which `roundView` already resolves),
 * and beyond that the newest 400 per exercise.
 */
export function retainTrials(trials: readonly EarTrial[], boundary: number | null): EarTrial[] {
  const keep = new Set<string>();
  const byEx = new Map<string, EarTrial[]>();
  for (const x of trials) {
    if (boundary !== null && x.ts > boundary) keep.add(x.id);
    const l = byEx.get(x.ex) ?? [];
    l.push(x);
    byEx.set(x.ex, l);
  }
  for (const l of byEx.values()) for (const x of [...l].sort((a, b) => b.ts - a.ts).slice(0, TRIAL_KEEP_PER_EX)) keep.add(x.id);
  return trials.filter((x) => keep.has(x.id)).sort((a, b) => a.ts - b.ts);
}

// ---------------------------------------------------------------------------------------------------------------------
// Readiness (§3.2)

export const HALF_LIFE = 10;
export const READY_Q = 0.7;
export const MIN_N_E = 6;
export const MIN_DAYS_E = 2;
export const MIN_N = 20;
export const MIN_DAYS = 3;
const RHO = 0.15;

export type DayOf = (ts: number) => string;
/** Default local-day key (the learner's local date). Tests pass a UTC one. */
export const localDay: DayOf = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export interface ExerciseRecord {
  ex: string;
  /** Weighted count Σ v. */
  n: number;
  days: number;
  /** Recency-weighted, guess-corrected, unfloored mean. NaN with no trials. */
  p: number;
  /** n / deff, capped by the Kish size of the recency weights (v7). */
  nEff: number;
  usable: boolean;
}

/** §3.2 condition 3 for one exercise over its counted trials since the boundary (newest first by ts). */
export function exerciseRecord(ex: string, trials: readonly EarTrial[], dayOf: DayOf = localDay, minNE = MIN_N_E): ExerciseRecord {
  const xs = trials.filter((x) => x.ex === ex).sort((a, b) => b.ts - a.ts);
  let sw = 0;
  let swq = 0;
  let sw2 = 0;
  let n = 0;
  const days = new Set<string>();
  xs.forEach((x, a) => {
    const g = x.k > 0 ? 1 / x.k : 0;
    const q = (x.s - g) / (1 - g);
    const r = Math.pow(0.5, a / HALF_LIFE);
    const w = r * x.v;
    sw += w;
    swq += w * q;
    sw2 += w * w;
    n += x.v;
    days.add(dayOf(x.ts));
  });
  const md = days.size ? n / days.size : 0;
  const deff = Math.max(1, 1 + (md - 1) * RHO);
  const kish = sw2 > 0 ? (sw * sw) / sw2 : 0;
  const nEff = Math.min(n / deff, kish);
  return { ex, n, days: days.size, p: sw > 0 ? swq / sw : NaN, nEff, usable: n >= minNE && days.size >= MIN_DAYS_E };
}

export interface Readiness {
  t: number;
  eligible: string[];
  records: ExerciseRecord[];
  n: number;
  days: number;
  /** Plain mean of the per-exercise p̂, clamped to [0, 1]. */
  p: number;
  nEff: number;
  /** P(q ≥ 0.70) under Beta(1 + p n_eff, 1 + (1 − p) n_eff). */
  prob: number;
  threshold: number;
  /** Every statistical condition holds (1–3). */
  statReady: boolean;
  /** statReady and no retry wait running (condition 4). */
  ready: boolean;
  /** After a failed round: the qualifying practice sessions in the area still needed (0 = none; null = no failed round). */
  retryIn: number | null;
  /** Exercises still short of n_e ≥ 6 on ≥ 2 days (coverage serves them). */
  uncovered: string[];
}

/**
 * §3.2 readiness at tier t: counted trials at t newer than the freshness boundary (condition 4), every e ∈ E(t) usable,
 * Σ n_e ≥ 20 on ≥ 3 days, p̄ = clamp(mean p̂_e), n_eff = min(Σ n_e / deff, |E|² / Σ (1 / K_e)), P(q ≥ 0.7) ≥ 0.9 (0.8 at
 * |E| ≥ 5); `ready` also needs the shared retry wait to have passed (retryWait(k) qualifying sessions in the area and
 * RETRY_FLOOR_H hours since the failed round). An empty E(t) is never ready.
 */
export function earReadiness(i: { table: readonly EarTierEntry[]; area: EarArea; t: number; trials: readonly EarTrial[]; rounds?: readonly EarRound[]; summaries?: readonly EarRoundSummary[]; me?: string; now: number; dayOf?: DayOf; pace?: number }): Readiness {
  const dayOf = i.dayOf ?? localDay;
  // the learner's pace in this area (learnerRate earKnobs, 2026-12-08): above 1, less counted evidence before the round is
  // OFFERED (n, days, per exercise); the probability bar, the round's SPRT and the level rules never move
  const kn = earKnobs(i.pace);
  const E = eligibleSet(i.table, i.area, i.t);
  const view = roundView(i.rounds ?? [], i.area, i.t, i.me ?? '', i.summaries?.find((x) => x.area === i.area && x.t === i.t), earSessionsOf(i.trials.filter((x) => x.area === i.area)), i.now);
  const since = view.freshFrom;
  const set = new Set(E);
  const xs = i.trials.filter((x) => x.area === i.area && set.has(x.ex) && countedTrial(x) && (since === null || x.ts > since));
  const records = E.map((e) => exerciseRecord(e, xs, dayOf, kn.minNE));
  const n = records.reduce((s, r) => s + r.n, 0);
  const days = new Set(xs.map((x) => dayOf(x.ts))).size;
  const threshold = readinessThreshold(E.length) - kn.readyDrop;
  const empty: Readiness = { t: i.t, eligible: E, records, n, days, p: 0, nEff: 0, prob: 0, threshold, statReady: false, ready: false, retryIn: view.retryIn, uncovered: records.filter((r) => !r.usable).map((r) => r.ex) };
  if (!E.length || records.some((r) => r.n === 0)) return empty;
  const p = Math.min(1, Math.max(0, records.reduce((s, r) => s + r.p, 0) / records.length));
  const md = days ? n / days : 0;
  const deff = Math.max(1, 1 + (md - 1) * RHO);
  const harm = records.some((r) => r.nEff <= 0) ? 0 : (E.length * E.length) / records.reduce((s, r) => s + 1 / r.nEff, 0);
  const nEff = Math.min(n / deff, harm);
  const prob = 1 - betaCdf(READY_Q, 1 + p * nEff, 1 + (1 - p) * nEff);
  const statReady = records.every((r) => r.usable) && n >= kn.minN && days >= kn.minDays && prob >= threshold;
  return { ...empty, p, nEff, prob, statReady, ready: statReady && !view.waiting };
}

// ---------------------------------------------------------------------------------------------------------------------
// The promotion round: SPRT (§3.3 Decision)

export const SPRT_BETA = 0.25;
export const ALPHA_FIRST = 0.05;
export const ALPHA_RETRY = 0.005;
export const MIN_ITEMS = 10;
export const MAX_ITEMS = 30;
export const P0_Q = 0.5;
export const P1_Q = 0.75;
/** An open answer is correct at an aligned score ≥ 0.8. */
export const OPEN_CORRECT = 0.8;

export function sprtBounds(retry: boolean): { pass: number; fail: number; trunc: number; alpha: number } {
  const alpha = retry ? ALPHA_RETRY : ALPHA_FIRST;
  const pass = Math.log((1 - SPRT_BETA) / alpha);
  return { pass, fail: Math.log(SPRT_BETA / (1 - alpha)), trunc: (retry ? 0.75 : 0.5) * pass, alpha };
}

/** One item's LLR increment: p₀ = g + (1 − g)·0.5, p₁ = g + (1 − g)·0.75, g = 1/k (open answers g = 0). */
export function sprtStep(k: number, correct: boolean): number {
  const g = k > 0 ? 1 / k : 0;
  const p0 = g + (1 - g) * P0_Q;
  const p1 = g + (1 - g) * P1_Q;
  return correct ? Math.log(p1 / p0) : Math.log((1 - p1) / (1 - p0));
}

/** No decision before 10 items; pass / fail at the bounds; at item 30 (reached in play) pass iff LLR ≥ ½ (retry ¾) of the pass bound. */
export function sprtDecide(llr: number, answered: number, retry: boolean): 'pass' | 'fail' | null {
  const b = sprtBounds(retry);
  if (answered >= MAX_ITEMS) return llr >= b.trunc ? 'pass' : 'fail';
  if (answered < MIN_ITEMS) return null;
  if (llr >= b.pass) return 'pass';
  if (llr <= b.fail) return 'fail';
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// Round records (§3.3 The round record; v11 B2, M7)

export type RoundStatus = 'open' | 'abandoned' | 'passed' | 'failed' | 'closed';
export interface EarRound {
  /** `ear:<area>:<t>:<deviceId>:<startedAt>`. */
  id: string;
  area: EarArea;
  /** The round tier (a group's top). */
  t: number;
  deviceId: string;
  /** Epoch ms. */
  startedAt: number;
  localDay: string;
  answered: number;
  /** Correct answers. */
  score: number;
  llr: number;
  status: RoundStatus;
  resumed: boolean;
  abandonCount: number;
  offerableDays: number;
  warm: boolean;
  retry: boolean;
  /** The outcome was shown to the learner (a pass with its moment and XP, or a fail line). */
  shown: boolean;
  closedAt: number | null;
  /** Seeded from carry-over (§3A.4): the source course word for the copy. */
  seededFrom?: string;
  /** The local day `ageRound` last counted (the 7-offerable-day close counts each day once). */
  agedDay?: string;
}

export const roundId = (area: EarArea, t: number, deviceId: string, startedAt: number): string => `ear:${area}:${t}:${deviceId}:${startedAt}`;
export const roundRowId = (area: EarArea): string => `ax:ear:log:round:${area}`;

export function newRound(i: { area: EarArea; t: number; deviceId: string; startedAt: number; localDay: string; retry: boolean; seededFrom?: string }): EarRound {
  return { id: roundId(i.area, i.t, i.deviceId, i.startedAt), area: i.area, t: i.t, deviceId: i.deviceId, startedAt: i.startedAt, localDay: i.localDay, answered: 0, score: 0, llr: 0, status: 'open', resumed: false, abandonCount: 0, offerableDays: 0, warm: false, retry: i.retry, shown: false, closedAt: null, ...(i.seededFrom ? { seededFrom: i.seededFrom } : {}) };
}

/** One answer in a round (k choices; open answers pass `k = 0` and correct = aligned score ≥ 0.8). Decides at once. */
export function answerRound(r: EarRound, a: { k: number; correct: boolean }, now: number): EarRound {
  if (r.status !== 'open') return r;
  const llr = r.llr + sprtStep(a.k, a.correct);
  const answered = r.answered + 1;
  const d = sprtDecide(llr, answered, r.retry);
  const next: EarRound = { ...r, llr, answered, score: r.score + (a.correct ? 1 : 0) };
  if (d === 'pass') return { ...next, status: 'passed', closedAt: now };
  if (d === 'fail') return { ...next, status: 'failed', closedAt: now };
  return next;
}

/**
 * §3.3 Abandoned (v10: every abandonment counts): a fail when abandoned while losing (≥ 5 answered and LLR < 0) or when a
 * resumed round is abandoned again; otherwise `abandoned`, resumable on this device only.
 */
export function abandonRound(r: EarRound, now: number): EarRound {
  if (r.status !== 'open') return r;
  if (r.resumed || (r.answered >= 5 && r.llr < 0)) return { ...r, status: 'failed', abandonCount: r.abandonCount + 1, closedAt: now };
  return { ...r, status: 'abandoned', abandonCount: r.abandonCount + 1 };
}

/** A resume continues the same SPRT with fresh items, on the device that started the round only (v11 B2). */
export function resumeRound(r: EarRound, me: string): EarRound | null {
  if (r.status !== 'abandoned' || r.deviceId !== me) return null;
  return { ...r, status: 'open', resumed: true };
}

export const CLOSE_AFTER_OFFERABLE_DAYS = 7;

/**
 * §3.3 the 7-day close: on each offerable day (an Ear session started, neither the item floor nor a carried check blocked
 * the round) an open or abandoned round ages by one; after 7 it closes without a pass (`closed`; a fail for freshness when
 * LLR < 0). Item-blocked, carry-blocked and away days do not age it.
 */
export function ageRound(r: EarRound, offerableDay: boolean, now: number, day?: string): EarRound {
  if ((r.status !== 'open' && r.status !== 'abandoned') || !offerableDay) return r;
  if (day !== undefined && r.agedDay === day) return r;
  const offerableDays = r.offerableDays + 1;
  const aged = day !== undefined ? { agedDay: day } : {};
  if (offerableDays >= CLOSE_AFTER_OFFERABLE_DAYS) return { ...r, ...aged, offerableDays, status: 'closed', closedAt: now };
  return { ...r, ...aged, offerableDays };
}

const RANK: Record<RoundStatus, number> = { passed: 4, failed: 3, closed: 2, abandoned: 1, open: 0 };

/**
 * Merge one id from two devices: passed > failed > closed > abandoned > open, the winner's fields; flags or-ed; a shown
 * pass is absorbing. Ties on status go to more answers, then to more offerable days (the close only grows), then to the
 * later close.
 */
export function mergeRound(a: EarRound, b: EarRound): EarRound {
  const w = RANK[a.status] !== RANK[b.status] ? (RANK[a.status] > RANK[b.status] ? a : b) : a.answered !== b.answered ? (a.answered > b.answered ? a : b) : a.offerableDays !== b.offerableDays ? (a.offerableDays > b.offerableDays ? a : b) : (a.closedAt ?? 0) >= (b.closedAt ?? 0) ? a : b;
  const out: EarRound = { ...w, resumed: a.resumed || b.resumed, warm: a.warm || b.warm, retry: a.retry || b.retry, shown: a.shown || b.shown, abandonCount: Math.max(a.abandonCount, b.abandonCount), offerableDays: w.offerableDays };
  if (out.status === 'passed' && out.shown) return { ...out, warm: false, retry: false };
  return out;
}

/** Warm-up evidence for the cold rule (§3.3 Offered): an Ear take in the area, an Ear-credited by-ear instrument take, a test take. */
export interface WarmEvidence {
  area: EarArea;
  at: number;
  localDay: string;
  deviceId: string;
}

export const WARM_MS = 8 * HOUR;
const warmBefore = (w: WarmEvidence, at: number, day: string): boolean => w.at < at && (at - w.at < WARM_MS || w.localDay === day);

/**
 * Across ids (§3.3): union of every device's records. A round that started inside another device's warm window for its area
 * becomes `warm` (neither pass nor fail, answers discarded, no cooldown) unless its pass was already shown; a first round
 * that started after another device's failed or closed round within 365 days becomes a retry if its outcome is not shown
 * (G8-i-c: a shown pass stands, the accepted exception).
 */
export function mergeRounds(a: readonly EarRound[], b: readonly EarRound[], warmth: readonly WarmEvidence[] = []): EarRound[] {
  const m = new Map<string, EarRound>();
  for (const r of [...a, ...b]) {
    const cur = m.get(r.id);
    m.set(r.id, cur ? mergeRound(cur, r) : r);
  }
  const all = [...m.values()].sort((x, y) => x.startedAt - y.startedAt);
  return all.map((r) => {
    const shownPass = r.status === 'passed' && r.shown;
    if (shownPass) return r;
    let out = r;
    if (!r.warm && warmth.some((w) => w.area === r.area && w.deviceId !== r.deviceId && warmBefore(w, r.startedAt, r.localDay))) out = { ...out, warm: true };
    if (!out.retry && !out.shown && isRetryAt(all.filter((x) => x.id !== r.id && x.deviceId !== r.deviceId), r.area, r.startedAt, r.t)) out = { ...out, retry: true };
    return out;
  });
}

/** Records as `me` sees them: another device's open or abandoned round is closed (one test never gets two chances). */
export function asSeenBy(rounds: readonly EarRound[], me: string): EarRound[] {
  return rounds.map((r) => ((r.status === 'open' || r.status === 'abandoned') && r.deviceId !== me ? { ...r, status: 'closed' as const, closedAt: r.closedAt ?? r.startedAt } : r));
}

const endOf = (r: EarRound): number => r.closedAt ?? r.startedAt;
const isFailLike = (r: EarRound): boolean => !r.warm && (r.status === 'failed' || r.status === 'closed');
/** Freshness boundary rounds: failed, or closed with LLR < 0 (a closed round with LLR ≥ 0 only counts for the cooldown). */
const isFreshBoundary = (r: EarRound): boolean => !r.warm && (r.status === 'failed' || (r.status === 'closed' && r.llr < 0));

export const RETRY_WINDOW_MS = 365 * DAY;

/**
 * §3.3 Retries: a round started at `at` is a retry while a failed or closed round in the same area lies within the past
 * 365 days, unless the area has since passed a round at a tier ≥ that failed tier (a lower pass does not reset it).
 * `warm` records count neither here nor for the cooldown.
 */
export function isRetryAt(rounds: readonly EarRound[], area: EarArea, at: number, _t?: number): boolean {
  const inArea = rounds.filter((r) => r.area === area && !r.warm);
  return inArea.some((f) => isFailLike(f) && endOf(f) <= at && at - endOf(f) < RETRY_WINDOW_MS && !inArea.some((p) => p.status === 'passed' && p.t >= f.t && endOf(p) > endOf(f) && endOf(p) <= at));
}

/** The Ear practice sessions of a set of trials (the shared session rule, ≥ 2 h apart: sessionsAdapter.ts). */
export const earSessionsOf = (trials: readonly Pick<EarTrial, 'ts'>[]): Session[] => sessionsOf(trials.map((x) => ({ at: x.ts })));
const RETRY_FLOOR_MS = RETRY_FLOOR_H * HOUR;

export interface RoundView {
  /** Failed and closed (non-warm) rounds at (area, t), other devices' open / abandoned rounds counted as closed. */
  k: number;
  lastFailAt: number | null;
  /** §3.2 condition 4, the shared retry wait (owner 2026-12-18, sessions-not-days): after the k-th failed or closed round
   *  at (area, t), retryWait(k) = RETRY_SESSIONS (fixed, owner 2026-12-20) qualifying practice sessions in the area after the failed round's session
   *  (the current session not counted), the sessions still needed; null = no failed round. */
  retryIn: number | null;
  /** RETRY_FLOOR_H hours after the failed round (the shared floor against tiny-session farming); null = no failed round. */
  floorUntil: number | null;
  /** A retry wait is running now (sessions still needed, or inside the hour floor). */
  waiting: boolean;
  /** Trials newer than this count toward re-readiness (the last failed round, or closed with LLR < 0); null = all. */
  freshFrom: number | null;
  passed: boolean;
  /** This device's own open or abandoned round at (area, t), if any. */
  own: EarRound | null;
}

export function roundView(rounds: readonly EarRound[], area: EarArea, t: number, me: string, summary?: EarRoundSummary, sessions: readonly Session[] = [], now: number = Date.now()): RoundView {
  const seen = asSeenBy(rounds, me).filter((r) => r.area === area && r.t === t);
  const fails = seen.filter(isFailLike);
  const k = fails.length + (summary?.k ?? 0);
  const lastFailAt = Math.max(-Infinity, ...fails.map(endOf), summary?.lastFailAt ?? -Infinity);
  const fresh = Math.max(-Infinity, ...seen.filter(isFreshBoundary).map(endOf), summary?.lastFreshAt ?? -Infinity);
  const last = Number.isFinite(lastFailAt) ? lastFailAt : null;
  let retryIn: number | null = null;
  if (last !== null) {
    // the session the round failed in (or the last one before it), and the current one when `now` is inside it
    let failed = -1;
    sessions.forEach((x, n) => {
      if (x.start <= last) failed = n;
    });
    const tail = sessions[sessions.length - 1];
    const cur = tail && now - tail.end < COLD_GAP_MS ? sessions.length - 1 : sessions.length;
    const done = sessions.slice(failed + 1, Math.max(failed + 1, cur)).filter(qualifies).length;
    retryIn = Math.max(0, retryWait(k) - done);
  }
  const floorUntil = last === null ? null : last + RETRY_FLOOR_MS;
  return {
    k,
    lastFailAt: last,
    retryIn,
    floorUntil,
    waiting: last !== null && ((retryIn ?? 0) > 0 || now < floorUntil!),
    freshFrom: Number.isFinite(fresh) ? fresh : null,
    passed: seen.some((r) => r.status === 'passed' && !r.warm) || summary?.lastPassAt != null,
    own: rounds.find((r) => r.area === area && r.t === t && r.deviceId === me && (r.status === 'open' || r.status === 'abandoned')) ?? null,
  };
}

/** Compaction (§3.3): final records older than 365 days fold into a per-(area, t) summary, all the cooldown and the retry window need. */
export interface EarRoundSummary {
  area: EarArea;
  t: number;
  k: number;
  lastFailAt: number | null;
  lastFreshAt: number | null;
  lastPassAt: number | null;
  /** Sync (storage/axisRows.ts `compactRoundRow`): every final record of this (area, t) that ended before this moment is
   *  already counted here, so a copy of it arriving from another device is not counted twice. */
  upTo?: number;
}
export function compactRounds(rounds: readonly EarRound[], now: number, prior: readonly EarRoundSummary[] = []): { rounds: EarRound[]; summaries: EarRoundSummary[] } {
  const keep: EarRound[] = [];
  const sums = new Map(prior.map((s) => [`${s.area}|${s.t}`, { ...s }]));
  for (const r of rounds) {
    const final = r.status === 'passed' || r.status === 'failed' || r.status === 'closed';
    if (!final || now - endOf(r) < RETRY_WINDOW_MS) {
      keep.push(r);
      continue;
    }
    const key = `${r.area}|${r.t}`;
    const s = sums.get(key) ?? { area: r.area, t: r.t, k: 0, lastFailAt: null, lastFreshAt: null, lastPassAt: null };
    if (isFailLike(r)) {
      s.k++;
      s.lastFailAt = Math.max(s.lastFailAt ?? -Infinity, endOf(r));
    }
    if (isFreshBoundary(r)) s.lastFreshAt = Math.max(s.lastFreshAt ?? -Infinity, endOf(r));
    if (r.status === 'passed' && !r.warm) s.lastPassAt = Math.max(s.lastPassAt ?? -Infinity, endOf(r));
    sums.set(key, s);
  }
  return { rounds: keep, summaries: [...sums.values()] };
}

// ---------------------------------------------------------------------------------------------------------------------
// Level (§3.1)

/** The highest tier with a passed (non-warm, or shown) round; a pass gives t and every level below. Never falls. */
export function earLevelOf(rounds: readonly EarRound[], area: EarArea, summaries: readonly EarRoundSummary[] = [], shownHW: number | null = null): number | null {
  let lv = shownHW ?? -1;
  for (const r of rounds) if (r.area === area && r.status === 'passed' && (!r.warm || r.shown)) lv = Math.max(lv, r.t);
  for (const s of summaries) if (s.area === area && s.lastPassAt !== null) lv = Math.max(lv, s.t);
  return lv < 0 ? null : lv;
}

// ---------------------------------------------------------------------------------------------------------------------
// The offer (§3.3 Offered, §3A.4)

/** The area-scoped cold rule: no warm-up evidence in the area in the previous 8 hours, nor earlier that local day. */
export function coldRuleOk(warmth: readonly WarmEvidence[], area: EarArea, now: number, today: string): boolean {
  return !warmth.some((w) => w.area === area && warmBefore(w, now + 1, today));
}

/** Item floor: at least min(2, |E(t)|) exercises of E(t) have no check due today. */
export function itemFloorOk(eligible: readonly string[], dueToday: (ex: string) => boolean): boolean {
  return eligible.filter((e) => !dueToday(e)).length >= Math.min(2, eligible.length);
}

/** §3A.4 the seeded-round cap (row 8, m6): t ≤ the related instrument area's shown level + 1; Level 1 when it has none. */
export const seededCap = (related: number | null): number => (related === null ? 1 : related + 1);

export interface OfferInput {
  table: readonly EarTierEntry[];
  area: EarArea;
  level: number | null;
  placed: number | null;
  trials: readonly EarTrial[];
  rounds: readonly EarRound[];
  summaries?: readonly EarRoundSummary[];
  me: string;
  now: number;
  today: string;
  warmth: readonly WarmEvidence[];
  dueToday: (ex: string) => boolean;
  /** v11 M8: a round is planned only inside an Ear session. */
  inEarSession: boolean;
  /** §3A.4: carry-over seeding — the related instrument area's shown level caps the tier. Absent = the area's own round. */
  seed?: { relatedLevel: number | null; from: string };
  dayOf?: DayOf;
  /** The learner's pace in this Ear area (learnerRate, `ear:<area>`); absent = 1. */
  pace?: number;
}
export interface RoundOffer {
  kind: 'new' | 'resume' | 'none';
  t: number | null;
  retry: boolean;
  /** DA plans 3 minutes for a first round, 4.5 for a retry. */
  minutes: number;
  reason: 'placed-only' | 'material-top' | 'not-ear-session' | 'warm' | 'not-ready' | 'cooldown' | 'item-floor' | null;
  readiness: Readiness | null;
}

/**
 * §3.3 Offered: a resume of this device's own round first; otherwise the highest ready round tier above the level (from
 * the working tier up, capped by §3A.4 when seeded), under the cold rule, the item floor and the cooldown; never for a
 * placed-only area, never outside an Ear session.
 */
export function roundOffer(i: OfferInput): RoundOffer {
  const none = (reason: RoundOffer['reason'], readiness: Readiness | null = null): RoundOffer => ({ kind: 'none', t: null, retry: false, minutes: 0, reason, readiness });
  if (isPlacedOnly(i.table, i.area, i.level, i.placed)) return none('placed-only');
  const wt = workingTier(i.table, i.area, i.level, i.placed);
  if (wt === null) return none('material-top');
  if (!i.inEarSession) return none('not-ear-session');
  if (!coldRuleOk(i.warmth, i.area, i.now, i.today)) return none('warm');
  const own = i.rounds.find((r) => r.area === i.area && r.deviceId === i.me && r.status === 'abandoned');
  if (own) return { kind: 'resume', t: own.t, retry: own.retry, minutes: own.retry ? 4.5 : 3, reason: null, readiness: null };
  const cap = i.seed ? seededCap(i.seed.relatedLevel) : Infinity;
  const tiers = roundTiers(i.table, i.area).filter((t) => t >= wt && t <= cap).reverse();
  let best: Readiness | null = null;
  let why: RoundOffer['reason'] = 'not-ready';
  for (const t of tiers) {
    const rd = earReadiness({ table: i.table, area: i.area, t, trials: i.trials, rounds: i.rounds, summaries: i.summaries, me: i.me, now: i.now, dayOf: i.dayOf, pace: i.pace });
    best = best ?? rd;
    if (!rd.statReady) continue;
    if (!rd.ready) {
      why = 'cooldown';
      best = rd;
      continue;
    }
    if (!itemFloorOk(rd.eligible, i.dueToday)) {
      why = 'item-floor';
      best = rd;
      continue;
    }
    const retry = isRetryAt(asSeenBy(i.rounds, i.me), i.area, i.now, t);
    return { kind: 'new', t, retry, minutes: retry ? 4.5 : 3, reason: null, readiness: rd };
  }
  return none(why, best);
}

// ---------------------------------------------------------------------------------------------------------------------
// Coverage (A-DA-COV, §3.2; v12.2 least-covered-first, never stopping)

export const COVERAGE_PICKS = 5;

/**
 * The first 5 Ear-dose picks of each area segment in each Ear session, while the working tier is open (its first Path unit
 * reached) and not yet ready: E(t)'s exercises in ascending weighted n_e (counted trials since the freshness boundary), ties
 * at random; a pick adds one virtual trial, so a small tier cycles. Never a tier above the working tier.
 */
export function coveragePicks(i: { table: readonly EarTierEntry[]; area: EarArea; level: number | null; placed: number | null; trials: readonly EarTrial[]; rounds?: readonly EarRound[]; me?: string; now: number; open: boolean; rand?: () => number; picks?: number; dayOf?: DayOf; pace?: number }): string[] {
  const wt = workingTier(i.table, i.area, i.level, i.placed);
  if (wt === null || !i.open) return [];
  const rd = earReadiness({ table: i.table, area: i.area, t: wt, trials: i.trials, rounds: i.rounds, me: i.me, now: i.now, dayOf: i.dayOf, pace: i.pace });
  if (rd.statReady) return [];
  const rand = i.rand ?? Math.random;
  const n = new Map(rd.records.map((r) => [r.ex, r.n]));
  const tie = new Map(rd.eligible.map((e) => [e, rand()]));
  const out: string[] = [];
  for (let k = 0; k < (i.picks ?? COVERAGE_PICKS); k++) {
    const e = [...n.keys()].sort((a, b) => n.get(a)! - n.get(b)! || tie.get(a)! - tie.get(b)!)[0];
    if (e === undefined) break;
    out.push(e);
    n.set(e, n.get(e)! + 1);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// The area row (§3.5, §2.2)

export type EarState = 'none' | 'working' | 'ready' | 'round' | 'after-fail' | 'lapsed' | 'placed-only' | 'material-top';
export const LAPSED_MS = 30 * DAY;

/**
 * One Ear `AreaLevel` row plus its §3.5 state. Readiness is never a level (R6) and Ear is never provisional; the hint is
 * levelLabel's (hidden until A-EI-3). `lastPractised` = the newest trial in the area.
 */
export function earAreaLevel(i: { table: readonly EarTierEntry[]; area: EarArea; placed: number | null; trials: readonly EarTrial[]; rounds: readonly EarRound[]; summaries?: readonly EarRoundSummary[]; shownHW?: number | null; me: string; now: number; lastUp?: string | null; dayOf?: DayOf }): { row: AreaLevel; state: EarState; readyTier: number | null; lastPractised: number | null; working: number | null } {
  const level = earLevelOf(i.rounds, i.area, i.summaries, i.shownHW ?? null);
  const placedOnly = isPlacedOnly(i.table, i.area, level, i.placed);
  const working = workingTier(i.table, i.area, level, i.placed);
  const areaTrials = i.trials.filter((x) => x.area === i.area);
  const lastPractised = areaTrials.length ? Math.max(...areaTrials.map((x) => x.ts)) : null;
  let state: EarState = 'none';
  let readyTier: number | null = null;
  let status: AreaLevel['status'] = level === null ? (areaTrials.length ? 'started' : 'not-started') : 'ranked';
  if (placedOnly) {
    state = 'placed-only';
    status = 'placed-only';
  } else if (working === null) {
    state = 'material-top';
    status = 'material-top';
  } else {
    const own = i.rounds.find((r) => r.area === i.area && r.deviceId === i.me && (r.status === 'open' || r.status === 'abandoned'));
    const tiers = roundTiers(i.table, i.area).filter((t) => t >= working).reverse();
    for (const t of tiers) {
      const rd = earReadiness({ table: i.table, area: i.area, t, trials: i.trials, rounds: i.rounds, summaries: i.summaries, me: i.me, now: i.now, dayOf: i.dayOf });
      if (rd.statReady) {
        readyTier = t;
        state = rd.ready ? 'ready' : 'after-fail';
        break;
      }
    }
    const v = roundView(i.rounds, i.area, working, i.me, i.summaries?.find((x) => x.area === i.area && x.t === working));
    if (own) {
      state = 'round';
      status = 'ear-round';
    } else if (state === 'ready') status = 'ear-ready';
    else if (state === 'none') state = v.k > 0 ? 'after-fail' : lastPractised !== null && i.now - lastPractised > LAPSED_MS && level !== null ? 'lapsed' : areaTrials.length ? 'working' : 'none';
  }
  const row: AreaLevel = { course: 'ear', area: i.area, level, top: 8, status, placed: i.placed, provisional: false, bar: null, counted: !placedOnly, basis: 'ear-round', lastUp: i.lastUp ?? null };
  return { row, state, readyTier, lastPractised, working };
}
