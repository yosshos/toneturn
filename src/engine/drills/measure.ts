// The measuring take (owner Q42 / Q44 / Q46, 2026-12-06): the item's first take at last time's finishing tempo
// (ItemState.endBpm) in a later session, right after the declared warm-up (tempo/warm.ts). "Passed" = MEASURE_TAKES clean
// measuring takes in MEASURE_DAYS different sessions at ≥ PASS_SHARE of the target (ladder.ts itemPass). Owner 2026-12-09:
// sessions (measureSession.ts, ≥ COLD_GAP_H apart), not local days. Measurement, not warm-up: moved here from
// drills/warmUp.ts by SPEC-WARMUP (2026-12-18). Pure.

import { isExprId, migrateExprId } from './expr';
import type { ItemState } from './types';
import { localDayOf } from '../localDay';
import { isCold } from '../measureSession';
import { DECAY_GRACE_DAYS, decayOf, reachedOf } from './reached';

/** Q44 / Q46: clean measuring takes needed, in this many different sessions (owner 2026-12-09: not local days). */
export const MEASURE_TAKES = 2;
export const MEASURE_DAYS = 2;

/** Is this a variation's own item id (an expression combination, expr.ts `:x-`, a stored id of the old layers read
 *  through migrateExprId; or an axis variation, variationAxes.ts axisVarSuffix)? */
export const isVariationItemId = (id: string): boolean => isExprId(migrateExprId(id)) || /:(reg|rhy|split|col)-/.test(id);

/**
 * Last time's finishing tempo:the tempo of the item's last clean working take on its last session day (ItemState.endBpm,
 * written by ladder.ts applyTake). Items from before it fall back to the tempo reached (reached.ts), dated by the item's
 * last take. null = never played clean.
 */
export function endTempo(st: ItemState | undefined, now: number = Date.now()): { day: string; bpm: number; at?: string } | null {
  if (!st) return null;
  // a variation's own item (expr.ts ':x-' ids, variationAxes.ts axisVarSuffix ':reg-' / ':rhy-' / ':split-' / ':col-') is never measured: its takes are one-off variations (coach.ts coldOkOf: never coldOk), it never
  // passes, it only varies the practice (the old-item fallback below had made it due every day)
  if (st.itemId && isVariationItemId(st.itemId)) return null;
  if (st.endBpm && st.endBpm.bpm > 0) return st.endBpm;
  const r = reachedOf(st, now);
  if (!(r > 0) || !st.last) return null;
  return { day: localDayOf(st.last), bpm: Math.round(r), at: st.last };
}

/** A take is at the measuring tempo when within this many ♩ of it (whole-♩ rounding, the metronome's grid). */
export const measureTol = (bpm: number): number => Math.max(1, Math.round(bpm * 0.02));

const msOf = (at: string | number): number => (typeof at === 'number' ? at : Date.parse(at));

/**
 * Is the item due for its measuring take at `at`? It has a finishing tempo from an earlier session and no measuring take
 * in this session yet (owner 2026-12-09: sessions ≥ COLD_GAP_H apart, not local days; a finishing tempo from before its
 * time was kept falls back to the local day). A warm-up on the item does not change it (the measuring take comes right
 * after the declared warm-up).
 */
export function measureDue(st: ItemState | undefined, at: string | number): boolean {
  if (!st) return false;
  const ms = msOf(at);
  const e = endTempo(st, ms);
  if (!e) return false;
  if (e.at ? !isCold(e.at, ms) : e.day >= localDayOf(ms)) return false;
  return !st.measAt || isCold(st.measAt, ms);
}

/**
 * The measuring take's tempo: last time's finishing tempo (0 = none) — for an item already clean at its target, never
 * under that target (owner 2026-12-22: a session that ended on a slower take asked the next check under the target, where
 * it counts for nothing, so the checks never added up). A check above the target stays there. After more than two weeks away
 * the take opens down with the gap instead (reached.ts decayOf); the return session asks its cold checks itself.
 */
export function measureBpm(st: ItemState | undefined, now: number = Date.now(), target = st?.targetBpm ?? 0): number {
  const end = endTempo(st, now);
  const idle = end ? (now - Date.parse(end.at ?? `${end.day}T12:00:00Z`)) / 86_400_000 : 0;
  // (an old item with no finishing tempo reads the tempo reached, which has stepped down already)
  const e = !end ? 0 : st!.endBpm && st!.endBpm.bpm > 0 ? Math.round(end.bpm * decayOf(idle)) : end.bpm;
  return e > 0 && target > 0 && idle <= DECAY_GRACE_DAYS && (st!.cleanBpm ?? 0) >= AT_TARGET_SHARE * target - 1e-9 ? Math.max(e, target) : e;
}
/** Clean at this share of its target or more = at its target (ladder.ts PASS_SHARE, the pass band; ladder.ts imports this file). */
export const AT_TARGET_SHARE = 0.95;

/** Is a take at `bpm` at `at` the item's measuring take? Due, and at last time's finishing tempo. */
export function isMeasuringTake(st: ItemState | undefined, bpm: number, at: string | number, target = st?.targetBpm ?? 0): boolean {
  if (!measureDue(st, at)) return false;
  const e = measureBpm(st, msOf(at), target);
  return Math.abs(bpm - e) <= measureTol(e) + 1e-9;
}
