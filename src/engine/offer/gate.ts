// One offer gate (docs/SPEC-PROGRESS-MODEL.md v12.7 §15.2): the only function that decides whether an item is put in
// front of the learner by a selector. Phases OG-0 / OG-1 for the selectors the new daily workout uses (key.matrix,
// key.session through rungReady, and the da.* selectors); OG-2's ceiling is the interim one (§15.5): today's single
// tier per instrument (the matrix tier + the jazz early opening) for key rungs, no ceiling elsewhere, library licks
// under the ceiling and the learner's own captured licks exempt. Pure, synchronous; verdicts are stamped in the
// learner's memo so `assertOffered` can check a selector's output.

import type { CourseId } from '../courses';
import type { TrackId } from '../styles';
import type { LevelDef } from '../drills/generate';
import type { ItemState } from '../drills/types';
import { edgeMet, edgesInto, familyOrderMode, type EdgeLearner, type NodeId, type PrereqEdge } from './graph';

export type OfferMode = 'plan' | 'browse' | 'teacher' | 'test' | 'retained';
export type SelectorId = 'key.open' | 'key.session' | 'key.matrix' | 'today.tech' | 'da.coverage' | 'da.dose' | 'da.concept' | 'dose.sight' | 'licks.today' | (string & {});
export interface OfferCtx {
  selector: SelectorId;
  mode: OfferMode;
  course: CourseId;
  day: string;
  assignmentId?: string;
  /**
   * Mode 'retained' only, and required there (C25, §15.2 E4): (i) 'due-closed' — a due measurement of a CLOSED item,
   * served whatever its edges and tier; (ii) 'q17' — a placed-tier cell (DA Q17); (iii) 'entered' — continued practice of
   * an item already in rotation: waives the tier ceiling, flow and default-chain edges, never a musical edge, and stays
   * under the area's cap.
   */
  e4?: 'due-closed' | 'q17' | 'entered';
}
export type OfferItem =
  | { kind: 'rung'; inst: 'piano' | 'guitar' | 'bass'; fam: string; levelId: string; option?: number; specIdx?: number; root: number; group: 'major' | 'minor'; variant?: 'free' | 'timed'; /** The spec kind (per-option edges) and the ladder view tag (`harris`). */ specKind?: string; tag?: string }
  | { kind: 'level'; fam: string; levelId: string; option?: number; specIdx?: number; key?: number; /** v12.16 (C27): the spec's own row. */ group?: 'major' | 'minor'; /** The spec kind (per-option / per-kind edges). */ specKind?: string; tag?: string; variant?: 'free' | 'timed' }
  | { kind: 'step'; stepId: string }
  | { kind: 'ear'; topic: string; level: number }
  | { kind: 'game'; game: string; stage: number }
  | { kind: 'lick'; id: string; key?: number; /** Interim LICK_TIER: the library level; own captured licks are exempt. */ level?: number; own?: boolean }
  | { kind: 'tune' | 'chart'; ref: string }
  | { kind: 'vocal'; ref: number }
  | { kind: 'improv'; levelId: string }
  /** C14: a daily / weekly shared set at a band; a course-start taste or real-music card (checked per pick). */
  | { kind: 'set'; id: string; band: string }
  | { kind: 'taste'; course: CourseId; id: string };
export interface OfferArea {
  level: number | null;
  placed: number | null;
  ceiling: number;
  /** §15.1 "The cap before OG-2b": the bound of E4 (iii) (key rungs: the legacy floor tier + 1); absent = no bound. */
  cap?: number;
  status?: string;
}
export interface OfferLearner extends EdgeLearner {
  course: CourseId;
  areas: Record<string, OfferArea>;
  /** SPEC-TRACKS §3, §5: the areas per track of a learner with tracks (the piano). A V or O item (`trackOf`) is offered at
   *  its own track's area; an S or shared item at the highest of the learner's tracks (the S rows are the same in each).
   *  Absent = `areas` for every item. */
  areasByTrack?: Partial<Record<TrackId, Record<string, OfferArea>>>;
  /** The track of an item (null = S / shared); with `areasByTrack`. */
  trackOf?: (item: OfferItem) => TrackId | null;
  items: Record<string, ItemState>;
  ticked: ReadonlySet<string>;
  available: (n: NodeId) => boolean;
  memo: Map<string, boolean>;
  /** `tierOf` / `areaOf` resolvers for this learner's catalogue (interim until SM's contentTierOf / LEVEL_HOME land). */
  tierOf: (item: OfferItem) => number;
  areaOf: (item: OfferItem) => string;
  /** The item's own offer ceiling when it has one finer than its area's: the piano's sub-area ceiling (its gate + the stretch,
   *  practice/subGate.ts), owner 2026-12-20 — a strong sub-area is never held to the course tier, a weak one never offered
   *  two levels above its own. Absent / undefined: the area's `ceiling`. */
  ceilingOf?: (item: OfferItem) => number | undefined;
  /** The default chain's source of an item (§15.3.1: the nearest lower available level of the family whose tier ≥
   *  the item's tier − 1); null = none. Absent = the default chain is not applied by this learner. */
  chainOf?: (item: OfferItem) => { node: NodeId; tier: number } | null;
  /** Path step prerequisites (STEP_PREREQ), passed by the caller. */
  steps?: Readonly<Record<string, readonly string[]>>;
  /** SM §3's catalogue order of a family (offerRank's family order, C9); absent = 0. */
  famOrder?: (fam: string) => number;
  /** Development / tests: write verdict stamps for assertOffered. */
  stamp?: boolean;
}
export type OfferRank = [number, number, number, number, number];
export interface OfferVerdict {
  ok: boolean;
  tier: number;
  ceiling: number;
  beyond: boolean;
  unmet: PrereqEdge[];
  exception: 'browse' | 'teacher' | 'test' | 'retained-due' | 'retained-q17' | 'retained' | null;
  rank: OfferRank;
}

/**
 * SPEC-AREA-MEASURE §2.7 v1.3 (RT10; A-AM-3 to PM §15.2 (a)): an area's offer ceiling is max(shownHW, rankHW, ready) + 1
 * (max(level, ready) + 1 where no snapshot exists), not level + 1 — a ready tier opens the next tier's content before its
 * promotion round, and a migrated learner never loses content he had. A placement opens its own tier (the entry
 * ceiling); nothing known → tier 1 (Level 0's content and the next).
 */
export interface CeilingIn {
  level: number | null;
  ready: number | null;
  shownHW?: number | null;
  rankHW?: number | null;
  placed?: number | null;
}
export const areaCeiling = (o: CeilingIn): number => Math.max(o.level ?? -1, o.shownHW ?? -1, o.rankHW ?? -1, o.ready ?? -1, (o.placed ?? -1) - 1, 0) + 1;
/** The gate's area from an area row (progressView `AreaRow`) and the area's stored high-waters: the ready tier is the one
 *  waiting for its round. */
export function offerAreaOf(row: { level: number | null; placed: number | null; status?: string; round?: { tier: number } | null }, hw: { shownHW?: number | null; rankHW?: number | null } = {}): OfferArea {
  const ready = row.round?.tier ?? null;
  return { level: row.level, placed: row.placed, ceiling: areaCeiling({ level: row.level, ready, placed: row.placed, ...hw }), ...(row.status ? { status: row.status } : {}) };
}

/** §15.4 runtime backstop (dev and tests): every learner writes verdict stamps while this is on (tests/offerGateEverywhere). */
let STAMPS = false;
export const setOfferStamps = (on: boolean): void => {
  STAMPS = on;
};
/** Does this learner write stamps (its own flag, or the global dev switch)? */
export const stamping = (l: { stamp?: boolean }): boolean => !!l.stamp || STAMPS;

/** A learner with no items and no ceiling (selectors whose items carry no edge and no tier yet: games, sets). */
export function plainLearner(course: CourseId): OfferLearner {
  return { course, areas: {}, items: {}, ticked: new Set(), available: () => true, memo: new Map(), tierOf: () => 0, areaOf: () => '' };
}

/** The node of an item (§15.1). */
export function nodeOf(item: OfferItem): NodeId {
  switch (item.kind) {
    case 'rung':
    case 'level':
      return `tech:${item.levelId}`;
    case 'step':
      return item.stepId;
    case 'ear':
      return `topic:${item.topic}:${item.level}`;
    case 'game':
      return `game:${item.game}@${item.stage}`;
    case 'lick':
      return `lick:${item.id}`;
    case 'tune':
    case 'chart':
      return `rep:${item.ref}`;
    case 'vocal':
      return `vocal:${item.ref}`;
    case 'improv':
      return `improv:${item.levelId}`;
    case 'set':
      return `set:${item.id}@${item.band}`;
    case 'taste':
      return `taste:${item.course}:${item.id}`;
  }
}
const keyOf = (item: OfferItem): number | undefined => (item.kind === 'rung' ? item.root : item.kind === 'level' || item.kind === 'lick' ? item.key : undefined);
const levelNo = (item: OfferItem): number => {
  const m = /-(\d+)$/.exec(item.kind === 'rung' || item.kind === 'level' ? item.levelId : '');
  return m ? Number(m[1]) : 0;
};

const EDGES_MEMO = new Map<string, PrereqEdge[]>();
function edgesOf(n: NodeId, c: ReturnType<typeof ctxOf>): PrereqEdge[] {
  // the path's steps (ctx.steps) are caller data: never memoised
  if (c.steps) return edgesInto(n, c);
  const k = `${n}|${c.group ?? ''}|${c.option ?? ''}|${c.kind ?? ''}|${c.tag ?? ''}`;
  let v = EDGES_MEMO.get(k);
  if (!v) EDGES_MEMO.set(k, (v = edgesInto(n, c)));
  return v;
}
const EDGE_ID = new WeakMap<PrereqEdge, number>();
const MET = new WeakMap<object, Map<string, boolean>>();
let edgeSeq = 0;
function metIn(e: PrereqEdge, learner: OfferLearner, key: number | undefined): boolean {
  let id = EDGE_ID.get(e);
  if (id === undefined) EDGE_ID.set(e, (id = ++edgeSeq));
  // per learner object (its catalogue and evidence rules), which lives for one item snapshot
  let m = MET.get(learner);
  if (!m) MET.set(learner, (m = new Map()));
  const mk = `${id}|${key ?? ''}`;
  const hit = m.get(mk);
  if (hit !== undefined) return hit;
  const v = edgeMet(e, learner, key);
  m.set(mk, v);
  return v;
}
/** C9: the longest chain of explicit edges back to a root (memoised per node and row; a cycle counts as a root). */
const DEPTH = new Map<string, number>();
function depthOf(n: NodeId, group: 'major' | 'minor' | undefined, seen: Set<string> = new Set()): number {
  const k = `${n}|${group ?? ''}`;
  const hit = DEPTH.get(k);
  if (hit !== undefined) return hit;
  if (seen.has(k)) return 0;
  seen.add(k);
  let d = 0;
  for (const e of edgesInto(n, group ? { group } : {})) for (const f of e.from) d = Math.max(d, 1 + depthOf(f.node, group, seen));
  DEPTH.set(k, d);
  return d;
}
/** §15.2 (c), C9: a tie-break only — [tier, depth (the longest chain back to a root), family order (SM §3's catalogue
 *  order, from the learner), level order, option]. */
export function offerRank(item: OfferItem, learner: OfferLearner): OfferRank {
  const tier = learner.tierOf(item);
  const depth = depthOf(nodeOf(item), item.kind === 'rung' || item.kind === 'level' ? item.group : undefined);
  const fam = item.kind === 'rung' || item.kind === 'level' ? item.fam : '';
  return [tier, depth, fam && learner.famOrder ? learner.famOrder(fam) : 0, levelNo(item), (item as { option?: number }).option ?? 0];
}
// C27: a level item passes its spec's row and kind as a rung does (a level of a per-row family is checked per spec)
const ctxOf = (item: OfferItem, learner: OfferLearner) => ({
  ...(item.kind === 'rung' || item.kind === 'level' ? { ...(item.group !== undefined ? { group: item.group } : {}), ...(item.specKind !== undefined ? { kind: item.specKind } : {}), ...(item.tag !== undefined ? { tag: item.tag } : {}) } : {}),
  ...((item as { option?: number }).option !== undefined ? { option: (item as { option?: number }).option } : {}),
  ...(learner.steps ? { steps: learner.steps } : {}),
});

/** The ceiling an item is offered under: its own (`ceilingOf`: a sub-area's), else its area's; the learner's own captured licks are exempt. */
const itemCeiling = (item: OfferItem, learner: OfferLearner, a: OfferArea | undefined): number => (item.kind === 'lick' && item.own ? Infinity : (learner.ceilingOf?.(item) ?? a?.ceiling ?? Infinity));

/** SPEC-TRACKS §3, §5: the area an item is offered at — a V or O item's own track's, an S / shared item's highest. */
function areaFor(item: OfferItem, learner: OfferLearner): OfferArea | undefined {
  const area = learner.areaOf(item);
  const by = learner.areasByTrack;
  if (!by) return learner.areas[area];
  const t = learner.trackOf?.(item) ?? null;
  if (t) return by[t]?.[area] ?? learner.areas[area];
  const xs = Object.values(by).map((x) => x?.[area]).filter((x): x is OfferArea => !!x);
  return xs.length ? xs.reduce((m, x) => (x.ceiling > m.ceiling ? x : m)) : learner.areas[area];
}

/**
 * §15.2: ok in mode 'plan' = (0) available ∧ (a) tier ≤ ceiling ∧ (b) every edge met. 'browse', 'teacher', 'test'
 * waive (a) and (b) (labelled); 'retained' (items already entered) passes once its explicit edges are met.
 */
export function canOffer(item: OfferItem, learner: OfferLearner, ctx: OfferCtx): OfferVerdict {
  if (ctx.mode === 'teacher' && !ctx.assignmentId) throw new Error('canOffer: a teacher offer needs its assignmentId');
  if (ctx.mode === 'retained' && !ctx.e4) throw new Error('canOffer: a retained offer needs its e4 kind (due-closed, q17 or entered)');
  const node = nodeOf(item);
  const tier = learner.tierOf(item);
  const a = areaFor(item, learner);
  // OG-2 interim: no ceiling where none is known; the learner's own captured licks are exempt (owner default)
  const ceiling = itemCeiling(item, learner, a);
  const beyond = tier > ceiling;
  const available = learner.available(node);
  const key = keyOf(item);
  // perf (M4): the edges into a node are pure data (memoised per node and context), and an edge's verdict in a key is
  // memoised per learner snapshot (the k-cadlib-* edge is shared by 26 levels × 24 cells of the matrix)
  // a soft edge (SPEC-HARMONY-ORDER §5: the colour ↔ scale link) shows and ranks, it never holds an offer back
  const unmet = edgesOf(node, ctxOf(item, learner)).filter((e) => e.strength !== 'soft' && !metIn(e, learner, key));
  const fam = item.kind === 'rung' || item.kind === 'level' ? item.fam : null;
  if (learner.chainOf && fam && familyOrderMode(fam) === 'default-chain') {
    const src = learner.chainOf(item);
    if (src) {
      const e: PrereqEdge = { to: node, from: [{ node: src.node }], kind: 'default-chain', class: 'flow', keys: 'same-or-transfer', source: 'default-chain', reason: 'the level before it first' };
      if (!edgeMet(e, learner, key)) unmet.push(e);
    }
  }
  let ok = available && !beyond && unmet.length === 0;
  let exception: OfferVerdict['exception'] = null;
  if (ctx.mode === 'browse' || ctx.mode === 'teacher' || ctx.mode === 'test') {
    ok = true;
    exception = ctx.mode;
  } else if (ctx.mode === 'retained') {
    // §15.2 E4 (C5, C25): (i) a due measurement of a CLOSED item and (ii) a Q17 placed-tier cell waive (a) and (b) —
    // the take that closed it proved it; (iii) an entered item keeps its place in rotation past the ceiling and the
    // flow / default-chain edges, but never past a musical edge (k-cadlib-3 played before the plain ii–V–I does not
    // come back until k-cadlib-29 closes), and never above the area's cap
    if (ctx.e4 === 'due-closed' || ctx.e4 === 'q17') ok = available;
    else ok = available && tier <= (a?.cap ?? Infinity) && !unmet.some((e) => e.kind === 'explicit' && e.class === 'musical');
    exception = ctx.e4 === 'due-closed' ? 'retained-due' : ctx.e4 === 'q17' ? 'retained-q17' : 'retained';
  }
  if (stamping(learner)) learner.memo.set(`stamp|${ctx.selector}|${node}|${keyOf(item) ?? ''}|${(item as { option?: number }).option ?? ''}|${ctx.mode}`, ok);
  // the rank is a tie-break only (§15.2 (c)): computed when a selector reads it, never on the hot path
  const v = { ok, tier, ceiling, beyond, unmet, exception } as OfferVerdict;
  Object.defineProperty(v, 'rank', { get: () => offerRank(item, learner), enumerable: false });
  return v;
}

/** canOffer's `ok` in mode 'plan' (no stamps): available ∧ tier ≤ ceiling ∧ every edge met (the default chain too).
 *  `pre`: the node already found available and its edges (offerSpecs' per-level cache). */
function planOk(item: OfferItem, learner: OfferLearner, pre?: { node: NodeId; edges: readonly PrereqEdge[] }): boolean {
  const node = pre?.node ?? nodeOf(item);
  if (!pre && !learner.available(node)) return false;
  const a = areaFor(item, learner);
  const ceiling = itemCeiling(item, learner, a);
  if (learner.tierOf(item) > ceiling) return false;
  const key = keyOf(item);
  for (const e of pre?.edges ?? edgesOf(node, ctxOf(item, learner))) if (!metIn(e, learner, key)) return false;
  const fam = item.kind === 'rung' || item.kind === 'level' ? item.fam : null;
  if (learner.chainOf && fam && familyOrderMode(fam) === 'default-chain') {
    const src = learner.chainOf(item);
    if (src && !edgeMet({ to: node, from: [{ node: src.node }], kind: 'default-chain', class: 'flow', keys: 'same-or-transfer', source: 'default-chain', reason: 'the level before it first' }, learner, key)) return false;
  }
  return true;
}

const cmpRank = (a: OfferRank, b: OfferRank) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};
/**
 * Keeps the offered items in their own order (review decision: the gate only filters; inside the allowed set the
 * selector's own draw and tie rules decide exactly as before). `offerRank` stays available for ties.
 */
export function offerFilter<T>(xs: readonly T[], toItem: (x: T) => OfferItem, learner: OfferLearner, ctx: OfferCtx): T[] {
  return xs.filter((x) => canOffer(toItem(x), learner, ctx).ok);
}
/** Compares two ranks (easier first), for a selector's ties. */
export const compareRank = (a: OfferRank, b: OfferRank): number => cmpRank(a, b);
/** The rungReady shape: a level narrowed to its offered options (null when none is offered). */
/** perf (keyMatrix warm): a level's spec items' edges per row and tag — pure data (edgesInto over the item's context),
 *  kept per level object (the matrix shape's levels live as long as the shape cache). */
const SPEC_EDGES = new WeakMap<LevelDef, Map<string, Map<string, PrereqEdge[][]>>>();
const specItemOf = (base: Omit<Extract<OfferItem, { kind: 'rung' }>, 'option' | 'specIdx' | 'specKind'>, sp: LevelDef['specs'][number], k: number): Extract<OfferItem, { kind: 'rung' }> => ({ ...base, specIdx: k, option: (sp as { option?: number }).option ?? 0, specKind: String((sp as { kind?: string }).kind ?? '') });
export function offerSpecs(level: LevelDef, base: Omit<Extract<OfferItem, { kind: 'rung' }>, 'option' | 'specIdx' | 'specKind'>, learner: OfferLearner, ctx: OfferCtx): LevelDef | null {
  // perf (keyMatrix warm, B3's larger matrix): a plain plan check without stamps needs only canOffer's `ok` — the same
  // rule (available, under the ceiling, every edge met, the default chain), without building the verdict per spec; the
  // node (one per level) is checked available once and the specs' edges come from the per-level cache (the path's steps
  // are caller data: never cached)
  const fast = ctx.mode === 'plan' && !stamping(learner);
  if (fast && !learner.steps) {
    const node: NodeId = `tech:${base.levelId}`;
    if (!learner.available(node)) return null;
    let byId = SPEC_EDGES.get(level);
    if (!byId) SPEC_EDGES.set(level, (byId = new Map()));
    let m = byId.get(base.levelId);
    if (!m) byId.set(base.levelId, (m = new Map()));
    // (per level object and node; the row and the tag tell its items apart — no string built on the common path)
    const mk = base.tag === undefined ? (base.group ?? '') : `${base.group ?? ''}|${base.tag}`;
    let edges = m.get(mk);
    if (!edges) m.set(mk, (edges = level.specs.map((sp, k) => edgesOf(node, ctxOf(specItemOf(base, sp, k), learner)))));
    const es = edges;
    const specs = level.specs.filter((sp, k) => planOk(specItemOf(base, sp, k), learner, { node, edges: es[k] }));
    return specs.length === level.specs.length ? level : specs.length ? { ...level, specs } : null;
  }
  const specs = level.specs.filter((sp, k) => {
    const item = specItemOf(base, sp, k);
    return fast ? planOk(item, learner) : canOffer(item, learner, ctx).ok;
  });
  return specs.length === level.specs.length ? level : specs.length ? { ...level, specs } : null;
}
/**
 * §15.4 runtime assertion (dev and tests): every output item went through canOffer for this selector with ok. Returns
 * `out` unchanged; throws when a stamp is missing or false (only when the learner writes stamps).
 */
export function assertOffered<T>(selector: SelectorId, out: readonly T[], toItem: (x: T) => OfferItem, learner: OfferLearner, mode: OfferMode = 'plan'): readonly T[] {
  if (!stamping(learner)) return out;
  for (const x of out) {
    const it = toItem(x);
    const k = `stamp|${selector}|${nodeOf(it)}|${keyOf(it) ?? ''}|${(it as { option?: number }).option ?? ''}|${mode}`;
    if (learner.memo.get(k) !== true) throw new Error(`assertOffered: ${selector} returned ${nodeOf(it)} without an ok verdict`);
  }
  return out;
}
