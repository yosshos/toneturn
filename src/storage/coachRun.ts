// Practice resumes where it stopped (owner 2026-11-25: "a player can stop in the middle and the system continues the same
// day from where they stopped"). Every continuous run — a family's coach, a key session, today's technique, a block of the
// daily session — keeps its coach state here after each take (and when the screen closes): the ladder it walks (the
// family as it was built, so a ladder rebuilt from newer items can't shift its steps), the coach's state (step, stage,
// tempo, note value, passed stages, the closing), the session's XP, takes and new bests. Opening the same run again the
// same day continues it; a run from another day is dropped (the stages passed stay on their items, per key). A list run
// (a level, an item and its keys) keeps its place in the list the same way.
// Owner 2026-12-14: how long a run may be resumed is a per-module policy (RESUME_POLICY): Drills / By key / By topic end with
// their session (2 h after the last take), the daily workout keeps its runs all day and warms up first after a break.
import type { FamilyDef } from '../engine/drills/generate';
import { coachFamOf, coachTake, shiftedBy, type CoachState } from '../engine/drills/coach';
import { dropPendingChallenge } from '../engine/drills/keyCoach';
import { specDrills } from '../engine/drills/plan';
import type { DrillSettings, ItemState } from '../engine/drills/types';
import { APP_VERSION } from '../version';
import { isCold } from '../engine/measureSession';

const KEY = 'toneturn.coachRun.v1';
const QKEY = 'toneturn.queueRun.v1';
/** At most this many runs are kept (the oldest goes first). */
const MAX_RUNS = 6;
const MAX_QUEUES = 12;

/** The run key of today's technique run (Drills.tsx `rk`) for an instrument (the matrix instruments only). */
export const todayRunKey = (inst: string | null): string => `today:${String(inst)}`;

export interface CoachSave {
  /** Which run: `fam:<inst>:<family>`, `key:<inst>:<group>:<root>`, `today:<inst>`, `block:<session>:<block>`,
   *  `assign:<assignment>` (a teacher's drill homework). */
  key: string;
  /** The local day it belongs to ('YYYY-MM-DD'). */
  day: string;
  /** When it was saved (ms): the time away is not counted against the session's length. */
  savedAt: number;
  /** When its last take was played (ms): the break that ends a session counts from it (a save on leaving, long after the last
   *  take, must not keep a session alive). Older saves: `savedAt`. */
  lastTakeAt?: number;
  /** The app version that saved it: after an update (its ladders may have changed) a run is not continued. */
  ver?: string;
  fam: FamilyDef;
  state: CoachState;
  xp: number;
  takes: number;
  clean: number;
  bests: { title: string; bpm: number; unit: string }[];
  /** SPEC-PRACTICE-INTELLIGENCE P1: the session's take traces so far (its end line pools them; never lost on a reload). */
  traces?: import('../engine/drills/tendency').TakeTrace[];
  /** S-151: the session's takes for the end-of-session summary (engine/drills/sessionEnd.ts; never lost on a reload). */
  sum?: import('../engine/drills/sessionEnd').DrillSumTake[];
}

/**
 * Owner 2026-12-14: how long a saved run may be resumed. Every resumable run key kind picks one here (a new module must —
 * tests/coachRun.test.ts sweeps the keys the app builds):
 * - 'session': Drills, By key, By topic, a teacher's homework, a list run — it ends with its session. A run whose last take
 *   is >= COLD_GAP_H (2 h) back is gone; the next opening is a fresh session. A shorter break still offers Continue.
 * - 'day': the daily workout's runs — resumable the whole local day. After a cold break the resumed run opens with a short
 *   warm-up (resumedState `warmUp`), then goes on where it stopped.
 * A key shared by Practice and the workout (`key:`, `fam:`) is a 'session' run in Practice; the workout opens it `as: 'day'`.
 */
export type ResumePolicy = 'session' | 'day';
export const RESUME_POLICY: Record<string, ResumePolicy> = {
  fam: 'session', // By topic / a family's coach
  key: 'session', // By key
  assign: 'session', // a teacher's drill homework
  q: 'session', // a list run (a level, an item and its keys)
  today: 'day', // today's technique: the workout's technique block
  block: 'day', // a workout block's own coach run
  qb: 'day', // a workout block's list run
};
/** The policy of a run key (its kind is the part before the first colon); a key of no known kind is a session run. */
export const resumePolicyOf = (key: string): ResumePolicy => RESUME_POLICY[key.split(':')[0]] ?? 'session';
/** How a caller opens a run: the daily workout opens its runs `as: 'day'` whatever the key's own kind. */
export interface OpenAs {
  as?: ResumePolicy;
}
/** Is a run whose last take was at `lastTakeAt` still resumable at `now` under this policy? (Another day is the day check's.) */
export const resumable = (lastTakeAt: number | undefined, policy: ResumePolicy, now: number): boolean =>
  policy === 'day' || lastTakeAt === undefined || !isCold(lastTakeAt, now);

const ls = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};

/** The local day ('YYYY-MM-DD'). */
export const localDayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function readRuns(day: string): CoachSave[] {
  try {
    const list = JSON.parse(ls()?.getItem(KEY) ?? '[]') as CoachSave[];
    return (Array.isArray(list) ? list : []).filter((v) => v && typeof v.key === 'string' && v.day === day && v.ver === APP_VERSION && v.fam?.levels?.length && v.state && Array.isArray(v.state.steps));
  } catch {
    return [];
  }
}
function writeRuns(list: CoachSave[]): void {
  try {
    ls()?.setItem(KEY, JSON.stringify(list.slice(0, MAX_RUNS)));
  } catch {
    // storage full: keep the newest only
    try {
      ls()?.setItem(KEY, JSON.stringify(list.slice(0, 1)));
    } catch {
      /* blocked: nothing to resume, no harm */
    }
  }
}

/** Keep a run (merge-safe: read, replace this key, write; other days drop out). */
export function saveCoachRun(v: Omit<CoachSave, 'savedAt' | 'ver'>, now = Date.now()): void {
  writeRuns([{ ...v, lastTakeAt: v.lastTakeAt ?? now, savedAt: now, ver: APP_VERSION }, ...readRuns(v.day).filter((x) => x.key !== v.key)]);
}
/** The time of a saved run's last take. */
export const lastTakeOf = (v: Pick<CoachSave, 'savedAt' | 'lastTakeAt'>): number => v.lastTakeAt ?? v.savedAt;
/**
 * Today's saved run of this key, or null (another day's never comes back). A 'session' run (resumePolicyOf, or `opts.as`)
 * whose last take is a cold break (>= COLD_GAP_H) back is over: null, the next opening is a fresh session.
 */
export function loadCoachRun(key: string, day = localDayOf(), now = Date.now(), opts: OpenAs = {}): CoachSave | null {
  const v = readRuns(day).find((x) => x.key === key);
  return v && resumable(lastTakeOf(v), opts.as ?? resumePolicyOf(key), now) ? v : null;
}
/** Owner rule (never lose progress): a teacher's drill homework opened again from Home continues where it stopped — its
 *  run is kept under the assignment's own key (it used to start a fresh coach from the first stage every time). */
export const assignRunKey = (assignmentId: string): string => `assign:${assignmentId}`;
export const hasCoachRun = (key: string, day = localDayOf(), now = Date.now(), opts: OpenAs = {}): boolean => !!loadCoachRun(key, day, now, opts);
export function clearCoachRun(key: string, day = localDayOf()): void {
  const all = readRuns(day);
  if (all.some((x) => x.key === key)) writeRuns(all.filter((x) => x.key !== key));
}

/**
 * The coach state to continue with: the session's clocks moved on by the time away (its length, the visit's budget and
 * the closing count the time played, not the pause). Only `startedAt` and the visit's start move: item-time comparisons
 * (is a finishing tempo from an earlier session) read `sessionStartOf`, the real start, never the moved clock. A copy —
 * the saved one is left as it is.
 * `warmUp` (the daily workout's runs, owner 2026-12-14): after a cold break since the last take the state is armed with the
 * one declared warm-up (coach.ts resumeWarm) before the take the run was about to ask for. The break is measured from
 * the later of the run's own last take and `lastSounding`, the last sounding take on the course's instrument in any
 * module (SPEC-CROSS-MODULE-CREDIT §3: 20 min of Drills just now means no warm-up; a tap-answer game does not count).
 */
export function resumedState(v: CoachSave, now = Date.now(), opts: { warmUp?: boolean; lastSounding?: number | null } = {}): CoachState {
  const away = Math.max(0, now - v.savedAt);
  // the clock moves on (budgets count the time played) but the session's real start stays knowable: sessionStartOf
  const s0 = shiftedBy(JSON.parse(JSON.stringify(v.state)) as CoachState, away);
  // (something else was played since the run's last take: a challenge still waiting is let go, SPEC-PRACTICE-LOOP I18)
  const s = (opts.lastSounding ?? 0) > lastTakeOf(v) + 1000 ? dropPendingChallenge(s0) : s0;
  if (opts.warmUp && isCold(Math.max(lastTakeOf(v), opts.lastSounding ?? 0), now) && v.takes > 0) s.resumeWarm = {};
  return s;
}

/** Can this saved run still be played (every level of its ladder builds, and the take it asks for)? A run saved before a
 *  content change may not: it is dropped and a fresh session starts — never a blank screen. */
export function coachRunPlayable(v: CoachSave, items: Record<string, ItemState>, order: DrillSettings['keyOrder']): boolean {
  try {
    // PM §15 C23: a run redirected to another family keeps that ladder in its state (`via`); the way back is the screen's
    const lad = coachFamOf(v.fam, v.state);
    const ids = new Set(lad.levels.map((l) => l.id));
    if (!v.state.steps.every((id) => ids.has(id))) return false;
    for (const l of lad.levels) l.specs.forEach((_, k) => specDrills(l, k, order));
    const t = coachTake(v.fam, resumedState(v), items, order);
    return !!t?.drill?.notes;
  } catch {
    return false;
  }
}

// ---- list runs (a level, an item and its keys): the place in the list ----
interface QueueSave {
  key: string;
  day: string;
  i: number;
  /** When the place was last moved (ms): a 'session' list run ends with its session, as a coach run does. */
  at?: number;
  /** The list itself (its items): a list rebuilt differently later can't move the place, and a block's list comes back as it was. */
  ids?: string[];
}
function readQueues(day: string): QueueSave[] {
  try {
    const list = JSON.parse(ls()?.getItem(QKEY) ?? '[]') as QueueSave[];
    return (Array.isArray(list) ? list : []).filter((v) => v && typeof v.key === 'string' && v.day === day && Number.isInteger(v.i) && v.i >= 0);
  } catch {
    return [];
  }
}
function writeQueues(list: QueueSave[]): void {
  try {
    ls()?.setItem(QKEY, JSON.stringify(list.slice(0, MAX_QUEUES)));
  } catch {
    /* blocked */
  }
}
/** A list run's key: the instrument and its items (the same list opened again is the same run). */
export function queueRunKey(inst: string, itemIds: string[]): string {
  let h = 0;
  const s = itemIds.join('|');
  for (let k = 0; k < s.length; k++) h = (Math.imul(h, 31) + s.charCodeAt(k)) | 0;
  return `q:${inst}:${itemIds.length}:${(h >>> 0).toString(36)}`;
}
export function saveQueueAt(key: string, i: number, day = localDayOf(), ids?: string[], now = Date.now()): void {
  writeQueues([{ key, day, i, at: now, ...(ids ? { ids } : {}) }, ...readQueues(day).filter((x) => x.key !== key)]);
}
const queueOf = (key: string, day: string, now: number, opts: OpenAs): QueueSave | undefined => {
  const v = readQueues(day).find((x) => x.key === key);
  return v && resumable(v.at, opts.as ?? resumePolicyOf(key), now) ? v : undefined;
};
/** Today's place in this list — only for the same list (when `ids` are given and the save holds its list). */
export function loadQueueAt(key: string, day = localDayOf(), ids?: string[], now = Date.now(), opts: OpenAs = {}): number | null {
  const v = queueOf(key, day, now, opts);
  if (!v) return null;
  if (ids && v.ids && (v.ids.length !== ids.length || v.ids.some((x, k) => x !== ids[k]))) return null;
  return v.i;
}
/** Today's saved list of a block (its items, in order), or null. */
export function loadQueueIds(key: string, day = localDayOf(), now = Date.now(), opts: OpenAs = {}): string[] | null {
  return queueOf(key, day, now, opts)?.ids ?? null;
}
export function clearQueueAt(key: string, day = localDayOf()): void {
  const all = readQueues(day);
  if (all.some((x) => x.key === key)) writeQueues(all.filter((x) => x.key !== key));
}

// ---- the run that was open on the technique screen (a reload lands back on it) ----
const OPEN_KEY = 'toneturn.drillsOpen.v1';
/** Owner 2026-12-10 (jump between axes): the session a run was jumped to from — its run key (saved where it stopped),
 *  whether it is a key session, and the chip's words ("Back to G major session" / "Back to Scales"). */
export interface RunBack {
  rk: string;
  ladder?: boolean;
  label: { en: string; he: string };
}

export interface OpenRun {
  key: string;
  day: string;
  ladder?: boolean;
  /** The session this run was jumped to from: after a reload its "Back to …" chip still resumes it. */
  back?: RunBack;
  /** By topic opened from a key session: the key it starts in. */
  startKey?: number;
  /** Opened on a named step (stepSession.ts): the step and its exercise it starts on. */
  startStep?: string;
  startSpec?: number;
  /** A run of today's session (a block, today's technique): it reopens through the session, not on its own. */
  session?: boolean;
  /** Where Back goes after the reload: the key page it was opened from (its root). */
  backKey?: number;
  /** Today's technique opened from the technique screen (not from the session): it reopens there. */
  today?: boolean;
}
export function saveOpenRun(v: Omit<OpenRun, 'day'>, day = localDayOf()): void {
  try {
    ls()?.setItem(OPEN_KEY, JSON.stringify({ ...v, day }));
  } catch {
    /* blocked */
  }
}
export function loadOpenRun(day = localDayOf()): OpenRun | null {
  try {
    const v = JSON.parse(ls()?.getItem(OPEN_KEY) ?? 'null') as OpenRun | null;
    return v && v.day === day && typeof v.key === 'string' ? v : null;
  } catch {
    return null;
  }
}
export function clearOpenRun(): void {
  try {
    ls()?.removeItem(OPEN_KEY);
  } catch {
    /* blocked */
  }
}

/** The stores a fresh start clears (freshStart.ts). */
export const COACH_RUN_KEYS = [KEY, QKEY, OPEN_KEY] as const;
