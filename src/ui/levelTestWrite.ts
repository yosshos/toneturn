// What a finished level test writes (docs/SPEC-LEVEL-TEST.md v2.12 §4.4–§4.7, §5.2, §6.1; SPEC-PLACEMENT §9.1): the
// tested areas' `placedTier` records in `ax:<course>:store`, the start outcomes in `ax:<inst>:starts:4:<k>`, and the
// first-placed day of every newly placed ladder step in `ax:all:marks:8:<k>`. Only on a complete test with ≥ 1 take;
// an abandoned test writes none of it. The test's `test` row and its 20 XP are TV's `onTestEnd` / D18 (unchanged).
//
// Until the `ax:` rows sync (SM phase 2b) the folded starts are also mirrored into `settings.drillStart`, the value
// today's readers use; `startsOf(rows, settings.drillStart)` is the one fold (the mirror only ever equals it).

import type { CourseId } from '../engine/courses';
import { familyById } from '../engine/drills/plan';
import { testedLevelIds } from '../engine/drills/levelTest';
import type { FamilyId } from '../engine/drills/types';
import { techDifficulty } from '../engine/ladderFacts';
import { courseAreas } from '../engine/progressView';
import { earAxisOf, earCurrentRating, earPlacedRecords, earPracticeTier, earPriors, earSetsOfRow, EAR_AXES } from '../engine/earPlacedTier';
import { RECAL } from '../engine/placement';
import { strandsFor } from '../engine/drills/levelTest';
import { voiceStrands } from '../engine/voiceLevelTest';
import type { VoiceRange } from '../engine/vocal';
import { axesOf } from '../engine/axes';
import { PLACEMENT_ORDER } from '../engine/placement';
import type { SkillId } from '../engine/lesson';
import type { PlacedRec } from '../engine/placedRec';
import { areaOfRung, familyOfLevel, ownPlacedLevels, instrumentOfCourse, measuredFamilies, retestable, retestDue, testPlacement, type KnownFacts, type RetestArea, type Run, type Setup, type TestCourse } from '../engine/testPlacement';
import { VOICE_FAMILIES, voiceStartNow } from '../engine/voiceFamilies';
import { axisReaders, axisStoreRow, axisStoreRowId, mergeAxisRows, type AxisRow } from '../storage/axisRows';
import type { Progress } from '../storage/progress';
import { dayNumber, daysOf, daysRows, startOps, startsOf, startsRows, type Starts } from '../storage/testRows';

/** §4.7: what Done hands over. */
export interface LevelTestResult {
  course: TestCourse;
  /** The test's starts per family (testStart / the voice starts). */
  starts: Starts;
  runs: Run[];
  setup: Setup;
  /** The learner's "Use the test's" choices (§5.2). */
  lowerAreas: string[];
  takes: number;
  clean: number;
}

/** The placed records of one course (every area, gone ones included). */
export function placedRecsOf(rows: Progress['axisRows'], course: CourseId): Partial<Record<string, PlacedRec>> {
  const r = rows?.[axisStoreRowId(course)];
  return r && r.kind === 'store' ? (r.placedTier ?? {}) : {};
}

/** §3.1: the facts a test reads once, at Start. */
export function testFacts(p: Progress, course: CourseId, legacy: Starts | undefined, report?: 'new' | 'bit' | 'well' | null): KnownFacts {
  const level: Partial<Record<string, number | null>> = {};
  try {
    const rd = axisReaders(p.axisRows);
    for (const a of courseAreas(course, { items: p.drillItems ?? {}, vocalPassed: p.vocal?.passed ?? [], axis: rd, earTrials: rd, earRounds: rd })) level[a.area] = a.level;
  } catch {
    /* no level source: the start reads the other facts */
  }
  return { level, placed: placedRecsOf(p.axisRows, course), starts: startsOf(p.axisRows, legacy), report: report ?? null };
}

/** The instrument a family's starts row is keyed by (§5.2: `piano | guitar | bass | drums | voice`). */
export const instOfFamily = (f: FamilyId): string => {
  if (VOICE_FAMILIES.some((x) => x.id === f)) return 'voice';
  const fam = familyById(f);
  const insts = (fam as { instruments?: string[] } | undefined)?.instruments;
  return insts?.length ? insts[0] : 'piano';
};

/** §6.1: the ladder steps a set of starts places (`tech:<level>` / `vocal:<ref>`). */
export function placedStepIds(starts: Starts): string[] {
  const out: string[] = [];
  for (const [f, start] of Object.entries(starts) as [FamilyId, number][]) {
    if (typeof start !== 'number' || start <= 1) continue;
    const vf = VOICE_FAMILIES.find((x) => x.id === f);
    if (vf) {
      for (const ref of vf.refs.slice(0, Math.max(0, voiceStartNow(f, start) - 1))) out.push(`vocal:${ref}`);
      continue;
    }
    const fam = familyById(f);
    if (fam) for (const id of testedLevelIds(fam.levels, start, techDifficulty)) out.push(`tech:${id}`);
  }
  return out;
}

/**
 * The rows a finished test adds (pure): placed records, start ops (with the legacy bases once) and new mark days.
 * Returns the merged rows and the folded starts (the settings mirror).
 */
export function levelTestRows(p: Progress, r: LevelTestResult, legacy: Starts | undefined, now: Date, today: string): { axisRows: Record<string, AxisRow>; starts: Starts; written: Record<string, PlacedRec> } {
  const at = now.toISOString();
  const course: CourseId = r.course;
  const { records } = testPlacement(course, r.runs, r.setup, placedRecsOf(p.axisRows, course), at);
  const measured = measuredFamilies(course, r.runs, r.setup);
  const cur = startsOf(p.axisRows, legacy);
  const ops = startOps(cur, r.starts, measured, new Set(r.lowerAreas), at);
  let rows = mergeAxisRows(p.axisRows, startsRows(ops, instOfFamily, legacy ?? {})) ?? {};
  if (Object.keys(records).length) rows = mergeAxisRows(rows, axisStoreRow(course, { placedTier: records })) ?? rows;
  const starts = startsOf(rows, legacy);
  // §6.1: the levels a step proved exactly (Rung.own) are per-level placed records, independent of the family start
  const own = ownPlacedLevels(r.runs);
  if (own.length) rows = mergeAxisRows(rows, daysRows('placedlv', own, dayNumber(today))) ?? rows;
  const marks = daysOf(rows, 'marks');
  const fresh = [...new Set([...placedStepIds(starts), ...own])].filter((id) => marks[id] === undefined);
  if (fresh.length) rows = mergeAxisRows(rows, daysRows('marks', fresh, dayNumber(today))) ?? rows;
  return { axisRows: rows, starts, written: records };
}

/** The store side: one section; returns the progress and the starts mirror for `settings.drillStart`. */
export async function writeLevelTest(store: { updateProgress: (f: (p: Progress) => Progress) => Promise<Progress> }, r: LevelTestResult, legacy: Starts | undefined, today: string): Promise<{ progress: Progress; starts: Starts }> {
  let starts: Starts = { ...(legacy ?? {}) };
  if (r.takes < 1) return { progress: await store.updateProgress((p) => p), starts };
  const progress = await store.updateProgress((p) => {
    const out = levelTestRows(p, r, legacy, new Date(), today);
    starts = out.starts;
    return { ...p, axisRows: out.axisRows };
  });
  return { progress, starts };
}

/** SPEC-PLACEMENT §9.1: a finished Find my level's Ear records, from its row's set items (≥ 1 non-skipped answer). */
export function earTestRows(p: Progress, items: readonly { skill: string; set?: number; setN?: number; asked?: number }[], at: string): Record<string, AxisRow> | null {
  const recs = earPlacedRecords(earSetsOfRow(items), placedRecsOf(p.axisRows, 'ear'), at);
  return Object.keys(recs).length ? axisStoreRow('ear', { placedTier: recs }) : null;
}

/** The family a level-test step belongs to (for callers that only hold a rung). */
export const rungFamily = (level: string): FamilyId | undefined => familyOfLevel(level);

/**
 * SPEC-PLACEMENT §9.2: Find my level's priors — each Ear skill one rung below what is known (its measured rating, the
 * anchor of a passed round or a measured placedTier, else a prior record's anchor, else "well" → T2). Skills of no Ear
 * area keep their measured rating as before. `rated`: the measured internal ratings.
 */
export function earTestPriors(p: Progress, rated: Partial<Record<string, number>>, report?: 'new' | 'bit' | 'well' | null): Partial<Record<SkillId, number>> {
  const level: Partial<Record<string, number | null>> = {};
  try {
    const rd = axisReaders(p.axisRows);
    for (const a of courseAreas('ear', { axis: rd, earTrials: rd, earRounds: rd })) level[a.area] = a.level;
  } catch {
    /* no Ear level source */
  }
  const ear = earPriors({ skills: PLACEMENT_ORDER, ratings: rated, level, placed: placedRecsOf(p.axisRows, 'ear'), report: report ?? null });
  const rest = Object.fromEntries(Object.entries(rated).filter(([k, v]) => typeof v === 'number' && !earAxisOf(k))) as Partial<Record<SkillId, number>>;
  return { ...rest, ...ear };
}

/** §5.3: the areas this setup's sections can measure (Touch only with MIDI; voice only with a range). */
function testableAreas(course: CourseId, o: { byMic: boolean; range?: VoiceRange | null }): Set<string> {
  const out = new Set<string>();
  if (course === 'ear') return new Set(EAR_AXES);
  const strands = course === 'voice' ? (o.range ? voiceStrands(o.range) : []) : instrumentOfCourse(course) ? strandsFor(instrumentOfCourse(course)!, 'both') : [];
  for (const x of strands) x.rungs.forEach((_, i) => {
    const a = areaOfRung(course, x, i);
    if (a && !(o.byMic && a === 'touch')) out.add(a);
  });
  return out;
}

/**
 * §5.3 / SPEC-PLACEMENT §9.4: the re-test candidates of a course — areas with a live test / n1l / migrated record this
 * setup can measure. Instruments and voice: up = the shown level (current form is not built: down = null). Ear: the
 * internal ratings' tier since the last set (`earPracticeTier`), with the Ear level.
 */
export function retestAreasOf(p: Progress, course: CourseId, o: { byMic: boolean; range?: VoiceRange | null; ratings?: Partial<Record<string, number>> }): RetestArea[] {
  const placed = placedRecsOf(p.axisRows, course);
  const can = testableAreas(course, o);
  const level: Partial<Record<string, number | null>> = {};
  try {
    const rd = axisReaders(p.axisRows);
    for (const a of courseAreas(course, { items: p.drillItems ?? {}, vocalPassed: p.vocal?.passed ?? [], axis: rd, earTrials: rd, earRounds: rd })) level[a.area] = a.level;
  } catch {
    /* no level source */
  }
  const out: RetestArea[] = [];
  for (const ax of axesOf(course)) {
    const r = placed[ax.id];
    if (!retestable(r) || !can.has(ax.id) || !r || 'gone' in r) continue;
    if (course === 'ear') {
      const cur = earCurrentRating(ax.id as (typeof EAR_AXES)[number], p.ratingEvents ?? [], o.ratings ?? {}, RECAL.minAnswers);
      const { up, down } = earPracticeTier(ax.id as (typeof EAR_AXES)[number], { level: level[ax.id] ?? null, current: cur });
      out.push({ area: ax.id, placed: r.t, up, down });
    } else out.push({ area: ax.id, placed: r.t, up: level[ax.id] ?? null, down: null });
  }
  return out;
}

let RETEST_MEMO: { key: unknown[]; v: { areas: string[]; down: boolean } } | null = null;
/**
 * §5.3: the re-test card's areas for the active course (memoised on the inputs it reads; computed only for a tested
 * course). `down`: the named area is offered because practice sits 2+ tiers below.
 */
export function retestOffer(p: Progress, course: CourseId, cs: { offerSnoozeUntil?: string; retestOfferAt?: string } | undefined, today: string, o: { byMic: boolean; range?: VoiceRange | null; ratings?: Partial<Record<string, number>> }): { areas: string[]; down: boolean } {
  const key = [p.axisRows, p.drillItems, p.ratingEvents, p.testsAt, p.lastTestXpAt, course, cs?.offerSnoozeUntil, cs?.retestOfferAt, today, o.byMic, o.range];
  if (RETEST_MEMO && RETEST_MEMO.key.length === key.length && RETEST_MEMO.key.every((x, i) => x === key[i])) return RETEST_MEMO.v;
  let v = { areas: [] as string[], down: false };
  try {
    const cand = retestAreasOf(p, course, o);
    const areas = retestDue(cs, cand, { testsAt: p.testsAt?.[course], lastTestXpAt: p.lastTestXpAt?.[course] }, today, axesOf(course).map((a) => a.id));
    const first = cand.find((a) => a.area === areas[0]);
    v = { areas, down: !!first && !(first.up !== null && first.up >= first.placed + 2) };
  } catch {
    /* never block Today */
  }
  RETEST_MEMO = { key, v };
  return v;
}
