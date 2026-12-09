// TEMPORARY ADAPTER (SPEC-AREA-MEASURE §1 "Session", D0; owner 2026-12-09): the measurement session helper this build
// consumes, written against the interface the pass-rule agent is adding (`sessionsOf(takes)` / `isCold(...)` and
// `COLD_GAP_H`). When that helper lands, this file re-exports it and nothing else changes; every reader of sessions in
// the area measure imports from here only.
//
// A session in a course (or an area) is a run of takes with no gap of ≥ COLD_GAP_H hours between two of them; "in N
// sessions" = N sessions ≥ 2 h apart, so a flurry of short logins is one session. The session id is the ISO time of the
// session's first take (the course is the caller's scope). Calendar days stay only for the streak and the forgetting
// triggers (60-day refresh, Repertoire's 8 weeks). Pure.

/** The session boundary and the cold gap, in hours (SPEC-AREA-MEASURE §1, calibrated in §7.3). */
export const COLD_GAP_H = 2;
export const COLD_GAP_MS = COLD_GAP_H * 3600_000;

export interface Session {
  /** The ISO time of the session's first take. */
  id: string;
  start: number;
  end: number;
  n: number;
}

/** v1.3 RT1: a session counts toward a wait or a spread only when QUALIFYING: ≥ 3 takes or ≥ 5 active minutes in that
 *  area (the active minutes read as the session's span until the take log carries active time). 2 h apart is still cold. */
export const QUALIFY_TAKES = 3;
export const QUALIFY_MS = 5 * 60_000;
export const qualifies = (s: Session): boolean => s.n >= QUALIFY_TAKES || s.end - s.start >= QUALIFY_MS;

const ms = (at: string | number): number => (typeof at === 'number' ? at : Date.parse(at));

/** The sessions of a set of takes (any order; invalid times dropped), oldest first. */
export function sessionsOf(takes: readonly { at: string | number }[], gapMs = COLD_GAP_MS): Session[] {
  const ts = takes.map((t) => ms(t.at)).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  const out: Session[] = [];
  for (const t of ts) {
    const cur = out[out.length - 1];
    if (cur && t - cur.end < gapMs) {
      cur.end = t;
      cur.n++;
    } else out.push({ id: new Date(t).toISOString(), start: t, end: t, n: 1 });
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

/** Cold (§1): the first take of that exercise in a session, ≥ COLD_GAP_H after its last take (none before = cold). */
export const isCold = (at: string | number, prevAt: string | number | null | undefined, gapMs = COLD_GAP_MS): boolean => prevAt === null || prevAt === undefined || ms(at) - ms(prevAt) >= gapMs;
