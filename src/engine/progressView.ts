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
// Content tiers: an exercise is a drill level (SM §4.4 `exerciseId`); its tier — and the tier of every pass record of it —
// is the one content-tier table's (contentTier.ts `contentTierOf`, SM §4.1; its derived fallback is the items' tempo
// tier), through `exerciseTier`: one rule for every area (2026-12-09). Voice (SPEC-VOICE-2 §4.3): real levels like the instruments —
// one exercise per built level (`vocal:<ref>`, voiceTier.ts), the sticky `legacy` / `warm` records (voicePasses.ts).
//
// API: `courseAreas(course, src)`, `courseView(course, src)`, `instrumentExercises(course, axis)`.

import { axesOf, axisOfFamily, LEVEL_HOME, type AxisDef } from './axes';
import { axisRankStageA, instrumentAreaLevel, mergePassRecords, type AxisExercise, type AxisPass } from './axisRank';
import { voiceExercises, voicePlayedByArea, voiceWarmPasses, type VoiceTakeLike } from './voicePasses';
import { courseLevel, isCounted, majorityLevel, topOf, type AreaLevel, type CourseHW, type CourseLevelView, type LevelUp } from './progressModel';
import { earAreaLevel, EAR_AREAS, roundOffer, type EarArea, type EarTierEntry as EngineTierEntry, type EarState, type RoundOffer } from './earLevel';
import { EAR_TIER, roundEligible } from '../content/earTier';
import { stageAPasses, warmEvidenceOf, type AxisStore, type EarRoundStore, type EarTrialStore, type LevelUpLog } from './progressSources';
import { DEFAULT_DRILL_SETTINGS, type Drill, type FamilyId, type ItemState } from './drills/types';
import { familyById, itemTargetBpm, levelDrills, levelKeys } from './drills/plan';
import { itemTier } from './drills/tiers';
import { contentTier } from './contentTier';
import { itemPass, PASS_SHARE } from './drills/ladder';
import type { CourseId } from './courses';
import { READ_FAMILIES } from './drills/channel';
import { pieceInstOfCourse, repAreaInputs, type RepPieceLike } from './repertoireArea';
import { mergeRepPasses } from './axisRank';
import { freshCount, freshReadingAttempts, readingPassRecords, type ReadingAttempt } from './measure/readingRank';
import { promote, readingTries, readyAtOf, type PromotionOut, type RoundTry } from './promotion';
import { localDayOf } from './localDay';
import type { AxisRankCore } from './axisRank';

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
  /** The stored pieces (piece coach plans): the Repertoire area's evidence (SPEC-REPERTOIRE-READING §2.6). */
  pieces?: readonly RepPieceLike[] | null;
  /** This device's id (Ear rounds are device-bound). */
  deviceId?: string;
  now?: number;
}

/** One row plus what the row screens need beyond `AreaLevel`. */
export interface AreaRow extends AreaLevel {
  def: AxisDef;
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
  persist?: { rankHW: number | null; passes: AxisPass[] };
  /** Instruments: played items clean at their target on one day only, not passed yet: one clean take on another day
   *  passes them (owner 2026-12-08: an empty map after hundreds of clean takes must say this). */
  waiting?: number;
  /** Sight-reading (SPEC-REPERTOIRE-READING §6): the fresh first-contact attempts so far, their days, and what the
   *  READING_PASS test needs (8 on 3 days) — "Reading new music: 5 so far". */
  fresh?: { n: number; days: number; need: number; needDays: number };
  /** Repertoire (§2.7, §6): the pieces by state — learning, learned (incl. kept), refresh due — and the learning piece
   *  furthest on (its reached clean tempo share). */
  rep?: { learning: number; learned: number; kept: number; refresh: number; bestLearning: { key: string; u: number } | null };
  /** §4.2 a ready tier waiting for its promotion round: a performance run (Repertoire) or 4 unseen excerpts (Reading);
   *  `retryIn` = days of practice still needed after a failed round (0 / null = it counts now). */
  round?: { tier: number; kind: 'performance' | 'reading'; retryIn: number | null };
  /** Instruments, an area of ≥ 2 families: each family's progress (a sub-area: Technique → scales, arpeggios, …) from the
   *  same rank engine (axisRankStageA over the family's exercises and passes; display only, never stored). */
  subs?: SubAreaRow[];
}

/** One sub-area of an instrument area (a family of it), ranked by the same engine as its area. */
export interface SubAreaRow {
  family: string;
  status: 'not-started' | 'started' | 'ranked';
  level: number | null;
  bar: AxisRankCore['bar'];
  /** Exercises played / passed in it; played items clean at their target on one day only (a second day passes them). */
  played: number;
  passed: number;
  waiting: number;
}

// ---------------------------------------------------------------------------------------------------------------------
// Instrument exercises (one per drill level; memoised: catalogue content never changes at run time)

interface ExerciseInfo {
  ex: AxisExercise;
  family: string;
}
const LEVEL_EX = new Map<string, ExerciseInfo[]>();

/**
 * The tier of an exercise (a drill level) and of every pass record of it: the content-tier table's (SM §4.1), else the
 * highest tempo tier of its items. One rule for the exercise list and the passes (2026-12-09): before it, the list took
 * the items' highest note-rate tier and each pass its own item's, so a level's passes sat below its exercise (Time:
 * k-rhythm-1's 8ths item passed at T3 while the exercise sat at T7, its 16ths at ♩90) and the note-rate scale ran
 * against the Time levels' order (k-rhythm-1 T7 … k-rhythm-5 T0): no learner reached Time Level 3.
 */
const EX_TIER = new Map<string, number>();
export function exerciseTier(levelId: string, drills: readonly Drill[]): number {
  let t = EX_TIER.get(levelId);
  if (t === undefined) {
    t = contentTier(levelId) ?? (drills.length ? Math.max(...drills.map(itemTier)) : 0);
    EX_TIER.set(levelId, t);
  }
  return t;
}

/** A family's exercises: one per level, its tier `exerciseTier`, its key count from the level's key list. Never all 12
 *  keys: that generated ~2 000 drills per course on every Progress open. */
function familyExercises(family: string): ExerciseInfo[] {
  let out = LEVEL_EX.get(family);
  if (out) return out;
  out = [];
  for (const lv of familyById(family as FamilyId)?.levels ?? []) {
    const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
    if (!keys.length) continue;
    const drills = levelDrills({ ...lv, keys: [keys[0]] }, DEFAULT_DRILL_SETTINGS.keyOrder);
    if (!drills.length) continue;
    const ks = [...new Set(keys.map((k) => ((k % 12) + 12) % 12))];
    out.push({ ex: { id: lv.id, available: true, tier: exerciseTier(lv.id, drills), keys: ks.length > 1 ? ks.length : 0, keySet: ks.length > 1 ? ks : undefined }, family });
  }
  LEVEL_EX.set(family, out);
  return out;
}

/** A played item's level and drill: the family's levels generated in the item's key only (memoised per family and key). */
const ITEM_HOME = new Map<string, { levelId: string; drill: Drill }>();
const SCANNED = new Set<string>();
function itemHome(st: ItemState): { levelId: string; drill: Drill } | null {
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

/** The exercises of an axis: its families' levels, with LEVEL_HOME moves in and out (SM §3.6). */
export function instrumentExercises(course: CourseId, axis: AxisDef): AxisExercise[] {
  const fams = new Set(axis.families);
  for (const [lv, home] of Object.entries(LEVEL_HOME)) if (fams.has(home) && !lv.startsWith('vocal:')) fams.add(lv.replace(/-\d+$/, ''));
  const out: AxisExercise[] = [];
  for (const f of fams) for (const e of familyExercises(f)) if (axisOfFamily(course, f, e.ex.id) === axis.id) out.push(e.ex);
  return out;
}

function instrumentRows(course: CourseId, src: ProgressSources): AreaRow[] {
  const items = src.items ?? {};
  const top = topOf(course);
  const playedItems = Object.values(items).filter((st) => st && st.takes > 0);
  // played items by axis (their level's LEVEL_HOME move included)
  const byAxis = new Map<string, { st: ItemState; levelId: string; drill: Drill }[]>();
  for (const st of playedItems) {
    const home = itemHome(st);
    const ax = home ? axisOfFamily(course, String(st.family), home.levelId) : axisOfFamily(course, String(st.family));
    if (!ax) continue;
    if (!byAxis.has(ax)) byAxis.set(ax, []);
    if (home) byAxis.get(ax)!.push({ st, ...home });
  }
  return axesOf(course).map((axis): AreaRow => {
    if (axis.id === 'reading') return readingRow(course, axis, items, src, !!byAxis.get(axis.id));
    if (axis.repertoire && pieceInstOfCourse(course)) return repertoireRow(course, axis, src);
    const mine = byAxis.get(axis.id);
    const started = !!mine;
    const homes = new Map((mine ?? []).map((m) => [m.st.itemId, m]));
    const passes = stageAPasses(Object.fromEntries((mine ?? []).map((m) => [m.st.itemId, m.st])), (st) => {
      const m = homes.get(st.itemId);
      if (!m) return null;
      const d = m.drill;
      const k = d.tonic ? d.tonic.key : d.spec.key;
      // the pass carries its exercise's tier (exerciseTier, the same entry the exercise list holds)
      const tier = familyExercises(String(st.family)).find((e) => e.ex.id === m.levelId)?.ex.tier ?? exerciseTier(m.levelId, [d]);
      return { exerciseId: m.levelId, tier, key: ((k % 12) + 12) % 12, startBpm: d.startBpm, targetBpm: itemTargetBpm(d) };
    });
    const stored = src.axis ?? null;
    const storedPasses = stored?.passes(course, axis.id) ?? [];
    // the axis's whole exercise list only when something can rank on it (the breadth rule needs |E(t)|); a started axis
    // with no pass shows "started" and no bar (never "0 of N")
    const exs = !axis.repertoire && (passes.length || storedPasses.length) ? instrumentExercises(course, axis) : [];
    const placed = stored?.placedTier(course, axis.id) ?? null;
    const core = axisRankStageA({ exercises: exs, passes: [...passes, ...storedPasses], rankHW: stored?.rankHW(course, axis.id) ?? null, placedTier: placed, courseTop: top, started, barHW: stored?.barHW(course, axis.id) ?? null });
    const counted = !axis.repertoire && !(axis.id === 'improv' && axis.gated && src.improvGated);
    const { row } = instrumentAreaLevel(course, axis.id, core, stored?.shownHW(course, axis.id) ?? null, top, null, counted);
    const playedEx = new Set((mine ?? []).map((m) => m.levelId));
    const waiting = waitingOf(mine ?? []);
    const subs = axis.repertoire ? undefined : subAreaRows(course, axis, mine ?? [], [...passes, ...storedPasses], top);
    return { ...row, status: axis.repertoire ? 'not-measured' : row.status, def: axis, played: playedEx.size, passed: new Set(passes.map((p) => p.exerciseId)).size, ear: null, interim: false, persist: { rankHW: core.rankHW, passes }, waiting, ...(subs ? { subs } : {}) };
  });
}

/** Played items clean at their target on one day only, not passed yet (one clean take on another day passes them). */
const waitingOf = (xs: readonly { st: ItemState; drill: Drill }[]): number =>
  xs.filter((m) => {
    const tgt = itemTargetBpm(m.drill);
    if (itemPass(m.st, m.drill.startBpm, tgt).target) return false;
    return (m.st.passLog ?? []).some((x) => x.bpm >= PASS_SHARE * tgt - 1e-9);
  }).length;

/**
 * The sub-areas of an instrument area (its families, in the axis's order): each ranked by axisRankStageA over the family's
 * exercises on this axis and the area's passes of them — the same engine and tier rule as the area row. Unplayed
 * families stay `not-started` (no catalogue scan for them). Undefined for an area of one family (the area says it all).
 */
function subAreaRows(course: CourseId, axis: AxisDef, mine: readonly { st: ItemState; levelId: string; drill: Drill }[], passes: readonly AxisPass[], top: number): SubAreaRow[] | undefined {
  if (axis.families.length < 2) return undefined;
  return axis.families.map((f): SubAreaRow => {
    const my = mine.filter((m) => String(m.st.family) === f);
    if (!my.length) return { family: f, status: 'not-started', level: null, bar: null, played: 0, passed: 0, waiting: 0 };
    const exs = familyExercises(f)
      .filter((e) => axisOfFamily(course, f, e.ex.id) === axis.id)
      .map((e) => e.ex);
    const ids = new Set(exs.map((e) => e.id));
    const ps = passes.filter((p) => ids.has(p.exerciseId));
    const core = axisRankStageA({ exercises: ps.length ? exs : [], passes: [...ps], rankHW: null, placedTier: null, courseTop: top, started: true });
    return { family: f, status: core.rank !== null ? 'ranked' : 'started', level: core.rank, bar: core.bar, played: new Set(my.map((m) => m.levelId)).size, passed: new Set(ps.map((p) => p.exerciseId)).size, waiting: waitingOf(my) };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Sight-reading (SPEC-REPERTOIRE-READING §3.3, W1): the same engine, fed ONLY by fresh first-contact attempts
// (measure/readingRank.ts); the exercises are the axis's reading levels under the `read:` record prefix, so the item
// tempo passes stored before (plain level ids) stop feeding the rank while the stored high-water stays (§5 migration).

/** The `read:` record prefix of the Sight-reading axis's exercises and sticky passes. */
export const READ_PREFIX = 'read:';

/** The reading level of a (possibly salted) reading item: the family's first level holding a spec of its kind and hands. */
const READ_LEVEL = new Map<string, string | null>();
function readLevelId(family: string, itemId: string): string | null {
  const [, kind, , hands] = itemId.split(':');
  const tag = `${family}|${kind}|${hands}`;
  if (READ_LEVEL.has(tag)) return READ_LEVEL.get(tag)!;
  const lvs = familyById(family as FamilyId)?.levels ?? [];
  const hit = lvs.find((lv) => lv.specs.some((s) => s.kind === kind && s.hands === hands)) ?? lvs.find((lv) => lv.specs.some((s) => s.kind === kind));
  READ_LEVEL.set(tag, hit?.id ?? null);
  return hit?.id ?? null;
}

/** The fresh reading attempts of a course's Sight-reading axis (its families, LEVEL_HOME moves included). */
export function readingAttemptsOf(course: CourseId, items: Record<string, ItemState>): ReadingAttempt[] {
  const axis = axesOf(course).find((a) => a.id === 'reading');
  if (!axis) return [];
  const fams = new Set(axis.families);
  for (const [lv, home] of Object.entries(LEVEL_HOME)) if (fams.has(home) && !lv.startsWith('vocal:')) fams.add(lv.replace(/-\d+$/, ''));
  return freshReadingAttempts(items, fams);
}

/** The Sight-reading row alone (the one level every reader shows: Settings, the cursor hint, the skill map). */
export function readingArea(course: CourseId, src: ProgressSources): AreaRow | null {
  if (rowsOf(course) !== 'instrument') return courseAreas(course, src).find((a) => a.area === 'reading') ?? null;
  const axis = axesOf(course).find((a) => a.id === 'reading');
  if (!axis) return null;
  const items = src.items ?? {};
  const played = Object.values(items).some((st) => st && st.takes > 0 && axisOfFamily(course, String(st.family)) === 'reading');
  return readingRow(course, axis, items, src, played);
}

function readingRow(course: CourseId, axis: AxisDef, items: Record<string, ItemState>, src: ProgressSources, played: boolean): AreaRow {
  const top = topOf(course);
  // the levels whose takes can be first contact (a reading family); a level moved home here from another family (a
  // rhythm-reading control level) is never read at sight, so it is no exercise of this rank
  const levels = instrumentExercises(course, axis).filter((e) => READ_FAMILIES.has(e.id.replace(/-\d+$/, '')));
  const byLevel = new Map(levels.map((e) => [e.id, e]));
  const attempts = readingAttemptsOf(course, items);
  const passes = readingPassRecords(attempts, (a) => {
    const id = readLevelId(a.family, a.itemId);
    const e = id ? byLevel.get(id) : undefined;
    return e && id ? { levelId: READ_PREFIX + id, tier: e.tier, keyed: e.keys > 1 } : null;
  });
  const stored = src.axis ?? null;
  // only fresh-attempt records count; an item-tempo pass stored before (a plain level id) is ignored
  const storedPasses = (stored?.passes(course, axis.id) ?? []).filter((p) => p.exerciseId.startsWith(READ_PREFIX));
  const all = mergePassRecords(storedPasses, passes);
  const exs: AxisExercise[] = all.length ? levels.map((e) => ({ ...e, id: READ_PREFIX + e.id })) : [];
  const started = played || attempts.length > 0;
  const hw = stored?.rankHW(course, axis.id) ?? null;
  const ready = axisRankStageA({ exercises: exs, passes: all, rankHW: hw, placedTier: stored?.placedTier(course, axis.id) ?? null, courseTop: top, started, barHW: stored?.barHW(course, axis.id) ?? null });
  // §4.2 the promotion round: 4 unseen excerpts at ≥ the ready tier in one sitting, ≥ 3 clean
  const tierOfAttempt = (a: ReadingAttempt) => {
    const id = readLevelId(a.family, a.itemId);
    return (id ? byLevel.get(id)?.tier : undefined) ?? -1;
  };
  const tiered = attempts.map((a) => ({ at: a.at, day: a.day, clean: a.clean, tier: tierOfAttempt(a) }));
  const pr = promote({ ready: ready.rank, hw, readyAt: (t) => readyAtOf(all, t), tries: (t, after) => readingTries(tiered, t, after), practiceDays: [...new Set(attempts.map((a) => a.day))] });
  const core = promotedCore(ready, pr);
  const { row } = instrumentAreaLevel(course, axis.id, core, stored?.shownHW(course, axis.id) ?? null, top, null, true);
  const levelsRead = new Set(attempts.map((a) => readLevelId(a.family, a.itemId)).filter(Boolean));
  return { ...row, def: axis, played: levelsRead.size, passed: new Set(all.map((p) => p.exerciseId)).size, ear: null, interim: false, persist: { rankHW: core.rankHW, passes }, waiting: 0, fresh: freshCount(attempts), ...(pr.waiting !== null ? { round: { tier: pr.waiting, kind: 'reading' as const, retryIn: pr.retryIn } } : {}) };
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
  const axis = axesOf(course).find((a) => a.repertoire);
  if (!axis || !pieceInstOfCourse(course)) return null;
  const now = new Date(src.now ?? Date.now()).toISOString();
  const inp = repAreaInputs(course, src.pieces ?? [], now);
  const storedPasses = (src.axis?.passes(course, axis.id) ?? []).filter((p) => p.exerciseId.startsWith('rep:'));
  const passes = mergeRepPasses(storedPasses, inp.passes);
  return { row: repertoireRow(course, axis, src, inp), inp, passes };
}

function repertoireRow(course: CourseId, axis: AxisDef, src: ProgressSources, given?: ReturnType<typeof repAreaInputs>): AreaRow {
  const top = topOf(course);
  const now = new Date(src.now ?? Date.now()).toISOString();
  const inp = given ?? repAreaInputs(course, src.pieces ?? [], now);
  const stored = src.axis ?? null;
  const storedPasses = (stored?.passes(course, axis.id) ?? []).filter((p) => p.exerciseId.startsWith('rep:'));
  const all = mergeRepPasses(storedPasses, inp.passes);
  const started = inp.pieces.some((p) => p.state.bestU > 0 || p.state.tierHW !== null) || all.length > 0;
  const hw = stored?.rankHW(course, axis.id) ?? null;
  const ready = axisRankStageA({ exercises: all.length ? inp.exercises : [], passes: all, rankHW: hw, placedTier: stored?.placedTier(course, axis.id) ?? null, courseTop: top, started, barHW: stored?.barHW(course, axis.id) ?? null, conditions: ['character'], creditDown: true });
  // §4.2 the promotion round: one performance run of a learned piece credited at ≥ the ready tier
  const tries = (t: number, after: number): RoundTry[] =>
    inp.pieces
      .filter((p) => (p.state.tierHW ?? -1) >= t)
      .flatMap((p) => p.perf.map((x) => ({ at: Date.parse(x.at), day: localDayOf(x.at), pass: x.pass })))
      .filter((x) => x.at > after)
      .sort((a, b) => a.at - b.at);
  const pr = promote({ ready: ready.rank, hw, readyAt: (t) => readyAtOf(all, t), tries, practiceDays: inp.days });
  const core = promotedCore(ready, pr);
  const { row } = instrumentAreaLevel(course, axis.id, core, stored?.shownHW(course, axis.id) ?? null, top, null, true);
  const st = inp.pieces.map((p) => p.state);
  const learningPieces = inp.pieces.filter((p) => p.state.state === 'learning' && p.state.bestU > 0).sort((a, b) => b.state.bestU - a.state.bestU);
  const rep = {
    learning: learningPieces.length,
    learned: st.filter((s) => s.state === 'learned' || s.state === 'kept').length,
    kept: st.filter((s) => s.state === 'kept').length,
    refresh: st.filter((s) => s.state === 'refresh').length,
    bestLearning: learningPieces.length ? { key: learningPieces[0].key, u: Math.round(learningPieces[0].state.bestU * 100) / 100 } : null,
  };
  return { ...row, def: axis, played: inp.pieces.filter((p) => p.state.bestU > 0).length, passed: new Set(all.map((p) => p.exerciseId)).size, ear: null, interim: false, persist: { rankHW: core.rankHW, passes: inp.passes }, waiting: 0, rep, ...(pr.waiting !== null ? { round: { tier: pr.waiting, kind: 'performance' as const, retryIn: pr.retryIn } } : {}) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Voice (SPEC-VOICE-2 §4.3): built like `instrumentRows`; the course level is the majority of the 7 areas (6 while
// improvisation is gated). Placed is never a pass (only `placedTier`, hollow).

function voiceRows(src: ProgressSources): AreaRow[] {
  const top = topOf('voice');
  const warm = voiceWarmPasses({ passed: src.vocalPassed ?? [], takes: src.vocalTakes ?? [] });
  const played = voicePlayedByArea(src.vocalTakes);
  const stored = src.axis ?? null;
  return axesOf('voice').map((axis): AreaRow => {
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
    const def = axesOf('ear').find((a) => a.id === area)!;
    const r = earAreaLevel({ table: EAR_TABLE, area, placed: src.axis?.placedTier('ear', area) ?? null, trials: src.earTrials?.trials(area) ?? [], rounds: src.earRounds?.rounds(area) ?? [], summaries: src.earRounds?.summaries() ?? [], shownHW: src.axis?.shownHW('ear', area) ?? null, me: src.deviceId ?? 'this', now });
    const counted = r.row.counted && !(area === 'improv' && src.improvGated);
    return { ...r.row, counted, def, played: 0, passed: 0, ear: { state: r.state, readyTier: r.readyTier, working: r.working }, interim: !live };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// The course

/** Every area of a course, in the axis table's order. */
export function courseAreas(course: CourseId, src: ProgressSources): AreaRow[] {
  const k = rowsOf(course);
  return k === 'ear' ? earRows(src) : k === 'voice' ? voiceRows(src) : instrumentRows(course, src);
}

/** Which row builder a course uses (Ear and voice have their own; every instrument shares one). */
function rowsOf(course: CourseId): 'ear' | 'voice' | 'instrument' {
  return course === 'ear' ? 'ear' : course === 'voice' ? 'voice' : 'instrument';
}

export interface CourseViewModel {
  course: CourseId;
  areas: AreaRow[];
  level: CourseLevelView;
  /** True while the shown course level is derived for display only (no stored `courseHW`): TV pass 2 stores it. */
  derived: boolean;
  /** The course has no level source yet (Ear §3.6, voice before SM 2a): no course level is shown. */
  interim: boolean;
  levelUps: LevelUp[];
}

/**
 * The course card's model (§2.3). With a stored `courseHW` the shown level is it; without one (before TV pass 2) the
 * shown level is the majority over today's rows, display only (never stored, never a level-up: §2.3's high-water rule
 * is the writer's job).
 */
export function courseView(course: CourseId, src: ProgressSources): CourseViewModel {
  const areas = courseAreas(course, src);
  const practised = areas.some((a) => a.status !== 'not-started' && a.status !== 'not-measured') || Object.values(src.items ?? {}).some((st) => st && st.takes > 0);
  const interim = areas.length > 0 && areas.every((a) => a.interim);
  const stored: CourseHW | null = src.axis?.courseHW(course) ?? null;
  const counted = areas.filter((a) => isCounted({ area: a.area, status: a.status, gated: a.area === 'improv' && src.improvGated, course }));
  const hw: CourseHW | null = interim ? null : stored ?? (counted.length ? { l: majorityLevel(counted.map((a) => a.level), undefined, topOf(course)), nLast: counted.length } : null);
  const level = courseLevel(areas, hw, { practised, gatedImprov: src.improvGated, top: topOf(course) });
  return { course, areas, level, derived: !stored && !interim, interim, levelUps: src.levelUps?.levelUps(course) ?? [] };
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
