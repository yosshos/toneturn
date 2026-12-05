// Progress → Activity per course (owner Q32, 2026-12-05): the session list, the totals, the calendar and the month in
// review show only the active course, with a small "All courses" switch. The daily minutes goal, the streak and the
// league stay shared and do not read this. Pure.
//
// A row's course: what its content or its stored course says (courseSocial.courseOfResultOrNull), else what its
// session id names (sessionIds.rowCourse); a row neither tells counts only under "All courses". Practice-clock time
// counts for a course through its bucket's course stamp.

import type { CourseId } from './courses';
import { courseOfResultOrNull, type ResultLike } from './courseSocial';
import { rowCourse } from './sessionIds';
import { parseBucket, type PracticeLedger } from './practiceTime';
import { countedItem, type ItemLike, type StatsDay, type StatsDays } from './stats';
import { isXpOnly } from './xpOnly';
import { resultArea } from './resultMinutes';

export type ActivityScope = 'course' | 'all';

/** The fields of a history row this module reads. */
export interface ActivityRow extends ResultLike {
  sessionId: string;
  durationMs?: number;
  items?: (ItemLike & { tag: string })[];
}

/** The course a history row belongs to, or null (unknown: counted only under "All courses"). */
export function rowCourseOf(r: ActivityRow): CourseId | null {
  return courseOfResultOrNull(r) ?? rowCourse(r);
}

/** The rows of one course (scope 'all': every row). */
export function rowsOfScope<T extends ActivityRow>(history: readonly T[], course: CourseId, scope: ActivityScope): T[] {
  return scope === 'all' ? [...history] : history.filter((r) => rowCourseOf(r) === course);
}

/** Practice-clock ms per day for one course (buckets stamped with that course). */
export function ledgerMsOfCourse(l: PracticeLedger | null | undefined, course: CourseId): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [day, bs] of Object.entries(l?.days ?? {})) {
    let ms = 0;
    for (const [k, v] of Object.entries(bs)) if (parseBucket(k).course === course) ms += v;
    if (ms > 0) out[day] = ms;
  }
  return out;
}

const blank = (): StatsDay => ({ items: 0, correct: 0, ms: 0, xp: 0, sessions: 0, byArea: {} });

/**
 * One course's days, in the shape of Progress.statsDays, rebuilt from its history rows (answers, sessions, XP, measured
 * time) and its practice-clock time (per day the larger of the two, as the shared view does).
 */
export function courseStatsDays(history: readonly ActivityRow[], ledger: PracticeLedger | null | undefined, course: CourseId, dayOf: (iso: string) => string): StatsDays {
  const out: StatsDays = {};
  for (const r of history) {
    if (rowCourseOf(r) !== course) continue;
    const day = dayOf(r.completedAt);
    const d = (out[day] ??= blank());
    d.xp += r.xp > 0 ? r.xp : 0;
    if (isXpOnly(r.lessonId)) continue;
    d.sessions++;
    for (const it of r.items ?? []) {
      if (!it.id || !countedItem(it)) continue;
      d.items++;
      if (it.correct) d.correct++;
    }
    if ((r.durationMs ?? 0) > 0 && resultArea(r)) d.ms += r.durationMs!;
  }
  for (const [day, ms] of Object.entries(ledgerMsOfCourse(ledger, course))) {
    const d = (out[day] ??= blank());
    if (ms > d.ms) d.ms = ms;
  }
  return out;
}

/** Practice sessions (Progress.sessions) of the scope: each record carries its course. */
export function sessionsOfScope<T extends { course: CourseId }>(sessions: readonly T[] | undefined, course: CourseId, scope: ActivityScope): T[] | undefined {
  if (!sessions || scope === 'all') return sessions ? [...sessions] : sessions;
  return sessions.filter((s) => s.course === course);
}

/** Did anything happen in these days within the range (a session, an answer, or a measured minute)? */
export function anyActivity(days: StatsDays | undefined, range: { start: string | null; end: string }): boolean {
  return Object.entries(days ?? {}).some(([d, v]) => (range.start === null || d >= range.start) && d <= range.end && (v.sessions > 0 || v.items > 0 || v.ms >= 60_000));
}

/**
 * Which empty line to show (owner: never "0 sessions" / "0 min" after real practice): null = the course has activity
 * (show the numbers); 'course' = nothing in this course but other courses have some ("Nothing in this course yet …");
 * 'none' = nothing at all (the screen's usual empty line).
 */
export function emptyKind(scoped: StatsDays | undefined, all: StatsDays | undefined, range: { start: string | null; end: string }): null | 'course' | 'none' {
  if (anyActivity(scoped, range)) return null;
  return anyActivity(all, range) ? 'course' : 'none';
}

// ---------------------------------------------------------------- the switch (persists per device)

export const SCOPE_KEY = 'toneturn.activityScope';
export function readScope(): ActivityScope {
  try {
    return localStorage.getItem(SCOPE_KEY) === 'all' ? 'all' : 'course';
  } catch {
    return 'course';
  }
}
export function writeScope(s: ActivityScope): void {
  try {
    localStorage.setItem(SCOPE_KEY, s);
  } catch {
    /* private mode: the switch lasts for this visit */
  }
}
