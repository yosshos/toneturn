// Owner Q42 / Q44 / Q46 (2026-12-06): ONE warm-up rule for both coaches (the family coach, coach.ts, and the key session,
// keyCoach.ts) and the measuring take that decides a pass.
// - The declared warm-up: one take at WARM_SHARE (80 %) of the tempo reached on the item (tempoRule warmBpm). It never
//   counts toward anything (ladder.ts TakeOpts kind 'warm': no clean tempo, no goal, no pass log). A miss in it drops by
//   the one tempo rule (tempoRule missGrade / missBpm) and repeats it once (WARM_REDOS); then the measuring take comes at
//   last time's finishing tempo whatever the warm-up did — a measurement never moves with the warm-up (lead 2026-12-06).
// - The measuring take: the item's first take at last time's finishing tempo (ItemState.endBpm) in a later session —
//   right after the declared warm-up. "Passed" = MEASURE_TAKES clean measuring takes in MEASURE_DAYS different sessions
//   at ≥ PASS_SHARE of the target (ladder.ts itemPass). Owner 2026-12-09: sessions (measureSession.ts, ≥ COLD_GAP_H
//   apart), not local days.
// - The declared warm-up is on the SAME item as the take after it, in both coaches (owner Q42; L-149, 2026-12-08: the
//   family coach's warm-up on another item / the loosening take on a due one is gone). A loosening take (ladder.ts kind
//   'loosen') is still stored as no measured cell, but no coach plays one now.
// Pure.

import { isExprId, migrateExprId } from './expr';
import type { ItemState, TakeMetrics } from './types';
import { localDayOf } from '../localDay';
import { isCold } from '../measureSession';
import { reachedOf } from './reached';
import { missBpm, missGrade, warmBpm, WARM_SHARE } from '../tempo/step';
import { SPIRAL_MARKS } from './spiral';

export { WARM_SHARE };
/** A missed declared warm-up is played again this many times (then the measuring take comes regardless). */
export const WARM_REDOS = 1;
/** Q44 / Q46: clean measuring takes needed, in this many different sessions (owner 2026-12-09: not local days). */
export const MEASURE_TAKES = 2;
export const MEASURE_DAYS = 2;

/** The declared warm-up's tempo: WARM_SHARE (80 %) of the tempo reached (♩). */
export const warmUpBpm = (reached: number): number => warmBpm(reached);

/** The highest metronome mark strictly under `bpm` (below the marks: 2 ♩ down). */
const markBelow = (bpm: number): number => {
  let m = 0;
  for (const x of SPIRAL_MARKS) if (x < bpm - 1e-9) m = x;
  return m || Math.max(1, Math.ceil(bpm) - 2);
};

/**
 * The declared warm-up before a known take (2026-12-09, owner Q42 "80 % warm-up, then last tempo"): WARM_SHARE of the tempo
 * reached — and always at least one metronome mark under `next`, the take right after it (the measuring take at last
 * time's finishing tempo, or the working tempo). An item whose last finishing tempo sits at or just under 80 % of its best
 * (♩104 best, finished at ♩83: 80 % = ♩83) had a "warm-up" at the very tempo of the take after it. `next` ≤ 0: unknown.
 * 2026-12-09: and never above WARM_SHARE of `next` either — the stretch climb lifts the tempo reached far over last time's
 * finish (best ♩149, finish ♩88: one mark under = ♩84, 95 % of the take after it), and a warm-up over WARM_EXCUSE_SHARE
 * (ladder.ts passCold) of the measuring take makes that take no check at all: the cold record then grew only on the days
 * the item came up with no warm-up, and a learner clean every day never reached the RECORD_MIN (ladder.ts) independent checks (spiralSweep).
 */
export function warmUnder(reached: number, next: number): number {
  const w = warmUpBpm(reached);
  return next > 0 ? Math.min(w, markBelow(next), warmUpBpm(next)) : w;
}

/** A warm-up take "missed" (play it again, once): not clean and not "almost". */
export const warmMissed = (m: Pick<TakeMetrics, 'verdict'>): boolean => m.verdict !== 'clean' && m.verdict !== 'almost';

/** The warm-up again after a miss: the one tempo rule's graded drop (a no-penalty take holds the tempo). `npb`: notes a beat. */
export function warmRedoBpm(m: TakeMetrics, bpm: number, npb: number): number {
  const g = missGrade(m, { nps: (bpm * Math.max(0.25, npb)) / 60 });
  return missBpm(bpm, npb, g);
}

/**
 * The warm-up's redo after this take, if any (WARM_REDOS): the graded drop after a missed warm-up — except a round item's
 * light own warm-up (SKILLS-FIX §1.4, M5: `round` set), which is never redone. A missed round warm-up is no round take and
 * no `not`; the counted take follows at once (a second warm-up would make it no check, ladder.ts `wu` needs exactly one).
 */
export function warmRedoOf(m: TakeMetrics, bpm: number, npb: number, round?: string): number | undefined {
  if (round || !warmMissed(m)) return undefined;
  return warmRedoBpm(m, bpm, npb);
}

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

/** The measuring take's tempo: last time's finishing tempo (0 = none). */
export const measureBpm = (st: ItemState | undefined, now: number = Date.now()): number => endTempo(st, now)?.bpm ?? 0;

/** Is a take at `bpm` at `at` the item's measuring take? Due, and at last time's finishing tempo. */
export function isMeasuringTake(st: ItemState | undefined, bpm: number, at: string | number): boolean {
  if (!measureDue(st, at)) return false;
  const e = measureBpm(st, msOf(at));
  return Math.abs(bpm - e) <= measureTol(e) + 1e-9;
}
