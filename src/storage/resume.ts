// Saved places (playtesting, 0.35.2): the back button, a swipe back, a reload or closing the app used to throw a
// lesson away — Find my level included. After every answer the session is kept here, one slot per lesson / topic /
// level; opening the same thing again continues it, and the home screen offers the latest unfinished one.
import type { LessonDef } from '../engine/lesson';
import type { SessionState } from '../engine/session';
import { isUnitScoped, tickKey } from './testRows';
import { COURSE_IDS, coursePlacementSkills } from '../engine/courses';

const KEY = 'toneturn.resume.v2';
const OLD_PLACEMENT_KEY = 'toneturn.placement.resume.v1';
/** Older than this, a saved session starts over (levels may have moved on). */
const MAX_AGE_MS = 14 * 24 * 3600 * 1000;
/** At most this many unfinished sessions are kept (the oldest goes first). */
const MAX_SLOTS = 8;
export const PLACEMENT_KEY = 'placement';

export interface SavedSession {
  key: string;
  /** What it is, in the player's language, for the "continue" card. */
  title: string;
  /** Find my level's seed (its staircase regenerates from it). */
  seed?: number;
  lesson: LessonDef;
  records: SessionState['records'];
  index: number;
  xp: number;
  savedAt: string;
  /** TV §4.2.0: the session's id (a path step's `step-<mode>-…`, Find my level's `test-ear-c-…`), kept so a resumed
   *  session keeps its id and mode (LT §6.2). */
  sessionId?: string;
  /** Course separation (owner 2026-12-05): the course the session was played in; Today's "continue" card and the boot
   *  resume only offer a save of the active course. */
  course?: string;
}

// ------------------------------------------------------------------ course separation (owner 2026-12-05)

/** The course in play, set by App whenever the active course changes; saves are stamped with it. */
let courseInPlay: string | null = null;
export function setResumeCourse(course: string | null | undefined): void {
  courseInPlay = course ?? null;
}
/** The course a save key names (`taste:<c>`, `real:<c>`, `pathstep:<c>/…`, `workout:<day>:<c>`), else null. */
export function courseOfResumeKey(key: string): string | null {
  const m = /^(?:taste|real):([a-z]+)$/.exec(key) ?? /^pathstep:([a-z]+)\//.exec(key) ?? /^workout:\d{4}-\d{2}-\d{2}:([a-z]+)$/.exec(key);
  return m ? m[1] : null;
}
/** The course of a saved entry: its stamp, else what its key names, else (an old workout slot) its run's course; null
 *  = unknown — such an entry is shown in no course rather than in a wrong one. */
export function courseOfEntry(e: { key: string; course?: string; data?: unknown; lesson?: Pick<LessonDef, 'placementSkills'> }): string | null {
  if (e.course) return e.course;
  const k = courseOfResumeKey(e.key);
  if (k) return k;
  // an old Find my level save: the course whose own level test measures every skill it holds
  const ps = e.key === PLACEMENT_KEY ? e.lesson?.placementSkills : undefined;
  if (ps?.length) {
    const c = COURSE_IDS.find((x) => {
      const own = coursePlacementSkills(x, true);
      return !!own && ps.every((sk) => own.includes(sk));
    });
    if (c) return c;
  }
  if (e.key.startsWith('workout:') && e.data && typeof e.data === 'object') {
    const c = (e.data as { course?: unknown }).course;
    if (typeof c === 'string') return c;
  }
  return null;
}
/** The stamp for a new save: what the key names wins, then the caller's course, then the course in play. */
const stampOf = (key: string, course?: string | null): string | null => courseOfResumeKey(key) ?? course ?? courseInPlay;
/** A course filter: no course given = every entry (the stores' own unit tests); else only that course's entries. */
const ofCourse = (course: string | undefined) => (e: Parameters<typeof courseOfEntry>[0]) => course === undefined || courseOfEntry(e) === course;
// ------------------------------------------------------------------ path-step save keys (SPEC-LEVEL-TEST §6.2)

const MODE_RE = /:(step|probe|quick|pquick)$/;
/** A path step's save key, built from its tick key: a step session `pathstep:<tickKey>:<mode>`, the checkpoint (no
 *  mode) `pathstep:<tickKey>`; so a unit-scoped step's save names its course (`pathstep:keys/check:u3`). */
export const pathStepKey = (course: string, stepId: string, mode?: string): string => `pathstep:${tickKey(course, stepId)}${mode ? `:${mode}` : ''}`;
/** A `pathstep:` key → its course (null for a course-free catalogue id), step id and mode; null for any other key. */
export function parsePathStepKey(key: string): { course: string | null; stepId: string; mode: string | null } | null {
  if (!key.startsWith('pathstep:')) return null;
  let id = key.slice(9);
  const m = MODE_RE.exec(id);
  if (m) id = id.slice(0, -m[0].length);
  const c = /^([a-z]+)\/(.+)$/.exec(id);
  return { course: c ? c[1] : null, stepId: c ? c[2] : id, mode: m ? m[1] : null };
}
/** §6.2 / §12 step 6: an old unprefixed save of a unit-scoped step (`pathstep:check:u3`) is never read. */
const legacyUnitSave = (key: string): boolean => {
  const k = parsePathStepKey(key);
  return !!k && k.course === null && isUnitScoped(k.stepId);
};

/** Kept for the placement callers. */
export type SavedPlacement = SavedSession;

const ls = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};

function readAll(now = Date.now()): SavedSession[] {
  try {
    const list = JSON.parse(ls()?.getItem(KEY) ?? '[]') as SavedSession[];
    return (Array.isArray(list) ? list : []).filter(
      (v) => v?.lesson?.questions?.length && v.records?.length === v.lesson.questions.length && now - new Date(v.savedAt).getTime() <= MAX_AGE_MS && !legacyUnitSave(v.key),
    );
  } catch {
    return [];
  }
}
function writeAll(list: SavedSession[]) {
  try {
    ls()?.setItem(KEY, JSON.stringify(list.slice(0, MAX_SLOTS)));
  } catch {
    // Storage full: keep fewer.
    try {
      ls()?.setItem(KEY, JSON.stringify(list.slice(0, 2)));
    } catch {
      /* blocked: nothing to resume, no harm */
    }
  }
}

export function saveSession(key: string, title: string, s: SessionState, seed?: number, sessionId?: string, course?: string | null): void {
  // Nothing answered yet: nothing worth keeping.
  if (!s.records.some((r) => r.outcome !== 'pending' || r.attempts.length)) return;
  const c = stampOf(key, course);
  const v: SavedSession = { key, title, ...(seed !== undefined ? { seed } : {}), lesson: s.lesson, records: s.records, index: s.index, xp: s.xp, savedAt: new Date().toISOString(), ...(sessionId ? { sessionId } : {}), ...(c ? { course: c } : {}) };
  writeAll([v, ...readAll().filter((x) => x.key !== key)]);
}
export function loadSession(key: string, now = Date.now()): SavedSession | null {
  return readAll(now).find((x) => x.key === key) ?? null;
}
export function clearSession(key: string): void {
  writeAll(readAll().filter((x) => x.key !== key));
}
/** The most recent unfinished session other than these keys (for the home card), of this course when one is given. */
export function latestSession(except: string[] = [], course?: string): SavedSession | null {
  return readAll().find((x) => !except.includes(x.key) && ofCourse(course)(x)) ?? null;
}

// ---- Find my level (its own card) ----
export function savePlacement(seed: number, s: SessionState, title = 'Find my level'): void {
  saveSession(PLACEMENT_KEY, title, s, seed);
}
export function loadPlacement(now = Date.now()): SavedSession | null {
  migrateOld();
  const v = loadSession(PLACEMENT_KEY, now);
  return v && v.seed !== undefined ? v : null;
}
export const clearPlacement = () => clearSession(PLACEMENT_KEY);

/** 0.35.2 first stored the placement on its own key. */
function migrateOld() {
  try {
    const raw = ls()?.getItem(OLD_PLACEMENT_KEY);
    if (!raw) return;
    ls()?.removeItem(OLD_PLACEMENT_KEY);
    const v = JSON.parse(raw) as Omit<SavedSession, 'key' | 'title'>;
    if (v?.lesson?.questions?.length && !readAll().some((x) => x.key === PLACEMENT_KEY)) writeAll([{ ...v, key: PLACEMENT_KEY, title: 'Find my level' }, ...readAll()]);
  } catch {
    /* ignore */
  }
}

/** How far a session got: answered of all questions (placement: sections done of all). */
export function sessionProgressOf(v: SavedSession): { answered: number; total: number } {
  return { answered: v.records.filter((r) => r.outcome !== 'pending').length, total: v.lesson.questions.length };
}
export function placementProgressOf(v: SavedSession): { answered: number; sections: number; doneSections: number } {
  const answered = v.records.filter((r) => r.outcome !== 'pending').length;
  const sections = (v.lesson.placementSkills ?? []).filter((k) => !(v.lesson.placementSkipped ?? []).includes(k));
  const seen = new Set<string>();
  v.lesson.questions.forEach((q, i) => {
    const m = /^p:([a-z-]+):/.exec(q.id);
    if (m && v.records[i]?.outcome !== 'pending') seen.add(m[1]);
  });
  // The section in progress is not done yet.
  const cur = /^p:([a-z-]+):/.exec(v.lesson.questions[v.index]?.id ?? '')?.[1];
  const doneSections = [...seen].filter((k) => k !== cur && sections.includes(k as never)).length;
  return { answered, sections: sections.length, doneSections };
}

// ---- Other screens (daily challenge, duels, games, vocal levels, quick lessons): a small state per screen ----
const SLOTS_KEY = 'toneturn.slots.v1';
export interface Slot<T = unknown> {
  key: string;
  /** For the home card: what it is, and where to go to continue it. */
  title: string;
  route: string;
  /** "3 of 10". */
  done: number;
  total: number;
  data: T;
  savedAt: string;
  /** Course separation: the course the screen was used in (see SavedSession.course). */
  course?: string;
}
function readSlots(now = Date.now()): Slot[] {
  try {
    const list = JSON.parse(ls()?.getItem(SLOTS_KEY) ?? '[]') as Slot[];
    return (Array.isArray(list) ? list : []).filter((v) => v?.key && now - new Date(v.savedAt).getTime() <= MAX_AGE_MS);
  } catch {
    return [];
  }
}
function writeSlots(list: Slot[]) {
  try {
    ls()?.setItem(SLOTS_KEY, JSON.stringify(list.slice(0, MAX_SLOTS)));
  } catch {
    try {
      ls()?.setItem(SLOTS_KEY, JSON.stringify(list.slice(0, 2)));
    } catch {
      /* blocked */
    }
  }
}
export function saveSlot<T>(key: string, v: Omit<Slot<T>, 'key' | 'savedAt'>): void {
  const c = stampOf(key, v.course);
  writeSlots([{ ...v, key, savedAt: new Date().toISOString(), ...(c ? { course: c } : {}) } as Slot, ...readSlots().filter((x) => x.key !== key)]);
}
export function loadSlot<T>(key: string, now = Date.now()): Slot<T> | null {
  return (readSlots(now).find((x) => x.key === key) as Slot<T> | undefined) ?? null;
}
export function clearSlot(key: string): void {
  writeSlots(readSlots().filter((x) => x.key !== key));
}
/** The latest unfinished thing (lesson sessions and screens) for the home card — of this course only when one is given
 *  (owner 2026-12-05: a voice taste never offers itself on Piano's Today). */
export function latestAnything(except: string[] = [], course?: string): { kind: 'session'; v: SavedSession } | { kind: 'slot'; v: Slot } | null {
  const a = latestSession(except, course);
  const b = readSlots().find((x) => !except.includes(x.key) && !x.key.startsWith('mini:') && ofCourse(course)(x)) ?? null;
  if (!a && !b) return null;
  if (a && (!b || a.savedAt >= b.savedAt)) return { kind: 'session', v: a };
  return { kind: 'slot', v: b! };
}
