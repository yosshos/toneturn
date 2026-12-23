// Instrument area rank, Stage A (docs/SPEC-SKILL-MAP.md v7 §4.3–§4.5, docs/SPEC-PROGRESS-MODEL.md §2.2), the pure core.
// Catalogue-agnostic: the caller passes the axis's exercises (content tier per exercise) and its sticky pass records, so
// this file does not wait for SM phase 1 (axes.ts, LEVEL_HOME) or 2a (contentTierOf, the tier audit). The H8 rules are
// the harness's (measure/sim/rank.ts): `entryCeiling`, `rankRange`, the ≥ min(3, …) exercises / ≥ min(2, …) keys test,
// fix 1 (≥ 2 exercises) and the keys union; Stage A runs them without the tier guard (`RANK_FIX`, SM §4.7).
//
// API:
//   • `axisRankStageA(input)` → `AxisRankCore`: status (SM §4.4 `AxisStatus`), rank, the new rank high-water, the
//     band-ready tier, the display-only route waiver, and the bar to next (`barView`, never "0 of N", never full).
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
  /** SPEC-STANDARDS-LIBRARY §14.4: a tune with a verified public-domain melody (the melody slot's source). */
  melody?: boolean;
  /** SPEC-SOLO-PIANO v0.6 §10.2 item 2: the step's take holds an RH part over the LH (the `rh` condition's source). */
  rh?: boolean;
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
  /** Owner 2026-12-15 (passByAverage.ts): the record of an item whose sub-area passed the level by average, not by its own
   *  item pass. */
  avg?: true;
  /** SPEC-AREA-MEASURE §5: a fresh pass (first-contact attempts: By ear, Sight-reading, unseen blocks). */
  fresh?: true;
  /** SPEC-REPERTOIRE-READING §2.9 (b): a transfer record (`xfer:<family>:<tier>`, a clean passage of that family inside a
   *  piece run; library/transfer.ts). Counts XFER_WEIGHT in the breadth rule, never alone at a tier, never alone a rank. */
  transfer?: true;
  /** SPEC-SOLO-PIANO v0.6 §10.2 item 3: an also-record (`also:<sub>:<stepId>:<tier>`, alsoEvidence.ts): one item from its
   *  source, counted 1 in the breadth rule, but never alone at a tier and never alone a rank (EV E4: a second source). */
  also?: true;
  /** SPEC-LH-COMP-AXIS §4 (red team H1): records with the same `srcKey` are ONE source in the tier test, whatever their ids
   *  (an LH-comping record of every rung of a sub-area: `also:<sub>:lhcomp`). Absent: the record's own id is its source. */
  srcKey?: string;
  /** SPEC-STANDARDS-LIBRARY §14.4 (a tunes repertoire): the highest level of a clean direction-Role take of this tune that
   *  fills each slot (a head-only take: melody; an improvised take: improv; head–solo–head: both). Absent = none. */
  dirs?: { melody?: number; improv?: number };
  /** §14.6: the highest level of a clean direction-Role take of this tune played from memory. */
  memoryAt?: number;
  /** v1.8 §14.12: the home Solo sub-areas of this tune's clean realisation takes, each at its highest level. */
  solos?: Record<string, number>;
}

/** §2.9 (b): a transfer record counts this much of a drill pass in the breadth rule (context differs from the isolated
 *  drill [J]; the bps prior ρ = 0.92 already holds the tempo difference). */
export const XFER_WEIGHT = 0.5;

/** SPEC-AREA-MEASURE §2.2 (SM §4.4, REP §4.1): the named conditions of an axis beside breadth and keys — the band step
 *  (Comping, Time), the character step (Repertoire), the transfer step (Improvisation: from Level 2 one fresh `blk:`
 *  record at ≥ lo of t's range). Each per-tier step is waived where no available
 *  exercise can meet it at t. */
export type AxisCondition = 'band' | 'character' | 'transfer' | 'combo' | 'slow' | 'directions' | 'memory' | 'rh' | 'own' | 'span' | 'solos' | 'parts' | 'subs';
/** SPEC-SOLO-PIANO v0.6 §10.2 item 2: the `rh` step's first level when the caller does not give one (SubAreaDef.rhFrom). */
export const RH_FROM = 2;
/** SPEC-LEVELS-BY-COMBINATION R3 / R4: a per-tier condition the caller reads from the learner's combination and slow
 *  records (levelReq.ts). `source(t)` false = waived at t (below its first level, no combination offerable on this input,
 *  no slow take served), as the band step is waived with no source. */
export interface TierCheck {
  source: (t: number) => boolean;
  met: (t: number) => boolean;
}
export interface TierChecks {
  /** Owner 2026-12-20 (area-level-min-rule §1): the area is the MINIMUM of its required sub-areas — `met(t)` = every required,
   *  shown sub-area has its own level ≥ t (a required one the learner never touched counts as unmet); `source(t)` false =
   *  waived at t (no sub-area asks at t, or none has a step at t). The one tier test, beside combo and slow. */
  subs?: TierCheck;
  combo?: TierCheck;
  slow?: TierCheck;
  /** SPEC-STANDARDS-LIBRARY §14.4 the `directions` waivers beyond the melody source (which the exercises carry): the improv
   *  slot's source (an improvisation rule open at t) and the direction Role open at t. Absent = true. */
  improvSource?: (t: number) => boolean;
  dirRoleOpen?: (t: number) => boolean;
  /** §14.6 the `memory` condition applies from this level (absent: never). */
  memoryFrom?: number;
  /** SOLO v0.6 §10.2 item 2 the `rh` condition applies from this level (absent: RH_FROM). */
  rhFrom?: number;
  /** SPEC-STANDARDS-LIBRARY v1.8 §14.3 n: the items a level needs (a tunes repertoire's `tunesPerLevel`); absent: 3. The
   *  `own` condition reads ⌈n/2⌉ of them at their own level ≥ t (§14.3, asking fewer where fewer records allow). */
  need?: number;
  /** v1.8 §14.12 how many Solo sub-areas are open at t (the `solos` condition applies where ≥ 2 are). */
  soloSubsOpen?: (t: number) => number;
  /** SPEC-ETUDES §3.1 (the `parts` condition, beside character and memory): an area whose level t asks one item per
   *  required kind (Études, owner 2026-12-19: one étude of any kind at Levels 0–2, then one of each of two contrasting
   *  kinds). When set, at tier t the need is `requiredAt(t).length`, no key condition, the tier keeps its own range (no
   *  ≥ 2 grouping), and each required kind needs its own non-transfer record at ≥ t. Absent = today's rule. */
  parts?: TierParts;
}
export interface TierParts {
  /** The part an exercise or record id belongs to (null: none). */
  of: (exerciseId: string) => string | null;
  /** The kinds level t requires, in order; `PARTS_ANY` = a record of any kind. */
  requiredAt: (t: number) => string[];
}
/** A `requiredAt` token that any kind fills (Études Levels 0–2: one étude of any kind). */
export const PARTS_ANY = '*';
/** SPEC-ETUDES §3.1 the required kinds that no non-transfer record at ≥ t fills (the need line names them). Each record
 *  fills one token: a concrete kind first, the any-kind token with what is left. */
export function partsMissing(parts: TierParts, passes: readonly AxisPass[], t: number): string[] {
  const kinds = passes.filter((r) => !r.transfer && r.countsForRank !== false && r.tier >= t).map((r) => parts.of(r.exerciseId)).filter((k): k is string => k !== null);
  const req = parts.requiredAt(t);
  const pool = [...kinds];
  const left: string[] = [];
  for (const p of req.filter((x) => x !== PARTS_ANY)) {
    const i = pool.indexOf(p);
    if (i < 0) left.push(p);
    else pool.splice(i, 1);
  }
  for (const p of req.filter((x) => x === PARTS_ANY)) if (!pool.splice(0, 1).length) left.push(p);
  return left;
}

/** v1.8 §14.5 over any 2 consecutive levels all 3 classes, from this level. */
export const CLASS_SPAN_FROM = 3;
/** v1.8 §14.12 two DIFFERENT tunes with two different home Solo sub-areas at ≥ t (one sub-area per tune). */
export function solosOk(xs: readonly { id: string; solos?: Record<string, number> }[], t: number): boolean {
  const sets = xs.map((x) => Object.entries(x.solos ?? {}).filter(([, lv]) => lv >= t).map(([s]) => s));
  for (let i = 0; i < sets.length; i++) for (let j = 0; j < sets.length; j++) if (i !== j && xs[i].id !== xs[j].id) for (const a of sets[i]) for (const b of sets[j]) if (a !== b) return true;
  return false;
}

/** SPEC-STANDARDS-LIBRARY §14.4 `dirsOk`, beside `classesOk`: among the counted tunes, one fills the melody slot and a
 *  DIFFERENT one the improv slot (a head–solo–head tune fills either, one only). A waived slot asks nothing. Two lines, no
 *  matching library: with 2 slots a pair of distinct ids is enough. */
export function dirsOk(xs: readonly { id: string; dirs?: { melody?: number; improv?: number } }[], t: number, need: { melody: boolean; improv: boolean }): boolean {
  const mel = xs.filter((x) => (x.dirs?.melody ?? -1) >= t).map((x) => x.id);
  const imp = xs.filter((x) => (x.dirs?.improv ?? -1) >= t).map((x) => x.id);
  if (need.melody && need.improv) return mel.some((m) => imp.some((i) => i !== m));
  return (!need.melody || mel.length > 0) && (!need.improv || imp.length > 0);
}
/** §3.5 the transfer step applies from this level. */
export const TRANSFER_FROM = 2;
/** §2.1 the record prefix of an unseen improvisation block's fresh pass. */
export const BLOCK_PREFIX = 'blk:';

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
  /** The `combo` and `slow` conditions' per-tier checks (read only when `conditions` names them). */
  tierChecks?: TierChecks;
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
  bar: (BarView & { missing: ('exercise' | 'key' | 'band' | 'character' | 'period' | 'transfer' | 'combo' | 'slow' | 'melody' | 'improv' | 'memory' | 'round' | 'rh' | 'own' | 'span' | 'solo-sub' | 'part' | 'subarea')[]; waived?: ('melody' | 'improv' | 'rh')[]; parts?: string[] }) | null;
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
  // SPEC-AREA-MEASURE §3.12: an untagged piece fills no class (no `?? 'C'`); "outside the dominant period → C" only when
  // the piece's period is known
  const sets = xs.map((x) => new Set([...(x.cls ? [x.cls] : []), ...(x.period && dominant && x.period !== dominant ? ['C'] : [])]));
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) if (xs[i].id !== xs[j].id) for (const c of sets[i]) for (const d of sets[j]) if (c !== d) return true;
  return false;
}
const periodsOk = (xs: { period?: string }[]): boolean => new Set(xs.map((x) => x.period).filter(Boolean)).size >= 2;

/** The tier test of SM §4.4 at t (H8, fix 1, keys union) plus the named conditions (band, character); returns why it fails. */
function tierTest(ex: AxisExercise[], passes: AxisPass[], t: number, ceiling: number, o: RankOpts, conds: readonly AxisCondition[], checks?: CountingCheck[], creditDown = false, tc: TierChecks = {}) {
  const bandAxis = conds.includes('band');
  // SPEC-ETUDES §3.1: a parts area keeps the tier's own range (no ≥ 2 grouping), needs one item per required part, no keys
  const partsAxis = conds.includes('parts') && !!tc.parts;
  const rr = rankRange(ex, t, ceiling, partsAxis ? { ...o, minTwoExercises: false } : o);
  if (!rr) return null;
  const { lo, avail, downward } = rr;
  const n = tc.need ?? 3;
  const need0 = partsAxis ? tc.parts!.requiredAt(t).length : o.minTwoExercises ? (downward ? 2 : Math.max(2, Math.min(n, avail.length))) : Math.min(n, avail.length);
  // 2026-12-23: passing the last exercise of a level opens the next level's to count beside it (entryCeiling); it never asks
  // for more. A level with two exercises asked two while one was missing and three once both were passed: Time and Touch
  // Level 0 did not open with everything in them passed
  const own = partsAxis ? [] : avail.filter((e) => e.tier === t);
  const need = own.length >= 2 && own.every((e) => passes.some((p) => p.exerciseId === e.id && p.tier >= t)) ? Math.min(need0, own.length) : need0;
  const needKeys = partsAxis ? 0 : Math.min(2, keyUnion(avail).size);
  const above = passes.filter((p) => p.tier >= lo);
  // §2.9 (b) the transfer caps: a transfer cell counts XFER_WEIGHT of a drill pass (shown floored, never "1.5 of 3"); at
  // tier t it stands only beside a drill or a second family's cell; with no drill pass in range nothing ranks
  // (SPEC-LH-COMP-AXIS §4: records sharing a `srcKey` are one source — every LH-comping rung of a sub-area)
  const srcOf = (p: AxisPass): string => p.srcKey ?? p.exerciseId;
  const ids = new Map<string, { xfer: boolean; also: boolean }>();
  for (const p of above) ids.set(srcOf(p), { xfer: !!p.transfer, also: !!p.also });
  const haveW = [...ids.values()].reduce((s, x) => s + (x.xfer ? XFER_WEIGHT : 1), 0);
  const have = Math.floor(haveW + 1e-9);
  const atTp = above.filter((p) => (creditDown ? p.tier >= t : p.tier === t));
  // a transfer record or an also-record (SOLO v0.6 §10.2 item 3, EV E4) never stands alone at a tier or in a rank: beside a
  // drill pass of the sub-area's own, or a second source
  const atT = atTp.some((p) => !p.transfer && !p.also) || new Set(atTp.map(srcOf)).size >= 2;
  const drillIn = [...ids.values()].some((x) => !x.xfer && !x.also) || [...ids.entries()].filter(([, x]) => x.also).length >= 2;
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
  // §3.5 the transfer step (Improvisation): from Level 2 one fresh unseen-block record at ≥ lo; waived with no block in range
  const xferSource = conds.includes('transfer') && t >= TRANSFER_FROM && avail.some((e) => e.id.startsWith(BLOCK_PREFIX));
  const xferOk = !xferSource || above.some((p) => p.exerciseId.startsWith(BLOCK_PREFIX));
  // SPEC-LEVELS-BY-COMBINATION R3 (from Level 4 one mastered combination at the level) and R4 (Time: one mastered slow
  // record at the level's floor); each waived where the caller's source says no combination or slow take can be had
  const subsSource = conds.includes('subs') && !!tc.subs?.source(t);
  const subsOk = !subsSource || tc.subs!.met(t);
  const comboSource = conds.includes('combo') && !!tc.combo?.source(t);
  const comboOk = !comboSource || tc.combo!.met(t);
  const slowSource = conds.includes('slow') && !!tc.slow?.source(t);
  const slowOk = !slowSource || tc.slow!.met(t);
  // SPEC-STANDARDS-LIBRARY §14.4 both directions (a tunes repertoire): the melody slot needs an available tune with a PD
  // melody, the improv slot an open improvisation rule; both need the direction Role open. Waived slots are shown (`waived`)
  const dirAxis = conds.includes('directions') && (tc.dirRoleOpen?.(t) ?? true);
  const melSource = dirAxis && (avail as AxisExercise[]).some((e) => e.melody);
  const impSource = dirAxis && (tc.improvSource?.(t) ?? true);
  const tunes = [...new Map(above.map((p) => [p.exerciseId, { id: p.exerciseId, dirs: p.dirs, memoryAt: p.memoryAt }])).values()];
  const dirOk = !(melSource || impSource) || dirsOk(tunes, t, { melody: melSource, improv: impSource });
  // what to name when it fails: each slot no tune fills; else (one tune fills both, and fills one only) one more tune in
  // the improvised direction, which any tune can take (a melody needs a PD head)
  const dirMissing: ('melody' | 'improv')[] = [];
  if (!dirOk) {
    if (melSource && !tunes.some((x) => (x.dirs?.melody ?? -1) >= t)) dirMissing.push('melody');
    if (impSource && !tunes.some((x) => (x.dirs?.improv ?? -1) >= t)) dirMissing.push('improv');
    if (!dirMissing.length) dirMissing.push(impSource ? 'improv' : 'melody');
  }
  const dirWaived: ('melody' | 'improv')[] = conds.includes('directions') ? [...(melSource ? [] : ['melody' as const]), ...(impSource ? [] : ['improv' as const])] : [];
  // §14.6 from memory: from `memoryFrom`, one counted tune with a clean direction-Role take from memory at ≥ t
  const memSource = conds.includes('memory') && tc.memoryFrom !== undefined && t >= tc.memoryFrom;
  const memOk = !memSource || tunes.some((x) => (x.memoryAt ?? -1) >= t);
  // SOLO v0.6 §10.2 item 2 (beside classesOk): from rhFrom a pass at t needs one item at ≥ t whose take held the RH over
  // the LH; waived, and shown, where no such item is available in range (the learner's track has none at t)
  const rhAxis = conds.includes('rh') && t >= (tc.rhFrom ?? RH_FROM);
  const rhIds = new Set((avail as AxisExercise[]).filter((e) => e.rh).map((e) => e.id));
  const rhSource = rhAxis && rhIds.size > 0;
  const rhOk = !rhSource || above.some((p) => rhIds.has(p.exerciseId) && p.tier >= t);
  const rhWaived = rhAxis && !rhSource;
  // SPEC-STANDARDS-LIBRARY v1.8 §14.3 at least ⌈n/2⌉ of the counted items at their own level ≥ t (the exercise's tier),
  // asking fewer where fewer such records are available (none available: waived)
  const exTier = new Map(ex.map((e) => [e.id, e.tier]));
  const needOwn = conds.includes('own') ? Math.min(Math.ceil(n / 2), avail.filter((e) => e.tier >= t).length) : 0;
  const ownSource = needOwn > 0;
  const ownOk = !ownSource || [...ids.keys()].filter((id) => (exTier.get(id) ?? -1) >= t).length >= needOwn;
  // v1.8 §14.5 over any 2 consecutive levels all 3 classes: from CLASS_SPAN_FROM the classes of the items counted at t and
  // t − 1 hold A, B and C; waived where the records available at the two levels cannot cover a class
  const spanAxis = conds.includes('span') && t >= CLASS_SPAN_FROM;
  const prevAvail = spanAxis ? (rankRange(ex, t - 1, ceiling, o)?.avail ?? []) : [];
  const spanSource = spanAxis && new Set([...avail, ...prevAvail].map((e) => (e as AxisExercise).cls).filter(Boolean)).size >= 3;
  const spanOk = !spanSource || new Set(passes.filter((p) => p.tier >= t - 1).map((p) => p.cls).filter(Boolean)).size >= 3;
  // v1.8 §14.12 the counted items' realisation takes cover ≥ min(2, n) open Solo sub-areas, one per item; waived where
  // fewer than 2 are open at t (shown on the bar)
  const solosSource = conds.includes('solos') && n >= 2 && (tc.soloSubsOpen?.(t) ?? 0) >= 2;
  const solosPass = !solosSource || solosOk([...new Map(above.map((p) => [p.exerciseId, { id: p.exerciseId, solos: p.solos }])).values()], t);
  // SPEC-ETUDES §3.1 every required part has a non-transfer record of its own at ≥ t
  const partsLeft = partsAxis ? partsMissing(tc.parts!, passes, t) : [];
  const partsOk = !partsLeft.length;
  const core = haveW >= Math.max(1, need) - 1e-9 && atT && drillIn && keys >= needKeys && guardOk && clsOk && perOk && xferOk && comboOk && slowOk && dirOk && memOk && rhOk && ownOk && spanOk && solosPass && partsOk && subsOk;
  // (the bar counts parts filled, never two études of one part as two)
  return { need, have: partsAxis ? need - partsLeft.length : have, haveW, drillIn, needKeys, keys, atT, bandSource, bandOk, clsSource, clsOk, perSource, perOk, xferSource, xferOk, comboSource, comboOk, slowSource, slowOk, dirSource: melSource || impSource, dirOk, dirMissing, dirWaived, memSource, memOk, rhSource, rhOk, rhWaived, ownSource, ownOk, spanSource, spanOk, solosSource, solosOk: solosPass, subsSource, subsOk, partsAxis, partsOk, partsLeft, core, pass: core && bandOk };
}

/** What tier t still lacks under the same tier test the rank uses (the Repertoire shelf reads it, §6.1: which named
 *  condition a piece would fill). Null when tier t has no range. Pure. */
export interface TierGaps {
  need: number;
  have: number;
  keys: number;
  needKeys: number;
  missing: ('exercise' | 'key' | 'character' | 'period' | 'melody' | 'improv' | 'memory' | 'rh' | 'own' | 'span' | 'solo-sub' | 'part' | 'subarea')[];
  /** SPEC-ETUDES §3.1 the required parts still missing at t (in order). */
  parts?: string[];
  /** §14.4 the direction slots waived at t (no source), shown, never silent; SOLO §10.2 item 2 the RH step likewise. */
  waived: ('melody' | 'improv' | 'rh')[];
  core: boolean;
}
export function tierGaps(exercises: AxisExercise[], passes: AxisPass[], t: number, conditions: AxisCondition[] = [], creditDown = false, tierChecks?: TierChecks): TierGaps | null {
  const r = tierTest(exercises, passes.filter(counting), t, t, RANK_FIX, conditions, undefined, creditDown, tierChecks);
  if (!r) return null;
  const missing: TierGaps['missing'] = [];
  if (r.haveW < r.need - 1e-9 || !r.atT || !r.drillIn) missing.push('exercise');
  if (r.keys < r.needKeys) missing.push('key');
  if (r.clsSource && !r.clsOk) missing.push('character');
  if (r.perSource && !r.perOk) missing.push('period');
  missing.push(...r.dirMissing);
  if (r.memSource && !r.memOk) missing.push('memory');
  if (r.rhSource && !r.rhOk) missing.push('rh');
  if (r.ownSource && !r.ownOk) missing.push('own');
  if (r.spanSource && !r.spanOk) missing.push('span');
  if (r.solosSource && !r.solosOk) missing.push('solo-sub');
  if (r.subsSource && !r.subsOk) missing.push('subarea');
  if (!r.partsOk) missing.push('part');
  return { need: r.need, have: r.have, keys: r.keys, needKeys: r.needKeys, missing, waived: [...r.dirWaived, ...(r.rhWaived ? ['rh' as const] : [])], core: r.core, ...(r.partsAxis ? { parts: r.partsLeft } : {}) };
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
      const r = tierTest(i.exercises, passes, tiers[k], ceil, o, conds, i.checks, !!i.creditDown, i.tierChecks);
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
    const r = tierTest(i.exercises, passes, next, Math.max(ceiling, next), o, conds, i.checks, !!i.creditDown, i.tierChecks);
    if (r) {
      const missing: NonNullable<AxisRankCore['bar']>['missing'] = [];
      if (r.haveW < r.need - 1e-9 || !r.atT || !r.drillIn) missing.push('exercise');
      if (r.keys < r.needKeys) missing.push('key');
      if (r.bandSource && !r.bandOk) missing.push('band');
      if (r.clsSource && !r.clsOk) missing.push('character');
      if (r.perSource && !r.perOk) missing.push('period');
      if (r.xferSource && !r.xferOk) missing.push('transfer');
      if (r.comboSource && !r.comboOk) missing.push('combo');
      if (r.slowSource && !r.slowOk) missing.push('slow');
      missing.push(...r.dirMissing);
      if (r.memSource && !r.memOk) missing.push('memory');
      if (r.rhSource && !r.rhOk) missing.push('rh');
      if (r.ownSource && !r.ownOk) missing.push('own');
      if (r.spanSource && !r.spanOk) missing.push('span');
      if (r.solosSource && !r.solosOk) missing.push('solo-sub');
      if (r.subsSource && !r.subsOk) missing.push('subarea');
      if (!r.partsOk) missing.push('part');
      const apply = (r.needKeys > 1 ? 1 : 0) + (r.bandSource ? 1 : 0) + (r.clsSource ? 1 : 0) + (r.perSource ? 1 : 0) + (r.xferSource ? 1 : 0) + (r.comboSource ? 1 : 0) + (r.slowSource ? 1 : 0) + (r.dirSource ? 1 : 0) + (r.memSource ? 1 : 0) + (r.rhSource ? 1 : 0) + (r.ownSource ? 1 : 0) + (r.spanSource ? 1 : 0) + (r.solosSource ? 1 : 0) + (r.subsSource ? 1 : 0);
      const met = (r.needKeys > 1 && r.keys >= r.needKeys ? 1 : 0) + (r.bandSource && r.bandOk ? 1 : 0) + (r.clsSource && r.clsOk ? 1 : 0) + (r.perSource && r.perOk ? 1 : 0) + (r.xferSource && r.xferOk ? 1 : 0) + (r.comboSource && r.comboOk ? 1 : 0) + (r.slowSource && r.slowOk ? 1 : 0) + (r.dirSource && r.dirOk ? 1 : 0) + (r.memSource && r.memOk ? 1 : 0) + (r.rhSource && r.rhOk ? 1 : 0) + (r.ownSource && r.ownOk ? 1 : 0) + (r.spanSource && r.spanOk ? 1 : 0) + (r.solosSource && r.solosOk ? 1 : 0) + (r.subsSource && r.subsOk ? 1 : 0);
      const bv = barView({ next, have: Math.min(r.have, r.need), need: r.need, conditions: { apply, met }, barHW: rank === null || i.barHW?.next === next ? i.barHW : null, atTop: false });
      const waived = [...r.dirWaived, ...(r.rhWaived ? ['rh' as const] : [])];
      if (bv) bar = { ...bv, missing, ...(waived.length ? { waived } : {}), ...(r.partsAxis ? { parts: r.partsLeft } : {}) };
    }
  }
  return { status, rank, rankHW, shownRank, ready: bandReady ? ready : null, placed, top, bandWaived: waived, bar, provisional: i.stage !== 'B' };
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

/** SM §4.8: the sticky pass store, union by (exerciseId, key, hand) keeping the earliest `at` (owner 2026-12-12: a pass
 *  is credited to the hand that played it, so a right-hand and a left-hand pass of one step in one key are two records;
 *  an untagged record written before the hand field keeps its own slot); Repertoire records (`rep:`) by
 *  `mergeRepPasses` (max tier). Idempotent and order-free. */
export function mergePassRecords<P extends PassRecord>(a: readonly P[], b: readonly P[]): P[] {
  const m = new Map<string, P>();
  // a Repertoire record and a Touch / Time cell record (SPEC-LEVELS-BY-COMBINATION R1: one record per unit, its tier the
  // highest its takes reached) merge by id keeping the max tier
  const isRep = (p: P) => p.exerciseId.startsWith('rep:') || p.exerciseId.startsWith('cell:');
  for (const p of mergeRepPasses([...a, ...b].filter(isRep), [])) m.set(p.exerciseId, p);
  for (const p of [...a, ...b]) {
    if (isRep(p)) continue;
    const k = `${p.exerciseId}|${p.key}|${p.hand ?? ''}`;
    const cur = m.get(k);
    // SPEC-REPERTOIRE-READING §3.3 (P5): a Sight-reading level's record carries the tier its attempts were read at (the
    // tempo factor); a later, higher one stands (a high-water, never lowered), else the earliest
    const readHigher = cur && p.exerciseId.startsWith('read:') && p.tier !== cur.tier;
    if (!cur || (readHigher ? p.tier > cur.tier : p.at < cur.at)) m.set(k, p);
  }
  // the migration of untagged records (practice/passHand.ts tagPassHands): an untagged record is the same pass as a
  // tagged one of its (exercise, key) dated at or before it, so it goes once that tagged record is stored
  const tagged = new Map<string, number>();
  for (const p of m.values()) if (p.hand && !isRep(p)) tagged.set(`${p.exerciseId}|${p.key}`, Math.min(tagged.get(`${p.exerciseId}|${p.key}`) ?? Infinity, p.at));
  if (tagged.size) for (const [k, p] of m) if (!p.hand && !isRep(p) && (tagged.get(`${p.exerciseId}|${p.key}`) ?? Infinity) <= p.at) m.delete(k);
  return [...m.values()].sort((x, y) => x.at - y.at || (x.exerciseId < y.exerciseId ? -1 : x.exerciseId > y.exerciseId ? 1 : (x.hand ?? '') < (y.hand ?? '') ? -1 : 1));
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
