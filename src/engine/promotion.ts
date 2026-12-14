// The one level structure for every area (docs/SPEC-AREA-MEASURE.md §2.4, §2.5, §4; REP §4.2, D5; the unified engine
// rule, owner 2026-12-06): the tier test on practice evidence makes a tier READY; a short cold PROMOTION ROUND at that
// tier promotes it. `promote()` is the only path from ready to level; only the round CONTENT differs, chosen from the
// registry of five round kinds (`roundKindOf`):
//   • cold-takes (Technique, the drill-content areas, Comping, Time, Touch; voice in M5): 3 takes of 3 different passed
//     exercises at tiers ≥ t, each its first take of a session, ≥ 2 clean (areaRound.ts `coldTakeTries`);
//   • fresh-items (Sight-reading, By ear): 2–3 keys sampled from the level's set, one fresh stage-c take each, the frozen
//     rule on each take (practice/freshRound.ts `freshRoundTries`);
//   • performance (Repertoire): one cold whole-piece run of a learned piece credited at ≥ t;
//   • unseen-blocks (Improvisation from Level 2 on a block route, SPEC-SKILLS-FIX §3.4): 3 studio block takes in the
//     levels' held-out keys, ≥ 2 clean and none with a failed card; a try is the announced round record itself
//     (improvEvidence.ts `blockRoundTries`, owner Q2), never a practice take;
//   • ear-sprt (Ear, earLevel.ts until M6) is registered, not wired here yet.
// Level 0 needs no round (the first level is never held behind a check). The round counts only in a LATER SESSION than
// the one the tier became ready in. Failing is never a loss: the level stays; after the k-th failed round at (area, t)
// a new one counts only after `retryWait(k)` = 3·2^(k−1) more QUALIFYING practice sessions in the area (sessions ≥ 2 h
// apart, D0; ≥ 3 takes or ≥ 5 active minutes, v1.3 RT1) and ≥ RETRY_FLOOR_H hours since the failed round, plus fresh
// evidence since it (the caller's `fresh`). A failed round at t never blocks t − 1 (RT9): the loop below tries every
// ready tier above the level, each under its own wait.
//
// Nothing here is stored: sessions are derived on read from the merged take times (RT5), the rounds are read from the
// logs on every derivation (`RoundRecord`s are what a round log row holds: Ear's today, the instrument rounds when a
// round block writes them), and the promoted high-water is the area's stored `rankHW` (sticky, never falls).

import type { CourseId } from './courses';
import { COURSE_DEFS } from './registry';
import type { Verdict } from './drills/types';
import { qualifies, sessionIndex, type Session } from './measure/sessionsAdapter';

/** §2.4 the five round kinds. */
export type RoundKind = 'cold-takes' | 'fresh-items' | 'unseen-blocks' | 'performance' | 'ear-sprt';
export type RoundStatus = 'open' | 'abandoned' | 'passed' | 'failed' | 'closed';

/** §2.4 one round, as a round log row holds it (`ax:<course>:log:round:<area>`; Ear's row is the same type + SPRT fields). */
export interface RoundRecord {
  id: string;
  course: CourseId;
  area: string;
  t: number;
  kind: RoundKind;
  deviceId: string;
  startedAt: number;
  status: RoundStatus;
  retry: boolean;
  takes: { exerciseId: string; key: number | null; verdict: Verdict; /** SPEC-SKILLS-FIX §1.6 */ tier?: number; at?: number }[];
  shown: boolean;
  /** SPEC-SKILLS-FIX §1.6: the served item ids, and the record version. */
  items?: string[];
  v?: 1;
}

/** SPEC-SKILLS-FIX §3.1 rule 6 / M10: what the round kind of an area depends on beyond the area (improvisation only). */
export interface RoundKindCtx {
  /** The tier the round checks. */
  t?: number;
  /** This device can play block takes (keys with MIDI, improvEvidence.ts `blockRoute`). */
  blockRoute?: boolean;
}

/** §2.4 / §3.1 the round kind of an area: one registry for every course (Ear's areas → ear-sprt). Improvisation is
 *  route-aware (SPEC-SKILLS-FIX M10): unseen-blocks from Level 2 where this device has a block route, else cold-takes on
 *  its drill families (owner Q4: guitar, bass and voice rise from drills). A record keeps the kind it was played as. */
export function roundKindOf(course: CourseId, area: string, ctx: RoundKindCtx = {}): RoundKind {
  if (COURSE_DEFS[course].modes[0].instrument === null) return 'ear-sprt'; // the course with no instrument: Ear
  if (area === 'repertoire') return 'performance';
  if (area === 'reading' || area === 'byear') return 'fresh-items';
  if (area === 'improv') return ctx.blockRoute && (ctx.t ?? 0) >= 2 ? 'unseen-blocks' : 'cold-takes';
  return 'cold-takes';
}

/**
 * The areas whose round is registered but not wired through `promote()` yet, by build phase (SPEC-AREA-MEASURE §9):
 * they keep their pre-spec rule until then (tests/areaMeasure.test.ts `am-one-round` reads this list).
 */
export const ROUND_PENDING: Readonly<Record<string, string>> = {
  'ear:*': 'M6 (Ear keeps earLevel.ts readiness + SPRT; its cooldown is retryWait)',
  'voice:*': 'M5 (sung cold-takes round, legacy records)',
};
export const roundPending = (course: CourseId, area: string): string | null =>
  ROUND_PENDING[`${course}:*`] ?? ROUND_PENDING[`*:${area}`] ?? ROUND_PENDING[`${course}:${area}`] ?? null;

/** §2.5 the one retry wait: after the k-th failed round at (area, t), this many practice sessions in the area. */
export const retryWait = (k: number): number => (k <= 0 ? 0 : 3 * Math.pow(2, k - 1));
/** §2.5 v1.3: and at least this many hours since the failed round (a floor against tiny-session farming). */
export const RETRY_FLOOR_H = 20;
const RETRY_FLOOR_MS = RETRY_FLOOR_H * 3600_000;

/** §2.5 fresh evidence for a Sight-reading / By ear retry: this many new measuring takes at ≥ t since the failed round.
 *  (The round itself is practice/freshRound.ts: 2–3 sampled keys, one fresh take each; the interim "4 in one sitting,
 *  ≥ 3 clean" rule is gone.) */
export const READ_ROUND_N = 4;

/** One round taken (or the takes that stand as one), at the time of its last counted take. */
export interface RoundTry {
  at: number;
  pass: boolean;
  /** The tier of the try's content: the lowest tier among its takes (a performance: the piece's credited tier). A pass
   *  counts at every tier ≤ it; a FAILED try counts only at the tier it tried (`triedTier`). Absent = the try belongs
   *  to the tier it was asked for. */
  t?: number;
}

export interface PromotionIn {
  /** The tier the tier test holds at on practice evidence (axisRankStageA's rank, techniqueRank's for Technique). */
  ready: number | null;
  /** The stored promoted high-water (rankHW). */
  hw: number | null;
  /** When tier t became ready (ms; null = not ready). */
  readyAt(t: number): number | null;
  /** The round takes that count for tier t, after `after` (ms), in time order. */
  tries(t: number, after: number): RoundTry[];
  /** The practice sessions in this area (sessionsAdapter.ts), oldest first: the later-session and the retry rules. */
  sessions: readonly Session[];
  /** §2.5 fresh evidence for a retry at t between a failed round and the next one (ms); absent = always. */
  fresh?(t: number, from: number, to: number): boolean;
}

export interface PromotionOut {
  /** The promoted level (≥ hw; ≤ ready unless hw is higher). */
  level: number | null;
  /** The high-water to store. */
  hw: number | null;
  /** The ready tier still waiting for its round (null = none). */
  waiting: number | null;
  /** After a failed round: the practice sessions still needed before a retry counts (0 / null = a retry counts now). */
  retryIn: number | null;
}

/** The index of the session `at` falls in, or the last session that started before it (−1 = before every session). */
function sessionOfAt(sessions: readonly Session[], at: number): number {
  const i = sessionIndex(sessions, at);
  if (i >= 0) return i;
  let j = -1;
  for (let k = 0; k < sessions.length; k++) if (sessions[k].start <= at) j = k;
  return j;
}

/**
 * The tier a try was a check of: the highest tier ready (in an earlier session) by the time of the try, up to the try's
 * content tier and the ready tier — the round on offer then. A failed check is a failed try at THAT tier only: it never
 * grows the wait of a lower tier (a failed Level-3 check must not hold the learner at Level 0). Null = the try has no
 * content tier (it belongs to the tier it was asked for).
 */
function triedTier(i: PromotionIn, x: RoundTry): number | null {
  if (x.t === undefined) return null;
  const xs = sessionOfAt(i.sessions, x.at);
  for (let t = Math.min(x.t, i.ready ?? -1); t > 0; t--) {
    const r = i.readyAt(t);
    if (r !== null && sessionOfAt(i.sessions, r) < xs) return t;
  }
  return 0;
}

/** Tier t's round, if passed: the first valid passing try (each failed one at t grows the wait, §2.5). */
function passedRound(i: PromotionIn, t: number): { passed: boolean; retryIn: number | null } {
  const at = i.readyAt(t);
  if (at === null) return { passed: false, retryIn: null };
  // §2.4 Level 0 needs no round
  if (t <= 0) return { passed: true, retryIn: null };
  const readySess = sessionOfAt(i.sessions, at);
  let k = 0;
  let failedSess = -1;
  let failedAt = 0;
  // the qualifying sessions strictly between two session indexes (RT1)
  const between = (a: number, b: number) => i.sessions.slice(a + 1, Math.max(a + 1, b)).filter(qualifies).length;
  for (const x of i.tries(t, at)) {
    // the round is taken in a later session than the tier became ready (cold, never the takes that made it ready)
    const xs = sessionOfAt(i.sessions, x.at);
    if (xs <= readySess) continue;
    // a failed check of another tier is no try at t (a pass of a higher tier's content still counts at t)
    if (!x.pass) {
      const tt = triedTier(i, x);
      if (tt !== null && tt !== t) continue;
    }
    if (k > 0) {
      if (between(failedSess, xs) < retryWait(k) || x.at - failedAt < RETRY_FLOOR_MS) continue;
      if (i.fresh && !i.fresh(t, failedAt, x.at)) continue;
    }
    if (x.pass) return { passed: true, retryIn: null };
    k++;
    failedSess = xs;
    failedAt = x.at;
  }
  if (k === 0) return { passed: false, retryIn: null };
  const since = between(failedSess, i.sessions.length);
  return { passed: false, retryIn: Math.max(0, retryWait(k) - since) };
}

/** The promoted level: the highest ready tier whose round passed (or the stored high-water). */
export function promote(i: PromotionIn): PromotionOut {
  const hw = i.hw;
  if (i.ready === null || (hw !== null && i.ready <= hw)) return { level: hw, hw, waiting: null, retryIn: null };
  let retryIn: number | null = null;
  for (let t = i.ready; t > (hw ?? -1); t--) {
    const r = passedRound(i, t);
    if (t === i.ready) retryIn = r.retryIn;
    if (r.passed) return { level: t, hw: t, waiting: t < i.ready ? i.ready : null, retryIn: t < i.ready ? retryIn : null };
  }
  return { level: hw, hw, waiting: i.ready, retryIn };
}

/** The time tier t became ready from sticky pass records: the `need`-th earliest record at ≥ t (one per exercise). */
export function readyAtOf(passes: readonly { exerciseId: string; tier: number; at: number }[], t: number, need = 3): number | null {
  const first = new Map<string, number>();
  for (const p of passes) if (p.tier >= t) first.set(p.exerciseId, Math.min(first.get(p.exerciseId) ?? Infinity, p.at));
  const ats = [...first.values()].sort((a, b) => a - b);
  if (!ats.length) return null;
  return ats[Math.min(need, ats.length) - 1];
}

/** §2.5 fresh evidence for a fresh-items retry: ≥ 4 new fresh attempts at tier ≥ t between the failed round and the next. */
export const freshItemsSince = (attempts: readonly { at: string; tier: number }[]) => (t: number, from: number, to: number): boolean =>
  attempts.filter((a) => {
    const at = Date.parse(a.at);
    return a.tier >= t && at > from && at < to;
  }).length >= READ_ROUND_N;
