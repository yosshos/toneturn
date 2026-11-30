// One offer gate (docs/SPEC-PROGRESS-MODEL.md v12.7 §15.2): the only function that decides whether an item is put in
// front of the learner by a selector. Phases OG-0 / OG-1 for the selectors the new daily workout uses (key.matrix,
// key.session through rungReady, and the da.* selectors); OG-2's ceiling is the interim one (§15.5): today's single
// tier per instrument (the matrix tier + the jazz early opening) for key rungs, no ceiling elsewhere, library licks
// under the ceiling and the learner's own captured licks exempt. Pure, synchronous; verdicts are stamped in the
// learner's memo so `assertOffered` can check a selector's output.

import type { CourseId } from '../courses';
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
  /** Round 17: with mode 'retained', the item is CLOSED and its review is due — served whatever its edges (the learner
   *  has proven it). Edges keep blocking only items that aren't closed (new ones, practice still in progress). */
  closedDue?: boolean;
}
export type OfferItem =
  | { kind: 'rung'; inst: 'piano' | 'guitar' | 'bass'; fam: string; levelId: string; option?: number; specIdx?: number; root: number; group: 'major' | 'minor'; variant?: 'free' | 'timed'; /** The spec kind (per-option edges) and the ladder view tag (`harris`). */ specKind?: string; tag?: string }
  | { kind: 'level'; fam: string; levelId: string; option?: number; key?: number; variant?: 'free' | 'timed' }
  | { kind: 'step'; stepId: string }
  | { kind: 'ear'; topic: string; level: number }
  | { kind: 'game'; game: string; stage: number }
  | { kind: 'lick'; id: string; key?: number; /** Interim LICK_TIER: the library level; own captured licks are exempt. */ level?: number; own?: boolean }
  | { kind: 'tune' | 'chart'; ref: string }
  | { kind: 'vocal'; ref: number }
  | { kind: 'improv'; levelId: string };
export interface OfferArea {
  level: number | null;
  placed: number | null;
  ceiling: number;
  status?: string;
}
export interface OfferLearner extends EdgeLearner {
  course: CourseId;
  areas: Record<string, OfferArea>;
  items: Record<string, ItemState>;
  ticked: ReadonlySet<string>;
  available: (n: NodeId) => boolean;
  memo: Map<string, boolean>;
  /** `tierOf` / `areaOf` resolvers for this learner's catalogue (interim until SM's contentTierOf / LEVEL_HOME land). */
  tierOf: (item: OfferItem) => number;
  areaOf: (item: OfferItem) => string;
  /** The default chain's source of an item (§15.3.1: the nearest lower available level of the family whose tier ≥
   *  the item's tier − 1); null = none. Absent = the default chain is not applied by this learner. */
  chainOf?: (item: OfferItem) => { node: NodeId; tier: number } | null;
  /** Path step prerequisites (STEP_PREREQ), passed by the caller. */
  steps?: Readonly<Record<string, readonly string[]>>;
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
  exception: 'browse' | 'teacher' | 'test' | 'retained' | null;
  rank: OfferRank;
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
  }
}
const keyOf = (item: OfferItem): number | undefined => (item.kind === 'rung' ? item.root : item.kind === 'level' || item.kind === 'lick' ? item.key : undefined);
const levelNo = (item: OfferItem): number => {
  const m = /-(\d+)$/.exec(item.kind === 'rung' || item.kind === 'level' ? item.levelId : '');
  return m ? Number(m[1]) : 0;
};

/** §15.2 (c): easier first — [tier, depth, family order, level order, option]. Depth here is the count of edges in. */
export function offerRank(item: OfferItem, learner: OfferLearner): OfferRank {
  const tier = learner.tierOf(item);
  const depth = edgesInto(nodeOf(item), ctxOf(item, learner)).length;
  const fam = item.kind === 'rung' || item.kind === 'level' ? item.fam : '';
  return [tier, depth, fam.length ? fam.charCodeAt(0) : 0, levelNo(item), (item as { option?: number }).option ?? 0];
}
const ctxOf = (item: OfferItem, learner: OfferLearner) => ({
  ...(item.kind === 'rung' ? { group: item.group, ...(item.specKind !== undefined ? { kind: item.specKind } : {}), ...(item.tag !== undefined ? { tag: item.tag } : {}) } : {}),
  ...((item as { option?: number }).option !== undefined ? { option: (item as { option?: number }).option } : {}),
  ...(learner.steps ? { steps: learner.steps } : {}),
});

/**
 * §15.2: ok in mode 'plan' = (0) available ∧ (a) tier ≤ ceiling ∧ (b) every edge met. 'browse', 'teacher', 'test'
 * waive (a) and (b) (labelled); 'retained' (items already entered) passes once its explicit edges are met.
 */
export function canOffer(item: OfferItem, learner: OfferLearner, ctx: OfferCtx): OfferVerdict {
  if (ctx.mode === 'teacher' && !ctx.assignmentId) throw new Error('canOffer: a teacher offer needs its assignmentId');
  const node = nodeOf(item);
  const tier = learner.tierOf(item);
  const area = learner.areaOf(item);
  const a = learner.areas[area];
  // OG-2 interim: no ceiling where none is known; the learner's own captured licks are exempt (owner default)
  const ceiling = item.kind === 'lick' && item.own ? Infinity : (a?.ceiling ?? Infinity);
  const beyond = tier > ceiling;
  const available = learner.available(node);
  const key = keyOf(item);
  const unmet = edgesInto(node, ctxOf(item, learner)).filter((e) => !edgeMet(e, learner, key));
  const fam = item.kind === 'rung' || item.kind === 'level' ? item.fam : null;
  if (learner.chainOf && fam && familyOrderMode(fam) === 'default-chain') {
    const src = learner.chainOf(item);
    if (src) {
      const e: PrereqEdge = { to: node, from: [{ node: src.node }], kind: 'default-chain', keys: 'same-or-transfer', source: 'default-chain', reason: 'the level before it first' };
      if (!edgeMet(e, learner, key)) unmet.push(e);
    }
  }
  let ok = available && !beyond && unmet.length === 0;
  let exception: OfferVerdict['exception'] = null;
  if (ctx.mode === 'browse' || ctx.mode === 'teacher' || ctx.mode === 'test') {
    ok = true;
    exception = ctx.mode;
  } else if (ctx.mode === 'retained') {
    // review decision (PM v12.8 in progress): items already entered — due checks, FSRS reviews, cells the learner has
    // started — pass, but (round 14) only once their explicit musical prerequisites are met: a take played before the
    // prerequisite (k-cadlib-3 before the plain ii–V–I) never puts the item back into rotation; its reviews wait too
    // round 17: a due review of a cell the learner has CLOSED is always served — the take that closed it proved it
    ok = available && (!!ctx.closedDue || !unmet.some((e) => e.kind === 'explicit'));
    exception = 'retained';
  }
  if (learner.stamp) learner.memo.set(`stamp|${ctx.selector}|${node}|${keyOf(item) ?? ''}|${(item as { option?: number }).option ?? ''}|${ctx.mode}`, ok);
  return { ok, tier, ceiling, beyond, unmet, exception, rank: offerRank(item, learner) };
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
export function offerSpecs(level: LevelDef, base: Omit<Extract<OfferItem, { kind: 'rung' }>, 'option' | 'specIdx' | 'specKind'>, learner: OfferLearner, ctx: OfferCtx): LevelDef | null {
  const specs = level.specs.filter((sp, k) => canOffer({ ...base, specIdx: k, option: (sp as { option?: number }).option ?? 0, specKind: String((sp as { kind?: string }).kind ?? '') }, learner, ctx).ok);
  return specs.length === level.specs.length ? level : specs.length ? { ...level, specs } : null;
}
/**
 * §15.4 runtime assertion (dev and tests): every output item went through canOffer for this selector with ok. Returns
 * `out` unchanged; throws when a stamp is missing or false (only when the learner writes stamps).
 */
export function assertOffered<T>(selector: SelectorId, out: readonly T[], toItem: (x: T) => OfferItem, learner: OfferLearner, mode: OfferMode = 'plan'): readonly T[] {
  if (!learner.stamp) return out;
  for (const x of out) {
    const it = toItem(x);
    const k = `stamp|${selector}|${nodeOf(it)}|${keyOf(it) ?? ''}|${(it as { option?: number }).option ?? ''}|${mode}`;
    if (learner.memo.get(k) !== true) throw new Error(`assertOffered: ${selector} returned ${nodeOf(it)} without an ok verdict`);
  }
  return out;
}
