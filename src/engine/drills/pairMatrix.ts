// THE pair table of the one variation engine (SPEC-VARIATION-LOAD §18, owner-approved 2026-12-14): every piano sub-area
// and every variation axis against every other, one reconciled cell each, loaded from docs/piano-depth/matrix.json
// (generated into pairMatrix.data.ts; tests/pairMatrix.test.ts keeps the two equal). Every pair rule of the engine reads
// it: which expression values share a take (expr.ts fits), which other axes a value may ride with (expr.ts otherFits),
// which bases take a hand split (variationAxes.ts axesFor) and which bases take an expression axis at all (expr.ts
// exprCandidates). A cell's prose condition (◇ "only") is enforced by a named predicate where the engine needs one
// (expr.ts PAIR_ONLY); the value-level rules (VAR §3.3: cresc never from f, …) stay with the values. Pure.

import { MATRIX_AXES, MATRIX_CELLS, MATRIX_NAMED_PRIORS, MATRIX_PRIORS, MATRIX_SUBS, type RawCell } from './pairMatrix.data';

export type PairValue = 'yes' | 'no' | 'from' | 'only' | 'mat' | 'link' | 'prereq' | 'own' | 'via' | 'written' | 'variant' | 'one' | 'na';
export interface PairCell {
  a: string;
  b: string;
  v: PairValue;
  /** △n / ◇n / mn / bn / vn: from Level n. */
  from?: number;
  /** m / b / ⊕: the one side the take credits. */
  credit?: string;
  /** A code predicate the cell names (eighthPairs, thinnable, changes>=4, improv:dyn). */
  rule?: string;
  /** The sims look here for a learned γ above the prior (§18.1). */
  watch?: true;
  /** 'prior': VL §3.2's gap priors; 'none': no load; else the cell's own load words (a named prior, c_slow). */
  load: string;
}

/** A matrix side: `axis:<id>` or `sub:<id>`. The axis ids are the JSON's (balance, pedal: the axis of the same name). */
export type MatrixAxis = 'loud' | 'loud-shape' | 'accent' | 'artic' | 'artic-shape' | 'balance' | 'pedal' | 'swing' | 'click' | 'place' | 'slow' | 'hand-split' | 'licks' | 'constraints' | 'reg-rhy-col'
  // SPEC-REHARM v2 §10: the three axes of a rule take (their own graders are not built yet: every cell but §10's is `no`)
  | 'voicing' | 'comp-rhythm' | 'solo-texture';

const toCell = (r: RawCell): PairCell => ({ a: r[0], b: r[1], v: r[2] as PairValue, ...(r[3] !== null ? { from: r[3] } : {}), ...(r[4] !== null ? { credit: r[4] } : {}), ...(r[5] !== null ? { rule: r[5] } : {}), ...(r[6] ? { watch: true as const } : {}), load: r[7] });
const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
let TABLE: Map<string, PairCell> | null = null;
const table = (): Map<string, PairCell> => (TABLE ??= new Map(MATRIX_CELLS.map((r) => [key(r[0], r[1]), toCell(r)])));

/** Every cell, in the JSON's order (the drift test reads it). */
export const pairCells = (): PairCell[] => MATRIX_CELLS.map(toCell);
/** The cell of a pair (unordered), or undefined (a side the matrix does not hold, or the same side twice). */
export const pairCell = (a: string, b: string): PairCell | undefined => table().get(key(a, b));
export const axisSide = (a: MatrixAxis): string => `axis:${a}`;
export const subSide = (s: string): string => `sub:${s}`;
export const MATRIX_SUB_IDS = MATRIX_SUBS;
export const MATRIX_AXIS_ROWS = MATRIX_AXES;
export { MATRIX_PRIORS, MATRIX_NAMED_PRIORS };

/** Values that let two sides share a TAKE (✓, △, ◇, ● own, ~ via): the rest never do (✗, —, m, l, p, b, v, ⊕). */
export const sharesTake = (c: PairCell | undefined): boolean => !!c && (c.v === 'yes' || c.v === 'from' || c.v === 'only' || c.v === 'own' || c.v === 'via');

/**
 * May two axes share a take at the level `W` (the weaker of the two credited sub-areas, VL §2)? ✓ yes; ✗ / — no; △n from
 * W ≥ n; ◇ only when `only` (the cell's named condition, the caller's predicate) holds, from W ≥ n when the cell has one.
 * A ◇ cell with no predicate refuses (the stricter reading [I]).
 */
export function axesShare(a: MatrixAxis, b: MatrixAxis, W: number, only?: () => boolean): boolean {
  if (a === b) return false;
  const c = pairCell(axisSide(a), axisSide(b));
  if (!c || !sharesTake(c)) return false;
  if (c.from !== undefined && W < c.from) return false;
  if (c.v === 'only') return !!only && only();
  return true;
}

/**
 * May the base's sub-area take an axis as a variation, and from which level? null: never on this material (✗, —, m, l,
 * p, b, v, ⊕: a by-ear, reading, piece or memory item is never varied, a Time item's rhythm is its content, …); else the
 * level the cell opens it from (0 when the cell has none). A ◇ cell's material condition is the axis row's own scope
 * (expr.ts open(m)), so it passes here.
 */
export function subAxisFrom(sub: string | undefined, a: MatrixAxis): number | null {
  if (!sub) return 0;
  const c = pairCell(subSide(sub), axisSide(a));
  if (!c) return 0;
  if (!sharesTake(c)) return null;
  return c.from ?? 0;
}
