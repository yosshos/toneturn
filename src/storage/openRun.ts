// The open technique run on this device (2026-12-05, owner: "Progress does not show my practice from the last days";
// memory: never lose progress). A run's row (TV §4.2.1: one result per technique session — the streak, the minutes,
// Progress' history, the teacher) was written only when the run ended inside the app (a route change, Back, the queue's
// end). The run lived in memory, so closing the app, a reload or an update in the middle of a drills session lost the
// row: the owner's By key / By topic sessions of 2026-12-03 and 2026-12-05 synced their takes and no row.
//
// Now the run's tally is kept here after every take, cleared once the app's row write resolved, and a run still open at
// the next start is written then: dated at its last take (its streak and snapshot day too), so a run across midnight
// books on its last take's day. The recovered row's session id is deterministic (tech-<course>-<lastAt>), so a retry
// after a failed write never doubles it. Several tabs: a run is recovered only when its last take is older than
// ORPHAN_MS, and the tally a recovery wrote is remembered by run id, so a still-live tab (or a second recovery) later
// writes only the takes after it. Pure helpers over a Storage (localStorage in the app).

import { normCourse } from '../engine/courses';
import { techSessionId } from '../engine/sessionIds';
import type { LessonResult } from './progress';

export interface OpenRun {
  v: 1;
  /** The run's id (its start time). */
  id: string;
  /** Owner 2026-12-07: the session id of the run's activity record (storage/activity.ts) — its row takes it, so the
   *  recovered row and the record already on the server are one session. Absent on runs noted before. */
  sid?: string;
  /** The row's lesson id (the run's label, e.g. `technique`, `technique-assign`, `licks`). */
  label: string;
  course: string | null;
  takes: number;
  clean: number;
  xp: number;
  /** When the run's last take was noted (ms). */
  lastAt: number;
}
export interface Tally {
  takes: number;
  clean: number;
  xp: number;
}

export const OPEN_RUN_KEY = 'toneturn.openRun';
const DONE_KEY = 'toneturn.openRun.done';
/** A run is an orphan only when its last take is this old (another tab may still be playing it). */
export const ORPHAN_MS = 90_000;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const ls = (): Store | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};
const read = <T,>(s: Store | null, k: string): T | null => {
  try {
    return JSON.parse(s?.getItem(k) ?? 'null') as T | null;
  } catch {
    return null;
  }
};
const doneOf = (s: Store | null): Record<string, Tally> => read<Record<string, Tally>>(s, DONE_KEY) ?? {};
const minus = (t: Tally, d: Tally | undefined): Tally => (d ? { takes: Math.max(0, t.takes - d.takes), clean: Math.max(0, t.clean - d.clean), xp: Math.max(0, t.xp - d.xp) } : t);

/** After every counted take: the run's tally so far. */
export function noteOpenRun(r: Omit<OpenRun, 'v'>, s: Store | null = ls()): void {
  try {
    if (r.takes > 0) s?.setItem(OPEN_RUN_KEY, JSON.stringify({ v: 1, ...r }));
  } catch {
    /* storage full or private mode: the run lives for this session only */
  }
}

/** The app wrote the run's row (call it after the write resolved), or the run ended with nothing to write: forget it.
 *  Only this run (`id`), and only the tally noted up to `upTo` (a relabelled run keeps its id and goes on noting takes
 *  while its old row is written). Without an id nothing is removed: never another tab's run. */
export function clearOpenRun(id: string | null | undefined, upTo: number = Infinity, s: Store | null = ls()): void {
  if (!id) return;
  const cur = read<OpenRun>(s, OPEN_RUN_KEY);
  if (!cur || cur.id !== id || cur.lastAt > upTo) return;
  try {
    s?.removeItem(OPEN_RUN_KEY);
  } catch {
    /* ignore */
  }
}

/** At start: the run a closed app left open (its last take older than ORPHAN_MS) and the part no earlier recovery wrote
 *  (`tally`); null when none or nothing is left. Not consumed here: the caller writes the row, then `settleOrphanRun`. */
export function findOrphanRun(now: number = Date.now(), s: Store | null = ls()): { run: OpenRun; tally: Tally } | null {
  const r = read<OpenRun>(s, OPEN_RUN_KEY);
  if (!r || r.v !== 1 || typeof r.id !== 'string' || !(r.takes > 0) || !Number.isFinite(r.lastAt)) return null;
  if (now - r.lastAt < ORPHAN_MS) return null;
  const tally = minus({ takes: r.takes, clean: r.clean, xp: r.xp }, doneOf(s)[r.id]);
  if (!tally.takes) {
    clearOpenRun(r.id, r.lastAt, s);
    return null;
  }
  return { run: r, tally };
}

/** The recovered row was written: the run leaves the store, and its whole tally so far is remembered by id (a tab still
 *  playing it later writes only the takes after it; a second recovery of it only the rest). */
export function settleOrphanRun(r: OpenRun, s: Store | null = ls()): void {
  try {
    const done = doneOf(s);
    done[r.id] = { takes: r.takes, clean: r.clean, xp: r.xp };
    s?.setItem(DONE_KEY, JSON.stringify(Object.fromEntries(Object.entries(done).slice(-8))));
  } catch {
    /* ignore */
  }
  clearOpenRun(r.id, r.lastAt, s);
}

/** A live run writing its row: the part a recovery (another tab's start) has not written already. */
export function remainingTally(id: string | null | undefined, t: Tally, s: Store | null = ls()): Tally {
  return id ? minus(t, doneOf(s)[id]) : t;
}

/** The row a recovered run writes (TV §4.2.1's technique row): dated at its last take, its takes' measured time as the
 *  duration, its XP already counted take by take (`xpCounted`: the row takes it out of `openTakeXp`, never twice). */
export function orphanRow(o: OpenRun, durationMs: number, tally: Tally = o): LessonResult {
  const course = normCourse(o.course);
  // the record's id when this row is the whole run; a rest after an earlier recovery gets its own (never a duplicate)
  const whole = tally.takes >= o.takes;
  return {
    lessonId: o.label || 'technique',
    lessonVersion: 1,
    sessionId: o.sid && whole ? o.sid : techSessionId(course, o.lastAt),
    completedAt: new Date(o.lastAt).toISOString(),
    firstTry: tally.clean,
    total: tally.takes,
    xp: tally.xp,
    xpCounted: true,
    missed: [],
    items: [],
    ...(durationMs > 0 ? { durationMs } : {}),
    ...(course ? { course } : {}),
  } as LessonResult;
}
