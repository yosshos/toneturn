// The challenge take, one policy for every module that climbs a tempo (SPEC-CLIMB-SYNC §2, SPEC-PRACTICE-INTELLIGENCE
// §5.2; owner 2026-12-10: "one shared app-wide mechanism, not a piece-only copy"). Its users: the key session
// (drills/keyCoach.ts), the family coach on both spiral axes — By topic and the daily workout's list runs (drills/coach.ts),
// the list ladder of Licks and Encore (drills/exerciseGroup.ts applyListTake) and the piece coach (piece/bps.ts).
//
//   - Who gets one: after a tidy streak (2 clean takes in a row), 6 takes since the last challenge, fewer than 2 missed
//     challenges on this item this session, inside the session's window (at most 2, none in the last 5 minutes, the second
//     from minute 8) — then one eligible take in three (a fixed draw from the session's start), the 4th eligible one for
//     sure when none came yet (chalDue). Each module adds its own "learned and stable" gates before it asks.
//   - How big: 1.6 × the largest normal step at this speed + 4 % (~36 % at 2 notes a second, ~10 % at 8), or halfway to a
//     known ceiling above that (chalTarget); at least two ladder steps up (chalBpm).
//   - Announced before the count-in: "Challenge: ♩N" / "אתגר: ♩N" (chalLabel).
//   - A clean challenge is strong evidence: each module records it through its own evidence path as a take at that tempo.
//   - A missed one costs nothing: no drop, no miss counted, the ladder where it was; it may note a ceiling (the lowest
//     missed challenge, chalCeilAfterMiss), which sizes the next challenge.
// Pure, apart from chalTrace (which module asked: the principle sweep tests/challengeEverywhere.test.ts reads it) and the
// sweep's switch chalOff (its counterfactual: the same learner with no challenge).

import { stepCap } from './drills/tempoRule';

export const CHAL_GAP = 6;
export const CHAL_P = 1 / 3;
export const CHAL_SURE = 4;
export const CHAL_FAILS = 2;
/** SPEC-PRACTICE-INTELLIGENCE §5.2: at most this many challenge takes in one session. */
export const CHAL_MAX = 2;
/** §5.2: no challenge in the session's last this many minutes. */
export const CHAL_TAIL_MIN = 5;
/** §5.2: the second challenge is kept for minute 8 on (the first may come earlier). */
export const CHAL_SECOND_MIN = 8;

/** The modules that climb a tempo (each asks chalDue under its own name). */
export type ChalModule = 'keySession' | 'topic' | 'workout' | 'list' | 'piece';

/** SPEC-CLIMB-SYNC §2.2: a deterministic draw in [0, 1) from the session start and the take number. */
export function chalDraw(startedAt: number, takes: number): number {
  let h = (Math.floor(startedAt / 1000) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (takes + 0x7f4a7c15), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** SPEC-CLIMB-SYNC §2.3 (owner 2026-11-27): the challenge's pulse - well beyond the largest normal step at this speed
 *  (1.6 x stepCap + 4 %: ~36 % at 2 nps, ~24 % at 3, ~15 % at 5, ~10 % at 8), or halfway to a known ceiling above that. */
export function chalTarget(at: number, ceil: number): number {
  const jump = 1.6 * stepCap(at) + 0.04;
  if (ceil > at * (1 + jump * 0.7)) return (at + ceil) / 2;
  return at * (1 + jump);
}
/**
 * SPEC-PRACTICE-INTELLIGENCE §5.2 (S-051): may a challenge take come now? At most CHAL_MAX in a session, none in its
 * last CHAL_TAIL_MIN minutes, the second only from minute CHAL_SECOND_MIN. `had`: challenges given so far this session.
 */
export function chalWindowOk(had: number, startedAt: number, now: number, minutes: number): boolean {
  if (had >= CHAL_MAX) return false;
  const el = (now - startedAt) / 60_000;
  if (el > minutes - CHAL_TAIL_MIN) return false;
  return had === 0 || el >= CHAL_SECOND_MIN;
}

/** The session's challenge counters (each module keeps them in its own state). */
export interface ChalCount {
  /** The take number of the last challenge. */
  lastAt: number;
  /** Eligible takes so far. */
  eligible: number;
  /** Challenges given this session. */
  had: number;
}
export const chalCountStart = (): ChalCount => ({ lastAt: -CHAL_GAP, eligible: 0, had: 0 });

/** Which module asked, and how many challenges it was given (the principle sweep's proof of the shared path). */
export const chalTrace: Record<string, { asked: number; given: number }> = {};
/** The sweep's counterfactual: no challenge anywhere (never set by the app). */
export const chalOff = { on: false };

/**
 * The one cadence: is the next take a challenge? `tidy`: clean takes in a row (2 needed); `takes`: the session's take
 * number; `fails`: missed challenges on this item this session. Counts the eligible take and, when it says yes, the
 * challenge (mutates `ch`).
 */
export function chalDue(ch: ChalCount, o: { module: ChalModule; tidy: number; takes: number; fails: number; seed: number; startedAt: number; now: number; minutes: number }): boolean {
  const tr = (chalTrace[o.module] ??= { asked: 0, given: 0 });
  tr.asked++;
  if (chalOff.on) return false;
  if (o.tidy < 2 || o.takes - ch.lastAt < CHAL_GAP || o.fails >= CHAL_FAILS || !chalWindowOk(ch.had, o.startedAt, o.now, o.minutes)) return false;
  ch.eligible++;
  const go = chalDraw(o.seed, o.takes) < CHAL_P || (ch.had === 0 && ch.eligible >= CHAL_SURE);
  if (!go) return false;
  ch.had++;
  ch.lastAt = o.takes;
  tr.given++;
  return true;
}

/** The ladder's smallest climb at ♩bpm (drills/ladder.ts ladderStep's grid): ≈ 4 %, whole ♩, at least +2. */
const stepOf = (bpm: number): number => Math.max(2, Math.round(bpm * 0.04));

/**
 * The challenge's ♩ from the tempo reached `base` (♩) at `npb` notes a beat: chalTarget in the item's own speed, at least
 * two ladder steps up; `ceilNps` (notes a second, 0 = none): the lowest missed challenge; `cap` (♩): a module's hard top (a piece's
 * target, Encore's goal). 0 when the cap leaves no room for two steps (no challenge).
 */
export function chalBpm(base: number, npb: number, ceilNps = 0, cap = Infinity): number {
  const n = Math.max(0.25, npb);
  const nps = (base * n) / 60;
  const want = Math.max(Math.round((chalTarget(nps, ceilNps) * 60) / n), base + 2 * stepOf(base));
  const bpm = Math.min(cap, want);
  return bpm >= base + 2 * stepOf(base) ? bpm : 0;
}

/** After a missed challenge at ♩`missed`: the ceiling to keep (♩) — a lower missed challenge replaces a higher one, and a
 *  ceiling under the item's own best clean is no ceiling. It sizes the next challenge only. */
export function chalCeilAfterMiss(ceil: number | undefined, missed: number, best: number): number | undefined {
  if (best >= 0.98 * missed) return ceil;
  return ceil && ceil > 0 && ceil <= missed ? ceil : missed;
}

/** The announcement before the count-in (the tempo bar's "Challenge" chip with the ♩). */
export const chalLabel = (bpm: number, lang: 'he' | 'en'): string => (lang === 'he' ? `אתגר: ♩${bpm}` : `Challenge: ♩${bpm}`);
