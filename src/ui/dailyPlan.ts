// The new daily workout's plan for Today (docs/BUILD-DA-SLICE-1.md): the pure allocation (engine/dailyAllocation.ts)
// turned into the workout's blocks, every pick through the one offer gate (engine/offer/gate.ts, PM v12.7 §15). Every
// course plans here (owner 2026-12-20). The classic workout (workout2.suggestWorkout) is left only behind Settings →
// "Classic daily workout", a saved default and the error fallback, until those three move here too.

import { COURSE_NAV, improvInDrills } from './courseRows';
import type { Starts } from '../storage/testRows';
import { drillStartOf } from '../storage/drillStarts';
import type { CourseId } from '../engine/courses';
import type { Block, BlockTarget } from '../engine/workout2';
import type { Drill, DrillSettings, ItemState } from '../engine/drills/types';
import type { Settings } from '../storage/progress';
import type { FamilyDef, LevelDef } from '../engine/drills/generate';
import { techDifficulty, testedLevelIds } from '../engine/ladderFacts';
import { families, currentLevel, itemKinds, levelDone, levelDrills, levelOfDrill, levelPlayed } from '../engine/drills/plan';
import { keyMatrix, cellKey, sharedMaterial, type MatrixCell } from '../engine/drills/keyMatrix';
import { ladderRungs, laterRungs, prereqEstablished, rungIdOf, styleRungTier, type LadderInst } from '../engine/drills/keyIndex';
import { areaName, areaOf, areasOf, daHostOf } from '../engine/areaMap';
import { lickPool } from '../engine/vocab';
import { improvModeOf, improvStyleOf, inJazz, planRecordOf, tracksOf } from '../engine/trackRecord';
import { pickOne, hasTracks, type TrackId } from '../engine/styles';
import { tunesTrackOf } from '../engine/tunes/tunesTrack';
import { leadTrackOf, sessionTrackWeights, type LeadReason, type TrackMinutes } from '../engine/leadTrack';
import { improvSplit } from '../engine/improvEvidence';
import { readingStep, READING_FAMILY, sightForToday, sightLevelOf, type StoredSight } from '../engine/channelPlan';
import { canOffer, offerAreaOf, offerFilter, plainLearner, type OfferCtx, type OfferItem, type OfferLearner } from '../engine/offer/gate';
import { conceptStepOf, skippedSteps, warmMinutes, workoutGame } from '../engine/workout2';
import { EAR_TIER } from '../content/earTier';
import { TOPIC_GEN } from '../engine/topicKit';
import { topicVerified } from '../engine/verifiedContent';
import { jazzFocusOn } from '../engine/jazzFold';
import type { PathView } from '../engine/path';
import {
  allocate,
  axesOf,
  belowMinimum,
  daTiltOf,
  daTiltPlan,
  type DaTilt,
  coverInAreaIds,
  daSupported,
  doseQuota,
  VOICE_DA_ON,
  dosesOwed,
  gameBlockMinutes,
  areaGapShares,
  paceOf,
  pickCells,
  cellPieceBonuses,
  cellPool,
  recommendedMinimum,
  sessionOrder,
  sessionCover,
  weekIndexOf,
  weeklyCountOf,
  type AxisHost,
  type CandCell,
  type CoverLog,
  type DoseQuota,
  type Pace,
} from '../engine/dailyAllocation';
import { weekStartOn } from '../engine/datedLog';
import { cellLoad, windowTop, matrixInst, matrixTierOf, dayKeyIfKept, planGatesOf, selfTier } from './todayTech';
import { belowPlaced, gateOf, subWindow, stepOverGate, subCeilingOf, subGapShares, unitLevels, type SubGates } from '../engine/practice/subGate';
import { SUB_AREAS, subOf } from '../engine/subAreas';
import { contentTier } from '../engine/contentTier';
import { requiredKeys } from '../engine/practice/keyState';
import { areaWorking } from '../engine/workingLevel';
import { closedIndexOf, pickMatches } from '../engine/offer/graph';
import { legacyStarts, voiceDone, voiceKeptOpen, voicePlaced, voiceStickyRefs } from '../storage/drillStarts';
import type { Progress } from '../storage/progress';
import { VOICE_FAMILIES, vocalLevelByRef, voiceLevelUnlocked, voicePractised } from '../engine/voiceFamilies';
import { VOICE_GAME_AXIS, voiceAxisOf, voicePathRating, voiceTierOf } from '../engine/voiceTier';
import { sourcesFromRows } from '../engine/axisWrite';
import { courseAreas, courseView, type AreaRow } from '../engine/progressView';
import { roundFocusOf } from '../engine/roundPlan';
import { readingTierOf, sourcesOf } from './courseProgress';
import { REP_REVIEW_DAYS } from '../engine/repLibrary';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';
import { coursePathMode } from '../engine/registry/settings';
import { localDayOf } from '../engine/localDay';
import type { ReturnPart } from '../engine/comeback';
import { confirmCap, confirmWindow, nextVisit, type PieceLinkLike, type VisitCand } from '../engine/drills/select';
import { unconfirmedOf } from '../engine/practice/unconfirmedOf';
import { easySongNow } from '../engine/easySongs';
import { activeSteps, heldForStep } from '../engine/practice/planStep';
import { instrumentOfCourse } from '../engine/testPlacement';

const COVER_KEY = 'toneturn.daCover';
/** SKILLS-FIX §2.4: the cover log's id version (2 = area ids); a log without it was written in DA section ids. */
const COVER_IDS_KEY = 'toneturn.daCover.ids';
/** A session's cover key: the day and the local time now, `YYYY-MM-DDTHH:MM` (SPEC-WORKOUT-SUBAREA §4.3). */
export function sessionStamp(day: string, at: Date = new Date()): string {
  return `${day}T${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
}
export function loadCover(): CoverLog {
  try {
    const raw: CoverLog = JSON.parse(localStorage.getItem(COVER_KEY) ?? '{}') ?? {};
    if (localStorage.getItem(COVER_IDS_KEY) === '2') return raw;
    // read once in area ids and written back (drums' current `reading` must never be split again)
    const log = coverInAreaIds(raw);
    saveCover(log);
    return log;
  } catch {
    return {};
  }
}
export function saveCover(c: CoverLog): void {
  try {
    localStorage.setItem(COVER_KEY, JSON.stringify(c));
    localStorage.setItem(COVER_IDS_KEY, '2');
  } catch {
    /* fine: the plan still builds without the week's record */
  }
}

/** The new daily workout is on unless the learner chose the classic one (and the course is one the slice plans). */
export const daOn = (s: Pick<Settings, 'dailyPlan'>, course: CourseId | string | undefined, voiceOn: boolean = VOICE_DA_ON): boolean => s.dailyPlan !== 'classic' && daSupported(course) && (course !== 'voice' || voiceOn);

export interface DaPlan {
  blocks: Block[];
  pace: Pace;
  /** Today's areas (area ids, areaMap.ts) in session order, and the coverable areas waiting for a later day. */
  axes: string[];
  waiting: string[];
  /** The plan is below the course's recommended minimum (DA §5.4): the minimum line shows. */
  below: boolean;
  minimum: { sessions: number; minutes: number };
  /** Nothing to measure without input (no MIDI, no microphone): the status says so. */
  noInput: boolean;
  /** DA §9.7: the week's dose quota and which doses are owed at all (area level ≥ 3; Touch with MIDI) — the dose line. */
  dose: { quota: DoseQuota; on: { time: boolean; touch: boolean } };
  /** The week start the plan counted its week with (DA §11.2: one week start everywhere). */
  weekStart: number;
  /** The coach's accepted tilt this week, as applied to the areas' shares (null: none, or nothing to move). */
  tilt?: DaTilt | null;
  /** SPEC-MULTI-TRACK §3.1 (MT7): the session's lead track with two or more tracks (it weighs the V and O areas' shares,
   *  leadTrack.ts); absent with one track. */
  lead?: { track: TrackId; reason: LeadReason };
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: the course's unconfirmed steps, the sessions their confirmation takes need at this
   *  length's cap, and whether that stretches past CONFIRM_WINDOW (the log's flag). Absent: none. */
  confirm?: { open: number; sessions: number; stretch: boolean };
  /** SPEC-WORKOUT-PICKER §4.1: the one offer gate the Repertoire block uses for a piece (`piece:<stored id>`), for the
   *  picker's suggestions (a library piece's stored id is `lib:<id>`). */
  offerPiece?: (storedId: string) => boolean;
  /** The return session's two parts (`Ctx.back`; comeback.ts returnBlocks): what the learner was on, and the cold checks. */
  back?: ReturnPart;
}

/** §5.2: the context's starts (through drillStartOf; a test context with only settings reads their legacy base). */
const startsOfCtx = (c: Pick<Ctx, 's' | 'starts'>): Starts => c.starts ?? drillStartOf(null, c.s);

export interface Ctx {
  s: Settings;
  /** SPEC-LEVEL-TEST §5.2: the starts (App's `drillStartOf(progress)`); absent = the settings' legacy base. */
  starts?: Starts;
  ds: DrillSettings;
  items: Record<string, ItemState>;
  course: CourseId;
  day: string;
  T: number;
  reviewsDue: number;
  view: PathView;
  /** MIDI connected now (Touch is measured with MIDI only). */
  midi: boolean;
  /** Any input that can measure playing (MIDI or the microphone). */
  input: boolean;
  cover?: CoverLog;
  /** This session's local time `YYYY-MM-DDTHH:MM` (SPEC-WORKOUT-SUBAREA §4.3: the coverage window counts sessions; earlier
   *  practice under COLD_GAP_H is this session). Absent: today's entries are this session. */
  now?: string;
  /** The learner's current classical-library piece (its stored id, Pieces.currentLibraryPiece): the Repertoire block may
   *  offer it, through the offer gate (selector 'da.piece'). */
  currentPiece?: string | null;
  /** SPEC-WORKOUT-PICKER §5.3: the learner's tune in progress and its Role (takeStore `currentTuneOf`), on a track with a
   *  tunes repertoire; the block offers it when no piece is in progress. */
  currentTune?: { id: string; role: string } | null;
  /** SPEC-REPERTOIRE-READING §2.9 (c): the drill links of the learner's pieces in progress (ui/pieceLinks.ts): the matrix
   *  picks give their family in the passage's key extra need, and a block holding one says "Used in your piece". */
  pieceLinks?: readonly PieceLinkLike[];
  /** SPEC-SKILLS-FIX §3.2: the course sessions since the last studio part (improvEvidence `studioSessionsOf`); absent = 0. */
  studioSessions?: number;
  /** SPEC-VOICE-2 §4.4: the voice course's inputs (the vocal progress, the synced rows) and whether a microphone is on. */
  voice?: { vocal?: Progress['vocal']; axisRows?: Progress['axisRows']; mic: boolean };
  /** SKILLS-FIX §1.4 (K7): the session's promotion round, asked with the warm-up's material claimed (its exercise, level and
   *  family are never round items). A served round becomes the `da-round` block after `da-warm`; its minutes come out of
   *  the largest segment (the plan still sums to T). Absent (tests, golden fixtures): no round block. */
  round?: (claimed: ReadonlySet<string>) => { area: string; t: number; minutes: number } | null;
  /** SPEC-MULTI-TRACK §3.1: the per-track minutes ledger (leadTrack.ts ledgerFromDays over the day credit log); absent =
   *  none yet (the main track opens the rotation). */
  ledger?: readonly TrackMinutes[];
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: the steps the level test played clean (`placedlv` day ids); absent = none. */
  testClean?: Iterable<string>;
  /** Owner 2026-12-22: a return after more than RETURN_GAP_DAYS (comeback.ts `back`): the plan also names its cold checks. */
  back?: boolean;
}

/** An area's name for the screens: the area map's English name in every locale (SM D10, as AxisName renders it). In
 *  Hebrew it is its own LTR isolate (FSI … PDI, the plain-text <bdi>: block labels are strings inside Hebrew lines). */
export function axisName(course: CourseId | string | undefined, axis: string, lang?: 'en' | 'he'): string {
  const name = areaName(course as CourseId, axis);
  return lang === 'he' ? `\u2068${name}\u2069` : name;
}

const CHAIN_INSTS: Record<CourseId, LadderInst | null> = { keys: 'piano', guitar: 'guitar', bass: 'bass', ear: null, voice: null, drums: null };

/** Today's tier of every DA area of a course: its measured area level from the one engine (progressView.courseAreas: the
 *  axis rank, the Reading fresh-attempt rank, the Repertoire piece rank; null = no level yet). The plan's areas are the
 *  rank's areas (SKILLS-FIX §2.2), so no second scale ("no two layers", owner 2026-11-30). */
export function daAreaTiers(rows: readonly Pick<AreaRow, 'area' | 'level'>[], axisIds: readonly string[]): Record<string, number | null> {
  const lvl = new Map(rows.map((r) => [r.area as string, r.level]));
  return Object.fromEntries(axisIds.map((id) => [id, lvl.get(id) ?? null]));
}

/**
 * The offer learner for the active course (PM §15.2, interim OG-2): the ceiling of every area is today's single tier per
 * instrument (matrixTierOf), on top of the existing floors (the rung's opening tier, styleRungTier, the *_FROM_TIER
 * variants, all kept in the matrix shape); the default chain reaches one tier down; every edge is met only by the
 * source item's own evidence (its closed state in this key or 2 other keys).
 */
export function daLearner(c: Pick<Ctx, 's' | 'ds' | 'items' | 'course' | 'starts'> & { day?: string }, opts: { jazz: boolean; tier: number; fams: FamilyDef[]; /** The levels the selector's catalogue holds (the matrix shape): the chain skips levels not in it (§15.3.1 "available"). */ inShape?: ReadonlySet<string>; /** The piano's gate per sub-area (practice/subGate.ts): every sub-area's offer ceiling is its own gate + the stretch, not the course tier. */ gates?: SubGates }): { learner: OfferLearner; areaTier: Record<string, number | null>; /** Owner 2026-12-20: the items a failed round missed (roundPlan.ts roundFocusOf). */ roundFocus: Set<string> } {
  const inst = CHAIN_INSTS[c.course] ?? BOUNDARY_DEFAULTS.chainInstDefault;
  const ids = areasOf(c.course).map((a) => a.id);
  const rows = courseAreas(c.course, { ...sourcesOf({ drillItems: c.items }), ...(c.day ? { now: Date.parse(`${c.day}T12:00:00Z`) } : {}) });
  // owner 2026-12-22: the WORKING level (engine/workingLevel.ts: the measured one or the placement, the higher)
  const areaTier = daAreaTiers(rows.map((r) => ({ area: r.area, level: areaWorking(r) })), ids);
  const rowOf = new Map(rows.map((r) => [r.area as string, r]));
  const roundFocus = roundFocusOf(rows);
  // the rungs of the ladder by id, both rows (their opening tier = the interim content tier)
  const rungs = new Map<string, { min: number; jazz?: boolean; fam: string; id: string }>();
  for (const g of ['major', 'minor'] as const) for (const r of [...ladderRungs(g, inst), ...laterRungs(g, inst)]) if (!rungs.has(rungIdOf(r))) rungs.set(rungIdOf(r), { min: r.min, ...(r.jazz ? { jazz: true } : {}), fam: r.fam, id: r.id });
  const famLevels = new Map(opts.fams.map((f) => [f.id as string, f.levels]));
  const byFamId = new Map([...rungs.values()].map((x) => [`${x.fam}|${x.id}`, x]));
  const levelTier = (fam: string, id: string): number => {
    const r = byFamId.get(`${fam}|${id}`);
    if (r) return Math.max(0, r.min - (r.jazz && opts.jazz && r.min <= 5 ? 1 : 0));
    const l = famLevels.get(fam)?.find((x) => x.id === id);
    return l ? styleRungTier(l) : 0;
  };
  const areaOfFam = (fam: string, levelId: string): string => areaOf(c.course, fam, levelId) ?? 'technique';
  const areas: OfferLearner['areas'] = {};
  for (const id of ids) {
    const row = rowOf.get(id);
    // a placed area's ceiling is never under what its placement opens (the one ceiling, offer/gate.ts offerAreaOf)
    areas[id] = row && row.placed !== null ? { ...offerAreaOf(row), ceiling: Math.max(opts.tier, offerAreaOf(row).ceiling) } : { level: row?.level ?? null, placed: null, ceiling: opts.tier };
  }
  const learner: OfferLearner = {
    course: c.course,
    areas,
    items: c.items,
    ticked: new Set(),
    available: () => true,
    memo: new Map(),
    // round 15: the interim ceiling applies to key rungs and library licks only; a hub level (the Time / Touch doses,
    // the sight dose) gets no new ceiling — it keeps its family's existing floor (the current level), so areaOf is ''
    tierOf: (it: OfferItem) => (it.kind === 'rung' ? levelTier(it.fam, it.levelId) : it.kind === 'lick' ? Math.max(0, (it.level ?? 1)) : 0),
    areaOf: (it: OfferItem) => (it.kind === 'rung' ? areaOfFam(it.fam, it.levelId) : it.kind === 'lick' ? 'improv' : ''),
    ...(opts.gates ? { ceilingOf: (it: OfferItem) => subCeilingOf(it, opts.gates, opts.tier) } : {}),
    // §15.3.1 default chain: the nearest lower level of the family that is available here (in the selector's
    // catalogue: the matrix shape), with tier ≥ this one's − 1; a level whose lower levels are all outside it is a root
    chainOf: (it: OfferItem) => {
      // (hub levels keep today's order — the family's current level — and get no default-chain edge, round 15)
      // Q-OG-1 (owner 2026-12-01): the chain within a family only; PM §15.3.2 row 14
      if (!DEFAULT_CHAIN_WITHIN_FAMILY) return null;
      if (it.kind !== 'rung') return null;
      const ls = famLevels.get(it.fam);
      if (!ls) return null;
      const at = ls.findIndex((l) => l.id === it.levelId);
      if (at <= 0) return null;
      const t = levelTier(it.fam, it.levelId);
      for (let j = at - 1; j >= 0; j--) {
        if (opts.inShape && !opts.inShape.has(ls[j].id)) continue;
        const tj = levelTier(it.fam, ls[j].id);
        // §15.3.1 / C7: the window [t − 1, t] — a harder predecessor never makes an easier level wait; a source more
        // than one tier below never blocks (owner, Q-OG-1)
        if (tj > t) continue;
        if (tj < t - 1) return null;
        return { node: `tech:${ls[j].id}`, tier: tj };
      }
      return null;
    },
    // §15.1 interim chain evidence (default-chain edges only; never an explicit edge): (1) a level below the family's
    // placed / tested start (drillStart, strict); (3) a rung whose legacy floor tier is within today's tier — the tier the
    // placement and the measured core scales give (matrixTierOf), the same tier that opens it
    placed: (node: string) => {
      const id = node.replace(/^tech:/, '');
      const fam = id.replace(/-\d+$/, '');
      const start = (startsOfCtx(c) as Partial<Record<string, number>>)[fam];
      const lv = famLevels.get(fam)?.find((l) => l.id === id);
      return !!start && !!lv && lv.level < start;
    },
    chainEvidence: (node: string) => {
      const id = node.replace(/^tech:/, '');
      const fam = id.replace(/-\d+$/, '');
      return byFamId.has(`${fam}|${id}`) && levelTier(fam, id) <= opts.tier;
    },
    closedIn: (k, src) => prereqEstablished(opts.fams, k, { fam: src.fam, id: src.id, ...(src.pick ? { pick: (sp) => pickMatches(src.pick!, sp as { kind?: string; option?: number }) } : {}) }, c.items),
    // the per-snapshot closed index (C13): no gate check scans the items list
    touched: (fam) => closedIndexOf(c.items).cleanFams.has(fam),
    ...(opts.gates?.floors ? { hidden: (node: string) => belowPlaced(node.replace(/^tech:/, ''), opts.gates!.floors) } : {}),
  };
  return { learner, areaTier, roundFocus };
}

/**
 * Q-OG-1 (owner 2026-12-01): the default chain within a family — each level waits for the nearest lower level of the
 * same family in the window [t − 1, t]; placement / drillStart and the tier that opens the rung count as evidence until
 * measured area levels exist (PM §15.1 interim chain evidence); a source more than one tier below never blocks; never
 * across families.
 */
export const DEFAULT_CHAIN_WITHIN_FAMILY = true;

/** A matrix cell as an offer item (a rung in a key; block G's library licks as licks, own captured licks exempt). */
export function cellItem(cell: MatrixCell, inst: LadderInst, licks: { id: string; level: number; own?: boolean }[]): OfferItem {
  if (cell.block === 'G') {
    const id = cell.rung.replace(/^lick-/, '');
    const l = licks.find((x) => x.id === id);
    return { kind: 'lick', id, key: cell.root, level: l?.level ?? 1, ...(l?.own ? { own: true } : {}) };
  }
  const k = cell.rung.indexOf(':');
  const tag = k > 0 ? cell.rung.slice(0, k) : undefined;
  const id = k > 0 ? cell.rung.slice(k + 1) : cell.rung;
  const fam = String((cell.level.specs[0] as { family?: string } | undefined)?.family ?? id.replace(/-\d+$/, ''));
  return { kind: 'rung', inst, fam, levelId: id, root: cell.root, group: cell.group, ...(tag ? { tag } : {}) };
}

/** The families whose cells are by-ear work themselves (a hear-and-continue cell of any other family is not planned). */
const BY_EAR_FAMILY = /-(ear|phrase)$/;
/**
 * The area a matrix cell is homed in: the area map's (`areaOf`: the family's area, its LEVEL_HOME move, the 3rds rows),
 * so the plan's area is the rank's (SKILLS-FIX §2.2). Null = not planned: a Repertoire family (its block is the piece),
 * and the cell rule of rule 8 — a hear-and-continue cell (an ear spec, block R) of a family that is not by-ear work.
 */
export function cellAxis(course: CourseId, cell: MatrixCell): string | null {
  const it = cellItem(cell, CHAIN_INSTS[course] ?? BOUNDARY_DEFAULTS.chainInstDefault, []);
  if (it.kind === 'lick') return 'improv';
  if (it.kind !== 'rung') return null;
  const sp = cell.level.specs[0] as { ear?: string } | undefined;
  if ((!!sp?.ear || cell.block === 'R') && !BY_EAR_FAMILY.test(it.fam)) return null;
  const area = areaOf(course, it.fam, it.levelId);
  return area === null || area === 'repertoire' ? null : area;
}
/** The family of a matrix cell (block G licks: 'licks'). */
export const cellFam = (cell: MatrixCell): string => (cell.block === 'G' ? 'licks' : String((cell.level.specs[0] as { family?: string } | undefined)?.family ?? ''));

/** SPEC-IMPROV-FOLD D6/D8 (owner 2026-12-20): the courses whose improvisation studio part is gone from the daily plan. The piano only: it is the one course with a stage ladder; guitar, bass, voice and ear keep the studio until each has its own. */
export const STUDIO_FOLDED: ReadonlySet<string> = new Set((Object.keys(COURSE_NAV) as CourseId[]).filter(improvInDrills));
const DOSE_FAMILY: Record<'time' | 'touch', string> = { time: 'k-rhythm', touch: 'control' };

/**
 * SPEC-VOICE-2 §4.4 (O3): one course's candidate source for the daily plan. `daPlan` is generic over it: it reads the
 * source's area tiers, candidates, hosts, coverability, warm-up and segment targets, and nothing course-specific.
 * `matrixSource` is the instruments' code moved here unchanged (V2-DA-1: the golden plans reproduce exactly).
 */
export interface DaSource {
  course: CourseId;
  /** Today's area tiers (the lag, the doses): the one engine's area levels (progressView), for every course. */
  areaTiers(): Record<string, number | null>;
  candidates(): CandCell[];
  /** The existing `AxisHost` (no new values); 'matrix' = cells from this source's `candidates()`. */
  hostOf(axis: string): AxisHost;
  coverable(axis: string, host: AxisHost): boolean;
  learner(): OfferLearner;
  /** Voice only (DA rule 1, SPEC-WARMUP Q4): the vocal warm-up's area. The instruments have no warm-up block (SPEC-WARMUP:
   *  every item's own first take in a new session is its warm-up, tempo/warm.ts). */
  warmAxis?: string[];
  /**
   * A segment's block. Build note (spec vs code): the spec sketches `segmentTarget(axis, picked)`; the instruments'
   * improv branch decides by the segment's minutes whether it is an improv block or a cell pick (dailyPlan.ts:345 at
   * cfe0936b), so the source gets the minutes and the generic picker and returns the picked cell keys (claimed by the
   * plan). null = nothing homed here is allowed today: the minutes go on to the next lagging area.
   */
  segmentTarget(axis: string, minutes: number, pick: (axis: string, minutes: number) => string[]): { target: BlockTarget; picked: string[]; /** SPEC-SKILLS-FIX §3.2: a second block in the same segment (the studio after the improvisation cells). */ then?: { target: BlockTarget; minutes: number } } | null;
  warmTarget?(picked: string[]): BlockTarget;
  /** Any input that measures this course (the plan says so when there is none). */
  input(): boolean;
  /** The key of the week for the coverage picks (none where cells have no key). */
  week: { root: number; group: 'major' | 'minor' } | null;
  /** The level-gap term inside a block (owner 2026-12-17 late): each measured sub-area's share (practice/subGate.ts
   *  subGapShares), read by the block's minutes budget (dailyAllocation pickCells → select.ts pickBudget). Piano only. */
  subGap?: Partial<Record<string, number>>;
  /** Owner 2026-12-20: between a failed round and its retry, the items it missed lead their block (dailyAllocation pickCells). */
  roundFocus?: ReadonlySet<string>;
  /** §4.1's level term inside a block: each sub-area's level and its area's next level (practice/subGate.ts unitLevels). Piano only. */
  unitLevels?: Readonly<Partial<Record<string, { level: number; next: number }>>>;
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: how many placed steps are still unconfirmed ("Not yet checked"). */
  unconfirmed?: number;
  /** The family doses owed today (DA rule 6), given the week's quota. */
  doses(owed: { time: boolean; touch: boolean }): { time: string[]; touch: string[] };
  /** Which doses this course owes at all this week (DA §3.4: area level ≥ 3; Touch with MIDI); absent = none. */
  doseOn?(): { time: boolean; touch: boolean };
  /** The return session's cells (returnChecksOf). Absent: none for this course. */
  returnChecks?(): ReturnType<typeof returnChecksOf>;
  /** A floor that depends on the session length (voice Range, DA rule 1). */
  floorOf?(axis: string, T: number): number | undefined;
  /** Voice (DA rule 1): the vocal warm-up starts every session. */
  vocalWarm?: boolean;
  /** DA rule 8 (voice): the game a segment of this axis may host today; null = none. */
  gameFor?(axis: string): string | null;
}

/** The instruments' source (keys, guitar, bass): the key × exercise matrix, the code of `daPlan` before §4.4. */
export function matrixSource(c: Ctx): DaSource | null {
  const inst = matrixInst(c.ds.instrument);
  const want = CHAIN_INSTS[c.course];
  if (!inst || inst !== want) return null;
  const fams = families(inst);
  const tier = matrixTierOf(c.s, c.ds, c.items, startsOfCtx(c));
  // SPEC-WORKOUT-SUBAREA §8: "is the learner jazz?" asks the track record; block H reads the record (no style focus)
  const jazz = inJazz(c.s, c.course);
  const rec = planRecordOf(c.s, c.course);
  const licks = inst === 'piano' ? lickPool(c.items, c.s.lickBook) : [];
  const steps = planStepsOf(c);
  // ("Too easy": the sub-area's window opens one level higher while the step is on)
  const gates = planGatesOf(c.s, c.ds, c.items, startsOfCtx(c), tier, steps, Date.parse(`${c.day}T12:00:00Z`));
  const cells = keyMatrix(fams, tier, c.items, { jazz, day: c.day, instrument: inst, ...(gates ? { licks, gates } : {}), ...(rec ? { tracks: rec } : {}) });
  const subGap = gates ? subGapShares(gates) : {};
  const inShape = new Set(cells.map((x) => { const it = cellItem(x, inst, licks); return it.kind === 'rung' ? it.levelId : ''; }));
  const { learner, areaTier, roundFocus } = daLearner(c, { jazz, tier, fams, inShape, ...(gates ? { gates } : {}) });
  const unitLv = gates ? unitLevels(gates, tier, (a) => areaTier[a] ?? null) : {};
  const ctx = (selector: string, mode: OfferCtx['mode'] = 'plan'): OfferCtx => ({ selector, mode, course: c.course, day: c.day });
  // §6.6: the placed steps no take has played yet ("Not yet checked") — quick confirmation takes through the one selector
  const uc = unconfirmedOf({ inst, starts: startsOfCtx(c), items: c.items, order: c.ds.keyOrder, mic: !c.midi, ...(c.testClean ? { testClean: c.testClean } : {}) });
  // every cell through the gate: open cells in 'plan', closed cells due for review are E4 ('retained')
  // (one exercise in one key is one cell of a plan: the cells sharing their items with another carry that material, keyMatrix.ts sharedMaterial)
  const shared = sharedMaterial(cells);
  const cands0: CandCell[] = cells.map((cell) => {
    const item = cellItem(cell, inst, licks);
    // cells already entered (started or closed: due reviews) pass (review decision); new cells face the whole gate
    // round 17: a closed cell whose review is due is served whatever its edges; open (in-progress) ones still wait
    const closedDue = cell.need.s === 2 && !!cell.need.due && cell.need.due <= c.day;
    // C25: E4 (i) for a closed cell whose review is due; a played (learning) cell is E4 (iii) 'entered' (C6: "played"
    // stands in for the `entered` record until it is written)
    const v = canOffer(item, learner, cell.need.s > 0 ? { ...ctx('da.coverage', 'retained'), e4: closedDue ? 'due-closed' : 'entered' } : ctx('da.coverage'));
    // (0) availability: a style rung the track record does not name ("exposure": today's drills only, SPEC-TRACKS T3)
    // is not the plan's pick
    const exposure = cell.block === 'H' && cell.tier === 'exposure';
    const home = cellAxis(c.course, cell);
    const it0 = cellItem(cell, inst, licks);
    // (§6.6: a placed step played but never clean is an ordinary learning step again: not "covered")
    const placedBelow = it0.kind === 'rung' && !!learner.placed?.(`tech:${it0.levelId}`) && !uc.learning.has(it0.levelId);
    const confirm = it0.kind === 'rung' && placedBelow && uc.state.get(it0.levelId) === 'unconfirmed' ? uc.covers.get(it0.levelId) ?? 0 : 0;
    // the frontier (src/engine/dailyAllocation.ts isFrontier): the cell's content level against its sub-area's gate
    const lvl = gates ? (it0.kind === 'rung' ? stepOverGate(it0.levelId, gates, tier) : it0.kind === 'lick' ? stepOverGate(null, gates, tier, { sub: 'vocabulary', tier: it0.level ?? 1 }) : undefined) : undefined;
    // confirm by the harder step: an open cell whose clean take confirms unchecked placed steps carries them
    const carries = it0.kind === 'rung' && !confirm && cell.need.s < 2 ? uc.confirms(it0.levelId) : [];
    const mat = shared.get(cellKey(cell));
    return { ...(mat ? { mat } : {}), ...(placedBelow ? { placed: true } : {}), ...(confirm ? { confirm } : {}), ...(lvl !== undefined ? { lvl } : {}), ...(carries.length ? { carries } : {}), key: cellKey(cell), tier: it0.kind === 'rung' ? (contentTier(it0.levelId) ?? 0) : it0.kind === 'lick' ? (it0.level ?? 1) : 0, axis: home ?? '', fam: cellFam(cell), ...(it0.kind === 'rung' ? { level: it0.levelId } : {}), rung: cell.rung, root: cell.root, group: cell.group, i: cell.i, offered: v.ok && !exposure && !cell.outKey && home !== null, s: cell.need.s, share: cell.need.share, last: cell.need.last, minutes: cell.minutes, ...(cell.need.cool ? { cool: true } : {}), ...(cell.need.check ? { check: true } : {}), ...(cell.need.due ? { due: cell.need.due } : {}) };
  });
  const cellsByKey = new Map(cells.map((x) => [cellKey(x), x]));
  const cands = steppedCells(cands0, steps, (k) => cellLoad(cellsByKey.get(k)), (u) => windowTop(gates, u, tier));
  const week = dayKeyIfKept(inst, `${c.day}T12:00:00`);
  // the sight dose (DA §7): today's one fresh reading item; the area is coverable only with one
  // SPEC-REPERTOIRE-READING §4.3: the dose reads at the current Reading tier and one above, 2:1
  const readTier = readingTierOf(c.course, c.items, Date.parse(`${c.day}T12:00:00Z`));
  const sightOpts = { instrument: inst, items: c.items, order: c.ds.keyOrder, start: startsOfCtx(c)[READING_FAMILY[inst]], tier: readTier, key: week ? (week.group === 'minor' ? (week.root + 3) % 12 : week.root) : null, day: c.day, ...readingStep(steps) };
  const sight = sightForToday((c.s as { sightDose?: StoredSight | null }).sightDose, sightOpts);
  const sightOk = !!sight && !sight.done && canOffer(sightItem(sight.drill, sightLevelOf(sightOpts)), learner, ctx('dose.sight')).ok;
  // a step is read against the level of its own sub-area (Touch and Time hold several)
  const room: StepRoom | undefined = gates
    ? (id) => {
        const fam = id.replace(/-\d+$/, '');
        if (areaOf(c.course, fam, id) !== areaOf(c.course, fam)) return null;
        const sub = subOf(id);
        if (!sub) return undefined;
        const level = gateOf(gates, sub, tier);
        return { level, top: subWindow(sub, level)?.hi ?? level + 1 };
      }
    : undefined;
  // a dose is owed only from area level 3 (Touch: with MIDI); its levels are the family's gated levels up to the current one
  const doseLevels = (kind: 'time' | 'touch'): string[] => doseLevelsOf(fams, DOSE_FAMILY[kind], c.items, c.ds.keyOrder, startsOfCtx(c), learner, c.course, c.day, room);
  const improvMode = improvModeOf(tracksOf(c.s, c.course));
  // owner 2026-12-20 (area-level-min-rule §1): a dose is owed from Level 3 in the area or in any sub-area it feeds (Time: Pulse,
  // Subdivision, Odd meters; Touch: Dynamics, Balance, Articulation, Pedal) — a strong sub-area is not held back by the area's minimum
  const hostLv: Record<string, number> = {};
  for (const x of SUB_AREAS) hostLv[x.area] = Math.max(hostLv[x.area] ?? -1, gates?.levels?.[x.id] ?? -1);
  const doseOn = { time: c.course === 'keys' && Math.max(areaTier.time ?? -1, hostLv.time ?? -1) >= 3, touch: c.course === 'keys' && c.midi && Math.max(areaTier.touch ?? -1, hostLv.touch ?? -1) >= 3 };
  // owner 2026-12-20: a learner whose Repertoire is standards only (every track has a tunes repertoire: the jazz-only piano) is planned a
  // Repertoire block from Level 1 (the matrix tier); at Level 0 the area waits. A learner with a pieces track (classical, pop) has the block from the start.
  const repTracks = tracksOf(c.s, c.course).tracks;
  // owner 2026-12-24: at Level 0 the block is an easy song on every track (the piano), so the area no longer waits there
  const song = gates && tier < 1 ? easySongNow(repTracks, tier, c.items) : null;
  const repOpen = !!song || tier >= 1 || !repTracks.length || repTracks.some((t) => !tunesTrackOf(c.course, t));
  const hostOf = (axis: string): AxisHost => daHostOf(c.course, axis);
  return {
    course: c.course,
    ...(Object.keys(subGap).length ? { subGap } : {}),
    ...(roundFocus.size ? { roundFocus } : {}),
    ...(Object.keys(unitLv).length ? { unitLevels: unitLv } : {}),
    ...(uc.order.length ? { unconfirmed: uc.order.length } : {}),
    areaTiers: () => areaTier,
    candidates: () => cands,
    hostOf,
    coverable: (id: string, host: string): boolean => {
      if (!c.input) return false;
      if (host === 'matrix') return cands.some((x) => x.axis === id && x.offered && !x.cool && x.s < 2);
      if (host === 'sight') return sightOk;
      if (host === 'improv') return true;
      if (host === 'repertoire') return repOpen;
      return false;
    },
    learner: () => learner,
    returnChecks: () => returnChecksOf(cells, cands, inst, c.day, rec?.tracks),
    segmentTarget: (axis, m, pick) => {
      const host = hostOf(axis);
      if (host === 'sight') return { target: { kind: 'family', family: READING_FAMILY[inst], sight: true, axis: 'reading' }, picked: [] };
      if (host === 'repertoire') {
        // the learner's current library piece or étude (Repertoire · Pieces and · Études share the block, owner
        // 2026-12-19), when the gate offers it (its tier and edges are the gate's to judge)
        const cur = c.currentPiece ?? null;
        const piece = cur && canOffer({ kind: 'tune', ref: `piece:${cur}` }, learner, ctx('da.piece', 'plan')).ok ? cur : null;
        // SPEC-WORKOUT-PICKER §5.3: else the tune in progress; neither = the picker opens on the block
        const tune = !piece && c.currentTune ? c.currentTune : null;
        return { target: { kind: 'improv', mode: 'repertoire', ...(piece ? { piece } : {}), ...(tune ? { tune } : {}), ...(!piece && !tune && song ? { song } : {}) }, picked: [] };
      }
      const studio: BlockTarget = { kind: 'improv', mode: improvMode, ...(improvMode === 'improv' ? { style: improvStyleOf(tracksOf(c.s, c.course), c.course, c.day) } : {}) };
      const noCells = !cands.some((x) => x.axis === 'improv' && x.offered);
      // SPEC-SKILLS-FIX §3.2: improvisation cells first, the studio after (improvSplit); the repertoire mode as before
      // SPEC-IMPROV-FOLD D6/D8: on the piano the studio part is out of the daily block (takes only) until the fold is built; the
      // other courses keep it
      const folded = STUDIO_FOLDED.has(c.course) && improvMode === 'improv';
      const split = host === 'improv' && improvMode === 'improv' && !folded ? improvSplit(m, c.studioSessions ?? 0) : null;
      if (host === 'improv' && folded && noCells) return null;
      if (host === 'improv' && (noCells || (split ? split.cells === 0 : m >= 4 && !folded))) return { target: studio, picked: [] };
      const ks = pick(axis, split?.cells ?? m);
      if (split && !ks.length) return { target: studio, picked: [] };
      const first = ks.length ? cellsByKey.get(ks[0]) : undefined;
      if (!first) return null;
      // §2.9 (c): a block holding a drill of a piece in progress says so ("Used in your piece")
      // (the same stage choice as the pick's bonus: the closest stage of each link in the area's pool)
      const bonus = c.pieceLinks?.length ? cellPieceBonuses(cellPool(cands, axis, c.day), c.pieceLinks) : null;
      const piece = !!bonus && ks.some((k) => (bonus.get(k) ?? 0) > 0);
      // §6.6: the quick confirmation takes open the block (cold checks before new material)
      const conf = ks.filter((k) => (cands.find((x) => x.key === k)?.confirm ?? 0) > 0);
      if (conf.length) ks.splice(0, ks.length, ...conf, ...ks.filter((k) => !conf.includes(k)));
      return { target: { kind: 'rung', rung: first.rung, group: first.group, axis, cells: ks, ...formsOf(ks, cands), ...(piece ? { piece: true as const } : {}), ...(conf.length ? { confirm: conf } : {}) }, picked: ks, ...(split && split.studio > 0 ? { then: { target: studio, minutes: split.studio } } : {}) };
    },
    input: () => c.input,
    week: week ? { root: week.root, group: week.group } : null,
    doses: (owed) => ({
      time: doseOn.time && owed.time ? doseLevels('time') : [],
      touch: doseOn.touch && owed.touch ? doseLevels('touch') : [],
    }),
    doseOn: () => doseOn,
  };
}

/**
 * The drums' source (owner 2026-12-20, one planner for every course): a cell per drum family — its current level (the
 * placed / tested start counts, drillStart), homed in the family's area (the area map), through the one offer gate with
 * the instruments' learner (daLearner). A segment is a family block of its area (the dose host: the family's gated levels
 * up to the current one, the runner skips closed drills). The drums' Reading and By ear are their families too (d-read,
 * d-notation, d-ear): no sight dose on the kit.
 */
export function drumsSource(c: Ctx): DaSource | null {
  const inst = instrumentOfCourse(c.course);
  if (!inst) return null;
  const fams = families(inst);
  const starts = startsOfCtx(c) as Partial<Record<string, number>>;
  const { learner, areaTier } = daLearner(c, { jazz: false, tier: 0, fams });
  const ctx = (selector: string, mode: OfferCtx['mode'] = 'plan'): OfferCtx => ({ selector, mode, course: c.course, day: c.day });
  // the kit has no sub-areas: a step is read against its area's level (measured or placed), else the self-report's
  const self = selfTier(c.s, c.ds);
  const room: StepRoom = (id) => {
    const area = areaOf(c.course, id.replace(/-\d+$/, ''), id);
    const level = Math.max((area ? areaTier[area] : null) ?? self, 0);
    return { level, top: level + 1 };
  };
  const cands0: CandCell[] = [];
  fams.forEach((f, i) => {
    const cur = familyStepNow(f, c.items, c.ds.keyOrder, starts[f.id], room);
    if (!cur) return;
    const axis = areaOf(c.course, f.id, cur.id) ?? '';
    let ids = new Set<string>();
    try {
      ids = new Set(levelDrills(cur, c.ds.keyOrder).map((d) => d.itemId));
    } catch {
      /* a level without drills in this order: nothing played */
    }
    const mine = [...ids].map((k) => c.items[k]).filter((st): st is ItemState => !!st);
    const done = levelDone(cur, c.items, c.ds.keyOrder);
    const s: 0 | 1 | 2 = done ? 2 : mine.some((st) => (st.takes ?? 0) > 0) ? 1 : 0;
    const last = mine.reduce((m, st) => ((st.last ?? '') > m ? (st.last ?? '') : m), '');
    const ok = canOffer({ kind: 'level', fam: f.id, levelId: cur.id }, learner, s > 0 ? { ...ctx('da.coverage', 'retained'), e4: 'entered' } : ctx('da.coverage')).ok;
    cands0.push({ key: `fam:${f.id}`, tier: contentTier(cur.id) ?? 0, axis, fam: f.id, level: cur.id, rung: f.id, root: -1, group: 'major', i, offered: ok && axis !== '' && s < 2, s, share: 0, last, minutes: DRUM_FAMILY_MINUTES });
  });
  const cands = steppedCells(cands0, planStepsOf(c), (k) => cands0.findIndex((x) => x.key === k));
  const famOfKey = (k: string) => k.replace(/^fam:/, '');
  return {
    course: c.course,
    areaTiers: () => areaTier,
    candidates: () => cands,
    hostOf: () => 'matrix',
    coverable: (axis) => c.input && cands.some((x) => x.axis === axis && x.offered),
    learner: () => learner,
    segmentTarget: (axis, m, pick) => {
      // one family a block (its levels walked as long as the block): the most needed one of the area
      const ks = pick(axis, Math.min(m, DRUM_FAMILY_MINUTES)).slice(0, 1);
      if (!ks.length) return null;
      const fam = famOfKey(ks[0]);
      const levels = doseLevelsOf(fams, fam, c.items, c.ds.keyOrder, starts, learner, c.course, c.day, room);
      return levels.length ? { target: { kind: 'family', family: fam, levels, axis }, picked: ks } : null;
    },
    input: () => c.input,
    week: null,
    doses: () => ({ time: [], touch: [] }),
  };
}
/** A drum family's block: its current level's takes (count-in, a few takes, the line) fill about five minutes. */
const DRUM_FAMILY_MINUTES = 5;

/**
 * The Ear course's source (owner 2026-12-20, one planner for every course): a cell per placed Ear exercise (EAR_TIER,
 * a topic level shown to learners), homed in its Ear area, through the one offer gate (an Ear item; the tier is the
 * table's, the ceiling one tier above the measured course level — the next tier is the work). A level at or below its
 * area's measured level is known (counted as covered). Exercises of one tier take turns by day (no per-level evidence
 * reaches the plan yet). A segment is one topic level of its area; the day's game (the course rotation: the Ear jazz
 * extra puts the jazz games in focus, workout2.workoutGame) joins one segment from 30 minutes (DA rule 8). Exam prep
 * stays a mode of the path: it shapes the path, so the concept line, not the area shares.
 */
export function earSource(c: Ctx): DaSource | null {
  const now = Date.parse(`${c.day}T12:00:00Z`);
  const view = courseView(c.course, { ...sourcesOf({ drillItems: c.items }), now });
  const areaTier: Record<string, number | null> = {};
  for (const r of view.areas) areaTier[r.area] = r.level;
  const report = (c.s.courseStart as Record<string, { report?: string } | undefined> | undefined)?.ear?.report;
  const prior = report === 'well' ? 4 : report === 'bit' ? 2 : 0;
  const ceiling = (view.level.level ?? prior) + 1;
  const areas: OfferLearner['areas'] = {};
  for (const r of view.areas) areas[r.area] = { level: r.level, placed: r.placed, ceiling };
  const learner: OfferLearner = {
    course: c.course,
    areas,
    items: c.items,
    ticked: new Set(),
    available: () => true,
    memo: new Map(),
    tierOf: (it: OfferItem) => ('topic' in it ? EAR_TIER[`${it.topic}:${it.level}`]?.t ?? 0 : 0),
    areaOf: (it: OfferItem) => ('topic' in it ? EAR_TIER[`${it.topic}:${it.level}`]?.area ?? '' : ''),
  };
  const ctx: OfferCtx = { selector: 'da.coverage', mode: 'plan', course: c.course, day: c.day };
  const dayNo = Math.floor(now / 86_400_000);
  const turn = (k: string) => {
    let h = dayNo | 0;
    for (const ch of k) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return (h >>> 0) % 997;
  };
  const cands0: CandCell[] = Object.entries(EAR_TIER)
    .filter(([k]) => {
      const [topic, lv] = k.split(':');
      return !!TOPIC_GEN[topic] && topicVerified(topic, Number(lv));
    })
    .map(([k, e]) => ({ k, e, order: e.t * 1000 + turn(k) }))
    .sort((a, b) => a.order - b.order || (a.k < b.k ? -1 : 1))
    .map(({ k, e }, i): CandCell => {
      const [topic, lv] = k.split(':');
      const known = (areaTier[e.area] ?? -1) >= e.t;
      const ok = canOffer({ kind: 'ear', topic, level: Number(lv) }, learner, ctx).ok;
      return { ...(known ? { placed: true } : {}), key: `ear:${k}`, tier: e.t, axis: e.area, fam: topic, rung: k, root: -1, group: 'major', i, offered: ok, s: 0, share: 0, last: '', minutes: EAR_LEVEL_MINUTES };
    });
  const cands = steppedCells(cands0, planStepsOf(c), (k) => cands0.findIndex((x) => x.key === k));
  const game = workoutGame(c.course, c.day, jazzFocusOn(c.s, c.course) ? 'focus' : 'on');
  return {
    course: c.course,
    areaTiers: () => areaTier,
    candidates: () => cands,
    hostOf: () => 'matrix',
    // Ear needs no input device (buttons or the voice answer)
    coverable: (axis) => cands.some((x) => x.axis === axis && x.offered),
    learner: () => learner,
    segmentTarget: (axis, m, pick) => {
      const ks = pick(axis, Math.min(m, EAR_LEVEL_MINUTES)).slice(0, 1);
      if (!ks.length) return null;
      const [topic, lv] = ks[0].replace(/^ear:/, '').split(':');
      return { target: { kind: 'topic', topic, level: Number(lv), axis }, picked: ks };
    },
    input: () => true,
    week: null,
    doses: () => ({ time: [], touch: [] }),
    gameFor: () => game,
  };
}
/** An Ear exercise's part: a set of questions at one topic level, about three minutes. */
const EAR_LEVEL_MINUTES = 3;

/** The return session asks at most this many cold takes (about five minutes: a take, its count-in and its line; a guess). */
export const RETURN_CHECK_TAKES = 6;
/**
 * Owner 2026-12-22, the return session's cold checks: the passed cells whose review is due (fading, keyMatrix.ts cellDue) in a
 * key their step's level requires (practice/keyState.ts requiredKeys; a step with no key set counts in any key), then the
 * cells at their target that still owe a check. One per sub-area before a second one, the highest level first (its clean
 * take says the most), then the most overdue. A clean check restores the key at once; a missed one is practised after them.
 * `easy`: the exercises played last before the break and not checked today (one per exercise), all of one area.
 */
export function returnChecksOf(cells: readonly MatrixCell[], cands: readonly CandCell[], inst: LadderInst, day: string, tracks?: readonly TrackId[]): { cells: MatrixCell[]; takes: number; easy: MatrixCell[]; axis: string } {
  const by = new Map(cells.map((x) => [cellKey(x), x]));
  const pool = cands.flatMap((k) => {
    const cell = by.get(k.key);
    if (!cell || !k.axis || k.placed) return [];
    const it = cellItem(cell, inst, []);
    const id = it.kind === 'rung' ? it.levelId : '';
    const sub = id ? subOf(id) : undefined;
    const lv = contentTier(id) ?? 0;
    if (k.s === 1 ? !k.check : k.s !== 2 || !k.due || k.due > day) return [];
    if (k.s === 2 && sub) {
      const req = (tracks?.length ? tracks : [undefined]).flatMap((t) => requiredKeys(sub, lv, t));
      if (req.length && !req.some((q) => q.pc === cell.root && q.minor === (cell.group === 'minor'))) return [];
    }
    return [{ cell, sub: sub ?? k.axis, lv, s: k.s, due: k.due ?? k.last }];
  });
  pool.sort((a, b) => b.s - a.s || b.lv - a.lv || a.due.localeCompare(b.due) || a.cell.i - b.cell.i || a.cell.root - b.cell.root);
  const out: MatrixCell[] = [];
  let takes = 0;
  const seen = new Map<string, number>();
  for (let round = 0; round < 3 && takes < RETURN_CHECK_TAKES; round++)
    for (const x of pool) {
      if ((seen.get(x.sub) ?? 0) !== round || out.includes(x.cell)) continue;
      const n = x.cell.level.specs.length;
      if (out.length && takes + n > RETURN_CHECK_TAKES) continue;
      out.push(x.cell);
      takes += n;
      seen.set(x.sub, round + 1);
      if (takes >= RETURN_CHECK_TAKES) break;
    }
  const left = cands
    .filter((k) => k.s > 0 && !!k.axis && !k.placed && by.has(k.key) && !out.some((x) => x.rung === k.rung && x.root === k.root && x.group === k.group))
    .sort((a, b) => b.last.localeCompare(a.last) || a.i - b.i || a.root - b.root);
  // (a drill area first: improvisation closes a session, so it is always the last thing played)
  const axis = (left.find((k) => k.axis !== 'improv') ?? left[0])?.axis ?? '';
  const easy = left.filter((k) => k.axis === axis).filter((k, i, xs) => xs.findIndex((y) => y.rung === k.rung) === i).slice(0, RETURN_EASY_CELLS);
  return { cells: out, takes, easy: easy.map((k) => by.get(k.key)!), axis };
}
/** The return session's easy part holds at most this many exercises. */
export const RETURN_EASY_CELLS = 3;

/**
 * "Too hard" / "Too easy" (practice/planStep.ts): the units on a step plan from one level below (or their simplest exercise) or
 * from the hardest open one. A held cell is not offered; the others are untouched.
 */
export function steppedCells(cands: CandCell[], steps: Readonly<Record<string, -1 | 1>>, load: (key: string) => number, cap?: (unit: string) => number): CandCell[] {
  if (!Object.keys(steps).length) return cands;
  const { held, form } = heldForStep(cands.filter((c) => c.offered).map((c) => ({ id: c.key, unit: subOf(c.rung.slice(c.rung.indexOf(':') + 1)) ?? c.axis, tier: c.tier ?? 0, open: c.s < 2 && !c.cool, rung: c.rung })), steps, load, cap);
  return cands.map((c) => (held.has(c.key) ? { ...c, offered: false } : form.has(c.key) ? { ...c, form: form.get(c.key)! } : c));
}
/** The forms the block's cells are played in (none: the field is left out). */
function formsOf(ks: readonly string[], cands: readonly CandCell[]): { form?: Record<string, 'basic' | 'full'> } {
  const f = Object.fromEntries(cands.filter((c) => c.form && ks.includes(c.key)).map((c) => [c.key, c.form!]));
  return Object.keys(f).length ? { form: f } : {};
}
/** The course's steps still on, at the plan's day. */
export const planStepsOf = (c: Pick<Ctx, 's' | 'course' | 'items' | 'day'>): Record<string, -1 | 1> => activeSteps(c.s.planStep, c.course, c.items, Date.parse(`${c.day}T23:59:59Z`));
/** Each course's candidate source (one table: no course check in the plan). */
const SOURCE_OF: Record<CourseId, (c: Ctx) => DaSource | null> = { keys: matrixSource, guitar: matrixSource, bass: matrixSource, voice: vocalSource, drums: drumsSource, ear: earSource };

/** The new daily workout's blocks for today (null when the course is not one the slice plans). */
export function daPlan(c: Ctx): DaPlan | null {
  if (!daSupported(c.course)) return null;
  const src = SOURCE_OF[c.course](c);
  if (!src) return null;
  return planOf(c, src);
}

/** Voice (DA rule 1): the vocal warm-up's minutes, max(2, warmMinutes(T)); Range's floor is max(3, vocalWarm + 1). */
export const vocalWarmOf = (T: number): number => Math.max(2, warmMinutes(T));
/** DA rule 8: a voice take of 45 s × 3 takes + a brief → a 3-minute part; one vocal level is planned at that size. */
const VOCAL_LEVEL_MINUTES = 3;
const DAY_MS = 86_400_000;
const refOfKey = (k: string): number => Number(k.replace(/^vocal:/, ''));

/**
 * SPEC-VOICE-2 §4.4: the level a daily-plan voice block opens. A block holds every picked level of its axis (no level is
 * in two blocks of a day), so each opening of the block brings the next one — the one selection engine's within-session
 * re-pick (select.ts nextVisit, owner 2026-12-08): among the levels not passed (all of them when every one is passed), the
 * most need (a passed level is known; days since played; this week's visits) plus the spacing credit of the takes since
 * its last take today; ties in the block's order. The first opening is the first level; coming back after a level's takes
 * opens another, and a block whose levels all have takes keeps rotating. Was: always `refs[0]`.
 */
export function vocalBlockRef(refs: readonly number[] | undefined, vocal: Pick<NonNullable<Progress['vocal']>, 'takes' | 'passed'> | undefined, day: string): number | null {
  if (!refs?.length) return null;
  const passed = new Set(vocal?.passed ?? []);
  const open = refs.filter((r) => !passed.has(r));
  const pool = open.length ? open : refs;
  const weekFrom = Date.parse(`${day}T12:00:00Z`) - 7 * DAY_MS;
  const takes = [...(vocal?.takes ?? [])].filter((t) => !Number.isNaN(Date.parse(t.at))).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const todays = takes.filter((t) => localDayOf(t.at) === day);
  const cands: VisitCand[] = pool.map((r, i) => {
    const mine = takes.filter((t) => t.level === r);
    const lastToday = todays.map((t) => t.level).lastIndexOf(r);
    return {
      id: String(r),
      order: i,
      gap: passed.has(r) ? 0 : 1,
      last: mine.length ? localDayOf(mine[mine.length - 1].at) : '',
      week: new Set(mine.filter((t) => Date.parse(t.at) >= weekFrom).map((t) => localDayOf(t.at))).size,
      ready: true,
      ...(lastToday >= 0 ? { today: true, since: todays.length - 1 - lastToday } : {}),
    };
  });
  const id = nextVisit(cands, '', day);
  return id === null ? pool[0] : Number(id);
}

/**
 * SPEC-VOICE-2 §4.4: the voice course's source. A cell per open level (`voiceLevelUnlocked` on `voiceDone` and the kept-
 * open levels, §4.3.1), key `vocal:<ref>`, axis `voiceAxisOf(ref)`, root −1; a placed level not passed is `placed`; the
 * state from `vocal.passed`, the sticky passes and the takes; every level through `canOffer({ kind: 'vocal', ref })`
 * with the voice learner (§4.4: tier `voiceTierOf`, area `voiceAxisOf`, one ceiling for the course). null without a
 * microphone (§4.4: nothing measurable; the plan says "not measured without a microphone").
 */
export function vocalSource(c: Ctx): DaSource | null {
  const v = c.voice;
  if (!v?.mic) return null;
  const p = { vocal: v.vocal, axisRows: v.axisRows } as Pick<Progress, 'axisRows' | 'vocal'>;
  const legacy = legacyStarts(c.s);
  const sticky = voiceStickyRefs(p.axisRows);
  const kept = voiceKeptOpen(p, legacy);
  const practised = voicePractised(p);
  const passed = new Set<number>([...(v.vocal?.passed ?? []), ...sticky]);
  const now = Date.parse(`${c.day}T12:00:00Z`);
  const src = sourcesFromRows({ rows: p.axisRows, items: c.items, vocalPassed: v.vocal?.passed ?? [], vocalTakes: v.vocal?.takes ?? [], improvGated: false, deviceId: 'this', now: new Date(now) });
  const view = courseView('voice', src);
  const rows = view.areas;
  const areaTier: Record<string, number | null> = {};
  for (const r of rows) areaTier[r.area] = r.level;
  // the ceiling (§4.4, the instruments' rule: one value for the course): the measured course level; else a prior tier
  // from the placed tiers or the self-report, as priorTier (a placed voice family counts as a tested start: T2)
  const report = (c.s.courseStart as Record<string, { report?: string } | undefined> | undefined)?.voice?.report;
  const placedAll = VOICE_FAMILIES.map((f) => voicePlaced(f.id, p.axisRows, legacy));
  const prior = Math.max(report === 'well' ? 4 : report === 'bit' ? 2 : 0, ...rows.map((r) => r.placed ?? 0), placedAll.some((s) => s.size > 0) ? 2 : 0);
  const ceiling = view.level.level ?? prior;
  const areas: OfferLearner['areas'] = {};
  for (const r of rows) areas[r.area] = { level: r.level, placed: r.placed, ceiling };
  const learner: OfferLearner = {
    course: 'voice',
    areas,
    items: c.items,
    ticked: new Set(),
    available: () => true,
    memo: new Map(),
    tierOf: (it: OfferItem) => (it.kind === 'vocal' ? voiceTierOf(`vocal:${it.ref}`) : 0),
    areaOf: (it: OfferItem) => (it.kind === 'vocal' ? (voiceAxisOf(it.ref) ?? '') : ''),
  };
  const ctx = (selector: string, mode: OfferCtx['mode'] = 'plan'): OfferCtx => ({ selector, mode, course: 'voice', day: c.day });
  // the last take of each level (its "last"), and a passed Repertoire song's review date (REP_REVIEW_DAYS after it)
  const lastTake = new Map<number, string>();
  for (const t of v.vocal?.takes ?? []) if (t.level && (lastTake.get(t.level) ?? '') < t.at) lastTake.set(t.level, t.at);
  const cands0: CandCell[] = [];
  VOICE_FAMILIES.forEach((f, fi) => {
    const done = voiceDone(f.id, p, legacy, sticky);
    const placed = placedAll[fi];
    f.refs.forEach((ref, i) => {
      if (!vocalLevelByRef(ref) || !voiceLevelUnlocked(f, ref, done, kept)) return;
      const axis = voiceAxisOf(ref) ?? '';
      const s: 0 | 1 | 2 = passed.has(ref) ? 2 : practised.has(ref) ? 1 : 0;
      const last = lastTake.get(ref) ?? '';
      const due = s === 2 && axis === 'repertoire' && last ? localDayOf(Date.parse(last) + REP_REVIEW_DAYS * DAY_MS) : undefined;
      const closedDue = !!due && due <= c.day;
      const ok = canOffer({ kind: 'vocal', ref }, learner, s > 0 ? { ...ctx('da.coverage', 'retained'), e4: closedDue ? 'due-closed' : 'entered' } : ctx('da.coverage')).ok;
      cands0.push({ ...(placed.has(ref) && s < 2 ? { placed: true } : {}), key: `vocal:${ref}`, tier: voiceTierOf(`vocal:${ref}`), axis, fam: f.id, rung: `vocal:${ref}`, root: -1, group: 'major', i, offered: ok && axis !== '', s, share: 0, last, minutes: VOCAL_LEVEL_MINUTES, ...(due ? { due } : {}) });
    });
  });
  const cands = steppedCells(cands0, planStepsOf(c), (k) => cands0.findIndex((x) => x.key === k));
  const open = (axis: string) => cands.filter((x) => x.axis === axis && x.offered && !x.cool && x.s < 2);
  const dueSongs = () => cands.filter((x) => x.axis === 'repertoire' && x.offered && x.s === 2 && !!x.due && x.due <= c.day);
  const hostOf = (axis: string): AxisHost => daHostOf('voice', axis);
  const games = (axis: string) => Object.keys(VOICE_GAME_AXIS).filter((g) => VOICE_GAME_AXIS[g] === axis && canOffer({ kind: 'game', game: g, stage: 1 }, plainLearner('voice'), ctx('workout.game')).ok);
  const dayNo = Math.floor(now / DAY_MS);
  return {
    course: 'voice',
    areaTiers: () => areaTier,
    candidates: () => cands,
    hostOf,
    // matrix / sight / improv: an open, offered level not passed (Improvisation is open: the app's improvGated is false);
    // repertoire: a passed song due for review
    coverable: (axis, host) => (host === 'repertoire' ? dueSongs().length > 0 : open(axis).length > 0),
    learner: () => learner,
    warmAxis: ['range'],
    segmentTarget: (axis, m, pick) => {
      const host = hostOf(axis);
      if (host === 'repertoire') {
        const ks = dueSongs().map((x) => x.key);
        return ks.length ? { target: { kind: 'vocal', axis, refs: ks.map(refOfKey) }, picked: ks } : null;
      }
      if (host === 'sight') {
        // §4.4: the lowest open level (by its path rating, then the teaching order) not used by another block
        const ks = pick(axis, Infinity);
        const rating = (k: string) => voicePathRating(k) ?? Infinity;
        const low = [...ks].sort((a, b) => rating(a) - rating(b) || ks.indexOf(a) - ks.indexOf(b))[0];
        return low ? { target: { kind: 'vocal', axis, refs: [refOfKey(low)] }, picked: [low] } : null;
      }
      const ks = pick(axis, m);
      return ks.length ? { target: { kind: 'vocal', axis, refs: ks.map(refOfKey) }, picked: ks } : null;
    },
    warmTarget: (ks) => ({ kind: 'vocal', axis: 'range', ...(ks.length ? { refs: ks.map(refOfKey) } : {}), warm: true }),
    input: () => v.mic,
    week: null,
    doses: () => ({ time: [], touch: [] }),
    floorOf: (axis, T) => (axis === 'range' ? Math.max(3, vocalWarmOf(T) + 1) : undefined),
    vocalWarm: true,
    gameFor: (axis) => {
      const gs = games(axis);
      return gs.length ? gs[dayNo % gs.length] : null;
    },
  };
}

/** SPEC-VOICE-2 §4.4: the plan over a course's source (the code of `daPlan` before §4.4, reading only the source). */
function planOf(c: Ctx, src: DaSource): DaPlan | null {
  // SPEC-WORKOUT-SUBAREA §9.2: a course without a track table plans its chosen preset row (its presets and shares)
  const row = pickOne(c.course) ? tracksOf(c.s, c.course).tracks[0] : undefined;
  const pace = paceOf(c.s.pace, c.course, { dailyMinutes: c.s.dailyMinutes, practiceDays: c.s.practiceDays }, row);
  const T = Math.max(5, Math.min(180, Math.round(c.T)));
  const cands = src.candidates();
  const areaTier = src.areaTiers();
  const week = src.week;
  // the coach's accepted tilt for this week (owner 2026-12-11): moves share between Technique and Improvisation, then
  // expires with its week (daTiltOf → aiTilt.activeTilt)
  // SPEC-MULTI-TRACK §3.1: with two or more tracks one leads the session and takes ~70 % of the V and O minutes
  // (SPEC-WORKOUT-PICKER §12.1: all of them when the learner chose that one track for today)
  const tracks = hasTracks(c.course) || row ? tracksOf(c.s, c.course).tracks : [];
  const lead = tracks.length > 1 ? leadTrackOf({ course: c.course, tracks, session: c.day, state: c.s.trackLead?.[c.course], ledger: c.ledger }) : null;
  // SPEC-WORKOUT-SUBAREA §3 item 2: the area shares per track (a course without a track table is one track)
  const axes = axesOf(c.course, tracks, (id) => src.hostOf(id), lead ? sessionTrackWeights(tracks, lead) : undefined);
  const tw = daTiltOf(c.s.aiTilt, c.day);
  const tp = daTiltPlan(axes.filter((a) => !a.dose), tw.tilt, tw.reason);
  // the level-gap term (owner 2026-12-17 late): one share per area, behind the learner's other areas (variation/rank.ts)
  const lag = areaGapShares(axes, areaTier);
  const log = c.cover ?? loadCover();
  // DA §11.2 (v12): one week start everywhere — the streak's dated week start (absent: Monday, as before)
  const ws = weekStartOn(c.s.weekStartLog, c.day, c.s.weekStart);
  // SPEC-WORKOUT-SUBAREA §4.3: the weekly count counts sessions (two a day count twice; under 2 h apart is one)
  const wc = sessionCover(log, c.course, c.day, pace.sessions, c.now, ws);
  const count = weeklyCountOf(c.course, pace, row);
  const quota = doseQuota(c.course, pace.sessions, pace.minutes, weekIndexOf(c.day, ws), row);
  const owed = dosesOwed(log, c.course, c.day, quota, ws);
  const { time: timeLv, touch: touchLv } = src.doses(owed);
  const concept = coursePathMode(c.s, c.course) === 'guide' ? conceptStepOf(c.view, skippedSteps([], c.s.conceptSkips)) : null;
  const alloc = allocate({
    T,
    axes: axes.filter((a) => !a.dose).map((a) => ({ id: a.id, share: a.share, floor: src.floorOf?.(a.id, T) ?? a.floor, coverable: src.coverable(a.id, a.host), gap: lag[a.id] ?? 0, weekDone: wc.done[a.id] ?? 0, sessionsSince: wc.since[a.id] ?? 14 })),
    weeklyCount: count,
    sessionsLeft: wc.left,
    reviewsDue: c.reviewsDue,
    concept: !!concept,
    doses: { time: timeLv.length > 0, touch: touchLv.length > 0, reserved: quota.cls !== 'daily' },
    warmRotation: src.warmAxis,
    tilt: tp ? { gain: tp.gain, give: tp.give, frac: tp.frac } : null,
    ...(src.vocalWarm ? { vocalWarm: true } : {}),
  });
  const side = ['improv', 'repertoire'];
  const order = sessionOrder(alloc, { side, gap: lag, share: Object.fromEntries(axes.map((a) => [a.id, a.share])) });
  // 0.151.1: every block picks only items homed in its own area (cellAxis: the area map); no exercise or family appears in two
  // blocks; an area with nothing allowed drops its block and gives its minutes to the next lagging area
  type Planned = { id: string; target: BlockTarget; minutes: number; axis?: string };
  const plan: Planned[] = [];
  const usedFam = new Set<string>();
  const usedRung = new Set<string>();
  /** The materials the session's blocks hold (one exercise in one key is one cell: CandCell.mat). */
  const usedMat = new Set<string>();
  const famOf = (k: string) => cands.find((x) => x.key === k)?.fam ?? '';
  // SPEC-LEVEL-TEST-ADAPTIVE §6.6: the session's quick confirmation takes, at most confirmCap(T) over all its blocks
  let confirmLeft = confirmCap(T);
  const pickOf = (axis: string, minutes: number, confirmMax: number): string[] => pickCells(cands.filter((x) => !usedRung.has(x.rung) && !usedFam.has(x.fam ?? '') && !usedMat.has(x.mat ?? '')), axis, minutes, { weekRoot: week?.root ?? null, weekGroup: week?.group ?? 'major', day: c.day, ...(src.subGap ? { subGap: src.subGap } : {}), ...(src.unitLevels ? { unitLevels: src.unitLevels } : {}), ...(src.roundFocus ? { roundFocus: src.roundFocus } : {}), ...(c.pieceLinks?.length ? { pieceLinks: c.pieceLinks } : {}), confirmMax });
  const pick = (axis: string, minutes: number): string[] => {
    const ks = pickOf(axis, minutes, confirmLeft);
    confirmLeft -= ks.filter((k) => (cands.find((x) => x.key === k)?.confirm ?? 0) > 0).length;
    return ks;
  };
  const claim = (ks: string[]) => {
    for (const k of ks) {
      const x = cands.find((y) => y.key === k);
      if (x) usedRung.add(x.rung);
      if (x?.mat) usedMat.add(x.mat);
    }
    for (const k of ks) usedFam.add(famOf(k));
  };
  let carry = 0;
  let warmLine: { axis: string; minutes: number } | null = null;
  let gameDone = false;
  for (const line of order) {
    if (line.kind === 'warm') {
      warmLine = { axis: line.axis!, minutes: line.minutes };
      continue;
    }
    if (line.kind === 'review') plan.push({ id: 'da-review', target: { kind: 'warmup' }, minutes: line.minutes });
    else if (line.kind === 'dose-time') plan.push({ id: 'da-time', target: { kind: 'family', family: DOSE_FAMILY.time, levels: timeLv, axis: 'time' }, minutes: line.minutes });
    else if (line.kind === 'dose-touch') plan.push({ id: 'da-touch', target: { kind: 'family', family: DOSE_FAMILY.touch, levels: touchLv, axis: 'touch' }, minutes: line.minutes });
    else if (line.kind === 'concept') plan.push({ id: 'da-concept', target: { kind: 'path', gated: true }, minutes: line.minutes });
    else {
      const ax = axes.find((a) => a.id === line.axis);
      if (!ax) continue;
      const m = line.minutes + carry;
      carry = 0;
      // DA rule 8 (Ear / Voice only; gameBlockMinutes is 0 on instruments): one game block a day hosts part of a
      // segment of its axis, beside a non-game part that feeds the area by count; the levels are picked for that part
      const g0 = src.gameFor && !gameDone ? gameBlockMinutes(c.course, T, m) : 0;
      const game = g0 > 0 ? src.gameFor!(ax.id) : null;
      const g = game ? g0 : 0;
      const seg = src.segmentTarget(ax.id, m - g, pick);
      if (!seg) {
        carry = m; // nothing homed here is allowed today: the minutes go to the next lagging area
        continue;
      }
      claim(seg.picked);
      if (game) {
        gameDone = true;
        plan.push({ id: `da-${ax.id}`, target: seg.target, minutes: m - g, axis: ax.id });
        plan.push({ id: 'da-game', target: { kind: 'game', game }, minutes: g });
      } else if (seg.then) {
        plan.push({ id: `da-${ax.id}`, target: seg.target, minutes: m - seg.then.minutes, axis: ax.id });
        plan.push({ id: `da-${ax.id}-studio`, target: seg.then.target, minutes: seg.then.minutes, axis: ax.id });
      } else plan.push({ id: `da-${ax.id}`, target: seg.target, minutes: m, axis: ax.id });
    }
  }
  // the warm-up block: voice only (DA rule 1; SPEC-WARMUP Q4: the vocal warm-up is vocal-health content, not a tempo rule) —
  // an exercise of its area that no other block plays, else its own SOVT exercises. The instruments have none (SPEC-WARMUP:
  // every item's own first take in a new session is its warm-up, tempo/warm.ts); a stray warm line's minutes go back
  let warmBlock: Planned | null = null;
  if (warmLine && src.vocalWarm && src.warmTarget) {
    const ks = (src.warmAxis ?? []).map((axis) => pick(axis, 1).slice(0, 1)).find((x) => x.length);
    if (ks?.length) claim(ks);
    warmBlock = { id: 'da-warm', target: src.warmTarget(ks ?? []), minutes: warmLine.minutes };
  } else if (warmLine) carry += warmLine.minutes;
  // owner 2026-12-23: a block whose planned cells are played with time left goes on to ANOTHER exercise, never the last one
  // again: its reserve — the block's own minutes' worth of cells of the same area at the learner's level (the same selection,
  // by need, nothing the session already holds), then of another area due today — claimed here so no two blocks share one
  for (const p of plan) {
    const t = p.target;
    if (t.kind !== 'rung' || !t.cells?.length || t.back || !p.axis) continue;
    const got: string[] = [];
    let left = Math.max(2, p.minutes);
    const from = (axis: string) => {
      // (one exercise in seven keys is one exercise: each stands here once, in its first key; the claim closes the others)
      while (left > 0) {
        const ks = pickOf(axis, left, 0);
        claim(ks);
        const rungs = new Set<string>();
        for (const k of ks) {
          const x = cands.find((y) => y.key === k);
          if (!x || rungs.has(x.rung)) continue;
          rungs.add(x.rung);
          got.push(k);
          left -= x.minutes ?? 1;
        }
        if (!rungs.size) return;
      }
    };
    from(p.axis);
    for (const o of plan.filter((q) => q !== p && q.target.kind === 'rung' && !!q.axis && q.axis !== p.axis).sort((a, b) => (lag[b.axis!] ?? 0) - (lag[a.axis!] ?? 0))) from(o.axis!);
    if (got.length) p.target = { ...t, reserve: got, ...formsOf([...t.cells, ...got], cands) };
  }
  // leftover minutes (a last empty area, an unused warm-up): to the most lagging planned segment, else the largest block
  if (carry > 0 && plan.length) {
    const segs = plan.filter((p) => p.axis);
    const to = segs.sort((a, b) => (lag[b.axis!] ?? 0) - (lag[a.axis!] ?? 0))[0] ?? plan.reduce((bi, p) => (p.minutes > bi.minutes ? p : bi), plan[0]);
    to.minutes += carry;
  }
  // SKILLS-FIX §1.4: the round goes after the warm-up and before the review (the review's due items may be round items)
  let roundBlock: Planned | null = null;
  if (c.round) {
    // (no warm-up block's material to keep out of the round any more: SPEC-WARMUP)
    const r = c.round(new Set<string>());
    if (r && plan.length) {
      roundBlock = { id: 'da-round', target: { kind: 'round', area: r.area, t: r.t }, minutes: r.minutes };
      const big = plan.reduce((bi, p) => (p.minutes > bi.minutes ? p : bi), plan[0]);
      big.minutes = Math.max(1, big.minutes - r.minutes);
    }
  }
  const blocks: Block[] = [];
  for (const p of [...(warmBlock ? [warmBlock] : []), ...(roundBlock ? [roundBlock] : []), ...plan]) {
    if (p.minutes < 1) continue;
    let k = p.id;
    for (let n = 2; blocks.some((b) => b.id === k); n++) k = `${p.id}-${n}`;
    blocks.push({ id: k, target: p.target, minutes: Math.max(2, Math.round(p.minutes)) });
  }
  // whole minutes always sum to T
  const sum = blocks.reduce((n, b) => n + b.minutes, 0);
  if (blocks.length && sum !== T) {
    const big = blocks.reduce((bi, b, i) => (b.minutes > blocks[bi].minutes ? i : bi), 0);
    blocks[big] = { ...blocks[big], minutes: Math.max(2, blocks[big].minutes + (T - sum)) };
  }
  if (!blocks.length) return null;
  const segAxes = plan.filter((p) => p.axis).map((p) => p.axis!);
  const rc = c.back ? src.returnChecks?.() : undefined;
  const rungBlock = (id: string, cs: MatrixCell[], minutes: number, o: { axis?: string; back?: true; again?: true }): Block | null => (cs.length ? { id, target: { kind: 'rung', rung: cs[0].rung, group: cs[0].group, cells: cs.map(cellKey), ...o }, minutes } : null);
  return { ...(rc ? { back: { easy: rungBlock('da-easy', rc.easy, T, { axis: rc.axis, again: true }), checks: rungBlock('da-return', rc.cells, rc.takes, { back: true }) } } : {}), blocks, pace, axes: segAxes, waiting: alloc.waiting, below: belowMinimum(c.course, pace, row), minimum: recommendedMinimum(c.course, row), noInput: !src.input(), ...(tp ? { tilt: { ...tp.tilt, minutes: alloc.tilted ?? 0 } } : {}), dose: { quota, on: src.doseOn?.() ?? { time: false, touch: false } }, weekStart: ws, ...(lead ? { lead: { track: lead.lead, reason: lead.reason } } : {}), ...(src.unconfirmed ? { confirm: { open: src.unconfirmed, ...confirmWindow(src.unconfirmed, confirmCap(T)) } } : {}), offerPiece: (id: string) => canOffer({ kind: 'tune', ref: `piece:${id}` }, src.learner(), { selector: 'da.piece', mode: 'plan', course: c.course, day: c.day }).ok };
}

/** The sight dose as an offer item: its REAL level (the level sightDrill reads from), so the gate checks that level
 *  (round 15; a generated sight item's seed moves its option, so the level cannot be found from the drill alone). */
export function sightItem(d: Drill, level: { id: string } | null): OfferItem {
  return { kind: 'level', fam: String(d.spec.family), levelId: level?.id ?? levelOfDrill(d)?.id ?? `${d.spec.family}-?`, key: d.spec.key };
}

/** Where the learner stands for a step: his level in the step's own sub-area (or area), and the highest level open to him there. Null:
 *  the step is another area's (a reading step of the Touch family), so not this block's. */
export type StepRoom = (levelId: string) => { level: number; top: number } | null | undefined;
/**
 * The step of a family a dose or a family block works on now. A family's own step number says the order it was written in, not
 * its level: a player placed at Time Level 6 has steps 1 to 5 behind him and step 6 is 5 against 4, past Level 8 (reviewer 2,
 * 2026-12-24: it opened his first two workouts). So with `room` the choice reads each step's content level against the
 * learner's: only the steps open to him, less what the test placed and what is done; one in progress first, then the one at
 * his level, one above, then the nearest below. Null: the family has nothing for him yet. Without `room` (no levels known):
 * the family's current step by number, as before.
 */
export function familyStepNow(f: FamilyDef, items: Record<string, ItemState>, order: DrillSettings['keyOrder'], start: number | undefined, room?: StepRoom): LevelDef | null {
  if (!room) return currentLevel(f, items, order, start) ?? null;
  const open = f.levels.flatMap((l) => {
    const r = room(l.id);
    const t = contentTier(l.id);
    if (r === null) return [];
    return !r || t === null || t <= r.top ? [{ l, off: r && t !== null ? t - r.level : 0 }] : [];
  });
  if (!open.length) return null;
  const known = testedLevelIds(f.levels, start, techDifficulty);
  const kinds = itemKinds(items);
  const left = open.filter((x) => !known.has(x.l.id) && !levelDone(x.l, items, order));
  const far = (off: number): number => (off < 0 ? 1.5 - off : off);
  const by = (a: (typeof open)[number], b: (typeof open)[number]) => Number(levelPlayed(b.l, kinds)) - Number(levelPlayed(a.l, kinds)) || far(a.off) - far(b.off) || a.l.level - b.l.level;
  if (left.length) return left.sort(by)[0].l;
  // (everything open is behind him: the hardest of it, for review)
  return [...open].sort((a, b) => b.off - a.off || b.l.level - a.l.level)[0].l;
}
/**
 * A dose's levels (DA §4.2 rule 6): the family's steps up to the one it works on now (familyStepNow, always the last), each
 * through the gate; with `room` none is above what is open to the learner.
 */
export function doseLevelsOf(fams: FamilyDef[], fam: string, items: Record<string, ItemState>, order: DrillSettings['keyOrder'], starts: Partial<Record<string, number>> | undefined, learner: OfferLearner, course: CourseId, day: string, room?: StepRoom): string[] {
  const f = fams.find((x) => x.id === fam);
  if (!f) return [];
  const cur = familyStepNow(f, items, order, starts?.[f.id], room);
  if (!cur) return [];
  const curTier = contentTier(cur.id) ?? 0;
  // owner 2026-12-22: an untouched level wholly below its sub-area's placement is not part of the dose (`hidden`, the one floor)
  const kinds = learner.hidden ? itemKinds(items) : null;
  // (of its own level only the steps written before it: the ones after are still ahead)
  const isBefore = (l: LevelDef): boolean => {
    const t = contentTier(l.id) ?? 0;
    return room!(l.id) !== null && t <= (room!(l.id)?.top ?? Infinity) && (t < curTier || (t === curTier && l.level < cur.level));
  };
  const before = room ? f.levels.filter(isBefore) : f.levels.slice(0, f.levels.indexOf(cur));
  const upTo = [...before, cur].filter((l) => l === cur || !learner.hidden?.(`tech:${l.id}`) || levelPlayed(l, kinds!));
  return offerFilter(upTo, (l) => ({ kind: 'level', fam: f.id, levelId: l.id }), learner, { selector: 'da.dose', mode: 'plan', course, day }).map((l) => l.id);
}

/** The areas a run of the new workout practised (≥ 1 minute of active time in a segment), for the week's record. */
export function practisedAxes(r: { blocks: Block[]; used: Record<string, number> }): string[] {
  const out = new Set<string>();
  for (const b of r.blocks) {
    if ((r.used[b.id] ?? 0) < 60000) continue;
    const a = blockAxis(b);
    if (a) out.add(a);
  }
  return [...out];
}
/** The planning units a block's exercises belong to (a piano sub-area, else the block's area): what "How was it?" can move. */
export function blockUnits(b: Block): string[] {
  const t = b.target;
  if (t.kind === 'rung' && t.cells?.length) return [...new Set(t.cells.map((k) => k.split(':').slice(2).join(':')).map((r) => subOf(r.slice(r.indexOf(':') + 1)) ?? t.axis ?? '').filter(Boolean))];
  const a = blockAxis(b);
  return a && a !== 'warm' && a !== 'repertoire' && !a.startsWith('dose-') ? [a] : [];
}
/** The week's record mark a block of the new workout feeds (an area, 'dose-time' / 'dose-touch', 'warm'), or null. */
export function blockAxis(b: Block): string | null {
  const t = b.target;
  if (t.kind === 'rung' && t.axis) return t.axis;
  if (t.kind === 'topic' && t.axis) return t.axis;
  if (t.kind === 'family' && t.axis) return t.axis === 'time' ? 'dose-time' : t.axis === 'touch' ? 'dose-touch' : t.axis;
  if (t.kind === 'improv') return t.mode === 'repertoire' ? 'repertoire' : 'improv';
  if (t.kind === 'rubato' && t.cells?.length) return 'warm';
  // voice (SPEC-VOICE-2 §4.4): the vocal warm-up never counts toward Range's weekly count (DA rule 1)
  if (t.kind === 'vocal' && t.axis) return t.warm ? 'warm' : t.axis;
  return null;
}
