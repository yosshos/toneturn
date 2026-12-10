// The area measure's VIEW of the one session helper (SPEC-AREA-MEASURE §1 "Session", D0; owner 2026-12-09). The gap
// constant, the split and the qualifying bar live in ../measureSession.ts (the one owner, also read by the item pass);
// this file only re-exports them and shapes each session as a record ({ id, start, end, n }) for the area-measure
// readers (readingRank, promotion, areaRound, repertoireArea, progressView). No second split, no second constant.
//
// A session in a course (or an area) is a run of takes with no gap of ≥ COLD_GAP_H hours between two of them; "in N
// sessions" = N sessions ≥ 2 h apart, so a flurry of short logins is one session. The session id is the ISO time of the
// session's first take (the course is the caller's scope). Calendar days stay only for the streak and the forgetting
// triggers (60-day refresh, Repertoire's 8 weeks). Pure.

import { COLD_GAP_H, COLD_GAP_MS, SESSION_MIN_MS, SESSION_MIN_TAKES, isCold as coldAfter, sessionCounts, sessionsOf as splitSessions } from '../measureSession';

export { COLD_GAP_H, COLD_GAP_MS };

export interface Session {
  /** The ISO time of the session's first take. */
  id: string;
  start: number;
  end: number;
  n: number;
  /** The PRACTICE session this area session lies in qualifies (every take of the course in it: measureSession.ts
   *  `sessionCounts`, the item pass's rule); set by `sessionsIn`, absent = judged on the area's own takes alone. */
  ok?: boolean;
}

/** v1.3 RT1: a session counts toward a wait or a spread only when QUALIFYING: ≥ 3 takes or ≥ 5 active minutes in that
 *  area (the active minutes read as the session's span until the take log carries active time). 2 h apart is still cold.
 *  The bar is measureSession.ts's SESSION_MIN_TAKES / SESSION_MIN_MS. */
export const QUALIFY_TAKES = SESSION_MIN_TAKES;
export const QUALIFY_MS = SESSION_MIN_MS;
export const qualifies = (s: Session): boolean => s.ok === true || s.n >= QUALIFY_TAKES || s.end - s.start >= QUALIFY_MS;

const ms = (at: string | number): number => (typeof at === 'number' ? at : Date.parse(at));

/** The sessions of a set of takes (any order; invalid times dropped), oldest first — measureSession.ts's split, as records. */
export function sessionsOf(takes: readonly { at: string | number }[]): Session[] {
  const ts = takes.map((t) => ({ at: ms(t.at) })).filter((x) => Number.isFinite(x.at));
  return splitSessions(ts).map((s) => ({ id: new Date(s[0].at).toISOString(), start: s[0].at, end: s[s.length - 1].at, n: s.length }));
}

/** A take of the learner's practice around an area's takes (any item or piece of the course): its time, and the active ms
 *  and practice-so-far stamp when known (measureSession.ts TakeStamp). */
export interface PracticeTake {
  at: string | number;
  ms?: number;
  r?: number;
  rms?: number;
}

/**
 * The sessions of an area's takes, each judged by the PRACTICE session it lies in (SPEC-REPERTOIRE-READING P8, 2026-12-10):
 * the split runs over the area's takes and the course's other takes together (`practice`), so the session boundaries are
 * the practice session's; only sessions holding an area take are returned (`n` = its area takes); `ok` = the practice
 * session qualifies by measureSession.ts `sessionCounts` (≥ 3 takes, ≥ 5 active minutes, or a stamp saying so). One
 * fresh excerpt read inside a real practice session (the daily sight dose) counts toward a spread; one read in a tiny
 * login with nothing else still does not (RT1). Without `practice` it is `sessionsOf`.
 */
export function sessionsIn(takes: readonly { at: string | number }[], practice: readonly PracticeTake[] = []): Session[] {
  if (!practice.length) return sessionsOf(takes);
  const xs: (PracticeTake & { a: boolean })[] = [];
  for (const t of takes) if (Number.isFinite(ms(t.at))) xs.push({ at: ms(t.at), a: true });
  for (const t of practice) if (Number.isFinite(ms(t.at))) xs.push({ ...t, at: ms(t.at), a: false });
  const out: Session[] = [];
  for (const g of splitSessions(xs)) {
    const mine = g.filter((x) => x.a);
    if (!mine.length) continue;
    const s0 = ms(mine[0].at);
    const s1 = ms(mine[mine.length - 1].at);
    // the practice session's own takes count once: an area take that is also in `practice` (same time) is not doubled
    const ctx = g.filter((x) => !x.a);
    const at = new Set(ctx.map((x) => ms(x.at)));
    const all = [...ctx, ...mine.filter((x) => !at.has(ms(x.at)))].sort((p, q) => ms(p.at) - ms(q.at));
    const span = ms(all[all.length - 1].at) - ms(all[0].at);
    out.push({ id: new Date(s0).toISOString(), start: s0, end: s1, n: mine.length, ok: sessionCounts(all) || span >= QUALIFY_MS });
  }
  return out;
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
