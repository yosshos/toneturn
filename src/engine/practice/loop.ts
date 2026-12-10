// SPEC-PRACTICE-LOOP §1.2 / §1.4 / §2.2 (P6): the one practice loop's vocabulary — the states a session is in, the roles a
// take is asked for, and the named branches of the two decision moments. Every module keeps its own scheduler (the piece's
// bps.ts, the drills' keyCoach / coach, the list ladders) but names its decision in these words, so the sweep checks one
// priority order over every module (I14) and the screen's lines read one state. Labels only: nothing here decides.

/** The state a session is in (§1.2). A pure function of the stored plan plus the queue — never a stored field. */
export type LoopState = 'meet' | 'new' | 'even' | 'spot' | 'join' | 'run' | 'challenge' | 'review' | 'done';

/** Why a take is asked: the role sets its success aim (§3.2). */
export type LoopRole = 'climb' | 'safe' | 'run-rung' | 'challenge' | 'challenge-run' | 'cold' | 'warm' | 'untimed';

/**
 * The branches of the two decision moments (§1.4), in their priority order. After a take (`record`): A1 the challenge's
 * own outcome, A2 the miss rules on the visit, A3 the visit's end (and the run cadence), A4 a challenge episode queued,
 * A5 the opening. Before a take (`next`): N1 the queue, N2 the session's end, N3 a new visit, N4 an owed untimed pass,
 * N5 the climb, N6 review and done. `N0` (not in §1.4's list, before N1 in the code): the learner's own choice of bars
 * ("Practise these bars", P5) — it empties the queue, so it never overtakes a queued take.
 */
export type LoopBranch = 'A1' | 'A2' | 'A3' | 'A4' | 'A5' | 'N0' | 'N1' | 'N2' | 'N3' | 'N4' | 'N5' | 'N6';

/** The order of §1.4: within each moment, an earlier branch fires before a later one when both apply. */
export const BRANCH_ORDER: Record<'record' | 'next', readonly LoopBranch[]> = {
  record: ['A1', 'A2', 'A3', 'A4', 'A5'],
  next: ['N0', 'N1', 'N2', 'N3', 'N4', 'N5', 'N6'],
};

/** One decision of a module's scheduler, named: the state it leaves the session in, the take's role, the branch that
 *  decided, the span (unit indexes or bars, per module) and the tempo (♩; null untimed or no take). */
export interface LoopDecision {
  state: LoopState;
  role: LoopRole | null;
  branch: LoopBranch;
  span?: [number, number];
  bpm?: number | null;
}

/** The state a take's reason (the piece scheduler's `why`, the drills' task kinds) puts the session in (§1.2's table). */
export function stateOfWhy(why: string | undefined, o: { untimed?: boolean; zoom?: boolean; join?: boolean } = {}): LoopState {
  if (o.untimed || why === 'untimed') return 'meet';
  switch (why) {
    case 'challenge': return 'challenge';
    case 'review': return 'review';
    case 'new': return 'new';
    case 'spot': case 'narrow': case 'chosen': case 'tomorrow': return 'spot';
    case 'zoom': case 'safeRun': case 'end': case 'deferred': case 'stall': return 'run';
  }
  if (o.zoom) return 'run';
  return o.join ? 'join' : 'even';
}

/** The fields of a drills coach take (drills/coach.ts CoachTake: the key session, By topic, the workout) the decision reads. */
export interface DrillTakeLike {
  kind: 'warmup' | 'review' | 'main' | 'lead';
  stage: unknown | null;
  bpm: number;
  probe?: boolean;
  challenge?: boolean;
  follow?: number;
  coldCheck?: boolean;
  declared?: boolean;
  stretch?: boolean;
  own?: { kind: 'fast' | 'slow' };
}
/**
 * A drills coach's take, named in the loop's words (§1.4 "Drills use the same two moments"): an untimed stage is meet (N4);
 * a challenge or its follow-up is the queued episode (N1); the day's warm-up and the measuring take of a known item are
 * the review state's cold take (N3: the first take of a new visit); a lead-in or a placement probe opens new material
 * (N3); the stretch past the goal and a plain take are the climb (N5). Pure; labels only.
 */
export function drillDecision(t: DrillTakeLike): LoopDecision {
  if (t.stage !== null && t.stage !== undefined) return { state: 'meet', role: 'untimed', branch: 'N4', bpm: null };
  if (t.challenge || t.follow) return { state: 'challenge', role: 'challenge', branch: 'N1', bpm: t.bpm };
  if (t.own?.kind === 'fast') return { state: 'challenge', role: 'challenge', branch: 'N5', bpm: t.bpm };
  if (t.kind === 'warmup' || t.declared) return { state: 'review', role: 'warm', branch: 'N3', bpm: t.bpm };
  if (t.coldCheck || t.kind === 'review') return { state: 'review', role: 'cold', branch: 'N3', bpm: t.bpm };
  if (t.kind === 'lead' || t.probe) return { state: 'new', role: 'climb', branch: 'N3', bpm: t.bpm };
  return { state: 'even', role: 'climb', branch: 'N5', bpm: t.bpm };
}

/** A list run's take (licks, Encore: drills/exerciseGroup.ts) named: a challenge, or the ladder's climb. */
export function listDecision(t: { challenge?: boolean; follow?: number; bpm: number }): LoopDecision {
  if (t.challenge || t.follow) return { state: 'challenge', role: 'challenge', branch: 'N1', bpm: t.bpm };
  return { state: 'even', role: 'climb', branch: 'N5', bpm: t.bpm };
}

/** The role a take of that reason is asked for (§3.2). */
export function roleOfWhy(why: string | undefined, o: { untimed?: boolean; zoom?: boolean; whole?: boolean } = {}): LoopRole {
  if (o.untimed || why === 'untimed') return 'untimed';
  if (why === 'challenge') return o.whole ? 'challenge-run' : 'challenge';
  if (why === 'cold') return 'cold';
  if (o.zoom || why === 'zoom' || why === 'safeRun' || why === 'end' || why === 'deferred' || why === 'stall' || why === 'review') return o.whole ? 'run-rung' : 'safe';
  return 'climb';
}
