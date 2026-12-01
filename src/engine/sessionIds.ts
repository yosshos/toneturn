// The session-id grammar (SPEC-TEACHER-VIEW v32.4 §4.2.0, canonical). Lesson ids and session ids are separate: a row's
// kind comes from the kind table (engine/resultKind.ts), its session id follows one of the forms below. The server's
// session_id CHECK is 4–64 characters with no pattern; every parser here is a strict regex, and the ones the server
// reads have SQL twins (supabase/migrations/20270102000000_toneturn_teacher_view_0.sql) checked by the parity tests. Pure.

import { normCourse, type CourseId } from './courses';

export { normCourse };

/** The course ids a session id may carry (courses.ts; `jazz` and `exam` are not courses). */
export const SESSION_COURSES = ['keys', 'guitar', 'bass', 'drums', 'voice', 'ear'] as const;
const C = SESSION_COURSES.join('|');

/** The server's session-id bound (CHECK char_length(session_id) <= 64). */
export const SESSION_ID_BOUND = 64;
/** The server's lesson-id pattern and bound (live CHECK after 20261220000000). */
export const LESSON_ID_RE = /^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$/;
export const LESSON_ID_BOUND = 40;


// ------------------------------------------------------------------ level tests (step 5)

export const TEST_SESSION_RE = new RegExp(`^test-(${C})-(c|a)-\\d{1,16}$`);

/** `test-<course>-<c|a>-<ts>` → the test's course and whether it was finished; null for anything else. */
export function testOf(sessionId: string): { course: CourseId; complete: boolean } | null {
  const m = TEST_SESSION_RE.exec(sessionId);
  return m ? { course: m[1] as CourseId, complete: m[2] === 'c' } : null;
}

/** The one builder every level-test writer uses. */
export function testSessionId(course: CourseId, complete: boolean, ts: number = Date.now()): string {
  return `test-${course}-${complete ? 'c' : 'a'}-${Math.max(0, Math.floor(ts))}`;
}

/** The `test-xp` reward's session (BADGES D18): once per course per day id. */
export function testXpSessionId(course: CourseId, day: string): string {
  return `testxp-${course}-${day.replace(/-/g, '')}`;
}

// ------------------------------------------------------------------ path step sessions (A-LT-TV-3)

export const STEP_MODES = ['step', 'probe', 'quick', 'pquick'] as const;
export type StepMode = (typeof STEP_MODES)[number];
export const STEP_SESSION_RE = /^step-(step|probe|quick|pquick)-([a-z0-9.~-]+)-([0-9a-z]{6,10})$/;
/** A path step id is at most this long (guard tv-step-id-no-dot), so a `step-` id stays ≤ 64. */
export const STEP_ID_BOUND = 40;

/** `step-<mode>-<stepEnc>-<ts36>` → the mode and the step id (`.` decoded back to `:`); null for anything else. */
export function stepOf(sessionId: string): { mode: StepMode; stepId: string } | null {
  const m = STEP_SESSION_RE.exec(sessionId);
  return m ? { mode: m[1] as StepMode, stepId: m[2].replace(/\./g, ':') } : null;
}

/** The `stepSession` open's id: no colon (sessionOf splits item ids on ':'), the step id with `.` for `:`. */
export function stepSessionId(mode: StepMode, stepId: string, ts: number = Date.now()): string {
  return `step-${mode}-${stepId.replace(/:/g, '.')}-${Math.max(0, Math.floor(ts)).toString(36)}`;
}

// ------------------------------------------------------------------ technique runs (§4.2.1)

export const TECH_SESSION_RE = new RegExp(`^tech-(?:(${C})-)?(\\d{1,16})$`);

/** `tech-<course>-<ts>` (legacy `tech-<ts>`: course null) → the course and the time; null for anything else. */
export function techOf(sessionId: string): { course: CourseId | null; ts: number } | null {
  const m = TECH_SESSION_RE.exec(sessionId);
  return m ? { course: (m[1] as CourseId | undefined) ?? null, ts: Number(m[2]) } : null;
}

/** BADGES v7 §1.1: every technique run's row. Without a course (none chosen yet) the legacy form. */
export function techSessionId(course: string | null | undefined, ts: number = Date.now()): string {
  const c = normCourse(course);
  const t = Math.max(0, Math.floor(ts));
  return c ? `tech-${c}-${t}` : `tech-${t}`;
}

// ------------------------------------------------------------------ chart comping and Improvise (v28)

export const COMP_SESSION_RE = new RegExp(`^comp-(${C})-(\\d{1,16})-(\\d{1,3})$`);
export const IMPROV_SESSION_RE = new RegExp(`^improv:(${C}):([a-z0-9-]{1,24}):([a-z0-9]{1,13})$`);

export function compOf(sessionId: string): { course: CourseId; ts: number; bpm: number } | null {
  const m = COMP_SESSION_RE.exec(sessionId);
  return m ? { course: m[1] as CourseId, ts: Number(m[2]), bpm: Number(m[3]) } : null;
}
export function compSessionId(course: CourseId, bpm: number, ts: number = Date.now()): string {
  return `comp-${normCourse(course) ?? 'ear'}-${Math.max(0, Math.floor(ts))}-${Math.min(999, Math.max(0, Math.round(bpm)))}`;
}

export function improvOf(sessionId: string): { course: CourseId; kind: string; id: string } | null {
  const m = IMPROV_SESSION_RE.exec(sessionId);
  return m ? { course: m[1] as CourseId, kind: m[2], id: m[3] } : null;
}
/** App's rewrite in `onTake`: `improv:<kind>:<b36>` → `improv:<course>:<kind>:<b36>` (session, rating-event and item ids
 *  alike). An id already carrying a course, or not an Improvise id, comes back unchanged. */
export function withImprovCourse(id: string, course: string | null | undefined): string {
  const c = normCourse(course);
  if (!c || !id.startsWith('improv:')) return id;
  const parts = id.split(':');
  if (parts.length < 3 || (SESSION_COURSES as readonly string[]).includes(parts[1])) return id;
  return ['improv', c, ...parts.slice(1)].join(':');
}

// ------------------------------------------------------------------ companion rows (§4.2.1)

/** `xp-carry` companion rows: deterministic, never matching techOf or testOf. */
export function xpcSessionId(mainSessionId: string, i: number): string {
  return `xpc-${mainSessionId}-${i}`;
}
export const isXpcSession = (sessionId: string): boolean => sessionId.startsWith('xpc-');

// ------------------------------------------------------------------ the course of a row (P04, §4.2)

/**
 * The course a row books under, read from synced fields only (the row's local `course` never syncs): `rep-<course>-…`
 * lessons (`rep-jazz-*` → ear, as repResult does), the strict new session ids (`comp-`, `improv:<course>:`, `tech-<course>-`,
 * `test-`). Older course-less rows (`chart-comp` with an old id, `improv-*`, `tech-<ts>`, `improv-vocab`) count for none.
 */
export function rowCourse(r: { sessionId: string; lessonId: string }): CourseId | null {
  if (r.lessonId === 'improv-vocab') return null;
  const rep = /^rep-([a-z]+)-/.exec(r.lessonId);
  if (rep) return normCourse(rep[1]);
  return compOf(r.sessionId)?.course ?? improvOf(r.sessionId)?.course ?? techOf(r.sessionId)?.course ?? testOf(r.sessionId)?.course ?? null;
}
