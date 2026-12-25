// What every progress screen reads (docs/SPEC-PROGRESS-MODEL.md v12.18 §2.2–§2.3, §3.5, §3.6; the UI pass): one
// course's area rows (`AreaLevel`) and its course level, built from today's stores through the engine (axisRank.ts Stage A
// for instruments, earLevel.ts for Ear), with the TV pass-2 stores read through their interfaces (progressSources.ts).
//
// Fallbacks until the TV pass-2 writers land (each lights up on its own when the store is passed in):
//   • `AxisStore` (`ax:<course>:store`): without it, no stored rank / shown high-water, no barHW, no placement and no
//     `courseHW`: the shown level is today's derived Stage A rank (provisional, warm), the course level is the majority
//     over those rows (display only, never stored), and every Placed marker is absent.
//   • `EarTrialStore` / `EarRoundStore`: without them, Ear has no level source (the §3.6 interim): every Ear area shows
//     the "no level" lines, no radar level, no moment; the Ear course level is omitted.
//   • `LevelUpLog`: without it, no level-up moment and no "moved up" lines.
// Content tiers: an exercise is a drill level (SM §4.4 `exerciseId`), its tier `contentTierOf` (SPEC-AREA-MEASURE D5);
// Technique adds its nps rungs (`<levelId>#r<t>`, passing at `rungBpm`) and ranks by its 2nd-best sub-area (§3.3); every
// drill area rises through the cold-takes round (areaRound.ts) and the one `promote()`. Voice (SPEC-VOICE-2 §4.3): real levels like the instruments —
// one exercise per built level (`vocal:<ref>`, voiceTier.ts), the sticky `legacy` / `warm` records (voicePasses.ts).
//
// API: `courseAreas(course, src)`, `courseView(course, src)`, `instrumentExercises(course, axis)`; `subAreaCore`, and the
// piano sub-area level `subCore(data, sub)` / `subLevel(data, sub)` (SPEC-PRACTICE-BY-SUBAREA B0: the same rule as the
// Technique sub-areas, high-water null).

import { areaFamilies, areasOf, familyOfLevelId, keepStoredPass, MOVED_LEVELS, primaryArea, rankAreaOf, twinsElsewhere, wasRecordId, type AreaDef } from './areaMap';
import { axisRankStageA, BLOCK_PREFIX, instrumentAreaLevel, mergePassRecords, type AxisCondition, type AxisExercise, type AxisPass, type TierChecks } from './axisRank';
import { wasPlayed } from './drills/played';
import { voiceExercises, voicePlayedByArea, voiceWarmPasses, type VoiceTakeLike } from './voicePasses';
import { courseLevel, coursePlacedLevel, isCounted, majorityLevel, topOf, type AreaLevel, type CourseHW, type CourseLevelView, type LevelUp } from './progressModel';
import { earAreaLevel, EAR_AREAS, roundOffer, type EarArea, type EarTierEntry as EngineTierEntry, type EarState, type RoundOffer } from './earLevel';
import { EAR_TIER, roundEligible } from '../content/earTier';
import { stageAPasses, warmEvidenceOf, type AverageRule, type AxisStore, type EarRoundStore, type EarTrialStore, type ImprovStore, type LevelUpLog } from './progressSources';
import { blockItemId, blockPasses, blockRoundItems, type BlockItem } from './improvEvidence';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec, type FamilyId, type ItemState } from './drills/types';
import { familyById, itemTargetBpm, levelDrills, levelKeys } from './drills/plan';
import { contentTier, countsTowardLevels } from './contentTier';
import { levelOfExercise, rungBpm, rungId, rungTiersOf, techSubOf } from './techniqueAreas';
import { coldFreshSince, coldTakesOf, composeColdRound, validComposition, type ColdCand } from './areaRound';
import { PASS_SHARE } from './drills/ladder';
import { absentTwinStates, statePassIn } from './practice/passUnion';
import type { CourseId } from './courses';
import { D4_EAR_FAMILIES, READ_FAMILIES } from './drills/channel';
import { etudeAreaInputs, etudesOwnArea, repertoireSkipsEtudes, pieceInstOfCourse, pieceTouchUnits, repAreaInputs, transferPasses, type EtudeAreaInputs, type RepPieceLike } from './repertoireArea';
import { ETUDE_OPEN_TOP, etudeNeedAt, etudesComplete, isEtudeLib } from './etudes';
import { PARTS_ANY } from './axisRank';
import type { TierParts } from './axisRank';
import { libraryIdOf } from '../content/classicalLibrary';
import { xferFamily } from './library/transfer';
import { mergeRepPasses } from './axisRank';
import { freshCount, freshReadingAttempts, readingPassRecords, type FreshChannel, type ReadingAttempt } from './measure/readingRank';
import { measuringItem, measuringTakes } from './measure/freshItemPass';
import { stageOfItemId } from './reading/stages';
import { hearingAllowance } from './practice/hearings';
import { isPoolAttempt, pieceReadAttempts, POOL_ID } from './measure/readingPool';
import { closedRecords, freshItemsSince, promote, readyAtOf, recordTries, retryBasis, retryWait, roundCountsNow, roundFails, roundKindOf, roundPending, roundTakeTimes, type PromotionIn, type PromotionOut, type RetryBasis, type RetryPractice, type RoundKind, type RoundRecord, type RoundTake } from './promotion';
import { freshRoundKeyCount, freshRoundTries, roundSalt, roundTierOfSalt, stalestKeys, type FreshRoundArea, type FreshRoundTry, type RoundTakeIn } from './practice/freshRound';
import { COLD_GAP_MS, sessionsIn, sessionsOf, type PracticeTake } from './measure/sessionsAdapter';
import { pieceInstrument } from './piece/instrument';
import type { AxisRankCore } from './axisRank';
import { generate, TRANSPOSE_STEPS, type LevelDef, type SpecTemplate } from './drills/generate';
import { keySet, type KeyRef } from './practice/keySets';
import { subAreasOf, subOf as pianoSubOf, type SubId } from './subAreas';
import { contentLevelsOf } from './practice/subGate';
import { areaWorking, isPlacedLevel, placedFloor, placedSubLevel, type PlacedArea } from './workingLevel';
import { alreadyDoneNext, contentAt, hasKeySets, keyGatedReady, keysLeft, requiredKeys, roundKeyOk, roundKeys, subMeasurable, type KeyEvidence, type KeyLearner, type KeysLeft } from './practice/keyState';
import { areaBar, repertoireBar, repertoireBarOf, type AreaBar } from './practice/levelBar';
import { itemHandOf, tagPassHands, type PassHand } from './practice/passHand';
import { FIRST_TARGET, pieceNeedOf, REP_RULE, shelfOf, type PieceAreaRule, type PieceNeed, type Shelf } from './repLadder';
import { REP_PREFIX } from './piece/repState';
import { AREA_COMBO_SCOPE, CELL_PREFIX, cellId, comboCells, comboChecks, comboItemsOf, comboMastered, directCells, variantCells, joinChecks, slowChecks, slowItemsOf, subComboScope, type BaseResolver, type CellRecord, type ComboItem, type SlowItem } from './levelReq';
import { AXIS_INFO, materialOf, plainOfExpr, withExpr, type ExprValue } from './drills/expr';
import { notesPerBeat } from './drills/analyze';
import { SUB_AREA, areaInTrack, firstLevelOf, isSole, type TrackLike } from './subAreas';
import { stepsOfSub } from './subAreaLevels';
import { defaultTrackOf } from './styles';
import { alsoPasses } from './alsoEvidence';
import { hasTracks, itemInTrack, offeredInTrack, pieceInTrack } from './tracks';
import { axisForTrack } from './trackStore';
import type { TrackId } from './styles';
import { tunesTierChecks, TUNES_CONDITIONS, type TunesRankInput } from './tunes/rank';
import { tunesTracks, type TunesTrack } from './tunes/tunesTrack';
import { tunesExercises, tunesPasses, tuneStates } from './tunes/rank';
import { tuneStoreKey, type TuneStore } from './tunes/takeStore';
import { STANDARD_RECORDS, standardById } from './standardsLib';
import { courseProfile, singsIn } from './registry/owner';

/** One sub-area's Stage A core: the one rank rule on the sub-area's own exercises and passes, high-water null (§3.3). The
 *  Technique sub-areas (courseAreas) and the piano sub-area level (subCore) both rank through it. */
export function subAreaCore(exercises: readonly AxisExercise[], passes: readonly AxisPass[], inSub: (id: string) => boolean, o: { placedTier: number | null; courseTop: number; started: boolean; conditions?: AxisCondition[]; tierChecks?: TierChecks; creditDown?: boolean; rankHW?: number | null }): AxisRankCore {
  return axisRankStageA({ exercises: exercises.filter((e) => inSub(e.id)), passes: passes.filter((p) => inSub(p.exerciseId)), rankHW: o.rankHW ?? null, placedTier: o.placedTier, courseTop: o.courseTop, started: o.started, barHW: null, ...(o.conditions ? { conditions: o.conditions } : {}), ...(o.tierChecks ? { tierChecks: o.tierChecks } : {}), ...(o.creditDown ? { creditDown: true } : {}) });
}

/** SPEC-STANDARDS-LIBRARY v1.6 §14.3–§14.6: a tunes sub-area's core (Repertoire · standards on the piano's Jazz track, any
 *  TunesTrack): the one rank rule over the tunes and their chips, with the character, directions and memory conditions,
 *  credited down (a chip at L stands at every level below, as a piece), from the stored high-water. */
export function tunesRank(tt: TunesTrack, i: TunesRankInput): AxisRankCore {
  return subAreaCore(i.exercises, i.passes, () => true, { placedTier: i.placedTier, courseTop: i.courseTop, started: i.passes.length > 0, conditions: [...TUNES_CONDITIONS], tierChecks: tunesTierChecks(tt, i.improvSource), creditDown: true, rankHW: i.rankHW });
}

/** v1.8 §14.2 / §14.3: a tunes sub-area's level (the piano Jazz track's `standards`) from its TunesTrack's take store
 *  (null: no tune counted). */
export function standardsLevel(src: Pick<ProgressSources, 'tunes' | 'now'>, tt: TunesTrack | null = tunesTracks()[0] ?? null): number | null {
  const store = tt ? src.tunes?.[tuneStoreKey(tt)] : undefined;
  if (!tt || !store?.counts.length) return null;
  const now = new Date(src.now ?? Date.now());
  const records = STANDARD_RECORDS.filter((e) => e.status === 'verified' && !e.viewOf && !e.retired);
  const passes = tunesPasses(tt, tuneStates(tt, store.takes, { byId: standardById, level: null, counts: store.counts, now }), standardById);
  if (!passes.length) return null;
  return tunesRank(tt, { exercises: tunesExercises(tt, records, now), passes, rankHW: null, placedTier: null, courseTop: 8 }).rank;
}

/** What subCore reads: the area's exercises and pass records (as courseAreas builds them), plus placement. */
export interface SubLearnerData {
  exercises: readonly AxisExercise[];
  passes: readonly AxisPass[];
  placedTier?: number | null;
  courseTop?: number;
  started?: boolean;
  /** SPEC-LEVELS-BY-COMBINATION R3 / R4: the sub-area's `combo` / `slow` conditions (levelReq.ts comboChecks). */
  checksOf?: (sub: SubId) => { conditions?: AxisCondition[]; tierChecks?: TierChecks };
}

/** A piano sub-area's Stage A core (PIANO-SUBAREAS §6, SPEC-PRACTICE-BY-SUBAREA B0). */
export function subCore(d: SubLearnerData, sub: SubId): AxisRankCore {
  const inSub = (id: string) => pianoSubOf(id) === sub;
  return subAreaCore(d.exercises, d.passes, inSub, { placedTier: d.placedTier ?? null, courseTop: d.courseTop ?? 8, started: d.started ?? d.passes.some((p) => inSub(p.exerciseId)), ...(d.checksOf?.(sub) ?? {}) });
}

/** The learner's level in a piano sub-area (null = none yet). */
export const subLevel = (d: SubLearnerData, sub: SubId): number | null => subCore(d, sub).rank;

/** Everything a progress screen can pass; every store is optional (the fallbacks above). */
export interface ProgressSources {
  items?: Record<string, ItemState>;
  /** Voice: passed vocal level refs (progress.vocal.passed). */
  vocalPassed?: readonly number[];
  /** Voice: the saved takes (progress.vocal.takes): the warm evidence and "played" (SPEC-VOICE-2 §4.3). */
  vocalTakes?: readonly VoiceTakeLike[];
  axis?: AxisStore | null;
  earTrials?: EarTrialStore | null;
  earRounds?: EarRoundStore | null;
  levelUps?: LevelUpLog | null;
  /** Improvisation's display gate (SM §2.6): true when no improvisation style and no scored take. */
  improvGated?: boolean;
  /** SPEC-SKILLS-FIX §3.3: the studio's block takes and the announced improvisation rounds. */
  improv?: ImprovStore | null;
  /** SPEC-SKILLS-FIX §3.1 rule 6: this device can play block takes that count (keys with a MIDI input): the improvisation
   *  round from Level 2 is then unseen-blocks only (announced records); elsewhere it is cold-takes on the drill families. */
  blockRoute?: boolean;
  /** The stored pieces (piece coach plans): the Repertoire area's evidence (SPEC-REPERTOIRE-READING §2.6). */
  pieces?: readonly RepPieceLike[] | null;
  /** This device's id (Ear rounds are device-bound). */
  deviceId?: string;
  /** SPEC-AREA-MEASURE §2.8: this learner plays by microphone only (no MIDI input): Touch is not measured (no number,
   *  outside the majority) unless a MIDI level was earned before. */
  micOnly?: boolean;
  now?: number;
  /** §2.8a the sub-area levels as the evidence stood before this time (ms): the pass records from it on are left out. Read by the
   *  session-end write only, to tell a rise that is new from a level that was there (with a store of records only). */
  evidenceBefore?: number;
  /** SPEC-STANDARDS-LIBRARY v1.8 §13.5 / §14.14: the tune take stores (Settings.tunes, by `course:track`): the `standards`
   *  sub-area ranks their counts (tunesRank). */
  tunes?: Readonly<Record<string, TuneStore>> | null;
  /** SPEC-TRACKS §3 (T2): the track the piano's rows rank (only the records and exercises that count in it; an area of
   *  another track's O sub-areas only is not counted) and, SPEC-MULTI-TRACK §4.1, the track's own stored high-waters.
   *  Absent = the default track. A course with tracks has one view per track: trackLevels.ts gives them all (the
   *  interim higher-of rule is gone, MT1). */
  track?: TrackId;
  /** `track` is the learner's only one (subAreas.ts SoleTrack): the shared sub-areas ask, and their gaps open, only the
   *  steps this learner is offered (owner 2026-12-22: the jazz scales are jazz). */
  sole?: boolean;
}

const inTime = (src: Pick<ProgressSources, 'evidenceBefore'>, p: { at: number }): boolean => src.evidenceBefore === undefined || p.at < src.evidenceBefore;

/** One row plus what the row screens need beyond `AreaLevel`. */
export interface AreaRow extends AreaLevel {
  def: AreaDef;
  /** A level test placed areas of the course and not this one, and it has no level of its own: "Not yet checked". */
  unchecked?: boolean;
  /** Exercises played on the axis (facts line). */
  played: number;
  /** Exercises passed at their target (sticky Stage A records, any tier). */
  passed: number;
  /** Ear: the §3.5 state (readiness and rounds); null on instruments. */
  ear: { state: EarState; readyTier: number | null; working: number | null } | null;
  /** True when this course's level source is not live yet (Ear §3.6 interim). */
  interim: boolean;
  /** What the session-end writer stores for an instrument or voice area (`ax:<course>:store`): the rank high-water and
   *  the sticky passes derived from today's items (voice: the warm records). Absent on Ear. */
  persist?: { rankHW: number | null; passes: AxisPass[]; /** The shown level to store when it differs from `level` (Repertoire:
   *  the level without a teacher's live mark, so an undo restores it; §2.10, §7.2). Absent = `level`. */ shown?: number | null };
  /** Instruments: played items clean at their target on one day only, not passed yet: one clean take on another day
   *  passes them (owner 2026-12-08: an empty map after hundreds of clean takes must say this). */
  waiting?: number;
  /** Sight-reading (SPEC-REPERTOIRE-READING §6): the fresh first-contact attempts so far, their days, and what the
   *  READING_PASS test needs (8 on 3 days) — "Reading new music: 5 so far". */
  fresh?: { n: number; days: number; need: number; needDays: number };
  /** Repertoire (§2.7, §6): the pieces by state — learning, learned (incl. kept), refresh due — and the learning piece
   *  furthest on (its reached clean tempo share). */
  rep?: { learning: number; learned: number; kept: number; refresh: number; bestLearning: { key: string; u: number } | null };
  /** SPEC-AREA-MEASURE §2.4 a ready tier waiting for its promotion round, of the area's round kind (promotion.ts
   *  `roundKindOf`); `retryIn` = practice sessions still needed after a failed round (0 / null = it counts now). */
  round?: AreaRound;
  /** Sight-reading / By ear: the last promotion round taken (its takes against the target), for the result line. */
  roundLast?: FreshRoundTry;
  /** SPEC-PRACTICE-BY-SUBAREA §4.5–§4.6 (courses with key sets): the next level's keys still missing or fading in the
   *  area's key-based sub-areas, and the keys already passed with that level's next level's items. Absent when empty. */
  keys?: AreaKeys;
  /** Owner 2026-12-12 (docs/mock-level-progress.html): the segmented bar to the next level — one segment per required
   *  sub-area, one cell per key (practice/levelBar.ts). Courses with sub-area key sets (the piano); absent at the top. */
  levelBar?: AreaBar;
  /** SPEC-PRACTICE-BY-SUBAREA §3.3 (B3), the piano: the learner's level in each sub-area of this area (subCore over every
   *  drill area's exercises and records; null = no level yet). The key session's gate reads it (practice/subGate.ts). */
  subs?: Partial<Record<SubId, number | null>>;
  /** Owner 2026-12-20 (area-level-min-rule §4), the piano: the level each sub-area of this area was placed at by the level
   *  test (`placedTier[area].subs`). The sub-area's gate reads it beside its own level (practice/subGate.ts subGatesFrom). */
  placedSubs?: Partial<Record<SubId, number>>;
  /** The sub-areas the level test found just starting (owner 2026-12-25: one caps its area, levelTest/result.ts justCap). */
  placedJust?: string[];
  /** Owner 2026-12-22, the piano: the placement of the sub-areas the test placed only through their area (one under the
   *  area's placed level; workingLevel.ts placedSubLevel). Never a sub-area `placedSubs` names. */
  placedRest?: Partial<Record<SubId, number>>;
  /** Owner 2026-12-19 (docs/mock-repertoire-etudes.html): Repertoire's piece-fed sub-areas on the piano's classical track,
   *  Pieces then Études, each with its level, cells, need and whether it holds the Repertoire level yet. */
  pieceSubs?: PieceSubLine[];
  /** Owner 2026-12-22, the piano's Repertoire: where the placement starts the Pieces shelf (`placedRepStart`), when above the
   *  level reached; the shelf leads to one above it. Never a level reached, never shown as one. */
  repStart?: number;
  /** Owner 2026-12-19, Repertoire: what the next level still misses, named (repLadder pieceNeedOf: "a piece from another
   *  period", "one more étude of finger work"), of the sub-area that holds the level; null when nothing is missing. Read
   *  without picks: `pieceNeed` adds the 2–3 pieces that fill it. */
  need?: PieceNeed | null;
}

/** A cold-takes round candidate as the planner serves it (roundPlan.ts): a passed exercise in one passed key, with the
 *  item that plays it and its round tempo (the exercise's target; a Technique rung's `rungBpm`). */
export interface RoundPoolCand extends ColdCand {
  levelId: string;
  family: string;
  drill: Drill;
  bpm: number;
  /** The last take of any item of this exercise (ms; any key): "had a take this session". */
  exLast: number | null;
  /** AM §3.8: the exercise can be taken with the band. */
  bandCapable: boolean;
  /** A combination item offered before it is mastered, so a ready Touch / Time tier always has a round (roundComboCands). */
  fallback?: true;
}

/** SPEC-AREA-MEASURE §2.4 a ready tier waiting for its round; SKILLS-FIX §1.3 what the planner needs to serve it. */
export interface AreaRound {
  tier: number;
  kind: RoundKind;
  /** Practice sessions still needed after a failed round (0 / null = it counts now). */
  retryIn: number | null;
  /** Sight-reading / By ear: the keys the round at `tier` samples (practice/freshRound.ts). */
  keys?: KeyRef[];
  /** SKILLS-FIX §1.3 step 1 (B4): a passing round of `tier` taken now would promote it (`roundCountsNow`, the one gate
   *  `promote()` uses). Absent = false: the planner never serves it. */
  countsNow?: boolean;
  /** SKILLS-FIX K6: `tier`'s round does not count now but a LOWER ready tier's does (a failed Level 3 check waits; Level 2,
   *  ready in an earlier session, can be checked now: RT9): the tier the planner serves. Absent = `tier` (when `countsNow`). */
  serveTier?: number;
  /** When the served tier became ready (ms): the planner's tie-break (oldest first, §1.2). */
  readyAt?: number | null;
  /** cold-takes: the candidates and the composition rule the reader checks (`validComposition`). Set when served. */
  pool?: { cands: RoundPoolCand[]; keyed: boolean; band: boolean };
  /** unseen-blocks (§3.4): the 3 block items in held-out keys (improvEvidence.ts `blockRoundItems`). Set when served. */
  blocks?: BlockItem[];
  /** Owner 2026-12-20: after a failed round at the waiting tier, what the retry continues (promotion.ts `retryBasis`): the
   *  passed takes that stay passed and the items still to test — the retry serves only those, the practice planner
   *  focuses on them until then, and the Skill map names them. */
  retry?: RetryBasis;
  /** Owner 2026-12-21 (the growing wait): after a failed round at the waiting tier, the practice sessions the next try
   *  would wait should this retry miss too (`retryWait(k + 1)`); the retry's brief says it. */
  nextWait?: number;
}

/** Owner 2026-12-22: what the level test placed an area's sub-areas at (workingLevel.ts placedSubLevel): themselves
 *  (`placedSubs`), or only through the area (`placedRest`). */
function placedOf(stored: AxisStore | null | undefined, course: CourseId, row: { area: string; placed: number | null }, own: (s: SubId) => number | null): Pick<AreaRow, 'placedSubs' | 'placedRest' | 'placedJust'> {
  const p: PlacedArea = { t: row.placed, subs: stored?.placedSubs?.(course, row.area) ?? null, just: stored?.placedJust?.(course, row.area) ?? null, open: stored?.placedOpen?.(course, row.area) ?? null };
  const direct: Partial<Record<SubId, number>> = {};
  const rest: Partial<Record<SubId, number>> = {};
  for (const s of subAreasOf(course)) {
    if (s.area !== row.area) continue;
    const x = placedSubLevel(s.id, p, own(s.id));
    if (x === null) continue;
    // (read from the area, never above what the sub-area holds: a placement snaps down to its content, testPlacement snapDown)
    if (p.subs?.[s.id] !== undefined) direct[s.id] = x;
    else rest[s.id] = Math.min(x, ...contentLevelsOf(s.id).slice(-1));
  }
  return { ...(Object.keys(direct).length ? { placedSubs: direct } : {}), ...(Object.keys(rest).length ? { placedRest: rest } : {}), ...(p.just?.length ? { placedJust: [...p.just] } : {}) };
}

/**
 * The level an area works toward: the waiting round's tier, else its WORKING level + 1 (workingLevel.ts: the shown level, or
 * the level the test placed it at when that is higher — owner 2026-12-22: placed at 7, the bar leads to 8). A round waiting at
 * or under the placement is still offered, never the bar's target. Without a placement: the shown level + 1, as before.
 */
export const nextLevelOf = (row: { level: number | null; placed?: number | null }, waiting: number | null): number => {
  const w = areaWorking({ level: row.level, placed: row.placed });
  return isPlacedLevel(row.level, row.placed) && (waiting === null || waiting <= (w as number)) ? (w as number) + 1 : (waiting ?? (row.level ?? -1) + 1);
};

/** The level bar of a row (courses with key sets only) to `nextLevelOf`; a placed level is marked on it, never a level reached. */
export function levelBarOf(course: CourseId, row: Pick<AreaRow, 'area' | 'level' | 'top' | 'status'> & { placed?: number | null }, waiting: number | null, learner: KeyLearner, track?: TrackLike): AreaBar | undefined {
  if (!hasKeySets(course) || row.status === 'not-measured' || (row.level !== null && row.level >= row.top)) return undefined;
  const next = nextLevelOf(row, waiting);
  if (next > 8) return undefined;
  const b = areaBar({ area: row.area, level: row.level, next, learner, round: waiting !== null && waiting === next, track });
  return b.segs.length ? { ...b, ...(isPlacedLevel(row.level, row.placed) ? { placed: row.placed as number } : {}) } : undefined;
}

/** The key lines' data of an area row (practice/keyState.ts `keysLeft`, `alreadyDoneNext`). */
export interface AreaKeys {
  /** The level the learner works towards (the waiting round's tier, else level + 1). */
  level: number;
  left: KeysLeft;
  /** Keys of Level `level + 1` already passed with its items. */
  done: ReturnType<typeof alreadyDoneNext>;
  /** The learner's only track (the gaps open its steps). */
  track?: TrackLike;
}

/** The key lines of an area for its next level, or undefined when there is nothing to say. */
function areaKeys(area: string, target: number, learner: KeyLearner, track?: TrackLike): AreaKeys | undefined {
  if (target > 8) return undefined;
  const left = keysLeft(area, target, learner, track);
  const done = target < 8 ? alreadyDoneNext(area, target, learner.passes, track, learner.course) : [];
  return left.subs.length || done.length ? { level: target, left, done, ...(isSole(track) ? { track } : {}) } : undefined;
}
/** A course's track as the key rules read it: marked when it is the learner's only one. */
const keyTrackOf = (track: TrackId | null, sole?: boolean): TrackLike => (track && sole ? `only:${track}` : track);

/** The review evidence of played items (keyState `keyFading`): passing takes and cold takes per exercise and key. */
function keyEvidenceOf(played: readonly { st: ItemState; levelId: string; drill: Drill; tier: number }[]): KeyEvidence[] {
  return played.map((m) => {
    const tgt = itemTargetBpm(m.drill);
    const k = m.drill.tonic ? m.drill.tonic.key : m.drill.spec.key;
    return {
      exerciseId: m.levelId,
      tier: m.tier,
      key: ((k % 12) + 12) % 12,
      passAts: (m.st.passLog ?? []).filter((x) => x.bpm >= PASS_SHARE * tgt - 1e-9).map((x) => Date.parse(x.at)),
      cold: (m.st.cold ?? []).filter((c) => c.gap === null || c.gap >= COLD_GAP_MS).map((c) => ({ at: Date.parse(c.at), clean: c.clean })),
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Instrument exercises (one per drill level; memoised: catalogue content never changes at run time)

interface ExerciseInfo {
  ex: AxisExercise;
  family: string;
}
const LEVEL_EX = new Map<string, ExerciseInfo[]>();
const UNTIERED = new Set<string>();

/** v1.3 RT11: the levels of a course's counted areas with no content tier (excluded from rank until they get one);
 *  `am-tiered` asserts it is empty. */
export function untieredAudit(course: CourseId): string[] {
  const out = new Set<string>();
  for (const axis of areasOf(course)) {
    if (axis.repertoire || axis.id === 'reading') continue;
    for (const f of areaFamilies(course, axis.id)) {
      familyExercises(f);
      for (const lv of familyById(f as FamilyId)?.levels ?? []) if (UNTIERED.has(lv.id) && rankAreaOf(course, f, lv.id) === axis.id) out.add(lv.id);
    }
  }
  return [...out].sort();
}

/** A family's exercises: one per level, its tier the level's content tier (`contentTierOf`, SPEC-AREA-MEASURE D5 /
 *  §3.3: never the tempo-derived item tier), its key count from the level's key list. A level with no drill in its first
 *  key is no exercise; an UNTIERED level (no content tier, v1.3 RT11) is excluded from rank and listed by
 *  `untieredAudit`. Never all 12 keys: that generated ~2 000 drills per course on every Progress open. */
export function familyExercises(family: string): ExerciseInfo[] {
  let out = LEVEL_EX.get(family);
  if (out) return out;
  out = [];
  for (const lv of familyById(family as FamilyId)?.levels ?? []) {
    const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
    if (!keys.length) continue;
    const drills = levelDrills({ ...lv, keys: [keys[0]] }, DEFAULT_DRILL_SETTINGS.keyOrder);
    if (!drills.length) continue;
    const ks = [...new Set(keys.map((k) => ((k % 12) + 12) % 12))];
    const tier = contentTier(lv.id);
    if (tier === null) {
      UNTIERED.add(lv.id);
      continue;
    }
    // CALIBRATION-PIANO-GRADES §5.1: beyond Level 8 (diploma content) is playable but never an exercise of Level 0–8
    if (!countsTowardLevels(tier)) continue;
    // SOLO v0.6 §10.2 item 2: a step whose take holds the RH over the LH (the `rh` condition's source; read only by the
    // sub-areas with `rhFrom`)
    // sub-areas with `rhFrom`). SPEC-LH-FOUNDATIONS v0.2 D11: an RH rung (R1–R3, a guide tone or a written line over the LH,
    // or the melody line alone over it) is a prep item and never meets it
    const rh = drills.some((d) => !d.spec.rung && d.spec.part !== 'L+top' && d.notes.some((n) => n.hand === 'L') && (d.notes.some((n) => n.hand === 'R') || d.freeAbove !== undefined));
    out.push({ ex: { id: lv.id, available: true, tier, keys: ks.length > 1 ? ks.length : 0, keySet: ks.length > 1 ? ks : undefined, ...(rh ? { rh: true } : {}) }, family });
  }
  LEVEL_EX.set(family, out);
  return out;
}

/** A played item's level and drill: the family's levels generated in the item's key only (memoised per family and key). */
const ITEM_HOME = new Map<string, { levelId: string; drill: Drill }>();
const SCANNED = new Set<string>();
export function itemHome(st: ItemState): { levelId: string; drill: Drill } | null {
  const hit = ITEM_HOME.get(st.itemId);
  if (hit) return hit;
  const key = (((st.key ?? 0) % 12) + 12) % 12;
  const tag = `${st.family}|${key}`;
  if (SCANNED.has(tag)) return null;
  SCANNED.add(tag);
  for (const lv of familyById(st.family as FamilyId)?.levels ?? []) {
    const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder).map((k) => ((k % 12) + 12) % 12);
    // a fixed-key level (a tune in its lead-sheet key) keeps its own key list; a keyed level is generated in this key
    const one = keys.includes(key) ? [key] : Array.isArray(lv.keys) ? lv.keys.slice(0, 1) : [];
    for (const d of one.length ? levelDrills({ ...lv, keys: one }, DEFAULT_DRILL_SETTINGS.keyOrder) : []) if (!ITEM_HOME.has(d.itemId)) ITEM_HOME.set(d.itemId, { levelId: lv.id, drill: d });
  }
  return ITEM_HOME.get(st.itemId) ?? null;
}

/** SPEC-LEVELS-BY-COMBINATION R1: the base a combination item (`:x-` id) varies — the plain drill's level, its content
 *  tier, its notes per beat, target and material (memoised by the plain id: catalogue content never changes). */
const COMBO_BASE = new Map<string, ReturnType<BaseResolver>>();
export const comboBaseOf: BaseResolver = (plainId, st) => {
  if (COMBO_BASE.has(plainId)) return COMBO_BASE.get(plainId)!;
  const home = itemHome({ ...st, itemId: plainId });
  const tier = home ? contentTier(home.levelId) : null;
  const b = home && tier !== null && countsTowardLevels(tier) ? { levelId: home.levelId, family: String(st.family), tier, npb: notesPerBeat(home.drill), targetBpm: itemTargetBpm(home.drill), mat: materialOf(home.drill), ...(pianoSubOf(home.levelId) ? { sub: pianoSubOf(home.levelId)! } : {}) } : null;
  COMBO_BASE.set(plainId, b);
  return b;
};

/** The exercises of an axis: its families' levels, with LEVEL_HOME moves in and out (SM §3.6); on Technique also every
 *  nps rung above a scale / arpeggio row's home tier, its own exercise `<levelId>#r<t>` at tier t (§3.3). */
export function instrumentExercises(course: CourseId, axis: AreaDef): AxisExercise[] {
  const out: AxisExercise[] = [];
  for (const f of areaFamilies(course, axis.id))
    for (const e of familyExercises(f))
      // SKILLS-FIX §2.2 rule 10: a level of identical material is one exercise, in its alias set's primary area
      if (rankAreaOf(course, f, e.ex.id) === axis.id && primaryArea(course, e.ex.id) === axis.id) {
        out.push(e.ex);
        if (axis.id === 'technique') for (const t of rungTiersOf(course, e.ex.id, e.ex.tier)) out.push({ ...e.ex, id: rungId(e.ex.id, t), tier: t });
      }
  return out;
}

/** The practice sessions of an area, derived on read (never stored, v1.3 RT5): every logged take time of its played
 *  items (takes, passes, cold takes, the last), one per item and instant so a take logged twice counts once. */
function areaSessions(mine: readonly { st: ItemState }[], more: readonly number[] = []) {
  const ats = new Set<string>(more.map((at) => `~|${at}`));
  for (const { st } of mine) {
    const add = (at: string) => ats.add(`${st.itemId}|${Date.parse(at)}`);
    for (const h of st.history ?? []) add(h.at);
    for (const h of st.passLog ?? []) add(h.at);
    for (const h of st.cold ?? []) add(h.at);
    if (st.last) add(st.last);
  }
  return sessionsOf([...ats].map((x) => ({ at: Number(x.slice(x.indexOf('|') + 1)) })));
}

/**
 * SKILLS-FIX §1.5 (K7) a course's practice sessions (every logged take time of its played items, as `areaSessions`) and
 * each area's last take (ms): the planner's "this session", the end row's and Check now's "no take in that area this
 * session". Reading / By ear items count in their own area.
 */
export function courseTakeState(course: CourseId, items: Record<string, ItemState | undefined>): { sessions: ReturnType<typeof sessionsOf>; areaLast: Map<string, number> } {
  const mine: { st: ItemState }[] = [];
  const areaLast = new Map<string, number>();
  for (const st of Object.values(items)) {
    if (!st || st.takes <= 0) continue;
    const home = itemHome(st);
    const ax = home ? rankAreaOf(course, String(st.family), home.levelId) : rankAreaOf(course, String(st.family));
    if (!ax) continue;
    mine.push({ st });
    const l = st.last ? Date.parse(st.last) : NaN;
    if (Number.isFinite(l)) areaLast.set(ax, Math.max(areaLast.get(ax) ?? -Infinity, l));
  }
  return { sessions: areaSessions(mine), areaLast };
}

function instrumentRows(course: CourseId, src: ProgressSources): AreaRow[] {
  const items = src.items ?? {};
  const top = topOf(course);
  // (Q12, practice/passUnion.ts: an identical twin of a played item reads as played, with the twins' pooled evidence)
  const playedItems = [...Object.values(items), ...absentTwinStates(items)].filter((st) => st && st.takes > 0);
  // played items by axis (their level's LEVEL_HOME move included)
  const byAxis = new Map<string, { st: ItemState; levelId: string; drill: Drill }[]>();
  for (const st of playedItems) {
    const home = itemHome(st);
    const ax = home ? rankAreaOf(course, String(st.family), home.levelId) : rankAreaOf(course, String(st.family));
    if (!ax) continue;
    if (!byAxis.has(ax)) byAxis.set(ax, []);
    if (home) byAxis.get(ax)!.push({ st, ...home });
  }
  const stageAxes = new Set<string>();
  for (const st of Object.values(items)) {
    if (!st || st.takes > 0 || !wasPlayed(st)) continue;
    const home = itemHome(st);
    const ax = home ? rankAreaOf(course, String(st.family), home.levelId) : rankAreaOf(course, String(st.family));
    if (ax) stageAxes.add(ax);
  }
  // SPEC-REPERTOIRE-READING §2.9 (b): clean technique passages inside piece runs, as transfer records on their family's axis
  const xferAll = transferPasses(course, src.pieces ?? [], new Date(src.now ?? Date.now()).toISOString());
  // the drill areas' evidence (memoised: SPEC-PRACTICE-BY-SUBAREA Q13 key coverage reads every area's records, since a
  // sub-area's steps can sit on another area's row until the promotion chunk moves the rank to sub-areas)
  const evidence = new Map<string, ReturnType<typeof axisEvidence>>();
  const evidenceOf = (axis: AreaDef) => evidence.get(axis.id) ?? evidence.set(axis.id, axisEvidence(axis)).get(axis.id)!;
  const drillAxes = areasOf(course).filter((a) => a.id !== 'reading' && a.id !== 'byear' && !a.repertoire);
  // SPEC-TRACKS §3 (T2): the track these rows rank (the piano; none elsewhere). Its level reads only the exercises and
  // records that count in it (the S sub-areas, its own V items and `shared` ones, its O sub-areas); what the session
  // writer stores (persist) stays the whole evidence, so no record is ever lost by a track
  const track: TrackId | null = hasTracks(course) ? (src.track ?? defaultTrackOf(course)!) : null;
  // SPEC-MULTI-TRACK §4.1: the track's own stored high-waters (trackStore.ts)
  const stored = axisForTrack(src.axis, course, track);
  const inT = (id: string, at?: number): boolean => !track || itemInTrack(id, track, at);
  // the supply a level is read against: never a step that only the other track is shown (tracks.ts offeredInTrack)
  const offeredT = (id: string): boolean => !track || offeredInTrack(id, track);
  let coursePasses: AxisPass[] | null = null;
  // (2026-12-23: a pass of a level whose identical twin ranks in another area is read by the twin's sub-area too — one take
  // still moves one area's breadth, but the sub-area that asks for a key the twin alone offers gets it: areaMap twinsElsewhere)
  // (owner 2026-12-23: a pass from before its level moved sub-area is read by the old one too: areaMap MOVED_LEVELS)
  const wasOf = (p: AxisPass): AxisPass[] => {
    const m = MOVED_LEVELS[p.exerciseId];
    return m?.sub && p.at < m.until ? [{ ...p, exerciseId: wasRecordId(m.sub, p.exerciseId) }] : [];
  };
  const withTwins = (p: AxisPass): AxisPass[] => [p, ...wasOf(p), ...twinsElsewhere(course, p.exerciseId).flatMap((id) => {
    const tier = contentTier(id);
    return tier === null ? [] : [{ ...p, exerciseId: id, tier }];
  })];
  const coursePassesOf = (): AxisPass[] => (coursePasses ??= drillAxes.flatMap((a) => evidenceOf(a).all).flatMap(withTwins).filter((p) => inT(p.exerciseId, p.at) && inTime(src, p)));
  // R1: the Touch and Time cell records of the learner's combination takes (Touch not on the microphone, §2.8), and
  // SPEC-EVIDENCE-RULE §2 the direct-tier Touch cells of fully learned pieces (beside comboTier: a piece owns its marks)
  let cells: CellRecord[] | null = null;
  const skipSub = (s: SubId) => SUB_AREA[s].area === 'touch' && !!src.micOnly;
  const cellsOf = (area: string): AxisPass[] =>
    (cells ??= [...comboCells(items, comboBaseOf, { skipSub }), ...variantCells(items, comboBaseOf, { skipSub }), ...directCells(pieceTouchUnits(course, src.pieces ?? [], new Date(src.now ?? Date.now()).toISOString()).filter((u) => !skipSub(u.sub)))])
      .filter((c) => SUB_AREA[c.sub].area === area)
      .map((c) => ({ exerciseId: c.exerciseId, tier: c.tier, key: null, at: c.at }));
  // SOLO v0.6 §10.2 item 3: the also-records of the played items (a clean LH component credits its sub-area beside the
  // step's home), in the area of the sub-area they name
  let alsos: AxisPass[] | null = null;
  const alsoOf = (area: string): AxisPass[] =>
    (alsos ??= alsoPasses(
      playedItems.flatMap((st) => {
        if (!st?.partLog?.length) return [];
        const home = itemHome(st);
        const tier = home ? contentTier(home.levelId) : null;
        if (!home || tier === null) return [];
        const k = home.drill.tonic ? home.drill.tonic.key : home.drill.spec.key;
        return [{ levelId: home.levelId, tier, key: ((k % 12) + 12) % 12, partLog: st.partLog }];
      }),
    )).filter((p) => SUB_AREA[pianoSubOf(p.exerciseId)!]?.area === area);
  // R3: the learner's combination items, read once. Only a course with the Touch area (the expression axes' home) serves
  // combinations in v1; elsewhere none is offerable, so the condition is waived there (the spec's waiver rule)
  let combos: ComboItem[] | null = null;
  const comboEv = { combos: () => (combos ??= comboItemsOf(items, comboBaseOf, src.now ?? Date.now())), mic: !!src.micOnly };
  const lbc = areasOf(course).some((a) => a.id === 'touch');
  // R4: the slow records (Time: Pulse from Level 3, Subdivision from Level 4), waived while no slow take is served
  let slows: SlowItem[] | null = null;
  const slowEv = { slows: () => (slows ??= slowItemsOf(items, comboBaseOf)) };
  // owner 2026-12-20 (area-level-min-rule §1): the area is the MINIMUM of its required, shown sub-areas — an extra condition of the
  // one tier test (axisRank.ts TierChecks.subs): at t it asks every sub-area required by then (firstLevelOf in the track, the input
  // can measure it, a step of this track exists at t: odd metres at 7 and 8 are all jazz, owner 2026-12-25) to hold its own level ≥ t; a required one never touched counts as unmet. The stored
  // high-water and the shown rank never drop (axisRankStageA), so this only holds the area's next rise.
  const subMinChecks = (area: string): { conditions?: AxisCondition[]; tierChecks?: TierChecks } => {
    if (!hasKeySets(course)) return {};
    const asks = (t: number): SubId[] =>
      subAreasOf(course).filter((s) => s.area === area && s.gates && !skipSub(s.id) && subMeasurable(s.id, !!src.micOnly) && (firstLevelOf(s.id, track ?? undefined) ?? 99) <= t && subAskedAt(s.id, t, track)).map((s) => s.id);
    if (!subAreasOf(course).some((s) => s.area === area && s.gates)) return {};
    return { conditions: ['subs'], tierChecks: { subs: { source: (t) => asks(t).length > 0, met: (t) => asks(t).every((s) => (subLevelsOf().get(s) ?? -1) >= t) } } };
  };
  const areaChecks = (area: string) => joinChecks(lbc ? joinChecks(comboChecks(AREA_COMBO_SCOPE[area] ?? null, comboEv), area === 'time' ? slowChecks(['pulse', 'subdivision'], slowEv) : {}) : {}, subMinChecks(area));
  // SOLO v0.6 §10.2 item 2: the RH step of a sub-area with `rhFrom` (Bass, LH harmony), beside the combination and slow ones
  const rhChecks = (sub: SubId) => (SUB_AREA[sub].rhFrom !== undefined ? { conditions: ['rh' as const], tierChecks: { rhFrom: SUB_AREA[sub].rhFrom } } : {});
  const subChecks = (sub: SubId) => joinChecks(lbc ? joinChecks(comboChecks(subComboScope(sub), comboEv), slowChecks([sub], slowEv)) : {}, rhChecks(sub));
  // B3 §3.3: each piano sub-area's level over every drill area's exercises and records (a sub-area's steps can sit on
  // another area's row until the promotion chunk moves the rank to sub-areas)
  let subLv: Map<SubId, number | null> | null = null;
  // v1.8 §14.2: the sub-area a TunesTrack of this course feeds ranks its tunes' counts (`standards` on the piano Jazz track)
  const tunesSub = (sub: string): TunesTrack | null => tunesTracks().find((t) => t.course === course && t.sub === sub) ?? null;
  const subLevelsOf = (): Map<SubId, number | null> => {
    if (subLv) return subLv;
    const exs = drillAxes.flatMap((a) => evidenceOf(a).exs);
    const exercises = [...exs, ...exs.flatMap((e) => twinsElsewhere(course, e.id).flatMap((id) => familyExercises(familyOfLevelId(id)).filter((x) => x.ex.id === id).map((x) => x.ex)))].filter((e) => offeredT(e.id));
    const passes = coursePassesOf();
    // v1.8 §14.2: `standards` ranks the tunes' counts (one tune = one item), the other sub-areas their drill passes
    // owner 2026-12-19: Repertoire · Études ranks its études (its own core), as `standards` ranks its tunes
    const et = pieceInstOfCourse(course) && SUB_AREA.etudes.area === 'repertoire' ? etudesCores(course, src) : null;
    subLv = new Map(subAreasOf(course).map((s) => [s.id, s.id === 'etudes' ? (et?.area.rank ?? null) : tunesSub(s.id) ? standardsLevel(src, tunesSub(s.id)) : passes.length ? subCore({ exercises, passes, checksOf: subChecks }, s.id).rank : null]));
    return subLv;
  };
  const subsOf = (area: string): Partial<Record<SubId, number | null>> | undefined => (subAreasOf(course).length ? Object.fromEntries(subAreasOf(course).filter((s) => s.area === area).map((s) => [s.id, subLevelsOf().get(s.id) ?? null])) : undefined);
  let courseEvidence: KeyEvidence[] | null = null;
  const courseEvidenceOf = (): KeyEvidence[] => (courseEvidence ??= keyEvidenceOf(drillAxes.flatMap((a) => evidenceOf(a).played)).filter((e) => inT(e.exerciseId) || e.passAts.some((at) => inT(e.exerciseId, at))));
  function axisEvidence(axis: AreaDef) {
    const mine = byAxis.get(axis.id);
    const isTech = axis.id === 'technique';
    // SPEC-AREA-MEASURE D5 / §3.3: every exercise's tier is its content tier (contentTierOf), never a tempo tier
    // an untiered level's records count for nothing until it has a tier (v1.3 RT11)
    const played = (mine ?? []).flatMap((m) => {
      const tier = contentTier(m.levelId);
      return tier === null || !countsTowardLevels(tier) ? [] : [{ ...m, tier }];
    });
    const homes = new Map(played.map((m) => [m.st.itemId, m]));
    const keyOf = (d: Drill) => {
      const k = d.tonic ? d.tonic.key : d.spec.key;
      return ((k % 12) + 12) % 12;
    };
    const itemsOf = Object.fromEntries(played.map((m) => [m.st.itemId, m.st]));
    // owner 2026-12-15: the one sub-area pass by average (passByAverage.ts) in every drill area and course: the area's
    // sub-areas (the piano's, Technique's on the other instruments, else the area itself) and the exercises they hold
    const groupOf = (id: string): string => pianoSubOf(id) ?? (isTech ? techSubOf(course, id) : axis.id);
    const universe = instrumentExercises(course, axis);
    const avgRule = (rung?: number): AverageRule => ({ groupOf, universe: universe.filter((e) => (rung === undefined ? !e.id.includes('#r') : e.id.endsWith(`#r${rung}`))) });
    const passes = stageAPasses(
      itemsOf,
      (st) => {
        const m = homes.get(st.itemId);
        return m ? { exerciseId: m.levelId, tier: m.tier, key: keyOf(m.drill), startBpm: m.drill.startBpm, targetBpm: itemTargetBpm(m.drill) } : null;
      },
      axis.id,
      items,
      avgRule(),
    );
    for (const p of xferAll) if (rankAreaOf(course, xferFamily(p.exerciseId) ?? '') === axis.id) passes.push(p);
    // SPEC-SKILLS-FIX §3.1 rule 4–5: the studio's block takes, through the fresh pass test, as transfer-weighted `blk:`
    // records in the same pass list the stage passes are in (one rank function; never alone a tier)
    if (axis.id === 'improv') passes.push(...blockPasses(course, src.improv?.improvLog(course) ?? []));
    // SPEC-LEVELS-BY-COMBINATION R1: a met Touch or Time value of a clean combination take, as a cell record at its tier
    passes.push(...cellsOf(axis.id));
    passes.push(...alsoOf(axis.id));
    // §3.3 rung exercises (Technique): a rung passes by itemPass at rungBpm on the level's items
    if (isTech) {
      const rungT = new Map(played.map((m) => [m.st.itemId, rungTiersOf(course, m.levelId, m.tier)]));
      for (const t of new Set([...rungT.values()].flat()))
        passes.push(
          ...stageAPasses(
            itemsOf,
            (st) => {
              const m = homes.get(st.itemId);
              return m && rungT.get(st.itemId)?.includes(t) ? { exerciseId: rungId(m.levelId, t), tier: t, key: keyOf(m.drill), startBpm: m.drill.startBpm, targetBpm: rungBpm(m.drill, t) } : null;
            },
            axis.id,
            items,
            avgRule(t),
          ),
        );
    }
    // SKILLS-FIX §2.2 rules 10–11 (M8): a pass record counts only in the area its level counts in NOW — a level that moved
    // area stops counting in its old one at once, identical material counts once (its primary area), unknown ids stay
    for (let i = passes.length - 1; i >= 0; i--) if (!keepStoredPass(course, axis.id, passes[i].exerciseId, passes[i].at)) passes.splice(i, 1);
    const storedRaw = (stored?.passes(course, axis.id) ?? []).filter((p) => keepStoredPass(course, axis.id, p.exerciseId, p.at));
    // the axis's whole exercise list only when something can rank on it (the breadth rule needs |E(t)|); a started axis
    // with no pass shows "started" and no bar (never "0 of N")
    const exs0 = !axis.repertoire && (passes.length || storedRaw.length) ? instrumentExercises(course, axis) : [];
    // stored records written under the tempo tier are re-tiered by their exercise's content tier (ids never change)
    const exTier = new Map(exs0.map((e) => [e.id, e.tier]));
    const retiered = storedRaw.map((p) => (exTier.has(p.exerciseId) && exTier.get(p.exerciseId) !== p.tier ? { ...p, tier: exTier.get(p.exerciseId)! } : p));
    // owner 2026-12-12 per-hand tracking: a stored record written before the hand field takes the hand of the item that
    // passed it (practice/passHand.ts tagPassHands); the session write then stores it tagged
    const playedHands = new Map<string, Set<PassHand>>();
    for (const m of played) {
      const h = m.st.hands ?? itemHandOf(m.st.itemId);
      if (!h) continue;
      const k = `${m.levelId}|${keyOf(m.drill)}`;
      (playedHands.get(k) ?? playedHands.set(k, new Set()).get(k)!).add(h);
    }
    const storedPasses = tagPassHands(retiered, passes, playedHands);
    const all = mergePassRecords(storedPasses, passes);
    // R1 / M20: in Touch and Time the variant supply is content — each cell unit is an exercise at its record's tier
    const cellEx = all.filter((p) => p.exerciseId.startsWith(CELL_PREFIX)).map((p): AxisExercise => ({ id: p.exerciseId, available: true, tier: p.tier, keys: 0 }));
    const exs = cellEx.length ? [...exs0, ...cellEx] : exs0;
    // what the session write stores: the derived records and the old ones tagged now (at their stored tier)
    const retagged = storedPasses === retiered ? [] : storedRaw.flatMap((p, i) => (storedPasses[i] !== retiered[i] && storedPasses[i].hand ? [{ ...p, hand: storedPasses[i].hand }] : []));
    const persistPasses = retagged.length ? mergePassRecords(retagged, passes) : passes;
    return { mine, played, passes, exs, all, persistPasses };
  }
  const rows = areasOf(course).map((axis): AreaRow => {
    if (axis.id === 'reading' || axis.id === 'byear') return readingRow(course, axis, items, src, !!byAxis.get(axis.id) || stageAxes.has(axis.id));
    if (axis.repertoire && pieceInstOfCourse(course)) return repertoireRow(course, axis, src);
    const ev = evidenceOf(axis);
    const { mine, played, persistPasses } = ev;
    const exs = track ? ev.exs.filter((e) => inT(e.id)) : ev.exs;
    const all = track ? ev.all.filter((p) => inT(p.exerciseId, p.at)) : ev.all;
    const passes = track ? ev.passes.filter((p) => inT(p.exerciseId, p.at)) : ev.passes;
    const outOfTrack = !!track && !areaInTrack(axis.id, track, course);
    // (practice in free time starts an area too: "Not started" is only for one with no take at all)
    const started = !!mine || stageAxes.has(axis.id);
    const isTech = axis.id === 'technique';
    const placed = stored?.placedTier(course, axis.id) ?? null;
    const hw = stored?.rankHW(course, axis.id) ?? null;
    const barHW = stored?.barHW(course, axis.id) ?? null;
    let readyAt: (t: number) => number | null = (t) => readyAtOf(all, t);
    // owner 2026-12-15: Technique ranks like every area (no 2nd-best sub-area); its sub-areas gate through D1 below
    let ready: AxisRankCore = axisRankStageA({ exercises: exs.filter((e) => offeredT(e.id)), passes: all, rankHW: hw, placedTier: placed, courseTop: top, started, barHW, ...areaChecks(axis.id) });
    // SPEC-PRACTICE-BY-SUBAREA §4.3 / Q13: "Level N ready" also needs one pass in every key of the level's key set in
    // each key-based gating sub-area with content at the level (D1, SPEC-REHARM v2 §3.1: no "takes part" exemption); a
    // sub-area the learner's input cannot measure is not required (G-R19) — practice/keyState.ts, the one gate
    const gated = hasKeySets(course) ? keyGatedReady({ course, area: axis.id, ready, hw, readyAt, passes: coursePassesOf(), track: keyTrackOf(track, src.sole), micOnly: !!src.micOnly }) : null;
    if (gated) {
      ready = gated.ready;
      readyAt = gated.readyAt;
    }
    // §2.4 ready → round → level through the one promote(); an area whose round kind is not wired yet keeps the tier test
    const pending = roundPending(course, axis.id);
    let core = ready;
    let pr: PromotionOut | null = null;
    let roundOf: Omit<AreaRound, 'tier' | 'kind' | 'retryIn'> = {};
    const isImprov = axis.id === 'improv';
    if (!pending && !axis.repertoire) {
      // SKILLS-FIX §1.6 (B1, B2, owner Q2): the tries are the announced round records only, closed on read; a cold-takes
      // record counts only when its takes meet the composition rule the planner composes by. Improvisation's records
      // (unseen-blocks from Level 2 on a block route, else cold-takes on the drill families) keep the kind they were
      // played as, so a record from another device counts here too.
      const records = stored?.roundRecords?.(course, axis.id) ?? [];
      // Improvisation: the studio's block takes and the round takes are practice sessions in the area too (a drill round
      // take is a logged take of its item already)
      const sessions = isImprov ? areaSessions(played, [...(src.improv?.improvLog(course) ?? []).map((e) => e.at), ...roundTakeTimes(records)]) : areaSessions(played);
      const takes = coldTakesOf(course, played, isTech);
      const passed = new Map<string, number>();
      for (const p of all) passed.set(p.exerciseId, Math.max(passed.get(p.exerciseId) ?? -1, p.tier));
      const keyed = exs.some((e) => e.keys > 1);
      const recs = closedRecords(records, sessions, src.now ?? Date.now());
      const comp = { passed, keyed, ...(gated ? { keyOk: roundKeyOk } : {}) };
      const validate = (rec: RoundRecord, xs: readonly RoundTake[]) => rec.kind !== 'cold-takes' || validComposition(xs, rec.t, comp);
      const pin: PromotionIn = { ready: ready.rank, hw, readyAt, tries: (t, after) => recordTries(recs, t, after, validate), sessions, fresh: coldFreshSince(takes, sessions) };
      pr = promote(pin);
      core = promotedCore(ready, pr);
      // SKILLS-FIX §1.3: the one gate, and (when a round is served) what the planner composes it from
      if (pr.waiting !== null) {
        const now = src.now ?? Date.now();
        const g = roundGate(pin, pr, now);
        const t = g.serveTier ?? pr.waiting;
        const served = g.countsNow || g.serveTier !== undefined;
        const kind = roundKindOf(course, axis.id, { t, blockRoute: !!src.blockRoute })!;
        const exIds = new Set(exs.map((e) => e.id));
        const keyOk = gated ? (c: RoundPoolCand) => c.exerciseId.startsWith(CELL_PREFIX) || roundKeyOk(c.exerciseId, t, c.key) : () => true;
        // R6: a Touch or Time round also draws the learner's mastered combination items whose cell holds the tier
        const scope = lbc && (axis.id === 'touch' || axis.id === 'time') ? AREA_COMBO_SCOPE[axis.id] : null;
        const plainCands = roundPoolCands(played, all, t, (id) => exIds.has(id) && !id.startsWith(CELL_PREFIX));
        const poolAt = (fallback: boolean) => [...plainCands, ...(scope ? roundComboCands(comboEv.combos(), items, all, t, scope.subs, { fallback }) : [])].filter(keyOk);
        // owner 2026-12-15 (stall risk): a cell pass counts toward "ready" on 3 clean takes in 2 sessions, but the round draws
        // MASTERED combinations (R6). Ready on cells that are not mastered yet left fewer than 3 candidates: a round never
        // served, "Level t ready" forever. So the round is composed from what exists: when the mastered ones do not make a
        // valid round, the combination items whose cell holds the tier are offered as the missing candidates (never blocked).
        const composes = (cs: RoundPoolCand[]) => composeColdRound(cs, t, { passed: new Map(cs.map((c) => [c.exerciseId, c.tier] as [string, number])), keyed }) !== null;
        let poolCands: RoundPoolCand[] = [];
        if (served && kind === 'cold-takes') {
          poolCands = poolAt(false);
          if (scope && !composes(poolCands)) {
            const fb = poolAt(true);
            if (composes(fb)) poolCands = fb;
          }
        }
        // owner 2026-12-21 (default'): a clean round take is kept only once the learner played the item clean in practice
        // since the round (a clean counting take, or a clean cold take / check outside a round) and no practice of it
        // missed since (a cold take not clean outside a round, or the item's latest takes failing); an improvisation
        // block by its studio takes. Round takes never count as practice (their times are left out).
        const roundAts = roundTakeTimes(records);
        const practiceAt = (at: number, since: number) => at > since && !roundAts.some((r) => Math.abs(r - at) < 1000);
        const blockLog = isImprov ? (src.improv?.improvLog(course) ?? []) : [];
        const blockTakes = (id: string) => blockLog.filter((e) => !e.rid && blockItemId(e.level) === id);
        const practice: RetryPractice = {
          cleanSince: (id, since) =>
            blockTakes(id).some((e) => e.clean && practiceAt(e.at, since)) ||
            played.some((m) => m.levelId === id && ((m.st.passLog ?? []).some((x) => practiceAt(Date.parse(x.at), since)) || [...(m.st.cold ?? []), ...(m.st.checks ?? [])].some((c) => !c.rid && c.clean && practiceAt(Date.parse(c.at), since)))),
          missedSince: (id, since) =>
            blockTakes(id).some((e) => !e.clean && practiceAt(e.at, since)) ||
            played.some((m) => m.levelId === id && ((m.st.cold ?? []).some((c) => !c.rid && !c.clean && Date.parse(c.at) > since) || (m.st.fails > 0 && Date.parse(m.st.last) > since))),
        };
        const basis = retryBasis(recs, pr.waiting, practice);
        // owner 2026-12-21: the wait grows (2, 3, 4 sessions); a retry's brief says when the next try would come
        const fails = roundFails(pin, pr.waiting);
        roundOf = {
          ...g,
          readyAt: readyAt(t),
          // both describe the waiting tier (the planner uses them only when it serves that tier: roundPlan.ts)
          ...(basis ? { retry: basis } : {}),
          ...(fails > 0 ? { nextWait: retryWait(fails + 1) } : {}),
          ...(served && kind === 'cold-takes' ? { pool: { cands: poolCands, keyed, band: BAND_AREAS.has(axis.id) && t >= BAND_FROM } } : {}),
          ...(served && kind === 'unseen-blocks' ? { blocks: blockRoundItems(t, src.improv?.improvLog(course) ?? [], records, now) } : {}),
        };
      }
    }
    const counted = !axis.repertoire && !(axis.id === 'improv' && axis.gated && src.improvGated);
    const { row } = instrumentAreaLevel(course, axis.id, core, stored?.shownHW(course, axis.id) ?? null, top, null, counted);
    // §4.5–§4.6 the key lines for the level the learner works towards (the same coverage the gate read); D1: an area with
    // no counted pass yet gets none (its gate blocks, but a key list for work never begun is noise)
    const keys = gated && all.length && !axis.repertoire ? areaKeys(axis.id, nextLevelOf({ level: core.rank, placed: row.placed }, pr?.waiting ?? null), { course, passes: coursePassesOf(), evidence: courseEvidenceOf(), now: src.now ?? Date.now(), micOnly: !!src.micOnly }, keyTrackOf(track, src.sole)) : undefined;
    const playedEx = new Set((mine ?? []).map((m) => m.levelId));
    const waiting = (mine ?? []).filter((m) => {
      const tgt = itemTargetBpm(m.drill);
      if (statePassIn(items, m.st, m.drill.startBpm, tgt).target) return false;
      return (m.st.passLog ?? []).some((x) => x.bpm >= PASS_SHARE * tgt - 1e-9);
    }).length;
    // §2.8 Touch is measured on MIDI only: a microphone learner with no Touch level shows no number and is not counted
    const notMeasured = !!axis.repertoire || (axis.id === 'touch' && !!src.micOnly && row.level === null);
    const levelBar = notMeasured ? undefined : levelBarOf(course, row, pr?.waiting ?? null, { course, passes: coursePassesOf(), evidence: courseEvidenceOf(), now: src.now ?? Date.now() }, keyTrackOf(track, src.sole));
    return { ...row, ...(levelBar ? { levelBar } : {}), status: notMeasured ? 'not-measured' : row.status, counted: row.counted && !notMeasured && !outOfTrack, ...(outOfTrack ? { outOfTrack: true as const } : {}), def: axis, played: playedEx.size, passed: new Set(passes.filter((p) => !p.exerciseId.startsWith(BLOCK_PREFIX)).map((p) => p.exerciseId)).size, ear: null, interim: false, persist: { rankHW: core.rankHW, passes: persistPasses }, waiting, ...(pr && pr.waiting !== null ? { round: { tier: pr.waiting, kind: roundKindOf(course, axis.id, { t: pr.waiting, blockRoute: !!src.blockRoute })!, retryIn: pr.retryIn, ...roundOf } } : {}), ...(keys ? { keys } : {}), ...(subsOf(axis.id) ? { subs: subsOf(axis.id) } : {}) };
  }).map((row): AreaRow => (hasKeySets(course) && row.placed !== null ? { ...row, ...placedOf(stored, course, row, (s) => row.subs?.[s] ?? null) } : row));
  // B8: the one key learner of the course (the By key grid and entry read the same records the gate read)
  if (hasKeySets(course)) ROWS_LEARNER.set(rows, { course, passes: coursePassesOf(), evidence: courseEvidenceOf(), now: src.now ?? Date.now(), ...(track ? { track: keyTrackOf(track, src.sole) } : {}) });
  return rows;
}

// ---------------------------------------------------------------------------------------------------------------------
// Sight-reading (SPEC-REPERTOIRE-READING §3.3, W1): the same engine, fed ONLY by fresh first-contact attempts
// (measure/readingRank.ts); the exercises are the axis's reading levels under the `read:` record prefix, so the item
// tempo passes stored before (plain level ids) stop feeding the rank while the stored high-water stays (§5 migration).

/** The `read:` record prefix of the Sight-reading axis's exercises and sticky passes. */
export const READ_PREFIX = 'read:';

/** The reading level of a (possibly salted) reading item: the family's level holding the spec of its kind, hands and option
 *  (k-ear's bass line by ear is an option a level: k-ear-26 at 3, -28 at 4, -5 at 5; read by kind and hands alone, a pass of the
 *  Level 3 one was written as the Level 5 step, 2026-12-23), else the first level of its kind and hands. */
const READ_LEVEL = new Map<string, string | null>();
function readLevelId(family: string, itemId: string): string | null {
  const [, kind, , hands] = itemId.split(':');
  // B3b / B10: a transposition into the key (k-ear transpose-k, option = its level) is its level's step (TRANSPOSE_STEPS:
  // k-ear-17…23, L4 k-ear-8) when the key is in K_T(level) of its mode; outside the key rule it is practice: no record
  if (family === 'k-ear' && kind === 'transpose-k') {
    const L = Number(/:op(\d+)(:|$)/.exec(itemId)?.[1] ?? NaN);
    const key = Number(itemId.split(':')[2]);
    const minor = itemId.split(':').includes('m');
    return L >= 1 && L <= 8 && keySet('transpose', L, minor ? 'minor' : 'major').includes(key) ? TRANSPOSE_STEPS[L - 1] : null;
  }
  const option = Number(/:op(\d+)(:|$)/.exec(itemId)?.[1] ?? 0);
  const tag = `${family}|${kind}|${hands}|${option}`;
  if (READ_LEVEL.has(tag)) return READ_LEVEL.get(tag)!;
  const lvs = familyById(family as FamilyId)?.levels ?? [];
  const hit = lvs.find((lv) => lv.specs.some((s) => s.kind === kind && s.hands === hands && (s.option ?? 0) === option)) ?? lvs.find((lv) => lv.specs.some((s) => s.kind === kind && s.hands === hands)) ?? lvs.find((lv) => lv.specs.some((s) => s.kind === kind));
  READ_LEVEL.set(tag, hit?.id ?? null);
  return hit?.id ?? null;
}

/** The `ear:` record prefix of the By-ear axis's exercises and sticky passes (SPEC-AREA-MEASURE §3.4). */
export const EAR_PREFIX = 'ear:';

/** The two fresh-attempt areas (§3.4, §3.11): the channel of a first contact, the record prefix, the families whose items
 *  can be first contact. One row builder serves both (`freshRow`). */
const FRESH_SPEC = {
  reading: { channel: 'page-sight', prefix: READ_PREFIX, families: READ_FAMILIES },
  byear: { channel: 'ear-fresh', prefix: EAR_PREFIX, families: D4_EAR_FAMILIES },
} as const satisfies Record<string, { channel: FreshChannel; prefix: string; families: ReadonlySet<string> }>;
type FreshArea = keyof typeof FRESH_SPEC;

/** The families of a course's Sight-reading (or By-ear) axis, LEVEL_HOME moves included. */
function freshFamiliesOf(course: CourseId, axis: AreaDef): Set<string> {
  return new Set(areaFamilies(course, axis.id));
}

/** The fresh attempts of a course's Sight-reading (or By-ear) axis (its families, LEVEL_HOME moves included). */
export function readingAttemptsOf(course: CourseId, items: Record<string, ItemState>, area: FreshArea = 'reading'): ReadingAttempt[] {
  const axis = areasOf(course).find((a) => a.id === area);
  if (!axis) return [];
  return freshReadingAttempts(items, freshFamiliesOf(course, axis), FRESH_SPEC[area].channel);
}

/**
 * SPEC-SIGHT-READING-LADDER §1.2 / §3.3 / §9 (owner 2026-12-12: reading and by-ear are measured LIKE SCALES): the item
 * passes of a Sight-reading or By-ear axis by the frozen scale rule (`itemPass` via stageAPasses) at the item's target
 * (the at-tempo stage c), over its measuring takes only (new content, within the hearings allowance:
 * measure/freshItemPass.ts). Each record is the item's reading (by-ear) step in its key, under the area's record prefix
 * (the exercise ids the area always had); a transposition outside its key rule is practice (readLevelId: no step).
 */
export function freshItemPasses(course: CourseId, axis: AreaDef, items: Record<string, ItemState>, levelTier: ReadonlyMap<string, number>, prefix: string): AxisPass[] {
  return freshItemEvidence(course, axis, items, levelTier, prefix).passes;
}

/** A measuring take as promotion-round evidence: its step (record id), key, and the tier it stands for — the step's tier
 *  when played at ≥ PASS_SHARE of the item's target (stage c), else −1 (stages a and b never count). */
export interface FreshRoundTake {
  at: string;
  clean: boolean;
  tier: number;
  exerciseId: string;
  key: number;
  /** The item is in the minor (its id's `m`). */
  minor: boolean;
  /** Its tempo and the item's target (stage c): the round's frozen-rule check (practice/freshRound.ts). */
  bpm: number;
  target: number;
  /** The tier its round salt asked (null: a practice take). */
  rd: number | null;
  /** The step's content tier (whatever the tempo). */
  stepTier: number;
}

/** freshItemPasses, with the measuring takes the promotion round reads (SPEC-SIGHT-READING-LADDER §3.4). */
export function freshItemEvidence(course: CourseId, axis: AreaDef, items: Record<string, ItemState>, levelTier: ReadonlyMap<string, number>, prefix: string): { passes: AxisPass[]; takes: FreshRoundTake[] } {
  const fams = freshFamiliesOf(course, axis);
  const homes = new Map<string, { exerciseId: string; tier: number; key: number; startBpm: number; targetBpm: number }>();
  const measured: Record<string, ItemState> = {};
  const takes: FreshRoundTake[] = [];
  for (const st of Object.values(items)) {
    if (!st || !(st.takes > 0) || !fams.has(String(st.family))) continue;
    // SPEC-SIGHT-READING-LADDER §3.4 / §4: only stage c counts toward the level (stages a / b are its practice rungs)
    if (stageOfItemId(st.itemId) !== 'c') continue;
    const lid = readLevelId(String(st.family), st.itemId);
    const tier = lid ? levelTier.get(lid) : undefined;
    const home = tier === undefined ? null : itemHome(st);
    if (!home || tier === undefined) continue;
    const k = home.drill.tonic ? home.drill.tonic.key : home.drill.spec.key;
    const h = { exerciseId: prefix + lid, tier, key: ((k % 12) + 12) % 12, startBpm: home.drill.startBpm, targetBpm: itemTargetBpm(home.drill) };
    homes.set(st.itemId, h);
    const allow = hearingAllowance(home.drill.spec);
    measured[st.itemId] = measuringItem(st, allow);
    const minor = st.itemId.split(':').slice(4).includes('m');
    for (const x of measuringTakes(st, allow)) takes.push({ at: x.at, clean: x.clean, tier: x.bpm >= PASS_SHARE * h.targetBpm - 1e-9 ? tier : -1, exerciseId: h.exerciseId, key: h.key, minor, bpm: x.bpm, target: h.targetBpm, rd: roundTierOfSalt(x.sd), stepTier: tier });
  }
  takes.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  return { passes: stageAPasses(measured, (st) => homes.get(st.itemId) ?? null, axis.id, measured), takes };
}

/** The Sight-reading row alone (the one level every reader shows: Settings, the cursor hint, the skill map). */
export function readingArea(course: CourseId, src: ProgressSources): AreaRow | null {
  if (rowsOf(course) !== 'instrument') return courseAreas(course, src).find((a) => a.area === 'reading') ?? null;
  const axis = areasOf(course).find((a) => a.id === 'reading');
  if (!axis) return null;
  const items = src.items ?? {};
  const played = Object.values(items).some((st) => st && wasPlayed(st) && rankAreaOf(course, String(st.family)) === 'reading');
  return nextLevelLine(readingRow(course, axis, items, src, played));
}

/** The Sight-reading and By-ear rows (SPEC-SIGHT-READING-LADDER §1.2, §3, §9; owner 2026-12-12): measured like scales —
 *  the item (the step in a key, new content every take) passes by the frozen `itemPass` at its target over its measuring
 *  takes (freshItemPasses), the level is ready when the axis rank holds AND every key of the level's key set (K_R, K_E,
 *  K_T) has a pass (keyGatedReady), the exercises the axis's levels of the fresh families under the area's record prefix.
 *  Stored records keep counting: the READING_PASS records written before (same ids, sticky); item-tempo passes stored
 *  before the prefix (plain level ids, the fixed-content era) stay ignored. The promotion round and the "new music read"
 *  stat still read the fresh first-contact attempts. */
function readingRow(course: CourseId, axis: AreaDef, items: Record<string, ItemState>, src: ProgressSources, played: boolean): AreaRow {
  const top = topOf(course);
  const spec = FRESH_SPEC[axis.id as FreshArea] ?? FRESH_SPEC.reading;
  const PREFIX = spec.prefix;
  // the levels whose takes can be first contact (a fresh family); a level moved home here from another family (a
  // rhythm-reading control level) is never met fresh, so it is no exercise of this rank
  // SPEC-TRACKS §3: on the piano, the track's levels only (Sight-reading V from Level 4, harmony by ear V)
  const track: TrackId | null = hasTracks(course) ? (src.track ?? defaultTrackOf(course)!) : null;
  const inT = (id: string): boolean => !track || itemInTrack(id, track);
  const levels = instrumentExercises(course, axis).filter((e) => spec.families.has(e.id.replace(/-\d+$/, '')) && inT(e.id));
  const byLevel = new Map(levels.map((e) => [e.id, e]));
  // §3.1 sources 2–3 (P5): library excerpts and a piece's first read join the item attempts (Sight-reading only)
  const itemAtts = readingAttemptsOf(course, items, axis.id as FreshArea);
  const attempts = axis.id === 'reading' ? [...itemAtts, ...pieceReadAttempts(course, src.pieces ?? [], itemAtts)].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)) : itemAtts;
  const levelOfAttempt = (a: ReadingAttempt) => {
    if (isPoolAttempt(a)) return { levelId: PREFIX + POOL_ID, tier: a.R ?? 0, keyed: false, pool: true };
    const id = readLevelId(a.family, a.itemId);
    const e = id ? byLevel.get(id) : undefined;
    return e && id ? { levelId: PREFIX + id, tier: e.tier, keyed: e.keys > 1 } : null;
  };
  // the practice sessions the fresh attempts lie in (P8: the round's sessions and the "new music read" stat)
  const practice = practiceTakesOf(course, items, src.pieces ?? []);
  // owner 2026-12-12 (measured like scales): the item passes by the frozen rule over its measuring takes
  const ev = freshItemEvidence(course, axis, items, new Map(levels.map((e) => [e.id, e.tier])), PREFIX);
  // the secondary pool (REP §3.1 sources 2-3: a piece's first read, library excerpts) keeps its key-free records: they add
  // breadth at their R tier, never a key of the key gate (a key-free record covers no key, keyState.ts)
  const passes = [...ev.passes, ...readingPassRecords(attempts.filter(isPoolAttempt), levelOfAttempt, undefined, practice)];
  const stored = axisForTrack(src.axis, course, track);
  // only the area's records count (the prefix: READING_PASS ones written before stay, sticky); an item-tempo pass stored
  // before the prefix (a plain level id) is ignored
  const storedPasses = (stored?.passes(course, axis.id) ?? []).filter((p) => p.exerciseId.startsWith(PREFIX));
  const all = mergePassRecords(storedPasses, passes).filter((p) => inT(p.exerciseId));
  // the secondary pool is an exercise at a tier once the learner has its record there (it never widens an empty tier)
  const poolEx: AxisExercise[] = [...new Set(all.filter((p) => p.exerciseId.startsWith(PREFIX + POOL_ID + '-')).map((p) => p.tier))].map((t) => ({ id: `${PREFIX}${POOL_ID}-${t}`, tier: t, keys: 0, available: true }));
  const exs: AxisExercise[] = all.length ? [...levels.map((e) => ({ ...e, id: PREFIX + e.id })), ...poolEx] : [];
  const started = played || attempts.length > 0 || passes.length > 0;
  const hw = stored?.rankHW(course, axis.id) ?? null;
  const ready0 = axisRankStageA({ exercises: exs, passes: all, rankHW: hw, placedTier: stored?.placedTier(course, axis.id) ?? null, courseTop: top, started, barHW: stored?.barHW(course, axis.id) ?? null });
  // SPEC-PRACTICE-BY-SUBAREA Q13 / SPEC-SIGHT-READING-LADDER §3.4 / §9.2: the key gate of every key-based sub-area —
  // reading K_R(L), melody and harmony by ear K_E(L), transposition K_T(L)
  const gated = keyGatedReady({ course, area: axis.id, ready: ready0, hw, readyAt: (t) => readyAtOf(all, t), passes: all, track: keyTrackOf(track, src.sole) });
  const ready = gated.ready;
  // SPEC-SIGHT-READING-LADDER §3.4 / AUDIT-BY-EAR §4.8 the promotion round (practice/freshRound.ts; the interim "4 fresh
  // takes in one sitting, ≥ 3 clean" is gone): 2–3 keys sampled from the level's set, stalest first, one fresh stage-c take
  // each (salted as round takes), the frozen rule on each take — each in a key of the step's set for the tier (roundKeyOk)
  const sessions = sessionsIn(ev.takes, practice);
  const area = axis.id === 'byear' ? 'byear' : 'reading';
  const rtakes: RoundTakeIn[] = ev.takes.map((x) => ({ at: x.at, clean: x.clean, bpm: x.bpm, target: x.target, tier: x.stepTier, key: x.key, minor: x.minor, rd: x.rd, exerciseId: x.exerciseId }));
  const roundOpts = (t: number) => ({ sessions, keyCount: freshRoundKeyCount(roundSetSize(course, area, t)), keyOk: (x: RoundTakeIn, tt: number) => !hasKeySets(course) || roundKeyOk(x.exerciseId.slice(PREFIX.length), tt, x.key) });
  const pin: PromotionIn = { ready: ready.rank, hw, readyAt: gated.readyAt, tries: (t, after) => freshRoundTries(rtakes, t, after, roundOpts(t)), sessions, fresh: freshItemsSince(ev.takes) };
  const pr = promote(pin);
  // SKILLS-FIX §1.3 step 1 (B4): the one gate, for the planner (the served tier's keys are the ones the round samples)
  const gate = pr.waiting !== null ? roundGate(pin, pr, src.now ?? Date.now()) : null;
  const servedT = gate?.serveTier ?? pr.waiting;
  // the last round taken (the Skill map's result line names what it measured against the target)
  const lastRd = rtakes.reduce<RoundTakeIn | null>((b, x) => (x.rd !== null && (!b || x.at > b.at) ? x : b), null);
  const roundLast = lastRd ? freshRoundTries(rtakes, lastRd.rd!, -Infinity, roundOpts(lastRd.rd!)).pop() : undefined;
  const core = promotedCore(ready, pr);
  const { row } = instrumentAreaLevel(course, axis.id, core, stored?.shownHW(course, axis.id) ?? null, top, null, true);
  const levelsRead = new Set(attempts.map((a) => levelOfAttempt(a)?.levelId).filter(Boolean));
  const keys = hasKeySets(course) ? areaKeys(axis.id, nextLevelOf({ level: core.rank, placed: row.placed }, pr.waiting), { course, passes: all, now: src.now ?? Date.now() }, keyTrackOf(track, src.sole)) : undefined;
  const levelBar = levelBarOf(course, row, pr.waiting, { course, passes: all, now: src.now ?? Date.now() }, keyTrackOf(track, src.sole));
  return { ...row, ...(levelBar ? { levelBar } : {}), def: axis, played: levelsRead.size, passed: new Set(all.map((p) => p.exerciseId)).size, ear: null, interim: false, persist: { rankHW: core.rankHW, passes }, waiting: 0, fresh: freshCount(attempts, practice), ...(pr.waiting !== null && gate && servedT !== null ? { round: { tier: pr.waiting, kind: roundKindOf(course, axis.id)!, retryIn: pr.retryIn, keys: freshRoundKeys(course, area, pr.waiting, all, items, src.now ?? Date.now()), ...gate, readyAt: gated.readyAt(servedT) } } : {}), ...(roundLast ? { roundLast } : {}), ...(keys ? { keys } : {}) };
}

/**
 * SKILLS-FIX §1.3 step 1 (B4) and K6: does the waiting tier's round count now (`roundCountsNow`)? If not, the highest
 * LOWER tier above the promoted level whose round would count now is served instead (`serveTier`): a failed check at the
 * top tier never holds back a lower ready one (RT9), and both go through the one gate `roundCountsNow`.
 */
function roundGate(pin: PromotionIn, pr: PromotionOut, now: number): { countsNow: boolean; serveTier?: number } {
  const top = pr.waiting!;
  if (roundCountsNow(pin, top, now)) return { countsNow: true };
  for (let t = top - 1; t > Math.max(pr.level ?? -1, 0); t--) if (roundCountsNow(pin, t, now)) return { countsNow: false, serveTier: t };
  return { countsNow: false };
}

/** AM §3.8 the band-capable areas and the tier a band take joins their cold-takes round from (axisRank's band source). */
const BAND_AREAS = new Set(['time', 'comping']);
const BAND_FROM = 2;

/**
 * SKILLS-FIX §1.3 step 3 the cold-takes candidates of an area at tier t: every passed exercise (the sticky pass records,
 * stored + today's) at ≥ t, once per passed key, with the item that plays it — the played item of that level in that
 * key, else the level's first drill in that key — and its round tempo (`itemTargetBpm`; a rung's `rungBpm`). `last` = that
 * key's last take, `exLast` = the exercise's last take in any key. Transfer and pool records are no exercise to serve.
 */
/**
 * SPEC-LEVELS-BY-COMBINATION R6: the combination candidates of a Touch or Time round at t — each mastered combination item
 * (VL §5.4) holding a value of the area whose cell record (R1: comboTier) is at ≥ t, served as its combination drill
 * (withExpr, its own item id; its clean is conjunctive, R7) with the cell as the round's exercise. One candidate an item.
 */
export function roundComboCands(combos: readonly ComboItem[], items: Record<string, ItemState | undefined>, passes: readonly AxisPass[], t: number, subs: ReadonlySet<SubId>, o: { fallback?: boolean } = {}): RoundPoolCand[] {
  const cell = new Map<string, number>();
  for (const p of passes) if (p.exerciseId.startsWith(CELL_PREFIX)) cell.set(p.exerciseId, Math.max(cell.get(p.exerciseId) ?? -1, p.tier));
  const out: RoundPoolCand[] = [];
  const mod = (k: number) => ((k % 12) + 12) % 12;
  const cand = (ci: ComboItem, v: ExprValue, base: NonNullable<ReturnType<typeof itemHome>>, drill: Drill, fallback: boolean): RoundPoolCand => {
    const st = items[drill.itemId];
    const k = base.drill.tonic ? base.drill.tonic.key : base.drill.spec.key;
    const id = cellId(v, ci.base.family);
    return { exerciseId: id, tier: cell.get(id)!, key: mod(k), last: st?.last ? Date.parse(st.last) : null, levelId: base.levelId, family: base.drill.spec.family, drill, bpm: itemTargetBpm(base.drill), exLast: null, bandCapable: false, ...(fallback ? { fallback: true as const } : {}) };
  };
  const baseOf = (ci: ComboItem) => {
    // the base's own drill (an item of another area: a scale under a Touch value)
    const plain = plainOfExpr(ci.id);
    const st0 = items[plain] ?? items[ci.id];
    return st0 ? itemHome({ ...st0, itemId: plain }) : null;
  };
  const held = (ci: ComboItem) => ci.combo.filter((x) => subs.has(AXIS_INFO[x.axis].sub) && (cell.get(cellId(x, ci.base.family)) ?? -1) >= t);
  for (const ci of combos) {
    // the fallback offers the cell's own combination item before it is mastered (its cell already counts toward ready)
    const mastered = comboMastered(ci);
    if (!o.fallback && !mastered) continue;
    const base = baseOf(ci);
    const v = base ? held(ci)[0] : undefined;
    if (!base || !v) continue;
    const drill = withExpr(base.drill, ci.combo);
    if (drill) out.push(cand(ci, v, base, drill, !mastered));
  }
  // the fallback, second pass: an item that holds two cells (staccato with mp) stands for one exercise in a round, so each
  // further cell it holds is offered as its own one-value combination of the same base (the cell's unit is the value on
  // the base family, VAR §9), never left without a candidate
  if (o.fallback)
    for (const ci of combos) {
      const base = baseOf(ci);
      if (!base) continue;
      for (const v of held(ci)) {
        if (out.some((c) => c.exerciseId === cellId(v, ci.base.family))) continue;
        const drill = withExpr(base.drill, [v]);
        if (drill) out.push(cand(ci, v, base, drill, true));
      }
    }
  return out;
}
function roundPoolCands(played: readonly { st: ItemState; levelId: string; drill: Drill; tier: number }[], passes: readonly AxisPass[], t: number, isExercise: (id: string) => boolean): RoundPoolCand[] {
  const mod = (k: number) => ((k % 12) + 12) % 12;
  const keyOfD = (d: Drill) => mod(d.tonic ? d.tonic.key : d.spec.key);
  const lastOf = (st: ItemState) => (st.last ? Date.parse(st.last) : null);
  const exLast = new Map<string, number>();
  for (const m of played) {
    const l = lastOf(m.st);
    if (l !== null) exLast.set(m.levelId, Math.max(exLast.get(m.levelId) ?? -Infinity, l));
  }
  const best = new Map<string, AxisPass>();
  for (const p of passes) {
    if (p.tier < t || p.transfer || p.countsForRank === false || !isExercise(p.exerciseId)) continue;
    const k = `${p.exerciseId}|${p.key ?? ''}`;
    if (!best.has(k)) best.set(k, p);
  }
  const out: RoundPoolCand[] = [];
  for (const p of best.values()) {
    const levelId = levelOfExercise(p.exerciseId);
    const family = levelId.replace(/-\d+$/, '');
    const mine = played.filter((m) => m.levelId === levelId && (p.key === null || keyOfD(m.drill) === mod(p.key)));
    const hit = [...mine].sort((a, b) => (lastOf(b.st) ?? 0) - (lastOf(a.st) ?? 0))[0];
    let drill: Drill | null = hit?.drill ?? null;
    if (!drill) {
      const lv = familyById(family as FamilyId)?.levels.find((l) => l.id === levelId);
      if (lv) {
        const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder).map(mod);
        const ks = p.key !== null && keys.includes(mod(p.key)) ? [mod(p.key)] : keys.slice(0, 1);
        try {
          drill = ks.length ? (levelDrills({ ...lv, keys: ks }, DEFAULT_DRILL_SETTINGS.keyOrder)[0] ?? null) : null;
        } catch {
          drill = null;
        }
      }
    }
    if (!drill) continue;
    const rung = p.exerciseId !== levelId;
    const last = mine.reduce<number | null>((m, x) => {
      const l = lastOf(x.st);
      return l === null ? m : Math.max(m ?? -Infinity, l);
    }, null);
    out.push({ exerciseId: p.exerciseId, tier: p.tier, key: p.key, last, levelId, family, drill, bpm: rung ? rungBpm(drill, p.tier) : itemTargetBpm(drill), exLast: exLast.get(levelId) ?? null, bandCapable: !!drill.band });
  }
  return out;
}

/**
 * SKILLS-FIX §1.3 / §1.4 a fresh-items round's lead-in: one SEEN item of the same mode (Sight-reading: a read excerpt; By
 * ear: a heard phrase) at a tier ≤ t − 1 (the highest such tier, then the most recent), played once before the first
 * fresh item and never counted. Null = none seen yet (the round runs without one). Pure.
 */
export function freshLeadIn(course: CourseId, area: FreshRoundArea, items: Record<string, ItemState>, t: number): Drill | null {
  const axis = areasOf(course).find((a) => a.id === area);
  if (!axis) return null;
  const fams = FRESH_SPEC[area].families;
  const tierOf = new Map(instrumentExercises(course, axis).map((e) => [e.id, e.tier]));
  let best: { d: Drill; tier: number; at: string } | null = null;
  for (const st of Object.values(items)) {
    if (!st || !st.takes || !fams.has(String(st.family))) continue;
    const lv = readLevelId(String(st.family), st.itemId);
    const tier = lv ? (tierOf.get(lv) ?? -1) : -1;
    if (tier < 0 || tier > t - 1) continue;
    const home = itemHome(st);
    if (!home) continue;
    const at = st.last ?? '';
    if (!best || tier > best.tier || (tier === best.tier && at > best.at)) best = { d: home.drill, tier, at };
  }
  return best?.d ?? null;
}

/** The course's practice takes (every item's take log, else its last take; every piece take of the course's instrument):
 *  the practice session a fresh attempt lies in (sessionsAdapter `sessionsIn`). */
export function practiceTakesOf(course: CourseId, items: Record<string, ItemState>, pieces: readonly RepPieceLike[]): PracticeTake[] {
  const out: PracticeTake[] = [];
  for (const st of Object.values(items)) {
    if (!st) continue;
    if (st.takeLog?.length) for (const x of st.takeLog) out.push(x);
    else if (st.last && st.takes > 0) out.push({ at: st.last });
  }
  const inst = pieceInstOfCourse(course);
  if (inst) for (const sp of pieces) if (pieceInstrument(sp.instrument).id === inst) for (const e of sp.plan.log ?? []) out.push({ at: e.at });
  return out;
}

/** The reading tier a round attempt counts at (its reading level's tier, readingRow's rule); -1 = not on the axis. */
export function readingTierOf(course: CourseId, family: string, itemId: string): number {
  const axis = areasOf(course).find((x) => x.id === 'reading');
  const home = axis ? readLevelId(family, itemId) : null;
  return home ? (instrumentExercises(course, axis!).find((e) => e.id === home)?.tier ?? -1) : -1;
}

/** The sub-area whose keys a fresh area's round samples: the first of the course's fresh ones there that asks for keys at t (the piano:
 *  Sight-reading K_R; By ear melody K_E, then harmony). */
const roundSubOf = (course: CourseId, area: FreshRoundArea, t: number): SubId | null => subAreasOf(course).find((s) => s.area === area && s.fresh && requiredKeys(s.id, t).length > 0)?.id ?? null;

/** A fresh area's measured steps at tier ≥ t outside the key-set courses (the lowest tier first). */
function freshStepsAtLeast(course: CourseId, area: FreshRoundArea, t: number): LevelDef[] {
  const axis = areasOf(course).find((a) => a.id === area);
  if (!axis) return [];
  const fams = FRESH_SPEC[area].families;
  return instrumentExercises(course, axis)
    .filter((e) => fams.has(e.id.replace(/-\d+$/, '')) && e.tier >= t)
    .sort((a, b) => a.tier - b.tier)
    .map((e) => familyById(e.id.replace(/-\d+$/, '') as FamilyId)?.levels.find((l) => l.id === e.id))
    .filter((l): l is LevelDef => !!l && l.specs.length > 0);
}

/** The size of the key set a tier-t round samples from (piano: the sub-area's required keys; else the round step's keys). */
function roundSetSize(course: CourseId, area: FreshRoundArea, t: number): number {
  if (hasKeySets(course)) {
    const sub = roundSubOf(course, area, t);
    return sub ? requiredKeys(sub, t).length : 0;
  }
  const lv = freshStepsAtLeast(course, area, t)[0];
  return lv ? new Set(levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder).map((k) => ((k % 12) + 12) % 12)).size : 0;
}

/**
 * SPEC-SIGHT-READING-LADDER §3.4 the round's keys at tier t: `freshRoundKeyCount` of the level's set, stalest first —
 * the piano draws them like every key-based sub-area (keyState.ts `roundKeys`: covered keys, oldest last pass); a course
 * without key sets takes the round step's keys, the one played longest ago in the area first.
 */
export function freshRoundKeys(course: CourseId, area: FreshRoundArea, t: number, passes: readonly KeyLearner['passes'][number][], items: Record<string, ItemState>, now: number): KeyRef[] {
  if (hasKeySets(course)) {
    const sub = roundSubOf(course, area, t);
    if (!sub) return [];
    const req = requiredKeys(sub, t);
    const n = freshRoundKeyCount(req.length);
    const got = roundKeys(sub, t, { passes, now });
    // (a key-gated ready tier has every key covered; a stored high-water may not: the rest, stalest by any take)
    if (got.length >= n) return got.slice(0, n);
    const rest = req.filter((k) => !got.some((g) => g.pc === k.pc && g.minor === k.minor));
    return [...got, ...stalestKeys(rest, (k) => areaKeyLast(course, area, k, items))].slice(0, n);
  }
  const lv = freshStepsAtLeast(course, area, t)[0];
  if (!lv) return [];
  const minor = (lv.specs as { minor?: boolean }[]).every((x) => x.minor);
  const keys = [...new Set(levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder).map((k) => ((k % 12) + 12) % 12))].map((pc) => ({ pc, minor }));
  return stalestKeys(keys, (k) => areaKeyLast(course, area, k, items)).slice(0, freshRoundKeyCount(keys.length));
}

/** The last take (ms) of the area's items in a key (null: never). */
function areaKeyLast(course: CourseId, area: FreshRoundArea, k: KeyRef, items: Record<string, ItemState>): number | null {
  const axis = areasOf(course).find((a) => a.id === area);
  if (!axis) return null;
  const fams = freshFamiliesOf(course, axis);
  let at: number | null = null;
  for (const st of Object.values(items)) {
    if (!st || !(st.takes > 0) || !fams.has(String(st.family)) || !st.last) continue;
    const parts = st.itemId.split(':');
    if (((Number(parts[2]) % 12) + 12) % 12 !== k.pc || parts.slice(4).includes('m') !== k.minor) continue;
    const t = Date.parse(st.last);
    if (Number.isFinite(t) && (at === null || t > at)) at = t;
  }
  return at;
}

/** The round step for one key at tier t: piano — the sub-area's measured content at exactly t offering the key in its
 *  form (as `requiredKeys` reads it); elsewhere the lowest measured step at ≥ t. `pick` chooses among several. */
function roundStepFor(course: CourseId, area: FreshRoundArea, t: number, k: KeyRef, pick: number): LevelDef | null {
  if (hasKeySets(course)) {
    const sub = roundSubOf(course, area, t);
    if (!sub) return null;
    const feed = FRESH_SPEC[area].families;
    const cands = contentAt(sub, t).filter((s) => !s.ex?.includes('#r') && feed.has(s.id.replace(/-\d+$/, '')) && s.forms.includes(k.minor ? 'minor' : 'major') && s.keys.includes(k.pc));
    const s = cands.length ? cands[pick % cands.length] : null;
    return s ? familyById(s.id.replace(/-\d+$/, '') as FamilyId)?.levels.find((l) => l.id === s.id) ?? null : null;
  }
  return freshStepsAtLeast(course, area, t)[0] ?? null;
}

/**
 * The round's takes (SPEC-SIGHT-READING-LADDER §3.4): one fresh stage-c passage (call) per sampled key, salted as a round
 * take (`roundSalt`: the same passage on a reload the same day), titled as the round. Empty when a key has no step.
 */
export function freshRoundDrills(course: CourseId, area: FreshRoundArea, tier: number, keys: readonly KeyRef[], day: string): Drill[] {
  const di = Math.floor(Date.parse(`${day}T12:00:00Z`) / 86_400_000) || 0;
  const out: Drill[] = [];
  keys.forEach((k, i) => {
    const lv = roundStepFor(course, area, tier, k, di + i);
    if (!lv) return;
    const forms = (lv.specs as { minor?: boolean }[]).filter((x) => !!x.minor === k.minor);
    const pool = forms.length ? forms : lv.specs;
    const spec = pool[(di + i) % pool.length] as SpecTemplate;
    try {
      out.push(generate({ ...spec, key: k.pc, salt: roundSalt(area, tier, k, day) } as DrillSpec));
    } catch {
      /* a spec that cannot build in this key: the key has no take */
    }
  });
  if (out.length < keys.length) return [];
  const n = out.length;
  return out.map((d, i) => ({ ...d, title: { en: `Level ${tier} check · ${i + 1} of ${n}`, he: `בדיקת רמה ${tier} · ${i + 1} מתוך ${n}` } }));
}

/**
 * §4.2 the shared structure: the tier test's rank is the READY tier; the shown rank is the promoted one. While a ready
 * tier waits for its round the bar names the round (one line, never a hidden rule).
 */
function promotedCore(ready: AxisRankCore, pr: PromotionOut): AxisRankCore {
  if (pr.level === ready.rank) return { ...ready, rankHW: pr.hw };
  const status = pr.level === null && ready.status === 'ranked' ? 'started' : ready.status;
  const bar = pr.waiting !== null ? { next: pr.waiting, have: 0, need: 1, into: 0.9, drawn: 0.9, barHW: { next: pr.waiting, into: 0.9 }, missing: ['round' as const] } : ready.bar;
  return { ...ready, status, rank: pr.level, rankHW: pr.hw, shownRank: pr.level, bar };
}

// ---------------------------------------------------------------------------------------------------------------------
// Repertoire (SPEC-REPERTOIRE-READING §2.6, D4): the same engine with the `character` condition; the pieces are the
// exercises, every learned piece one sticky `rep:` record (merged by max tier). Courses without a piece source (bass,
// drums, voice) keep Repertoire beside rank (`not-measured`, Q1).

/** The Repertoire row with the inputs it was built from (the library shelf, the piece page, Today's refresh card read
 *  these, never a second calculation, §6.1). Null when the course has no piece source. */
export function repertoireArea(course: CourseId, src: ProgressSources): { row: AreaRow; inp: ReturnType<typeof repAreaInputs>; passes: AxisPass[] } | null {
  const axis = areasOf(course).find((a) => a.id === 'repertoire');
  if (!axis || !pieceInstOfCourse(course)) return null;
  const now = new Date(src.now ?? Date.now()).toISOString();
  const track: TrackId | null = hasTracks(course) ? (src.track ?? defaultTrackOf(course)!) : null;
  const inp = repAreaInputs(course, src.pieces ?? [], now, track);
  const storedPasses = (src.axis?.passes(course, axis.id) ?? []).filter((p) => p.exerciseId.startsWith('rep:') && !etudeRecordOut(course, track, p.exerciseId));
  const passes = mergeRepPasses(storedPasses, inp.passes);
  return { row: nextLevelLine(repertoireRow(course, axis, src, inp)), inp, passes };
}

/** SPEC-ETUDES §4.1 / §9.1 (M8: a record counts only in the area it counts in now): on the piano's classical track a
 *  stored Repertoire record of a library étude is Repertoire · Études', never a piece's (no record is rewritten). */
function etudeRecordOut(course: CourseId, track: TrackId | null, exerciseId: string): boolean {
  if (!repertoireSkipsEtudes(pieceInstOfCourse(course), track) || !exerciseId.startsWith(REP_PREFIX)) return false;
  return isEtudeLib(libraryIdOf(exerciseId.slice(REP_PREFIX.length)));
}

/**
 * Owner 2026-12-22: the level the placement starts a piece-fed sub-area of the piano's Repertoire at (null: no placement).
 * Repertoire's own placed level where a record gives one; the level test never probes a piece (testUnits `repertoire`), so
 * else the lower median of the areas it placed (the test's own course estimate, levelTest/run.ts courseEstimate). Pieces and
 * Standards start there, Études one under it. It only sets which pieces are offered (the shelf's target and floor).
 */
export function placedRepStart(course: CourseId, axis: AxisStore | null | undefined, sub: PieceSub | 'standards'): number | null {
  if (!axis || !hasKeySets(course)) return null;
  const own = axis.placedSubs?.(course, 'repertoire')?.[sub];
  if (typeof own === 'number') return own;
  const others = areasOf(course).filter((a) => !a.repertoire).map((a) => axis.placedTier(course, a.id)).filter((x): x is number => x !== null).sort((a, b) => a - b);
  const t = axis.placedTier(course, 'repertoire') ?? (others.length ? others[Math.floor((others.length - 1) / 2)] : null);
  return t === null ? null : Math.max(0, sub === 'etudes' ? t - 1 : t);
}
/** The level a piece-fed sub-area leads to from its start: one above the placement while that is higher than what practice
 *  reached, never above the hardest piece the catalogue holds (`cat`); else the caller's own next level. */
const aimOf = (level: number | null, start: number | null, next: number | null, cat: readonly AxisExercise[]): number | null => {
  if (next === null || !isPlacedLevel(level, start)) return next;
  const a = Math.min(8, (start as number) + 1, ...(cat.length ? [cat.reduce((m, e) => Math.max(m, e.tier), 0)] : []));
  return a > (level ?? -1) ? a : next;
};
/** A shelf row aimed so (repLadder shelfOf reads its `bar.next`); unchanged without a placement. */
const aimed = <T extends Pick<AreaRow, 'bar' | 'round'> & { level: number | null }>(row: T, start: number | null, cat: readonly AxisExercise[]): T =>
  isPlacedLevel(row.level, start) ? { ...row, bar: { next: aimOf(row.level, start, row.bar?.next ?? (row.level ?? -1) + 1, cat) as number, have: 0, need: 0, into: 0, missing: [] } as AreaRow['bar'] } : row;
/** The shelf with the lowest level it still tops up with (workingLevel.ts placedFloor). */
const floored = (shelf: Shelf | null, start: number | null): Shelf | null => {
  const lo = placedFloor(start);
  return shelf && lo !== undefined ? { ...shelf, floor: Math.min(lo, shelf.target) } : shelf;
};

function repertoireRow(course: CourseId, axis: AreaDef, src: ProgressSources, given?: ReturnType<typeof repAreaInputs>): AreaRow {
  const top = topOf(course);
  const now = new Date(src.now ?? Date.now()).toISOString();
  const trackOf: TrackId | null = hasTracks(course) ? (src.track ?? defaultTrackOf(course)!) : null;
  const inp = given ?? repAreaInputs(course, src.pieces ?? [], now, trackOf);
  const stored = axisForTrack(src.axis, course, trackOf);
  // a teacher's record is never stored (§2.10: read live, so an undo takes it away); one stored before this is dropped;
  // an étude's stored record is Repertoire · Études' on the classical track, never a piece's
  const storedPasses = (stored?.passes(course, axis.id) ?? []).filter((p) => p.exerciseId.startsWith('rep:') && p.src !== 'teacher' && !etudeRecordOut(course, trackOf, p.exerciseId));
  const started = inp.pieces.some((p) => p.state.bestU > 0 || p.state.tierHW !== null) || storedPasses.length > 0 || inp.passes.length > 0;
  const hw = stored?.rankHW(course, axis.id) ?? null;
  const shownHW = stored?.shownHW(course, axis.id) ?? null;
  // owner 2026-12-19: Repertoire · Études (the piano's classical track): its own core over the étude records, and the
  // Repertoire level needs Pieces AND Études at each level — once the catalogue holds every level (owner round 2,
  // 2026-12-18: no early counting; until then the sub-area is shown, its progress counts, and it does not hold the level)
  const et = etudesOwnArea(pieceInstOfCourse(course), trackOf) ? etudesCores(course, src) : null;
  const etCounts = !!et && etudesComplete();
  // the one pipeline (tier test → shown level) over a set of records. Repertoire has NO round (owner 2026-12-18): the tier
  // test's ready tier is the level at once (promote() with `noRound`), 3 learned pieces at tier ≥ t in ≥ 2 keys.
  // SPEC-TRACKS §2 (T2), owner 2026-12-20: Repertoire splits by track — the standards count in Jazz, every notated piece
  // (classical, études, the jazz-roots rags, own pieces) in Classical (tracks.ts pieceInTrack). The stored records stay whole.
  const track: TrackId | null = trackOf;
  const repIn = (x: { src?: string; period?: string }): boolean => pieceInTrack(x, track);
  const repExercises = inp.exercises.filter(repIn);
  const derive = (recs: AxisPass[]) => {
    const all = mergeRepPasses(storedPasses, recs).filter((p) => repIn(p) && inTime(src, p));
    const ready = axisRankStageA({ exercises: all.length ? repExercises : [], passes: all, rankHW: hw, placedTier: stored?.placedTier(course, axis.id) ?? null, courseTop: top, started, barHW: stored?.barHW(course, axis.id) ?? null, conditions: ['character'], creditDown: true });
    // the Pieces sub-area alone (its line, its need) and the Repertoire level (Pieces and Études, the lower of the two)
    const piecesPr = promote({ ready: ready.rank, hw, readyAt: (t) => readyAtOf(all, t), tries: () => [], sessions: inp.sessions, noRound: true });
    const piecesRow = instrumentAreaLevel(course, axis.id, promotedCore(ready, piecesPr), shownHW, top, null, true).row;
    const both = etCounts ? lowerCore(ready, et!.area) : ready;
    const pr = etCounts ? promote({ ready: both.rank, hw, readyAt: (t) => readyAtOf(all, t), tries: () => [], sessions: inp.sessions, noRound: true }) : piecesPr;
    const core = promotedCore(both, pr);
    return { all, pr, core, piecesRow, row: instrumentAreaLevel(course, axis.id, core, shownHW, top, null, true).row };
  };
  const live = derive(inp.passes);
  // §2.10 / §7.2 "undo restores": with a teacher's mark in effect, the store gets the measured evidence's rank, records and
  // shown level only (the live row shows the mark; the stored high-waters never hold it)
  const meas = inp.teacher ? derive(inp.measured) : live;
  const { all, row, piecesRow } = live;
  const st = inp.pieces.map((p) => p.state);
  const learningPieces = inp.pieces.filter((p) => p.state.state === 'learning' && p.state.bestU > 0).sort((a, b) => b.state.bestU - a.state.bestU);
  const rep = {
    learning: learningPieces.length,
    learned: st.filter((s) => s.state === 'learned' || s.state === 'kept').length,
    kept: st.filter((s) => s.state === 'kept').length,
    refresh: st.filter((s) => s.state === 'refresh').length,
    bestLearning: learningPieces.length ? { key: learningPieces[0].key, u: Math.round(learningPieces[0].state.bestU * 100) / 100 } : null,
  };
  // owner 2026-12-12: three pieces per level (ABRSM's three list pieces), the nearly passed first
  const exTier = new Map(inp.exercises.map((e) => [e.id, e.tier]));
  // the level each sub-area leads to is the shelf's (repLadder.ts shelfOf): its bar's next, else Level 1 at the start
  const atTop = (r: { level: number | null; top: number }) => r.level !== null && r.level >= r.top;
  // owner 2026-12-19: each sub-area's next need, named (the one shelf engine, read without picks)
  // owner 2026-12-22: a placed learner's shelf starts from the placement (placedRepStart)
  const pStart = placedRepStart(course, stored, 'pieces');
  // (a track whose repertoire is tunes only holds no piece: its hardest tune bounds the start)
  const tt = pStart !== null && !repExercises.length && track ? tunesTracks().find((x) => x.course === course && x.track === track) : undefined;
  const cat = tt ? tunesExercises(tt, STANDARD_RECORDS, new Date(now)) : repExercises;
  const eStart = placedRepStart(course, stored, 'etudes');
  const piecesNeed = atTop(piecesRow) ? null : pieceNeedOf(shelfOf(aimed(piecesRow, pStart, cat), repExercises, all, undefined, Date.parse(now), undefined, REP_RULE, 0));
  const repNext = aimOf(piecesRow.level, pStart, piecesRow.bar?.next ?? (piecesRow.level === null ? FIRST_TARGET : piecesRow.level + 1), cat) as number;
  const pieceSegs = (next: number) => repertoireBar({ level: piecesRow.level, next, passes: all, learning: inp.pieces.filter((p) => p.state.state === 'learning').map((p) => ({ key: p.key, u: p.state.bestU, tier: exTier.get(REP_PREFIX + p.key) ?? null })), condition: next === repNext && !!piecesNeed && piecesNeed.kind !== 'exercise' }).segs.filter((s) => s.kind !== 'check');
  const pieceCells = !atTop(piecesRow) && repNext <= 8 ? pieceSegs(repNext) : [];
  const etLine = et ? etudeLine(et, top, src.now ?? Date.now(), eStart) : null;
  // the bar to the Repertoire level: the Pieces cells, and the Études cells while Études holds the level (both toward the
  // Repertoire level's next, the lower sub-area's)
  const barNext = etCounts ? (aimOf(row.level, pStart === null || eStart === null ? null : Math.min(pStart, eStart), row.bar?.next ?? (row.level ?? -1) + 1, cat) as number) : repNext;
  const segs = etCounts && barNext <= 8 ? [...pieceSegs(barNext), ...etudeSegsAt(et!, barNext)] : pieceCells;
  const levelBar = hasKeySets(course) && segs.length && !atTop(row) && barNext <= 8 ? repertoireBarOf(row.level, barNext, segs) : undefined;
  // the row's one need line: the sub-area that holds the level (the lower one; Pieces on a tie)
  const need = etLine && etCounts && (etLine.level ?? -1) < (piecesRow.level ?? -1) ? etLine.need : piecesNeed;
  const pieceSubs: PieceSubLine[] | undefined = et
    ? [
        { sub: 'pieces', level: piecesRow.level, next: atTop(piecesRow) ? null : repNext, cells: pieceCells.flatMap((s) => (s.kind === 'pieces' ? s.cells : [])), need: piecesNeed, counts: true },
        { sub: 'etudes', level: etLine!.level, next: etLine!.next, cells: etLine!.segs.flatMap((s) => s.cells), need: etLine!.need, counts: etCounts, openTop: ETUDE_OPEN_TOP(), ...etLine!.facts },
      ]
    : undefined;
  const subs = et ? { pieces: piecesRow.level, etudes: etLine!.level } : undefined;
  // what the session write stores: the measured piece records and the étude records (under Repertoire; Pieces skips them)
  const persistPasses = et ? mergeRepPasses(inp.measured, et.inp.passes.filter((p) => p.src !== 'teacher')) : inp.measured;
  return { ...row, ...(levelBar ? { levelBar: isPlacedLevel(row.level, row.placed) ? { ...levelBar, placed: row.placed as number } : levelBar } : {}), ...(isPlacedLevel(piecesRow.level, pStart) ? { repStart: pStart as number } : {}), need, ...(subs ? { subs } : {}), ...(pieceSubs ? { pieceSubs } : {}), def: axis, played: inp.pieces.filter((p) => p.state.bestU > 0).length + (et?.inp.pieces.filter((p) => p.state.bestU > 0).length ?? 0), passed: new Set(all.map((p) => p.exerciseId)).size + new Set(et?.all.map((p) => p.exerciseId) ?? []).size, ear: null, interim: false, persist: { rankHW: meas.core.rankHW, passes: persistPasses, ...(inp.teacher ? { shown: meas.row.level } : {}) }, waiting: 0, rep };
}

/** The lower of two ready cores (null below any level): the Repertoire level needs both of its sub-areas at a level. */
function lowerCore(a: AxisRankCore, b: AxisRankCore): AxisRankCore {
  return (b.rank ?? -1) < (a.rank ?? -1) ? b : a;
}

/** A piece-fed sub-area's line under Repertoire (owner 2026-12-19, docs/mock-repertoire-etudes.html): its level, its cells
 *  toward its next level, its next need (named, no picks) and whether it holds the Repertoire level yet. */
export interface PieceSubLine {
  sub: 'pieces' | 'etudes';
  level: number | null;
  /** The level it works toward (null at the top). */
  next: number | null;
  cells: AreaBar['segs'][number]['cells'];
  need: PieceNeed | null;
  /** False: shown and counted as progress, not yet holding the Repertoire level (Études until the catalogue holds every
   *  level, owner round 2). */
  counts: boolean;
  /** Études: the catalogue's open top (the levels with their études, `etudeOpenTop`). */
  openTop?: number;
  /** Études: the études by state (the facts line; never a zero). */
  learning?: number;
  learned?: number;
}

// ---------------------------------------------------------------------------------------------------------------------
// Repertoire · Études (owner 2026-12-19; SPEC-ETUDES v0.4 rule): a sub-area of Repertoire on the piano's classical track,
// the same pipeline as Pieces with the `parts` condition as its variety rule — one learned étude at Levels 0–2, two of
// contrasting kind from Level 3, at tier ≥ t, credited down, no keys, no round. No scorer of its own: etudeAreaInputs →
// axisRankStageA (its records are sticky, so no high-water of its own).

/** The Études rule for the one tier test and the one shelf (repLadder): the contrast check, the shelf starts at Level 0. */
export const etudeRule = (tierParts: TierParts): PieceAreaRule => ({ conditions: ['parts'], tierChecks: { parts: tierParts }, first: 0 });

/** The sub-area's inputs, records and core. */
export function etudesCores(course: CourseId, src: ProgressSources): { inp: EtudeAreaInputs; all: AxisPass[]; area: AxisRankCore; tierParts: TierParts } {
  const top = topOf(course);
  const now = new Date(src.now ?? Date.now()).toISOString();
  const track: TrackId | null = hasTracks(course) ? (src.track ?? defaultTrackOf(course)!) : null;
  const stored = axisForTrack(src.axis, course, track);
  const inp = etudeAreaInputs(course, src.pieces ?? [], now);
  // the stored étude records (never a teacher's: read live): written under Repertoire, and — never lose progress — those the
  // 0.232 Études area stored under its own id (read only; nothing writes there any more). No record is rewritten.
  const etudeRec = (p: AxisPass) => p.exerciseId.startsWith(REP_PREFIX) && p.src !== 'teacher' && !!inp.partOf(p.exerciseId);
  const storedPasses = mergeRepPasses((stored?.passes(course, 'repertoire') ?? []).filter(etudeRec), (stored?.passes(course, LEGACY_ETUDES_STORE) ?? []).filter(etudeRec));
  const all = mergeRepPasses(storedPasses, inp.passes).filter((p) => inTime(src, p));
  const started = inp.pieces.some((p) => p.state.bestU > 0) || all.length > 0;
  const tierParts: TierParts = { of: inp.partOf, requiredAt: etudeNeedAt };
  const area = axisRankStageA({ exercises: inp.exercises, passes: all, rankHW: null, placedTier: null, courseTop: top, started, barHW: null, conditions: ['parts'], tierChecks: { parts: tierParts }, creditDown: true });
  return { inp, all, area, tierParts };
}
/** The store key the 0.232 Études area wrote its records under (read for its records only). */
const LEGACY_ETUDES_STORE = 'etudes';

/** The Études line: level, cells toward the next level (one per étude the level asks: one, then two of contrasting kind),
 *  the need, and the études by state. */
function etudeLine(et: ReturnType<typeof etudesCores>, top: number, now: number, start: number | null = null): { level: number | null; next: number | null; segs: AreaBar['segs']; need: PieceNeed | null; facts: { learning: number; learned: number } } {
  const level = et.area.rank;
  const next = aimOf(level, start, level !== null && level >= top ? null : (et.area.bar?.next ?? (level === null ? 0 : level + 1)), et.inp.exercises);
  const rowLike = aimed({ level, bar: et.area.bar ? { ...et.area.bar } : null } as Pick<AreaRow, 'bar' | 'round'> & { level: number | null }, start, et.inp.exercises);
  const need = next === null ? null : pieceNeedOf(shelfOf(rowLike, et.inp.exercises, et.all, undefined, now, undefined, etudeRule(et.tierParts), 0));
  const segs = next !== null && next <= 8 ? etudeSegsAt(et, next) : [];
  const st = et.inp.pieces.map((p) => p.state);
  return { level, next, segs, need, facts: { learning: st.filter((x) => x.state === 'learning' && x.bestU > 0).length, learned: st.filter((x) => x.state !== 'learning').length } };
}
/** The Études cells toward level `next`: one per étude the level asks (one, then two of contrasting kind), concrete kinds
 *  first, each filled by one record at ≥ next (never one étude twice). */
function etudeSegsAt(et: ReturnType<typeof etudesCores>, next: number): AreaBar['segs'] {
  const asks = [...etudeNeedAt(next)].sort((a, b) => Number(a === PARTS_ANY) - Number(b === PARTS_ANY));
  const recs = [...new Map(et.all.filter((p) => p.tier >= next).map((p) => [p.exerciseId, p])).values()].sort((a, b) => a.at - b.at);
  const used = new Set<string>();
  const cells = asks.map((k, i) => {
    const r = recs.find((p) => !used.has(p.exerciseId) && (k === PARTS_ANY || et.tierParts.of(p.exerciseId) === k));
    if (r) used.add(r.exerciseId);
    return r ? { id: r.exerciseId.slice(REP_PREFIX.length), piece: r.exerciseId.slice(REP_PREFIX.length), mark: 'ready' as const, at: r.at } : { id: `etude-${i}`, mark: 'left' as const, at: null };
  });
  return [{ id: 'etudes', sub: 'etudes', kind: 'pieces', cells }];
}

/**
 * Owner 2026-12-19, ONE function for every piece-fed sub-area (Repertoire · Pieces, Repertoire · Études): what its next
 * level still misses, named, and up to 3 library pieces of that kind near that level (the library's need lines, the
 * shelf). The same records, rule and shelf engine the rows use (repLadder shelfOf); null at the top, with nothing missing,
 * or where the sub-area is not in the learner's track.
 */
export function pieceNeed(course: CourseId, src: ProgressSources, sub: PieceSub, order?: (exId: string) => number, lead?: ReadonlySet<string>): PieceNeed | null {
  return pieceNeedOf(pieceShelf(course, src, sub, order, lead));
}
/**
 * The shelf behind `pieceNeed` (the same records, rule and engine), with its picks and their fills: the library's need
 * lines and the daily workout's Repertoire picker (SPEC-WORKOUT-PICKER §4) read this one function. `standards`: the
 * tunes sub-area of the learner's tunes track (its rank rule's conditions, `standardsRule`); null without one.
 */
export function pieceShelf(course: CourseId, src: ProgressSources, sub: PieceSub | 'standards', order?: (exId: string) => number, lead?: ReadonlySet<string>, pickLimit = 3): Shelf | null {
  const now = src.now ?? Date.now();
  if (sub === 'standards') {
    const track: TrackId | null = hasTracks(course) ? (src.track ?? defaultTrackOf(course)!) : null;
    const tt = track ? (tunesTracks().find((t) => t.course === course && t.track === track) ?? null) : null;
    if (!tt) return null;
    const nowD = new Date(now);
    const store = src.tunes?.[tuneStoreKey(tt)];
    const exercises = tunesExercises(tt, STANDARD_RECORDS, nowD);
    const passes = store ? tunesPasses(tt, tuneStates(tt, store.takes, { byId: standardById, level: null, counts: store.counts, now: nowD }), standardById) : [];
    const core = tunesRank(tt, { exercises, passes, rankHW: null, placedTier: null, courseTop: topOf(course) });
    if (core.rank !== null && core.rank >= topOf(course)) return null;
    const start = placedRepStart(course, src.axis, 'standards');
    return floored(shelfOf(aimed({ level: core.rank, bar: core.bar ? { ...core.bar } : null } as Pick<AreaRow, 'bar' | 'round'> & { level: number | null }, start, exercises), exercises, passes, order, now, lead, standardsRule(tt), pickLimit), start);
  }
  const r = repertoireArea(course, src);
  if (!r) return null;
  if (sub === 'pieces') {
    const row = piecesRowOf(r.row);
    if (row.level !== null && row.level >= r.row.top) return null;
    const track: TrackId | null = hasTracks(course) ? (src.track ?? defaultTrackOf(course)!) : null;
    const repIn = (x: { src?: string; period?: string }): boolean => pieceInTrack(x, track);
    return floored(shelfOf(row, r.inp.exercises.filter(repIn), r.passes.filter(repIn), order, now, lead, REP_RULE, pickLimit), placedRepStart(course, src.axis, 'pieces'));
  }
  const line = r.row.pieceSubs?.find((x) => x.sub === 'etudes');
  if (!line || line.next === null) return null;
  const et = etudesCores(course, src);
  const start = placedRepStart(course, src.axis, 'etudes');
  return floored(shelfOf(aimed({ level: line.level, bar: et.area.bar ? { ...et.area.bar } : null } as Pick<AreaRow, 'bar' | 'round'> & { level: number | null }, start, et.inp.exercises), et.inp.exercises, et.all, order, now, lead, etudeRule(et.tierParts), pickLimit), start);
}
/** SPEC-WORKOUT-PICKER §4.3: the tunes sub-area's rule for the one shelf, its rank's own conditions and checks (no pass
 *  rule of its own); the shelf starts toward the first level. */
export const standardsRule = (tt: TunesTrack): PieceAreaRule => ({ conditions: [...TUNES_CONDITIONS], tierChecks: tunesTierChecks(tt), first: 0 });
/** A piece-fed sub-area of Repertoire. */
export type PieceSub = 'pieces' | 'etudes';

/** The Pieces sub-area as a row for the shelf: its own level and next level where Repertoire has sub-area lines (the
 *  classical track), else the row itself. */
export function piecesRowOf(row: AreaRow): Pick<AreaRow, 'bar' | 'round'> & { level: number | null } {
  const l = row.pieceSubs?.find((x) => x.sub === 'pieces');
  return l ? { level: l.level, bar: l.next === null ? null : ({ next: l.next, have: 0, need: 0, into: 0, missing: [] } as AreaRow['bar']) } : row.repStart === undefined ? row : { level: row.level, bar: { next: row.levelBar?.next ?? Math.min(8, row.repStart + 1), have: 0, need: 0, into: 0, missing: [] } as AreaRow['bar'] };
}

/** The needs of Repertoire's piece-fed sub-areas, Pieces first (the "My pieces" block): Pieces, and Études where it is in
 *  the learner's track. Read from the row itself (no picks). */
export function pieceAreaNeeds(course: CourseId, src: ProgressSources): { sub: PieceSub; need: PieceNeed }[] {
  if (!pieceInstOfCourse(course)) return [];
  const row = repertoireArea(course, src)?.row;
  if (!row) return [];
  if (!row.pieceSubs) return row.need ? [{ sub: 'pieces', need: row.need }] : [];
  return row.pieceSubs.flatMap((l) => (l.need ? [{ sub: l.sub, need: l.need }] : []));
}

// ---------------------------------------------------------------------------------------------------------------------
// Voice (SPEC-VOICE-2 §4.3): built like `instrumentRows`; the course level is the majority of the 7 areas (6 while
// improvisation is gated). Placed is never a pass (only `placedTier`, hollow).

function voiceRows(src: ProgressSources): AreaRow[] {
  const top = topOf('voice');
  const warm = voiceWarmPasses({ passed: src.vocalPassed ?? [], takes: src.vocalTakes ?? [] });
  const played = voicePlayedByArea(src.vocalTakes);
  const stored = src.axis ?? null;
  return areasOf('voice').map((axis): AreaRow => {
    const passes = warm[axis.id] ?? [];
    const all = mergePassRecords(stored?.passes('voice', axis.id) ?? [], passes);
    const refs = played.get(axis.id);
    const started = !!refs?.size || all.length > 0;
    const exs = !axis.repertoire && all.length ? voiceExercises(axis.id) : [];
    const core = axisRankStageA({ exercises: exs, passes: all, rankHW: stored?.rankHW('voice', axis.id) ?? null, placedTier: stored?.placedTier('voice', axis.id) ?? null, courseTop: top, started, barHW: stored?.barHW('voice', axis.id) ?? null });
    const counted = !axis.repertoire && !(axis.gated && src.improvGated);
    const { row } = instrumentAreaLevel('voice', axis.id, core, stored?.shownHW('voice', axis.id) ?? null, top, null, counted);
    return { ...row, status: axis.repertoire ? 'not-measured' : row.status, def: axis, played: refs?.size ?? 0, passed: new Set(all.filter((p) => p.countsForRank !== false).map((p) => p.exerciseId)).size, ear: null, interim: false, persist: { rankHW: core.rankHW, passes } };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Ear (§3; the §3.6 interim while the trial / round stores have no writer)

/** content/earTier.ts's keyed table as the engine's list (`topic:level` → one entry). */
export const EAR_TABLE: EngineTierEntry[] = Object.entries(EAR_TIER).map(([k, e]) => {
  const i = k.lastIndexOf(':');
  // round-eligible = `inRound` and a quick answer on every sampled item (a two-choice level is never in E(t), §3.2)
  return { area: e.area, topic: k.slice(0, i), level: Number(k.slice(i + 1)), tier: e.t, inRound: roundEligible(k) };
});

function earRows(src: ProgressSources): AreaRow[] {
  const live = !!(src.earTrials && src.earRounds);
  const now = src.now ?? Date.now();
  return EAR_AREAS.map((area: EarArea): AreaRow => {
    const def = areasOf('ear').find((a) => a.id === area)!;
    const r = earAreaLevel({ table: EAR_TABLE, area, placed: src.axis?.placedTier('ear', area) ?? null, trials: src.earTrials?.trials(area) ?? [], rounds: src.earRounds?.rounds(area) ?? [], summaries: src.earRounds?.summaries() ?? [], shownHW: src.axis?.shownHW('ear', area) ?? null, me: src.deviceId ?? 'this', now });
    const counted = r.row.counted && !(area === 'improv' && src.improvGated);
    return { ...r.row, counted, def, played: 0, passed: 0, ear: { state: r.state, readyTier: r.readyTier, working: r.working }, interim: !live };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// The course

/** Every area of a course, in the axis table's order. */
/** B8 (SPEC-PRACTICE-BY-SUBAREA §4.4–§4.6): the course's key learner (its pass records and review evidence), kept beside
 *  the rows it was read for (courses with sub-area key sets only). */
const ROWS_LEARNER = new WeakMap<readonly AreaRow[], KeyLearner>();

export function courseAreas(course: CourseId, src: ProgressSources): AreaRow[] {
  const k = rowsOf(course);
  const raw = k === 'ear' ? earRows(src) : k === 'voice' ? voiceRows(src) : instrumentRows(course, src);
  const out = raw.map(nextLevelLine);
  const l = ROWS_LEARNER.get(raw);
  if (l) ROWS_LEARNER.set(out, l);
  return out;
}
/** The key learner the rows were read with (B8: the key grid, the key entry and exit); undefined without key sets. */
export const keyLearnerOf = (areas: readonly AreaRow[]): KeyLearner | undefined => ROWS_LEARNER.get(areas);

/**
 * SPEC-AREA-MEASURE §2.3 / §2.4, the one next-level line of every area row (owner 2026-12-09): it names the tier the
 * learner is actually READY for, else Level (level + 1) with the count; never a count past a ready tier, never a tier
 * already shown.
 *   • a waiting round names its ready tier: "Level 3 ready · a 2-minute check confirms it" on a Level 0 row (the round
 *     promotes to that tier, or to the highest lower one it passes, §2.5);
 *   • a bar past level + 1 with no round means the tier below the bar is ready (readiness is monotone in t): the row
 *     names that tier the same way, never "2 of 2 exercises to Level 5" on a Level 3 row;
 *   • a bar at or below the shown level (a stored high-water ahead of today's evidence) is dropped: no full count, no
 *     "to Level 3" on a Level 3 row.
 * Areas with no level keep their bar (the way to the first level).
 */
export function nextLevelLine<R extends Pick<AreaRow, 'level' | 'bar' | 'round' | 'top' | 'course' | 'area'>>(r: R): R {
  if (r.level === null || r.level >= r.top) return r;
  // an area with no round (Repertoire, owner 2026-12-18) names none: its ready tier is its level
  if (roundKindOf(r.course, r.area) === null) return r;
  const roundBar = (t: number) => ({ next: t, have: 0, need: 1, into: 0.9, missing: ['round'] });
  if (r.round && r.round.tier > r.level) return r.bar?.next === r.round.tier && r.bar.missing.includes('round') ? r : { ...r, bar: roundBar(r.round.tier) };
  if (r.bar && r.bar.next > r.level + 1) {
    const t = r.bar.next - 1;
    return { ...r, round: { tier: t, kind: roundKindOf(r.course, r.area)!, retryIn: null }, bar: roundBar(t) };
  }
  if (r.bar && r.bar.next <= r.level) return { ...r, bar: null };
  return r;
}

/** Does level t of a sub-area ask anything of a track: a step of it offered to the track at t (owner 2026-12-25: odd metres at 7 and 8 are
 *  all jazz, so a classical-only player's Time is never held by them)? No track: any step. */
export const subAskedAt = (sub: SubId, t: number, track: TrackId | null): boolean => stepsOfSub(sub, t).some((id) => !track || offeredInTrack(id, track));

/** An area as the course level of a level test reads it (progressModel.ts coursePlacedLevel). */
export const testedRow = (a: Pick<AreaRow, 'level' | 'placed' | 'def'>) => ({ level: a.level, placed: a.placed, tested: !a.def.repertoire });

/** Which row builder a course uses (Ear and voice have their own; every instrument shares one). */
function rowsOf(course: CourseId): 'ear' | 'voice' | 'instrument' {
  return singsIn(course) ? 'voice' : courseProfile(course) ? 'instrument' : 'ear';
}

export interface CourseViewModel {
  course: CourseId;
  areas: AreaRow[];
  level: CourseLevelView;
  /** True while the shown course level is derived for display only (no stored `courseHW`): TV pass 2 stores it. */
  derived: boolean;
  /** The course has no level source yet (Ear §3.6, voice before SM 2a): no course level is shown. */
  interim: boolean;
  /** Owner 2026-12-22, the piano: the course level by the areas' working levels (the same majority rule), when it is above the
   *  shown one: the course bar starts there, marked "placed by the test". Never stored, never a level reached. */
  placed?: number;
  /** The level test placed some areas and has not reached others yet, too many for a course level: how many of each. Said in place of
   *  a level: an area not tested is not a zero (reviewer 3, 2026-12-25: "Level 0, First steps, placed by the test" after part 1 had
   *  placed five areas at 4 to 8). Display only: the level's rule is as it was. Repertoire is never tested, so never "to test". */
  partial?: { placed: number; left: number };
  levelUps: LevelUp[];
}

/**
 * The course card's model (§2.3). With a stored `courseHW` the shown level is it; without one (before TV pass 2) the
 * shown level is the majority over today's rows, display only (never stored, never a level-up: §2.3's high-water rule
 * is the writer's job).
 */
export function courseView(course: CourseId, src: ProgressSources): CourseViewModel {
  const areas = courseAreas(course, src);
  const practised = areas.some((a) => a.status !== 'not-started' && a.status !== 'not-measured') || Object.values(src.items ?? {}).some((st) => wasPlayed(st));
  const interim = areas.length > 0 && areas.every((a) => a.interim);
  // SPEC-MULTI-TRACK §4.1: one track's view (its own stored course high-water, its own level-ups and the S ones)
  const track: TrackId | null = hasTracks(course) ? (src.track ?? defaultTrackOf(course)!) : null;
  const stored: CourseHW | null = axisForTrack(src.axis, course, track)?.courseHW(course) ?? null;
  const counted = areas.filter((a) => isCounted({ area: a.area, status: a.status, gated: a.area === 'improv' && src.improvGated, course, outOfTrack: !!a.outOfTrack }));
  const hw: CourseHW | null = interim ? null : stored ?? (counted.length ? { l: majorityLevel(counted.map((a) => a.level), undefined, topOf(course)), nLast: counted.length } : null);
  const level = courseLevel(areas, hw, { practised, gatedImprov: src.improvGated, top: topOf(course) });
  const ups = (src.levelUps?.levelUps(course) ?? []).filter((u) => !u.track || u.track === track);
  const placed = hasKeySets(course) && !interim ? coursePlacedLevel(counted.map(testedRow), topOf(course)) : null;
  // (an area the test did not check says so until it has a level of its own)
  const marked = hasKeySets(course) && counted.some((a) => a.placed !== null) ? areas.map((a) => (counted.includes(a) && a.level === null && a.placed === null ? { ...a, unchecked: true } : a)) : areas;
  const tested = counted.filter((a) => !a.def.repertoire);
  const done = tested.filter((a) => a.placed !== null).length;
  const left = tested.filter((a) => a.placed === null && a.level === null).length;
  const partial = hasKeySets(course) && !interim && done > 0 && left > 0 && (level.level ?? 0) <= 0 && (placed ?? 0) <= 0 ? { placed: done, left } : undefined;
  return { course, areas: marked, level, derived: !stored && !interim, interim, ...(partial ? { partial } : placed !== null && isPlacedLevel(level.level, placed) ? { placed } : {}), levelUps: ups };
}

/** SPEC-CHART-PLAYER §4: the piano course's Comping row as the chart player reads it (its shown level and the sticky
 *  passes): the shared key engine and the variant gate take their input from it. */
export function compingLearner(src: ProgressSources): { level: number | null; passes: AxisPass[] } | null {
  const row = courseView('keys', src).areas.find((r) => r.area === 'comping');
  return row ? { level: row.level, passes: row.persist?.passes ?? [] } : null;
}

/**
 * §3.3 the promotion round on offer for an Ear area, inside an Ear session only. Without the trial / round stores (before
 * TV pass 2 / phase E) nothing is ever offered (`kind: 'none'`).
 */
export function earRoundOfferOf(area: EarArea, src: ProgressSources, opts: { inEarSession: boolean; today: string; dueToday?: (ex: string) => boolean; /** The learner's pace in this area (learnerRate `ear:<area>`). */ pace?: number }): RoundOffer {
  if (!src.earTrials || !src.earRounds) return { kind: 'none', t: null, retry: false, minutes: 0, reason: 'not-ready', readiness: null };
  const now = src.now ?? Date.now();
  const trials = src.earTrials.trials(area);
  const rounds = src.earRounds.rounds(area);
  const level = earAreaLevel({ table: EAR_TABLE, area, placed: src.axis?.placedTier('ear', area) ?? null, trials, rounds, summaries: src.earRounds.summaries(), shownHW: src.axis?.shownHW('ear', area) ?? null, me: src.deviceId ?? 'this', now }).row.level;
  return roundOffer({ table: EAR_TABLE, area, level, placed: src.axis?.placedTier('ear', area) ?? null, trials, rounds, summaries: src.earRounds.summaries(), me: src.deviceId ?? 'this', now, today: opts.today, warmth: warmEvidenceOf(trials), dueToday: opts.dueToday ?? (() => false), inEarSession: opts.inEarSession, ...(opts.pace && opts.pace > 1 ? { pace: opts.pace } : {}) });
}
