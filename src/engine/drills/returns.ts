// WHEN material returns (owner 2026-12-22, docs/audit-piano/QUEUE.md #5): the one place that says an item at its target tempo
// still owes checks, and when it comes back for the next one. A pass needs checks at the target in different sessions
// (ladder.ts itemPass, frozen: nothing here counts, grades or loosens a check). An item that reached its target had no
// mastery gap left, so the planner put it behind everything unfinished and the checks never added up. Read by the matrix
// (keyMatrix.ts `need.check`), the daily workout (dailyAllocation.ts pickCells) and the coach's own picks (coach.ts
// slotCand, keyCoach.ts keySelect); select.ts checkCarriers caps them. Pure.

import type { LevelDef } from './generate';
import type { ItemState } from './types';
import { isCold, sessionsOf } from '../measureSession';
import { PASS_SHARE } from './ladder';
import { DECAY_GRACE_DAYS } from './reached';
import { measureDue } from './measure';
import { itemPassIn } from '../practice/passUnion';

/** A return check's step (todayPlan.ts planFamily, why 'check'): one cold take at the target for each of its items (each hand,
 *  each form), where a "Not yet checked" step (`confirm` alone) answers with its first item. */
export type CheckLevel = LevelDef & { each?: true };

/** An owed check comes back from this many practice sessions after the item's last one (2 = every other session). */
export const CHECK_RETURN = 2;

/** At its target and not passed: the item owes checks. */
export function owesChecks(items: Record<string, ItemState | undefined>, id: string, target: number): boolean {
  const st = items[id];
  return !!st && st.takes > 0 && target > 0 && (st.cleanBpm ?? 0) >= PASS_SHARE * target - 1e-9 && !itemPassIn(items, id, target, target).target;
}

/** The starts (ms) of every practice session over all the items' takes, oldest first (kept per items map). */
const STARTS = new WeakMap<object, number[]>();
export function practiceStarts(items: Record<string, ItemState | undefined>): number[] {
  let out = STARTS.get(items);
  if (!out) {
    const ats: { at: number }[] = [];
    for (const st of Object.values(items)) {
      if (!st) continue;
      for (const x of st.takeLog ?? []) ats.push({ at: Date.parse(x.at) });
      if (st.last) ats.push({ at: Date.parse(st.last) });
    }
    out = sessionsOf(ats.filter((x) => Number.isFinite(x.at))).map((s) => s[0].at);
    STARTS.set(items, out);
  }
  return out;
}

/** Practice sessions from the one `last` fell in to the one being planned at `now` (1 = the very next session). */
export function sessionsBack(items: Record<string, ItemState | undefined>, last: string, now: number): number {
  const at = Date.parse(last);
  if (!Number.isFinite(at)) return Infinity;
  const xs = practiceStarts(items);
  let later = 0;
  for (let i = xs.length - 1; i >= 0 && xs[i] > at; i--) if (xs[i] <= now && isCold(xs[i], now)) later++;
  return later + 1;
}

/** Has the learner played anything in this practice session (`now`: its start, or a moment in it)? */
export const handsWarm = (items: Record<string, ItemState | undefined>, now: number): boolean => {
  const xs = practiceStarts(items);
  return xs.length > 0 && Object.values(items).some((st) => !!st?.last && Date.parse(st.last) <= now + 1 && !isCold(st.last, now));
};

/**
 * Is the item's first take of the session its cold check at the target, with no warm-up on it (owner 2026-12-22)? It owes one
 * and its measuring take is due — except the very first take of a whole session (`played`: takes of this run so far), which
 * stays a warm-up (owner 2026-12-05: never straight at a high tempo with cold hands; the check after one light warm-up still
 * counts, ladder.ts passCold), and an item left for more than two weeks, which opens down with the gap (reached.ts decayOf).
 */
export const checkFirst = (items: Record<string, ItemState | undefined>, id: string, target: number, now: number, played: number): boolean =>
  owesChecks(items, id, target) && measureDue(items[id], now) && (now - Date.parse(items[id]!.last)) / 86_400_000 <= DECAY_GRACE_DAYS && (played > 0 || handsWarm(items, now));

/** Does the item come back now for its next check: it owes one, its measuring take is due, and CHECK_RETURN sessions went by?
 *  `open`: the caller already knows it is not passed (the matrix reads every cell: the pass rule is not run twice). */
export function checkBack(items: Record<string, ItemState | undefined>, id: string, target: number, now: number, open = false): boolean {
  const st = items[id];
  if (!st || !(st.takes > 0) || !(target > 0) || (st.cleanBpm ?? 0) < PASS_SHARE * target - 1e-9) return false;
  return measureDue(st, now) && sessionsBack(items, st.last, now) >= CHECK_RETURN && (open || owesChecks(items, id, target));
}
