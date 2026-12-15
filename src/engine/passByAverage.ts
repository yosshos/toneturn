// The ONE "a sub-area passes by average" rule (owner 2026-12-15, SPEC-SKILL-MAP §4.3 / §3.3 / SM D1): a sub-area counts as
// passed at a level when EITHER (a) every one of its items has passed (the item pass rule, ladder.ts, unchanged), OR
// (b) the sub-area's average score at that level is at least AVG_MEAN and no item in it is below AVG_FLOOR.
//
// The score is the scale the level views already draw: an item's share of the way to its target tempo (itemStatus
// `tempoShare` of its best clean tempo, the Drills heat map and the session frame's cells), 0-100. Nothing here changes an
// item pass; (b) only credits the items of a sub-area that already stands that high, in `stageAPasses`, the one path from
// items to rank records, so every area and course reads the same rule. An area without sub-areas is its own one sub-area.
// Pure.

import { tempoShare } from './drills/itemStatus';

/** (b) the average the sub-area's items must reach (score 0-100). */
export const AVG_MEAN = 90;
/** (b) no item may be below this (score 0-100). */
export const AVG_FLOOR = 80;

/** An item's score: its best clean tempo as a share of its target, 0-100 (full only at the target). */
export const itemScore = (best: number, target: number): number => 100 * tempoShare(best, target);

/** (b) alone: mean >= AVG_MEAN and every score >= AVG_FLOOR. No items = not passed. Float noise never decides an edge. */
export function passedByAverage(scores: readonly number[]): boolean {
  if (!scores.length) return false;
  const eps = 1e-9;
  return scores.every((s) => s >= AVG_FLOOR - eps) && scores.reduce((a, s) => a + s, 0) / scores.length >= AVG_MEAN - eps;
}

/** How a sub-area passed a level: 'all' (every item passed), 'average' (the rule above), or null. */
export function subAreaPassed(items: readonly { passed: boolean; score: number }[]): 'all' | 'average' | null {
  if (!items.length) return null;
  if (items.every((i) => i.passed)) return 'all';
  return passedByAverage(items.map((i) => i.score)) ? 'average' : null;
}
