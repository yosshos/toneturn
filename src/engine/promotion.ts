// The one level structure for every area (docs/SPEC-AREA-MEASURE.md §2.4, §2.5, §4; REP §4.2, D5; the unified engine
// rule, owner 2026-12-06): the tier test on practice evidence makes a tier READY; a short cold PROMOTION ROUND at that
// tier promotes it. `promote()` is the only path from ready to level; only the round CONTENT differs, chosen from the
// registry of five round kinds (`roundKindOf`):
//   • cold-takes (Technique, the drill-content areas, Comping, Time, Touch; voice in M5): 3 takes of 3 different passed
//     exercises at tiers ≥ t, each its first take of a session, ≥ 2 clean (areaRound.ts `coldTakeTries`);
//   • fresh-items (Sight-reading; By ear in M2): the first 4 fresh attempts of a session at ≥ t, ≥ 3 clean;
//   • performance (Repertoire): one cold whole-piece run of a learned piece credited at ≥ t;
//   • unseen-blocks (Improvisation, M3) and ear-sprt (Ear, earLevel.ts until M6) are registered, not wired here yet.
// Level 0 needs no round (the first level is never held behind a check). The round counts only in a LATER SESSION than
// the one the tier became ready in. Failing is never a loss: the level stays; after the k-th failed round at (area, t)
// a new one counts only after `retryWait(k)` = 3·2^(k−1) more practice sessions in the area (sessions ≥ 2 h apart, D0)
// plus fresh evidence since the failed round (the caller's `fresh`).
//
// Nothing here is stored: the rounds are read from the logs on every derivation (`RoundRecord`s are what a round log
// row holds: Ear's today, the instrument rounds when a round block writes them), and the promoted high-water is the
// area's stored `rankHW` (sticky, never falls).

import type { CourseId } from './courses';
import type { Verdict } from './drills/types';
import { sessionIndex, sessionsOf, type Session } from './measure/sessionsAdapter';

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
  /** The measurement session it was taken in (its first take's ISO time, sessionsAdapter.ts). */
  session: string;
  status: RoundStatus;
  retry: boolean;
  takes: { exerciseId: string; key: number | null; verdict: Verdict }[];
  shown: boolean;
}

/** §2.4 / §3.1 the round kind of an area: one registry for every course (Ear's areas → ear-sprt). */
export function roundKindOf(course: CourseId, area: string): RoundKind {
  if (course === 'ear') return 'ear-sprt';
  if (area === 'repertoire') return 'performance';
  if (area === 'reading' || area === 'byear') return 'fresh-items';
  if (area === 'improv') return 'unseen-blocks';
  return 'cold-takes';
}

/**
 * The areas whose round is registered but not wired through `promote()` yet, by build phase (SPEC-AREA-MEASURE §9):
 * they keep their pre-spec rule until then (tests/areaMeasure.test.ts `am-one-round` reads this list).
 */
export const ROUND_PENDING: Readonly<Record<string, string>> = {
  'ear:*': 'M6 (Ear keeps earLevel.ts readiness + SPRT; its cooldown is retryWait)',
  'voice:*': 'M5 (sung cold-takes round, legacy records)',
  '*:improv': 'M3 (unseen-blocks round, improvLog)',
  '*:byear': 'M2 (fresh-items round on fresh by-ear attempts)',
  'instrument:cold-takes': 'M1 (the cold-takes round for Technique and the drill-content areas)',
};
export const roundPending = (course: CourseId, area: string): string | null =>
  ROUND_PENDING[`${course}:*`] ?? ROUND_PENDING[`*:${area}`] ?? ROUND_PENDING[`${course}:${area}`] ?? (roundKindOf(course, area) === 'cold-takes' ? (ROUND_PENDING['instrument:cold-takes'] ?? null) : null);

/** §2.5 the one retry wait: after the k-th failed round at (area, t), this many practice sessions in the area. */
export const retryWait = (k: number): number => (k <= 0 ? 0 : 3 * Math.pow(2, k - 1));

/** Reading round: this many unseen excerpts, this many clean (§4, ABRSM-style). */
export const READ_ROUND_N = 4;
export const READ_ROUND_PASS = 3;

/** One round taken (or the takes that stand as one), at the time of its last counted take. */
export interface RoundTry {
  at: number;
  pass: boolean;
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

/** Tier t's round, if passed: the first valid passing try (each failed one grows the wait, §2.5). */
function passedRound(i: PromotionIn, t: number): { passed: boolean; retryIn: number | null } {
  const at = i.readyAt(t);
  if (at === null) return { passed: false, retryIn: null };
  // §2.4 Level 0 needs no round
  if (t <= 0) return { passed: true, retryIn: null };
  const readySess = sessionOfAt(i.sessions, at);
  let k = 0;
  let failedSess = -1;
  let failedAt = 0;
  for (const x of i.tries(t, at)) {
    // the round is taken in a later session than the tier became ready (cold, never the takes that made it ready)
    const xs = sessionOfAt(i.sessions, x.at);
    if (xs <= readySess) continue;
    if (k > 0) {
      if (xs - failedSess - 1 < retryWait(k)) continue;
      if (i.fresh && !i.fresh(t, failedAt, x.at)) continue;
    }
    if (x.pass) return { passed: true, retryIn: null };
    k++;
    failedSess = xs;
    failedAt = x.at;
  }
  if (k === 0) return { passed: false, retryIn: null };
  const since = i.sessions.length - 1 - failedSess;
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

/** Reading (§4 fresh-items): per session after `after`, the first READ_ROUND_N fresh attempts at ≥ t form one round. The
 *  sessions are those of every fresh attempt (any tier). */
export function readingTries(attempts: readonly { at: string; clean: boolean; tier: number }[], t: number, after: number): RoundTry[] {
  const sessions = sessionsOf(attempts);
  const bySess = new Map<number, { at: number; clean: boolean }[]>();
  for (const a of attempts) {
    const at = Date.parse(a.at);
    if (a.tier < t || !(at > after)) continue;
    const s = sessionIndex(sessions, at);
    (bySess.get(s) ?? bySess.set(s, []).get(s)!).push({ at, clean: a.clean });
  }
  const out: RoundTry[] = [];
  for (const [, xs] of [...bySess].sort((a, b) => a[0] - b[0])) {
    if (xs.length < READ_ROUND_N) continue;
    const four = xs.sort((a, b) => a.at - b.at).slice(0, READ_ROUND_N);
    out.push({ at: four[READ_ROUND_N - 1].at, pass: four.filter((x) => x.clean).length >= READ_ROUND_PASS });
  }
  return out;
}

/** §2.5 fresh evidence for a fresh-items retry: ≥ 4 new fresh attempts at tier ≥ t between the failed round and the next. */
export const freshItemsSince = (attempts: readonly { at: string; tier: number }[]) => (t: number, from: number, to: number): boolean =>
  attempts.filter((a) => {
    const at = Date.parse(a.at);
    return a.tier >= t && at > from && at < to;
  }).length >= READ_ROUND_N;
