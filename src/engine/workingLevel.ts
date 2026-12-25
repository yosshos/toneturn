// The WORKING level (owner blocker 2026-12-22): the one level every selector offers from, per area and per sub-area —
// the higher of the learner's own (practice) level and the level the level test placed them at. A placement is where the
// practice enters: it opens the material and it hides the untouched steps far below it (PLACED_REVIEW). It is never a
// level reached: no pass, no rank and no stored high-water is written from it, and Progress shows it hollow. Pure.
//
// The placement of a sub-area:
//   • the level the test placed the sub-area itself at (`placedTier[area].subs`);
//   • else one under the area's placed level (the area's record is its lowest placed sub-area): a sub-area the test did not
//     reach, or an older record without sub-areas. Never for a sub-area the test found just starting (`just`), nor over a
//     practice level of its own once the record names its sub-areas (the test left that sub-area to its practice level).
// Without a placement every function returns the own level: such a learner's offers do not change (tests/placedWorkingLevel).

/** An untouched step stays offered down to this many levels below the placement (the gate's review span, subGate.ts). */
export const PLACED_REVIEW = 2;

type Lv = number | null | undefined;
const top = (...xs: Lv[]): number | null => xs.reduce<number | null>((m, x) => (x === null || x === undefined ? m : m === null ? x : Math.max(m, x)), null);

/** What the level test says about an area (the stored record, read). */
export interface PlacedArea {
  /** The area's placed level. */
  t: number | null;
  /** Its sub-areas' own placed levels. */
  subs?: Readonly<Record<string, number>> | null;
  /** The sub-areas the test found just starting. */
  just?: readonly string[] | null;
  /** The area's level without the cap of a just-starting sub-area (placedRec.ts `open`). */
  open?: number | null;
}

/** The level the test places a sub-area at (null: no placement). `own`: its practice level. */
export function placedSubLevel(sub: string, p: PlacedArea | null | undefined, own: Lv): number | null {
  const x = p?.subs?.[sub];
  if (typeof x === 'number') return x;
  if (!p || p.t === null || p.just?.includes(sub)) return null;
  const named = !!p.subs && Object.keys(p.subs).length > 0;
  // (an area held down by a sub-area that is just starting: the ones not reached stand under the level it has without that one)
  return named && own !== null && own !== undefined ? null : Math.max(0, Math.max(p.t, p.open ?? p.t) - 1);
}

/** The working level: the higher of the own level and the placement (null: neither). */
export const workingLevel = (own: Lv, placed: Lv): number | null => top(own, placed);

/** An area row's own and placed levels (progressView `AreaRow`). */
export interface WorkingRow {
  level: number | null;
  placed?: number | null;
  subs?: Readonly<Partial<Record<string, number | null>>>;
  placedSubs?: Readonly<Partial<Record<string, number>>>;
}
/** The working level of an area. */
export const areaWorking = (row: WorkingRow | null | undefined): number | null => (row ? workingLevel(row.level, row.placed) : null);
/** The working level of one of its sub-areas (null: neither a level nor a placement of its own). */
export const subWorking = (row: WorkingRow | null | undefined, sub: string): number | null => (row ? workingLevel(row.subs?.[sub], row.placedSubs?.[sub]) : null);
/** Does the working level come from the placement (above what practice reached)? The hollow "placed by the test" mark. */
export const isPlacedLevel = (own: Lv, placed: Lv): boolean => placed !== null && placed !== undefined && (own === null || own === undefined || placed > own);

/** The lowest level an UNTOUCHED step of a sub-area is offered at (undefined: no placement, nothing is hidden). A step the
 *  learner played keeps its place whatever its level. */
export const placedFloor = (placed: Lv): number | undefined => (placed === null || placed === undefined || placed <= PLACED_REVIEW ? undefined : placed - PLACED_REVIEW);
