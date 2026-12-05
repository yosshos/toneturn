// The tempo reached on one item (review B1, spiral 2026-12-05): the one reading every module's start is built on.
// It never falls because of easier takes: a session that starts a notch under where the learner is, and passes the item on
// its first clean take at the target, writes a day's best under the old one — read as "the newest day's best clean", the
// start went down ×0.8–0.9 every session for a learner past the target. The reached tempo is
//   max(best-ever clean × the idle decay, the last clean working take),
// read from working takes only (warm-up and lead-in points are marked in the history and skipped: ladder.ts TakeOpts.kind).
// The idle decay (review round 2 S-b) runs from the last WORKING take to now — time away from the item — and touches only
// the best: a learner practising daily without a new best never decays, and a warm take (which moves `last`) never
// changes the reached tempo.
// No imports beyond types: stages.ts and achievement.ts both read it. Pure (the time is a parameter).

import type { ItemState } from './types';

/** No decay for this many idle days. */
export const DECAY_GRACE_DAYS = 14;
/** Then this share per idle week… */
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
  const h = hs.length ? hs[hs.length - 1].at : s.cleanBpm > 0 && !(s.history ?? []).length ? s.last || '' : '';
  const t = (s.test?.bestBpm ?? 0) > 0 ? s.test!.at : '';
  return h > t ? h : t;
}

/** The decay after `idleDays` away from the item: 1 within the grace, then slowly down to the floor. */
export function decayOf(idleDays: number): number {
  if (!Number.isFinite(idleDays) || idleDays <= DECAY_GRACE_DAYS) return 1;
  return Math.max(DECAY_FLOOR, 1 - (DECAY_PER_WEEK * (idleDays - DECAY_GRACE_DAYS)) / 7);
}

/** The tempo reached on the item (♩ in its own note value) at `now` (ms); 0 = never clean. */
export function reachedOf(s: ItemState | undefined, now: number = Date.now()): number {
  if (!s) return 0;
  const hs = workHistory(s);
  let best = 0;
  for (const h of hs) best = Math.max(best, h.bpm);
  best = Math.max(best, s.cleanBpm || 0, s.test?.bestBpm ?? 0);
  if (!(best > 0)) return 0;
  const last = hs.length ? hs[hs.length - 1].bpm : 0;
  const at = cleanAt(s);
  const idle = at ? (now - Date.parse(at)) / DAY : 0;
  return Math.round(Math.max(best * decayOf(idle), last));
}
