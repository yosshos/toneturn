// The tempo reached on one item (review B1, spiral 2026-12-05): the one reading every module's start is built on.
// It never falls because of easier takes: a session that starts a notch under where the learner is, and passes the item on
// its first clean take at the target, writes a day's best under the old one — read as "the newest day's best clean", the
// start went down ×0.8–0.9 every session for a learner past the target. The reached tempo is
//   best-ever clean × the step-down of the time away (decayOf),
// read from working takes only (warm-up and lead-in points are marked in the history and skipped: ladder.ts TakeOpts.kind).
// The step-down (review round 2 S-b) runs from the last WORKING take to now — time away from the item: a learner practising
// it never steps down, and a warm take (which moves `last`) never changes the reached tempo. (Until 2026-12-22 the last
// clean take held against it, so an item left at its best never opened lower however long the break was.)
// Owner 2026-12-22 (a return after 14 and after 90 days opened alike): decayOf is the ONE step-down of a return, by the
// length of the gap. Reason: a practised motor skill is lost fast at first and ever more slowly (forgetting runs with the
// logarithm of the time away), so each doubling of the gap past the grace costs the same share; and it comes back fast, so
// the first clean working take restores the best at once (idle starts again from it). Nothing stored ever goes down.
// No imports beyond types: stages.ts and achievement.ts both read it. Pure (the time is a parameter).

import type { ItemState } from './types';

/** No decay for this many idle days. */
export const DECAY_GRACE_DAYS = 14;
/** Then this share per doubling of the gap (30 days 0.89, 60 days 0.79, 90 days 0.73; a guess, about two metronome marks)… */
export const DECAY_PER_DOUBLING = 0.1;
/** …never below this share of the best (about 7 months; a guess). */
export const DECAY_FLOOR = 0.6;

const DAY = 86_400_000;
type History = ItemState['history'];
/** The working (evidence) points of an item's history: warm-up and lead-in points left out. */
export const workHistory = (s: ItemState | undefined): History => (s?.history ?? []).filter((h) => !h.kind);

/** When the item was last played clean in a working take (or in the level test); '' = never. */
export function cleanAt(s: ItemState | undefined): string {
  if (!s) return '';
  const hs = workHistory(s);
  const h = hs.length ? hs[hs.length - 1].at : s.cleanBpm > 0 && !(s.history ?? []).length ? s.last || '' : '';
  const t = (s.test?.bestBpm ?? 0) > 0 ? s.test!.at : '';
  return h > t ? h : t;
}

/** The step-down after `idleDays` away: 1 within the grace, then one share per doubling of the gap, down to the floor. */
export function decayOf(idleDays: number): number {
  if (!Number.isFinite(idleDays) || idleDays <= DECAY_GRACE_DAYS) return 1;
  return Math.max(DECAY_FLOOR, 1 - DECAY_PER_DOUBLING * Math.log2(idleDays / DECAY_GRACE_DAYS));
}

/** The tempo reached on the item (♩ in its own note value) at `now` (ms); 0 = never clean. */
export function reachedOf(s: ItemState | undefined, now: number = Date.now()): number {
  if (!s) return 0;
  const hs = workHistory(s);
  let best = 0;
  for (const h of hs) best = Math.max(best, h.bpm);
  best = Math.max(best, s.cleanBpm || 0, s.test?.bestBpm ?? 0);
  if (!(best > 0)) return 0;
  const at = cleanAt(s);
  const idle = at ? (now - Date.parse(at)) / DAY : 0;
  return Math.round(best * decayOf(idle));
}
