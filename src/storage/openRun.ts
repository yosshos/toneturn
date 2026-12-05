// The open technique run on this device (2026-12-05, owner: "Progress does not show my practice from the last days";
// memory: never lose progress). A run's row (TV §4.2.1: one result per technique session — the streak, the minutes,
// Progress' history, the teacher) was written only when the run ended inside the app (a route change, Back, the queue's
// end). The run lived in memory, so closing the app, a reload or an update in the middle of a drills session lost the
// row: the owner's By key / By topic sessions of 2026-12-03 and 2026-12-05 synced their takes and no row.
//
// Now the run's tally is kept here after every take, cleared when the app writes its row, and a run still open at the
// next start is written then (dated at its last take). Several tabs: a run is consumed only when its last take is older
// than ORPHAN_MS, and the tally a recovery wrote is remembered by run id, so a still-live tab later writes only the takes
// after it. Pure helpers over a Storage (localStorage in the app).

import { normCourse } from '../engine/courses';
import { techSessionId } from '../engine/sessionIds';
import type { LessonResult } from './progress';

export interface OpenRun {
  v: 1;
  /** The run's id (its start time and a random tag). */
  id: string;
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

/** After every counted take: the run's tally so far. */
export function noteOpenRun(r: Omit<OpenRun, 'v'>, s: Store | null = ls()): void {
  try {
    if (r.takes > 0) s?.setItem(OPEN_RUN_KEY, JSON.stringify({ v: 1, ...r }));
  } catch {
    /* storage full or private mode: the run lives for this session only */
  }
}

/** The app writes the run's row (or the run ended with nothing to write): forget it. */
export function clearOpenRun(id?: string | null, s: Store | null = ls()): void {
  const cur = read<OpenRun>(s, OPEN_RUN_KEY);
  if (!cur || !id || cur.id === id) {
    try {
      s?.removeItem(OPEN_RUN_KEY);
    } catch {
      /* ignore */
    }
  }
}

/** At start: the run a closed app left open (its last take older than ORPHAN_MS), consumed; null when none. */
export function takeOrphanRun(now: number = Date.now(), s: Store | null = ls()): OpenRun | null {
  const r = read<OpenRun>(s, OPEN_RUN_KEY);
  if (!r || r.v !== 1 || typeof r.id !== 'string' || !(r.takes > 0) || !Number.isFinite(r.lastAt)) return null;
  if (now - r.lastAt < ORPHAN_MS) return null;
  try {
    s?.removeItem(OPEN_RUN_KEY);
    const done = read<Record<string, Tally>>(s, DONE_KEY) ?? {};
    done[r.id] = { takes: r.takes, clean: r.clean, xp: r.xp };
    // keep the last few recovered runs only
    const keep = Object.fromEntries(Object.entries(done).slice(-8));
    s?.setItem(DONE_KEY, JSON.stringify(keep));
  } catch {
    /* ignore */
  }
  return r;
}

/** A live run writing its row: the part a recovery (another tab's start) has not written already. */
export function remainingTally(id: string | null | undefined, t: Tally, s: Store | null = ls()): Tally {
  if (!id) return t;
  const done = read<Record<string, Tally>>(s, DONE_KEY)?.[id];
  if (!done) return t;
  return { takes: Math.max(0, t.takes - done.takes), clean: Math.max(0, t.clean - done.clean), xp: Math.max(0, t.xp - done.xp) };
}

/** The row a recovered run writes (TV §4.2.1's technique row): dated at its last take, its takes' measured time as the
 *  duration, its XP already counted take by take (`xpCounted`: the row takes it out of `openTakeXp`, never twice). */
export function orphanRow(o: OpenRun, durationMs: number): LessonResult {
  const course = normCourse(o.course);
  return {
    lessonId: o.label || 'technique',
    lessonVersion: 1,
    sessionId: techSessionId(course, o.lastAt),
    completedAt: new Date(o.lastAt).toISOString(),
    firstTry: o.clean,
    total: o.takes,
    xp: o.xp,
    xpCounted: true,
    missed: [],
    items: [],
    ...(durationMs > 0 ? { durationMs } : {}),
    ...(course ? { course } : {}),
  } as LessonResult;
}
