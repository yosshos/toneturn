// The key session's sub-area gate (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §3.3, chunk B3). Pure.
//
// A step opens in a session at the learner's level IN ITS SUB-AREA, not at one technique tier for every exercise:
//   • gate level: the sub-area's level when it has evidence, else one under the area level or the placement, whichever
//     is higher (`subGatesFrom`; the caller reads the levels from the progress view, progressView `subLevels` on the
//     area rows). Without gates (tests, guitar, bass) every sub-area's gate is the caller's tier.
//   • window: a step opens when its level ≤ gate + 1 (the stretch: the challenge keeps rising while the rank waits) and
//     stays offered for review down to gate − 2. Empty levels are skipped (red team #15): when level gate + 1 has no
//     content in the sub-area, the next level that has content is the top of the window. A sub-area below its first
//     level opens once gate + 1 reaches the first level (the area level reaches first − 1).
//   • a rung's level: its `min`, which is its step's content tier (owner 2026-12-18: derived where the ladder is built —
//     topLadder.ts rungLevel, the sub-area rungs, the licks, the piano style rungs; tests/byKeyRungs.test.ts BK2), or
//     for an nps speed step / a view its own written tier.
//   • `rungSubOf`: the rung's sub-area (STEP_SUB); the player's licks (block G) are vocabulary; a rung outside STEP_SUB
//     (guitar, bass) groups by its block, so the one picker runs on every instrument.
//   • Block R (the by-ear call in the key) is the fresh slot's place (B3b): it keeps its own tier rule and is never in
//     the key round (fresh items keep their own rotation, §3.4) — `FRESH_GROUP`.

import { contentTier } from '../contentTier';
import { courseOfSub, firstLevelOf, STEP_SUB, SUB_AREA, SUB_COURSE, subAreasOf, subInTrack, type AreaIdOfSub, type SubId } from '../subAreas';
import { stepsOfSub } from '../subAreaLevels';
import type { TrackId } from '../styles';
import { gapShares } from '../variation/rank';
import { PLACED_REVIEW, placedFloor, workingLevel } from '../workingLevel';
import { type CourseId } from '../registry';

/** The gate level per sub-area (absent sub-areas: the caller's tier). SPEC-TRACKS §3, §5: `byTrack` holds a V sub-area's
 *  level in each of the learner's tracks (a V item opens at its own track's level; S and O items read the plain row). */
export type SubGates = Partial<Record<SubId, number>> & {
  byTrack?: Partial<Record<TrackId, Partial<Record<SubId, number>>>>;
  /** The MEASURED level per sub-area (its own evidence; the gate's fallbacks left out): the level-gap term reads these
   *  (subGapShares), never a fallback (a fallback one under the area would read as a gap of one level everywhere). */
  levels?: Partial<Record<SubId, number>>;
  /** SPEC-CONTENT-PREREQ A.1 (known.ts): the two sources of `levels` apart — the latest level test's placed level … */
  placedSubs?: Partial<Record<SubId, number>>;
  /** … and the sub-area's own practice level (the "by" of a known ref: placed or practice). */
  ownSubs?: Partial<Record<SubId, number>>;
  /** Owner 2026-12-22: the lowest level an UNTOUCHED step of a placed sub-area is offered at (workingLevel.ts placedFloor);
   *  absent: no placement, nothing hidden. Read by `belowPlaced` only. */
  floors?: Partial<Record<SubId, number>>;
};

/** §3.3: a step opens up to this many levels above the gate (the stretch) … */
export const GATE_STRETCH = 1;
/** … and stays offered for review down to this many below it. */
export const GATE_REVIEW = PLACED_REVIEW;

/** The sub-areas a learner's gates are over: their course's, all of them (subGatesFrom writes each). */
const gatedSubs = (g: SubGates | undefined) => subAreasOf(Object.keys(g ?? {}).map(courseOfSub).find((c) => c) ?? SUB_COURSE);

/** The gate level of a sub-area: the gates' value (a V item's: its track's), else the caller's tier. */
export const gateOf = (gates: SubGates | undefined, sub: SubId, tier: number, track?: TrackId | null): number => Math.max(0, (track ? gates?.byTrack?.[track]?.[sub] : undefined) ?? gates?.[sub] ?? tier);

/**
 * Owner 2026-12-22, the ONE placement floor: does a step lie wholly below what the level test placed its sub-area at (its
 * highest content level, `top`, under the placement − GATE_REVIEW)? An untouched one is then not offered by any selector
 * (openKeyRungs, the matrix, the doses) and holds nothing back as a prerequisite (offer/graph.ts `hidden`); a step the
 * learner played keeps its place. Always false without a placement and for a step outside STEP_SUB.
 */
export function belowPlaced(levelId: string, floors: SubGates['floors'], top: number | null = contentTier(levelId)): boolean {
  const sub = STEP_SUB[levelId] as SubId | undefined;
  const lo = sub ? floors?.[sub] : undefined;
  return lo !== undefined && top !== null && top < lo;
}

/**
 * The frontier rule's level of a step: its content level against its sub-area's gate (1 = the frontier, the sub-area's
 * level + 1; 0 = at the level; below 0 = a review). `at`: a step outside STEP_SUB named by its sub-area and level (a lick
 * of the library: Vocabulary). Undefined when the step has no sub-area or no content level.
 */
export function stepOverGate(levelId: string | null, gates: SubGates | undefined, tier: number, at?: { sub: SubId; tier: number }): number | undefined {
  const sub = at?.sub ?? (levelId ? STEP_SUB[levelId] : undefined);
  const t = at?.tier ?? (levelId ? contentTier(levelId) : null);
  if (!sub || t === null || t === undefined) return undefined;
  return t - gateOf(gates, sub, tier);
}

/**
 * The offer ceiling of a step (owner 2026-12-20, AUDIT-AREA-LEVEL-FRONTIER A1): its sub-area's own — the top of the
 * sub-area's window (gate + the stretch, a content-less level skipped), never the course's core tier. A library lick is
 * offered up to the sub-area's gate (Vocabulary). Undefined for a step outside every sub-area (the area's ceiling stands).
 */
export function subCeilingOf(it: { kind: string; levelId?: string }, gates: SubGates | undefined, tier: number): number | undefined {
  if (it.kind === 'lick') return gateOf(gates, 'vocabulary', tier);
  const sub = it.kind === 'rung' && it.levelId ? STEP_SUB[it.levelId] : undefined;
  if (!sub) return undefined;
  const g = gateOf(gates, sub, tier);
  return subWindow(sub, g)?.hi ?? g + GATE_STRETCH;
}

/**
 * §4.1's level term per sub-area (SPEC-WORKOUT-SUBAREA): the unit's level L_u (its gate: its own level or its placement)
 * and its area's next level (area level + 1). A unit behind what its area needs next is weak (select.ts unitWeak); one
 * ahead of it is not. A sub-area whose area has no level yet: no term.
 */
export function unitLevels(gates: SubGates | undefined, tier: number, areaLevel: (area: AreaIdOfSub) => number | null | undefined): Partial<Record<SubId, { level: number; next: number }>> {
  const out: Partial<Record<SubId, { level: number; next: number }>> = {};
  for (const s of gatedSubs(gates)) {
    const a = areaLevel(s.area);
    if (a === null || a === undefined) continue;
    out[s.id] = { level: gateOf(gates, s.id, tier), next: a + 1 };
  }
  return out;
}

/** The content levels a sub-area has (0–8, 9 = beyond Level 8), ascending. */
const LEVELS = new Map<SubId, number[]>();
export function contentLevelsOf(sub: SubId): number[] {
  let xs = LEVELS.get(sub);
  if (!xs) LEVELS.set(sub, (xs = [...new Set(stepsOfSub(sub).map((id) => contentTier(id)).filter((t): t is number => t !== null))].sort((a, b) => a - b)));
  return xs;
}

export interface SubWindow {
  /** The lowest level still offered (review). */
  lo: number;
  /** The highest level open (gate + 1, or the next level with content past an empty one). */
  hi: number;
}

/** The levels open in a sub-area at a gate level, or null while it waits below its first level. With a track (SPEC-TRACKS
 *  §3, §5): an O sub-area of no chosen track is not offered by default (it stays open by choice, never pushed). */
export function subWindow(sub: SubId, gate: number, tracks?: readonly TrackId[]): SubWindow | null {
  const mine = tracks?.find((t) => subInTrack(sub, t));
  if (tracks && !mine) return null;
  const first = firstLevelOf(sub, mine) ?? SUB_AREA[sub].first ?? 0;
  let hi = gate + GATE_STRETCH;
  if (hi < first) return null;
  const levels = contentLevelsOf(sub);
  if (levels.length && !levels.includes(hi)) {
    const next = levels.find((l) => l > hi);
    if (next !== undefined) hi = next;
  }
  return { lo: gate - GATE_REVIEW, hi };
}

/**
 * A rung's level for the gate: its `min` — the step's path level (contentTier), derived where the ladder is built (owner
 * 2026-12-18: never a second table; tests/byKeyRungs.test.ts). A later rung's view (the Aeolian, melodic minor, a mode:
 * `mode`) opens with its row (LATER_MINS), never before the step's own level — except the approach licks into the later
 * rows (k-keylick-16 … 20), which the row and the lick order place (their content tier is a derived T8, BK2 lists them).
 */
export function rungLevelOf(r: { id: string; min: number; mode?: string }): number {
  return r.min;
}

/** The group of block R (the by-ear call): the fresh slot's hook (B3b), never in the key round. */
export const FRESH_GROUP = 'fresh';

/** The groups of the key-free rungs (BYKEY-AUDIT G2, owner 2026-12-18): one group per AREA — Touch and Time — so each is a
 *  candidate of its own in the rotation (one of each at most a session, never one per sub-area; B3a). They were one shared
 *  group (`touchtime`) and starved: one session in ten. */
export const TOUCH_GROUP = 'touch';
export const TIME_GROUP = 'time';
export const FREE_GROUPS: readonly string[] = [TOUCH_GROUP, TIME_GROUP];
/** Is the group a key-free one (Touch, Time)? Not a key-round sub-area: the coach gives it a light quota (keyCoach). */
export const isFreeGroup = (g: string | undefined): boolean => !!g && FREE_GROUPS.includes(g);

/** A rung's sub-area (piano), else its block as the group ('M' for a later rung's mode view). A key-free sub-area's
 *  rung (Touch, Time) groups as its area (TOUCH_GROUP / TIME_GROUP): one candidate each a session, never one per sub-area. */
export function rungSubOf(r: { id: string; block: string; mode?: string; fam?: string }): string {
  if (r.block === 'R') return FRESH_GROUP;
  if (r.block === 'G') return 'vocabulary';
  const sub = STEP_SUB[r.id];
  if (sub && SUB_AREA[sub].keyKind === 'free') return SUB_AREA[sub].area === 'time' ? TIME_GROUP : TOUCH_GROUP;
  return sub ?? `blk:${r.mode ? 'M' : r.block}`;
}

/** Is the group a key-based piano sub-area that takes part in the key round (§3.1)? The fresh ones (reading, by ear:
 *  key-based since B3b) keep their own rotation in the fresh slot and never hold a round open (§3.4); nor does Reharm
 *  (`roundFree`, SPEC-REHARM v2 §11.1). */
export const isKeyBasedSub = (g: string): g is SubId => g in SUB_AREA && SUB_AREA[g as SubId].keyKind === 'key' && !SUB_AREA[g as SubId].fresh && !SUB_AREA[g as SubId].roundFree;

/**
 * The gate per sub-area from the progress view (§3.3): the sub-area's WORKING level (workingLevel.ts: its practice level or
 * its placement, the higher), else one under its area's level or the self-report, whichever is higher (0 at the least).
 */
export function subGatesFrom(o: { /** The learner's course (absent: the sub-area screens', SUB_COURSE). */ course?: CourseId; subLevel: (sub: SubId) => number | null | undefined; areaLevel: (area: AreaIdOfSub) => number | null | undefined; /** The sub-area's own placed level (the level test, `AreaRow.placedSubs`). */ placedSub?: (sub: SubId) => number | null | undefined; /** The placement of a sub-area the test placed only through its area (`AreaRow.placedRest`). */ placedRest?: (sub: SubId) => number | null | undefined; /** The floor for a sub-area with neither a level nor a placement: the self-report's tier (todayTech selfTier). */ placed?: number | null }): SubGates {
  const out: SubGates = {};
  const levels: Partial<Record<SubId, number>> = {};
  const placedSubs: Partial<Record<SubId, number>> = {};
  const ownSubs: Partial<Record<SubId, number>> = {};
  const floors: Partial<Record<SubId, number>> = {};
  for (const s of subAreasOf(o.course ?? SUB_COURSE)) {
    const own = o.subLevel(s.id) ?? null;
    const area = o.areaLevel(s.area);
    // the test placed the sub-area itself, or (`placedRest`) only its area
    const direct = o.placedSub?.(s.id) ?? null;
    const placed = direct ?? o.placedRest?.(s.id) ?? null;
    if (own !== null) ownSubs[s.id] = own;
    if (placed !== null) placedSubs[s.id] = placed;
    // owner 2026-12-20 (area-level-min-rule §4): a sub-area above its area uses its OWN level — its practice level, or the
    // level the test placed it at, whichever is higher (a placement is where practice enters; it never lowers a level)
    const w = workingLevel(own, placed);
    const under = Math.max(0, (area ?? 0) - 1, o.placed ?? 0);
    out[s.id] = own !== null || direct !== null ? (w as number) : Math.max(under, w ?? 0);
    // (the measured level: never the one under the area)
    if (own !== null || direct !== null) levels[s.id] = workingLevel(own, direct) as number;
    const lo = placedFloor(placed);
    if (lo !== undefined) floors[s.id] = lo;
  }
  if (Object.keys(levels).length) out.levels = levels;
  if (Object.keys(placedSubs).length) out.placedSubs = placedSubs;
  if (Object.keys(ownSubs).length) out.ownSubs = ownSubs;
  if (Object.keys(floors).length) out.floors = floors;
  return out;
}

/**
 * The level-gap term per sub-area (variation/rank.ts gapShares, owner 2026-12-17 late): each measured gating sub-area
 * against the learner's level in the OTHER areas (each area weighs one: its measured sub-areas share the weight), the
 * target profile even, all shares together at most a third of a session. Sub-areas with no measured level: none.
 */
export function subGapShares(gates: SubGates | undefined): Partial<Record<SubId, number>> {
  const lv = gates?.levels;
  if (!lv) return {};
  const subs = gatedSubs(gates).filter((s) => s.gates && typeof lv[s.id] === 'number');
  const per = new Map<string, number>();
  for (const s of subs) per.set(s.area, (per.get(s.area) ?? 0) + 1);
  const shares = gapShares(subs.map((s) => ({ id: s.id, level: lv[s.id], group: s.area, weight: 1 / per.get(s.area)! })));
  const out: Partial<Record<SubId, number>> = {};
  for (const [id, x] of Object.entries(shares)) if (x > 0) out[id as SubId] = x;
  return out;
}

/** The gates with these sub-areas one level up ("Too easy", practice/planStep.ts): in every track's row too. */
export function raisedGates(gates: SubGates, subs: readonly SubId[], tier: number): SubGates {
  if (!subs.length) return gates;
  const up = <R extends Partial<Record<SubId, number>>>(row: R, from: (s: SubId) => number | undefined): R => ({ ...row, ...Object.fromEntries(subs.flatMap((s) => { const v = from(s); return v === undefined ? [] : [[s, v + 1]]; })) });
  return { ...up(gates, (s) => gateOf(gates, s, tier)), ...(gates.byTrack ? { byTrack: Object.fromEntries(Object.entries(gates.byTrack).map(([t, row]) => [t, row ? up(row, (s) => row[s]) : row])) } : {}) };
}

/** A short signature of the gates (cache keys). */
export const gatesSig = (g: SubGates | undefined): string => (g ? gatedSubs(g).map((s) => g[s.id] ?? '-').join('') + Object.entries(g.byTrack ?? {}).map(([t, x]) => `|${t}:${gatedSubs(g).map((s) => x?.[s.id] ?? '-').join('')}`).join('') + (g.levels ? `|m:${gatedSubs(g).map((s) => g.levels?.[s.id] ?? '-').join('')}` : '') + (g.floors ? `|f:${gatedSubs(g).map((s) => g.floors?.[s.id] ?? '-').join('')}` : '') : '');
