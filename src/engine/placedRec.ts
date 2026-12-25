// The placed record of one area (docs/SPEC-LEVEL-TEST.md v2.12 §4.5; SPEC-PLACEMENT v3.13 §9.1): where the area's
// practice enters, never a level reached. Kept in `ax:<course>:store.placedTier[area]` (storage/axisRows.ts). Pure and
// light (no catalogue import), so the row merge can use it.
//
//   • `LiveRec`: a tier, measured (`test`, `n1l`) or a prior (`migrated`, `self`, `teacher`).
//   • `GoneRec`: a test that removed the area's record (nothing proven, §4.4); reads as absent.
//   • `mergePlaced`: test = gone > n1l > priors; same class: the later `at`; equal times: gone, then the lower t. The one
//     exception: an N1L newer than the exact record it corrects (`base` === that record's `at`) wins over it.

export type PlacedSrc = 'test' | 'n1l' | 'migrated' | 'self' | 'teacher';
export interface LiveRec {
  t: number;
  src: PlacedSrc;
  /** ISO time. */
  at: string;
  /** The `at` of the record this one was computed from. */
  base?: string;
  /** Technique sub-areas placed into (H2 §1.7a; §4.4 `intoAfter`). */
  into?: string[];
  /** Owner 2026-12-20 (area-level-min-rule §4): the level each sub-area of the area was placed at, by the test's own
   *  probes (a unit's placed level; never an inferred one without evidence). The sub-area's own gate reads it where it has
   *  no practice level of its own, or a lower one — a sub-area above its area uses its own level. */
  subs?: Record<string, number>;
  /** Owner 2026-12-22: the sub-areas the test found just starting (placed at no level): the area's placed level never stands
   *  for them (workingLevel.ts placedSubLevel). */
  just?: string[];
  /** The level test that wrote it, and the level the area was placed at before that test: a test's later part may lower what its
   *  earlier part wrote, but a sub-area that is just starting never takes a level shown before the test (owner 2026-12-25). */
  test?: string;
  was?: number;
  /** The level without the cap of a sub-area that was asked and missed (levelTest/result.ts), where the cap lowered it. */
  open?: number;
}
export interface GoneRec {
  gone: true;
  src: 'test';
  at: string;
  base?: string;
}
export type PlacedRec = LiveRec | GoneRec;

export const isGone = (r?: PlacedRec | null): r is GoneRec => !!r && 'gone' in r;
/** §3.1: a record a level test (or N1L on a test result) produced. */
export const isMeasured = (r?: PlacedRec | null): r is LiveRec => !!r && !isGone(r) && (r.src === 'test' || r.src === 'n1l');
/** §3.1: the migration's seed, the self-report or a teacher-set start (TV v32 §4.2.2). */
export const isPrior = (r?: PlacedRec | null): r is LiveRec => !!r && !isGone(r) && (r.src === 'migrated' || r.src === 'self' || r.src === 'teacher');
/** The tier a record places, or null (absent or gone). */
export const placedT = (r?: PlacedRec | null): number | null => (r && !isGone(r) ? r.t : null);

const CLASS = (r: PlacedRec): number => (isGone(r) || r.src === 'test' ? 3 : r.src === 'n1l' ? 2 : 1);
const corrects = (x: PlacedRec, y: PlacedRec): boolean => !isGone(x) && x.src === 'n1l' && x.base === y.at && x.at > y.at;

/** §4.5: commutative, idempotent. */
export function mergePlaced(a: PlacedRec | undefined, b: PlacedRec | undefined): PlacedRec | undefined {
  if (!a) return b;
  if (!b) return a;
  if (corrects(a, b)) return a;
  if (corrects(b, a)) return b;
  if (CLASS(a) !== CLASS(b)) return CLASS(a) > CLASS(b) ? a : b;
  if (a.at !== b.at) return a.at > b.at ? a : b;
  // equal times: a gone record first, then the lower t, then a stable text order
  if (isGone(a) !== isGone(b)) return isGone(a) ? a : b;
  const ta = placedT(a) ?? -1;
  const tb = placedT(b) ?? -1;
  if (ta !== tb) return ta < tb ? a : b;
  return JSON.stringify(a) <= JSON.stringify(b) ? a : b;
}
