// SPEC-CROSS-MODULE-CREDIT §2.6: `recordTake`, the one entry point. Every module's take end builds a `TakeFact`
// (engine/dayCredit.ts) and calls this; nothing else adds minutes to a block of today's plan. The day's plan record and
// credit log live in one `ax:` row (`ax:all:dayc:<day>`), so they sync like every `ax:` row.
//
// The app registers a host (`setDayCreditHost`): the plan builder Today uses (so the first credit of the day builds the
// same plan from the state before the take) and the run cache's refresh. With no host (tests, a screen before the app
// mounted) takes are still logged, matched against the stored plan if there is one.

import { localDayOf } from '../engine/localDay';
import { addTake, creditDay, matchTake, planOf, usedOf, withPlan, type DayCreditDay, type DayPlan, type DayProgress, type PlanMatch, type TakeFact } from '../engine/dayCredit';
import { dayCreditRowId } from '../storage/axisRows';
import type { Progress } from '../storage/progress';
import type { CourseId } from '../engine/courses';
import { axisDeviceId } from './axisWriters';
import { store } from './services';

export interface DayCreditHost {
  /** Today's plan of a course as Today shows it (null: no daily length or no plan in this course). */
  buildPlan(course: CourseId, day: string): DayPlan | null;
  /** After a take was logged: the progress after it (the run cache refreshes from it), the fact and its match. */
  onRecorded?(p: Progress, f: TakeFact, m: PlanMatch): void;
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
export async function recordTake(f: TakeFact, now = Date.now()): Promise<PlanMatch> {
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
export const endSitting = (module: string, key = ''): void => {
  SITTINGS.delete(`${module}|${key}`);
};
