// The shared level structure for the instrument areas that have a round (SPEC-REPERTOIRE-READING §4.2, D5; the unified
// engine rule, owner 2026-12-06): the tier test on practice evidence makes a tier READY; a short cold PROMOTION ROUND at
// that tier promotes it. Ear's areas have their own round (earLevel.ts, a sequential test); Repertoire and Reading use
// this one, with their own round evidence:
//   • Repertoire: one performance run (cold, the whole piece, no stop or restart, clean at ≥ the piece's credited u) of a
//     learned piece credited at ≥ t, on a later day than the one the tier became ready;
//   • Reading: 4 unseen excerpts at ≥ t in one sitting (the first 4 fresh attempts of a day), ≥ 3 of them clean.
// Failing is never a loss: the level stays, and a retry counts after 3 more days of practice ("Not this time").
//
// Nothing here is stored: the rounds are read from the logs (the piece logs, the fresh reading attempts) on every
// derivation, and the promoted high-water is the area's stored `rankHW` (sticky, never falls).

import { localDayOf } from './localDay';

/** A failed round counts again only after this many more distinct days of practice (§4.2). */
export const ROUND_RETRY_DAYS = 3;
/** Reading round: this many unseen excerpts, this many clean (§4.2, ABRSM-style). */
export const READ_ROUND_N = 4;
export const READ_ROUND_PASS = 3;

/** One round taken (or one take that stands as a round). */
export interface RoundTry {
  at: number;
  day: string;
  pass: boolean;
}

export interface PromotionIn {
  /** The tier the tier test holds at on practice evidence (axisRankStageA's rank). */
  ready: number | null;
  /** The stored promoted high-water (rankHW). */
  hw: number | null;
  /** When tier t became ready (ms; null = not ready). */
  readyAt(t: number): number | null;
  /** The round takes that count for tier t, after `after` (ms), in time order. */
  tries(t: number, after: number): RoundTry[];
  /** The distinct local days with practice in this area (the retry rule). */
  practiceDays: readonly string[];
}

export interface PromotionOut {
  /** The promoted level (≥ hw; ≤ ready unless hw is higher). */
  level: number | null;
  /** The high-water to store. */
  hw: number | null;
  /** The ready tier still waiting for its round (null = none). */
  waiting: number | null;
  /** After a failed round: the days of practice still needed before a retry counts (0 / null = a retry counts now). */
  retryIn: number | null;
}

/** Tier t's round, if passed: the first valid passing try (a failed one starts the 3-day cooldown). */
function passedRound(i: PromotionIn, t: number): { passed: boolean; retryIn: number | null } {
  const at = i.readyAt(t);
  if (at === null) return { passed: false, retryIn: null };
  const readyDay = localDayOf(at);
  let cooldownFrom: string | null = null;
  for (const x of i.tries(t, at)) {
    // a round is taken on a later day than the tier became ready (the round is cold, never the take that made it ready)
    if (x.day <= readyDay) continue;
    if (cooldownFrom !== null) {
      const days = i.practiceDays.filter((d) => d > cooldownFrom! && d < x.day).length;
      if (days < ROUND_RETRY_DAYS) continue;
    }
    if (x.pass) return { passed: true, retryIn: null };
    cooldownFrom = x.day;
  }
  if (cooldownFrom === null) return { passed: false, retryIn: null };
  const since = i.practiceDays.filter((d) => d > cooldownFrom!).length;
  return { passed: false, retryIn: Math.max(0, ROUND_RETRY_DAYS - since) };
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

/** Reading (§4.2): per day after `after`, the first READ_ROUND_N fresh attempts at ≥ t form one round. */
export function readingTries(attempts: readonly { at: string; day: string; clean: boolean; tier: number }[], t: number, after: number): RoundTry[] {
  const byDay = new Map<string, { at: number; clean: boolean }[]>();
  for (const a of attempts) {
    const at = Date.parse(a.at);
    if (a.tier < t || !(at > after)) continue;
    (byDay.get(a.day) ?? byDay.set(a.day, []).get(a.day)!).push({ at, clean: a.clean });
  }
  const out: RoundTry[] = [];
  for (const [day, xs] of [...byDay].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    if (xs.length < READ_ROUND_N) continue;
    const four = xs.sort((a, b) => a.at - b.at).slice(0, READ_ROUND_N);
    out.push({ at: four[READ_ROUND_N - 1].at, day, pass: four.filter((x) => x.clean).length >= READ_ROUND_PASS });
  }
  return out;
}
