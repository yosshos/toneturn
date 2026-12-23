// SPEC-CROSS-MODULE-CREDIT §2.6: `recordTake`, the one entry point. Every module's take end builds a `TakeFact`
// (engine/dayCredit.ts) and calls this; nothing else adds minutes to a block of today's plan. The day's plan record and
// credit log live in one `ax:` row (`ax:all:dayc:<day>`), so they sync like every `ax:` row.
//
// The app registers a host (`setDayCreditHost`): the plan builder Today uses (so the first credit of the day builds the
// same plan from the state before the take) and the run cache's refresh. With no host (tests, a screen before the app
// mounted) takes are still logged, matched against the stored plan if there is one.

import { localDayOf } from '../engine/localDay';
import { addTake, creditDay, factKey, itemShape, lastSoundingAt, matchTake, planOf, usedOf, withPlan, type DayCreditDay, type DayPlan, type DayProgress, type OffLine, type PlanMatch, type TakeFact } from '../engine/dayCredit';
import { dayCreditRowId } from '../storage/axisRows';
import { onTakeEnd, type Progress, type TakeEnd } from '../storage/progress';
import { domainOf } from '../engine/rating';
import { voiceAxisOf } from '../engine/voiceTier';
import type { SkillId } from '../engine/lesson';
import { activeSince } from './activity';
import type { CourseId } from '../engine/courses';
import { axisDeviceId } from './axisWriters';
import { store } from './services';

export interface DayCreditHost {
  /** Today's plan of a course as Today shows it (null: no daily length or no plan in this course). */
  buildPlan(course: CourseId, day: string): DayPlan | null;
  /** After a take was logged: the progress after it (the run cache refreshes from it), the fact and its match. */
  onRecorded?(p: Progress, f: TakeFact, m: PlanMatch): void;
  /** The workout is booking the player's time itself right now (a live block, or a session it opened): a take inside it is
   *  the same time, never a second booking. */
  inRun?(): boolean;
  /** The active course (a game result carries none). */
  course(): CourseId;
  /** Whether a lesson id is a step of the current path unit (it fills the path block). */
  isPathStep?(lessonId: string): boolean;
  /** §4 "Go to D♭ major": opens the plan's target of an off-plan line (the item's page in that key, today's piece). */
  goTo?(l: OffLine): void;
  /** A daily goal is set (the off-plan note's audience, owner Q3 2026-12-14). */
  goalSet?(): boolean;
  /** The app's progress now (the resume rule reads the day records, §3). */
  progress?(): Pick<Progress, 'axisRows'>;
}
let host: DayCreditHost | null = null;
export const setDayCreditHost = (h: DayCreditHost | null): void => {
  host = h;
};

/** The day record as stored. */
export const dayCreditOf = (p: Pick<Progress, 'axisRows'> | null | undefined, day: string): DayCreditDay | undefined => {
  const r = p?.axisRows?.[dayCreditRowId(day)];
  return r?.kind === 'dayc' ? r.day : undefined;
};
/** §3 resume rule: the last sounding take on a course's instrument (or voice) in any module, today or yesterday (null:
 *  none, or no app host). The workout's warm-up after a break is measured from it, so outside practice keeps it warm. */
export const lastSoundingOf = (course: CourseId, now = Date.now()): number | null => {
  const p = host?.progress?.();
  return p ? lastSoundingAt([dayCreditOf(p, localDayOf(now)), dayCreditOf(p, localDayOf(now - 86400000))], course) : null;
};
/** Today's plan record of a course and its progress from the log. */
export function dayProgressOf(p: Pick<Progress, 'axisRows'> | null | undefined, course: CourseId, day: string): { plan: DayPlan; progress: DayProgress } | null {
  const d = dayCreditOf(p, day);
  const plan = planOf(d, course);
  return plan ? { plan, progress: creditDay(plan, d?.log ?? {}) } : null;
}

/** Writes a plan record (rev 0 when new; an edit keeps `created` and goes to rev + 1). */
export async function writeDayPlan(plan: Omit<DayPlan, 'created' | 'device' | 'rev'>, day: string, now = Date.now()): Promise<Progress> {
  // `updateProgress` marks a changed `ax:` row for the drill sync's push
  return store.updateProgress((p) => {
    const d = dayCreditOf(p, day);
    const cur = planOf(d, plan.course);
    if (cur && JSON.stringify(cur.blocks) === JSON.stringify(plan.blocks) && cur.total === plan.total) return p;
    const next: DayPlan = cur ? { ...plan, created: cur.created, device: cur.device, rev: cur.rev + 1 } : { ...plan, created: new Date(now).toISOString(), device: axisDeviceId(), rev: 0 };
    return { ...p, axisRows: { ...(p.axisRows ?? {}), [dayCreditRowId(day)]: { kind: 'dayc', day: withPlan(d, next) } } };
  });
}

/**
 * §2.6: one take, from any module. (1) today's plan of the take's course, built now with Today's builder if missing (from
 * the state before this take); (2) matched (`matchTake`, the room order from today's credit) and added to the log; (3)
 * the host refreshes the run cache; (4) the match goes back to the module for its session end (the off-plan note).
 */
export async function recordTake(f0: TakeFact, now = Date.now()): Promise<PlanMatch> {
  // played run 2026-12-23: a 2-minute Repertoire block was over after 78 s — the live clock and each piece take both booked it.
  // Inside the run the take is logged (what sounded, and when) with no minutes of its own; the run's facts name their block.
  const f: TakeFact = !f0.block && f0.module !== 'workout' && host?.inRun?.() ? { ...f0, activeMs: 0 } : f0;
  const day = localDayOf(now);
  let m: PlanMatch = { kind: 'off', reason: 'none', planTarget: { kind: 'none' } };
  // one section: two takes in flight never lose each other
  const p = await store.updateProgress((p0) => {
    const d0 = dayCreditOf(p0, day) ?? { log: {} };
    let plan = planOf(d0, f.course);
    let d1: DayCreditDay = d0;
    if (!plan && host) {
      const built = host.buildPlan(f.course, day);
      if (built) {
        plan = built;
        d1 = withPlan(d0, built);
      }
    }
    if (plan) m = f.block ? { kind: 'block', blockKey: f.block } : matchTake(plan, f, usedOf(creditDay(plan, d1.log)));
    const d2 = addTake(d1, axisDeviceId(), f, m, now);
    return { ...p0, axisRows: { ...(p0.axisRows ?? {}), [dayCreditRowId(day)]: { kind: 'dayc', day: d2 } } };
  });
  if (m.kind === 'off' && m.reason !== 'none' && m.reason !== 'game-only' && m.reason !== 'other-course') noteOff(f, m);
  try {
    host?.onRecorded?.(p, f, m);
  } catch {
    /* the cache refresh never breaks a take */
  }
  return m;
}

/** The sittings' ids: one per module session (a reload that resumes it keeps it). */
const SITTINGS = new Map<string, string>();
export const sittingOf = (module: string, key = ''): string => {
  const k = `${module}|${key}`;
  let s = SITTINGS.get(k);
  if (!s) SITTINGS.set(k, (s = `${module}:${Date.now().toString(36)}`));
  return s;
};
/** A new session of a module (its next take starts a new sitting). */
export const endSitting = (module: string): void => {
  for (const k of [...SITTINGS.keys()]) if (k.startsWith(`${module}|`)) SITTINGS.delete(k);
};

// ---------------------------------------------------------------- the off-plan note of a session (§4)

/** Off-plan time per sitting this app run, grouped by what was played and why (once per reason per sitting). */
const OFF = new Map<string, Map<string, OffLine>>();
const offListeners = new Set<() => void>();
function noteOff(f: TakeFact, m: Extract<PlanMatch, { kind: 'off' }>): void {
  const g = OFF.get(f.sitting) ?? new Map<string, OffLine>();
  const k = `${m.reason}|${f.item ? itemShape(f.item) + '|' + f.item.split(':')[2] : factKey(f)}`;
  const cur = g.get(k);
  const { activeMs: _a, soundingMs: _s, expectedMs: _e, sitting: _t, ...keep } = f;
  g.set(k, { reason: m.reason, planTarget: m.planTarget, ms: (cur?.ms ?? 0) + Math.max(f.activeMs, f.soundingMs), f: cur?.f ?? keep });
  OFF.set(f.sitting, g);
  for (const l of offListeners) l();
}
/** The off-plan lines of a module's current sitting (one per reason and target). */
export const sessionOffLines = (module: string): OffLine[] => {
  const s = [...SITTINGS.entries()].filter(([k]) => k.startsWith(`${module}|`)).map(([, v]) => v);
  return s.flatMap((id) => [...(OFF.get(id)?.values() ?? [])]);
};
export const onOffLines = (f: () => void): (() => void) => {
  offListeners.add(f);
  return () => void offListeners.delete(f);
};
/** §4: the note's one action, when the app can open the target. */
export const goToOf = (): ((l: OffLine) => void) | undefined => (host?.goTo ? (l) => host?.goTo?.(l) : undefined);

/**
 * §2.3: one piece-coach take as a fact (the coach's run clock is its active time; its own expected length is the
 * passage's beats at its tempo, so a seam or a burst is judged against itself; an untimed pass has none).
 */
export function pieceTakeFact(o: { course: CourseId; piece: string; activeMs: number; durMs: number; expectedMs?: number }): TakeFact {
  return { course: o.course, module: 'piece', sitting: sittingOf('piece', o.piece), piece: o.piece, activeMs: Math.max(o.activeMs, o.durMs), soundingMs: o.durMs, ...(o.expectedMs ? { expectedMs: o.expectedMs } : {}) };
}

/** Whether the off-plan note shows (a daily goal set). */
export const noteAudience = (): boolean => !!host?.goalSet?.();
/** Whether the learner has a daily goal set (the note's audience, owner Q3 2026-12-14). */
export const goalIsSet = (s: { dailyMinutes?: number }): boolean => typeof s.dailyMinutes === 'number' && s.dailyMinutes > 0;

// ---------------------------------------------------------------- the shared take ends (§2.3)

/** Active time of a take end with no clock of its own: since the module's last take end (at most 10 min back). */
const lastEnd = new Map<string, number>();
const activeFor = (module: string, now: number): number => {
  const t0 = Math.max(lastEnd.get(module) ?? 0, now - 10 * 60000);
  lastEnd.set(module, now);
  try {
    return activeSince(t0, now);
  } catch {
    return 0;
  }
};

/** §2.3: a voice session's level as the fact's `vocal` (level ref and its area; the warm-up sings Range items). */
export const vocalOf = (level: number | 'warmup' | undefined): NonNullable<TakeFact['vocal']> => {
  if (level === 'warmup') return { axis: 'range' };
  const axis = typeof level === 'number' ? voiceAxisOf(level) : undefined;
  return typeof level === 'number' ? { ...(axis ? { axis } : {}), ref: level } : {};
};
/** §2.3: a store writer's take end as a fact (null: not practice toward a plan — the off-app log, a tool). */
export function factOfTakeEnd(e: TakeEnd, h: Pick<DayCreditHost, 'course' | 'isPathStep'>, now = Date.now()): TakeFact | null {
  if (e.kind === 'game') {
    if (e.tool) return null;
    const ms = typeof e.detail.ms === 'number' ? e.detail.ms : activeFor('game', now);
    return { course: h.course(), module: 'game', sitting: sittingOf('game', e.game), game: e.game, activeMs: ms, soundingMs: ms };
  }
  const r = e.r;
  const course = (r.course ?? h.course()) as CourseId;
  const ms = r.durationMs ?? activeFor(e.kind, now);
  // the level sung names the voice block it fills: its area (axis) and its ref; the warm-up is the Range area
  if (e.kind === 'vocal') return { course, module: 'voice', sitting: sittingOf('voice', course), vocal: vocalOf(e.level), activeMs: ms, soundingMs: ms };
  // the piece coach credits each take itself (`pieceTakeFact`), so its booked session minutes (`log:piece`) are not a
  // second fact; the other `log:` rows are the off-app practice log
  if (r.lessonId.startsWith('log:')) return null;
  const skill = r.items?.find((x) => x.skill)?.skill as SkillId | undefined;
  const path = h.isPathStep?.(r.lessonId) ? { path: r.lessonId } : {};
  // the review session (the mistakes block's frozen item, §2.5) names itself
  const review = r.lessonId === 'review' ? { item: 'review' } : {};
  return { course, module: path.path ? 'path' : 'ear', sitting: sittingOf('ear', course), ...review, ...(skill ? { skill, area: domainOf(skill) } : {}), ...path, activeMs: ms, soundingMs: ms };
}
onTakeEnd((e) => {
  const f = host ? factOfTakeEnd(e, host) : null;
  if (f) void recordTake(f).catch(() => {});
});
