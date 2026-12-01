// The session state (SPEC-TEACHER-VIEW v32.4 §4.2.1, canonical): two objects, each meant for one ref. `activeRun` holds
// everything read only on its own take screen and ends by ONE route rule; `pendingResult` holds only results whose
// readers run on non-take routes and is never ended by a route change. This module is the engine half — pure and
// unit-testable without React: the route rule (`onRoute`), the default run, `endRun()`'s plan, `detachRun()`, the
// workout credit and the drills-game stars. App.tsx wires it to its refs (BUILD-TV-PHASE0: pass 2).

/** A take screen: a route whose takes form a run. */
export const TAKE_ROUTES = ['drills', 'songs', 'licks', 'transcribe-coach', 'encore'] as const;
export type TakeRoute = (typeof TAKE_ROUTES)[number];
/** Tools a run survives a detour to (App.tsx's `toolFrom` set, plus the mixer and sing-along). */
export const TOOL_ROUTES: ReadonlySet<string> = new Set(['tuner', 'metronome', 'drone', 'groove', 'slowdown', 'chordfinder', 'chordbuilder', 'vocal', 'learned', 'charts', 'mixer', 'singalong']);
export const isTakeRoute = (r: string | null | undefined): r is TakeRoute => !!r && (TAKE_ROUTES as readonly string[]).includes(r);

export type LicksSection = 'library' | 'mine' | 'challenges' | 'transcribe';

export interface RunTally {
  takes: number;
  clean: number;
  xp: number;
}
/** A drill-kind repertoire reference (today's `repOpen` of kind `drill`). */
export interface RunRep {
  course: string;
  id: string;
  after: string | null;
  at?: number;
}
export interface ActiveRun<Q = unknown, M = unknown, P = unknown> {
  /** The run's take screen. */
  origin: TakeRoute;
  /** The row's lesson id (`tech:<level>`, `checkpoint-tech`, `technique-assign`, `licks`, `transcribe`, `encore`, …). */
  label: string;
  tally: RunTally;
  drillFrom: string | null;
  chartQueue: Q | null;
  pathTech: P | null;
  /** The licks / transcription path step. */
  measuredStep: M | null;
  rep: RunRep | null;
  /** The path step the run serves (every start that opens a step sets it). */
  stepId: string | null;
  /** Ms; also the owner tag of the take-screen UI refs it set. */
  startedAt: number;
}
export interface PendingStep {
  id: string;
  kind: string;
  after: string | null;
}
export interface PendingResult<S extends PendingStep = PendingStep, C = unknown, R = unknown> {
  pendingStep: S | null;
  checkTech: C | null;
  /** Kind `session` / `chart` only (a drill reference lives in the run). */
  repOpen: R | null;
}

export const emptyTally = (): RunTally => ({ takes: 0, clean: 0, xp: 0 });

/** A new run (a session start: the caller ends the old run first). */
export function startRun<Q, M, P>(o: Partial<ActiveRun<Q, M, P>> & { origin: TakeRoute; label: string }, now: number = Date.now()): ActiveRun<Q, M, P> {
  return { tally: emptyTally(), drillFrom: null, chartQueue: null, pathTech: null, measuredStep: null, rep: null, stepId: null, startedAt: now, ...o };
}

/** The Licks label of a section: `mine` → `encore`, every other section `licks`. */
export function licksLabel(section: LicksSection | null | undefined): string {
  return section === 'mine' ? 'encore' : 'licks';
}

/** The default run a take screen creates when there is no run (label by route and section). */
export function defaultRunFor(route: string, section?: LicksSection | null, now: number = Date.now()): ActiveRun | null {
  switch (route) {
    case 'drills':
      return startRun({ origin: 'drills', label: 'technique' }, now);
    case 'songs':
      return startRun({ origin: 'songs', label: 'technique-songs' }, now);
    case 'licks':
      return startRun({ origin: 'licks', label: licksLabel(section) }, now);
    case 'transcribe-coach':
      return startRun({ origin: 'transcribe-coach', label: 'transcribe' }, now);
    // go('encore') sets licks / mine, so an Encore run is a `licks` run labelled `encore`
    case 'encore':
      return startRun({ origin: 'licks', label: 'encore' }, now);
    default:
      return null;
  }
}

/** Routes a run survives: its own take screen, every tool, and the paired `licks` ↔ `transcribe-coach` screens. */
export function allowed(run: Pick<ActiveRun, 'origin'>, next: string): boolean {
  if (next === run.origin || TOOL_ROUTES.has(next)) return true;
  return (run.origin === 'licks' && next === 'transcribe-coach') || (run.origin === 'transcribe-coach' && next === 'licks');
}

/** The row `endRun()` (or a paired move) writes for a run. */
export type RunRow = { kind: 'rep'; rep: RunRep; takes: number; clean: number; xp: number } | { kind: 'tech'; label: string; takes: number; clean: number; xp: number };

/**
 * The row a run's tally writes: iff `drillFrom === 'repertoire'` and a drill reference is set, the repertoire row for
 * that piece; otherwise `techResult(run.label)` — so a repertoire queue run without a reference still writes its row.
 * With 0 takes nothing is written (Licks `onUsed` XP with 0 takes is already in `openTakeXp`).
 */
export function runRow(run: Pick<ActiveRun, 'drillFrom' | 'rep' | 'label' | 'tally'>, takes = 0, clean = 0): RunRow | null {
  const t = Math.max(takes, run.tally.takes);
  const c = Math.max(clean, run.tally.clean);
  if (t <= 0) return null;
  if (run.drillFrom === 'repertoire' && run.rep) return { kind: 'rep', rep: run.rep, takes: t, clean: c, xp: run.tally.xp };
  return { kind: 'tech', label: run.label, takes: t, clean: c, xp: run.tally.xp };
}

/** Take-screen UI refs, each tagged with the `startedAt` of the run that set it (null owner: set with no run). */
export interface OwnedRef<T> {
  value: T;
  owner: number | null;
}

/** What `endRun()` does: the row to write, the pending step to drop (whatever its kind) and the owned refs to clear. */
export interface EndPlan {
  row: RunRow | null;
  dropStepId: string | null;
  clearRefs: string[];
  /** A run opened by the workout's runCurrent clears `workoutPending`. */
  clearWorkoutPending: boolean;
}
export function endRunPlan(run: ActiveRun | null, refs: Record<string, OwnedRef<unknown> | null> = {}, opts: { fromWorkout?: boolean } = {}): EndPlan {
  if (!run) return { row: null, dropStepId: null, clearRefs: [], clearWorkoutPending: false };
  const clearRefs = Object.entries(refs)
    .filter(([, r]) => r && r.owner === run.startedAt)
    .map(([k]) => k);
  return { row: runRow(run), dropStepId: run.stepId, clearRefs, clearWorkoutPending: !!opts.fromWorkout };
}

/** A ref set while no run exists is adopted by the default run created next (stepHome's lickOpen, repAction's piece). */
export function adoptRefs(run: ActiveRun, refs: Record<string, OwnedRef<unknown> | null>): Record<string, OwnedRef<unknown> | null> {
  const out: Record<string, OwnedRef<unknown> | null> = {};
  for (const [k, r] of Object.entries(refs)) out[k] = r && r.owner === null ? { ...r, owner: run.startedAt } : r;
  return out;
}

/** The decision of the route rule for one route change. */
export interface RouteDecision {
  /** End the current run (write its row, drop its fields) before anything else. */
  end: boolean;
  /** A paired Licks move: write the tally so far under the old label, then switch `origin` and `label`. */
  pairedMove: { origin: TakeRoute; label: string } | null;
  /** Create this default run (no run, and `next` is a take screen). */
  create: ActiveRun | null;
}

/**
 * `onRoute(prev, next)`: if there is a run and `next` is not allowed, `endRun()`; then, if `next` is a take screen and
 * there is no run, the default run. Idempotent: the same route again changes nothing. The paired `licks` ↔
 * `transcribe-coach` move keeps the run (and its measured step) and relabels it.
 */
export function onRoute(run: ActiveRun | null, prev: string | null, next: string, ctx: { section?: LicksSection | null; now?: number } = {}): RouteDecision {
  const now = ctx.now ?? Date.now();
  if (run && prev !== next && allowed(run, next) && next !== run.origin && isTakeRoute(next)) {
    // licks ↔ transcribe-coach (the Licks "Ear steps" tab)
    const label = next === 'transcribe-coach' ? 'transcribe' : licksLabel(ctx.section);
    return { end: false, pairedMove: { origin: next, label }, create: null };
  }
  const end = !!run && !allowed(run, next);
  const create = (!run || end) && isTakeRoute(next) ? defaultRunFor(next, ctx.section, now) : null;
  return { end, pairedMove: null, create };
}

/**
 * Licks' section switch (`onSection(prev, next)`): library ↔ Mine writes the tally so far under the old label and sets
 * the new one; a switch to or from Challenges keeps the label; a switch to or from `transcribe` is ignored here (the
 * route rule's paired move handles it, so the two listeners never double-fire). Null: no change.
 */
export function onLicksSection(run: ActiveRun | null, prev: LicksSection, next: LicksSection): { writeOld: boolean; label: string } | null {
  if (!run || run.origin !== 'licks' || prev === next) return null;
  if (prev === 'transcribe' || next === 'transcribe') return null;
  if (prev === 'challenges' || next === 'challenges') return null;
  const label = licksLabel(next);
  return label === run.label ? null : { writeOld: true, label };
}

/** The run after a paired move or a section switch: the tally starts over (its row was written), the rest stays. */
export function relabel(run: ActiveRun, origin: TakeRoute, label: string): ActiveRun {
  return { ...run, origin, label, tally: emptyTally() };
}

/**
 * `detachRun()`: an own exit takes the run and the pending step it serves without writing anything; the run ends and
 * the step leaves `pendingResult`, so the later `go()` finds nothing to end or write twice.
 */
export function detachRun<S extends PendingStep>(run: ActiveRun | null, pending: PendingResult<S>): { run: ActiveRun | null; step: S | null; pending: PendingResult<S> } {
  if (!run) return { run: null, step: null, pending };
  const step = run.stepId && pending.pendingStep?.id === run.stepId ? pending.pendingStep : null;
  return { run, step, pending: step ? { ...pending, pendingStep: null } : pending };
}

/** `endRun()` applied to the pending result: the run's step leaves it, whatever its kind. */
export function dropRunStep<S extends PendingStep>(pending: PendingResult<S>, stepId: string | null): PendingResult<S> {
  return stepId && pending.pendingStep?.id === stepId ? { ...pending, pendingStep: null } : pending;
}

/**
 * The pending step `notePathResult` (no step passed: Lesson and Vocal) may read: none while a run is live (the run's
 * own exit owns both credits), and never the live run's step.
 */
export function notePathResultStep<S extends PendingStep>(run: ActiveRun | null, pending: PendingResult<S>): S | null {
  if (run) return null;
  return pending.pendingStep;
}

/**
 * `creditWorkout(p, step, credited)`: the workout half of `notePathResult`, split out. It credits the block once, with
 * the step id only when `credited`, and never for the same row twice (`lastR.sessionId !== step.after`). A null step
 * credits with a null id. Returns the id to pass to `noteWorkoutResult`, or `undefined` for no credit.
 */
export function creditWorkout(lastSessionId: string | null | undefined, step: Pick<PendingStep, 'id' | 'after'> | null, credited: boolean): string | null | undefined {
  if (!lastSessionId) return undefined;
  if (step && lastSessionId === step.after) return undefined;
  return step && credited ? step.id : null;
}

/** A `drills` game step's stars from its takes (≥ 0.8 → 3, ≥ 0.5 → 2, ≥ 3 takes → 1), from the larger of the screen's
 *  and the run's counts (Drills Back after 4 takes records them). */
export function drillsGameStars(takes: number, clean: number, run?: Pick<ActiveRun, 'tally'> | null): 0 | 1 | 2 | 3 {
  const t = Math.max(takes, run?.tally.takes ?? 0);
  const c = Math.max(clean, run?.tally.clean ?? 0);
  if (t <= 0) return 0;
  const share = c / t;
  if (share >= 0.8) return 3;
  if (share >= 0.5) return 2;
  return t >= 3 ? 1 : 0;
}

/** Where an own exit goes: the workout run when the step was opened from a workout block, else the path. */
export function exitRoute(workoutPending: boolean): 'workoutrun' | 'path' {
  return workoutPending ? 'workoutrun' : 'path';
}
