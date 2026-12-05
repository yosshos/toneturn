// The tempo reached on one item (review B1, spiral 2026-12-05): the one reading every module's start is built on.
// It never falls because of easier takes: a session that starts a notch under where the learner is, and passes the item on
// its first clean take at the target, writes a day's best under the old one — read as "the newest day's best clean", the
// start went down ×0.8–0.9 every session for a learner past the target. The reached tempo is
//   max(best-ever clean × a slow decay with the time since it, the last clean working take),
// read from working takes only (warm-up and lead-in points are marked in the history and skipped: ladder.ts TakeOpts.kind).
// No imports beyond types: stages.ts and achievement.ts both read it. Pure.

import type { ItemState } from './types';

/** No decay for this many days after the best take. */
export const DECAY_GRACE_DAYS = 14;
/** Then this share per week… */
export const DECAY_PER_WEEK = 0.01;
/** …never below this share of the best. */
export const DECAY_FLOOR = 0.9;

const DAY = 86_400_000;
type History = ItemState['history'];
/** The working (evidence) points of an item's history: warm-up and lead-in points left out. */
export const workHistory = (s: ItemState | undefined): History => (s?.history ?? []).filter((h) => !h.kind);

/** When the item was last played clean in a working take (or in the level test); '' = never. */
export function cleanAt(s: ItemState | undefined): string {
  if (!s) return '';
  const hs = workHistory(s);
  const h = hs.length ? hs[hs.length - 1].at : s.cleanBpm > 0 ? s.last || '' : '';
  const t = (s.test?.bestBpm ?? 0) > 0 ? s.test!.at : '';
  return h > t ? h : t;
}

/** The decay of a best take `at` read on `ref` (both ISO dates): 1 within the grace, then slowly down to the floor. */
export function decayOf(at: string, ref: string): number {
  const gap = at && ref ? (Date.parse(ref) - Date.parse(at)) / DAY : 0;
  if (!Number.isFinite(gap) || gap <= DECAY_GRACE_DAYS) return 1;
  return Math.max(DECAY_FLOOR, 1 - (DECAY_PER_WEEK * (gap - DECAY_GRACE_DAYS)) / 7);
}

/** The tempo reached on the item (♩ in its own note value); 0 = never clean. */
export function reachedOf(s: ItemState | undefined): number {
  if (!s) return 0;
  const hs = workHistory(s);
  let best = 0;
  let bestAt = '';
  for (const h of hs) if (h.bpm > best) (best = h.bpm), (bestAt = h.at);
  // the best ever when the history has lost its day (trimmed, or an item older than the history): dated at its oldest point
  if (s.cleanBpm > best) (best = s.cleanBpm), (bestAt = hs[0]?.at ?? '');
  const test = s.test?.bestBpm ?? 0;
  if (test > best) (best = test), (bestAt = s.test!.at);
  if (!(best > 0)) return 0;
  const last = hs.length ? hs[hs.length - 1].bpm : 0;
  const ref = [s.last ?? '', s.test?.at ?? '', hs.length ? hs[hs.length - 1].at : ''].reduce((a, b) => (b > a ? b : a), '');
  return Math.round(Math.max(best * decayOf(bestAt, ref), last));
}
