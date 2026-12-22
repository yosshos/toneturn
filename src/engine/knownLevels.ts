// SPEC-CONTENT-PREREQ v0.4 §A.1 sources 1 and 2(a): the learner's known level per sub-area — the level the latest level
// test placed it at (`placed`) and its practice level (`practice`). Everything at or below max(placed, practice) is known;
// content above it is the only thing a prerequisite closes ("closed = a clear gap only"). Pure, light imports: the graph's
// learner adapter (keyIndex keyLearner) and known.ts both read it.
//
// Where the levels come from: a caller that holds the session gates passes them (`knownLevelsOf(gates)`); every other
// reader (the 'needs' edges of the one gate, closedSteps) asks the registered provider, which the app sets to the course
// view's memo (ui/courseProgress.ts). Without a provider (engine tests, guitar, bass) there are no levels: only the
// learner's own evidence counts, as before. Derived on read, never stored.

import type { PianoSubId } from './subAreas';
import { placedFloor } from './workingLevel';

export interface KnownLevels {
  /** The latest level test's placed level per sub-area (placedRec's merge keeps the later result, never the max). */
  placed: Partial<Record<PianoSubId, number>>;
  /** The sub-area's own practice level (its evidence; never a fallback under the area). */
  practice: Partial<Record<PianoSubId, number>>;
}
export type LevelSource = 'placed' | 'practice';

/** The known level of a sub-area: max(placed, practice); null with neither. */
export function knownLevel(lv: KnownLevels | null | undefined, sub: PianoSubId): number | null {
  const p = lv?.placed[sub];
  const q = lv?.practice[sub];
  if (p === undefined && q === undefined) return null;
  return Math.max(p ?? -1, q ?? -1);
}

/** Is a level of a sub-area known by the levels (source 1 first, then 2(a))? Null when above both. */
export function levelKnownBy(lv: KnownLevels | null | undefined, sub: PianoSubId, level: number): LevelSource | null {
  const p = lv?.placed[sub];
  if (p !== undefined && p >= level) return 'placed';
  const q = lv?.practice[sub];
  if (q !== undefined && q >= level) return 'practice';
  return null;
}

/** The levels of the session gates (practice/subGate.ts subGatesFrom keeps both maps beside the gate). */
export function knownLevelsOf(g: { placedSubs?: Partial<Record<PianoSubId, number>>; ownSubs?: Partial<Record<PianoSubId, number>> } | null | undefined): KnownLevels | null {
  if (!g || (!g.placedSubs && !g.ownSubs)) return null;
  return { placed: { ...(g.placedSubs ?? {}) }, practice: { ...(g.ownSubs ?? {}) } };
}

/** Owner 2026-12-22: the placement floor per sub-area from the known levels (workingLevel.ts placedFloor), as the session gates
 *  hold it (subGate.ts `floors`); undefined without a placement. */
export function placedFloorsOf(lv: KnownLevels | null | undefined): Partial<Record<PianoSubId, number>> | undefined {
  if (!lv) return undefined;
  // (asked for every rung of the matrix: read once per levels object, so the same levels give the same object)
  if (FLOORS.has(lv)) return FLOORS.get(lv);
  const out: Partial<Record<PianoSubId, number>> = {};
  for (const [s, p] of Object.entries(lv.placed)) {
    const lo = placedFloor(p);
    if (lo !== undefined) out[s as PianoSubId] = lo;
  }
  const v = Object.keys(out).length ? out : undefined;
  FLOORS.set(lv, v);
  return v;
}
const FLOORS = new WeakMap<KnownLevels, Partial<Record<PianoSubId, number>> | undefined>();

let PROVIDER: ((items: object) => KnownLevels | null) | null = null;
/** The app registers how to read the levels for an items snapshot (the course view's memo). */
export function registerKnownLevels(fn: ((items: object) => KnownLevels | null) | null): void {
  PROVIDER = fn;
}
/** The levels for an items snapshot (null without a provider). The same object for the same snapshot (memo identity). */
export function knownLevelsFor(items: object): KnownLevels | null {
  return PROVIDER ? PROVIDER(items) : null;
}
