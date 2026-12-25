// The playing and voice level test's placement (docs/SPEC-LEVEL-TEST.md v2.12 §3–§5, §12): where each section starts
// (one step below what the app knows), what the finished test proves per area (`placedTier`: the lowest level over the
// sections that proved something, snapped down to a tier with content), the records it writes (a re-test lowers a
// measured record only from ≥ 2 measured section steps; a prior is always replaced), the re-test offer (2+ tiers away,
// at most once per 30 days) and the migration's seed. Pure.
//
// Content tiers: `levelTierOf(level, spec)` is the one content-tier table's (contentTier.ts, SM §4.1) — the same tier the
// area rank gives the level and its passes (progressView.exerciseTier, 2026-12-09); a vocal level's tier is voiceTier's. `areaFirstTier` and the non-empty tiers are computed from the catalogue, never listed.

import { areasOf, rankAreaOf } from './areaMap';
import type { CourseId } from './courses';
import type { FamilyId } from './drills/types';
import { families, familyById } from './drills/plan';
import { contentTier, countsTowardLevels } from './contentTier';
import { techDifficulty, testedLevelIds } from './ladderFacts';
import { micBlindFamily } from './testUnits';
import { isPlacedHow, type UnitsRun } from './levelTest/write';
import { VOICE_FAMILIES, voiceStartNow } from './voiceFamilies';
import { VOICE_COVERAGE_ONLY, voiceAxisOf, voiceTierOf } from './voiceTier';
import { isGone, isMeasured, isPrior, placedT, type PlacedRec } from './placedRec';
import { firstLevelOf, SUB_AREA, type SubId } from './subAreas';
import { courseStored, HUB_INSTRUMENTS, singsIn } from './registry/owner';
import type { CourseWith } from './registry';
import type { HubInst } from './registry';

type Instrument = HubInst;
export type TestCourse = CourseWith<'testCourse'>;
export const instrumentOfCourse = (c: CourseId): Instrument | null => courseStored(c);

// ------------------------------------------------------------------------------------------------ levels and tiers

const LEVEL_FAMILY = new Map<string, FamilyId>();
for (const inst of HUB_INSTRUMENTS) for (const f of families(inst)) for (const l of f.levels) if (!LEVEL_FAMILY.has(l.id)) LEVEL_FAMILY.set(l.id, f.id);
/** The family a level belongs to (its raw family; `drillStart` keys stay raw families). */
export const familyOfLevel = (levelId: string): FamilyId | undefined => LEVEL_FAMILY.get(levelId);

/**
 * A level's content tier for the test (SM §4.1): the one table's level tier (contentTier.ts; its derived fallback is the
 * path rating, then the item's tempo tier) — the tier the area rank gives the level and every pass of it, so a placement
 * and a rank are on one scale. One value per level (every spec index), as the area rank's exercise.
 */
export function levelTierOf(levelId: string, _spec = 0): number | null {
  const t = contentTier(levelId);
  // CALIBRATION-PIANO-GRADES §5.1: beyond Level 8 never places a level
  return t !== null && countsTowardLevels(t) ? t : null;
}

/** SPEC-VOICE-2 §4.2: a vocal level's content tier (cap T7), never null (voiceTier.ts: verified basis, else the interim
 *  rule on the level's path rating). */
export const vocalTierOf = (ref: number): number => voiceTierOf(`vocal:${ref}`);

/** SM §3.6: the area of a level (LEVEL_HOME first, then its family). */
export const areaOfLevel = (course: CourseId, levelId: string): string | undefined => {
  const f = familyOfLevel(levelId);
  return f ? rankAreaOf(course, f, levelId) : undefined;
};
/** SM §2: an area that can carry a placement (a known axis, not Repertoire). */
export const isRankedAxis = (course: CourseId, area: string | undefined): area is string => !!area && areasOf(course).some((a) => a.id === area && !a.repertoire);

/** Every (area, tier) the course's catalogue holds: `areaFirstTier` and `snapDown` read it. */
const COURSE_TIERS = new Map<string, Map<string, Set<number>>>();
const SUB_TIERS = new Map<string, Map<string, number>>();
function courseTiers(course: CourseId): Map<string, Set<number>> {
  let m = COURSE_TIERS.get(course);
  if (m) return m;
  m = new Map();
  const subs = new Map<string, number>();
  const add = (a: string | undefined, t: number | null, sub?: string) => {
    if (!isRankedAxis(course, a) || t === null) return;
    if (!m!.has(a)) m!.set(a, new Set());
    m!.get(a)!.add(t);
    if (sub && a === 'technique') subs.set(sub, Math.min(subs.get(sub) ?? Infinity, t));
  };
  if (singsIn(course)) {
    for (const f of VOICE_FAMILIES) for (const ref of f.refs) if (!VOICE_COVERAGE_ONLY.has(f.id)) add(voiceAxisOf(ref), vocalTierOf(ref));
  } else {
    const inst = instrumentOfCourse(course);
    if (inst) for (const f of families(inst)) for (const l of f.levels) add(areaOfLevel(course, l.id), levelTierOf(l.id, 0), f.id);
  }
  COURSE_TIERS.set(course, m);
  SUB_TIERS.set(course, subs);
  return m;
}
/** §4.3: the area's first content tier (the lowest tier any level of the area holds); Infinity when it has none. */
export const areaFirstTier = (course: CourseId, area: string): number => Math.min(...(courseTiers(course).get(area) ?? new Set([Infinity])));
/** §4.4: a Technique sub-area's (a family's) first content tier; Infinity when unknown. */
export function subAreaFirstTier(course: CourseId, sub: string): number {
  courseTiers(course);
  return SUB_TIERS.get(course)?.get(sub) ?? Infinity;
}
/**
 * The hardest content tier the saved starts place (the levels before each family's start, at their content tier): the
 * start-side prior of the matrix tier (todayTech priorTier). Owner 2026-12-20: not capped — a learner placed at Level 5 or
 * 6 is read at 5 or 6 (the scales-from-8 → 4 cap held every gate at 4).
 */
export function startsTierOf(starts: Partial<Record<string, number>>): number {
  let best = 0;
  for (const [f, start] of Object.entries(starts)) {
    if (!start || start <= 1) continue;
    const fam = familyById(f as FamilyId);
    if (!fam) continue;
    for (const id of testedLevelIds(fam.levels, start, techDifficulty, { closed: false })) best = Math.max(best, levelTierOf(id, 0) ?? 0);
  }
  return best;
}
/** §4.4: the nearest non-empty tier at or below t; null when the area has none there. */
export function snapDown(course: CourseId, area: string, t: number): number | null {
  const set = courseTiers(course).get(area);
  if (!set) return null;
  let best: number | null = null;
  for (const x of set) if (x <= t && (best === null || x > best)) best = x;
  return best;
}

// ------------------------------------------------------------------------------------------------ §3: the start

export interface KnownFacts {
  /** The area's shown level (only when non-null). */
  level: Partial<Record<string, number | null>>;
  /** `ax:<course>:store.placedTier`. */
  placed: Partial<Record<string, PlacedRec>>;
  /** `drillStartOf(p)`. */
  starts: Partial<Record<string, number>>;
  /** SPEC-VOICE-2 §6.2: the placed refs per voice family (`voicePlaced`); startTierOf reads only these for voice. */
  voicePlaced?: Partial<Record<string, readonly number[]>>;
  report?: 'new' | 'bit' | 'well' | null;
}
export const SELF_REPORT_WELL_TIER = 2;

/** The hardest tier a saved start proves in one area (the levels it marks done, each at its lowest spec index). */
export function startTierOf(course: CourseId, family: string, start: number | undefined, area: string, voicePlaced?: readonly number[]): number | null {
  if (singsIn(course)) {
    const f = VOICE_FAMILIES.find((x) => x.id === family);
    if (!f) return null;
    // SPEC-VOICE-2 §6.2: the family's placed refs (voicePlaced) when known, else the shown levels before the start;
    // §4.1: only the refs whose own axis is the area (LEVEL_HOME moves), not the family's axis
    const refs = voicePlaced ?? (start && start > 1 ? f.refs.slice(0, Math.max(0, voiceStartNow(family, start) - 1)) : []);
    const ts = refs.filter((ref) => voiceAxisOf(ref) === area).map(vocalTierOf);
    return ts.length ? Math.max(...ts) : null;
  }
  if (!start || start <= 1) return null;
  const fam = familyById(family as FamilyId);
  if (!fam) return null;
  const ids = [...testedLevelIds(fam.levels, start, techDifficulty, { closed: false })].filter((id) => areaOfLevel(course, id) === area);
  const ts = ids.map((id) => levelTierOf(id, 0)).filter((t): t is number => t !== null);
  return ts.length ? Math.max(...ts) : null;
}

// ------------------------------------------------------------------------------------------------ §4: the result

export interface Setup {
  byMic: boolean;
}
/** SPEC-LEVEL-TEST-ADAPTIVE §12: every course's test runs on the one engine; its run is the units run. */
export type Run = UnitsRun;

export const MIDI_ONLY_AXES = ['touch'];

/** §6.1: the levels the run's clean steps proved exactly (`Rung.own`), as path step ids `tech:<level>`; skipped
 *  sections and missed or "almost" steps prove none. */
export function ownPlacedLevels(runs: readonly Run[]): string[] {
  const out = new Set<string>();
  // the adaptive test (SPEC-LEVEL-TEST-ADAPTIVE §6.1): the steps its own probes played clean
  for (const r of runs) if (r.kind === 'units') for (const id of r.clean) if (!id.startsWith('vocal:') && !id.startsWith('ear:')) out.add(`tech:${id}`);
  return [...out];
}

export interface AreaResult {
  t: number | null;
  steps: number;
  /** The level without the cap of a sub-area asked and missed, where the cap lowered it. */
  open?: number;
}
/** §4.3: per area, the lowest level over the sections that proved something; */
export function areaResult(_course: CourseId, area: string, runs: readonly Run[], _setup: Setup): AreaResult | null {
  // SPEC-LEVEL-TEST-ADAPTIVE §6.1: the adaptive test's area level (its minimum over the area's units) is the result
  for (const r of runs) {
    const a = r.areas.find((x) => x.area === area);
    if (a) return { t: a.t ?? (a.steps ? 0 : null), steps: a.steps, ...('open' in a && a.open !== undefined ? { open: a.open } : {}) };
  }
  return null;
}

/** §4.4 `into`: Technique sub-areas (families) proved now, kept from before unless ≥ 2 measured steps proved none. */
function intoAfter(course: CourseId, area: string, prev: PlacedRec | undefined, runs: readonly Run[], setup: Setup): string[] | undefined {
  if (area !== 'technique' || singsIn(course)) return undefined;
  const proved = new Set<string>();
  const tried = new Map<string, number>();
  void setup;
  for (const r of runs) {
    if (r.kind !== 'units') continue;
    for (const u of r.units) {
      if (u.area !== area) continue;
      for (const f of u.families) if (u.level !== null && u.level >= subAreaFirstTier(course, f)) proved.add(f);
      for (const id of u.probed) {
        const f = familyOfLevel(id);
        if (f) tried.set(f, (tried.get(f) ?? 0) + 1);
      }
    }
  }
  const before = prev && !('gone' in prev) ? (prev.into ?? []) : [];
  const out = new Set<string>(proved);
  for (const f of before) if (!((tried.get(f) ?? 0) >= 2 && !proved.has(f))) out.add(f);
  return out.size ? [...out].sort() : undefined;
}

/** §4.4: the record a result writes for an area, or 'keep'. */
export function placedRecord(course: CourseId, area: string, r: AreaResult | null, prev: PlacedRec | undefined, at: string, into?: string[], subs?: Record<string, number>, just?: string[]): PlacedRec | 'keep' {
  if (r === null) return 'keep';
  const base = prev ? prev.at : undefined;
  const t = r.t === null ? null : snapDown(course, area, r.t);
  const lowering = isMeasured(prev) && (t === null || t < prev.t);
  if (lowering && r.steps < 2) return 'keep';
  if (r.steps === 0 && isPrior(prev) && (t === null || t < prev.t)) return 'keep';
  if (t === null) return isPrior(prev) || lowering ? { gone: true, src: 'test', at, ...(base ? { base } : {}) } : 'keep';
  return { t, src: 'test', at, ...(base ? { base } : {}), ...(into && into.length ? { into } : {}), ...(subs && Object.keys(subs).length ? { subs } : {}), ...(just && just.length ? { just } : {}) };
}

/** Owner 2026-12-20: the level each of the area's sub-areas was placed at, by the run's own placements (the units placed
 *  by probes, a seed stop, passive or dedicated evidence); a sub-area this test did not place keeps its earlier level. */
function subsAfter(area: string, prev: PlacedRec | undefined, runs: readonly Run[]): Record<string, number> | undefined {
  const out: Record<string, number> = prev && !('gone' in prev) && prev.subs ? { ...prev.subs } : {};
  for (const r of runs) for (const u of r.units) if (u.area === area && u.level !== null && u.sub && isPlacedHow(u.how)) out[u.sub] = u.level;
  return Object.keys(out).length ? out : undefined;
}
/** Owner 2026-12-22: the area's sub-areas the test found just starting (an earlier one stays until a test places it). */
function justAfter(area: string, prev: PlacedRec | undefined, runs: readonly Run[]): string[] | undefined {
  const out = new Set<string>(prev && !('gone' in prev) ? (prev.just ?? []) : []);
  for (const r of runs)
    for (const u of r.units) {
      if (u.area !== area || !u.sub) continue;
      if (u.level === null && u.how === 'just') out.add(u.sub);
      else if (u.level !== null && isPlacedHow(u.how)) out.delete(u.sub);
    }
  return out.size ? [...out].sort() : undefined;
}

/** One tested area's line on the summary (§4.6). */
export interface AreaLine {
  area: string;
  /** written: placed now; kept: a lower result from too little; notPlaced: no record after the test; gone: removed. */
  kind: 'written' | 'kept' | 'notPlaced';
  /** The record's tier after the write (kept: the old one). */
  t: number | null;
}

/** §4.3–§4.6 for a whole test: the records to write and the summary lines, for the tested areas only. */
export function testPlacement(course: CourseId, runs: readonly Run[], setup: Setup, prev: Partial<Record<string, PlacedRec>>, at: string): { records: Record<string, PlacedRec>; lines: AreaLine[] } {
  const records: Record<string, PlacedRec> = {};
  const lines: AreaLine[] = [];
  for (const ax of areasOf(course)) {
    if (ax.repertoire) continue;
    const own = areaResult(course, ax.id, runs, setup);
    if (own === null) continue;
    const before = prev[ax.id];
    // (one found just starting by an earlier test, and not asked in this one, holds the area too: a test of another sub-area alone)
    const caps = (justAfter(ax.id, before, runs) ?? []).filter((s) => !runs.some((x) => x.units.some((u) => u.sub === s))).map((s) => (s in SUB_AREA ? firstLevelOf(s as SubId) : null)).filter((x): x is number => x !== null).map((f) => Math.max(0, f - 1));
    const got = own.t !== null && caps.length && Math.min(...caps) < own.t ? { ...own, t: Math.min(...caps), open: own.open ?? own.t } : own;
    const test = runs.find((x) => x.areas.some((a) => a.area === ax.id))?.test;
    const was = !before || isGone(before) ? undefined : test !== undefined && before.test === test ? before.was : before.t;
    // the cap of a sub-area asked and missed lowers this test's own result only: never under the level shown before the test
    const r = got.open !== undefined && got.t !== null && was !== undefined ? { ...got, t: Math.max(got.t, Math.min(was, got.open)) } : got;
    const rec0 = placedRecord(course, ax.id, r, before, at, intoAfter(course, ax.id, before, runs, setup), subsAfter(ax.id, before, runs), justAfter(ax.id, before, runs));
    const rec = rec0 === 'keep' || 'gone' in rec0 || test === undefined ? rec0 : { ...rec0, test, ...(was !== undefined ? { was } : {}), ...(got.open !== undefined && got.open > rec0.t ? { open: got.open } : {}) };
    if (rec === 'keep') {
      const t = placedT(before);
      const lower = isMeasured(before) && (r.t === null || (snapDown(course, ax.id, r.t) ?? -1) < before.t);
      lines.push({ area: ax.id, kind: t !== null && lower ? 'kept' : t !== null ? 'written' : 'notPlaced', t });
      continue;
    }
    records[ax.id] = rec;
    lines.push({ area: ax.id, kind: placedT(rec) === null ? 'notPlaced' : 'written', t: placedT(rec) });
  }
  return { records, lines };
}

/**
 * §5.2: per raw family, the areas of its measured section steps in this run (runs without `skipped`). A rung measures
 * its own level's family only; inferred places never count as measured.
 */
export function measuredFamilies(_course: CourseId, runs: readonly Run[], _setup: Setup): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  // the adaptive test: a probed step measures its own family in its unit's area
  for (const r of runs)
    for (const u of r.units)
      for (const id of u.probed) {
        const f = familyOfLevel(id) ?? voiceFamilyOfStep(id);
        if (!f) continue;
        if (!out.has(f)) out.set(f, new Set());
        out.get(f)!.add(u.area);
      }
  return out;
}

/** The voice family of a `vocal:<ref>` step (the first family holding the ref). */
const voiceFamilyOfStep = (id: string): string | undefined => {
  const m = /^vocal:(\d+)$/.exec(id);
  return m ? VOICE_FAMILIES.find((f) => f.refs.includes(Number(m[1])))?.id : undefined;
};

export function lowerRows(course: CourseId, cur: Partial<Record<string, number>>, next: Partial<Record<string, number>>, measured: ReadonlyMap<string, ReadonlySet<string>>): { area: string; families: string[] }[] {
  const by = new Map<string, string[]>();
  for (const [f, areas] of measured) {
    const v = next[f];
    if (typeof v !== 'number' || v >= (cur[f] ?? 1)) continue;
    for (const a of areas) by.set(a, [...(by.get(a) ?? []), f]);
  }
  const order = areasOf(course).map((a) => a.id);
  return [...by.entries()].map(([area, families]) => ({ area, families })).sort((a, b) => b.families.length - a.families.length || order.indexOf(a.area) - order.indexOf(b.area));
}

// ------------------------------------------------------------------------------------------------ §5.3: the re-test

export const RETEST = { gap: 2, days: 30 } as const;
const daysBetween = (a: string, b: string): number => Math.floor((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86400000);

export interface RetestArea {
  area: string;
  placed: number;
  up: number | null;
  down: number | null;
}
/**
 * §5.3: the areas due for a re-test: practice 2+ tiers above (or, once current form exists, below) a live test / n1l /
 * migrated record, outside 30 days of the last test, the last test XP and the last answered card; a snooze holds it.
 */
export function retestDue(cs0: { offerSnoozeUntil?: string; retestOfferAt?: string } | undefined, areas: readonly RetestArea[], durable: { testsAt?: string; lastTestXpAt?: string }, today: string, order: readonly string[] = []): string[] {
  const cs = cs0 ?? {};
  if (cs.offerSnoozeUntil && cs.offerSnoozeUntil >= today) return [];
  if (durable.testsAt && daysBetween(durable.testsAt, today) < RETEST.days) return [];
  if (durable.lastTestXpAt && daysBetween(durable.lastTestXpAt, today) < RETEST.days) return [];
  if (cs.retestOfferAt && daysBetween(cs.retestOfferAt, today) < RETEST.days) return [];
  const gap = (a: RetestArea) => Math.max(a.up !== null ? a.up - a.placed : -Infinity, a.down !== null ? a.placed - a.down : -Infinity);
  return areas
    .filter((a) => (a.up !== null && a.up >= a.placed + RETEST.gap) || (a.down !== null && a.down <= a.placed - RETEST.gap))
    .sort((a, b) => gap(b) - gap(a) || order.indexOf(a.area) - order.indexOf(b.area))
    .map((a) => a.area);
}
/** §5.3: the records a re-test may be offered for: live test, n1l or migrated (never gone, self or teacher). */
export const retestable = (r?: PlacedRec): boolean => !!r && !('gone' in r) && (r.src === 'test' || r.src === 'n1l' || r.src === 'migrated');

// ------------------------------------------------------------------------------------------------ §12: the seed

/**
 * §12 step 2 `migratePlacedTier`: for a tested course, per ranked area the lower median of `startTierOf` over the
 * families with a saved start > 1 and a rung of their own in the current sections (not MIDI-only or pedal), snapped
 * down; `into` for Technique sub-areas a start proves. A prior: every class beats it.
 */
export function migratePlacedTier(course: CourseId, starts: Partial<Record<string, number>>, own: ReadonlySet<string>, at: string, voicePlaced?: Partial<Record<string, readonly number[]>>): Record<string, PlacedRec> {
  const perArea = new Map<string, number[]>();
  const into = new Set<string>();
  // SPEC-VOICE-2 §6.2 (review fix): a voice family counts when it has placed levels (`voicePlaced`), not by its start: a
  // translated v1 start can be 1 while v1 placed levels after it (v-time 3 → 2411, with 1101 and 1102 placed)
  const fams = singsIn(course) && voicePlaced ? [...new Set([...Object.keys(starts), ...Object.keys(voicePlaced)])] : Object.keys(starts);
  for (const f of fams) {
    const start = starts[f];
    const has = singsIn(course) && voicePlaced ? (voicePlaced[f]?.length ?? 0) > 0 : typeof start === 'number' && start > 1;
    if (!has || !own.has(f) || micBlindFamily(f)) continue;
    for (const ax of areasOf(course)) {
      if (ax.repertoire || MIDI_ONLY_AXES.includes(ax.id)) continue;
      const t = startTierOf(course, f, start, ax.id, voicePlaced?.[f]);
      if (t === null) continue;
      perArea.set(ax.id, [...(perArea.get(ax.id) ?? []), t]);
      if (ax.id === 'technique' && t >= subAreaFirstTier(course, f)) into.add(f);
    }
  }
  const out: Record<string, PlacedRec> = {};
  for (const [a, ts] of perArea) {
    ts.sort((x, y) => x - y);
    const t = snapDown(course, a, ts[Math.floor((ts.length - 1) / 2)]);
    if (t === null) continue;
    out[a] = { t, src: 'migrated', at, ...(a === 'technique' && into.size ? { into: [...into].sort() } : {}) };
  }
  return out;
}
