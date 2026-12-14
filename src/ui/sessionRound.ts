// The promotion round in every module (docs/SPEC-SKILLS-FIX.md §1.4, §1.5; chunk K7): the ONE wiring every session start
// goes through. A module asks `planRound(world, module)` at its start; a served round opens the session with its brief
// (Start / Later), its takes through the normal take screen (`roundRun.ts` steps), then the module continues. Pure
// except for the Later marks (local, never synced: `loadLater` / `addLater`).
//
//   • coach-picked modules (the workout, By key, By topic, licks, Encore, the path) open with the round (§1.5 rule 1);
//   • an assignment, a level test, a game, the piece coach's own run or a live Encore performance never does (rule 5):
//     the planner gets their precedence and serves nothing there;
//   • Later = that session's offer; it carries to the next session's start (rule 2, roundRun `sessionRoundsOf`);
//   • the end row only when the deferred area had no take this session (rule 3, `endRowOf`);
//   • Check now passes through the same gate (rule 7, `checkNow`): counts now and no take in the area this session, else
//     "Ready next session".

import type { CourseId } from '../engine/courses';
import type { ItemState } from '../engine/drills/types';
import type { RoundRecord } from '../engine/promotion';
import { courseTakeState, type AreaRow } from '../engine/progressView';
import { nextRound, roundQueue, servedTier, sessionStartOf, type RoundCand, type RoundCtx, type RoundPrecedence, type RoundRoute, type SessionRounds } from '../engine/roundPlan';
import { sessionRoundsOf, sessionsWithLater, type LaterMark } from '../engine/roundRun';

/** Every way a session starts. */
export type RoundModule = 'workout' | 'by-key' | 'by-topic' | 'licks' | 'encore' | 'path' | 'check-now' | 'end-row' | 'assignment' | 'level-test' | 'game' | 'piece-run' | 'encore-live';

/** §1.5 rule 1: the coach-picked modules — each opens its session with a served round. */
export const COACH_MODULES = ['workout', 'by-key', 'by-topic', 'licks', 'encore', 'path'] as const satisfies readonly RoundModule[];

/** §1.5 rule 5: what always comes first (no round opens there). */
export const MODULE_PRECEDENCE: Partial<Record<RoundModule, RoundPrecedence>> = { assignment: 'assignment', 'level-test': 'level-test', game: 'game', 'piece-run': 'piece-run', 'encore-live': 'encore-live' };

/** What the planner reads, as the App holds it. */
export interface RoundWorld {
  course: CourseId;
  /** The course's area rows (progressView `courseView(...).areas`). */
  rows: readonly AreaRow[];
  /** The course's round records (every area's `ax:<course>:log:round:<area>` row). */
  records: readonly RoundRecord[];
  items: Record<string, ItemState>;
  later: readonly LaterMark[];
  now: number;
  deviceId: string;
  route: RoundRoute;
  /** The session's planned length (minutes): a second round only from ROUND2_MIN. */
  minutes: number;
  /** Ids the session already spends (`da-warm`'s exercise, level, family): never a round item. */
  claimed?: ReadonlySet<string>;
  /** The learner's local day (the fresh round's passage seed: a reload the same day shows the same passage). */
  day?: string;
}

/** The planner's context and this session's rounds for one module start. */
export function roundSetup(w: RoundWorld, module: RoundModule, first?: RoundCtx['first']): { ctx: RoundCtx; session: SessionRounds } {
  const taken = courseTakeState(w.course, w.items);
  const areaLast = taken.areaLast;
  // a Later tap is session activity: "this session" includes a Later at its brief, before its first take
  const sessions = sessionsWithLater(taken.sessions, w.later, w.course);
  const start = sessionStartOf(sessions, w.now);
  const areaTakenThisSession = new Set([...areaLast].filter(([, at]) => at >= start).map(([a]) => a));
  const ctx: RoundCtx = { course: w.course, items: w.items as Record<string, ItemState>, sessions, now: w.now, route: w.route, deviceId: w.deviceId, claimed: w.claimed ?? new Set(), areaTakenThisSession, ...(first ? { first } : {}), ...(w.day ? { day: w.day } : {}) };
  const precedence = MODULE_PRECEDENCE[module] ?? null;
  const session = sessionRoundsOf({ course: w.course, records: w.records, later: w.later, sessions, now: w.now, minutes: w.minutes, ...(precedence ? { precedence } : {}) });
  return { ctx, session };
}

/** §1.5 rules 1, 4, 5: the round that opens this module's session, or null (the module starts as it always did). */
export function planRound(w: RoundWorld, module: RoundModule, first?: RoundCtx['first']): RoundCand | null {
  const { ctx, session } = roundSetup(w, module, first);
  return nextRound(w.rows, ctx, session);
}

/** The workout's round block (`da-round`): the round planned with the warm-up's material claimed, restricted to one area
 *  when the block names it (the block was planned earlier in the session). */
export function planBlockRound(w: RoundWorld, area?: string): RoundCand | null {
  const rows = area ? w.rows.filter((r) => r.area === area) : w.rows;
  const { ctx, session } = roundSetup(w, 'workout');
  return nextRound(rows, ctx, session);
}

/** §1.5 rule 3: the end-of-session row — an area put off (Later) this session, still served, with no take this session. */
export interface EndRow {
  area: string;
  t: number;
  minutes: number;
}
export function endRowOf(w: RoundWorld): EndRow | null {
  const { ctx, session } = roundSetup(w, 'end-row');
  for (const area of session.deferred) {
    if (ctx.areaTakenThisSession.has(area)) continue;
    if (session.records.some((r) => r.area === area)) continue;
    const row = w.rows.find((r) => r.area === area);
    const t = row ? servedTier(row) : null;
    if (row && t !== null) return { area, t, minutes: endRowRound(w, area)?.minutes ?? 3 };
  }
  return null;
}

/** The end row's Start: the deferred area's round (the Later mark is the offer it answers, never a new one). */
export function endRowRound(w: RoundWorld, area: string): RoundCand | null {
  const { ctx, session } = roundSetup(w, 'end-row');
  const row = w.rows.find((r) => r.area === area);
  if (!row || ctx.areaTakenThisSession.has(area)) return null;
  const deferred = new Set([...session.deferred].filter((a) => a !== area));
  return roundQueue([row], ctx, { ...session, deferred }, 1)[0] ?? null;
}

/** §1.5 rule 7: Check now through the same gate — counts now and no take in the area this session; else next session. */
export type CheckNow = { kind: 'round'; cand: RoundCand } | { kind: 'next-session' };
export function checkNow(w: RoundWorld, area: string): CheckNow {
  const { ctx, session } = roundSetup(w, 'check-now');
  const row = w.rows.find((r) => r.area === area);
  if (!row || servedTier(row) === null || ctx.areaTakenThisSession.has(area)) return { kind: 'next-session' };
  const cand = nextRound([row], ctx, session);
  return cand ? { kind: 'round', cand } : { kind: 'next-session' };
}

// ---------------------------------------------------------------------------------------------------------------------
// Later marks: local session state, never synced (§1.5 rule 2)

const LATER_KEY = 'toneturn.roundLater';
const LATER_KEEP_MS = 14 * 24 * 3600_000;
let MEM: LaterMark[] | null = null;

export function loadLater(now = Date.now()): LaterMark[] {
  if (!MEM) {
    try {
      const x = JSON.parse(localStorage.getItem(LATER_KEY) ?? '[]') as unknown;
      MEM = Array.isArray(x) ? (x as LaterMark[]).filter((m) => m && typeof m.area === 'string' && typeof m.at === 'number') : [];
    } catch {
      MEM = [];
    }
  }
  return MEM.filter((m) => now - m.at < LATER_KEEP_MS);
}

export function addLater(m: LaterMark): void {
  MEM = [...loadLater(m.at), m];
  try {
    localStorage.setItem(LATER_KEY, JSON.stringify(MEM));
  } catch {
    /* private mode: the memory copy holds for this visit */
  }
}

/** Tests: forget the memory copy. */
export function resetLaterForTests(): void {
  MEM = null;
}
