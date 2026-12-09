// The area measure's VIEW of the one session helper (SPEC-AREA-MEASURE §1 "Session", D0; owner 2026-12-09). The gap
// constant, the split and the qualifying bar live in ../measureSession.ts (the one owner, also read by the item pass);
// this file only re-exports them and shapes each session as a record ({ id, start, end, n }) for the area-measure
// readers (readingRank, promotion, areaRound, repertoireArea, progressView). No second split, no second constant.
//
// A session in a course (or an area) is a run of takes with no gap of ≥ COLD_GAP_H hours between two of them; "in N
// sessions" = N sessions ≥ 2 h apart, so a flurry of short logins is one session. The session id is the ISO time of the
// session's first take (the course is the caller's scope). Calendar days stay only for the streak and the forgetting
// triggers (60-day refresh, Repertoire's 8 weeks). Pure.

import { COLD_GAP_H, COLD_GAP_MS, SESSION_MIN_MS, SESSION_MIN_TAKES, isCold as coldAfter, sessionsOf as splitSessions } from '../measureSession';

export { COLD_GAP_H, COLD_GAP_MS };

export interface Session {
  /** The ISO time of the session's first take. */
  id: string;
  start: number;
  end: number;
  n: number;
}

/** v1.3 RT1: a session counts toward a wait or a spread only when QUALIFYING: ≥ 3 takes or ≥ 5 active minutes in that
 *  area (the active minutes read as the session's span until the take log carries active time). 2 h apart is still cold.
 *  The bar is measureSession.ts's SESSION_MIN_TAKES / SESSION_MIN_MS. */
export const QUALIFY_TAKES = SESSION_MIN_TAKES;
export const QUALIFY_MS = SESSION_MIN_MS;
export const qualifies = (s: Session): boolean => s.n >= QUALIFY_TAKES || s.end - s.start >= QUALIFY_MS;

const ms = (at: string | number): number => (typeof at === 'number' ? at : Date.parse(at));

/** The sessions of a set of takes (any order; invalid times dropped), oldest first — measureSession.ts's split, as records. */
export function sessionsOf(takes: readonly { at: string | number }[]): Session[] {
  const ts = takes.map((t) => ({ at: ms(t.at) })).filter((x) => Number.isFinite(x.at));
  return splitSessions(ts).map((s) => ({ id: new Date(s[0].at).toISOString(), start: s[0].at, end: s[s.length - 1].at, n: s.length }));
}

/** The session holding time `at` (null when `at` is outside every session). */
export function sessionAt(sessions: readonly Session[], at: string | number): Session | null {
  const t = ms(at);
  for (const s of sessions) if (t >= s.start && t <= s.end) return s;
  return null;
}

/** The index of the session holding `at` (−1 = none). */
export const sessionIndex = (sessions: readonly Session[], at: string | number): number => {
  const s = sessionAt(sessions, at);
  return s ? sessions.indexOf(s) : -1;
};

/** Cold (§1): the first take of that exercise in a session, ≥ COLD_GAP_H after its last take (none before = cold).
 *  measureSession.ts isCold, with this view's argument order (`at` first). */
export const isCold = (at: string | number, prevAt: string | number | null | undefined): boolean => coldAfter(prevAt, at);
