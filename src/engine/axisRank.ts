// Instrument area rank, Stage A (docs/SPEC-SKILL-MAP.md v7 §4.3–§4.5, docs/SPEC-PROGRESS-MODEL.md §2.2), the pure core.
// Catalogue-agnostic: the caller passes the axis's exercises (content tier per exercise) and its sticky pass records, so
// this file does not wait for SM phase 1 (axes.ts, LEVEL_HOME) or 2a (contentTierOf, the tier audit). The H8 rules are
// the harness's (measure/sim/rank.ts): `entryCeiling`, `rankRange`, the ≥ min(3, …) exercises / ≥ min(2, …) keys test,
// fix 1 (≥ 2 exercises) and the keys union; Stage A runs them without the tier guard (`RANK_FIX`, SM §4.7).
//
// API:
//   • `axisRankStageA(input)` → `AxisRankCore`: status (SM §4.4 `AxisStatus`), rank, the new rank high-water, the
//     band-ready tier, the display-only route waiver, and the bar to next (`barView`, never "0 of N", never full).
//   • `techniqueRank(subRanks)`: the 2nd-best sub-area (SM §4.3); one sub-area → that one.
//   • `instrumentAreaLevel(…)`: the `AreaLevel` row (progressModel.ts) from a rank, the shown high-water and placement.
//   • `mergePassRecords()`: the sticky pass store's union (SM §4.8: by (exerciseId, key), earliest `at`).
// Stage B (`RANK_GUARDED` with cold checks) is SM phase 7; `stage: 'B'` callers pass `checks` and get the guarded rule.

import { entryCeiling, keyUnion, nonEmptyTiers, passedExerciseIds, rankRange, RANK_FIX, RANK_GUARDED, tierGuardOk, type CountingCheck, type Exercise, type PassRecord, type RankOpts } from './measure/sim/rank';
import { areaShown, barView, type AreaLevel, type AxisStatus, type BarView } from './progressModel';
import type { CourseId } from './courses';

export type { Exercise, PassRecord } from './measure/sim/rank';

/** An exercise of an axis with SM's band capability (a charted drill carried by, or offered with, the band). */
export interface AxisExercise extends Exercise {
  bandCapable?: boolean;
  /** Repertoire (SPEC-REPERTOIRE-READING §2.6): the piece's character class and its period or style. */
  cls?: 'A' | 'B' | 'C';
  period?: string;
}
/** A sticky pass record with the band flag (a passing take with the band or drums heard). */
export interface AxisPass extends PassRecord {
  band?: boolean;
  /** SM §4.3 full click only: thinned-click or lens takes never count toward a rank pass (absent = full click). */
  fullClick?: boolean;
  /** SPEC-VOICE-2 §4.3, voice only: 'legacy' = a level in `vocal.passed` recorded once at the first start of the build;
   *  'warm' = a later pass with its warm evidence (2 passing takes on 2 local days). Informational; counted alike. */
  source?: 'warm' | 'legacy';
  /** Repertoire (SPEC-REPERTOIRE-READING §5): the piece's character class, period or style, and the record's source. */
  cls?: 'A' | 'B' | 'C';
  period?: string;
  src?: 'piece' | 'teacher' | 'std';
}

/** SM §4.4 / SPEC-REPERTOIRE-READING §4.1: the named conditions of an axis beside breadth and keys — the band step
 *  (Comping, Time) and the character step (Repertoire). */
export type AxisCondition = 'band' | 'character';

export interface StageAInput {
  exercises: AxisExercise[];
  passes: AxisPass[];
  /** The stored rank high-water (`rankHW`, merge max). */
  rankHW: number | null;
  /** `placedTier` (SPEC-LEVEL-TEST); null = none. */
  placedTier: number | null;
  /** The course top (8; voice 7). */
  courseTop: number;
  /** Any take on this axis (for not-started vs started). */
  started: boolean;
  /** The axis's named conditions (SM §4.4 band step: Comping, Time; SPEC-REPERTOIRE-READING §2.6 character: Repertoire). */
  conditions?: AxisCondition[];
  /** SPEC-REPERTOIRE-READING §2.6 rule 1 (Repertoire): a record at tier T also stands at every tier below ("a piece credited
   *  at Level 4 also counts toward 2"), so the "≥ 1 pass at tier t" step is met by any record at ≥ t. */
  creditDown?: boolean;
  /** This device: a band route (MIDI or headphones), and whether the synced take log holds a band / drums take in 60 days. */
  route?: { band: boolean; recentBandTake: boolean };
  /** Chord-melody's `opens-later` (SM §4.5): true while its lowest tier is above the related rank + 1. */
  opensLater?: boolean;
  /** The stored `barHW` for this axis. */
  barHW?: { next: number; into: number } | null;
  /** 'B' = the guarded rule with cold checks (SM phase 7). */
  stage?: 'A' | 'B';
  checks?: CountingCheck[];
}

export interface AxisRankCore {
  status: AxisStatus;
  /** max(rankHW, derived with every rule met). */
  rank: number | null;
  /** The high-water to store: never lifted by a route-only waiver. */
  rankHW: number | null;
  /** Rank or the route-waived tier ("measured without the band"); display only. */
  shownRank: number | null;
  /** `band-ready`: the tier that passes everything but the band take. */
  ready: number | null;
  placed: number | null;
  /** The highest non-empty available tier (`material-top` when the rank sits there below the course top). */
  top: number | null;
  bandWaived: 'no-source' | 'route' | null;
  bar: (BarView & { missing: ('exercise' | 'key' | 'band' | 'character' | 'period' | 'round')[] }) | null;
  provisional: boolean;
}

const counting = (p: AxisPass): boolean => p.countsForRank !== false && p.fullClick !== false;

/** SPEC-REPERTOIRE-READING §2.6 the character classes from Level 2: two DIFFERENT pieces of two different classes (a piece
 *  outside the dominant period or style also counts as class C); from Level 4 also ≥ 2 periods or styles. */
export const CHARACTER_FROM = 2;
export const PERIODS_FROM = 4;
function classesOk(xs: { id: string; cls?: string; period?: string }[]): boolean {
  const counts = new Map<string, number>();
  for (const x of xs) if (x.period) counts.set(x.period, (counts.get(x.period) ?? 0) + 1);
  const dominant = [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  const sets = xs.map((x) => new Set([x.cls ?? 'C', ...(x.period && dominant && x.period !== dominant ? ['C'] : [])]));
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) if (xs[i].id !== xs[j].id) for (const c of sets[i]) for (const d of sets[j]) if (c !== d) return true;
  return false;
}
const periodsOk = (xs: { period?: string }[]): boolean => new Set(xs.map((x) => x.period).filter(Boolean)).size >= 2;

/** The tier test of SM §4.4 at t (H8, fix 1, keys union) plus the named conditions (band, character); returns why it fails. */
function tierTest(ex: AxisExercise[], passes: AxisPass[], t: number, ceiling: number, o: RankOpts, conds: readonly AxisCondition[], checks?: CountingCheck[], creditDown = false) {
  const bandAxis = conds.includes('band');
  const rr = rankRange(ex, t, ceiling, o);
  if (!rr) return null;
  const { lo, avail, downward } = rr;
  const need = o.minTwoExercises ? (downward ? 2 : Math.max(2, Math.min(3, avail.length))) : Math.min(3, avail.length);
  const needKeys = Math.min(2, keyUnion(avail).size);
  const above = passes.filter((p) => p.tier >= lo);
  const have = new Set(above.map((p) => p.exerciseId)).size;
  const atT = above.some((p) => (creditDown ? p.tier >= t : p.tier === t));
  const keys = new Set(above.filter((p) => p.key !== null).map((p) => p.key)).size;
  const availIds = new Set(avail.map((e) => e.id));
  const bandSource = bandAxis && t >= 2 && (avail as AxisExercise[]).some((e) => e.bandCapable);
  const bandOk = !bandSource || above.some((p) => p.band && availIds.has(p.exerciseId));
  // Stage B only: the harness's tier guard on the pooled cold-check record (SM phase 7).
  const guardOk = o.tierGuard && checks ? tierGuardOk(checks, lo, t, o.tierGuard) : true;
  // the character step (Repertoire): applies from Level 2 / Level 4 where the available pieces can meet it (no source:
  // waived, as the band step)
  const charAxis = conds.includes('character');
  const pieces = [...new Map(above.map((p) => [p.exerciseId, { id: p.exerciseId, cls: p.cls, period: p.period }])).values()];
  const availPieces = (avail as AxisExercise[]).map((e) => ({ id: e.id, cls: e.cls, period: e.period }));
  const clsSource = charAxis && t >= CHARACTER_FROM && classesOk(availPieces);
  const perSource = charAxis && t >= PERIODS_FROM && periodsOk(availPieces);
  const clsOk = !clsSource || classesOk(pieces);
  const perOk = !perSource || periodsOk(pieces);
  const core = have >= Math.max(1, need) && atT && keys >= needKeys && guardOk && clsOk && perOk;
  return { need, have, needKeys, keys, atT, bandSource, bandOk, clsSource, clsOk, perSource, perOk, core, pass: core && bandOk };
}

/** What tier t still lacks under the same tier test the rank uses (the Repertoire shelf reads it, §6.1: which named
 *  condition a piece would fill). Null when tier t has no range. Pure. */
export interface TierGaps {
  need: number;
  have: number;
  keys: number;
  needKeys: number;
  missing: ('exercise' | 'key' | 'character' | 'period')[];
  core: boolean;
}
export function tierGaps(exercises: AxisExercise[], passes: AxisPass[], t: number, conditions: AxisCondition[] = [], creditDown = false): TierGaps | null {
  const r = tierTest(exercises, passes.filter(counting), t, t, RANK_FIX, conditions, undefined, creditDown);
  if (!r) return null;
  const missing: TierGaps['missing'] = [];
  if (r.have < r.need || !r.atT) missing.push('exercise');
  if (r.keys < r.needKeys) missing.push('key');
  if (r.clsSource && !r.clsOk) missing.push('character');
  if (r.perSource && !r.perOk) missing.push('period');
  return { need: r.need, have: r.have, keys: r.keys, needKeys: r.needKeys, missing, core: r.core };
}

/** SM §4.4 Stage A (or B with `checks`): rank, band step, route waiver, statuses and the bar. Pure. */
export function axisRankStageA(i: StageAInput): AxisRankCore {
  const o = i.stage === 'B' ? RANK_GUARDED : RANK_FIX;
  const conds = i.conditions ?? [];
  const passes = i.passes.filter(counting);
  const placed = i.placedTier;
  const tiers = nonEmptyTiers(i.exercises);
  const top = tiers.length ? tiers[tiers.length - 1] : null;
  if (i.opensLater) return { status: 'opens-later', rank: i.rankHW, rankHW: i.rankHW, shownRank: i.rankHW, ready: null, placed, top, bandWaived: null, bar: null, provisional: i.stage !== 'B' };
  // SM §4.4 "Entry": the ceiling from max(rankHW, ready) — computed first without the band to find `ready`.
  const passedIds = passedExerciseIds(passes);
  const scan = (ceil: number): { derived: number | null; ready: number | null; waived: 'no-source' | null } => {
    let ready: number | null = null;
    for (let k = tiers.length - 1; k >= 0; k--) {
      const r = tierTest(i.exercises, passes, tiers[k], ceil, o, conds, i.checks, !!i.creditDown);
      if (!r || !r.core) continue;
      if (r.bandOk) return { derived: tiers[k], ready, waived: !r.bandSource && conds.includes('band') && tiers[k] >= 2 ? 'no-source' : null };
      if (ready === null) ready = tiers[k];
    }
    return { derived: null, ready, waived: null };
  };
  let ceiling = entryCeiling(i.exercises, placed ?? 0, i.rankHW, passedIds);
  let sc = scan(ceiling);
  if (sc.ready !== null && sc.ready > (i.rankHW ?? -1)) {
    ceiling = entryCeiling(i.exercises, placed ?? 0, Math.max(i.rankHW ?? -1, sc.ready), passedIds);
    sc = scan(ceiling);
  }
  const { derived, ready } = sc;
  let waived: 'no-source' | 'route' | null = sc.waived;
  const rankHW = derived === null ? i.rankHW : Math.max(i.rankHW ?? -1, derived);
  const rank = rankHW;
  // Route (SM §4.4): no band route on this device and no band take in 60 days → display-only waiver; never lifts rankHW.
  let shownRank = rank;
  if (ready !== null && (rank === null || ready > rank) && i.route && !i.route.band && !i.route.recentBandTake) {
    shownRank = ready;
    waived = 'route';
  }
  const bandReady = ready !== null && (rank === null || ready > rank) && waived !== 'route';
  let status: AxisStatus;
  if (rank === null && !bandReady) status = i.started || passes.length ? 'started' : 'not-started';
  else if (bandReady) status = 'band-ready';
  else if (top !== null && rank !== null && rank >= top && top < i.courseTop) status = 'material-top';
  else status = 'ranked';
  // The bar to the next non-empty tier above the shown rank (SM §4.5); none at material-top or the course top.
  let bar: AxisRankCore['bar'] = null;
  const base = shownRank ?? -1;
  const next = tiers.find((t) => t > base);
  if (status !== 'material-top' && next !== undefined && base < i.courseTop) {
    const r = tierTest(i.exercises, passes, next, Math.max(ceiling, next), o, conds, i.checks, !!i.creditDown);
    if (r) {
      const missing: ('exercise' | 'key' | 'band' | 'character' | 'period')[] = [];
      if (r.have < r.need || !r.atT) missing.push('exercise');
      if (r.keys < r.needKeys) missing.push('key');
      if (r.bandSource && !r.bandOk) missing.push('band');
      if (r.clsSource && !r.clsOk) missing.push('character');
      if (r.perSource && !r.perOk) missing.push('period');
      const apply = (r.needKeys > 1 ? 1 : 0) + (r.bandSource ? 1 : 0) + (r.clsSource ? 1 : 0) + (r.perSource ? 1 : 0);
      const met = (r.needKeys > 1 && r.keys >= r.needKeys ? 1 : 0) + (r.bandSource && r.bandOk ? 1 : 0) + (r.clsSource && r.clsOk ? 1 : 0) + (r.perSource && r.perOk ? 1 : 0);
      const bv = barView({ next, have: Math.min(r.have, r.need), need: r.need, conditions: { apply, met }, barHW: rank === null || i.barHW?.next === next ? i.barHW : null, atTop: false });
      if (bv) bar = { ...bv, missing };
    }
  }
  return { status, rank, rankHW, shownRank, ready: bandReady ? ready : null, placed, top, bandWaived: waived, bar, provisional: i.stage !== 'B' };
}

/** SM §4.3: Technique's rank is the 2nd-best sub-area's rank; with one sub-area (drums), that one. */
export function techniqueRank(subRanks: (number | null)[]): number | null {
  if (subRanks.length === 1) return subRanks[0];
  const s = subRanks.map((r) => (r === null ? -1 : r)).sort((a, b) => b - a);
  return s.length < 2 || s[1] < 0 ? null : s[1];
}

/** SPEC-REPERTOIRE-READING §2.6 / §5: Repertoire records (`rep:`) merge by exerciseId keeping the MAX tier (a piece
 *  learned again at a higher tempo upgrades its one record), then the earliest `at` for that tier. */
export function mergeRepPasses<P extends PassRecord>(a: readonly P[], b: readonly P[]): P[] {
  const m = new Map<string, P>();
  for (const p of [...a, ...b]) {
    const cur = m.get(p.exerciseId);
    if (!cur || p.tier > cur.tier || (p.tier === cur.tier && p.at < cur.at)) m.set(p.exerciseId, p);
  }
  return [...m.values()];
}

/** SM §4.8: the sticky pass store, union by (exerciseId, key) keeping the earliest `at`; Repertoire records (`rep:`) by
 *  `mergeRepPasses` (max tier). Idempotent and order-free. */
export function mergePassRecords<P extends PassRecord>(a: readonly P[], b: readonly P[]): P[] {
  const m = new Map<string, P>();
  const isRep = (p: P) => p.exerciseId.startsWith('rep:');
  for (const p of mergeRepPasses([...a, ...b].filter(isRep), [])) m.set(p.exerciseId, p);
  for (const p of [...a, ...b]) {
    if (isRep(p)) continue;
    const k = `${p.exerciseId}|${p.key}`;
    const cur = m.get(k);
    if (!cur || p.at < cur.at) m.set(k, p);
  }
  return [...m.values()].sort((x, y) => x.at - y.at || (x.exerciseId < y.exerciseId ? -1 : 1));
}

/**
 * The instrument `AreaLevel` row (PM §2.2): shown = max(shownHW, Stage A rank) through `areaShown`; the placement stays
 * hollow; the bar from the core. `lastUp` is read from the level-up log by the caller.
 */
export function instrumentAreaLevel(course: CourseId, area: string, core: AxisRankCore, shownHW: number | null, courseTop: number, lastUp: string | null = null, counted = true): { row: AreaLevel; shownHW: number | null; rose: boolean } {
  const s = areaShown({ stage: core.provisional ? 'A' : 'B', shownHW, rankA: core.rank, rankB: core.rank });
  const atTop = s.level !== null && s.level >= courseTop;
  const row: AreaLevel = {
    course,
    area,
    level: s.level,
    top: courseTop,
    status: core.status,
    placed: core.placed,
    provisional: s.provisional,
    bar: atTop || !core.bar ? null : { next: core.bar.next, have: core.bar.have, need: core.bar.need, into: core.bar.into, missing: core.bar.missing },
    counted,
    basis: s.basis,
    lastUp,
  };
  return { row, shownHW: s.shownHW, rose: s.rose };
}
