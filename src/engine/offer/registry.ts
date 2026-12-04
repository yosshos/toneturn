// The selector registry (docs/SPEC-PROGRESS-MODEL.md v12.18 §15.4): every function that chooses items to put in front of
// the learner, with its class (§15.2 (b)), its modes and how it reaches the one offer gate. tests/offerGateEverywhere
// checks that each binding exists and reaches the gate, and that every selector id the code passes to the gate is here.

import type { OfferMode } from './gate';

/** How a selector reaches the gate today. */
export type GateStatus =
  /** Calls the gate itself (canOffer / offerFilter / offerSpecs, or a gated helper: rungReady, gateLevel, gateDrills …). */
  | 'gated'
  /** Its items come from a gated selector upstream (`inherits`). */
  | 'inherits'
  /** An exception mode by design (E1–E4): the verdict is computed with that mode, or the selector is a test / probe. */
  | 'exception'
  /** Registered, not yet wired: its items carry no edge and no ceiling before OG-2b's audited tables (LICK_TIER for
   *  shared phrases, REP_TIER_T, GAME_STAGE_TIER, BAND_TIER), or the binding is planned / outside src. */
  | 'pending';

export interface SelectorDef {
  id: string;
  cls: 'K' | 'H' | 'D' | 'P' | 'E' | 'G';
  file: string;
  /** The binding(s) that select; the first is the one that must reach the gate. */
  fn: string[];
  allowed: OfferMode[];
  status: GateStatus;
  inherits?: string;
  planned?: true;
  note?: string;
}

const S = (id: string, cls: SelectorDef['cls'], file: string, fn: string[], allowed: OfferMode[], status: GateStatus, x: Partial<SelectorDef> = {}): SelectorDef => ({ id, cls, file, fn, allowed, status, ...x });

export const SELECTORS: readonly SelectorDef[] = [
  // K: the key selectors and the new daily workout
  S('key.session', 'K', 'src/engine/drills/keyIndex.ts', ['keyLadderPicks', 'keyLadder'], ['plan', 'retained'], 'gated'),
  S('key.matrix', 'K', 'src/engine/drills/keyMatrix.ts', ['keyMatrix'], ['plan', 'retained'], 'gated'),
  S('key.week', 'K', 'src/engine/drills/keyIndex.ts', ['keyWeekCoverage'], ['plan'], 'gated', { note: 'C24: counts the gated set' }),
  S('today.tech', 'K', 'src/engine/drills/todayPlan.ts', ['todayTechPlan'], ['plan', 'retained'], 'inherits', { inherits: 'key.matrix' }),
  S('today.week', 'K', 'src/engine/drills/keyIndex.ts', ['pickWeekKey'], ['plan'], 'gated', { note: 'C24: callers pass the gated drills (Drills.tsx weekKey)' }),
  S('review.dueClosed', 'K', 'src/engine/drills/todayPlan.ts', ['dueClosed'], ['retained'], 'inherits', { inherits: 'key.matrix' }),
  // SPEC-VOICE-2 §4.4: daPlan reads a course source; the sources make the gated picks
  S('da.coverage', 'K', 'src/ui/dailyPlan.ts', ['daPlan', 'matrixSource', 'vocalSource'], ['plan', 'retained'], 'gated'),
  S('da.piece', 'D', 'src/ui/dailyPlan.ts', ['daPlan', 'matrixSource'], ['plan'], 'gated'),
  S('da.dose', 'K', 'src/ui/dailyPlan.ts', ['doseLevelsOf'], ['plan', 'retained'], 'gated'),
  // H: the hub and the coach
  S('drills.hub', 'H', 'src/engine/drills/offerLevel.ts', ['hubLevel', 'hubTodayDrills', 'hubFamilyLevel'], ['plan', 'retained'], 'gated'),
  S('drills.inKey', 'H', 'src/engine/drills/offerLevel.ts', ['inKeyDrills'], ['plan', 'retained'], 'gated'),
  S('drills.techQueue', 'H', 'src/engine/ladderFacts.ts', ['techQueue'], ['plan', 'retained'], 'gated'),
  S('key.tab', 'H', 'src/engine/drills/keyIndex.ts', ['keySession'], ['plan'], 'gated', { note: 'callers pass the gated drills (gateDrills)' }),
  S('licks.inKey', 'H', 'src/ui/PracticeKeys.tsx', ['freshInKey'], ['plan'], 'gated'),
  S('coach.start', 'H', 'src/engine/drills/coach.ts', ['coachStart', 'coachPick'], ['plan'], 'gated'),
  S('coach.next', 'H', 'src/engine/drills/coach.ts', ['gatedNext', 'coachAfter'], ['plan', 'retained'], 'gated'),
  // D: other drill-type selectors
  S('dose.sight', 'D', 'src/engine/channelPlan.ts', ['sightDrill', 'sightCheckDrill', 'sightForToday'], ['plan', 'retained'], 'gated'),
  S('dose.ear', 'D', 'src/engine/channelPlan.ts', ['earCheckDrill'], ['plan', 'retained'], 'gated'),
  S('dose.drumStyle', 'D', 'src/engine/drills/drumStyleBlock.ts', ['candidates', 'drumStyleBlock'], ['plan', 'retained'], 'gated'),
  S('workout.suggest', 'D', 'src/engine/workout2.ts', ['suggestWorkout'], ['plan', 'retained'], 'inherits', { inherits: 'key.matrix', note: 'its blocks name kinds; the items are chosen by gated selectors when the block runs (key.matrix, strengthen, workout.game, improv.level, path.next)' }),
  S('workout.game', 'D', 'src/engine/workout2.ts', ['workoutGame'], ['plan'], 'gated'),
  S('improv.level', 'D', 'src/engine/workout2.ts', ['improvLevelToday'], ['plan', 'retained'], 'gated', { note: 'callers pass the gate (improvOffered); ImprovStudio preselects that level' }),
  S('improv.random', 'D', 'src/engine/improvRules.ts', ['randomChallenge'], ['plan'], 'gated', { note: 'callers pass the gate (ImprovRules.tsx)' }),
  S('strengthen', 'D', 'src/engine/pathMastery.ts', ['strengthenGate', 'strengthenDrills'], ['retained', 'plan'], 'gated'),
  S('licks.today', 'D', 'src/ui/App.tsx', ['vocabCtx'], ['plan', 'retained'], 'gated', { note: 'todaysLick: the pool through lickOffered (App vocabCtx); block G: the ceiling in openKeyRungs and the lick edges through rungReady (key.matrix / key.session)' }),
  S('licks.due', 'D', 'src/engine/encore/connect.ts', ['duePhrases'], ['retained', 'plan'], 'pending', { note: 'Encore phrases are the learner\'s own (exempt, Q-OG-5) or entered (E4)' }),
  S('encore.featured', 'D', 'src/ui/encore/FeaturedToday.tsx', ['pickTodayPhrase'], ['plan'], 'pending', { note: 'needs LICK_TIER for shared phrases (OG-2b audit)' }),
  S('repertoire.next', 'D', 'src/engine/repertoire.ts', ['repGoal'], ['plan'], 'pending', { note: 'needs REP_TIER_T (OG-2b audit)' }),
  S('repertoire.due', 'D', 'src/engine/repLibrary.ts', ['repDueKey'], ['retained', 'plan'], 'pending', { note: 'E4 for pieces entered; REP_TIER_T for new ones (OG-2b)' }),
  S('legacy.workout', 'D', 'src/engine/workout.ts', ['planWorkout'], ['plan'], 'pending', { note: 'Elo windows; retire with SM "Recommended next" (§13 A-DA v12)' }),
  S('ai.tilt', 'D', 'src/engine/aiTilt.ts', ['proposeTilt'], ['plan'], 'pending', { note: 'shares are not items; a taster that opens an item goes through the hub' }),
  S('ai.coach', 'D', 'src/cloud/ai.ts', ['askCoach'], ['plan'], 'pending', { planned: true }),
  // P: the path
  S('path.next', 'P', 'src/engine/path.ts', ['nextIds'], ['plan', 'retained', 'test'], 'pending', { note: 'path-only waits as today (OG-1 path switch to edgesInto not built)' }),
  S('path.game', 'P', 'src/engine/path.ts', ['gameForArea'], ['plan'], 'pending', { note: 'minDiff kept as the OG-2a floor' }),
  S('lessons.next', 'P', 'src/ui/Home.tsx', ['nextLessonId'], ['plan', 'retained'], 'pending'),
  S('da.concept', 'P', 'src/engine/workout2.ts', ['conceptStepOf'], ['plan', 'test'], 'gated'),
  S('da.earPath', 'P', 'src/ui/dailyPlan.ts', ['earPathStep'], ['plan'], 'pending', { planned: true }),
  // E: exceptions
  S('path.probe', 'E', 'src/engine/courseStart.ts', ['pickProbes'], ['test', 'plan'], 'exception'),
  S('path.testOut', 'E', 'src/engine/path.ts', ['testOutSession', 'checkpointSession'], ['test'], 'exception'),
  S('level.test', 'E', 'src/engine/drills/levelTest.ts', ['nextStep'], ['test'], 'exception'),
  S('start.taste', 'E', 'src/engine/drills/offerLevel.ts', ['tasteBeyond'], ['plan', 'test'], 'gated', { note: 'Q-OG-6 accepted: each catalogue pick through the gate (earlier picks met); a beyond pick labels the card with the E3 taste line (CourseStartHero). Takes are credited as today; `entered` is not written by anyone yet (C6)' }),
  S('start.real', 'E', 'src/engine/courseStart.ts', ['realMusicFor'], ['plan', 'test'], 'pending', { note: 'its picks are mostly synthetic real: levels (never beyond); the per-pick label as start.taste is not wired yet' }),
  S('teacher.today', 'E', 'src/engine/workout2.ts', ['teacherToday', 'withTeacher'], ['teacher'], 'exception'),
  S('review.lesson', 'E', 'src/engine/adaptive.ts', ['reviewLesson'], ['retained', 'plan'], 'exception'),
  // G: no musical playing edges
  S('games.open', 'G', 'src/engine/gameTiers.ts', ['tierInfo'], ['plan', 'browse', 'retained'], 'pending', { note: 'minTier / open Stage kept as the OG-2a floor and cap' }),
  S('games.social', 'G', 'src/engine/gameTiers.ts', ['socialInfo', 'startTier'], ['plan', 'browse'], 'pending'),
  S('daily.sets', 'G', 'src/engine/adaptive.ts', ['weeklyPuzzle'], ['plan', 'browse'], 'pending', { note: 'needs BAND_TIER (audited)' }),
];

/** The gate's entry points and the gated helpers a selector may call to count as reaching the gate. */
export const GATE_CALLS = ['canOffer', 'offerFilter', 'offerSpecs', 'assertOffered', 'rungReady', 'gateLevel', 'gateDrills', 'levelOffered', 'lickOffered', 'improvOffered', 'classH', 'hubLevel', 'specVerdict', 'coachPick', 'gatedNext', 'coachAllows'];
