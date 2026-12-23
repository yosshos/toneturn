// Where a drills session returns to when it ends or is left (owner 2026-12-22: opened in Drills › Harmony, it ended in
// Insights). ONE rule for every way a session is opened: back to the screen it was opened on — the same address and
// scroll place —, a session opened from inside another goes back to where that one was opened. Only the openers in PLAN
// end elsewhere, on the screen that carries their result. There is no default screen. Pure (App.tsx carries it out).

/** How a session was opened (App.tsx beginRun). */
export type DrillFrom = 'path' | 'workout' | 'test' | 'chart' | 'assign' | 'taste' | 'repertoire' | 'skillkey' | 'step' | 'check' | 'depth' | 'improv' | 'styletaste' | 'improvround';

/** The screen a session was opened on. */
export interface SessionOpener {
  route: string;
  /** The address then ('' = Today). */
  hash: string;
  /** How far down the page was. */
  y: number;
}

/** The openers whose result lives on a screen of its own: the path's closing sheet, the workout's run screen, Today's
 *  homework card (owner 2026-11-27), the course start's first win. */
const PLAN: Partial<Record<DrillFrom, string>> = { path: 'path', check: 'path', workout: 'workoutrun', assign: 'home', taste: 'home' };

/** Screens that only exist while something runs in them: nothing to return to. */
const GONE: ReadonlySet<string> = new Set(['lesson', 'game', 'duelplay', 'drills']);

export type DrillReturn = { to: 'route'; route: string } | { to: 'opener'; opener: SessionOpener };

/**
 * The screen after a session. `inWorkout`: a block of today's workout opened it (its run screen goes on). An opener that
 * no longer exists (a lesson's end) falls to Today; a session with no opener known was opened in Drills itself.
 */
export function drillReturn(from: DrillFrom, opener: SessionOpener | null | undefined, inWorkout = false): DrillReturn {
  if (inWorkout && (from === 'path' || from === 'check' || from === 'assign' || from === 'workout')) return { to: 'route', route: 'workoutrun' };
  const plan = PLAN[from];
  if (plan) return { to: 'route', route: plan };
  if (!opener || opener.route === 'drills') return { to: 'route', route: 'drills' };
  if (GONE.has(opener.route)) return { to: 'route', route: 'home' };
  return { to: 'opener', opener };
}

/** The opener of a session that starts now: the screen shown, or — inside a session's own screen — that session's opener. */
export function openerNow(route: string, hash: string, y: number, running: { opener?: SessionOpener | null } | null): SessionOpener {
  return route === 'drills' && running?.opener ? running.opener : { route, hash, y };
}

/** The sessions whose next screen IS their result (PLAN: the step's closing sheet, the homework card, the between-blocks
 *  card, the first win): no result page of their own before it, and the step or the homework is credited at once, whatever
 *  is tapped next. Every other list ends on its result page and is left by its button. */
export const endsOnItsOwn = (from: DrillFrom | null | undefined): boolean => !!from && !!PLAN[from];

/** The lists whose plan sets how often an exercise is played (a block's minutes, the first taste, a checkpoint at its
 *  tempo): a list of one there is not stretched (stepSession.ts soloAfterClean). */
export const planCounts = (from: DrillFrom | null | undefined): boolean => from === 'workout' || from === 'taste' || from === 'check';
