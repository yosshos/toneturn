// The playing and voice level test's placement (docs/SPEC-LEVEL-TEST.md v2.12 §3–§5, §12): where each section starts
// (one step below what the app knows), what the finished test proves per area (`placedTier`: the lower median over the
// sections that proved something, snapped down to a tier with content), the records it writes (a re-test lowers a
// measured record only from ≥ 2 measured section steps; a prior is always replaced), the re-test offer (2+ tiers away,
// at most once per 30 days) and the migration's seed. Pure.
//
// Content tiers: where a section starts orders its steps by the canonical `contentTier` (contentTier.ts, SM §4.1);
// what a result proves stays on `levelTierOf` = the pre-table rule (path rating as a T tier) until the placement records
// are re-based, so a re-test never places lower for the same playing. A vocal level's tier is voiceTier.ts's (cap T7) in
// both. `areaFirstTier` and the non-empty tiers are computed from the catalogue, never listed.

import { axesOf, axisOfFamily } from './axes';
import type { CourseId } from './courses';
import type { DrillSettings, FamilyId } from './drills/types';
import { families, familyById } from './drills/plan';
import { contentTier, legacyLevelTier } from './contentTier';
import { defaultStart, MIC_BLIND_FAMILIES, testedLevelIds, type Strand, type StrandState, type Verdict } from './drills/levelTest';
import { techDifficulty } from './ladderFacts';
import type { VoiceStrand } from './voiceLevelTest';
import { VOICE_FAMILIES, voiceStartNow } from './voiceFamilies';
import { VOICE_COVERAGE_ONLY, voiceAxisOf, voiceTierOf } from './voiceTier';
import { isMeasured, isPrior, placedT, type PlacedRec } from './placedRec';

type Instrument = NonNullable<DrillSettings['instrument']>;
export type TestCourse = 'keys' | 'guitar' | 'bass' | 'drums' | 'voice';
export const instrumentOfCourse = (c: CourseId): Instrument | null => (c === 'keys' ? 'piano' : c === 'guitar' || c === 'bass' || c === 'drums' ? c : null);

// ------------------------------------------------------------------------------------------------ levels and tiers

const LEVEL_FAMILY = new Map<string, FamilyId>();
for (const inst of ['piano', 'guitar', 'bass', 'drums'] as Instrument[]) for (const f of families(inst)) for (const l of f.levels) if (!LEVEL_FAMILY.has(l.id)) LEVEL_FAMILY.set(l.id, f.id);
/** The family a level belongs to (its raw family; `drillStart` keys stay raw families). */
export const familyOfLevel = (levelId: string): FamilyId | undefined => LEVEL_FAMILY.get(levelId);

/**
 * The tier a level PROVES in a result (placement, re-test, migration seed): the pre-table interim rule
 * (contentTier.ts `legacyLevelTier`: path rating as a T tier, else the item tempo tier). Kept on purpose until the
 * placement records are re-based on the canonical table: a re-test may lower a measured record (§4.4), so switching the
 * result tiers now would place a learner lower for the same playing (owner: never take away progress). One value per
 * level (every spec index).
 */
export function levelTierOf(levelId: string, _spec = 0): number | null {
  return legacyLevelTier(levelId);
}

/**
 * The tier a section step is ORDERED by when the test picks where a section starts (§3.2): the canonical content tier
 * (contentTier.ts, SM §4.1). Only the starting step depends on it; nothing it reads or writes is a record.
 */
export function startRungTier(x: Strand | VoiceStrand, i: number): number | null {
  if (isVoiceStrand(x)) return vocalTierOf(x.rungs[i].level);
  const r = x.rungs[i];
  return contentTier(r.level, r.spec) ?? legacyLevelTier(r.level);
}

/** SPEC-VOICE-2 §4.2: a vocal level's content tier (cap T7), never null (voiceTier.ts: verified basis, else the interim
 *  rule on the level's path rating). */
export const vocalTierOf = (ref: number): number => voiceTierOf(`vocal:${ref}`);

/** SM §3.6: the area of a level (LEVEL_HOME first, then its family). */
export const areaOfLevel = (course: CourseId, levelId: string): string | undefined => {
  const f = familyOfLevel(levelId);
  return f ? axisOfFamily(course, f, levelId) : undefined;
};
export const isVoiceStrand = (x: Strand | VoiceStrand): x is VoiceStrand => 'family' in x && !('id' in x);
export const areaOfRung = (course: CourseId, x: Strand | VoiceStrand, i: number): string | undefined => (isVoiceStrand(x) ? voiceAxisOf(x.rungs[i].level) : areaOfLevel(course, x.rungs[i].level));
export const rungTier = (x: Strand | VoiceStrand, i: number): number | null => (isVoiceStrand(x) ? vocalTierOf(x.rungs[i].level) : levelTierOf(x.rungs[i].level, x.rungs[i].spec ?? 0));
/** The families a section's steps are levels of. */
export const familiesOfStrand = (x: Strand | VoiceStrand): string[] => (isVoiceStrand(x) ? [x.family] : [...new Set(x.rungs.map((r) => familyOfLevel(r.level)).filter((f): f is FamilyId => !!f))]);

/** SM §2: an area that can carry a placement (a known axis, not Repertoire). */
export const isRankedAxis = (course: CourseId, area: string | undefined): area is string => !!area && axesOf(course).some((a) => a.id === area && !a.repertoire);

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
  if (course === 'voice') {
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
  if (course === 'voice') {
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
  const ids = [...testedLevelIds(fam.levels, start, techDifficulty)].filter((id) => areaOfLevel(course, id) === area);
  const ts = ids.map((id) => levelTierOf(id, 0)).filter((t): t is number => t !== null);
  return ts.length ? Math.max(...ts) : null;
}

/** §3.1: the tier the app knows for a section: measured facts by the weakest area, else priors, else "well" → T2. */
export function knownTierOf(course: CourseId, x: Strand | VoiceStrand, facts: KnownFacts): number | null {
  const perArea = new Map<string, number>();
  const put = (a: string, t: number | null | undefined) => {
    if (typeof t === 'number' && Number.isFinite(t) && isRankedAxis(course, a)) perArea.set(a, Math.max(perArea.get(a) ?? -1, t));
  };
  const areas = new Set(x.rungs.map((_, i) => areaOfRung(course, x, i)).filter((a): a is string => isRankedAxis(course, a)));
  for (const a of areas) {
    put(a, facts.level[a]);
    const rec = facts.placed[a];
    if (isMeasured(rec)) put(a, rec.t);
    for (const f of familiesOfStrand(x)) put(a, startTierOf(course, f, facts.starts[f], a, facts.voicePlaced?.[f]));
  }
  if (perArea.size) return Math.min(...perArea.values());
  const priors = [...areas].map((a) => facts.placed[a]).filter(isPrior).map((r) => r.t);
  if (priors.length) return Math.min(...priors);
  return facts.report === 'well' ? SELF_REPORT_WELL_TIER : null;
}

/** §3.2: the hardest step whose tier is at most known − 1 (ties: the lowest index); else the easiest step. */
export function sectionStart(tiers: readonly number[], known: number | null): number {
  const n = tiers.length;
  if (!n) return 0;
  if (known === null) return defaultStart(n);
  let best = -1;
  tiers.forEach((t, i) => {
    if (t <= known - 1 && (best < 0 || t > tiers[best])) best = i;
  });
  if (best >= 0) return best;
  return tiers.indexOf(Math.min(...tiers));
}
/** The step a section starts at, from the facts read once at Start. */
export const strandStartStep = (course: CourseId, x: Strand | VoiceStrand, facts: KnownFacts | null): number =>
  facts ? sectionStart(x.rungs.map((_, i) => startRungTier(x, i) ?? 0), knownTierOf(course, x, facts)) : defaultStart(x.rungs.length);

// ------------------------------------------------------------------------------------------------ §4: the result

export interface Setup {
  byMic: boolean;
}
export type Run =
  | { kind: 'section'; x: Strand | VoiceStrand; s: StrandState; skipped?: true }
  | { kind: 'check'; area: string; level: string; spec: number; verdict: Verdict };

export const MIDI_ONLY_AXES = ['touch'];

/** §6.1: the levels the run's clean steps proved exactly (`Rung.own`), as path step ids `tech:<level>`; skipped
 *  sections and missed or "almost" steps prove none. */
export function ownPlacedLevels(runs: readonly Run[]): string[] {
  const out = new Set<string>();
  for (const r of runs) {
    if (r.kind !== 'section' || r.skipped) continue;
    for (const e of r.s.log ?? []) if (e.v === 'clean') for (const id of (r.x.rungs[e.i] as { own?: string[] } | undefined)?.own ?? []) out.add(`tech:${id}`);
  }
  return [...out];
}

const logOf = (s: StrandState) => s.log ?? [];
/** §4.1: a step is measured when it had a take and this setup can measure its own level. */
export function measuredStep(course: CourseId, x: Strand | VoiceStrand, s: StrandState, i: number, setup: Setup): boolean {
  if (!logOf(s).some((e) => e.i === i)) return false;
  const area = areaOfRung(course, x, i);
  if (!isRankedAxis(course, area)) return false;
  if (setup.byMic && MIDI_ONLY_AXES.includes(area)) return false;
  if (!isVoiceStrand(x) && setup.byMic && MIC_BLIND_FAMILIES.includes(familyOfLevel(x.rungs[i].level) as FamilyId)) return false;
  return rungTier(x, i) !== null;
}

interface Evidence {
  t: number | null;
  steps: number;
  missedEasiest: boolean;
  easiest: number;
}
function sectionEvidence(course: CourseId, run: Extract<Run, { kind: 'section' }>, area: string, setup: Setup): Evidence | null {
  const { x, s } = run;
  const steps = x.rungs.map((_, i) => i).filter((i) => areaOfRung(course, x, i) === area && measuredStep(course, x, s, i, setup));
  if (!steps.length) return null;
  const verdicts = (i: number) => logOf(s).filter((e) => e.i === i).map((e) => e.v);
  const tier = (i: number) => rungTier(x, i)!;
  let t: number | null = null;
  for (const i of steps) {
    if (verdicts(i).includes('clean')) t = Math.max(t ?? 0, tier(i));
    else if (s.edge === i) t = Math.max(t ?? 0, tier(i) - 1);
  }
  const easiest = Math.min(...steps.map(tier));
  const missedEasiest = steps.filter((i) => tier(i) === easiest).every((i) => verdicts(i).includes('not') && !verdicts(i).includes('almost') && !verdicts(i).includes('clean'));
  return { t, steps: run.skipped ? 0 : steps.length, missedEasiest: !run.skipped && missedEasiest, easiest };
}
const checkTier = (run: Extract<Run, { kind: 'check' }>): number | null => (run.verdict === 'clean' ? levelTierOf(run.level, run.spec) : null);

export interface AreaResult {
  t: number | null;
  steps: number;
}
/** §4.3: per area, the lower median over the sections that proved something; a clean check raises by max. */
export function areaResult(course: CourseId, area: string, runs: readonly Run[], setup: Setup): AreaResult | null {
  const ev = runs.flatMap((r) => (r.kind === 'section' ? [sectionEvidence(course, r, area, setup)] : [])).filter((e): e is Evidence => e !== null);
  const checks = runs.flatMap((r) => (r.kind === 'check' && r.area === area ? [checkTier(r)] : [])).filter((t): t is number => t !== null);
  const steps = ev.reduce((n, e) => n + e.steps, 0);
  const proven = ev.map((e) => e.t).filter((t): t is number => t !== null);
  if (proven.length) {
    proven.sort((a, b) => a - b);
    const med = proven[Math.floor((proven.length - 1) / 2)];
    return { t: Math.max(med, ...checks), steps };
  }
  if (checks.length) return { t: Math.max(...checks), steps };
  if (!ev.length) return null;
  if (ev.every((e) => e.steps === 0 && !e.missedEasiest)) return null;
  const easiest = Math.min(...ev.map((e) => e.easiest));
  const atEasiest = ev.filter((e) => e.easiest === easiest);
  return atEasiest.every((e) => e.missedEasiest) && easiest <= areaFirstTier(course, area) ? { t: 0, steps } : { t: null, steps };
}

/** §4.4 `into`: Technique sub-areas (families) proved now, kept from before unless ≥ 2 measured steps proved none. */
function intoAfter(course: CourseId, area: string, prev: PlacedRec | undefined, runs: readonly Run[], setup: Setup): string[] | undefined {
  if (area !== 'technique' || course === 'voice') return undefined;
  const proved = new Set<string>();
  const tried = new Map<string, number>();
  for (const r of runs) {
    if (r.kind !== 'section' || isVoiceStrand(r.x)) continue;
    const { x, s } = r;
    x.rungs.forEach((rung, i) => {
      if (areaOfRung(course, x, i) !== 'technique' || !measuredStep(course, x, s, i, setup)) return;
      const f = familyOfLevel(rung.level);
      if (!f) return;
      const first = subAreaFirstTier(course, f);
      const vs = logOf(s).filter((e) => e.i === i).map((e) => e.v);
      const t = vs.includes('clean') ? rungTier(x, i)! : s.edge === i ? rungTier(x, i)! - 1 : null;
      if (t !== null && t >= first) proved.add(f);
      if (!r.skipped) tried.set(f, (tried.get(f) ?? 0) + 1);
    });
  }
  const before = prev && !('gone' in prev) ? (prev.into ?? []) : [];
  const out = new Set<string>(proved);
  for (const f of before) if (!((tried.get(f) ?? 0) >= 2 && !proved.has(f))) out.add(f);
  return out.size ? [...out].sort() : undefined;
}

/** §4.4: the record a result writes for an area, or 'keep'. */
export function placedRecord(course: CourseId, area: string, r: AreaResult | null, prev: PlacedRec | undefined, at: string, into?: string[]): PlacedRec | 'keep' {
  if (r === null) return 'keep';
  const base = prev ? prev.at : undefined;
  const t = r.t === null ? null : snapDown(course, area, r.t);
  const lowering = isMeasured(prev) && (t === null || t < prev.t);
  if (lowering && r.steps < 2) return 'keep';
  if (r.steps === 0 && isPrior(prev) && (t === null || t < prev.t)) return 'keep';
  if (t === null) return isPrior(prev) || lowering ? { gone: true, src: 'test', at, ...(base ? { base } : {}) } : 'keep';
  return { t, src: 'test', at, ...(base ? { base } : {}), ...(into && into.length ? { into } : {}) };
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
  for (const ax of axesOf(course)) {
    if (ax.repertoire) continue;
    const r = areaResult(course, ax.id, runs, setup);
    if (r === null) continue;
    const before = prev[ax.id];
    const rec = placedRecord(course, ax.id, r, before, at, intoAfter(course, ax.id, before, runs, setup));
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
export function measuredFamilies(course: CourseId, runs: readonly Run[], setup: Setup): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const r of runs) {
    if (r.kind !== 'section' || r.skipped) continue;
    r.x.rungs.forEach((rung, i) => {
      if (!measuredStep(course, r.x, r.s, i, setup)) return;
      const f = isVoiceStrand(r.x) ? r.x.family : familyOfLevel((rung as { level: string }).level);
      const a = areaOfRung(course, r.x, i);
      if (!f || !a) return;
      if (!out.has(f)) out.set(f, new Set());
      out.get(f)!.add(a);
    });
  }
  return out;
}

/** §4.6 / §5.2: the areas with a measured family the test placed lower than its current start (one confirm row each). */
export function lowerRows(course: CourseId, cur: Partial<Record<string, number>>, next: Partial<Record<string, number>>, measured: ReadonlyMap<string, ReadonlySet<string>>): { area: string; families: string[] }[] {
  const by = new Map<string, string[]>();
  for (const [f, areas] of measured) {
    const v = next[f];
    if (typeof v !== 'number' || v >= (cur[f] ?? 1)) continue;
    for (const a of areas) by.set(a, [...(by.get(a) ?? []), f]);
  }
  const order = axesOf(course).map((a) => a.id);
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
export function migratePlacedTier(course: CourseId, starts: Partial<Record<string, number>>, strands: readonly (Strand | VoiceStrand)[], at: string, voicePlaced?: Partial<Record<string, readonly number[]>>): Record<string, PlacedRec> {
  const own = new Set<string>();
  for (const x of strands) for (const f of familiesOfStrand(x)) own.add(f);
  const perArea = new Map<string, number[]>();
  const into = new Set<string>();
  // SPEC-VOICE-2 §6.2 (review fix): a voice family counts when it has placed levels (`voicePlaced`), not by its start: a
  // translated v1 start can be 1 while v1 placed levels after it (v-time 3 → 2411, with 1101 and 1102 placed)
  const fams = course === 'voice' && voicePlaced ? [...new Set([...Object.keys(starts), ...Object.keys(voicePlaced)])] : Object.keys(starts);
  for (const f of fams) {
    const start = starts[f];
    const has = course === 'voice' && voicePlaced ? (voicePlaced[f]?.length ?? 0) > 0 : typeof start === 'number' && start > 1;
    if (!has || !own.has(f) || MIC_BLIND_FAMILIES.includes(f as FamilyId)) continue;
    for (const ax of axesOf(course)) {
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
