// The practice coach (owner 2026-11-21, docs/SPEC-COACH.md): a technique family played as one continuous session that
// climbs — RH, LH → hands together → contrary motion → thirds … — instead of one level walked key by key with a click
// after every take. The coach picks the next take after each one (the same item at the next tempo step, the other hand,
// the next key, a harder step, slower, or a weak spot to revisit) and says so in one short line; the screen moves on by
// itself. Pure: the screen keeps the state and plays the takes.

import { isoLatin, tempoMark } from './isoLatin';
import type { Drill, DrillSettings, FamilyId, ItemState, TakeMetrics } from './types';
import type { FamilyDef, LevelDef } from './generate';
import { missWhy } from '../diagnose/missWhy';
import { firstSpecDrill, firstSpecDrillWarm, itemTargetBpm, levelKeys, specDrills, targetBpmOf } from './plan';
import { itemPass, ladderStep, newItem, noCeiling, PASS_SHARE, wholeBpm } from './ladder';
import { measureBpm, measureDue } from './measure';
import { checkBack, checkFirst, type CheckLevel } from './returns';
import { warmNext, warmOn, warmPlan, WARM_MAX, type WarmOn } from '../tempo/warm';
import { bandOfBpm, thresholds } from './analyze';
import { hasQuarters, hasRubato, QUARTERS_BPM, QUARTERS_CLEAN, RUBATO_CLEAN, rubatoStage, type RubatoStage } from './rubato';
import { isStaged, nextStretch, snapDown, STRETCH, STRETCH_RUN, takePlay, type StageInfo } from './stages';
import { CHAL_CAP, CHAL_GAP, chalSessionNote, chalSessionStart, chalClose, chalDue, chalEnd, chalFollowLabel, chalGrade, chalOpen, chalOwnEnd, chalOwnLog, ownAfterLine, ownResolve, runClean, runCut, runNext, runVerdict, owedChanges, owedKey, owedOfItems, stepDue, stepEasy, stepOpen, stepOwe, stepPay, STEP_RUN_MISSES, type ChalEpisode, type ChalModule, type OwnHold, type OwnPlan, type PracticeRun, type StepOwed } from '../challenge';
import { chalAreaOf, chalInstOf, chalTakeOf, drillChalSize, drillLambda, drillOwnEp } from './chalDrill';
import { MIN_BPM as KS_MIN_BPM, ksAfter, missDrop, ksMoveOn, ksStart, ksSummary, ksTake, ksTargetNps, ksTimeUp, stepQuality, type KsState } from './keyCoach';
import { notesPerBeat } from './analyze';
import { line, nextTail, PHRASES, RESULT_WORDS, retryLine, RUN_LINES, tempoText, wordCount, type CoachLine } from './coachPhrases';
import { axesFor, axisGaps, axisUse, axisVarMark, axisWeak, conById, sessionSlotOf } from './variationAxes';
import { itemTier } from './tiers';
import { CLICK_SHORT, clickLadder, clickSay, clickThinnable, exprCandidates, exprMark, exprName, materialOf, parseExpr, plainOfExpr, withClick, type ThinClick } from './expr';
import { storedCourse } from '../registry/owner';
export type { ThinClick } from './expr';
import { stepLine } from '../stepLine';
import { MAELZEL, STEP_MAX, VARY_SHARE } from '../tempo/step';
import { comboRho, comboRoom, comboStart, loadIn, masteredValues, slowFloor } from './load';
import { arcStartRec, noteArcStart } from '../tempo/arc';
import { TF } from './placement';
import { keyFacet } from './keyFacet';
import { subOf, type SubId } from '../subAreas';
import { runKeys } from '../practice/plannedKeys';
import { contentTier } from '../contentTier';
import { nextLickStep, pickVariation, varyAcquired, variationDrill, varyEligible, varyFirst, varyLong, varyMark, varyMemory, varyName, varyNote, varyPhrase, pickStepDown, firstSwingAt, swingFirst, type Variation, type VaryMemory, type VaryPending } from './variation';
import { itemStatusIn } from '../practice/passUnion';
import { classH, easyLevels, gateDrills, gateLevel, hubLearner, levelHome, rowGroups, specRowOf, specVerdict, type ClassHPick, type HubInst } from './offerLevel';
import { edgeMet, edgesInto, hasEdgesInto, isRows13, type PrereqEdge } from '../offer/graph';
import type { OfferCtx } from '../offer/gate';
import { needsOf, stepShortName } from '../needs';
import { achieved, climbCap, keysInProgress, missCap, reachedBpm, touched } from './achievement';
import { hereBpm, learnerAt, startBpm } from '../tempo/firstTempo';
import { STRETCH as STRETCH_UP, TOO_EASY } from '../tempo/start';
import { reachedOf } from './reached';
import { afterMiss, CATCH_UP, dropNps, frustration, FRUSTRATION, justUnder, MIN_BPM, missBars, missBpm, missGrade, missGradeLine, nextMissRun, noTempoPenalty, stepCtx, tempoStep, typicalUpNps, type MissGrade, type MissGradeName, type MissRun, type UpCtx } from '../tempo/step';
import { complexityOf } from '../tempo/complexity';
import { barOfBeat } from './slice';
import { pickSet, sessionSlots, type SelectCand } from './select';
import { ACQUIRE_CLEAN, VISIT_EXTRA, VISIT_TAKES, distinctKeys, returnBpm, slotReturnBpm, spiralChallenge, spiralDone, spiralItem, spiralLeave, spiralMissed, spiralNote, spiralStart, spiralTake, spiralUnder, type Spiral, type SpiralMove } from './spiral';
import { localDayOf } from '../localDay';
import { exerciseOver, handServed, LIMIT_BACK, handShares, noteHandTake, openingHand, turnOver, type HandPlace, type HandState, type Hands, type OneHand } from '../practice/handTurn';
import { baseLevel, eachHand, handOf, inEachHand, isTwin, otherHand, practisedMs, twinOf } from './eachHand';
import { handsServed } from './handsServed';
import { drillInst } from './tierBounds';
import { onKit } from './events';
import { twoHandsOn } from '../registry';
import { drillKnobs } from '../mastery/learnerRate';
import { countNoun } from '../plural';
type T2 = { en: string; he: string };
type Order = DrillSettings['keyOrder'];

/** Keys clean at tempo (every item of the step in that key) before the coach moves up a step. */
export const KEYS_TO_PROMOTE = 2;
/** Misses on one item before the coach parks it as a weak spot and moves on. */
export const MISSES_TO_PARK = FRUSTRATION.key.park;
/** A weak spot comes back after this many takes. */
export const REVIEW_EVERY = 5;
/** The session's default length (minutes); the coach wraps up after the take that crosses it. A run from today's
 *  workout passes its block's minutes instead (CoachBackground.minutes, BUILD-PLAN phase 2). */
export const SESSION_MIN = 12;
/** Easy takes in a session before the coach treats the player as past the basics (no rubato, pass at the target). */
export const EASY_TO_SKILLED = 2;
/** "Almost" takes at one tempo before the coach eases off a step (never a miss, never parked). */
const ALMOSTS_TO_EASE = 3;

export interface CoachSpot {
  step: number;
  key: number;
  /** P9 (I4): the timed take it was last missed at — its review comes back no faster (the one sweep's beginner: missed at
   *  ♩60, "Back to a hard spot" at ♩66). */
  miss?: { id: string; bpm: number; /** missed in quarters: it comes back in quarters */ quarters?: true };
}

/** The take a weak spot was missed at (CoachSpot.miss): timed — its tempo; quarters — the stage. */
const missOf = (t: { stage: string | null; bpm: number; drill: { itemId: string } }): Pick<CoachSpot, 'miss'> =>
  t.stage === null ? { miss: { id: t.drill.itemId, bpm: t.bpm } } : t.stage === 'quarters' ? { miss: { id: t.drill.itemId, bpm: QUARTERS_BPM, quarters: true } } : {};

export interface CoachState {
  /** The learner's working level per piano sub-area (SPEC-VARIATION-LOAD: the expression axes open, and the count cap
   *  follows the weakest credited area). Injected by the caller from the skill map; absent: the item's tier stands in
   *  for every sub-area (the seam until the level rules R3/R4 land). */
  subW?: Partial<Record<SubId, number>>;
  /** The level-gap term per piano sub-area (practice/subGate.ts subGapShares; owner 2026-12-17 late): the variation
   *  selector weighs the axis whose sub-area lags the learner's other areas (variation/rank.ts). */
  subGap?: Partial<Record<SubId, number>>;
  /** SPEC-VARIATION-STEPS §2.6: the step-down returns still owed per unit (paid at its first visit next session). */
  owed?: StepOwed;
  /** VS §10.2 (owner 2026-12-14, time feel a general axis): this session's on-beat baseline, from the learner's last plain
   *  MIDI take (TakeMetrics.beatPlace, the shared measure). Session-only: coachStart never carries it over. */
  placeBase?: { b: number; bpm: number };
  /** §3.7: own slower takes in a row on one item (practice only: the coach holds, so it says how to move on). */
  ownSlow?: { id: string; n: number; /** nothing else to rotate to (one key of distinct material, the closing) */ stuck?: true };
  family: FamilyId;
  /** The family's level ids, easiest first. */
  steps: string[];
  step: number;
  /** The keys of the current step, in the session's order. */
  keys: number[];
  keyIdx: number;
  /** The item of the step's level being played in this key (RH, then LH …). */
  spec: number;
  /** Keys of the current step clean at tempo (before or in this session). */
  passed: number[];
  /** …of which in this session. */
  passedNow: number;
  misses: number;
  slower: number;
  weak: CoachSpot[];
  /** A weak spot being revisited. (`warmup`: the old warm-up on the step below, read from older saves and dropped:
   *  SPEC-WARMUP, the warm-up is on the item itself, tempo/warm.ts.) */
  side: (CoachSpot & { kind: 'warmup' | 'review'; spec: number; redo?: number }) | null;
  /** The step's first take: the coach plays it once before asking for it. */
  demo: boolean;
  takes: number;
  clean: number;
  promoted: number;
  sinceReview: number;
  /** The session's clock for elapsed-time budgets (its length, a visit's budget, the closing, a challenge's tail): a saved
   *  run that resumes moves it forward by the time away (resumedState), so only the time played counts. NEVER compare an
   *  item's take times against it: use `sessionStartOf(c)`. */
  startedAt: number;
  /** The total time away (ms) that resumedState added to `startedAt` (absent: never resumed; older saves: seed tells). */
  clockShift?: number;
  /** Owner 2026-12-14 (storage/coachRun.ts resumedState): a daily-workout run resumed after a cold break (>= COLD_GAP_H since its
   *  last take) opens with ONE declared warm-up on the item it stopped at, then goes on exactly where it was. `redo`: the
   *  warm-up missed, played once more at this tempo (tempo/warm.ts warmNext). Never a pass, never counted as a take. */
  resumeWarm?: { redo?: number };
  /** The session's draw seed (its first start time). Unlike startedAt it never moves when a saved run resumes
   *  (resumedState shifts startedAt by the time away): a resumed run draws exactly the same takes (owner 2026-11-25).
   *  Older saves have none: startedAt stands in. */
  seed?: number;
  /**
   * Past the basics (self-report, the level test, or easy takes in this session): no free time / quarters, and an item
   * passes only at its target tempo (SPEC-COACH-2 §3).
   */
  skilled: boolean;
  /** Tempo steps above the item's start in this visit; clean takes in a row at this tempo; "almost" takes at it. */
  up: number;
  run: number;
  almost: number;
  /** Easy takes this session. */
  easy: number;
  /** The share of its target the last passed item was played at: the next item starts near it (tempo carried over). */
  carry: number;
  /** This visit's best clean tempo on the current item, and takes at the top since it last went up (the limit). */
  peak?: number;
  stall?: number;
  /**
   * The placement probe (SPEC-COACH-2 §3.2): the first session on a family jumps levels by the takes — easy → two up,
   * clean → one up, almost → stay, a miss → one down and the probe ends — for at most PROBE_TAKES takes. null = off.
   */
  probe: { takes: number } | null;
  /** The session's length in minutes (default SESSION_MIN): today's technique block gives its own. */
  minutes?: number;
  /** SPEC-KEY-SESSION-2: the coach over a key session of stages (keyCoach.ts). */
  ks?: KsState;
  /**
   * Owner 2026-11-27: the current item's next tempo, set by the last take (a clean take climbs from it, never the same
   * tempo twice; "slower" eases from it). Cleared when the item changes.
   */
  at?: number;
  /** Past the target with nowhere else to go (one item, one key: a teacher's timed key assignment): the climb goes on. */
  over?: boolean;
  /** Owner 2026-12-09 (stages.ts nextStretch): the stretch goal (♩) an item climbs to this session past its target. */
  stretch?: Record<string, number>;
  /** Owner 2026-12-09: clean takes of the item's stretch climb this session — STRETCH_RUN (3 more takes), then on. */
  stretchN?: Record<string, number>;
  /** Owner 2026-12-10: the item's top of the stretch climb this session (♩) — only a take above it uses the allowance. */
  stretchTop?: Record<string, number>;
  /** …and the click it was played with there (a thinner click at that top is a rise too: keyCoach isRaise). */
  stretchThin?: Record<string, string>;
  /** Owner 2026-12-22: the item's clean takes in a row past its target this session (a miss or an "almost" starts it again):
   *  at STRETCH_RUN the item is done for today, however the takes were spread over the rotation's visits. */
  overN?: Record<string, number>;
  /** The session's misses at a tempo (an "almost" is none): sureOf. */
  missN?: number;
  /** Every form of a step is played (a teacher's homework): an easy one never skips its easier siblings. */
  allForms?: boolean;
  /** Today's limit on that item (the wave's top): the next wave climbs to just above it, in small steps. */
  limit?: number;
  /**
   * Owner 2026-11-27: the click thins as the time holds — every beat → 1 & 3 → 2 & 4 → 1 only → a bar on, a bar off
   * (2 & 4 first when jazz is the main style). `lv` on item `id` (another item starts one level lower), clean takes at
   * it (`run`), and `hold`: the next take keeps the tempo with the thinner click. Absent = off (a teacher's "exactly this").
   */
  thin?: { lv: number; id?: string; run: number; jazz?: boolean; hold?: boolean; /** thinned takes on the held item (keyCoach THIN_TAKES) */ n?: number; /** The learner's Pulse level: the click values open there (expr.ts CLICK_OPEN; `bar2` / `bar4` from Level 7 / 8). */ pulse?: number };
  /**
   * PM §15.2 class H (C23): the run asks the one offer gate — `inst` for its learner, `from` the start rule's level
   * (background / level test) of the family the run started in. Absent = no gate (walks, key sessions, older saves).
   */
  gate?: { inst: HubInst; from: number };
  /** C23: the family the run started in, when a redirect crossed families (saved with the run; the way back). */
  origin?: { family: string };
  /** The ladder the run is on when it is not the screen's family (a redirect to another family) or its current level is
   *  narrowed to its allowed specs (the rest wait for an edge). JSON, saved with the run. */
  via?: FamilyDef;
  /** The current step is the source of an unmet rows 1–3 edge on the redirect chain: not done until that edge is met,
   *  whatever `solid` says; its keys at target on an earlier day come first (one more day closes them). */
  src?: boolean;
  /**
   * Owner 2026-12-05 (Arpeggios played the A♭ scale and C major, never an arpeggio): an owner-named musical edge (Q-OG-3
   * the scale before its arpeggio, Q-OG-4 …) whose source is in another family no longer swaps the run to that family.
   * The run stays in the chosen family; in a key where the edge is not met, that key's source (the scale, with the hands
   * the level needs) is played first as a short lead-in — LEAD_CLEAN clean takes at a comfortable tempo — then the
   * level itself in the same key. `level` is the source level narrowed to the lead-in's specs (JSON, saved with the run).
   */
  lead?: { family: string; level: LevelDef; key: number; spec: number; clean: number; misses: number; at?: number; first: boolean; arp: boolean; needs?: boolean };
  /** Lead-ins finished clean this session (`<source level>:<key>`): this session's evidence for the edge in that key. */
  leadOk?: string[];
  /** Lead-ins given up on this session (3 misses): not asked again in that key today. */
  leadTried?: string[];
  /** A Harmony (needs) lead-in was armed this session: at most one per session, the rest on later sessions. */
  needsLead?: boolean;
  /** Owner 2026-12-05 (one engine, two axes): the topic axis of the spiral — keys rotated in visits (spiral.ts). Absent =
   *  the linear walk (today's plan, a teacher's "exactly this", key sessions, runs saved before). */
  spiral?: Spiral;
  /** The run rotates (a By topic hub run): every level it reaches with 2+ distinct keys opens a spiral (review S4: a
   *  single-key level on the way never switches the rotation off for the levels after it). */
  rotate?: boolean;
  /** A teacher's "exactly this": the keys keep the level's own order (review N1). */
  exact?: boolean;
  /**
   * Owner 2026-12-23 (a list run: a workout block's cells, an exercise in its keys): when an exercise is finished for the
   * block — passed at its target in its key, each hand played, and its stretch past the target done — the run goes on to
   * ANOTHER exercise it has not been on, and ends when none is left. It never repeats the last one (`over`, slightly slower
   * and faster again, was the old way a block with time left filled itself).
   */
  walk?: boolean;
  /** …the steps this run has been on (an exercise entered is not entered again in the run). */
  entered?: number[];
  /** …how many of the run's steps the plan chose (FamilyDef.planned): the steps after them are the reserve, in the order served. */
  plannedN?: number;
  /** The learner's pace in this skill area (learnerRate / rateEvents, 2026-12-08), only when above 1: the structural knobs
   *  (drillKnobs) — acquisition, visit length, new elements, the gate, the climb. Never a standard. */
  pace?: number;
  /** SPEC-SPIRAL-PRACTICE §2.5: the items whose cold check (owner Q44/Q46: measuring take) was played this session (one each). */
  coldDone?: string[];
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: the steps whose quick confirmation take was played this session (one each). */
  confirmDone?: string[];
  /** The return session's checks missed (their steps): practised once the checks are done. */
  checkMissed?: number[];
  /** SPEC-WARMUP (tempo/warm.ts warmNext): the item's warm take missed — played once more at this ♩. */
  warmRedo?: number;
  /** SPEC-WARMUP: the items warmed up in this session (one warm-up per item and session, both coaches). */
  warmDone?: string[];
  /** Step (f), SPEC-CLIMB-SYNC §2 on the topic axis: the take number of the last challenge, eligible takes, challenges had,
   *  missed ones per item, the tidy streak, and the pending one (its ♩, and the visit move it defers). */
  chal?: { lastAt: number; eligible: number; had: number; fails: Record<string, number>; /** The one practice run per item (../challenge.ts runNext: clean / missed in a row; the challenge reads runClean). */ run?: PracticeRun; /** The hazard's clock (../challenge.ts ChalCount). */ lastMs?: number; /** The session's last timed verdicts (newest last, ≤ 10): the hazard's clean rate. */ recent?: boolean[]; pending?: { keyIdx: number; spec: number; at?: number; bpm: number; step?: number; fresh?: boolean; /** SPEC-PRACTICE-LOOP §3.6: the episode in flight, a follow-up's number, the module. */ ep?: ChalEpisode; follow?: number; mod?: ChalModule } };
  /** SPEC-CLIMB-SYNC §9.2a: the current item's miss memory (misses in a row, their share right, the bars, the visit's
   *  clean takes) — tempoRule missGrade reads it; both coaches keep it. */
  miss?: MissRun;
  /** §9.2a: today's last clean speed (nps) per item this session — a "two" never drops under it, a "reset" goes back to it. */
  lastClean?: Record<string, number>;
  /** §9.2b: where this session started on each item (nps, its first timed take) — the +25 % today factor (stepCtx). */
  dayStart?: Record<string, number>;
  /** The item's best clean tempo when this session first timed it (nps): what `overRoof` stretches from. */
  dayBest?: Record<string, number>;
  /** §9.2b: the slowest counted miss per item this session (nps) — stepCtx drops the catch-up once one is at or under
   *  the reliable tempo (both coaches keep it). */
  missLow?: Record<string, number>;
  /** CoachBackground.noJazz, kept with the run. */
  noJazz?: true;
  /** Owner 2026-12-06 (variation.ts): the variation layer's memory — visits per item, variations had, the pending take. */
  vary?: VaryMemory;
  /** Owner 2026-12-24 (practice/handTurn.ts, the one rule of both coaches): the practice time of each hand per exercise this
   *  session, the hand working now, the items done for today and where each hand's form was left. */
  hand?: HandState;
}

/** How a coach take is saved (review B2): a warm-up (the side warm-up or the session's warm take) or a lead-in is no
 *  evidence of the tempo reached (ladder.ts TakeOpts.kind); every other take is a working take. */
export const takeKindOf = (t: Pick<CoachTake, 'kind' | 'warm'> & { challenge?: boolean; own?: CoachTake['own']; thin?: ThinClick; stage?: CoachTake['stage']; probe?: boolean; variation?: { step?: true } } | null | undefined): { kind?: 'warm' | 'lead'; challenge?: true; own?: 'slow'; endOk?: true; remedy?: true } =>
  !t ? {} : { ...(t.warm || t.kind === 'warmup' ? { kind: 'warm' as const } : t.kind === 'lead' ? { kind: 'lead' as const } : {}), ...(t.challenge || t.own?.kind === 'fast' ? { challenge: true as const } : {}), ...(t.own?.kind === 'slow' ? { own: 'slow' as const } : {}), ...(t.variation?.step ? { remedy: true as const } : {}), ...(t.thin && t.thin !== 'all' && (t.kind === 'main' || t.kind === 'review') && !t.warm && !t.challenge && !t.own && !t.probe && !t.variation && !t.stage ? { endOk: true as const } : {}) };

/** Owner Q44/Q46 (2026-12-06): how a coach take is offered to the ladder as the item's measuring take (TakeOpts.measure). */
export const measureOf = (t: Pick<CoachTake, 'coldCheck'> | null | undefined): { measure?: true } => (t?.coldCheck ? { measure: true } : {});

/**
 * SPEC-SPIRAL-PRACTICE §4.1: does a coach take qualify for the cold measurement (ladder.ts TakeOpts.coldOk)? Pulsed and
 * with the full click; never a warm-up, lead-in, challenge, probe (the rung's check or the family's placement probe) or
 * coordination-stage take. Its coldness itself (the 1-hour gap, no warm-up that day) is the ladder's to decide.
 */
export const coldOkOf = (t: Pick<CoachTake, 'kind' | 'stage' | 'warm' | 'challenge' | 'probe' | 'thin' | 'stageInfo' | 'variation'> & { own?: CoachTake['own'] } | null | undefined, placing = false): boolean =>
  !!t && (t.kind === 'main' || t.kind === 'review') && t.stage === null && !t.warm && !t.challenge && !t.own && !t.probe && !t.variation && !placing && (!t.thin || t.thin === 'all') && t.stageInfo?.kind !== 'coord';

/** The ladder a state runs on: its own (`via`) when it left the screen's family or narrowed a level, else the screen's. */
export const coachFamOf = (fam: FamilyDef, c: Pick<CoachState, 'family' | 'via'>): FamilyDef => (c.via && c.via.id === c.family ? c.via : fam);

/** Clean takes at a click level before it thins (the click axis's climb, expr.ts CLICK_LADDER). */
export const THIN_EVERY = 3;
export function thinLv(c: CoachState, d: Drill): number {
  if (!c.thin || !clickThinnable(d)) return 0;
  const lv = c.thin.id === d.itemId ? c.thin.lv : Math.max(0, c.thin.lv - 1);
  return Math.max(0, Math.min(clickLadder(c.thin).length - 1, lv));
}
/** Owner 2026-12-22: is this item simply easy for the learner today? No miss on it this session (an "almost" is none) and the
 *  misses in the session rare (SURE_MISS of its takes). Only then does the climb past the target run at the
 *  step rule's full pace, a return open above it and an easy item hand over to a harder one; a learner who misses now and
 *  then keeps the measured stretch (nextStretch) and the notch back. */
const SURE_MISS = 0.15;
const sureOf = (c: CoachState, id: string): boolean => c.missLow?.[id] === undefined && (c.missN ?? 0) <= SURE_MISS * c.takes;
/** Above its target, how far the climb may go (a ceiling for the arithmetic, never a goal). */
const OVER_MAX = 1.6;
/** A finishing tempo under this share of the item's written start is not measured again when the start engine opens it higher. */
const SLOW_END = 0.8;
/** The ceiling of a climb with nowhere else to go (one item, one key: `over`), ♩. Decided 2026-12-23 (a voicing step climbed to
 *  ♩311 over a ♩100 target, 10 % over its own new best each time): what a challenge may ask, CHAL_CAP x the target, or the tempo
 *  a stretch (STRETCH_UP) over the best the learner brought into this session when that is past it already. Read from the tempo
 *  the session OPENED at (a notch or two under that best), every session ended where the last one did: the target was a
 *  ceiling, which the owner ruled out 2026-12-12 (tests/gradeSpeeds.test.ts). Never under what the item was played clean at
 *  already (its other forms can carry it past the roof before the climb comes back to it). At the roof a clean take still
 *  goes up, by the smallest step (owner, twice: the tempo never falls after a clean take). An
 *  improvisation stage has no ceiling (owner 2026-12-13, ladder.ts noCeiling). */
const ROOF_CREEP = 2; // ♩
const overRoof = (c: CoachState, d: Drill, target: number, items: Record<string, ItemState>): number => noCeiling(d.itemId) ? Math.round(OVER_MAX * Math.max(target, c.peak ?? 0)) : Math.round(Math.max((items[d.itemId]?.cleanBpm ?? -ROOF_CREEP) + ROOF_CREEP, CHAL_CAP * target, (STRETCH_UP * Math.max(c.dayStart?.[d.itemId] ?? 0, c.dayBest?.[d.itemId] ?? 0) * 60) / Math.max(0.25, notesPerBeat(d))));
/** After the limit with nowhere else to go: back by tempoStep's two-step drop (§9.2b, tempoRule missBpm "two"), and up
 *  again (a wave, never the same take). */
const waveBack = (bpm: number, d: Drill): number => missBpm(bpm, notesPerBeat(d), { grade: 'two' });

/** Takes in the placement probe. */
export const PROBE_TAKES = 4;
/**
 * The player's limit (owner 2026-11-22, SPEC-KEY-SESSION §2): takes at the top without a new best clean tempo before
 * the coach moves on to the next exercise (the best and the ceiling stay saved on the item).
 */
export const PLATEAU_TAKES = FRUSTRATION.plateau;

export interface CoachTake {
  drill: Drill;
  level: LevelDef;
  /** Free time / quarters (rubato first), or null = the item's tempo. */
  stage: RubatoStage | null;
  bpm: number;
  /** Play it to the player first (a new step). */
  demo: boolean;
  kind: 'warmup' | 'review' | 'main' | 'lead';
  /** A lead-in's first take: the coach line that explains it ("Arpeggios build on the scale. First …"). */
  leadLine?: T2;
  /** The item's index among its level's specs (RH / LH …). */
  spec: number;
  /** SPEC-KEY-SESSION-2 §3: how the take is played — its note value per beat (1 quarters, 2 eighths, 3 triplets …) and
   *  its ♩ — while `bpm` stays the item's own tempo (what the ladder records); its notes per second. */
  play?: { per: number; bpm: number };
  nps?: number;
  /** The stage being played (the strip, the brief). */
  stageInfo?: StageInfo;
  /** The rung's placement probe (SPEC-KEY-SESSION-2 §4.2): announced as a quick check. */
  probe?: boolean;
  /** SPEC-CLIMB-SYNC §2: a challenge take ("Let's try something harder"): well above the climb, to find the ceiling. */
  challenge?: boolean;
  /** SPEC-PRACTICE-LOOP §3.6.4: a follow-up of a missed challenge (its number in the episode). */
  follow?: number;
  /** SPEC-PRACTICE-LOOP §3.7: played at the learner's own tempo (coachOwnTake) — faster: a self-announced challenge with
   *  its episode; slower: practice only. `ask`: the coach's ask (the item's own ♩). */
  own?: { kind: 'fast' | 'slow'; ask: number; ep?: ChalEpisode };
  /** §3.7: a measuring take while the learner's own tempo waits — played at the coach's tempo, one line says so. */
  ownWait?: true;
  /** Owner 2026-12-09: a take of the stretch climb past the goal (keyCoach.ts stretchRun) — the visit's extra, not its count. */
  stretch?: boolean;
  /** SPEC-SPIRAL-PRACTICE §2.5, owner Q44/Q46 (2026-12-06): the measuring take — the item's first take at last time's
   *  finishing tempo on a later day, right after the declared warm-up (warmUp.ts); saved with TakeOpts.measure. */
  coldCheck?: boolean;
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: a quick confirmation take of an unconfirmed step — one take at its target. */
  confirm?: boolean;
  /** Owner Q42 (warmUp.ts): the declared warm-up — WARM_SHARE (80 %) of the tempo reached, said as such. */
  declared?: boolean;
  /** The warm-up a resumed run opens with (CoachState.resumeWarm): coachAfter answers it and leaves the ladder untouched. */
  resumeWarm?: boolean;
  /** The click thinned on this take (owner 2026-11-27); `held`: the tempo stayed from the last take for it. */
  thin?: ThinClick;
  held?: boolean;
  /** The session's first take on a known item, played under the working tempo (tempoRule.ts warm-up). */
  warm?: boolean;
  /** SPEC-DIAGNOSTIC-FEEDBACK §5.3: the retake right after a void — traced as a normal take (never a probe / retention / review). */
  afterVoid?: boolean;
  /** Owner 2026-12-06 (variation.ts): a variation take — the plain item (`item`) through a dynamics lens or with an approach
   *  lick, on its own item; never a pass, cold or ceiling take of the plain item. */
  variation?: { kind: 'expr' | 'lick' | 'axis'; name: T2; mark: string; item: string; /** a step-down's easier take (never a pass) */ step?: true; /** the axis taken off (the chip's legend) */ off?: T2 };
}

/** The step as it is played: its own items and the other hand's twins (eachHand.ts); pass, order and need read `baseLevel`. */
const levelOf = (fam: FamilyDef, id: string): LevelDef => eachHand(fam.levels.find((l) => l.id === id) ?? fam.levels[0]);
const drillOf = (level: LevelDef, spec: number, key: number, order: Order): Drill => {
  const ds = specDrills(level, spec, order);
  return ds.find((d) => d.spec.key === key) ?? ds[0];
};
const st = (items: Record<string, ItemState>, d: Drill): ItemState => items[d.itemId] ?? newItem(d);
/** Played clean at its own tempo at least once (a slowed take never counts: SPEC-COACH-2 A4). */
const cleanAtTempo = (s: ItemState | undefined, d: Drill): boolean => !!s && s.cleanBpm > 0 && s.cleanBpm >= d.startBpm - 0.5;

/** Item ids that differ only by their key field: the same pattern in other keys. */
function sameInOtherKeys(id: string, items: Record<string, ItemState>): ItemState[] {
  const a = id.split(':');
  const out: ItemState[] = [];
  for (const [k, v] of Object.entries(items)) {
    if (k === id) continue;
    const b = k.split(':');
    if (b.length !== a.length) continue;
    let diff = -1;
    let n = 0;
    for (let j = 0; j < a.length; j++) if (a[j] !== b[j]) (diff = j, n++);
    if (n === 1 && /^\d+$/.test(a[diff]) && /^\d+$/.test(b[diff])) out.push(v);
  }
  return out;
}

/** The best clean tempo of the item's pattern in other keys (0 = none). */
export function patternBest(d: Drill, items: Record<string, ItemState>): number {
  return Math.max(0, ...sameInOtherKeys(d.itemId, items).map((x) => x.cleanBpm || 0));
}

/** Every item of the level clean at tempo in this key. */
function keyClean(level: LevelDef, key: number, items: Record<string, ItemState>, order: Order): boolean {
  return baseLevel(level).specs.every((_, k) => {
    const d = drillOf(level, k, key, order);
    return cleanAtTempo(items[d.itemId], d);
  });
}

/** A step is solid when it is clean at tempo in KEYS_TO_PROMOTE keys. */
function solid(level: LevelDef, items: Record<string, ItemState>, order: Order): boolean {
  // a one-key level (the key session's ladder, SPEC-PRACTICE-KEYS) is solid once that key is clean
  const ks = levelKeys(level, order);
  return ks.filter((k) => keyClean(level, k, items, order)).length >= Math.min(KEYS_TO_PROMOTE, ks.length);
}

/**
 * The step's keys, where the learner left off (the shared memory, achievement.ts: keys in progress first, then the key
 * practised last, then the player's order, closed keys last); `passed` = keys clean at tempo (the step's promotion).
 */
function keysOf(level: LevelDef, items: Record<string, ItemState>, order: Order, exact = false): { keys: number[]; passed: number[] } {
  const all = levelKeys(level, order);
  const passed = all.filter((k) => keyClean(level, k, items, order));
  return { keys: exact ? all : keysInProgress(baseLevel(level), items, order), passed };
}

/** The keys the coach chooses among for a step, By topic: the ones of the learner's level (practice/plannedKeys.ts). A list run, a
 *  teacher's exact exercise and a run without the piano's levels keep the step's own keys. */
function chosenKeys(level: LevelDef, keys: number[], gates: CoachBackground['subW'], free: boolean): number[] {
  const sub = subOf(level.id);
  const gate = sub ? gates?.[sub] : undefined;
  if (free || gate === undefined) return keys;
  return runKeys(level.id, level.keys === 'minor' || level.specs.every((s) => !!(s as { minor?: boolean }).minor), gate, keys, KEYS_TO_PROMOTE);
}

/** Where the player stands before the session: the course self-report and the level test (SPEC-COACH-2 §3). */
export interface CoachBackground {
  /** The step-down returns owed from earlier sessions (set by coachStart from the items; the key session pays them as it opens). */
  owed?: StepOwed;
  /** Owner 2026-12-10 (jump between axes): By topic opened from a By key session — the run starts in that key (its
   *  achievement, the one memory, sets the tempo); the other keys rotate after it as usual. */
  startKey?: number;
  /** Owner 2026-12-22: a named step (a gap of the level bar, a closed step's Harmony step, a plateau, the plan's exercise:
   *  stepSession.ts) — the run starts on this step, whatever is still open below it, on this exercise of it in `startKey`:
   *  no level check, no step before it. From there the family's coach goes on as usual. */
  startStep?: string;
  startSpec?: number;
  /** Past the basics: the course self-report ("some" / "a lot" of experience) or a level test placed past level 1. */
  skilled?: boolean;
  /** The level test's start level in this family (drillStart), when there is one. */
  from?: number;
  /** Skip the placement probe (the intro's "No check"); a family already played never probes. */
  noProbe?: boolean;
  /** The learner began this course from zero: the intro's short level check starts unticked (first-run audit S12). Not read by the coach itself. */
  fromZero?: boolean;
  /** The session's length (minutes): today's workout block's minutes (default SESSION_MIN). */
  minutes?: number;
  /**
   * Walk the steps in order, solid or not, starting at `resumeAt` (today's plan of matrix cells: review cells are closed
   * ones on purpose, and a stopped run resumes at the cell it reached).
   */
  walk?: boolean;
  resumeAt?: number;
  /** Owner 2026-12-23: a daily-workout block (a family's levels as well as a list of cells): when its exercises are done it goes on
   *  to another one it has not been on, and ends when none is left (CoachState.walk) — never the last one again. */
  block?: boolean;
  /** A teacher's "exactly this exercise": the click stays on every beat (no thinning). */
  exact?: boolean;
  /** A teacher's homework: every form of the step is played, however easy (CoachState.allForms). */
  allForms?: boolean;
  /** Jazz is the main style: 2 & 4 comes right after the full click. */
  jazz?: boolean;
  /** The learner has no jazz track (owner 2026-12-25): the swing feel, the approach licks and the altered dominant are no variations of his. */
  noJazz?: boolean;
  /** PM §15.2 class H (C23): a family run from the hub or the family page asks the one offer gate (its instrument). */
  gate?: HubInst;
  /** Owner 2026-12-05: rotate the keys in visits (the spiral's topic axis): a family run from the By topic hub. */
  spiral?: boolean;
  /** Owner 2026-12-06: the variation layer (dynamics, licks; variation.ts) off — the settings toggle "Variations". */
  noVary?: boolean;
  /** The learner's pace in the family's skill area (learnerRate paceOf over rateEvents' drill events); absent = 1. A
   *  teacher's "exactly this" ignores it (research §3(c) 6). */
  pace?: number;
  /** SPEC-VARIATION-LOAD §2 (owner 2026-12-14): the learner's working level per piano sub-area (the sub-area's own level,
   *  else its area's level − 1 or the placement: subGatesFrom). Each axis opens by its own sub-area's level; the count
   *  cap follows the weakest of the take's. Absent (another instrument, a test): the item's tier stands in. */
  subW?: Partial<Record<SubId, number>>;
  /** The level-gap term per piano sub-area (practice/subGate.ts subGapShares): see CoachState.subGap. */
  subGap?: Partial<Record<SubId, number>>;
}

/** The first level of the family with a hands-together item: where a player past the basics starts. */
function firstTogether(fam: FamilyDef): number {
  const l = fam.levels.find((x) => x.specs.some((sp) => (sp as { hands?: string }).hands === 'RL'));
  return l ? l.level : 1;
}

/**
 * The real start of the session: item-time comparisons (is an item's finishing tempo from an earlier session, was it
 * measured in this one, the day and week windows, the draw seed) read it. `startedAt` is moved on by the time away when a
 * saved run resumes, so against it a take played earlier in this same session would look like a take from an older one.
 */
export const sessionStartOf = (c: Pick<CoachState, 'startedAt' | 'clockShift' | 'seed'>): number =>
  c.clockShift !== undefined ? c.startedAt - c.clockShift : c.seed ?? c.startedAt;

/**
 * The session's clocks moved on by `ms` of time not played (a saved run resumed after a break: storage/coachRun.ts
 * resumedState; the player's Pause: Drills): its length, the visit's budget and the closing count the time played. Only
 * `startedAt` and the visit's start move; `sessionStartOf` still tells the real start. A copy.
 */
export function shiftedBy(c: CoachState, ms: number): CoachState {
  if (!(ms > 0)) return c;
  const s: CoachState = { ...c, clockShift: (c.clockShift ?? (c.seed !== undefined ? c.startedAt - c.seed : 0)) + ms, startedAt: c.startedAt + ms };
  if (c.ks) s.ks = { ...c.ks, visitAt: c.ks.visitAt + ms };
  // (the challenge's hazard clock counts the time played too: an episode before the break is no older for it)
  if (s.ks?.chal?.lastMs !== undefined) s.ks.chal = { ...s.ks.chal, lastMs: s.ks.chal.lastMs + ms };
  if (c.chal?.lastMs !== undefined) s.chal = { ...c.chal, lastMs: c.chal.lastMs + ms };
  return s;
}

/** The family's first level the player is not yet solid in, from their background (no background → the first level). */
export function coachStart(fam0: FamilyDef, items: Record<string, ItemState>, order: Order, now = Date.now(), bg: CoachBackground = {}): CoachState {
  // SPEC-VARIATION-STEPS §2.6: the step-down returns left owed in an earlier session come back with their items
  const owed = bg.exact ? undefined : owedOfItems(items);
  const c0 = coachStartCore(fam0, items, order, now, owed ? { ...bg, owed } : bg);
  const sub0 = bg.subW ? { ...c0, subW: bg.subW } : c0;
  const sub = bg.subGap && Object.keys(bg.subGap).length ? { ...sub0, subGap: bg.subGap } : sub0;
  const mine: CoachState = bg.noJazz ? { ...sub, noJazz: true } : sub;
  const c1 = owed && !c0.ks ? { ...mine, owed } : mine;
  // a workout's later block (a walk of cells) starts from the session's last timed verdicts of the blocks before it, so the
  // challenge's slump rule (I18) reads the session, not this block alone (challenge.ts chalSessionStart)
  // and its hazard clock and gap run on over the blocks (owner 2026-12-22: chalSessionStart)
  // (and so does By topic opened from a key session, startKey: one session, its challenges spaced as one)
  const win = (bg.walk || bg.startKey !== undefined) && !c1.ks && !c1.chal ? chalSessionStart(now) : null;
  const c = win ? { ...c1, chal: { ...win, fails: {} } } : c1;
  // owner 2026-12-06 (variation.ts): the variation layer is on by default; off for a teacher's "!" and the settings toggle
  return bg.exact || bg.noVary ? { ...c, vary: { off: true, items: {}, had: { expr: 0, lick: 0 } } } : c;
}

function coachStartCore(fam0: FamilyDef, items: Record<string, ItemState>, order: Order, now: number, bg: CoachBackground): CoachState {
  if (isStaged(fam0)) return ksStart(fam0, items, now, bg);
  const skilled = !!bg.skilled || (bg.from ?? 1) > 1;
  const from = bg.from ?? (skilled ? firstTogether(fam0) : 1);
  // PM §15.2 class H (C23): today's start, except a level blocked by an unmet rows 1–3 edge gives way to the source level
  // the edge names (recursing; another family starts a run there); a level with some allowed specs is narrowed
  const gated = !!bg.gate && !bg.walk;
  const named = bg.startStep !== undefined && !bg.walk ? fam0.levels.findIndex((l) => l.id === bg.startStep) : -1;
  const pick0 = gated && named < 0 ? coachPick(fam0, items, order, bg.gate!, from, 'coach.start', now) : null;
  // owner 2026-12-05: an owner-named edge into another family (the scale before the arpeggio) keeps the run in the
  // family chosen — today's level, its source played as a lead-in in each key that needs it (armLead below)
  const blocked = pick0?.chain && pick0.fam.id !== fam0.id ? fam0.levels.find((l) => l.id === pick0.chain![0]) : undefined;
  const pick = blocked && leadSrcOf(fam0, blocked, items, bg.gate!, 'coach.start') ? { fam: fam0, level: blocked } : pick0;
  const moved = pick ? ladderOf(fam0, pick) : null;
  const fam = moved?.fam ?? fam0;
  const steps = fam.levels.map((l) => l.id);
  const easy = named >= 0 || moved || bg.walk || bg.exact ? new Set<string>() : easyLevels(fam, items, order, now);
  let step = named >= 0 ? named : moved ? moved.step : bg.walk ? Math.max(0, Math.min(steps.length - 1, bg.resumeAt ?? 0)) : fam.levels.findIndex((l) => l.level >= from && !easy.has(l.id) && !solid(l, items, order));
  if (step < 0) step = fam.levels.findIndex((l) => !solid(l, items, order));
  if (step < 0) step = steps.length - 1;
  const src = !!pick?.chain;
  const { keys: keys0, passed } = src ? srcKeysOf(fam.levels[step], items, order, now) : keysOf(fam.levels[step], items, order, !!bg.exact);
  const keys = chosenKeys(fam.levels[step], keys0, bg.subW, !!bg.walk || !!bg.exact);
  // SPEC-WARMUP (2026-12-18): no warm-up on another item (the step below) — every item's own first take in a new session
  // is its warm-up (tempo/warm.ts warmPlan, coachTake)
  const side: CoachState['side'] = null;
  // The probe only on a family never played, without a level test start, and not skipped.
  const fresh = !Object.values(items).some((x) => x.family === fam.id && x.takes > 0);
  const probe = fresh && named < 0 && bg.from === undefined && !bg.noProbe ? { takes: 0 } : null;
  const c: CoachState = { family: fam.id, steps, step, keys, keyIdx: 0, spec: 0, passed, passedNow: 0, misses: 0, slower: 0, weak: [], side: probe ? null : side, demo: true, takes: 0, clean: 0, promoted: 0, sinceReview: 0, startedAt: now, seed: now, skilled, up: 0, run: 0, almost: 0, easy: 0, carry: 0, probe, ...(bg.minutes && bg.minutes > 0 ? { minutes: bg.minutes } : {}), ...(bg.exact ? {} : { thin: { lv: 0, run: 0, ...(bg.jazz ? { jazz: true } : {}), ...(bg.subW?.pulse !== undefined ? { pulse: bg.subW.pulse } : {}) } }), ...(gated ? { gate: { inst: bg.gate!, from } } : {}), ...(moved?.via ? { via: moved.via } : {}), ...(moved && fam.id !== fam0.id ? { origin: { family: fam0.id } } : {}), ...(src ? { src: true } : {}), ...(bg.exact ? { exact: true } : {}), ...(bg.allForms ? { allForms: true } : {}), ...(!bg.exact && bg.pace && bg.pace > 1 ? { pace: bg.pace } : {}) };
  // owner 2026-12-05 (one engine, two axes): By topic rotates the keys in visits (spiral.ts) — a teacher's "exactly this"
  // and today's walk keep their order
  if (bg.spiral && !bg.walk && !bg.exact && !src) {
    c.rotate = true;
    armSpiral(fam, c, items, order);
  }
  // owner 2026-12-10 (jump between axes): opened from a key session — that key first, the rotation after it
  if (named >= 0 && bg.startKey !== undefined) {
    // the named exercise is played even in a key passed before (a gap may miss one hand of it)
    const k = ((bg.startKey % 12) + 12) % 12;
    if (!c.keys.includes(k) && levelKeys(fam.levels[step], order).some((x) => ((x % 12) + 12) % 12 === k)) c.keys = [k, ...c.keys];
    c.passed = c.passed.filter((x) => x !== k);
  }
  if (bg.startKey !== undefined && !bg.walk && !bg.exact && !src) startInKey(fam, c, items, order, bg.startKey);
  if (named >= 0) c.spec = Math.max(0, Math.min(fam.levels[step].specs.length - 1, bg.startSpec ?? 0));
  // a list run (a timed assignment with its forms, a workout block's cells): the key axis — the exercises rotate
  if (bg.spiral && bg.walk && !bg.exact) armKeySpiral(fam, c, items, order);
  // owner 2026-12-23: a list run goes on to another exercise when its own is done, and ends when none is left (never a repeat)
  if ((bg.walk || bg.block) && !bg.exact && !bg.allForms && !bg.gate) {
    c.walk = true;
    // (a list run resumed at a cell has played the cells before it; a family's block skips the levels below its start — solid:
    // never gone back to)
    const before = bg.walk ? Math.min(bg.resumeAt ?? 0, c.steps.length) : c.step;
    c.entered = [...Array.from({ length: before }, (_, i) => i), c.step];
    if (fam.planned !== undefined) c.plannedN = fam.planned;
  }
  // the lead-in replaces the warm-up (it is one, in the key the level starts in)
  if (gated && named < 0) {
    c.side = null;
    armLead(fam0, c, items, order);
    if (!c.lead) c.side = probe ? null : side;
  }
  // the hand with less practice so far opens (practice/handTurn.ts); a form asked for by name stays
  if (!c.probe && !c.side && !c.lead && !c.exact && (named < 0 || bg.startSpec === undefined)) openOnHand(levelOf(fam, c.steps[c.step]), c, items, order, now);
  return c;
}

/**
 * The topic axis of the spiral (owner 2026-12-05): the level's keys — symmetric material only its distinct
 * transpositions (whole-tone 2, diminished 3, augmented 4) — in the order the shared memory gives (in progress first),
 * a set of 3–4 by the session's minutes; keys the learner already played clean are acquired from the start.
 */
function armSpiral(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order): void {
  const level = levelOf(fam, c.steps[c.step]);
  const keys = distinctKeys(c.keys, (k) => drillOf(level, 0, k, order).notes.map((n) => n.pitch));
  if (keys.length < 2) {
    c.keys = keys.length ? keys : c.keys;
    c.keyIdx = 0;
    c.spiral = undefined;
    return;
  }
  // the one selection function (select.ts, owner 2026-12-07): the keys least practised / least mastered first, the
  // session's minutes set how many rotate; the set plays in the caller's order (the key in progress first: a run starts
  // where it left off), at most one key never played, the rest join by need
  const now = sessionStartOf(c);
  const cands: SelectCand[] = keys.map((k, i) => slotCand(String(k), i, baseLevel(level).specs.map((_, sp) => drillOf(level, sp, k, order)), items, now));
  const sel = pickSet(cands, sessionSlots(c.minutes ?? SESSION_MIN, !c.skilled), localDayOf(now), drillKnobs(c.pace).newMax, true);
  // a key in the set due for its measuring take is not passed yet (clean at its tempo is not the pass rule): the rotation
  // must visit it, never skip it as done (it was left unmeasured for days)
  const dueSet = new Set(cands.filter((x) => x.due && sel.set.includes(x.id)).map((x) => Number(x.id)));
  if (dueSet.size) c.passed = c.passed.filter((k) => !dueSet.has(k));
  c.keys = sel.order.map(Number);
  c.keyIdx = 0;
  const known = (id: string) => reachedBpm(achieved(items, drillOf(level, 0, Number(id), order))) > 0;
  c.spiral = spiralStart('topic', sel.order, known, sel.set.length, drillKnobs(c.pace));
}

/** A topic run that starts in key `k` (CoachBackground.startKey): it leads the keys and the spiral's set (the set keeps its
 *  size: the last key of the set waits). A level without that key keeps its own order. */
function startInKey(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order, k0: number): void {
  const k = ((k0 % 12) + 12) % 12;
  // (the player's own key: outside the keys of his level too, when the step has it)
  if (!c.keys.includes(k) && !levelKeys(levelOf(fam, c.steps[c.step]), order).some((x) => ((x % 12) + 12) % 12 === k)) return;
  c.keys = [k, ...c.keys.filter((x) => x !== k)];
  c.keyIdx = 0;
  if (!c.spiral) return;
  const sp = c.spiral;
  const level = levelOf(fam, c.steps[c.step]);
  const known = (id: string) => sp.slots.find((x) => x.id === id)?.acq ?? reachedBpm(achieved(items, drillOf(level, 0, Number(id), order))) > 0;
  c.spiral = spiralStart('topic', c.keys.map(String), known, sp.size, { acquire: sp.acquire ?? ACQUIRE_CLEAN, visitTakes: sp.visit ?? VISIT_TAKES });
}

/**
 * One slot as the one selection engine sees it (select.ts SelectCand), from its items (a key's specs on the topic axis, a
 * step's specs in its key on a list run): the gap = 1 − the weakest item's clean share of its target, the day last played,
 * the days played this week, and due = near its target (PASS_SHARE) with a measuring take due today and not yet passed.
 * The same achievement memory every module reads (the items' clean tempos), so switching module never resets a tempo.
 */
export function slotCand(id: string, i: number, drills: readonly Drill[], items: Record<string, ItemState>, now: number): SelectCand {
  const sts = drills.map((d) => ({ d, st: items[d.itemId] }));
  const share = sts.length ? Math.min(...sts.map(({ d, st }) => (st?.cleanBpm ?? 0) / Math.max(1, itemTargetBpm(d)))) : 0;
  const played = sts.filter((x) => !!x.st && x.st.takes > 0).map((x) => x.st!);
  const last = played.map((x) => (x.last ?? '').slice(0, 10)).sort().pop() ?? '';
  const week = new Set(played.flatMap((x) => (x.history ?? []).filter((h) => Date.parse(h.at) >= now - 7 * 86_400_000).map((h) => h.at.slice(0, 10)))).size;
  const due = played.length > 0 && share >= PASS_SHARE - 1e-9 && sts.some(({ d, st }) => !!st && measureDue(st, now) && !itemPass(st, itemTargetBpm(d), itemTargetBpm(d)).target);
  // owner 2026-12-22: at its target, owing a check and back for it (returns.ts): it opens the set (select.ts checkCarriers)
  const check = sts.some(({ d }) => checkBack(items, d.itemId, itemTargetBpm(d), now));
  return { id, order: i, gap: Math.max(0, 1 - Math.min(1, share)), last, week, ready: true, ...(due ? { due: true } : {}), ...(check ? { check: true } : {}) };
}

/**
 * The key axis on a list run (owner 2026-12-05, one engine, two axes; SPEC-SPIRAL-PRACTICE D4 / §2.6): the run's steps are
 * the slots — the assigned exercise and its forms, a daily-workout block's cells — from the step it resumes at. Owner
 * 2026-12-08: which slots rotate and in what order is the one selection engine's (select.ts pickSet, as on the other two
 * axes): the most needed by the session's minutes, the set in the list's order, a slot due for its measuring take first;
 * the rest join by need when a slot leaves. The run moves to the set's first slot when that is not where it stands. An
 * exercise played on an earlier day is acquired from the start. A list of one exercise walks as before.
 */
function armKeySpiral(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order): void {
  // (the steps after the plan's own — the reserve, FamilyDef.planned — rotate when the plan has run out, never before)
  const ids = c.steps.map((_, i) => i).filter((i) => i >= c.step && i < (fam.planned ?? c.steps.length));
  if (ids.length < 2) return;
  // (the return session's checks are asked in their order, one after the other: no rotation)
  if (ids.every((i) => (levelOf(fam, c.steps[i]) as CheckLevel).each)) return;
  const now = sessionStartOf(c);
  const keyOf = (l: LevelDef) => levelKeys(l, order)[0];
  const cands = ids.map((i) => {
    const l = levelOf(fam, c.steps[i]);
    const sc = slotCand(String(i), i, baseLevel(l).specs.map((_, sp) => drillOf(l, sp, keyOf(l), order)), items, now);
    // the level-gap term (owner 2026-12-17 late): the step's sub-area share, capped by the set (select.ts)
    const sub = subOf(l.id);
    const lg = sub ? c.subGap?.[sub] : undefined;
    return lg ? { ...sc, levelGap: lg } : sc;
  });
  const sel = pickSet(cands, sessionSlots(c.minutes ?? SESSION_MIN, !c.skilled), localDayOf(now), drillKnobs(c.pace).newMax, true);
  const first = Number(sel.order[0]);
  if (first !== c.step) toStep(fam, c, first, items, order);
  const known = (id: string) => {
    const l = levelOf(fam, c.steps[Number(id)]);
    return reachedBpm(achieved(items, drillOf(l, 0, keyOf(l), order))) > 0;
  };
  c.spiral = spiralStart('key', sel.order, known, sel.set.length, drillKnobs(c.pace));
}

/** After a main take on the key axis of a list run: the visit's record; a step passed leaves the set (its next one comes
 *  in); the visit's end moves to the next exercise, a return a notch under where it left off. */
function keyAxisNext(fam: FamilyDef, c0: CoachState, c: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, mg: MissGrade | null = null, now = Date.now()): void {
  // (a challenge take is never counted in a visit: its move was decided before it)
  if (!c.spiral || take.kind !== 'main' || take.warm || take.challenge || c0.probe) return;
  // the tidy streak a challenge needs (SPEC-CLIMB-SYNC §2.1, as on the topic axis)
  const ch0 = c.chal ?? { lastAt: -CHAL_GAP, eligible: 0, had: 0, fails: {} };
  const rv = runVerdict(m, mg, take.stage === null && stepQuality(m, take.drill) >= 0.6);
  c.chal = { ...ch0, run: runNext(ch0.run, take.drill.itemId, rv, false), ...(take.stage === null ? { recent: [...(ch0.recent ?? []), m.verdict === 'clean'].slice(-10) } : {}) };
  const was = String(c0.step);
  let s = c.spiral;
  if (s.cur !== was) s = { ...s, cur: was, visitTakes: 0, visitClean: 0 };
  if (checkHeld(fam, c0, c, take, m, items, order, s)) return;
  const stay = c.step === c0.step && c.at !== undefined ? c.at : Infinity;
  const leftAt = Math.min(stay, take.bpm, m.verdict === 'clean' || m.verdict === 'almost' ? Infinity : missBpm(take.bpm, notesPerBeat(take.drill), mg ?? missGrade(m)));
  let mv: SpiralMove = spiralTake(s, m.verdict === 'clean', take.stage === null, leftAt, notesPerBeat(take.drill), take.spec);
  s = spiralNote(mv.s, was, slotNoteOf(levelOf(fam, c0.steps[c0.step]), take, m, stay, sureOf(c, take.drill.itemId)));
  // (the coach went on to the step's next item: a return picks up there, never back on the one just finished)
  if (m.verdict === 'clean' && c.step === c0.step && c.spec !== take.spec) s = spiralItem(s, was, c.spec);
  // the coach promoted (the step's key clean at its tempo): the step passed and leaves the rotation
  const passed = c.promoted > c0.promoted;
  if (passed) {
    const d = spiralDone(s, was);
    s = d.s;
    mv = d.move ? d : { s, move: null };
  }
  c.spiral = s;
  const own = String(c.step);
  if (mv.move === null || (c.step !== c0.step && s.set.includes(own) && !s.slots.find((y) => y.id === own)?.done)) {
    // the coach moved on by its own rule (the next step it announced, a spot parked after 3 misses): the spiral follows it;
    // nothing left in the set: the coach's own step stands. An exercise played before this session resumes a notch under
    // where it left off.
    if (c.step === c0.step) return;
    c.spiral = { ...s, cur: own, visitTakes: 0, visitClean: 0, slots: s.slots.map((y) => (y.id === own ? { ...y, visits: y.visits + 1 } : y)) };
    const y = s.slots.find((z) => z.id === own);
    if (y?.at !== undefined) {
      c.at = slotReturnBpm(y);
      c.spec = Math.min(levelOf(fam, c.steps[c.step]).specs.length - 1, Math.max(0, y.spec ?? 0));
      c.demo = false;
    }
    return;
  }
  const to = Number(mv.move);
  const x = s.slots.find((y) => y.id === String(to));
  const fresh = !x || x.visits <= 1;
  // owner 2026-12-10 (one challenge app-wide): a clean visit may end on one challenge take on the exercise just played;
  // the move to the next exercise waits until after it
  if (c.step === c0.step) {
    const due = challengeDue(c, take, m, items, now, 'workout');
    if (due) {
      const spec = Math.min(levelOf(fam, c.steps[to]).specs.length - 1, Math.max(0, mv.spec ?? 0));
      c.chal = { ...c.chal!, pending: { keyIdx: c.keyIdx, spec, ...(mv.at !== undefined ? { at: mv.at } : {}), bpm: due.bpm, step: to, fresh, ep: due.ep, mod: 'workout' } };
      c.spec = take.spec;
      c.at = undefined;
      if (c.thin) c.thin = { ...c.thin, hold: false };
      return;
    }
  }
  toStep(fam, c, to, items, order);
  c.spec = Math.min(levelOf(fam, c.steps[to]).specs.length - 1, Math.max(0, mv.spec ?? 0));
  c.at = mv.at;
  c.peak = 0;
  c.stall = 0;
  c.over = false;
  c.demo = fresh;
}

/**
 * Owner 2026-12-22 (a list run's key axis): a check held clean at the target is all that exercise owes today. The level's next
 * item back for its own check (the other hand) comes at once; then the exercise leaves the rotation while another one still
 * waits for its first visit, so the block's minutes go to new work. A missed check, or nothing else waiting: the visit goes on.
 */
function checkHeld(fam: FamilyDef, c0: CoachState, c: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, s: Spiral): boolean {
  if (!take.coldCheck || m.verdict !== 'clean' || take.bpm < PASS_SHARE * itemTargetBpm(take.drill) - 1e-9) return false;
  const lv = levelOf(fam, c0.steps[c0.step]);
  const key = c0.keys[c0.keyIdx];
  const now = sessionStartOf(c);
  const more = lv.specs.findIndex((_, k) => {
    if (k === take.spec || isTwin(lv, k)) return false;
    const d = drillOf(lv, k, key, order);
    return !c.coldDone?.includes(d.itemId) && checkBack(items, d.itemId, itemTargetBpm(d), now);
  });
  const waits = s.slots.some((x) => x.id !== s.cur && !x.done && x.visits === 0);
  if (more < 0 && !waits) return false;
  let to = c0.step;
  if (more < 0) {
    const d = spiralDone(s, s.cur);
    c.spiral = d.s;
    if (d.move === null) return false;
    to = Number(d.move);
    toStep(fam, c, to, items, order);
    c.at = d.at;
    c.spec = Math.min(levelOf(fam, c.steps[to]).specs.length - 1, Math.max(0, d.spec ?? 0));
    c.demo = (d.s.slots.find((x) => x.id === d.move)?.visits ?? 1) <= 1;
  } else {
    c.spiral = s;
    if (c.step !== c0.step) toStep(fam, c, c0.step, items, order);
    c.keys = [...c0.keys];
    c.keyIdx = c0.keyIdx;
    c.spec = more;
    c.at = undefined;
  }
  c.peak = 0;
  c.stall = 0;
  c.over = false;
  return true;
}

/**
 * What the coach tells the planner about the slot just played (owner 2026-12-10, drills no-stall recs 3 and 4): the climb
 * step it made (`stay`: its next tempo on the same slot, Infinity = it moved on) and, clean at the level's target, the
 * tempo one step above that target.
 */
function slotNoteOf(level: LevelDef, take: CoachTake, m: TakeMetrics, stay: number, sure: boolean): { timed: boolean; clean: boolean; spec: number; step?: number; next?: number; over?: number; tg?: number } {
  const clean = m.verdict === 'clean';
  const target = targetBpmOf(level, take.drill);
  return {
    timed: take.stage === null,
    clean,
    spec: take.spec,
    ...(clean && Number.isFinite(stay) && stay > take.bpm + 0.5 ? { step: Math.round(stay - take.bpm) } : {}),
    // (the item done for now, its key gone round again: back where it was left, never a notch down a clean visit: ♩100, 96, 92, 88)
    ...(clean && sure ? { next: Math.round(Number.isFinite(stay) ? stay : take.bpm) } : {}),
    ...(clean && target > 0 && take.bpm >= target - 0.5 ? { over: Math.round(target) + ladderStep(target), tg: Math.round(target) } : {}),
  };
}

/** The item's ceiling (a missed challenge, SPEC-CLIMB-SYNC §2.4) in notes per second while it is fresh (30 days); 0 = none. */
const CEIL_DAYS_MS = 30 * 86_400_000;
const ceilNps = (st: ItemState | undefined, now: number): number => (st?.ceil && now - Date.parse(st.ceil.at) <= CEIL_DAYS_MS ? st.ceil.nps : 0);

/**
 * Step (f), owner 2026-12-05 (both axes share the challenge take; SPEC-CLIMB-SYNC §2.1–§2.3): at the end of a clean visit
 * on the topic axis — the visit's last take clean, at least 2 tidy clean takes in a row (quality ≥ 0.6), 6 takes since
 * the last challenge, fewer than 2 missed challenges on this item this session, never in a teacher's "exactly this" — one take in
 * three (a fixed draw from the session's start; the 4th eligible one for sure when none came yet) is a challenge: the
 * tempo reached × the spec's jump (keyCoach chalTarget: 1.6 × the largest step + 4 %, or halfway to a known ceiling), at
 * least two ladder steps up, no cap. Its ♩, or 0 = none.
 */
function challengeDue(c: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, now = Date.now(), module: ChalModule = 'topic'): { bpm: number; ep: ChalEpisode } | null {
  const ch = c.chal;
  // (never in a teacher's "exactly this", on an untimed or held take, a variation's take, a warm-up or measuring take)
  if (!ch || c.exact || m.verdict !== 'clean' || take.stage !== null || take.held || take.variation || take.warm || take.coldCheck) return null;
  const d = take.drill;
  const id = d.itemId;
  // (an item done for today, STRETCH_RUN clean takes past its target: nothing more is asked of it)
  if ((c.overN?.[id] ?? 0) >= STRETCH_RUN) return null;
  const npb = Math.max(0.25, notesPerBeat(d));
  const base = Math.max(take.bpm, reachedBpm(achieved(items, d, now)));
  const target = targetBpmOf(take.level, d) || itemTargetBpm(d) || base;
  // the size first (§3.6.3): nothing harder than the normal climb to try → no challenge (and no draw spent)
  const it = items[id];
  const cn = ceilNps(it, sessionStartOf(c));
  const ceil = cn > 0 ? { m: Math.round((cn * 60) / npb), e: it?.ceil?.e ? Math.round((it.ceil.e * 60) / npb) : base } : null;
  const sz0 = drillChalSize(d, { base, target, st: it, now, ceil, pace: c.pace });
  // (never one the climb itself asks next: that is no challenge, and missed it took the ask away. A mark over it, inside the cap)
  const over = c.at !== undefined && sz0.bpm > 0 && sz0.bpm <= c.at + 0.5 ? MAELZEL.find((x) => x > c.at! + 0.5) ?? 0 : sz0.bpm;
  const sz = over === sz0.bpm ? sz0 : { ...sz0, bpm: over <= CHAL_CAP * target ? over : 0, u: Math.log(over / target) };
  if (!sz.bpm) return null;
  // the one hazard (../challenge.ts chalDue): counts the eligible take and, on yes, the episode; never before the item's
  // measuring take of the day (a challenge is warm evidence)
  const coldPending = measureDue(it, sessionStartOf(c)) && !(c.coldDone ?? []).includes(id);
  // (the streak goes over from an item handed on: a strong learner who moves to new material every few takes had a streak of 2
  // there again and again, and met the first challenge minutes later than one who stayed)
  const own = runClean(ch.run, take.drill.itemId);
  const rec = ch.recent ?? [];
  const lastMiss = rec.lastIndexOf(false);
  const tidy = own >= 2 ? Math.max(own, rec.length - 1 - lastMiss) : own;
  if (!chalDue(ch, { module, tidy, takes: c.takes, fails: ch.fails[id] ?? 0, seed: sessionStartOf(c), startedAt: c.startedAt, now, minutes: c.minutes ?? SESSION_MIN, recent: ch.recent, pace: c.pace, stuck: (c.stall ?? 0) >= PLATEAU_TAKES, mat: id, coldPending })) return null;
  const ep = chalOpen(sz, { module, mat: id, area: chalAreaOf(chalInstOf(d)), base, target, lam: drillLambda(d), ...(m.src ? { src: m.src } : {}) });
  return { bpm: sz.bpm, ep };
}

/**
 * After a main take on the topic axis: the visit's record, and the next key when the visit ends (or a key passed and left
 * the set); a return resumes a notch under where that key left off. A new level opens a new spiral over its keys.
 */
function spiralNext(fam0: FamilyDef, c0: CoachState, c: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, mg: MissGrade | null = null, now = Date.now()): void {
  if (c.ks || !(c.rotate || c.spiral)) return;
  const fam = coachFamOf(fam0, c);
  if (c.spiral?.axis === 'key') return keyAxisNext(fam, c0, c, take, m, items, order, mg, now);
  if (c.step !== c0.step || c.family !== c0.family) {
    armSpiral(fam, c, items, order);
    return;
  }
  // the warm take is no evidence of where the key stands (review S1): it never counts in a visit nor sets its tempo;
  // a challenge take is never counted in a visit either (its move was decided before it)
  if (!c.spiral || take.kind !== 'main' || take.warm || take.challenge || c0.probe) return;
  const was = c0.keys[c0.keyIdx];
  let s = c.spiral;
  if (s.cur !== String(was)) s = { ...s, cur: String(was) };
  // where the key left off (review S2): after a miss the coach's next tempo (already the drop), never the missed tempo;
  // after a clean take the take itself (the climb's next tempo is not reached yet) — the lower of the two
  // (round 2 N-b: a key the coach parked after its third miss left at the drop after that miss too)
  const stay = c.keys[c.keyIdx] === was && c.at !== undefined ? c.at : Infinity;
  const leftAt = Math.min(stay, take.bpm, m.verdict === 'clean' || m.verdict === 'almost' ? Infinity : missBpm(take.bpm, notesPerBeat(take.drill), mg ?? missGrade(m)));
  let mv: SpiralMove = spiralTake(s, m.verdict === 'clean', take.stage === null, leftAt, notesPerBeat(take.drill), take.spec);
  s = spiralNote(mv.s, String(was), slotNoteOf(levelOf(fam, c.steps[c.step]), take, m, stay, sureOf(c, take.drill.itemId)));
  if (m.verdict === 'clean' && c.keys[c.keyIdx] === was && c.spec !== take.spec) s = spiralItem(s, String(was), c.spec);
  // the tidy streak a challenge needs (SPEC-CLIMB-SYNC §2.1: 2 clean takes in a row of quality ≥ 0.6)
  const ch0 = c.chal ?? { lastAt: -CHAL_GAP, eligible: 0, had: 0, fails: {} };
  const rv = runVerdict(m, mg, take.stage === null && stepQuality(m, take.drill) >= 0.6);
  c.chal = { ...ch0, run: runNext(ch0.run, take.drill.itemId, rv, false), ...(take.stage === null ? { recent: [...(ch0.recent ?? []), m.verdict === 'clean'].slice(-10) } : {}) };
  for (const k of c.passed.filter((x) => !c0.passed.includes(x))) {
    const d = spiralDone(s, String(k));
    s = d.s;
    if (d.move) mv = d;
  }
  c.spiral = s;
  const coachMoved = c.keys[c.keyIdx] !== was;
  if (!mv.move) {
    // the coach moved on by its own rule (a spot parked after 3 misses): the spiral follows it
    if (coachMoved) {
      const id = String(c.keys[c.keyIdx]);
      c.spiral = { ...s, cur: id, visitTakes: 0, visitClean: 0, slots: s.slots.map((x) => (x.id === id ? { ...x, visits: x.visits + 1 } : x)) };
      // a key played before this session's visit resumes a notch under where it left (round 2 N-b: never the memory's
      // start above the drop after a miss)
      const x = s.slots.find((y) => y.id === id);
      if (x?.at !== undefined && c.step === c0.step) {
        c.at = slotReturnBpm(x);
        c.spec = Math.min(levelOf(fam, c.steps[c.step]).specs.length - 1, Math.max(0, x.spec ?? 0));
      }
    }
    return;
  }
  const to = Number(mv.move);
  const j = c.keys.indexOf(to);
  if (j < 0 || (to === was && !coachMoved)) return;
  const level = levelOf(fam, c.steps[c.step]);
  const spec = Math.min(level.specs.length - 1, Math.max(0, mv.spec ?? 0));
  // step (f): a clean visit may end on one challenge take above the tempo reached; the move waits until after it
  const due = challengeDue(c, take, m, items, now);
  if (due) {
    c.chal = { ...c.chal!, pending: { keyIdx: j, spec, ...(mv.at !== undefined ? { at: mv.at } : {}), bpm: due.bpm, ep: due.ep, mod: 'topic' } };
    c.keyIdx = c0.keyIdx;
    c.spec = take.spec;
    c.at = undefined;
    if (c.thin) c.thin = { ...c.thin, hold: false };
    return;
  }
  c.keyIdx = j;
  c.spec = spec;
  c.at = mv.at;
  c.up = 0;
  c.run = 0;
  c.misses = 0;
  c.almost = 0;
  c.slower = 0;
  c.peak = 0;
  c.stall = 0;
  c.over = false;
}

const ctxOfCoach = (inst: HubInst, selector: 'coach.start' | 'coach.next'): OfferCtx => ({ selector, mode: 'plan', course: storedCourse(inst), day: '' });

/** Class H: is any spec of the level allowed (each on its own row)? */
function coachAllows(fam: FamilyDef, level: LevelDef, items: Record<string, ItemState>, inst: HubInst, selector: 'coach.start' | 'coach.next'): boolean {
  return !!gateLevel(fam.id, level, hubLearner(inst, items).learner, ctxOfCoach(inst, selector));
}

/**
 * The coach's start through class H (C23): today's rule (the first level from `from` that is not done — `solid`, and for
 * a level with per-row edges every open row solid by its own drills) and then the redirect. null = the family has no
 * explicit edge (today's start, unchanged).
 */
function coachPick(fam: FamilyDef, items: Record<string, ItemState>, order: Order, inst: HubInst, from: number, selector: 'coach.start' | 'coach.next', now?: number): ClassHPick | null {
  if (!fam.levels.some((l) => hasEdgesInto(`tech:${l.id}`))) return null;
  const { fams, learner } = hubLearner(inst, items);
  const ctx = ctxOfCoach(inst, selector);
  const done = (l: LevelDef): boolean => solid(l, items, order) && (rowGroups(fam.id, l, learner, ctx)?.every((g) => !g.open || solid(g.level, items, order)) ?? true);
  const easy = easyLevels(fam, items, order, now);
  let i = fam.levels.findIndex((l) => l.level >= from && !easy.has(l.id) && !done(l));
  if (i < 0) i = fam.levels.findIndex((l) => !done(l));
  if (i < 0) i = fam.levels.length - 1;
  const p = classH(fams, fam, fam.levels[i], learner, ctx);
  // the screen's own family object (it may be filtered for the player's setup) when the pick stays in it
  return p.fam.id === fam.id ? { ...p, fam } : p;
}

/** The ladder a class H pick runs on: the family (narrowed level swapped in, `via`) and the step. */
function ladderOf(screen: FamilyDef, p: ClassHPick): { fam: FamilyDef; step: number; via?: FamilyDef } {
  const base = p.fam.id === screen.id ? screen : p.fam;
  const step = Math.max(0, base.levels.findIndex((l) => l.id === p.level.id));
  const narrowed = base.levels[step] !== p.level;
  const fam = narrowed ? { ...base, levels: base.levels.map((l, k) => (k === step ? p.level : l)) } : base;
  return { fam, step, ...(fam !== screen ? { via: fam } : {}) };
}

/**
 * While the coach serves the source of an unmet edge (C23): its keys that reached the target on an earlier day but are
 * not closed first (one more day closes them), then the rest not closed; "passed" = closed in that key (the edge's key
 * rule counts closed keys, not keys clean at the start tempo).
 */
function srcKeysOf(level: LevelDef, items: Record<string, ItemState>, order: Order, now: number): { keys: number[]; passed: number[] } {
  const day = localDayOf(now);
  const all = levelKeys(level, order);
  const closed = (k: number) => level.specs.every((_, i) => {
    const d = drillOf(level, i, k, order);
    return itemStatusIn(items, d.itemId, d.startBpm, targetBpmOf(level, d)) === 'closed';
  });
  const earlier = (k: number) => level.specs.some((_, i) => {
    const d = drillOf(level, i, k, order);
    const s = items[d.itemId];
    return !!s && (s.cleanBpm ?? 0) >= targetBpmOf(level, d) * 0.95 - 0.5 && localDayOf(s.last ?? '') < day;
  });
  const passed = all.filter(closed);
  const open = all.filter((k) => !passed.includes(k));
  return { keys: [...open.filter(earlier), ...open.filter((k) => !earlier(k)), ...passed], passed };
}

/** Clean takes a lead-in asks for (SPIRAL D1 "acquired": 2 clean pulsed takes), shared over its specs (RH, LH). */
export const LEAD_CLEAN = 2;
/** A lead-in's tempo: the catch-up share of the source item's reached tempo (tempoRule CATCH_UP, §9.2b) — comfortable,
 *  never its fastest, and the climb from there catches up. */
const LEAD_EASE = CATCH_UP;

/** What a lead-in plays: the edge, its key offset, and the source level narrowed to the specs the target needs. */
interface LeadSrc {
  edge: PrereqEdge;
  off: number;
  family: string;
  level: LevelDef;
}

/** The edges a lead-in can serve: an owner-named edge into another family (the scale before its arpeggio) and the Harmony
 *  prerequisite of a Comping / Solo step (SPEC-LH-FOUNDATIONS §7) — never a flow edge (the class H redirect keeps those). */
const isLeadEdge = (x: PrereqEdge): boolean => x.source === 'owner' || x.source === 'needs';

type HandsOf = { hands?: string };
/** The source specs with the hands the target level needs, one per hand in the target's order (RH, LH / HT), at most 2. */
function leadSpecs(src: LevelDef, target: LevelDef): LevelDef['specs'] {
  const need: string[] = [];
  for (const sp of target.specs) {
    const h = (sp as HandsOf).hands ?? 'R';
    if (!need.includes(h)) need.push(h);
  }
  const out: LevelDef['specs'] = [];
  for (const h of need) {
    const sp = src.specs.find((x) => ((x as HandsOf).hands ?? 'R') === h);
    if (sp && out.length < 2) out.push(sp);
  }
  return out;
}

/**
 * The lead-in source of a level (owner 2026-12-05): the level is blocked (no spec allowed) only by owner-named musical
 * edges, and the first one's source lives in another family. Its source level is the first of the edge's sources with
 * the hands the target needs (arpeggios-1, each hand → scales-1 RH and LH; arpeggios-3, hands together → scales-3).
 * null = no lead-in (not blocked, or blocked by a flow edge: the class H redirect stays for those).
 */
function leadSrcOf(fam: FamilyDef, level: LevelDef, items: Record<string, ItemState>, inst: HubInst, selector: 'coach.start' | 'coach.next', k = 0): LeadSrc | null {
  if (!hasEdgesInto(`tech:${level.id}`)) return null;
  const { fams, learner } = hubLearner(inst, items);
  const ctx = ctxOfCoach(inst, selector);
  if (gateLevel(fam.id, level, learner, ctx)) return null;
  // every spec held only by owner-named edges (a two-row level, arpeggios-3 / -6: the major scale edge on its major
  // specs, the minor scale edge on its minor ones — review N1) or by the Harmony prerequisite ('needs', SPEC-LH-FOUNDATIONS
  // §7: the closed step is never served as the main item; its Harmony step comes first as an announced lead-in)
  const unmet = level.specs.map((_, j) => specVerdict(fam.id, level, j, learner, ctx).unmet.filter(isRows13));
  if (unmet.some((rows) => !rows.length || rows.some((x) => !isLeadEdge(x)))) return null;
  const sk = Math.max(0, Math.min(level.specs.length - 1, k));
  // a spec on both rows (arpeggios-3's triads) is judged on the major row first: its own kind picks the edge here — a
  // minor triad leads in with the minor scale, a major one with the major scale
  const sp0 = level.specs[sk] as LevelDef['specs'][number] & { minor?: boolean; kind?: string };
  const unmetOwner = (x: PrereqEdge) => isRows13(x) && isLeadEdge(x) && !edgeMet(x, learner);
  // an owner-named edge first; the Harmony prerequisites in teaching order (needsOf: ascending level, then path rating), never
  // the NEEDS table's feature order (k-sharm-74's 9th / 13th would come before the tenths and shells — owner 2026-12-17)
  const cands = edgesInto(`tech:${level.id}`, { group: sp0.minor ? 'minor' : 'major', kind: String(sp0.kind ?? '') }).filter(unmetOwner);
  const taught = needsOf(level.id);
  const ranked = (x: PrereqEdge) => { const i = taught.indexOf(x.from[0].node.replace(/^tech:/, '')); return i < 0 ? 99 : i; };
  const e = cands.find((x) => x.source === 'owner') ?? [...cands].sort((a, b) => ranked(a) - ranked(b))[0] ?? unmet[sk][0];
  // the hands of the specs of the same kind (the minor specs' lead-in has the minor specs' hands)
  const row = specRowOf(fam.id, sp0);
  const target = { ...level, specs: level.specs.filter((sp) => specRowOf(fam.id, sp) === row && !!(sp as { minor?: boolean }).minor === !!sp0.minor) };
  let first: LeadSrc | null = null;
  for (const f of e.from) {
    const h = levelHome(fams, f.node);
    if (!h || h.fam.id === fam.id) continue;
    const specs = leadSpecs(h.level, target);
    if (specs.length) return { edge: e, off: f.off ?? 0, family: h.fam.id, level: { ...h.level, specs } };
    first ??= { edge: e, off: f.off ?? 0, family: h.fam.id, level: { ...h.level, specs: h.level.specs.slice(0, 1) } };
  }
  return first;
}

/**
 * Does the run's current level need a lead-in in its current key? Not when the edge is met in the key by its formal rule
 * (closed here or in 2 other keys), nor by this session's lead-in, nor by the key session's work on the same source items
 * (its coordination stages A-1 / A-2 … are those very items, passed on one clean take: SPEC-KEY-SESSION-2 D2) — evidence
 * for this decision only; the level-closing rule is unchanged.
 */
function leadFor(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order): CoachState['lead'] | null {
  if (!c.gate || c.ks || coachFamOf(fam, c).id !== fam.id) return null;
  const level = levelOf(fam, c.steps[c.step]);
  const key = c.keys[c.keyIdx];
  if (key === undefined) return null;
  const L = leadSrcOf(fam, level, items, c.gate.inst, 'coach.next', c.spec);
  if (!L) return null;
  const at = (((key + L.off) % 12) + 12) % 12;
  if (!levelKeys(L.level, order).includes(at)) return null;
  const tag = `${L.level.id}:${at}`;
  if (c.leadOk?.includes(tag) || c.leadTried?.includes(tag)) return null;
  // one Harmony lead-in per session (the lowest unmet; the rest on later sessions): the run reaches its own step quickly
  if (L.edge.source === 'needs' && c.needsLead) return null;
  if (edgeMet(L.edge, hubLearner(c.gate.inst, items).learner, key)) return null;
  if (L.level.specs.every((_, k) => (items[drillOf(L.level, k, at, order).itemId]?.stages?.length ?? 0) > 0)) return null;
  return { family: L.family, level: L.level, key: at, spec: 0, clean: 0, misses: 0, first: true, arp: fam.id === 'arpeggios', ...(L.edge.source === 'needs' ? { needs: true } : {}) };
}

/** Arm a lead-in for the take the run is about to ask for (no other side take, none running). */
function armLead(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order): void {
  if (c.lead || c.side) return;
  const l = leadFor(fam, c, items, order);
  if (l) {
    c.lead = l;
    if (l.needs) c.needsLead = true;
  }
}

/** After the lead-in: on to the level itself in the same key. */
const leadDone = (arp: boolean, needs = false): T2 => (needs ? { en: 'That step is clean. Now the exercise.', he: 'השלב נקי. עכשיו התרגיל.' } : arp ? { en: 'The scale is clean. Now its arpeggio.', he: 'הסולם נקי. עכשיו הארפג׳ שלו.' } : { en: 'The scale is clean. Now the exercise.', he: 'הסולם נקי. עכשיו התרגיל.' });

/**
 * Owner 2026-12-05 (the re-check kept the run on the scale all day): a run on the source of an owner-named edge in
 * another family (a run saved before the lead-ins) goes back to the family it started in as soon as the source is clean
 * in a key in this session — the cross-session "closed" rule never holds a run inside a session. null = not such a run
 * (or the origin's level is free now: gatedNext's own return handles that).
 */
function backToOrigin(screen: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order): { step: number; tag: string; off: number } | null {
  if (!c.gate || !c.src || !c.origin || c.origin.family !== screen.id || c.family === screen.id) return null;
  const p = coachPick(screen, items, order, c.gate.inst, c.gate.from, 'coach.next');
  const head = p?.chain?.[0];
  const blocked = head ? screen.levels.find((l) => l.id === head) : undefined;
  if (!blocked) return null;
  const L = leadSrcOf(screen, blocked, items, c.gate.inst, 'coach.next');
  if (!L || L.family !== c.family) return null;
  return { step: screen.levels.indexOf(blocked), tag: `${L.level.id}:${c.keys[c.keyIdx]}`, off: L.off };
}

/** The line that opens a lead-in: why the scale comes first, in this key. */
function leadLineOf(lead: NonNullable<CoachState['lead']>, d: Drill): T2 {
  // a Harmony prerequisite: the line names the step and why it comes first (the closed step's "Needs: X", spoken)
  if (lead.needs) {
    const n0 = stepShortName(lead.level.id) ?? { en: 'a Harmony step', he: 'שלב בהרמוניה' };
    // the step's own name, not its second clause ("Rootless A / B ii–V–I, then in the Charleston")
    const n = { en: n0.en.replace(/, then .*$/, ''), he: n0.he.replace(/, ואז .*$/, '') };
    return { en: `${PHRASES.leadNeeds.en} First ${n.en}, then the exercise.`, he: `${PHRASES.leadNeeds.he} קודם ${n.he}, ואז התרגיל.` };
  }
  // review N2: the scale's name only ("A♭ major", "C blues"), whatever the title's shape ("C blues scale, 1 oct" too)
  const en0 = d.title.en.split(/ · |, /)[0].replace(/\s+scale\b.*$/i, '').trim();
  const he0 = d.title.he.split(/ · |, /)[0].replace(/^סולם\s+/, '').replace(/\s+סולם\b.*$/, '').trim();
  const head = lead.arp ? PHRASES.leadArp : PHRASES.leadOn;
  const then = lead.arp ? { en: `First the ${en0} scale, then its arpeggio.`, he: `קודם סולם ${he0}, ואז הארפג׳ שלו.` } : { en: `First the ${en0} scale, then the exercise.`, he: `קודם סולם ${he0}, ואז התרגיל.` };
  return { en: `${head.en} ${then.en}`, he: `${head.he} ${then.he}` };
}

/**
 * coach.next through class H (C23): on an edge source, the class H rule again from the run's start family (a still
 * blocked original level redirects to the next link of the chain; met → the original family's level); otherwise the
 * next level in catalogue order the gate allows. 'stay' = keep going through this level's keys (as at a top step).
 */
function gatedNext(screen: FamilyDef, fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order): { fam: FamilyDef; step: number; via?: FamilyDef; src: boolean; origin?: string } | 'stay' {
  const g = c.gate!;
  if (c.src) {
    const p = coachPick(screen, items, order, g.inst, g.from, 'coach.next');
    if (!p) return 'stay';
    if (p.fam.id === c.family && p.level.id === c.steps[c.step]) return 'stay';
    const m = ladderOf(screen, p);
    return { ...m, src: !!p.chain, ...(m.fam.id !== screen.id ? { origin: screen.id } : {}) };
  }
  const base = fam.id === screen.id ? screen : (hubLearner(g.inst, items).fams.find((f) => f.id === fam.id) ?? fam);
  const easy = easyLevels(base, items, order, sessionStartOf(c));
  for (let j = c.step + 1; j < base.levels.length; j++) {
    const lv = base.levels[j];
    if (easy.has(lv.id)) continue;
    // owner 2026-12-05: a level held only by an owner-named edge into another family is served whole, with lead-ins
    const nl = gateLevel(base.id, lv, hubLearner(g.inst, items).learner, ctxOfCoach(g.inst, 'coach.next')) ?? (base.id === screen.id && leadSrcOf(base, lv, items, g.inst, 'coach.next') ? lv : null);
    if (!nl) continue;
    const f2 = nl === lv ? base : { ...base, levels: base.levels.map((l, k) => (k === j ? nl : l)) };
    return { fam: f2, step: j, ...(f2 !== screen ? { via: f2 } : {}), src: false, ...(c.origin ? { origin: c.origin.family } : {}) };
  }
  return 'stay';
}

/** The step's next item after one that was too easy: the first one that is other material (its minor row, another kind,
 *  another numbered figure such as the next Hanon: the easy one says nothing of it) or asks more (hands together after a hand alone, or a
 *  clearly higher target speed x complexity), else the other hand; null = the step has nothing harder in it. */
const HARDER = 1.15;
function harderSpec(level: LevelDef, spec: number, key: number, order: Order): number | null {
  const asks = (k: number): number => {
    const d = drillOf(level, k, key, order);
    return targetBpmOf(level, d) * notesPerBeat(d) * complexityOf(d).score;
  };
  const hands = (k: number): string => (level.specs[k] as HandsOf).hands ?? 'R';
  const matter = (k: number): string => {
    const s = level.specs[k] as { kind?: string; minor?: boolean; scale?: string; option?: number };
    return `${s.kind ?? ''}|${!!s.minor}|${s.scale ?? ''}|${s.option ?? 0}`;
  };
  const now = asks(spec);
  let other: number | null = null;
  for (let k = spec + 1; k < level.specs.length; k++) {
    if (matter(k) !== matter(spec) || (hands(k) === 'RL' && hands(spec) !== 'RL') || asks(k) > HARDER * now) return k;
    if (other === null && hands(spec) !== 'RL' && hands(k) !== hands(spec)) other = k;
  }
  return other;
}

/** Move the session to another step (promotion or the probe): its keys, starting in a key just played. */
function toStep(fam: FamilyDef, c: CoachState, step: number, items: Record<string, ItemState>, order: Order): LevelDef {
  c.step = step;
  if (c.walk && !c.entered?.includes(step)) c.entered = [...(c.entered ?? []), step];
  c.at = undefined;
  const nl = levelOf(fam, c.steps[c.step]);
  const kp0 = c.src ? srcKeysOf(nl, items, order, Date.now()) : keysOf(nl, items, order, !!c.exact);
  const kp = { ...kp0, keys: chosenKeys(nl, kp0.keys, c.subW, !!c.walk || !!c.exact) };
  const first = c.keys[0];
  c.keys = [first, ...kp.keys.filter((k) => k !== first)].filter((k) => levelKeys(nl, order).includes(k));
  if (!c.keys.length) c.keys = kp.keys;
  c.passed = kp.passed;
  c.passedNow = 0;
  c.keyIdx = 0;
  c.spec = 0;
  c.up = 0;
  c.run = 0;
  c.slower = 0;
  c.misses = 0;
  c.almost = 0;
  return nl;
}

// ───────────────────────── the balance between the hands (owner 2026-12-24, practice/handTurn.ts) ─────────────────────────
// The rule itself (whose turn, for how long, who opens) is practice/handTurn.ts, for every module. Here only this coach's side of
// it: which items of the step are still open, where each hand's form was left, and the move.

const dotted = (d: T2): T2 => ({ en: /[.!?]$/.test(d.en) ? d.en : `${d.en}.`, he: /[.!?]$/.test(d.he) ? d.he : `${d.he}.` });
/** The hands that work in a take. Only a keyboard exercise has a form for each hand (registry twoHandsOn): the others use both, whatever their spec says. */
export const workHands = (d: Drill): Hands => (twoHandsOn(drillInst(d)) && !onKit(d) && !d.sung ? handsServed(d) : 'RL');
/** The exercise a take's time belongs to: the key session's rung, else the step (in any key). */
const handExOf = (c: CoachState, take: Pick<CoachTake, 'level' | 'stageInfo' | 'kind' | 'variation'>): string =>
  take.stageInfo?.rung ?? (take.kind === 'main' && !take.variation ? take.level.id : take.variation ? (c.steps[c.step] ?? take.level.id) : take.level.id);
/** The length of what a take played (ms); free time by the beats at an easy pace, as the matrix estimates it. */
const musicMs = (t: Pick<CoachTake, 'drill' | 'bpm' | 'stage'>): number => (t.stage === 'free' ? t.drill.beats * 1100 : (t.drill.beats * 60_000) / Math.max(1, t.bpm));

const curKey = (c: CoachState): number => c.keys[c.keyIdx];
const itemOf = (level: LevelDef, c: CoachState, k: number, order: Order): string => drillOf(level, k, curKey(c), order).itemId;
/** The step's items not done yet in this key. */
const openItems = (level: LevelDef, c: CoachState, order: Order): number[] => level.specs.map((_, k) => k).filter((k) => !c.hand?.fin.includes(itemOf(level, c, k, order)));
/** The item is done for today: its target (and its stretch), or its limit (`back`: the ♩ it would come back at after a rest). */
function finishItem(c: CoachState, id: string, back?: number): void {
  if (!c.hand) return;
  c.hand = { ...c.hand, fin: c.hand.fin.includes(id) ? c.hand.fin : [...c.hand.fin, id], open: c.hand.open.filter((x) => x !== id) };
  if (back !== undefined) c.hand = { ...c.hand, lim: { ...c.hand.lim, [id]: (c.hand.lim[id] ?? 0) + 1 }, place: { ...c.hand.place, [id]: { at: back } } };
}
/** The other hand's items that met their limit and may be tried again now (`always`: there is no other exercise to go to). */
const rested = (level: LevelDef, c: CoachState, order: Order, always: boolean): number[] =>
  level.specs.map((_, k) => k).filter((k) => {
    const id = itemOf(level, c, k, order);
    const n = c.hand?.lim[id] ?? 0;
    return !!c.hand?.fin.includes(id) && n > 0 && (always || n <= LIMIT_BACK);
  });
/** The step's items in this key are open again (it is done and may come round once more). */
function freshLap(level: LevelDef, c: CoachState, order: Order): void {
  if (!c.hand) return;
  const ids = new Set(level.specs.map((_, k) => itemOf(level, c, k, order)));
  c.hand = { ...c.hand, fin: c.hand.fin.filter((x) => !ids.has(x)), open: c.hand.open.filter((x) => !ids.has(x)) };
}
/** Go to item `k` of the step in this key: where it was left in this session, else its own start. */
function toItem(c: CoachState, level: LevelDef, k: number, items: Record<string, ItemState>, order: Order): void {
  const id = itemOf(level, c, k, order);
  const p = c.hand?.place[id];
  c.spec = k;
  // (a miss never raises the tempo: one met since, in a review of the spot, caps it, as tempoOf does)
  c.at = p?.at === undefined ? undefined : Math.min(p.at, missCap(items[id], sessionStartOf(c)));
  c.up = p?.up ?? 0;
  c.peak = p?.peak ?? 0;
  c.stall = p?.stall ?? 0;
  c.run = 0;
  c.slower = 0;
  c.misses = 0;
  c.almost = 0;
  if (c.thin) c.thin = { ...c.thin, hold: false };
}
/**
 * The step's next item once the one at `c.spec` is done: the other hand's form of it first; then the step's own order; then what a
 * turn left before it was done. `harder`: the item was too easy, the first harder one goes before all that. Null: all done.
 */
function nextSpec(level: LevelDef, c: CoachState, order: Order, harder = false): number | null {
  const open = openItems(level, c, order);
  if (harder) {
    const h = harderSpec(level, c.spec, curKey(c), order);
    if (h !== null && open.includes(h)) return h;
  }
  const other = otherHand(level, c.spec, open);
  if (other !== null) return other;
  const n = baseLevel(level).specs.length;
  const from = isTwin(level, c.spec) ? (twinOf(level, c.spec) ?? c.spec) : c.spec;
  return open.find((k) => k > from && k < n) ?? open.find((k) => k < n && !!c.hand?.open.includes(itemOf(level, c, k, order))) ?? null;
}
/** The two hands' shares on the exercise's items `a` and its other-hand form `b` (their tempi compare only when they are twins). */
function pairShares(level: LevelDef, c: CoachState, a: number, b: number | null, items: Record<string, ItemState>, order: Order, now: number): { R: number; L: number } {
  if (b === null || twinOf(level, a) !== b) return { R: 1, L: 1 };
  const reach = (k: number) => reachedOf(items[itemOf(level, c, k, order)], now);
  return handOf(level, a) === 'R' ? handShares({ R: reach(a), L: reach(b) }) : handShares({ R: reach(b), L: reach(a) });
}
/** A twin served for the balance is over once the hand the step asks for is done and this one had its share. */
function twinDone(level: LevelDef, c: CoachState, order: Order, items: Record<string, ItemState>, now: number): boolean {
  const t = twinOf(level, c.spec);
  if (t === null || !c.hand?.fin.includes(itemOf(level, c, t, order))) return false;
  return handServed(c.hand, level.id, handOf(level, c.spec) as OneHand, pairShares(level, c, c.spec, t, items, order, now));
}
/** Where the item just played stands, kept for its hand's next turn (read before the rotation moves the run on). */
function keepPlace(c0: CoachState, c: CoachState, take: CoachTake): void {
  if (!c.hand || take.kind !== 'main' || take.warm || take.challenge || take.stage !== null || c.step !== c0.step || curKey(c) !== curKey(c0) || c.family !== c0.family || c.spec !== take.spec) return;
  const p: HandPlace = { at: c.at ?? take.bpm, up: c.up, peak: c.peak, stall: c.stall };
  c.hand = { ...c.hand, place: { ...c.hand.place, [take.drill.itemId]: p } };
}
/** The hand an exercise opens on (the run just came to it): practice/handTurn.ts openingHand over its open items. */
function openOnHand(level: LevelDef, c: CoachState, items: Record<string, ItemState>, order: Order, now: number): boolean {
  const mine = handOf(level, c.spec);
  const o = otherHand(level, c.spec, openItems(level, c, order));
  if (o === null || (mine !== 'R' && mine !== 'L') || workHands(drillOf(level, c.spec, curKey(c), order)) !== mine) return false;
  const past = (k: number) => {
    const d = drillOf(level, k, curKey(c), order);
    return practisedMs(items[d.itemId], (d.beats * 60_000) / Math.max(1, d.startBpm));
  };
  const want = openingHand(c.hand, { ex: level.id, shares: pairShares(level, c, c.spec, o, items, order, now), past: mine === 'R' ? { R: past(c.spec), L: past(o) } : { R: past(o), L: past(c.spec) }, dflt: mine });
  if (want === mine) return false;
  toItem(c, level, o, items, order);
  return true;
}
/**
 * After a take, once the coach and the rotation have set what comes next: the other hand's turn ('hand'), another exercise in place
 * of one that has no other form ('exercise'), or nothing to change (null). Never before the item's measuring or warm-up take, over a
 * review, a lead-in, a challenge or the level check, nor in a teacher's "exactly this" (the teacher chose the order).
 */
function handTurn(fam0: FamilyDef, c0: CoachState, c: CoachState, take: CoachTake, items: Record<string, ItemState>, order: Order, now: number, freeOk: FreeOk, ok: boolean): 'hand' | 'exercise' | null {
  if (!c.hand || c.exact || c.side || c.lead || c.probe || c.chal?.pending || c0.side || c0.lead) return null;
  const fam = coachFamOf(fam0, c);
  const level = levelOf(fam, c.steps[c.step]);
  if (level.confirm || !c.keys.length) return null;
  if (c.step !== c0.step || curKey(c) !== curKey(c0) || c.family !== c0.family) {
    openOnHand(level, c, items, order, now);
    return null;
  }
  const h = workHands(take.drill);
  if (c.spec !== take.spec || take.kind !== 'main' || h === 'RL' || c.thin?.hold) return null;
  const nt = coachTakeCore(fam0, c, items, order, freeOk);
  if (nt.coldCheck || nt.warm || nt.confirm) return null;
  const others = c.spiral?.axis === 'key' ? c.spiral.set.filter((x) => x !== String(c.step) && !c.spiral!.slots.find((y) => y.id === x)?.done).length : 0;
  const left = (c.minutes ?? SESSION_MIN) * 60_000 - (now - c.startedAt);
  const mine = handOf(level, c.spec) as OneHand;
  const only = others === 0 && (c.walk ? walkNext(c) === null : c.keys.length < 2 && c.step + 1 >= c.steps.length);
  const o = otherHand(level, c.spec, openItems(level, c, order)) ?? otherHand(level, c.spec, rested(level, c, order, only));
  if (o !== null && mine === h) {
    if (!turnOver(c.hand, { ex: level.id, h: mine, shares: pairShares(level, c, c.spec, o, items, order, now), left: left / (others + 1), ok })) return null;
    const oid = itemOf(level, c, o, order);
    c.hand = { ...c.hand, fin: c.hand.fin.filter((x) => x !== oid), open: [...c.hand.open.filter((x) => x !== take.drill.itemId), take.drill.itemId] };
    toItem(c, level, o, items, order);
    return 'hand';
  }
  // one hand by nature, or its other hand is done: another exercise after the exercise's part of the block (a list run only: By topic
  // stays with the exercise the learner chose, and its keys rotate; the rotation of a set already moves between exercises)
  if (!c.walk || others > 0 || walkNext(c) === null) return null;
  const t = twinOf(level, c.spec);
  if (inEachHand(level) && !handServed(c.hand, level.id, h, pairShares(level, c, c.spec, t, items, order, now))) return null;
  const seen = new Set(c.entered ?? []);
  if (!exerciseOver(c.hand, { ex: level.id, left, waiting: c.steps.filter((_, i) => i !== c.step && !seen.has(i)).length })) return null;
  const to = walkTo(fam, c, walkNext(c)!, items, order);
  c.demo = true;
  openOnHand(to, c, items, order, now);
  return 'exercise';
}

/** The run goes to a step (a reserve step is outside the rotation: the run walks the rest in a line). */
function walkTo(fam: FamilyDef, c: CoachState, to: number, items: Record<string, ItemState>, order: Order): LevelDef {
  if (c.spiral && c.plannedN !== undefined && to >= c.plannedN) c.spiral = undefined;
  return toStep(fam, c, to, items, order);
}

/**
 * Owner 2026-12-23: the exercise a list run goes on to when its own is done — the first step it has not been on (the plan's
 * own, in its order, then the reserve in the order the planner gave: the same area at the learner's level by need, then
 * another area due today). Null: nothing is left, the block ends.
 */
export function walkNext(c: Pick<CoachState, 'step' | 'steps' | 'entered'>): number | null {
  const seen = new Set(c.entered ?? []);
  for (let i = 0; i < c.steps.length; i++) if (i !== c.step && !seen.has(i)) return i;
  return null;
}

/** The plan's own step count and the place in it ("2 of 4"): null on a reserve step or a one-step run (the plan ran out: no count). */
export function planPlace(c: Pick<CoachState, 'step' | 'steps' | 'plannedN'>): { at: number; of: number } | null {
  const of = c.plannedN ?? c.steps.length;
  return of < 2 || c.step >= of ? null : { at: c.step + 1, of };
}

/**
 * The stage of an item in the coach: rubato first (2 clean free takes, 1 in quarters) for the step's first key; a key
 * after it shares the motion and the fingering pattern — one clean free take, then its tempo.
 */
export function coachStage(level: LevelDef, spec: number, drill: Drill, items: Record<string, ItemState>, order: Order): RubatoStage | null {
  const base = rubatoStage(items[drill.itemId], drill);
  if (!base) return null;
  // owner 2026-11-27: also the same pattern in a key outside this level (a one-key assignment in E♭ after B♭)
  const known = specDrills(level, spec, order).some((d) => d.itemId !== drill.itemId && (cleanAtTempo(items[d.itemId], d) || (items[d.itemId]?.rubato?.free ?? 0) >= RUBATO_CLEAN)) || patternBest(drill, items) >= drill.startBpm - 0.5;
  if (!known) return base;
  return (items[drill.itemId]?.rubato?.free ?? 0) >= 1 ? null : 'free';
}

/**
 * Past the basics, a new item still gets one free (rubato) take: never played clean (no clean tempo, no clean free take
 * yet), its pattern not clean in another key, and the item has a free-time form.
 */
export function skilledFree(drill: Drill, items: Record<string, ItemState>): boolean {
  const s = items[drill.itemId];
  if (!hasRubato(drill) || s?.rubato?.skipped) return false;
  if ((s?.cleanBpm ?? 0) > 0 || (s?.rubato?.free ?? 0) >= 1) return false;
  return patternBest(drill, items) < drill.startBpm - 0.5;
}

/** After a clean free take that finishes the coach's shortened rubato: the item's rubato marked done. */
export function rubatoDoneByCoach(s: ItemState, drill: Drill): ItemState {
  return { ...s, rubato: { free: Math.max(RUBATO_CLEAN, s.rubato?.free ?? 0), quarters: hasQuarters(drill) ? Math.max(QUARTERS_CLEAN, s.rubato?.quarters ?? 0) : s.rubato?.quarters ?? 0 } };
}

/** Whether an item can be played in free time here (a microphone can't follow chords in free time …); default yes. */
export type FreeOk = (d: Drill) => boolean;

/**
 * Owner 2026-12-14: a daily-workout run resumed after a cold break (storage/coachRun.ts) opens with one declared warm-up —
 * the take it was about to ask for, played at the warm-up engine's tempo (warmUp.ts warmUnder: 80 % of the tempo reached,
 * at least a mark under the take) — and then asks for exactly the takes it would have. null: no warm-up fits (an untimed,
 * challenge, probe or variation take, a take already a warm-up, an item never played clean); the flag drops at the next take.
 */
function resumeWarmTake(fam0: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order, freeOk: FreeOk): CoachTake | null {
  const t = coachTake(fam0, { ...c, resumeWarm: undefined }, items, order, freeOk);
  if (t.stage !== null || t.warm || t.challenge || t.probe || t.variation || t.own || t.kind === 'warmup' || t.kind === 'lead') return null;
  // the one warm-up engine (tempo/warm.ts): the run checked the cold break itself (`resume`)
  const p = c.resumeWarm?.redo !== undefined ? { bpm: c.resumeWarm.redo, max: WARM_MAX } : warmPlan({ ref: reachedBpm(achieved(items, t.drill, sessionStartOf(c))), next: t.bpm, now: sessionStartOf(c), resume: true, floor: MIN_BPM });
  if (!warmOn(p) || p.bpm >= t.bpm) return null;
  const w = p.bpm;
  const f = w / t.bpm;
  const { thin: _t, held: _h, coldCheck: _c, play, nps, ...rest } = t;
  const drill: Drill = t.thin ? (({ click: _k, gap: _g, ...r }) => r as Drill)(t.drill) : t.drill;
  return { ...rest, drill, bpm: w, demo: false, warm: true, declared: true, resumeWarm: true, ...(play ? { play: { per: play.per, bpm: Math.max(MIN_BPM, Math.round(play.bpm * f)) } } : {}), ...(nps !== undefined ? { nps: nps * f } : {}) };
}
/** The resumed run's warm-up taken: a miss plays it once more, a notch lower; then the run is exactly as it was saved. */
function resumeWarmAfter(c0: CoachState, take: CoachTake, m: TakeMetrics): CoachNext {
  const nx = warmNext({ bpm: take.bpm, max: WARM_MAX }, c0.resumeWarm?.redo === undefined ? 1 : 2, m, { npb: notesPerBeat(take.drill), floor: MIN_BPM });
  if (nx !== 'handBack') return { state: { ...c0, resumeWarm: { redo: nx.bpm } }, line: PHRASES.warmAgain, end: false };
  const { resumeWarm: _w, ...state } = c0;
  const clean = m.verdict === 'clean';
  return { state: state as CoachState, line: clean ? { he: 'חימום נקי. עכשיו בטמפו.', en: 'Warm-up clean. Now at tempo.' } : { he: 'זה היה החימום. עכשיו בטמפו.', en: 'That was the warm-up. Now at tempo.' }, end: false };
}

/** The take the coach asks for now. */
export function coachTake(fam0: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order, freeOk: FreeOk = () => true): CoachTake {
  return withPlay(coachTakeCore(fam0, c, items, order, freeOk));
}

/**
 * Owner 2026-12-18 (Hanon No. 6: the card said ♩79→99 in 8ths, the first take showed ♩30 in 16ths): ONE note-value rule for
 * every timed take - the step card's (levelTempo.ts), the key session's (setPulse), the list run's and this one - stages.ts playOf: the
 * step's own notes, 8ths when the 16ths' ♩ would sit under 60. The take keeps `bpm` (the item's own ♩, what the ladder
 * records); `play` names the note value and ♩ it is played and shown in, as the key session's takes do. Free time and
 * quarters (their own stages) and a take that already says it are left alone; an item played in its own value says nothing.
 */
function withPlay(t: CoachTake): CoachTake {
  if (t.play || t.stage) return t;
  const play = takePlay(t.drill, t.bpm);
  return play ? { ...t, play } : t;
}

function coachTakeCore(fam0: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order, freeOk: FreeOk): CoachTake {
  // owner 2026-12-06: an armed variation take comes first (both coaches; variation.ts)
  if (c.vary?.pending) return varyTake(c.vary.pending);
  if (c.resumeWarm) {
    const w = resumeWarmTake(fam0, c, items, order, freeOk);
    if (w) return w;
  }
  if (c.ks) return ksTake(fam0, c, items, order, freeOk);
  const fam = coachFamOf(fam0, c);
  if (c.lead) {
    // owner 2026-12-05: the scale before its arpeggio, in this key — pulsed, at a comfortable tempo (under the best clean
    // tempo, never above the target); a miss only ever lowers it (lead.at)
    const L = c.lead;
    const drill = drillOf(L.level, L.spec, L.key, order);
    const s0 = st(items, drill);
    const r0 = reachedOf(s0, sessionStartOf(c));
    const comfy = r0 > 0 ? Math.max(drill.startBpm, Math.round(r0 * LEAD_EASE)) : drill.startBpm;
    // (a miss never raises the tempo: the item's miss today in another module caps it too — achievement.ts missCap)
    const bpm = Math.max(30, Math.round(Math.min(L.at ?? Math.min(targetBpmOf(L.level, drill), comfy), missCap(s0, sessionStartOf(c)))));
    return { drill, level: L.level, stage: null, bpm, demo: false, kind: 'lead', spec: L.spec, ...(L.first ? { leadLine: leadLineOf(L, drill) } : {}) };
  }
  if (c.side && c.side.kind === 'review') {
    const level = levelOf(fam, c.steps[c.side.step]);
    const drill = drillOf(level, c.side.spec, c.side.key, order);
    const stage0 = !freeOk(drill) ? null : coachStage(level, c.side.spec, drill, items, order);
    // (I4: a review of a spot missed in quarters comes back in quarters, not at a timed tempo over it)
    const stage = c.side.kind === 'review' && c.side.miss?.quarters && c.side.miss.id === drill.itemId && stage0 === null && freeOk(drill) ? ('quarters' as const) : stage0;
    // the shared memory (achievement.ts): a notch under the tempo reached here, by whichever module reached it
    const start = startBpm(items, drill, targetBpmOf(level, drill), sessionStartOf(c), learnerAt(c.subW, drill));
    // a miss never raises the tempo (I4): a weak spot's review no faster than the take it was missed at
    // — and once a quarters take has answered that miss, still no faster than the item's last timed miss today
    // (achievement.ts missCap, as the lead's take)
    const back = Math.min(c.side.miss?.id === drill.itemId ? Math.min(start, c.side.miss.bpm) : start, missCap(items[drill.itemId], sessionStartOf(c)));
    return { drill, level, stage, bpm: stage === 'quarters' ? QUARTERS_BPM : back, demo: false, kind: c.side.kind, spec: c.side.spec };
  }
  const level = levelOf(fam, c.steps[c.step]);
  const drill = drillOf(level, c.spec, c.keys[c.keyIdx], order);
  // §6.6: a planned confirmation take — once, at the step's target, after the count-in (no ladder, warm-up or free time)
  if (level.confirm && !c.confirmDone?.includes(level.id)) return { drill, level, stage: null, bpm: targetBpmOf(level, drill), demo: false, kind: 'main', spec: c.spec, confirm: true };
  // step (f): the challenge take at the end of a clean visit — its own tempo, the full click, no cap
  if (c.chal?.pending) return { drill, level, stage: null, bpm: c.chal.pending.bpm, demo: false, kind: 'main', spec: c.spec, challenge: true, ...(c.chal.pending.follow ? { follow: c.chal.pending.follow } : {}) };
  // Past the basics: straight to the item's tempo (SPEC-COACH-2 §3.3) — but an item never played clean gets one free
  // take first (owner: every new technique item starts rubato, then the tempo ladder; as keyCoach's never-clean rung)
  const stage = !freeOk(drill) ? null : !c.skilled ? coachStage(level, c.spec, drill, items, order) : skilledFree(drill, items) ? 'free' : null;
  const work = stage === 'quarters' ? QUARTERS_BPM : tempoOf(c, level, drill, items);
  // SPEC-WARMUP (tempo/warm.ts, the one warm-up engine): an item's first take in a new session (its last take ≥ COLD_GAP_H
  // before this session) is its declared warm-up, at least a mark under the take after it (the measuring take at last
  // time's finishing tempo when due, else the working tempo); an in-session return gets none; the clean takes climb from there
  const st0 = items[drill.itemId];
  // (an item left well under its written start, which the start engine now opens higher (a clean slow take, or similar work far above
  // it): measuring it at that slow tempo says nothing — ♩30 a third time for the owner's triads, 2026-12-22)
  const end0 = measureDue(st0, sessionStartOf(c)) ? measureBpm(st0, sessionStartOf(c), itemTargetBpm(drill)) : 0;
  const slowEnd = end0 > 0 && end0 < SLOW_END * drill.startBpm && work > end0 + 0.5;
  const after = !slowEnd && measureDue(st0, sessionStartOf(c)) && !c.coldDone?.includes(drill.itemId) ? measureBpm(st0, sessionStartOf(c), itemTargetBpm(drill)) || work : work;
  // (owner 2026-12-22: an item at its target that owes checks opens on the check itself: returns.ts checkFirst)
  const check1 = stage === null && c.at === undefined && !c.probe && !c.coldDone?.includes(drill.itemId) && !c.warmDone?.includes(drill.itemId) && checkFirst(items, drill.itemId, itemTargetBpm(drill), sessionStartOf(c), c.takes);
  // (an item never played whose evidence is another form of it: that form's last take says whether the hands are cold — no
  // warm-up in the middle of a session that has just played its sibling)
  const hereA = stage === null && c.at === undefined ? achieved(items, drill, sessionStartOf(c)) : null;
  const plan = stage === null && c.at === undefined && !c.probe && !check1 && !c.warmDone?.includes(drill.itemId) ? warmPlan({ st: st0, ...(st0?.last ? {} : { last: hereA!.keyAt }), ref: Math.max(hereBpm(hereA!), slowEnd ? work : 0), next: after, now: sessionStartOf(c) }) : null;
  const first = warmOn(plan);
  // the item's warm take missed — once more, a notch lower (warmNext; then on, whatever it does)
  if (c.warmRedo !== undefined && stage === null && !c.probe) return { drill, level, stage, bpm: c.warmRedo, demo: false, kind: 'main', spec: c.spec, warm: true, declared: true };
  // SPEC-SPIRAL-PRACTICE §2.5 the cold check (review B1): the item's first pulsed take while it is cold (§4.1: no
  // qualifying take of it in the hour before the session, none since, no warm-up on it today) is the cold measurement,
  // not a warm-up on the same item — that would warm the item and no take of it would be cold that day. Full click, at
  // max(normal start, 0.95 × the item's target) once its best reached 0.95 × the target.
  // (the session's very first take stays its warm-up — owner 2026-12-05: never straight at a high tempo; owner Q42
  // 2026-12-06 "80% warm-up then last tempo": on the SAME item, the measuring take right after it — L-149, 2026-12-08)
  // Owner Q44/Q46 (2026-12-06): the cold check is the measuring take — due (warmUp.ts measureDue: a finishing tempo from an
  // earlier day, none measured today) and played at last time's finishing tempo, whatever the warm-up did (a measurement
  // never moves with the warm-up); one per item and session.
  if (!first && !slowEnd && stage === null && !c.probe && !c.coldDone?.includes(drill.itemId) && measureDue(items[drill.itemId], sessionStartOf(c))) {
    const bpm = Math.max(MIN_BPM, measureBpm(items[drill.itemId], sessionStartOf(c), itemTargetBpm(drill)) || work);
    return { drill, level, stage, bpm, demo: false, kind: 'main', spec: c.spec, coldCheck: true };
  }
  const warm = first;
  const bpm = warm ? (plan as WarmOn).bpm : work;
  if (warm) return { drill, level, stage, bpm, demo: c.demo, kind: 'main', spec: c.spec, warm: true, declared: true };
  const lv = stage === null && !c.probe ? thinLv(c, drill) : 0;
  const k = clickLadder(c.thin)[lv];
  if (lv > 0) return { drill: withClick(drill, k), level, stage, bpm, demo: false, kind: 'main', spec: c.spec, thin: k, ...(c.thin?.hold ? { held: true } : {}) };
  return { drill, level, stage, bpm, demo: c.demo, kind: 'main', spec: c.spec };
}

/**
 * The tempo of a main take: the item's start point — its goal, or just under its best clean tempo, or (past the basics)
 * near the share of the target the last passed item reached — climbed by this visit's steps, eased by "slower", never
 * past the target.
 */
function tempoOf(c: CoachState, level: LevelDef, drill: Drill, items: Record<string, ItemState>): number {
  const target = targetBpmOf(level, drill);
  // owner 2026-12-05 (By key → By topic went back to the start): a learner already past the level target here climbs from
  // where they are (climbCap: 10 % above the best reached in this key), never capped back down to the target
  const reach = climbCap(items, drill, target);
  // (owner 2026-12-22: a climb already past the target follows the step rule, up to OVER_MAX — 10 % over the best is no
  // limit on material that is easy, its best is only the take just played)
  const cap = c.over ? Math.max(target, overRoof(c, drill, target, items)) : (c.at ?? 0) > target + 0.5 ? Math.max(reach, Math.round(target * OVER_MAX)) : reach;
  // the last take set it: a clean one climbed, a slower one eased (owner 2026-11-27: never the same tempo twice)
  if (c.at) return Math.max(30, Math.min(cap, Math.round(c.at)));
  // The one start rule (achievement.ts startBpm): a notch under the tempo reached in this key by ANY module (the key
  // session, a list run, today's plan, the level test …), else the same exercise in another key (capped at the target),
  // else the item's own start — never the ladder's goal above what was reached (the audit: a list run's goal had become
  // the coach's start). Owner 2026-12-05 ("the click started right away at a very high tempo"): so the run's first take
  // is never its fastest, and a missed first take eases from there (SLOWER), never back up to a goal.
  // The share of the target reached earlier in the run carries only into an item with its own clean history (the hands
  // are warm), never above the level target.
  const here = reachedBpm(achieved(items, drill, sessionStartOf(c)));
  const start = startBpm(items, drill, target, sessionStartOf(c), learnerAt(c.subW, drill));
  // (a notch under the share carried: the one rule's single drop, §9.2b)
  const npb = notesPerBeat(drill);
  const carry = c.skilled && c.carry && here > 0 ? Math.min(target, afterMiss(Math.round(target * c.carry), npb)) : 0;
  // (a miss never raises the tempo: the item's miss today, in this module or another, caps its first take here — missCap)
  let b = Math.min(cap, Math.max(start, carry), missCap(items[drill.itemId], sessionStartOf(c)));
  // each "a little slower" (after a few "almost"s) is the one rule's single drop (§9.2b, tempoRule missBpm "one")
  for (let k = 0; k < c.slower; k++) b = missBpm(b, npb, { grade: 'one' });
  return Math.max(30, Math.min(cap, Math.round(b)));
}

/**
 * The next tempo after a clean take (owner 2026-11-26/27): every clean take climbs, by how clean it was and from where
 * (stepCap: up to +20 % at 2 notes a second, less when faster), and always at least 2 ♩ — never the same tempo again.
 */
export function climbFrom(bpm: number, m: TakeMetrics, drill: Drill, cap: number, o: UpCtx = {}): number {
  // SPEC-CLIMB-SYNC §9.2b: the step is tempoRule's (tempoStep, its own quality — no floor of the coach's own: the same take
  // climbs the same in every context, AUDIT-UNIFY); here only the grid — whole ♩, at least 2 ♩ up
  const npb = Math.max(0.25, notesPerBeat(drill));
  const st = tempoStep({ ...m, verdict: 'clean' }, { drill, nps: (bpm * npb) / 60, ...o });
  return Math.min(cap, Math.max(bpm + 2, Math.round((st.nps * 60) / npb)));
}

/** Clean with room to spare: the timing well inside its limits, no stops, no wrong notes. */
export function easyTake(m: TakeMetrics, drill: Drill): boolean {
  if (m.verdict !== 'clean' || m.timingSD === null || m.timingSD === undefined) return false;
  const th = thresholds(bandOfBpm(drill, m.bpm || drill.startBpm));
  return (m.wrong ?? 0) === 0 && (m.hesitations ?? 0) === 0 && m.timingSD <= 0.6 * th.sd && (m.handsAbs === null || m.handsAbs === undefined || m.handsAbs <= 0.6 * th.hands);
}

/** What a missed take missed, in a few words: owner rule 2026-12-11 — the one diagnosis (engine/diagnose/missWhy.ts),
 *  what was measured and what it should have been (never "Not yet." or "The time wavered" alone). */
export function missLine(m: TakeMetrics): T2 {
  const d = missWhy(m);
  return { en: d.en, he: d.he };
}
/** A coach line whose head is the bare verdict word ("Not yet." / "Almost.") with the diagnosis in its place (shown,
 *  said in English, Hebrew shown only — SPEC-DIAGNOSTIC-FEEDBACK §6.1); the rest of the line (what comes next) stays. */
export function withDiag(l: CoachLine, m: TakeMetrics): CoachLine {
  const d = missLine(m);
  const heads = [PHRASES.notYet, PHRASES.almost];
  const h = heads.find((x) => l.en.startsWith(x.en));
  const dot = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
  const en = h ? `${dot(d.en)}${l.en.slice(h.en.length)}` : `${dot(d.en)} ${l.en}`;
  const he = h && l.he.startsWith(h.he) ? `${dot(d.he)}${l.he.slice(h.he.length)}` : `${dot(d.he)} ${l.he}`;
  const say = l.say ? (h && l.say[0] === h.en ? [dot(d.en), ...l.say.slice(1)] : [dot(d.en), ...l.say]) : undefined;
  const sayHe = l.sayHe ? (h && l.sayHe[0] === h.he ? l.sayHe.slice(1) : l.sayHe) : undefined;
  return { ...l, en, he, ...(say ? { say } : {}), ...(sayHe ? { sayHe } : {}), quietHe: true };
}

const PRAISE: T2[] = [
  { he: 'נקי.', en: 'Clean.' },
  { he: 'יפה.', en: 'Nice.' },
  { he: 'מצוין.', en: 'Great.' },
];

export interface CoachNext {
  state: CoachState;
  /** The coach's line: how it went, and what comes next (`say`: its fixed phrases, spoken one by one). */
  line: CoachLine;
  /** The session is over (its time is up). */
  end: boolean;
  /** The limit rule fired on this item (BUILD-PLAN §0.2): its best clean tempo becomes "a ceiling for now". */
  ceiling?: { itemId: string; bpm: number };
  /** SPEC-KEY-SESSION-2 §4.3: items whose passed stages changed (the screen saves them). */
  items?: ItemState[];
  /** SPEC-VARIATION-STEPS §2.6: items whose owed step-down returns changed (the screen saves `owed` on the item; null: none left). */
  owedItems?: { itemId: string; owed: StepOwed | null }[];
  /** SPEC-CLIMB-SYNC §9.2a: the take's miss grade (absent after a clean / "almost" take). */
  grade?: MissGradeName;
  /** §9.2a "reset": the screen OFFERS "Show me" (one tap plays it; the next take starting skips it) — never played by itself. */
  showMe?: true;
  /** §9.2a fatigue: a short-break suggestion — the screen pauses before the next count-in (Resume continues). */
  rest?: true;
  /** §9.2a the same bar missed twice: a spot fix on this bar (0-based of the drill played) replaced the drop. */
  spot?: number;
}

/** The next key of the step that is not yet passed (wrapping); the current one when all are. */
function nextKeyIdx(c: CoachState): number {
  for (let k = 1; k <= c.keys.length; k++) {
    const j = (c.keyIdx + k) % c.keys.length;
    if (!c.passed.includes(c.keys[j])) return j;
  }
  return (c.keyIdx + 1) % c.keys.length;
}

/**
 * After a take: the coach's next state and line. `items` = the item states after the take was saved (its ladder,
 * its rubato stage).
 */
export function coachAfter(fam0: FamilyDef, c0: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, now = Date.now(), freeOk: FreeOk = () => true, voided?: { line: CoachLine }): CoachNext {
  const nx0 = coachAfterIn(fam0, c0, take, m, items, order, now, freeOk, voided);
  // the slump rule reads the last 10 TIMED takes (challenge.ts CHAL_SLUMP), whatever kind they were: a returning, measuring or
  // warm take left no verdict there (each axis noted its own main takes only), so a block after a run of misses still got an
  // episode (I18, 2026-12-23)
  const missed = take.stage === null && !take.challenge && !voided && !nx0.state.ks && nx0.state.chal?.recent === c0.chal?.recent;
  const nx: CoachNext = missed ? { ...nx0, state: { ...nx0.state, chal: { lastAt: -CHAL_GAP, eligible: 0, had: 0, fails: {}, ...nx0.state.chal, recent: [...(c0.chal?.recent ?? []), m.verdict === 'clean'].slice(-10) } } } : nx0;
  // (a key session keeps its counters on its own state: By topic opened from it reads them too)
  const ch0 = nx.state.ks?.chal ?? nx.state.chal;
  chalSessionNote(ch0?.recent, now, ch0, nx.state.takes);
  // the owed step-down returns that changed go to the screen with the items they belong to (saved as ItemState.owed)
  const ch = owedChanges(c0.owed, nx.state.owed);
  return ch.length ? { ...nx, owedItems: ch } : nx;
}
function coachAfterIn(fam0: FamilyDef, c0: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, now = Date.now(), freeOk: FreeOk = () => true, voided?: { line: CoachLine }): CoachNext {
  // SPEC-DIAGNOSTIC-FEEDBACK §5.3 (S3): a void, before the ks dispatch — the state unchanged but the key session's
  // `visitTakes` (every counter held, no ceiling; `demo` stays, so the retake replays it); at the time's end the summary
  if (voided) return coachVoid(fam0, c0, voided.line, now);
  // the learner's own beat, re-read on every plain MIDI take (a time-feel take reads against the latest)
  if (m.beatPlace) c0 = { ...c0, placeBase: { b: m.beatPlace.b, bpm: m.beatPlace.bpm } };
  // owner 2026-12-14: the warm-up a resumed run opens with is answered here, for both coaches; any other first take drops it
  if (c0.resumeWarm) {
    if (take.resumeWarm) return resumeWarmAfter(c0, take, m);
    const { resumeWarm: _w, ...rest } = c0;
    c0 = rest as CoachState;
  }
  // owner 2026-12-24 (practice/handTurn.ts): the take's practice time joins its hand's, whatever kind of take it was
  c0 = { ...c0, hand: noteHandTake(c0.hand, { ex: handExOf(c0, take), hands: workHands(take.drill), elapsed: Math.max(0, now - c0.startedAt), musicMs: musicMs(take) }) };
  // SPEC-PRACTICE-LOOP §3.7: a take at the learner's own tempo (coachOwnTake), the same for both coaches
  if (take.own) return ownAfter(fam0, c0, take, m, items, order, now, freeOk);
  if (c0.ownSlow) {
    const { ownSlow: _s, ...rest } = c0;
    c0 = rest as CoachState;
  }
  // owner 2026-12-06 (variation.ts): a variation take keeps the plain item's ladder untouched; a plain take may arm one
  if (take.variation && c0.vary?.pending) return varyAfter(fam0, c0, take, m, items, order, freeOk, now);
  const nx = coachAfterCore(fam0, c0, take, m, items, order, now, freeOk);
  return varyArm(fam0, c0, take, m, items, order, now, freeOk, nx);
}

function coachAfterCore(fam0: FamilyDef, c0: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, now: number, freeOk: FreeOk): CoachNext {
  if (c0.ks) return ksAfter(fam0, c0, take, m, items, order, now, freeOk);
  const fam = coachFamOf(fam0, c0);
  const clean = m.verdict === 'clean';
  const c: CoachState = { ...c0, takes: c0.takes + 1, clean: c0.clean + (clean ? 1 : 0), sinceReview: c0.sinceReview + 1, demo: false };
  // §2.5: one cold check per item and session
  if (take.coldCheck) c.coldDone = [...(c0.coldDone ?? []), take.drill.itemId];
  // SPEC-CLIMB-SYNC §9.2a: the size of the drop follows the size of the miss (tempoRule missGrade) — graded once here, in
  // the item's own speed; the visit's memory (misses in a row, the bars) and today's last clean speed kept on the state
  const gid = take.drill.itemId;
  const npbT = Math.max(0.25, notesPerBeat(take.drill));
  const tNps = (take.bpm * npbT) / 60;
  const timed = take.stage === null;
  const bars = timed && !clean && m.perNote?.length ? missBars(m, (b) => barOfBeat(take.drill, b)) : null;
  const itNow = items[gid];
  // (the cold check keeps its own rule, PI §6.2א: not clean → today starts a little lower, no grade)
  /** The coach's start tempo for this item (a "reset" with no clean take today goes back to it: missGrade ctx.start). */
  const startOf = (): number => coachTake(fam0, { ...c, at: undefined, side: null, lead: undefined }, items, order, freeOk).bpm;
  // a warm-up (the session's warm take, a side warm-up) is no evidence: no grade, no clean pulse, no day start
  const warmish = !!take.warm || take.kind === 'warmup';
  // (a challenge take is no miss evidence at all — src/engine/challenge.ts: a missed one costs nothing, no miss run)
  const chalTake = !!take.challenge && !!c0.chal?.pending;
  const mg: MissGrade | null = timed && !clean && m.verdict !== 'almost' && !take.coldCheck && !chalTake
    ? missGrade(m, { nps: tNps, best: itNow?.cleanBpm ? (itNow.cleanBpm * npbT) / 60 : undefined, lastClean: c0.lastClean?.[gid], reliable: itNow ? (reachedOf(itNow, now) * npbT) / 60 : undefined, run: c0.miss?.id === gid ? c0.miss : null, bars, warm: warmish, start: (startOf() * npbT) / 60 })
    : null;
  if (timed && !chalTake) c.miss = nextMissRun(c0.miss, gid, m.verdict, mg, bars, tNps);
  if (timed && !clean && m.verdict !== 'almost' && !warmish && !chalTake) c.missN = (c0.missN ?? 0) + 1;
  if (timed && !clean && !warmish && !chalTake && c0.overN?.[gid]) c.overN = { ...c0.overN, [gid]: 0 };
  if (timed && clean && !warmish && !chalTake) c.lastClean = { ...(c0.lastClean ?? {}), [gid]: tNps };
  const graded = (n: CoachNext): CoachNext => (mg && mg.grade !== 'hold' ? { ...n, grade: mg.grade, ...(mg.showMe ? { showMe: true as const } : {}) } : mg ? { ...n, grade: mg.grade, ...(mg.rest ? { rest: true as const } : {}), ...(mg.showMe ? { showMe: true as const } : {}), ...(mg.spot !== undefined ? { spot: mg.spot } : {}) } : n);
  if (timed && !warmish && !chalTake && !c0.dayStart?.[gid]) {
    c.dayStart = { ...(c0.dayStart ?? {}), [gid]: tNps };
    c.dayBest = { ...(c0.dayBest ?? {}), [gid]: ((itNow?.cleanBpm ?? 0) * npbT) / 60 };
  }
  if (mg && mg.counts && mg.grade !== 'hold') c.missLow = { ...(c0.missLow ?? {}), [gid]: Math.min(c0.missLow?.[gid] ?? Infinity, tNps) };
  const missedNps = (c.missLow ?? c0.missLow)?.[gid];
  /** §9.2b: the climb's context, the one helper every caller uses (tempoRule stepCtx): best, ceiling, today's start,
   *  reliable; the target added where the climb is still under it. */
  const stepMul = drillKnobs(c.pace).stepMul;
  const upCtx: UpCtx = { ...stepCtx(itNow, { npb: npbT, now, startNps: (c.dayStart ?? c0.dayStart)?.[gid], missedNps }), ...(stepMul > 1 ? { stepMul } : {}) };
  const praise = PRAISE[c.takes % PRAISE.length];
  const timeUp = now - c.startedAt >= (c.minutes ?? SESSION_MIN) * 60_000;
  // The click thins as the time holds (owner 2026-11-27): THIN_EVERY clean takes at a level → the same tempo with a
  // thinner click; a miss with a thinner click → one level back.
  let thinBack: T2 | null = null;
  if (c.thin) c.thin = { ...c.thin, hold: false };
  // (only a click the thinning itself put on the drill is stripped to find the plain drill: a drill with a click mode of its own — a
  // comp played with the click on 2 and 4 — is not thinnable, exactly as coachTake judges it, so the ladder never steps
  // and announces "now the click only on 1 and 3" for a take that comes back identical)
  const plain = take.thin ? { ...take.drill, click: undefined, gap: undefined } : take.drill;
  if (c.thin && take.kind === 'main' && take.stage === null && !take.warm && !take.challenge && !c0.probe && clickThinnable(plain)) {
    const lad = clickLadder(c.thin);
    const lv = thinLv(c0, plain);
    const run = (c0.thin?.id === take.drill.itemId && c0.thin.lv === lv ? c0.thin.run : 0) + (clean ? 1 : 0);
    c.thin = { ...c.thin, id: take.drill.itemId, lv, run };
    if (clean && run >= THIN_EVERY && lv + 1 < lad.length) c.thin = { ...c.thin, lv: lv + 1, run: 0, hold: true };
    else if (!clean && m.verdict !== 'almost' && lv > 0) {
      c.thin = { ...c.thin, lv: lv - 1, run: 0 };
      const s = clickSay(lad[lv - 1]);
      thinBack = lv - 1 === 0 ? { he: 'קליק מלא.', en: 'Full click.' } : { he: `חוזרים: ${s.he}.`, en: `Back to ${s.en}.` };
    }
  }
  const holdLine = (line: T2): T2 => {
    const k = clickLadder(c.thin)[c.thin?.lv ?? 0];
    // (one short line, WK-03: the next take's announcement then says nothing more — announce)
    return { he: `${line.he} עכשיו ${clickSay(k).he}.`, en: `${line.en} Now ${clickSay(k).en}.` };
  };
  // (quiet: the line already names what comes next — a new step's title — so no announcement is added: one short line)
  const next = (line0: T2, quiet = false): CoachNext => {
    if (thinBack) line0 = { he: `${line0.he} ${thinBack.he}`, en: `${line0.en} ${thinBack.en}` };
    // the topic axis of the spiral: every take is fed to it, passed keys leave the set, and a visit's end moves to the next
    // key a notch under where it left (owner 2026-12-05; review S3: before a weak-spot review can take the turn)
    if (!timeUp) {
      keepPlace(c0, c, take);
      spiralNext(fam0, c0, c, take, m, items, order, mg, now);
      // the balance between the hands (practice/handTurn.ts): the other hand's form next, or another exercise
      const turn = handTurn(fam0, c0, c, take, items, order, now, freeOk, clean);
      if (turn) {
        const v = clean ? praise : dotted(missLine(m));
        if (turn === 'hand') line0 = v;
        else {
          const to = levelOf(coachFamOf(fam0, c), c.steps[c.step]).title;
          line0 = { he: `${v.he} שלב חדש: ${to.he}. קודם נקשיב.`, en: `${v.en} New step: ${to.en}. Listen first.` };
          quiet = true;
        }
        if (thinBack) line0 = { he: `${line0.he} ${thinBack.he}`, en: `${line0.en} ${thinBack.en}` };
      }
    }
    const line = line0;
    // A weak spot comes back every few takes (never over a new step's first take).
    if (!timeUp && !c.side && !c.lead && !c.demo && c.weak.length && c.sinceReview >= REVIEW_EVERY) {
      const w = c.weak[0];
      const lv = levelOf(fam, c.steps[w.step]);
      const d = drillOf(lv, 0, w.key, order);
      // (the take just missed is this spot's own item, slower than the miss it was saved with: the review comes back no
      // faster than that one — I4; the struggling learner missed G at ♩44 and its review came at the spot's older ♩48)
      const miss = !clean && take.stage === null && take.drill.itemId === d.itemId && !(w.miss && w.miss.id === d.itemId && w.miss.bpm <= take.bpm) ? missOf(take).miss : w.miss;
      c.side = { kind: 'review', step: w.step, key: w.key, spec: 0, ...(miss ? { miss } : {}) };
      c.sinceReview = 0;
      if (c.thin) c.thin = { ...c.thin, hold: false };
      return { state: c, line: { he: `${line.he} חוזרים לנקודה קשה: ${titleHead(d.title.he)}.`, en: `${line.en} Back to a hard spot: ${titleHead(d.title.en)}.` }, end: false };
    }
    // fix list 2026-12-02 item 7: the session's last line is the take's verdict and the summary — never a step forward
    // it will not take ("Faster.", "New step", "Same tempo, now …" announced, then another exercise)
    if (timeUp) return { state: c, line: summary(fam0, c, clean ? praise : { he: `${missLine(m).he}.`, en: `${missLine(m).en}.` }), end: true };
    // a new key or level that needs its scale first: the lead-in (owner 2026-12-05)
    armLead(fam0, c, items, order);
    const t = coachTake(fam0, c, items, order, freeOk);
    if (quiet) return { state: c, line, end: false };
    return { state: c, line: { he: `${line.he} ${announce(t, 'he', take)}`.trim(), en: `${line.en} ${announce(t, 'en', take)}`.trim() }, end: false };
  };

  /** Owner 2026-12-23: this exercise is finished for the block — on to another one this run has not been on, or the block ends. */
  const walkOn = (): CoachNext | null => {
    if (!c.walk) return null;
    const to = walkNext(c);
    if (to === null) {
      c.at = undefined;
      return { state: c, line: summary(fam0, c, praise), end: true };
    }
    const nl = walkTo(fam, c, to, items, order);
    c.demo = true;
    return next({ he: `${praise.he} שלב חדש: ${nl.title.he}. קודם נקשיב.`, en: `${praise.en} New step: ${nl.title.en}. Listen first.` }, true);
  };

  // SPEC-LEVEL-TEST-ADAPTIVE §6.6: a quick confirmation take answers once — clean confirms the step (and what it builds on,
  // practice/unconfirmed.ts), a miss makes it an ordinary learning step; either way the walk moves on (no level drops)
  if (take.confirm) {
    c.confirmDone = [...(c0.confirmDone ?? []), take.level.id];
    c.at = undefined;
    c.misses = 0;
    c.almost = 0;
    c.slower = 0;
    c.up = 0;
    // the return session's check asks every item of the step (each hand); after the last one, a missed step is practised
    if ((take.level as CheckLevel).each) {
      if (clean && c.spec + 1 < take.level.specs.length) {
        c.confirmDone = c0.confirmDone;
        c.spec++;
        return next(praise);
      }
      if (!clean) c.checkMissed = [...(c0.checkMissed ?? []), c.step];
      const back = c.checkMissed?.[0];
      if (!timeUp && c.step + 1 >= c.steps.length && back !== undefined && back !== c.step) {
        toStep(fam, c, back, items, order);
        c.demo = true;
        return next(clean ? praise : RUN_LINES.confirmMiss(missLine(m)));
      }
    }
    if (!timeUp && c.step + 1 < c.steps.length) {
      const nl = toStep(fam, c, c.step + 1, items, order);
      c.demo = true;
      const tail = nextTail(nl.title);
      return next(clean ? RUN_LINES.clean(tail) : RUN_LINES.confirmMiss(missLine(m), tail), true);
    }
    return next(clean ? praise : RUN_LINES.confirmMiss(missLine(m)));
  }
  // A lead-in take (owner 2026-12-05): LEAD_CLEAN clean takes over its specs, then the level itself in the same key; the
  // tempo holds after a clean take and drops after a miss (never up); after MISSES_TO_PARK misses it gives way all the same
  if (c.lead && take.kind === 'lead') {
    const L = { ...c.lead, first: false };
    const tag = `${L.level.id}:${L.key}`;
    const per = L.level.specs.length >= LEAD_CLEAN ? 1 : LEAD_CLEAN;
    if (clean) {
      L.clean++;
      L.misses = 0;
      L.at = Math.min(L.at ?? take.bpm, take.bpm);
      if (L.clean < per) {
        c.lead = L;
        return next(praise);
      }
      if (L.spec + 1 < L.level.specs.length) {
        // review S1: the next hand starts from its own comfortable tempo, not the one this hand settled at
        c.lead = { ...L, spec: L.spec + 1, clean: 0, at: undefined };
        return next(praise);
      }
      c.lead = undefined;
      c.leadOk = [...(c.leadOk ?? []), tag];
      c.demo = true;
      return next(leadDone(L.arp, L.needs));
    }
    L.misses++;
    const ml = missLine(m);
    if (frustration('key', { misses: L.misses }).leave) {
      c.lead = undefined;
      c.leadTried = [...(c.leadTried ?? []), tag];
      c.demo = true;
      return next(L.arp ? { he: `${ml.he}. עכשיו הארפג׳ שלו.`, en: `${ml.en}. Now its arpeggio.` } : { he: `${ml.he}. עכשיו התרגיל.`, en: `${ml.en}. Now the exercise.` });
    }
    L.at = m.verdict === 'almost' || (mg ? mg.grade === 'hold' : noTempoPenalty(m)) ? Math.min(L.at ?? take.bpm, take.bpm) : mg ? missBpm(take.bpm, notesPerBeat(take.drill), mg) : afterMiss(take.bpm, notesPerBeat(take.drill));
    c.lead = L;
    return next(retryLine(ml, { from: take.bpm, to: L.at, grade: L.at < take.bpm ? 'two' : mg ? mg.grade : undefined, almost: m.verdict === 'almost' }));
  }

  // (an older save's warm-up on the step below: dropped, SPEC-WARMUP)
  if (c.side?.kind === 'warmup') c.side = null;
  // A weak spot revisited: back to where the session was.
  if (c.side?.kind === 'review') {
    const spot = c.side;
    const level = levelOf(fam, c.steps[spot.step]);
    const stillLearning = clean && take.stage !== null;
    if (clean && !stillLearning) {
      // (as a missed revisit below: the rotation's slot never saw this take — clean, that is where the item stands now, and a
      // clean take at its target counts as any other; it came back at the tempo of the misses before the revisit)
      if (c.spiral && (c.spiral.axis === 'key' || c.step === spot.step)) {
        const id = c.spiral.axis === 'key' ? String(spot.step) : String(spot.key);
        const x = c.spiral.slots.find((y) => y.id === id);
        if (x && !x.done && (x.spec === undefined || x.spec === spot.spec)) c.spiral = spiralNote(spiralChallenge(c.spiral, id, take.bpm, notesPerBeat(take.drill), spot.spec), id, slotNoteOf(level, take, m, Infinity, false));
      }
      if (spot.spec + 1 < baseLevel(level).specs.length) {
        c.side = { ...spot, spec: spot.spec + 1 };
        return next(praise);
      }
      c.weak = c.weak.filter((w) => !(w.step === spot.step && w.key === spot.key));
      c.side = null;
      return next({ he: 'עכשיו זה יושב.', en: 'That one sits now.' });
    }
    if (stillLearning) {
      // (a clean quarters take answers the quarters miss: the next take is the coach's own stage again)
      if (take.stage === 'quarters' && spot.miss?.quarters) {
        const { miss: _m, ...rest } = spot;
        c.side = rest;
      }
      return next(praise);
    }
    c.side = null;
    const { kind: _k, spec: _s, redo: _r, ...spot0 } = spot;
    c.weak = [...c.weak.filter((w) => !(w.step === spot.step && w.key === spot.key)), { ...spot0, ...missOf(take) }];
    // (I4: when the main take resumes on the very spot just missed, it is no faster than the miss)
    if (take.stage === null && c.at !== undefined && c.step === spot.step && c.keys[c.keyIdx] === spot.key && (c.spec ?? 0) === spot.spec) c.at = Math.min(c.at, take.bpm);
    // (and when the main take is elsewhere: the revisit is no 'main' take, so the rotation's slot of that spot never saw the
    // miss and its return came back above it — ♩41 missed, the key's next visit ♩42. The slot leaves where the one drop
    // rule says, like a main-path miss; the key axis's slots are the steps, the topic axis's the keys of the step)
    if (take.stage === null && c.spiral && (c.spiral.axis === 'key' || c.step === spot.step)) {
      const npb = notesPerBeat(take.drill);
      const dropped = m.verdict === 'almost' ? take.bpm : missBpm(take.bpm, npb, mg ?? missGrade(m));
      c.spiral = spiralMissed(c.spiral, c.spiral.axis === 'key' ? String(spot.step) : String(spot.key), Math.min(take.bpm, dropped), npb, spot.spec);
    }
    return next({ he: `${missLine(m).he}. נחזור אליו שוב.`, en: `${missLine(m).en}. We'll come back to it.` });
  }

  // Step (f), the challenge take (SPEC-CLIMB-SYNC §2.4): clean — "That's your level now." (the take raised the tempo
  // reached); missed — nothing counted against the learner: no miss, no "almost", no drop, no stall, the click kept; the
  // ceiling noted on the item. Either way the visit's deferred move follows.
  if (take.challenge && c0.chal?.pending) {
    const P = c0.chal.pending;
    const id = take.drill.itemId;
    // the episode's grade (SPEC-PRACTICE-LOOP §3.6.4)
    const tgt = targetBpmOf(take.level, take.drill) || itemTargetBpm(take.drill) || take.bpm;
    const ep0 = P.ep ?? chalOpen({ bpm: take.bpm, u: Math.log(take.bpm / tgt), dE: 0, dM: 0, d: 0, pc: 0.45, nuEff: 3 }, { module: P.mod ?? 'topic', mat: id, area: chalAreaOf(chalInstOf(take.drill)), base: c.at ?? take.bpm, target: tgt, lam: 0 });
    const g = chalGrade({ ...ep0, uc: Math.log(take.bpm / ep0.target) }, chalTakeOf(m, take.drill.meter));
    if (!clean && !g.done && g.next) {
      // a near miss: a follow-up strictly between the base and this try, at once (the visit's move still waits)
      c.chal = { ...c0.chal, pending: { ...P, bpm: g.next, ep: g.ep, follow: g.ep.follow } };
      return next({ he: `קרוב. ${chalFollowLabel(g.next, 'he')}.`, en: `Close. ${chalFollowLabel(g.next, 'en')}.` });
    }
    // (the hand's place after a challenge, as the rotation's slot has it: a clean one is where it left off, the return a notch under; a
    // missed one costs nothing, the return stays under it)
    if (c.hand) {
      const at = c.hand.place[id]?.at;
      const to = clean ? Math.max(at ?? 0, returnBpm(take.bpm, notesPerBeat(take.drill))) : at === undefined ? undefined : Math.min(at, justUnder(take.bpm));
      if (to !== undefined) c.hand = { ...c.hand, place: { ...c.hand.place, [id]: { ...c.hand.place[id], at: to } } };
    }
    const chEnd = { ...c0.chal };
    chalEnd(chEnd, c.takes, now, id, P.mod ?? 'topic');
    chalClose(g.ep, g, now);
    c.chal = { ...chEnd, pending: undefined, ...(g.big ? { fails: { ...c0.chal.fails, [id]: (c0.chal.fails[id] ?? 0) + 1 } } : {}) };
    // owner 2026-12-10 (drills no-stall rec 1): a clean challenge sets where that key left off — its return still comes
    // back a notch under it (with the last working take's tempo kept, a ♩89 clean challenge was followed by ♩63–♩75)
    if (clean && c.spiral?.axis === 'topic') c.spiral = spiralChallenge(c.spiral, String(c0.keys[c0.keyIdx]), take.bpm, notesPerBeat(take.drill), take.spec);
    if (!clean && c.spiral) c.spiral = spiralUnder(c.spiral, c.spiral.axis === 'key' ? String(c0.step) : String(c0.keys[c0.keyIdx]), justUnder(take.bpm), take.spec);
    if (clean && take.bpm > tgt + 0.5) c.overN = { ...c.overN, [id]: (c.overN?.[id] ?? 0) + 1 };
    // (the key axis, the daily workout's list runs: the same, on that exercise's slot)
    if (clean && c.spiral?.axis === 'key') c.spiral = spiralChallenge(c.spiral, String(c0.step), take.bpm, notesPerBeat(take.drill), take.spec);
    let saved: ItemState[] | undefined;
    if (!clean && g.ceil) {
      const it = items[id] ?? newItem(take.drill);
      const npb = Math.max(0.25, notesPerBeat(take.drill));
      const nps = Math.round(((g.ceil.m * npb) / 60) * 100) / 100;
      const e = Math.round(((g.ceil.e * npb) / 60) * 100) / 100;
      const known = ceilNps(it, now);
      // a ceiling under the item's own best is no ceiling; a lower missed challenge replaces a higher one
      if (nps > (it.cleanBpm * npb) / 60 && (!known || nps <= known)) saved = [{ ...it, ceil: { nps, at: new Date(now).toISOString(), npb, e } }];
    }
    // the key axis: the visit's deferred move to the next exercise (keyAxisNext)
    if (P.step !== undefined) {
      toStep(fam, c, P.step, items, order);
      c.demo = !!P.fresh;
    }
    c.keyIdx = Math.min(c.keys.length - 1, Math.max(0, P.keyIdx));
    c.spec = P.spec;
    c.at = P.at;
    c.up = 0;
    c.run = 0;
    c.almost = 0;
    c.slower = 0;
    c.peak = 0;
    c.stall = 0;
    c.over = false;
    c.misses = 0;
    const n = next(clean ? { he: `${praise.he} ${PHRASES.newLevel.he}`, en: `${praise.en} ${PHRASES.newLevel.en}` } : { he: `${missLine(m).he}.`, en: `${missLine(m).en}.` });
    return saved ? { ...n, items: saved } : n;
  }

  // The warm take (review S1): whatever happened, the next take is at the working tempo — a miss here never drops it, and
  // the warm take sets no peak, no plateau count, no pass, no spiral tempo (it is no evidence)
  if (take.warm && take.kind === 'main') {
    c.at = undefined;
    if (!c.warmDone?.includes(take.drill.itemId)) c.warmDone = [...(c.warmDone ?? []), take.drill.itemId];
    // tempo/warm.ts warmNext: a missed warm take is played once more, a notch lower (the one graded drop); WARM_MAX in all
    const nx = take.stage === null ? warmNext({ bpm: take.bpm, max: WARM_MAX }, c0.warmRedo === undefined ? 1 : 2, m, { npb: notesPerBeat(take.drill) }) : 'handBack';
    if (nx !== 'handBack') {
      c.warmRedo = nx.bpm;
      return next(PHRASES.warmAgain);
    }
    c.warmRedo = undefined;
    const meas = !!coachTake(fam0, c, items, order, freeOk).coldCheck;
    // (the measuring take's announcement says "Now at last time's tempo.": announce)
    if (meas) return next(clean ? { he: 'חימום נקי.', en: 'Warm-up clean.' } : { he: 'זה היה החימום.', en: 'That was the warm-up.' });
    return next(clean ? { he: 'חימום נקי. עכשיו בטמפו.', en: 'Warm-up clean. Now at tempo.' } : { he: 'זה היה החימום. עכשיו בטמפו.', en: 'That was the warm-up. Now at tempo.' });
  }

  // The placement probe: jump levels by the take, then climb as usual (SPEC-COACH-2 §3.2).
  if (c.probe && take.kind === 'main') {
    const easyP = clean && easyTake(m, take.drill);
    const n = c.probe.takes + 1;
    const last = c.steps.length - 1;
    const jump = easyP ? 2 : clean ? 1 : m.verdict === 'almost' ? 0 : -1;
    const done = n >= PROBE_TAKES || jump < 0 || (jump > 0 && c.step >= last);
    if (easyP) c.skilled = true;
    let target = Math.max(0, Math.min(last, c.step + jump));
    // class H (§15.4 coach.start): every probe step passes the gate — a disallowed one is skipped, never probed
    if (c.gate && target !== c.step) {
      const dir = target > c.step ? 1 : -1;
      let t = target;
      while (t >= 0 && t <= last && !coachAllows(fam, levelOf(fam, c.steps[t]), items, c.gate.inst, 'coach.start')) t += dir;
      target = t < 0 || t > last ? c.step : t;
    }
    c.probe = done ? null : { takes: n };
    if (target !== c.step) {
      const nl = toStep(fam, c, target, items, order);
      c.demo = true;
      return next(
        done
          ? { he: `מצאנו את הרמה: ${nl.title.he}.`, en: `Found your level: ${nl.title.en}.` }
          : jump > 0
            ? { he: `${PRAISE[0].he} קופצים ל־${nl.title.he}.`, en: `${PRAISE[0].en} Up to ${nl.title.en}.` }
            : { he: `נשארים ב־${nl.title.he}.`, en: `Staying at ${nl.title.en}.` },
      );
    }
    if (done) return next({ he: `מצאנו את הרמה: ${levelOf(fam, c.steps[c.step]).title.he}.`, en: `Found your level: ${levelOf(fam, c.steps[c.step]).title.en}.` });
  }

  const level = levelOf(fam, c.steps[c.step]);
  // The limit: a new best clean tempo resets it; a clean take that is no faster, or a miss at a tempo above the best,
  // counts a take at the top. After PLATEAU_TAKES the coach saves the best and moves on (SPEC-KEY-SESSION §2).
  if (take.stage === null && take.kind === 'main') {
    const peak = c.peak ?? 0;
    if (clean && take.bpm > peak + 0.5) {
      c.peak = take.bpm;
      c.stall = 0;
    } else if (peak > 0 && !(clean && take.held)) c.stall = (c.stall ?? 0) + 1;
    if ((c.stall ?? 0) >= PLATEAU_TAKES && peak > 0) {
      const best = Math.round(peak);
      c.peak = 0;
      c.stall = 0;
      c.misses = 0;
      c.almost = 0;
      c.up = 0;
      c.run = 0;
      c.slower = 0;
      // (no tempo: the next take is another item or key, and a tempo named in a line is the next take's — no-stall I5)
      const said = { he: 'זה השיא שלך כאן עד עכשיו.', en: 'Your best here so far.' };
      // "a ceiling for now" on the item (BUILD-PLAN §0.2): the screen saves it, the matrix rests the cell for a few days
      const ceiling = { itemId: take.drill.itemId, bpm: best };
      const withCeil = (n: CoachNext): CoachNext => ({ ...n, ceiling });
      // (its limit for today: the other hand's form next, then the step's next item)
      finishItem(c, gid, clean ? waveBack(best, take.drill) : Math.min(take.bpm, waveBack(best, take.drill), mg ? missBpm(take.bpm, notesPerBeat(take.drill), mg) : take.bpm));
      const nxt = nextSpec(level, c, order);
      // one item, one key, nothing after it (a teacher's timed key assignment): back a little and build up again
      if (c.step + 1 >= c.steps.length && c.keys.length === 1 && nxt === null) {
        // (every form had its limit: they go round again, each hand in its turn)
        freshLap(level, c, order);
        // one tempo rule: never up after a miss or an "almost" (the wave's floor is never above the take just missed),
        // and a clean take already at or under the wave's floor climbs from there (never the same take twice)
        const back = waveBack(best, take.drill);
        const top1 = Math.max(targetBpmOf(level, take.drill), overRoof(c, take.drill, targetBpmOf(level, take.drill), items));
        c.at = !clean ? Math.min(back, m.verdict === 'almost' || (mg ? mg.grade === 'hold' : noTempoPenalty(m)) ? take.bpm : mg ? missBpm(take.bpm, notesPerBeat(take.drill), mg) : afterMiss(take.bpm, notesPerBeat(take.drill))) : take.bpm > back + 0.5 ? back : take.bpm < top1 - 0.5 ? climbFrom(take.bpm, m, take.drill, top1, upCtx) : waveBack(take.bpm, take.drill);
        if (clean && c.at > take.bpm + 0.5) return withCeil(next({ he: `${praise.he} מהר יותר.`, en: `${praise.en} Faster.` }));
        c.limit = Math.max(c.limit ?? 0, best);
        // owner 2026-11-27: a drop with no word why felt arbitrary — say what set the limit, and come back to it soon
        // owner 2026-11-27: not "your limit today" — the best so far, and the climb goes on past it
        return withCeil(next({ he: `השיא שלך עד עכשיו: ${tempoMark(best, 'he')}. יורדים קצת ל־${tempoMark(c.at, 'he')}, ובונים שוב למעלה, אל השיא ומעבר לו.`, en: `Your best so far: ♩${best}. A little lower, ♩${c.at}, then back up toward it and past it.` }));
      }
      c.at = undefined;
      if (nxt !== null) {
        toItem(c, level, nxt, items, order);
        return withCeil(next(said));
      }
      // one-key ladders (the key session) go to the next step; a family goes to its next key
      if (c.keys.length === 1 && c.step + 1 < c.steps.length) {
        toStep(fam, c, c.step + 1, items, order);
        c.demo = true;
        return withCeil(next(said));
      }
      freshLap(level, c, order);
      c.spec = 0;
      c.keyIdx = nextKeyIdx(c);
      return withCeil(next(said));
    }
  }
  if (clean) {
    c.misses = 0;
    c.almost = 0;
    const easy = easyTake(m, take.drill);
    if (easy) c.easy++;
    // The coach learns the level from the takes (SPEC-COACH-2 §3.4): easy takes → past the basics.
    const nowSkilled = !c.skilled && c.easy >= EASY_TO_SKILLED;
    if (nowSkilled) c.skilled = true;
    // Free time / quarters: the same item again at its next stage (the item state moved it on).
    // owner 2026-11-27: ♩60 in quarters → ♩66 in eighths more than doubled the notes; the first tempo take stays at ♩60
    if (take.stage === 'quarters') c.at = Math.min(QUARTERS_BPM, c.at ?? QUARTERS_BPM);
    if (take.stage !== null) return next(nowSkilled ? { he: `${praise.he} קל לך — לטמפו.`, en: `${praise.en} Easy for you — to tempo.` } : praise);
    // Below the tempo the item passes at (its target past the basics, its own tempo before), or eased by "slower":
    // climb and play it again (SPEC-COACH-2 §4.1).
    // SPEC-KEY-SESSION-2 §3.4: the same climb for everyone — an item passes at its target (no pass at the start tempo)
    const target = targetBpmOf(level, take.drill);
    let passAt = target;
    // owner 2026-12-09 (challenge-rises-without-rank): a clean take at the target opens the stretch — the item climbs on
    // toward the next stretch goal for STRETCH_RUN (3) more clean takes, then goes on as at the target (an unbounded
    // stretch never reached "past the target" nor the next form; keyCoach.ts stretchRun counts takes the same way)
    // owner 2026-12-22 (thirteen minutes on five notes, every take over the target): however the takes fall over the rotation's
    // visits, STRETCH_RUN clean takes in a row past the target and the item is done; well over it by then (TOO_EASY), it
    // hands over to something harder — hands together, a harder form, else the next step
    const overN = (c.overN?.[gid] ?? 0) + (target > 0 && take.bpm > target + 0.5 ? 1 : 0);
    if (overN) c.overN = { ...c.overN, [gid]: overN };
    const sure = sureOf(c, gid);
    // (a second one at TOO_EASY or more settles it: over what a challenge may ask, CHAL_CAP, the item has nothing harder to give)
    const easyAt = sure && take.bpm >= TOO_EASY * target - 0.5 && !c.exact && !c.allForms;
    const enough = take.bpm > target + 0.5 && (overN >= STRETCH_RUN || (easyAt && overN >= STRETCH_RUN - 1));
    const tooEasy = enough && easyAt;
    if (STRETCH.on && !c.over && !enough && c.slower === 0 && target > take.drill.startBpm) {
      const id = take.drill.itemId;
      const n = c.stretchN?.[id];
      const raise = (from: number): void => {
        const npb = notesPerBeat(take.drill);
        const nt = Math.round((nextStretch((from * npb) / 60, take.drill) * 60) / npb);
        if (nt > take.bpm + 0.5) {
          c.stretch = { ...c.stretch, [id]: nt };
          passAt = nt;
        }
      };
      if (n === undefined) {
        if (take.bpm >= target - 0.5) {
          c.stretchN = { ...c.stretchN, [id]: 1 };
          c.stretchTop = { ...c.stretchTop, [id]: take.bpm };
          c.stretchThin = { ...c.stretchThin, [id]: take.thin ?? 'all' };
          raise(Math.max(target, take.bpm));
        }
      } else if (n < STRETCH_RUN) {
        // (only a take at or past the target counts toward the stretch's STRETCH_RUN takes: a spiral return re-enters a
        // notch under where the key left off, and its catch-up takes under the target had used the stretch up — the key
        // then passed at the target every visit, ♩72 → ♩75 and on, never past it: drills no-stall sweep 2026-12-10, I2)
        // owner 2026-12-10 (approved): only a take above the last top uses the allowance — climbing back to that top after
        // a return notch is free (the topic axis's D7 left hand ♩86 → 86 → 84 had spent its stretch re-climbing)
        // (a thinner click at that top is a rise as well — the click thins only forward, so another click there is thinner)
        const top = c.stretchTop?.[id] ?? target;
        const thin = take.thin ?? 'all';
        const above = take.bpm > top + 0.5 || (Math.abs(take.bpm - top) <= 0.5 && thin !== (c.stretchThin?.[id] ?? 'all'));
        if (take.bpm >= target - 0.5 && above) c.stretchN = { ...c.stretchN, [id]: n + 1 };
        if (above) {
          c.stretchTop = { ...c.stretchTop, [id]: Math.max(top, take.bpm) };
          c.stretchThin = { ...c.stretchThin, [id]: thin };
        }
        passAt = Math.max(target, c.stretch?.[id] ?? 0);
        if (take.bpm >= passAt - 0.5) raise(Math.max(passAt, take.bpm));
      }
    }
    // owner 2026-11-26/27: every clean take climbs (never the same tempo twice) — below the target, and past it when
    // there is nowhere else to go
    // (the other hand's twin, served for the balance only: it had its share next to the hand the step asks for)
    const served = isTwin(level, take.spec) && twinDone(level, c, order, items, now);
    if (!served && (c.over || c.slower > 0 || take.bpm < passAt - 0.5)) {
      c.slower = 0;
      c.run = 0;
      const was = c.over;
      // after a limit, the next wave goes to just above it (a few ♩ at a time there), not past it in one jump
      // (challenge-rises-without-rank: past the target the ceiling is the stretch over the best, not a fixed 1.6 × target)
      const roof = c.over ? overRoof(c, take.drill, target, items) : Math.max(Math.round(target * OVER_MAX), climbCap(items, take.drill, target));
      // (just above the limit: one expected step over it, tempoRule typicalUpNps — §9.2b, no share of its own)
      const top = c.over ? (c.limit ? Math.max(c.limit + 2, Math.round((typicalUpNps((c.limit * npbT) / 60) * 60) / npbT), take.bpm + 2) : roof) : sure && take.bpm >= target - 0.5 ? roof : passAt;
      c.at = climbFrom(take.bpm, m, take.drill, Math.min(top, roof), c.over ? upCtx : { ...stepCtx(itNow, { npb: npbT, now, targetBpm: target, startNps: (c.dayStart ?? c0.dayStart)?.[gid], missedNps }), ...(stepMul > 1 ? { stepMul } : {}) });
      if (c.limit && take.bpm > c.limit) c.limit = take.bpm;
      const nb = coachTake(fam0, c, items, order, freeOk).bpm;
      // at the top of the arithmetic with nowhere to go: back a little and up again (never the same take)
      if (nb <= take.bpm && was) {
        c.at = waveBack(take.bpm, take.drill);
        if (c.thin) c.thin = { ...c.thin, hold: false };
        return next({ he: `${praise.he} יורדים קצת ובונים שוב למעלה.`, en: `${praise.en} A little slower, then up again.` });
      }
      // the click thins: the same tempo once, with less of it (a different take, not the same one again)
      if (c.thin?.hold) {
        c.at = take.bpm;
        return next(holdLine(praise));
      }
      if (nb <= take.bpm) return next(praise);
      if (!was && nb >= target - 0.5 && take.bpm < target - 0.5) return next({ he: `${praise.he} עכשיו ביעד.`, en: `${praise.en} Now at the target.` });
      return next({ he: `${praise.he} מהר יותר.`, en: `${praise.en} Faster.` });
    }
    c.carry = Math.max(c.carry, take.bpm / target);
    c.up = 0;
    c.run = 0;
    c.slower = 0;
    c.peak = 0;
    c.stall = 0;
    c.at = undefined;
    finishItem(c, gid);
    const nxt = nextSpec(level, c, order, tooEasy && c.step + 1 < c.steps.length);
    // the family's last step, done: a step of it left open below (the level check went past it, or it was handed on) is
    // something new, where the same item again and again is not
    if (enough && c.rotate && c.gate && !c.src && c.step + 1 >= c.steps.length) {
      const easy = easyLevels(fam, items, order, sessionStartOf(c));
      const j = fam.levels.findIndex((l, i) => i < c.step && !easy.has(l.id) && !solid(l, items, order) && coachAllows(fam, l, items, c.gate!.inst, 'coach.next'));
      if (j >= 0) {
        const nl = toStep(fam, c, j, items, order);
        c.demo = true;
        return next({ he: `${praise.he} עכשיו: ${nl.title.he}. קודם נקשיב.`, en: `${praise.en} Now: ${nl.title.en}. Listen first.` }, true);
      }
    }
    // one item, one key, nothing after it (owner 2026-11-27: it repeated ♩83 for minutes): past the target, on up
    // (a list run, owner 2026-12-23: the block has no other exercise left — it ends, never the same one again)
    if ((c.walk ? walkNext(c) === null : c.step + 1 >= c.steps.length) && c.keys.length === 1 && nxt === null && (c.passed.includes(c.keys[c.keyIdx]) || baseLevel(level).specs.length === 1)) {
      if (!c.passed.includes(c.keys[c.keyIdx])) c.passed = [...c.passed, c.keys[c.keyIdx]];
      c.passedNow++;
      if (c.walk) {
        c.promoted++;
        return walkOn()!;
      }
      freshLap(level, c, order);
      c.over = true;
      c.peak = take.bpm;
      // (the roof as above the target: OVER_MAX × the target, or 10 % over the best reached when that is higher — a measuring
      // take at last time's tempo can already be at OVER_MAX × the target, owner Q42)
      c.at = climbFrom(take.bpm, m, take.drill, Math.max(take.bpm, overRoof(c, take.drill, target, items)), upCtx);
      // (no tempo in the line: the next take is above the target, and a tempo named in a line is the next take's — the no-stall
      // sweep's I5, met once the workout's cadences reached their Level 4 target, CALIBRATION-PIANO-GRADES)
      const past = { he: `${praise.he} עברת את היעד. ממשיכים מעליו.`, en: `${praise.en} Past the target. On above it.` };
      if (c.thin?.hold) {
        c.at = take.bpm;
        return next(holdLine(past));
      }
      // (already at the ceiling: a little back, never the same take)
      if (c.at <= take.bpm + 0.5) {
        c.at = waveBack(take.bpm, take.drill);
        return next({ he: `${praise.he} יורדים קצת ובונים שוב למעלה.`, en: `${praise.en} A little slower, then up again.` });
      }
      return next(past);
    }
    // another item next: it starts one click level lower, at its own tempo
    if (c.thin) c.thin = { ...c.thin, hold: false };
    // The other hand / the next item of the step, same key.
    // (on the last step there is nothing harder to hurry to: every form of it is played)
    const spec1 = nxt;
    if (spec1 !== null) {
      toItem(c, level, spec1, items, order);
      // (too easy in one key is too easy in the others: they go on to the same harder item)
      if (tooEasy && c.spiral?.axis === 'topic') for (const x of c.spiral.slots) if (x.id !== String(c.keys[c.keyIdx]) && (x.spec ?? 0) < spec1) c.spiral = spiralItem(c.spiral, x.id, spec1);
      return next(praise);
    }
    // The key is done (a key with several items: the next lap of them goes on above the target).
    if (!c.walk && c.step + 1 >= c.steps.length && c.keys.length === 1) c.over = true;
    const key = c.keys[c.keyIdx];
    if (!c.passed.includes(key)) c.passed = [...c.passed, key];
    c.passedNow++;
    freshLap(level, c, order);
    c.spec = 0;
    // owner 2026-12-05: a run on another family's scale (saved before the lead-ins) goes back as soon as that key is clean
    const back = backToOrigin(fam0, c, items, order);
    if (back) {
      const aKey = (((key - back.off) % 12) + 12) % 12;
      c.leadOk = [...(c.leadOk ?? []), back.tag];
      c.weak = [];
      c.family = fam0.id;
      c.steps = fam0.levels.map((l) => l.id);
      c.via = undefined;
      c.src = undefined;
      c.origin = undefined;
      c.keys = [aKey];
      toStep(fam0, c, back.step, items, order);
      c.demo = true;
      return next(leadDone(fam0.id === 'arpeggios'));
    }
    if ((tooEasy || c.passed.length >= Math.min(KEYS_TO_PROMOTE, c.keys.length)) && c.passedNow >= 1) {
      if (c.gate) {
        // class H (§15.4 coach.next, C23): the next level the gate allows; on an edge source, the rule again from the
        // run's start family; none → stay on this level, going through its keys (as at a top step)
        const mv = gatedNext(fam0, fam, c, items, order);
        if (mv !== 'stay') {
          c.promoted++;
          if (mv.fam.id !== c.family) c.weak = [];
          c.family = mv.fam.id;
          c.steps = mv.fam.levels.map((l) => l.id);
          c.via = mv.via;
          c.src = mv.src || undefined;
          c.origin = mv.origin ? { family: mv.origin } : undefined;
          const nl = toStep(mv.fam, c, mv.step, items, order);
          c.demo = true;
          return next({ he: `${praise.he} שלב חדש: ${nl.title.he}. קודם נקשיב.`, en: `${praise.en} New step: ${nl.title.en}. Listen first.` }, true);
        }
      } else if (c.walk) {
        // owner 2026-12-23: another exercise this run has not been on; none left → the block ends
        c.promoted++;
        return walkOn()!;
      } else if (c.step + 1 < c.steps.length) {
        c.promoted++;
        // (a family run passes over the steps its own takes show to be too easy; a list run plays every step it was given)
        const easy = c.rotate ? easyLevels(fam, items, order, sessionStartOf(c)) : null;
        const on = easy?.size ? c.steps.findIndex((x, i) => i > c.step && !easy.has(x)) : -1;
        const nl = toStep(fam, c, on > 0 ? on : c.step + 1, items, order);
        c.demo = true;
        return next({ he: `${praise.he} שלב חדש: ${nl.title.he}. קודם נקשיב.`, en: `${praise.en} New step: ${nl.title.en}. Listen first.` }, true);
      }
      // The family's top step is solid: keep going through its keys.
    }
    c.keyIdx = nextKeyIdx(c);
    return next(praise);
  }

  // "Almost": the same tempo again — not a miss, never parked; after a few, one step easier (SPEC-COACH-2 A5).
  if (m.verdict === 'almost' && take.stage === null) {
    c.run = 0;
    c.almost++;
    const al = missLine(m);
    if (c.almost < ALMOSTS_TO_EASE) return next(RUN_LINES.almostAgain(al));
    c.almost = 0;
    if (c.up > 0) c.up--;
    else c.slower++;
    // one step easier: tempoStep's one-step drop (§9.2b, tempoRule missBpm "one")
    if (c.at) c.at = missBpm(take.bpm, notesPerBeat(take.drill), { grade: 'one' });
    return next(RUN_LINES.almostSlower());
  }

  // Owner 2026-12-06 (SPEC-CLIMB-SYNC §9): the right notes in the wrong octave, or only 1–2 wrong notes — not clean, but no
  // tempo penalty: the same tempo again ("X wrong — again."), never slower, never parked
  // §9.2a: every "hold" grade (slips within the free ones, the same bar twice → its spot fix, fatigue → a break)
  if (take.stage === null && (mg ? mg.grade === 'hold' : noTempoPenalty(m))) {
    c.run = 0;
    const nl = missLine(m);
    const why = mg ? missGradeLine(mg) : null;
    return graded(next(why ? RUN_LINES.graded(nl, why) : RUN_LINES.again(nl)));
  }

  // A miss.
  c.misses++;
  c.run = 0;
  const ml = missLine(m);
  // One tempo rule (tempoRule.ts, PI §6.1 weighted staircase, owner 2026-12-05; 2026-12-06: one expected step, at most
  // 5 %): every timed miss drops by the measured amount — never the same tempo again, never up after a miss
  const park = !!frustration('key', { misses: c.misses }).leave;
  if (take.stage === null && !park) {
    c.at = mg ? missBpm(take.bpm, notesPerBeat(take.drill), mg) : afterMiss(take.bpm, notesPerBeat(take.drill));
    c.up = 0;
    c.slower = 0;
    // the one reset line (tempoRule missGradeLine): today's last clean tempo when there is one, else the start tempo and the
    // next step (the next take's tempo follows the line, so the line carries no number of its own here)
    // (L-127: the miss line + this line + the tempo announced after it stay within one short line: the compact form when the
    // full one has no room)
    const rl = mg?.grade === 'reset' ? (wordCount(`${ml.en} ${missGradeLine(mg)!.en} ♩60`) > RESULT_WORDS ? missGradeLine(mg, undefined, true) : missGradeLine(mg)) : null;
    // (said from the tempo that follows: at the lowest tempo nothing slower comes)
    return graded(next(retryLine(ml, { from: take.bpm, to: c.at, grade: c.misses === 1 && mg?.grade !== 'two' ? 'one' : 'two', gl: rl })));
  }
  if (c.misses === 1) return next(RUN_LINES.again(ml));
  if (!park) return next(RUN_LINES.noRush(ml));
  // Parked: a weak spot to revisit; on to the next key.
  const key = c.keys[c.keyIdx];
  // fix list 2026-12-02 item 7: "we'll come back to this" moves on — a step with one key (today's cells: one key each)
  // goes to the next step; with nothing else to go to it stays, slower and from the start, without that promise
  // (it used to say "we'll come back" and serve the same exercise at once)
  // (practice/handTurn.ts: this hand's limit in the visit is the other hand's turn, before the key is left)
  finishItem(c, gid, take.stage !== null ? undefined : mg ? missBpm(take.bpm, notesPerBeat(take.drill), mg) : afterMiss(take.bpm, notesPerBeat(take.drill)));
  const other = c.exact ? null : otherHand(level, take.spec, openItems(level, c, order));
  const nk = nextKeyIdx(c);
  const wn = c.walk ? walkNext(c) : c.step + 1 < c.steps.length ? c.step + 1 : null;
  if (nk === c.keyIdx && wn === null && other === null) {
    freshLap(level, c, order);
    c.misses = 0;
    c.almost = 0;
    c.slower = 0;
    c.up = 0;
    if (take.stage === null) c.at = mg ? missBpm(take.bpm, notesPerBeat(take.drill), mg) : afterMiss(take.bpm, notesPerBeat(take.drill));
    return next({ he: `${ml.he}. לאט יותר, מההתחלה.`, en: `${ml.en}. Slower, from the start.` });
  }
  // (I4: a spot already on the list keeps the LOWEST timed miss it was saved with — a later miss at a lower tempo (the main
  // flow steps down on the spot after a review miss) must lower it too, or its next review comes back faster than that miss)
  if (!c.weak.some((w) => w.step === c.step && w.key === key)) c.weak = [...c.weak, { step: c.step, key, ...missOf(take) }];
  else {
    const m2 = missOf(take).miss;
    if (m2 && !m2.quarters) c.weak = c.weak.map((w) => (w.step === c.step && w.key === key && !(w.miss && !w.miss.quarters && w.miss.id === m2.id && w.miss.bpm <= m2.bpm) ? { ...w, miss: m2 } : w));
  }
  c.misses = 0;
  c.slower = 0;
  c.up = 0;
  c.almost = 0;
  c.at = undefined;
  if (other !== null) {
    toItem(c, level, other, items, order);
    return next(RUN_LINES.comeBack());
  }
  c.spec = 0;
  if (nk === c.keyIdx) {
    const nl = walkTo(fam, c, wn!, items, order);
    c.demo = true;
    return next(RUN_LINES.comeBack(nextTail(nl.title)));
  }
  c.keyIdx = nk;
  return next(RUN_LINES.comeBack());
}

/** A title's head: the part before its first " · " ("C major · 1 oct · RH" → "C major"). */
export const titleHead = (title: string): string => title.split(' · ')[0].trim();

/** The take's condition line on screen while it is played (owner 2026-12-10, drills no-stall rec 6): the measuring take
 *  (after the declared warm-up, missed or not — owner Q42) says it is one; null for every other take. */
export function takeCondition(t: Pick<CoachTake, 'coldCheck' | 'stage'> | null | undefined): { en: string; he: string } | null {
  return t?.coldCheck && t.stage === null ? PHRASES.measureTake : null;
}

/** Two takes show the same thing on screen: the same item, played the same way (stage, note value) at the same
 *  key-session stage — the staff, its fingering, the header and the stage chip are the same. */
export function sameTakeView(a: Pick<CoachTake, 'drill' | 'stage' | 'play' | 'stageInfo'>, b: Pick<CoachTake, 'drill' | 'stage' | 'play' | 'stageInfo'>): boolean {
  return a.drill.itemId === b.drill.itemId && (a.stage ?? null) === (b.stage ?? null) && (a.play?.per ?? 0) === (b.play?.per ?? 0) && (a.stageInfo?.code ?? '') === (b.stageInfo?.code ?? '');
}

/** The take the screen shows between takes (owner 2026-12-10, "brief before task": the screen matches the words) — the
 *  ONE rule for every coach run (key session, By topic, the daily workout, its lick and lens variations). Once the
 *  coach's line has announced the next take (`next`: coachTake on the state after the take — pure, the same take the
 *  count-in will play), the staff, its fingering, the header, the stage chip and the tempo show THAT take. The take just
 *  played stays only while something on screen still points at it (`hold`: Show me playing it, the spot fix's loop on its
 *  bars), when the session ended, or when the next take is the same one again (its marks are then on the very staff to
 *  be played). `ahead`: the next take is shown in place of the one just played. */
export function shownCoachTake<T extends Pick<CoachTake, 'drill' | 'stage' | 'play' | 'stageInfo'>>(cur: T, next: T | null | undefined, o: { announced: boolean; end?: boolean; hold?: boolean }): { take: T; ahead: boolean } {
  if (!next || !o.announced || o.end || o.hold || sameTakeView(cur, next)) return { take: cur, ahead: false };
  return { take: next, ahead: true };
}

/** A timed take far below its level's lowest tempo is slow on purpose, and the line says why (owner 2026-12-17: a take began at
 *  ♩22 with no word). The threshold is a share of the level's low tempo (its own start tempo when the level has none). */
export const SLOW_TAKE_SHARE = 0.6;
export type SlowWhy = 'variation' | 'own' | 'ladder';
const SLOW_LINES: Record<SlowWhy, T2> = {
  variation: { en: 'Slow on purpose: a variation of the exercise.', he: 'לאט בכוונה: וריאציה על התרגיל.' },
  own: { en: 'Slow: the tempo you chose.', he: 'לאט: הקצב שבחרת.' },
  ladder: { en: 'Slow on purpose: the tempo climbs from here.', he: 'לאט בכוונה: הקצב עולה משם.' },
};
export function slowTakeWhy(t: CoachTake): SlowWhy | null {
  if (t.stage !== null || t.probe) return null;
  const low = t.level.tempo?.[0] ?? t.drill.startBpm;
  if (!(low > 0) || !(t.bpm < SLOW_TAKE_SHARE * low)) return null;
  return t.variation ? 'variation' : t.own?.kind === 'slow' ? 'own' : 'ladder';
}

/** "Now: G major · hands together · ♩80" (free time: "in free time"); a take far below the level's tempo adds why. */
export function announce(t: CoachTake, lang: 'he' | 'en', prev?: CoachTake): string {
  const base = announceBase(t, lang, prev);
  // only where nothing else explains the tempo: the session's first take, or a variation starting (after a take, the
  // take's own line already says why the tempo moved: WK-03, one short line)
  const why = !prev || (t.variation && !prev.variation) ? slowTakeWhy(t) : null;
  return why && base ? `${base} ${SLOW_LINES[why][lang]}` : base;
}
function announceBase(t: CoachTake, lang: 'he' | 'en', prev?: CoachTake): string {
  // a key-session stage: its one-line brief and the pulse as played (SPEC-KEY-SESSION-2 §6, no level titles)
  // (the tempo isolated left-to-right so "♩90" never flips in a Hebrew line)
  // owner Q42 (warmUp.ts): the declared warm-up and the measuring take say what they are
  const pre = t.declared ? `${PHRASES.warmUp80[lang]} ` : t.coldCheck ? `${PHRASES.lastTempo[lang]} ` : '';
  if (pre) return `${pre}${announceBase({ ...t, declared: undefined, coldCheck: undefined }, lang, prev)}`;
  if (t.stageInfo) return `${t.probe ? (lang === 'he' ? 'קודם בדיקה קצרה. ' : 'A quick check first. ') : ''}${t.stageInfo.brief[lang]} ${t.stage === 'free' ? (lang === 'he' ? 'בקצב חופשי.' : 'In free time.') : tempoText(t.play?.bpm ?? t.bpm, t.play?.per, lang)}`;
  // a lead-in's first take says why the scale comes first (owner 2026-12-05)
  if (t.leadLine) return `${t.leadLine[lang]} ${announceBase({ ...t, leadLine: undefined }, lang)}`;
  // step (f): a challenge is announced as one ("Let's try something harder.", SPEC-CLIMB-SYNC §2.5)
  if (t.challenge && t.follow) return `${chalFollowLabel(t.bpm, lang)}.`;
  if (t.challenge) return `${PHRASES.challenge[lang]} ${announceBase({ ...t, challenge: undefined }, lang, prev)}`;
  const title = t.drill.title[lang];
  const how =
    t.stage === 'free'
      ? lang === 'he'
        ? 'בלי קצב'
        : 'in free time'
      : `♩${t.play?.bpm ?? t.bpm}`; // the pulse as played (a take at another note value per beat: `play`), as the stage line says it (tempoText)
  const clk = t.thin && t.thin !== 'all' ? `, ${CLICK_SHORT[t.thin][lang]}` : '';
  // owner 2026-11-27: the same exercise at another tempo needs no title again — WK-03 (one short line): only its tempo
  // (from its free-time or quarters stage on to the tempo too)
  // the same free-time take again (a retry after a miss): the take's line already said "again"
  if (prev && prev.drill.itemId === t.drill.itemId && t.stage === 'free' && prev.stage === 'free') return '';
  if (prev && prev.drill.itemId === t.drill.itemId && t.stage !== 'free' && (prev.stage === t.stage || t.stage === null)) {
    // the same tempo with a thinner click: the take's line already said it ("Now the click only on 2 and 4.")
    if (t.thin && prev.bpm === t.bpm && prev.stage === t.stage) return '';
    return `${how}${clk}.`;
  }
  // owner rule (WK-03, L-127: one short line after a take): the next exercise by the head of its title only — the brief
  // card and the line during the take carry the rest ("C major cadence · I–IV–V–I · root on top · HT" → "C major cadence")
  // (the same exercise in the other hand: the hand is the news, not the title: practice/handTurn.ts)
  const hw = t.drill.spec.hands;
  if (prev && hw !== 'RL' && prev.drill.spec.hands !== hw && prev.drill.spec.hands !== 'RL' && titleHead(title) === titleHead(prev.drill.title[lang])) return `${PHRASES[hw === 'L' ? 'left' : 'right'][lang]} ${t.stage === 'free' ? PHRASES.free[lang] : `${how}${clk}.`}`;
  if (prev) return lang === 'he' ? `הבא: ${titleHead(title)}, ${how}${clk}.` : `Next: ${titleHead(title)}, ${how}${clk}.`;
  return lang === 'he' ? `עכשיו: ${title}, ${how}${clk}.` : `Now: ${title}, ${how}${clk}.`;
}

/** §5.3 the coachAfter void branch: `c0` unchanged except `ks.visitTakes + 1`; no ceiling, no items; `end` at the time's
 *  end with the session summary (the key session: ksSummary), otherwise the line alone. */
export function coachVoid(fam: FamilyDef, c0: CoachState, line: CoachLine, now = Date.now()): CoachNext {
  // the summary after a quiet (diagnosis) line: its Hebrew speaks only the summary's own part
  const quiet = (l: CoachLine): CoachLine => (line.quietHe && l.he.startsWith(line.he) ? { ...l, quietHe: true, sayHe: l.he.slice(line.he.length).split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean) } : l);
  if (c0.ks) {
    const c: CoachState = { ...c0, ks: { ...c0.ks, visitTakes: c0.ks.visitTakes + 1 } };
    if (ksTimeUp(c, now)) return { state: c, line: quiet(ksSummary(fam, c, line)), end: true };
    return { state: c, line, end: false };
  }
  const timeUp = now - c0.startedAt >= (c0.minutes ?? SESSION_MIN) * 60_000;
  if (timeUp) return { state: c0, line: quiet(summary(fam, c0, line)), end: true };
  return { state: c0, line, end: false };
}

/** The session's closing line (also when the player ends it). */
// ───────────────────────────── the variation layer (owner 2026-12-06, variation.ts) ─────────────────────────────
// One engine for both coaches: after a clean take of an acquired item on its speed stage, once per visit of that item,
// pickVariation may arm one variation take (a dynamics lens or an approach lick, on its own item) before the visit goes
// on. The plain item's ladder never sees it: no pass, no cold check, no ceiling, no plateau, no visit take.

/** The variation take's tempo from its speed (nps): the key session plays it on the metronome marks at a note value
 *  (a lens keeps the straight take's, a lick its own eighths), the rotation at the item's own ♩. */
function varyTempo(vd: Drill, nps0: number, per?: number): { bpm: number; nps: number; play?: { per: number; bpm: number } } {
  const npb = Math.max(0.25, notesPerBeat(vd));
  if (per) {
    // never above the share (the key session's metronome floor aside): the metronome mark at or below it, not the nearest
    const pb = Math.max(40, snapDown((nps0 * 60) / per + 1e-9));
    const nps = (pb * per) / 60;
    return { bpm: Math.max(20, wholeBpm((nps * 60) / npb, itemTargetBpm(vd))), nps, play: { per, bpm: pb } };
  }
  const bpm = Math.max(MIN_BPM, Math.floor((nps0 * 60) / npb + 1e-9));
  return { bpm, nps: (bpm * npb) / 60 };
}

/** The speed of a variation's retake after a miss: the one drop, on the metronome mark at or above it where the take is played
 *  on the marks (the key session's note value) - varyTempo snaps down, so the unsnapped drop had cost a second mark
 *  (owner 2026-12-18: a miss may never take more than the one rule's drop). */
const varyDrop = (p: VaryPending): number => (p.play?.per ? missDrop(p.nps, p.play.per) : dropNps(p.nps, { grade: 'one' }));

function varyTake(p: VaryPending): CoachTake {
  return { drill: p.drill, level: p.level, stage: p.stage ?? null, bpm: p.bpm, demo: p.demo && p.tries === 0, kind: 'main', spec: p.spec, ...(p.play ? { play: p.play } : {}), nps: p.nps, ...(p.stageInfo ? { stageInfo: p.stageInfo as StageInfo } : {}), variation: { kind: p.kind, name: p.name, mark: p.mark, item: p.item, ...(p.step ? { step: true as const, off: p.step.off } : {}) } };
}

/** The variation take's brief: what it adds, then the stage's own ("Crescendo out, diminuendo back. Right hand, …"). */
const varyBrief = (v: Variation, b: T2, level?: number): T2 => {
  const l = varyLong(v, level);
  return { en: `${l.en[0].toUpperCase()}${l.en.slice(1)}. ${b.en}`, he: `${l.he}. ${b.he}` };
};

const tempoPart = (t: CoachTake) => ({ bpm: t.play?.bpm ?? t.bpm, ...(t.play ? { per: t.play.per } : {}) });

/** B11: a round's constraints in the session memory: its combination (never twice in a row) and the slots it met. */
function noteConstraints(mem: VaryMemory, v: Variation): void {
  mem.lastCon = varyMark(v);
  const slots = { ...(mem.slots ?? {}) };
  for (const a of [v.kind === 'axis' ? v.v : null, ...(v.plus ?? [])]) {
    if (a?.kind !== 'con') continue;
    const s = sessionSlotOf(conById(a.id));
    if (s) slots[s] = (slots[s] ?? 0) + 1;
  }
  mem.slots = slots;
}

/** After a plain take: note the visit; maybe arm this visit's variation (pickVariation), played next. */
function varyArm(fam0: FamilyDef, c0: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, now: number, freeOk: FreeOk, nx: CoachNext): CoachNext {
  if (c0.vary?.off) return nx;
  const plainId = take.drill.itemId;
  const clean = m.verdict === 'clean';
  const mem = varyNote(c0.vary, plainId, clean && take.stage === null && take.kind === 'main' && !take.warm);
  // (the plain take's ksAfter folded the variation takes into the challenge memory)
  delete mem.chal;
  const done: CoachNext = { ...nx, state: { ...nx.state, vary: mem } };
  const e = mem.items[plainId];
  if (nx.end || nx.rest || !clean || e.dec) return done;
  const ks = c0.ks;
  const info = { ...take, stageInfo: take.stageInfo ? { kind: take.stageInfo.kind, closing: !!take.stageInfo.closing || !!ks?.closing } : undefined };
  const off = !!c0.exact || !!c0.probe || !!ks?.sep.length || !!ks?.probe || !!ks?.closing || !!ks?.coldCheck;
  // B11: an improvisation stage take (its constraints are the variation): acquired after one clean take this session
  // (its first constraints are density and interval rules); a texture only once acquired by the usual rule
  const stageG = take.drill.goal.stage;
  const strict = varyAcquired(items[plainId], e.clean, now);
  const acquired = stageG ? strict || e.clean >= 1 : strict;
  if (!varyEligible({ take: info, acquired, off })) return done;
  // the visit goes on with this exercise (its item, or the next item of a rotating rung): a variation never takes the
  // place of a move to another exercise, a warm-up or a check
  const next = coachTake(fam0, done.state, items, order, freeOk);
  // (nor of the other hand's turn: practice/handTurn.ts)
  if ((next.drill.itemId !== plainId && (next.level.id !== take.level.id || (!ks && next.drill.spec.hands !== take.drill.spec.hands && next.drill.spec.hands !== 'RL' && take.drill.spec.hands !== 'RL'))) || next.warm || next.coldCheck || next.challenge || next.probe || next.stage !== null || (nx.state.ks?.warmLeft ?? 0) > 0) return done;
  e.dec = true;
  // the plain drill as written (a thinned click is the take's, not the item's)
  const pd: Drill = take.thin ? (({ click: _c, gap: _g, ...rest }) => rest as Drill)(take.drill) : take.drill;
  const visit = e.hist.length;
  // canon wave 5: every built axis of the table (variationAxes.ts), the least used by this learner first, stacked from tier 4
  // the hand split rotates from content tier 3 (owner 2026-12-08: T0–T2 the natural split only)
  const ctier = contentTier(take.level.id, take.spec) ?? itemTier(pd);
  const stageCtx = stageG ? { share: 'improv' as const, level: stageG.level, prevCombo: mem.lastCon, hadSlots: mem.slots } : {};
  // the expression combination (SPEC-VARIATIONS v2, SPEC-VARIATION-LOAD): the values open at the learner's level of each
  // sub-area, stacked while the load model has room; its first tempo from the load model (never above the plain take)
  const straight = take.nps ?? (take.bpm * notesPerBeat(take.drill)) / 60;
  const role = keyFacet(pd)?.role;
  const tierW = itemTier(pd);
  const subW = (sub: SubId) => c0.subW?.[sub] ?? tierW;
  const W: Partial<Record<SubId, number>> = { dynamics: subW('dynamics'), articulation: subW('articulation'), balance: subW('balance'), pedal: subW('pedal'), pulse: subW('pulse'), subdivision: subW('subdivision') };
  const li = loadIn(pd, { W, mastered: masteredValues(items, now, parseExpr, plainOfExpr), cleanNps: straight, targetNps: (itemTargetBpm(pd) * notesPerBeat(pd)) / 60, role });
  // the base's sub-area: the pair table's sub-area × axis cells (VL §18.3) and the hand split's row
  const baseSub = subOf(take.level.id);
  // time feel only against a baseline at this tempo (±15 %, VS §10.2: a new tempo needs a new baseline)
  const pb = c0.placeBase && Math.abs(take.bpm - c0.placeBase.bpm) / Math.max(1, c0.placeBase.bpm) <= TF.RETEMPO + 1e-9 ? c0.placeBase : undefined;
  const lick = stageG || c0.noJazz ? null : nextLickStep(pd, items, visit);
  const xs = (stageG ? [] : exprCandidates(pd, { W: subW, role, bpm: take.bpm, ...(baseSub ? { sub: baseSub } : {}), placeBase: !!pb })).filter((x) => !(c0.noJazz && x.axis === 'swing'));
  // the count cap, the budget and the one-new rule are comboRoom's (K by the weakest credited area OF THE TAKE, VL §4.1)
  const linesW = c0.subW?.lines;
  const axs = axesFor(pd, c0.subW?.hands ?? ctier, { acquired: strict, ...(baseSub ? { sub: baseSub } : {}), subLevel: subW }).filter((x) => !(c0.noJazz && x.kind === 'colour'));
  // SPEC-VARIATION-STEPS §2.6: an owed step-down return is paid first. At this unit's first visit that arms a variation,
  // the full combination replaces the selector's pick once, at the tempo it left (never above this take); dropped, logged
  // 'owedGone', when it can no longer be played; a time-feel combination waits for the session's baseline
  const oKey = owedKey(take.stageInfo?.rung ?? plainId, plainId);
  const ow = c0.owed?.[oKey];
  let owedV: Variation | null = null;
  if (ow?.v && ow.item === plainId) {
    const ov = ow.v as Variation;
    const marks = [...(ov.kind === 'expr' ? ov.c.map((x) => ({ x: exprMark(x) })) : ov.kind === 'axis' ? [{ a: axisVarMark(ov.v) }] : [{ l: varyMark(ov) }]), ...(ov.plus ?? []).map((a) => ({ a: axisVarMark(a) }))];
    const open = marks.every((k) => ('x' in k ? xs.some((y) => exprMark(y) === k.x) : 'a' in k ? axs.some((b) => axisVarMark(b) === k.a) : !!lick && varyMark({ kind: 'lick', step: lick }) === k.l));
    const waits = open && !pb && ov.kind === 'expr' && ov.c.some((x) => x.axis === 'place');
    if (!waits) {
      const sp = stepPay(c0.owed, oKey, open);
      done.state = { ...done.state, owed: sp.owed };
      if (sp.pay) owedV = ov;
    }
  }
  // P1 (VARIATION-AUDIT): the variation item itself goes through the offer gate (its own spec, row and key), not only the
  // base item; a candidate the gate does not offer is dropped and the next one drawn
  const gateInst = c0.gate?.inst;
  const offered = gateInst ? (cv: Variation): boolean => { const b = variationDrill(pd, cv, take.level, take.spec, visit); return !!b && gateDrills([b.drill], 'coach.next', gateInst, items).length > 0; } : undefined;
  let v = owedV ?? pickVariation({ itemId: plainId, hist: e.hist.slice(0, -1), had: mem.had, seed: sessionStartOf(c0), since: mem.since, expr: swingFirst(xs, items), exprRoom: (S, x) => comboRoom(S, x, li), exprWOf: subW, exprM: materialOf(pd, role), lick, axes: axs, use: axisUse(items), weak: axisWeak(items), ...(c0.subGap ? { gap: axisGaps(c0.subGap, xs, axs, baseSub ?? undefined, !!lick) } : {}), take: info, acquired, off, ...(offered ? { offered } : {}), ...stageCtx, ...(stageG && linesW !== undefined ? { linesW } : {}) });
  const built0 = v ? variationDrill(pd, v, take.level, take.spec, visit) : null;
  if (!v || !built0) return done;
  // a time-feel take carries the baseline it is read against (axisGrade gradePlace)
  let built = pb && v.kind === 'expr' && v.c.some((x) => x.axis === 'place') ? { ...built0, drill: { ...built0.drill, goal: { ...built0.drill.goal, placeBase: pb.b } } } : built0;
  if (stageG && v.kind === 'axis') noteConstraints(mem, v);
  const per = take.play ? (v.kind !== 'lick' ? take.play.per : Math.max(1, Math.round(notesPerBeat(built.drill)))) : undefined;
  let nps0: number;
  if (owedV) nps0 = Math.min(ow?.nps ?? straight, straight);
  else if (v.kind === 'expr') {
    // the combination's own start: ρ̂ × COMBO_START × the plain tempo, inside the start band, never above it; under the
    // musical floor the combination is not offered on this base (the plain take goes on)
    const npb = Math.max(0.25, notesPerBeat(built.drill));
    const own = items[built.drill.itemId];
    if (touched(own)) {
      // the combination's own tempo record (SPEC-VARIATION-LOAD §5.4): its own re-entry (LOAD Q4's band is for a new one)
      nps0 = (startBpm(items, built.drill, itemTargetBpm(built.drill)) * npb) / 60;
    } else {
      const baseBpm = (straight * 60) / npb;
      const st = comboStart(v.c, li, baseBpm, { floorBpm: slowFloor(subW('pulse')) ?? undefined });
      // SPEC-TEMPO-ARC Phase 3 in SHADOW (Q4): the arc's start, min(trough, expected), noted for this take's detail row
      const ar = arcStartRec(st, built.drill, { expectedBpm: comboRho(v.c, li) * baseBpm, baseBpm, targetBpm: (li.base.targetNps * 60) / npb, firstContact: true, slowAxis: v.c.some((x) => x.axis === 'slow') });
      if (ar) noteArcStart(built.drill.itemId, ar);
      if (!st) return done;
      // the first take is never above VARY_SHARE x the straight take's tempo (the one variation rule, varyNps): when the musical
      // floor would lift the start over it (a base just above the floor), the combination is not offered on this base
      if ('bpm' in st && st.bpm > baseBpm * VARY_SHARE + 1e-6) return done;
      nps0 = 'bpm' in st ? (st.bpm * npb) / 60 : straight;
    }
  } else nps0 = varyFirst(built.drill, v, straight, items);
  const tp = varyTempo(built.drill, nps0, per);
  // (the first swing met is the triplet's wherever it covers this take's own tempo: a fast exercise offers the light one, and starts slower)
  const vs = owedV ? v : firstSwingAt(v, tp.bpm, items);
  if (vs !== v) {
    const b = variationDrill(pd, vs, take.level, take.spec, visit);
    if (b) [v, built] = [vs, { ...b, drill: { ...b.drill, goal: { ...b.drill.goal, ...(built.drill.goal.placeBase !== undefined ? { placeBase: built.drill.goal.placeBase } : {}) } } }];
  }
  const mark = varyMark(v);
  e.hist[e.hist.length - 1] = mark;
  mem.had[v.kind] = (mem.had[v.kind] ?? 0) + 1;
  const lvl = stageG?.level;
  // rubato first (owner rule, memory rubato-then-tempo): a voicing route's first takes are in free time — the stage
  // technique items use (coachStage over the item's own free-time record), then timed takes from the tempo engine
  const rStage = v.kind === 'axis' && v.v.kind === 'rte' ? coachStage(built.level, built.spec, built.drill, items, order) : null;
  mem.pending = { item: plainId, mark, kind: v.kind, name: varyName(v, lvl), drill: built.drill, level: built.level, spec: built.spec, ...tp, v, plain: pd, visit, demo: !touched(items[built.drill.itemId]), ...(take.stageInfo ? { stageInfo: { ...take.stageInfo, name: varyName(v, lvl), long: varyLong(v, lvl), brief: varyBrief(v, take.stageInfo.brief, lvl) } } : {}), tries: 0, ...(rStage ? { stage: rStage } : {}) };
  // the owed return says why it comes first (§6: "First, swing again: it came off last time.")
  if (owedV) {
    const say = stepLine({ k: 'owed', axis: ow?.off ?? varyName(v) });
    return { ...done, line: { en: say.en, he: say.he, ...tempoPart(varyTake(mem.pending)) } as CoachLine };
  }
  return { ...done, line: line('clean', varyPhrase(v), rStage === 'free' ? 'free' : tempoPart(varyTake(mem.pending))) };
}

const capFirst = (x: string): string => (x ? x[0].toUpperCase() + x.slice(1) : x);

/** The step-down's one line on a variation take (SPEC-VARIATION-STEPS §6, L-127 one short line): the take's one
 *  diagnosis (missWhy, measured against its aim) leads like every miss line, then which axis comes off and the way back;
 *  the per-axis measures are in the take's review ("Why?"), never twice in the line. */
export function axisOffLine(off: T2, need: 1 | 2, lead: T2): T2 {
  return stepLine({ k: 'off', axis: off, lead, need });
}

/**
 * After a variation take (SPEC-VARIATION-STEPS, owner 2026-12-14; one path for the key session, By topic, the daily
 * workout and the lists). Every take feeds the unit's ONE practice run (challenge.ts runNext). Clean → back to the plain
 * item where the visit left it. A miss → again a notch slower (tempoRule's frozen drop) until the step-down is due
 * (stepDue: 2 not clean at the floor, or 3 missed in a row); then the weakest axis comes off (pickStepDown over the take's
 * axis verdicts) — never the same combination a step slower. The easier takes write nothing that can pass; after
 * RETURN_CLEAN clean ones the full combination comes back at the tempo it left; after STEP_MAX_EASY without it the
 * return is owed (CoachState.owed) and the visit goes back to the plain item.
 */
function varyAfter(fam0: FamilyDef, c0: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, freeOk: FreeOk, now = Date.now()): CoachNext {
  const mem = varyMemory(c0.vary);
  const p = mem.pending!;
  mem.takes = (mem.takes ?? 0) + 1;
  mem.since = 0;
  const clean = m.verdict === 'clean';
  const state: CoachState = { ...c0, takes: c0.takes + 1, clean: c0.clean + (clean ? 1 : 0), vary: mem };
  // (SPEC-PRACTICE-LOOP I18: a variation take is a timed take of the session — the challenge's slump reads it)
  // (a free-time take is not timed: it stays out)
  if (take.stage !== null) {
    /* a free-time route take: below */
  } else if (state.ks?.chal) mem.chal = [...(mem.chal ?? []), { clean, ...(take.stageInfo?.rung ? { rung: take.stageInfo.rung } : {}) }];
  else if (state.chal) state.chal = { ...state.chal, recent: [...(state.chal.recent ?? []), clean].slice(-10) };
  // the unit (key session: the rung; else the plain item) and its one run
  const unit = take.stageInfo?.rung ?? p.item;
  const mg = clean ? null : missGrade(m);
  const rv = runVerdict(m, mg);
  const played = p.play?.bpm ?? p.bpm;
  const atFloor = played <= KS_MIN_BPM;
  const run0 = state.ks?.chal ? state.ks.chal.run : state.chal ? state.chal.run : mem.run;
  const setRun = (r: PracticeRun) => {
    if (state.ks?.chal) state.ks = { ...state.ks, chal: { ...state.ks.chal, run: r } };
    else if (state.chal) state.chal = { ...state.chal, run: r };
    else mem.run = r;
  };
  const back = (ln0: CoachLine | null): CoachNext => {
    mem.pending = null;
    const next = coachTake(fam0, state, items, order, freeOk);
    const ln = ln0 ?? line(clean ? 'nice' : 'notYet', 'backStraight', tempoPart(next));
    return { state, line: clean || ln0 ? ln : withDiag(ln, m), end: false };
  };
  // ── a free-time take of a voicing route (rubato first): the item's own record (rubato.ts withStageTake, written by the
  // take's screen) says whether the next take is free again or timed; it feeds no run and no step-down (no tempo was
  // measured). Missed STEP_RUN_MISSES times in a row: back to the plain item (the route waits for the next visit).
  if (take.stage !== null && p.stage) {
    const st = coachStage(p.level, p.spec, p.drill, items, order);
    if (!clean && p.tries >= STEP_RUN_MISSES - 1) return back(null);
    mem.pending = { ...p, stage: st, tries: clean ? 0 : p.tries + 1 };
    const nextLine = st === 'free' ? line(clean ? 'clean' : 'notYet', 'again', 'free') : line('clean', tempoPart(varyTake(mem.pending)));
    return { state, line: clean ? nextLine : withDiag(nextLine, m), end: false };
  }
  // ── an easier take of an open step-down (it writes nothing that can pass: takeKindOf → remedy)
  if (p.step) {
    // (a miss never raises the tempo: the easier take is the plain item itself, and it was missed. The rotation's slot, left
    // clean higher up before the variation, had sent the key back at ♩66 after three misses at ♩35)
    if (!clean && m.verdict !== 'almost' && take.stage === null && take.drill.itemId === p.item && state.spiral) {
      const drop = missBpm(take.bpm, notesPerBeat(take.drill), mg!);
      const step = state.steps.indexOf(p.level.id);
      const id = state.spiral.axis === 'key' ? String(step) : String(take.drill.spec.key);
      state.spiral = spiralMissed(state.spiral, id, drop, notesPerBeat(take.drill), p.spec);
      if (state.at !== undefined && state.step === step && state.keys[state.keyIdx] === take.drill.spec.key && state.spec === p.spec) state.at = Math.min(state.at, drop);
    }
    const e = stepEasy(p.step.s, rv);
    if (e.step === 'return') {
      // the full combination again, at the tempo it left (exempt from "never twice in a row")
      const full = p.step.full;
      mem.pending = { ...full, tries: 0 };
      const say = stepLine({ k: 'back', ease: 'axis', axis: p.step.off });
      return { state, line: { en: say.en, he: say.he, ...tempoPart(varyTake(mem.pending)) } as CoachLine, end: false };
    }
    if (e.step === 'leave') {
      state.owed = stepOwe(state.owed, { ...e.s, unit: owedKey(unit, p.item) }, now, { item: p.item, ...(p.v ? { v: p.v } : {}), nps: p.step.full.nps, ...(p.step.full.play ? { per: p.step.full.play.per } : {}), off: p.step.off });
      const say = { en: `${capFirst(p.step.off.en)} comes back next session.`, he: `${isoLatin(p.step.off.he)} יחזור בסשן הבא.` };
      return back({ en: say.en, he: say.he } as CoachLine);
    }
    mem.pending = { ...p, step: { ...p.step, s: e.s }, tries: p.tries + 1 };
    // (a clean easier take with one more owed is clean: never a "not yet" with nothing wrong in it)
    if (clean) return { state, line: line('clean', 'again', tempoPart(varyTake(mem.pending))), end: false };
    return { state, line: withDiag(line(m.verdict === 'almost' ? 'almost' : 'notYet', 'again', tempoPart(varyTake(mem.pending))), m), end: false };
  }
  // ── the full combination
  let run = runNext(run0, unit, rv, atFloor);
  setRun(run);
  if (clean) return back(null);
  const given = mem.steps?.[p.mark] ?? 0;
  const due = p.v && p.plain && given < STEP_MAX ? stepDue(run, unit, { module: chalModOf(c0), atFloor, never: take.coldCheck ? 'cold' : take.warm ? 'warm' : null, rest: !!mg?.rest, mat: p.drill.itemId }) : null;
  if (due && p.v && p.plain) {
    const pick = pickStepDown({ v: p.v, take: { axes: m.axes ?? [], item: items[p.drill.itemId] }, weak: axisWeak(items), seed: `${sessionStartOf(c0)}|${p.item}` });
    const easier = pick.rest ? variationDrill(p.plain, pick.rest, p.level, p.spec, p.visit ?? 0) : { drill: p.plain, level: p.level, spec: p.spec };
    if (easier) {
      const offV = p.v.kind === 'expr' ? p.v.c.find((x) => exprMark(x) === pick.off.mark) : undefined;
      const off: T2 = offV ? exprName(offV) : varyName(p.v);
      const so = stepOpen(unit, p.mark, { kind: 'axis', axis: pick.off.axis, mark: pick.off.mark }, due, mg?.grade, played);
      mem.steps = { ...(mem.steps ?? {}), [p.mark]: given + 1 };
      // (after a step-down the run starts again: no second one before the return)
      run = { ...run, [unit]: { n: 0, notClean: 0, floor: 0 } };
      setRun(run);
      // the easier take at the frozen drop's tempo, never higher than the take it follows
      const nps0 = Math.min(p.nps, m.verdict === 'almost' || noTempoPenalty(m) ? p.nps : varyDrop(p));
      const name = pick.rest ? varyName(pick.rest) : p.name;
      const eDrill: Drill = offV ? { ...easier.drill, goal: { ...easier.drill.goal, exprOff: [offV] } } : easier.drill;
      mem.pending = { ...p, item: p.item, mark: pick.rest ? varyMark(pick.rest) : p.mark, name, drill: eDrill, level: easier.level, spec: easier.spec, ...varyTempo(easier.drill, nps0, p.play?.per), tries: 0, step: { s: so, full: { ...p, tries: 0 }, off } };
      // the one line (§6): the take's diagnosis, then the axis that came off and the way back
      const say = axisOffLine(off, so.need, missLine(m));
      return { state, line: { en: say.en, he: say.he, ...tempoPart(varyTake(mem.pending)) } as CoachLine, end: false };
    }
  }
  // not due yet: the same combination again, a notch slower (the frozen drop), until the step-down is due; a combination
  // already stepped down STEP_MAX times this session goes back to the plain item after one more try
  if (p.tries < STEP_RUN_MISSES - 1 && (given < STEP_MAX || p.tries === 0)) {
    const nps0 = m.verdict === 'almost' || noTempoPenalty(m) ? p.nps : varyDrop(p);
    mem.pending = { ...p, ...varyTempo(p.drill, nps0, p.play?.per), tries: p.tries + 1 };
    // owner 2026-12-11 (a "soft and even" scale said "Not yet." twice): the diagnosis in place of the verdict word
    return { state, line: withDiag(line(m.verdict === 'almost' ? 'almost' : 'notYet', 'again', tempoPart(varyTake(mem.pending))), m), end: false };
  }
  return back(null);
}

/** The session's closing line after no take at all (stopped before the first one): never "0 clean of 0" (owner
 *  2026-11-29, no discouraging zeros) — a neutral line, the place kept. */
export const NO_TAKES_LINE: CoachLine = { en: 'Nothing played this time. The session picks up here next time.', he: 'הפעם לא נוגן כלום. בפעם הבאה ממשיכים מכאן.' };

export function summary(fam0: FamilyDef, c: CoachState, last: T2): CoachLine {
  if (!c.takes && !last.en.trim()) return NO_TAKES_LINE;
  if (c.ks && c.takes) return ksSummary(fam0, c, last);
  const lv = levelOf(coachFamOf(fam0, c), c.steps[c.step]);
  // only void takes (wrong exercise played, nothing counted): the diagnosis, then the place kept, no 0-of-0 count
  if (!c.takes) return { he: `${last.he.trim()} זה הסשן. בפעם הבאה ממשיכים מ${lv.title.he}.`, en: `${last.en.trim()} That's the session. Next time from ${lv.title.en}.` };
  const up = c.promoted ? { he: ` עלית ${c.promoted === 1 ? 'שלב' : `${countNoun(c.promoted, 'שלבים', 'he')}`}.`, en: ` ${c.promoted === 1 ? 'One step up' : `${countNoun(c.promoted, 'steps', 'en')} up`}.` } : { he: '', en: '' };
  return {
    he: `${last.he} זה הסשן: ${c.clean} נקיים מתוך ${c.takes}.${up.he} בפעם הבאה ממשיכים מ${lv.title.he}.`,
    en: `${last.en} That's the session: ${c.clean} clean of ${c.takes}.${up.en} Next time from ${lv.title.en}.`,
  };
}

/** The coach runs on families whose items have notes to play (not ear call-and-response, writing, singing). */
/** coachable would only look up (its drill is generated already; drills perf, cold open). */
export const coachableWarm = (fam: FamilyDef, order: Order): boolean => !fam.levels[0] || firstSpecDrillWarm(fam.levels[0], 0, order);
export function coachable(fam: FamilyDef, order: Order): boolean {
  const l = fam.levels[0];
  if (!l) return false;
  const d = firstSpecDrill(l, 0, order);
  return !!d && !d.sung && !d.write && !d.listen && (hasRubato(d) || d.notes.length > 0);
}

// ───────────────────────────── the learner's own tempo (SPEC-PRACTICE-LOOP §3.7, owner 2026-12-10) ─────────────────────────────
// One path for both coaches (the key session and the family coach on both spiral axes): coachOwnTake turns the coach's
// take into the take at the learner's own tempo (the one resolver, ../challenge.ts ownResolve); coachAfter sends it to
// ownAfter. Faster: a self-announced challenge (graded by chalGrade, no follow-up) — clean, the coach climbs from it as
// from any clean take; missed, nothing counts (the planned take again, coachVoid). Slower: practice only — the coach holds
// its ask (coachVoid). Either way the CHAL_GAP spacing counts from it and the choice is logged.

/** The challenge module a coach state runs as. */
const chalModOf = (c: CoachState): ChalModule => (c.ks ? 'keySession' : c.spiral?.axis === 'key' ? 'workout' : 'topic');

/** The take's one target (the item's own ♩): the key session's strip (ksTargetNps), else the level's target for the item. */
function ownTargetBpm(c: CoachState, t: CoachTake): number {
  const d = t.drill;
  const npb = Math.max(0.25, notesPerBeat(d));
  if (c.ks) return (ksTargetNps(c, t.level, d) * 60) / npb;
  return targetBpmOf(t.level, d) || itemTargetBpm(d);
}

/**
 * §3.7: the coach's take at the learner's own tempo — `steps` metronome marks above (+) or below (−) the coach's ask, on
 * plain working takes only (timed, not a probe, warm-up, challenge, follow-up or variation), capped at 120 % of the one
 * target. A measuring take due keeps the coach's tempo (`ownWait`: one line says so). Pure.
 */
export function coachOwnTake(c: CoachState, t: CoachTake, steps: number, items: Record<string, ItemState>, now = Date.now()): { take: CoachTake; plan: OwnPlan } {
  const d = t.drill;
  const npb = Math.max(0.25, notesPerBeat(d));
  const per = t.play?.per ?? npb;
  const played = t.play?.bpm ?? t.bpm;
  const tgt = ownTargetBpm(c, t);
  const target = tgt > 0 ? (tgt * npb) / per : 0;
  const plain = t.stage === null && (t.kind === 'main' || t.kind === 'review') && !t.probe && !t.challenge && !t.follow && !t.warm && !t.variation;
  const hold: OwnHold = t.stage !== null ? 'untimed' : t.warm ? 'warm' : t.probe ? 'probe' : t.challenge || t.follow ? 'challenge' : t.variation ? 'variation' : 'review';
  const plan = ownResolve({ coach: played, steps, target, plain, measuring: !!t.coldCheck, hold });
  if (plan.kind === 'measure') return { take: { ...t, ownWait: true }, plan };
  if (plan.kind !== 'fast' && plan.kind !== 'slow') return { take: t, plan };
  const nps = (plan.bpm * per) / 60;
  const bpm = Math.max(1, Math.round((nps * 60) / npb));
  const ep = plan.kind === 'fast' ? drillOwnEp(d, { module: chalModOf(c), base: t.bpm, bpm, target: tgt || bpm, st: items[d.itemId], now, pace: c.pace }) : undefined;
  const own = { kind: plan.kind, ask: t.bpm, ...(ep ? { ep } : {}) };
  return { take: { ...t, bpm, ...(t.nps !== undefined || c.ks ? { nps } : {}), ...(t.play ? { play: { per: t.play.per, bpm: plan.bpm } } : {}), own }, plan };
}

/** The coach state with the CHAL_GAP spacing counted from an own take (the hazard's episode untouched). */
function ownGap(c0: CoachState, id: string, now: number): CoachState {
  const mod = chalModOf(c0);
  if (c0.ks) {
    const ch = { ...(c0.ks.chal ?? { seed: sessionStartOf(c0), lastAt: -CHAL_GAP, eligible: 0, had: 0, fails: {}, run: {}, pending: null, ceil: {} }) };
    chalOwnEnd(ch, c0.takes, id, mod, now);
    return { ...c0, ks: { ...c0.ks, chal: ch } };
  }
  const ch = { ...(c0.chal ?? { lastAt: -CHAL_GAP, eligible: 0, had: 0, fails: {} }) };
  chalOwnEnd(ch, c0.takes, id, mod, now);
  return { ...c0, chal: ch };
}

/**
 * SPEC-STOPPED-TAKES rule 3: the session's take was stopped after errors. The runs of clean takes that ask more (the challenge's, the
 * climb past the target, the visit's at this tempo) start again on its item; the take itself, its tempo and the session's place
 * stay: the same take comes again.
 */
export function coachStopBreak(c: CoachState, take: Pick<CoachTake, 'drill' | 'stageInfo'>): CoachState {
  const id = take.drill.itemId;
  const unit = take.stageInfo?.rung ?? id;
  return {
    ...c,
    run: 0,
    ...(c.overN?.[id] ? { overN: { ...c.overN, [id]: 0 } } : {}),
    ...(c.chal?.run ? { chal: { ...c.chal, run: runCut(c.chal.run, id) } } : {}),
    ...(c.ks?.chal?.run ? { ks: { ...c.ks, chal: { ...c.ks.chal, run: runCut(c.ks.chal.run, unit) } } } : {}),
    ...(c.vary?.run ? { vary: { ...c.vary, run: runCut(c.vary.run, unit) } } : {}),
  };
}

/** §3.7: own slower takes in a row on one item before the line says how to move on. */
export const OWN_SLOW_HINT = 4;
/** §3.7: own slower takes in a row on one item before the rotation moves on — the coach's own longest visit. */
export const OWN_SLOW_VISIT = VISIT_TAKES + VISIT_EXTRA;

/** "Too hard, next" on a reading look (owner 2026-12-22): the session's own next item, no credit and no miss. */
export const coachSkip = (fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, order: Order, now = Date.now()): CoachState | null => ownSlowRotate(fam, c, items, order, now);

/** §3.7: the session's next item or key after a visit of own slower takes (no credit); null when nothing else is open. */
function ownSlowRotate(fam0: FamilyDef, c0: CoachState, items: Record<string, ItemState>, order: Order, now: number): CoachState | null {
  if (c0.ks) return ksMoveOn(fam0, c0, items, now);
  const fam = coachFamOf(fam0, c0);
  const c: CoachState = { ...c0 };
  const reset = () => {
    c.up = 0;
    c.run = 0;
    c.misses = 0;
    c.almost = 0;
    c.slower = 0;
    c.peak = 0;
    c.stall = 0;
    c.over = false;
    if (c.thin) c.thin = { ...c.thin, hold: false };
  };
  if (c.spiral?.axis === 'key') {
    // the key axis of a list run (the workout): the next exercise
    const cur = String(c.step);
    const s = c.spiral.cur !== cur ? { ...c.spiral, cur, visitTakes: 0, visitClean: 0 } : c.spiral;
    const mv = spiralLeave(s);
    if (!mv.move || mv.move === cur) return null;
    const to = Number(mv.move);
    c.spiral = mv.s;
    toStep(fam, c, to, items, order);
    c.spec = Math.min(levelOf(fam, c.steps[to]).specs.length - 1, Math.max(0, mv.spec ?? 0));
    c.at = mv.at;
    reset();
    return c;
  }
  if (c.keys.length < 2) return null;
  if (c.spiral) {
    // the topic axis: the spiral's next key, a return a notch under where it left off
    const cur = String(c.keys[c.keyIdx]);
    const s = c.spiral.cur !== cur ? { ...c.spiral, cur, visitTakes: 0, visitClean: 0 } : c.spiral;
    const mv = spiralLeave(s);
    const j = mv.move ? c.keys.indexOf(Number(mv.move)) : -1;
    if (j < 0 || j === c.keyIdx) return null;
    c.spiral = mv.s;
    c.keyIdx = j;
    c.spec = Math.min(levelOf(fam, c.steps[c.step]).specs.length - 1, Math.max(0, mv.spec ?? 0));
    c.at = mv.at;
    reset();
    return c;
  }
  // a plain list (no spiral): the next key in the session's order
  c.keyIdx = (c.keyIdx + 1) % c.keys.length;
  c.at = undefined;
  reset();
  return c;
}

function ownAfter(fam0: FamilyDef, c0: CoachState, take: CoachTake, m: TakeMetrics, items: Record<string, ItemState>, order: Order, now: number, freeOk: FreeOk): CoachNext {
  const own = take.own!;
  const d = take.drill;
  const id = d.itemId;
  const clean = m.verdict === 'clean';
  const mod = chalModOf(c0);
  // (a faster take ends a run of slower ones)
  const c1 = ownGap(own.kind === 'slow' || !c0.ownSlow ? c0 : (({ ownSlow: _s, ...r }) => r as CoachState)(c0), id, now);
  if (own.kind === 'slow') {
    // practice at that tempo: logged; the coach holds its ask (no climb from it, no drop, no counter)
    chalOwnLog({ at: now, mod, mat: id, ask: own.ask, bpm: take.bpm, k: 'slow', clean });
    const ln0 = clean ? { he: 'נקי, בקצב שלכם.', en: 'Clean, at your tempo.' } : { he: `${missLine(m).he}.`, en: `${missLine(m).en}.` };
    // the coach holds its ask while the learner practises slower: every OWN_SLOW_HINT takes in a row on one item the line
    // says how to move on (the choice itself stays the learner's: it changes only on their tap)
    const n = c0.ownSlow?.id === id ? c0.ownSlow.n + 1 : 1;
    const ln = n % OWN_SLOW_HINT === 0 ? { he: `${ln0.he} כדי להתקדם: קצב המאמן.`, en: `${ln0.en} To move on: Coach's tempo.` } : ln0;
    // (coordinator 2026-12-10, owner "a key session must develop"): never a loop on one item — after the coach's own
    // visit length the session's rotation moves on (the next item / key, as it would anyway), with no credit
    // (the balance between the hands stands at the learner's own tempo too)
    if (!c1.ks) {
      const cc: CoachState = { ...c1 };
      if (handTurn(fam0, c1, cc, take, items, order, now, freeOk, clean)) return coachVoid(fam0, (({ ownSlow: _s, ...r }) => r as CoachState)(cc), ln0, now);
    }
    if (n >= OWN_SLOW_VISIT) {
      const moved = ownSlowRotate(fam0, c1, items, order, now);
      if (moved) return coachVoid(fam0, { ...moved, ownSlow: { id, n } }, ln, now);
    }
    return coachVoid(fam0, { ...c1, ownSlow: { id, n, ...(n >= OWN_SLOW_VISIT ? { stuck: true as const } : {}) } }, ln, now);
  }
  // faster: the self-announced challenge's grade (§3.6.4, no follow-up), β and the log
  const ep = own.ep ?? drillOwnEp(d, { module: mod, base: own.ask, bpm: take.bpm, target: ownTargetBpm(c0, take) || take.bpm, st: items[id], now, pace: c0.pace });
  const g = chalGrade({ ...ep, uc: Math.log(take.bpm / ep.target) }, chalTakeOf(m, d.meter));
  chalClose(g.ep, g, now);
  chalOwnLog({ at: now, mod, mat: id, ask: own.ask, bpm: take.bpm, k: 'fast', clean });
  if (clean) {
    // strong evidence: the coach's own clean path at the faster tempo (its climb goes on from here)
    const { own: _o, ...plain } = take;
    const nx = coachAfterCore(fam0, c1, plain, m, items, order, now, freeOk);
    return varyArm(fam0, c1, plain, m, items, order, now, freeOk, nx);
  }
  // missed: costs nothing — the planned take again; a ceiling (the lowest missed tempo, its graded edge) noted on the item
  const npb = Math.max(0.25, notesPerBeat(d));
  const askPlayed = take.play ? Math.round((((own.ask * npb) / 60) * 60) / take.play.per) : own.ask;
  const played = take.play?.bpm ?? take.bpm;
  const v = coachVoid(fam0, c1, { he: ownAfterLine(false, played, askPlayed, 'he'), en: ownAfterLine(false, played, askPlayed, 'en') }, now);
  if (!g.ceil) return v;
  const it = items[id] ?? newItem(d);
  const nps = Math.round(((g.ceil.m * npb) / 60) * 100) / 100;
  const e = Math.round(((g.ceil.e * npb) / 60) * 100) / 100;
  const known = ceilNps(it, now);
  if (!(nps > (it.cleanBpm * npb) / 60 && (!known || nps <= known))) return v;
  return { ...v, items: [{ ...it, ceil: { nps, at: new Date(now).toISOString(), npb, e } }] };
}
