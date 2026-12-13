// Difficulty inside a level (owner 2026-12-13, docs/REPERTOIRE-GAPS-2026-12-13.md §2): the library's pieces of one level
// in order, easiest first, and a step 1–5 that says where a piece sits inside its level. Pure.
//
// The level itself is the checked label (content/library/pieceLabels.ts; the library carries it, classicalLibrary.ts),
// else the record's hint. Inside the level the boards give no order, so the step reads the piece model's D at the
// record's target tempo (content/library/pieceFacts.ts, D(1)), placed on fixed bands per instrument and level:
//   • the band of a level is P10 … P90 of D(1) over its reference pieces: the checked pieces of that level when there are
//     at least MIN_REF of them (a hint never moves a band), else every piece of the level (guitar has no checked labels);
//   • the band is cut into 5 equal steps; below P10 = step 1, above P90 = step 5.
// Fixed bands make the steps absolute inside a level: a step with no piece is a real gap (the gap report reads them),
// not an artefact of ranking. A piece with no D (no notes read) sits on the middle step. The bands always come from the
// whole listed library (never a filtered view), so a filter never moves a piece's step.

import { PIECE_FACTS } from '../../content/library/pieceFacts';
import { labelOf } from '../../content/library/pieceLabels';
import { LIBRARY } from '../../content/classicalLibrary';
import type { LibraryItem } from './schema';

export const STEPS = 5;
/** Fewest checked pieces of a level for the band to rest on them alone. */
export const MIN_REF = 5;
/** Narrowest band (D points; 90 = one level on the model's scale). */
const MIN_WIDTH = 40;

type Item = Pick<LibraryItem, 'id' | 'level' | 'instrument' | 'levelSource'>;

/** The model's D at the target tempo (null: no notes read). */
export const dAtTarget = (id: string): number | null => {
  const d = PIECE_FACTS[id]?.d;
  return d ? d[d.length - 1] ?? null : null;
};

function quantile(sorted: readonly number[], q: number): number {
  if (!sorted.length) return NaN;
  const i = (sorted.length - 1) * q;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

export interface Band {
  lo: number;
  hi: number;
  /** What the band rests on: the checked pieces, or every piece of the level. */
  ref: 'checked' | 'all';
  n: number;
}

const BANDS = new WeakMap<readonly Item[], Map<string, Band>>();

/** The bands of a library (one instrument or several), per instrument and level. */
export function bandsOf(library: readonly Item[] = LIBRARY): Map<string, Band> {
  const hit = BANDS.get(library);
  if (hit) return hit;
  const groups = new Map<string, { checked: number[]; all: number[] }>();
  for (const it of library) {
    const d = dAtTarget(it.id);
    if (d === null) continue;
    const k = `${it.instrument}|${it.level}`;
    const g = groups.get(k) ?? { checked: [], all: [] };
    g.all.push(d);
    if (labelOf(it).verified) g.checked.push(d);
    groups.set(k, g);
  }
  const out = new Map<string, Band>();
  for (const [k, g] of groups) {
    const ref = g.checked.length >= MIN_REF ? 'checked' : 'all';
    const xs = [...(ref === 'checked' ? g.checked : g.all)].sort((a, b) => a - b);
    let lo = quantile(xs, 0.1);
    let hi = quantile(xs, 0.9);
    if (hi - lo < MIN_WIDTH) {
      const mid = (lo + hi) / 2;
      lo = mid - MIN_WIDTH / 2;
      hi = mid + MIN_WIDTH / 2;
    }
    out.set(k, { lo, hi, ref, n: xs.length });
  }
  BANDS.set(library, out);
  return out;
}

/** Where a piece sits inside its level, 0 (bottom) … 1 (top); 0.5 without a D or a band. */
export function posInLevel(it: Item, library: readonly Item[] = LIBRARY): number {
  const d = dAtTarget(it.id);
  const b = bandsOf(library).get(`${it.instrument}|${it.level}`);
  if (d === null || !b) return 0.5;
  return Math.max(0, Math.min(1, (d - b.lo) / (b.hi - b.lo)));
}

/** The step inside the level, 1 (easiest) … 5 (hardest). */
export function stepOf(it: Item, library: readonly Item[] = LIBRARY): number {
  return Math.max(1, Math.min(STEPS, 1 + Math.floor(posInLevel(it, library) * STEPS)));
}

/** A continuous difficulty: the level plus the place inside it (Level 2, step 3 ≈ 2.5). */
export function difficultyOf(it: Item, library: readonly Item[] = LIBRARY): number {
  return it.level + Math.min(0.999, posInLevel(it, library));
}

/** Library order: level, then easiest first inside it (the place, then D), ties by the caller's order. */
export function byDifficulty<T extends Item>(tie: (a: T, b: T) => number = () => 0, library: readonly Item[] = LIBRARY) {
  return (a: T, b: T): number => a.level - b.level || posInLevel(a, library) - posInLevel(b, library) || (dAtTarget(a.id) ?? 0) - (dAtTarget(b.id) ?? 0) || tie(a, b);
}
