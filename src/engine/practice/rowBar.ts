// The topic row's practice bar (owner 2026-12-17/18, display only; the pass rules are frozen). It is the row's practice, not
// the learner's level (promotion-not-full-bars): the steps up to the learner's CURRENT level in the row's sub-area count
// (steps above it never enter the denominator); each counted step gives min(1, passed / need) in the solid part — need =
// the items the step's pass rule asks, so one step done = one share — and a smaller share (PLAYED_SHARE) of what is left
// for items played but not yet passed, drawn lighter (legend: "played, not passed"). A row with any take shows a visible
// minimum, so real practice never reads as an empty bar (no discouraging zeros).

import type { LevelProgress } from '../drills/plan';

export const PLAYED_SHARE = 0.3;
/** The least a started row's bar shows. */
export const BAR_MIN = 0.06;
/** The bar never reads as full: a row is practice without an end (promotion, not full bars). */
export const BAR_MAX = 0.92;

export interface RowBarStep { level: number | null; prog: LevelProgress | undefined }
export interface RowBar { solid: number; played: number; started: boolean }

/** The steps that count for a learner at `learner` (null = unknown): level <= learner, or the lowest ones when none is. */
export function countedSteps<T extends { level: number | null }>(steps: readonly T[], learner: number | null): T[] {
  const cur = learner ?? 0;
  const some = steps.filter((s) => s.level === null || s.level <= cur);
  if (some.length) return some;
  const lo = Math.min(...steps.map((s) => s.level as number));
  return steps.filter((s) => s.level === lo);
}

export function rowBar(steps: readonly RowBarStep[], learner: number | null): RowBar {
  if (!steps.length) return { solid: 0, played: 0, started: false };
  const counted = countedSteps(steps, learner);
  let solid = 0;
  let played = 0;
  for (const s of counted) {
    const p = s.prog;
    if (!p || !p.n) continue;
    const credit = Math.min(1, p.passed / p.need);
    solid += credit;
    played += (1 - credit) * PLAYED_SHARE * Math.min(1, p.played / Math.max(1, p.need - p.passed));
  }
  solid /= counted.length;
  played /= counted.length;
  const any = (f: (p: LevelProgress) => number) => steps.some((s) => s.prog && f(s.prog) > 0);
  const started = any((p) => p.passed + p.played);
  if (started && solid + played < BAR_MIN) {
    if (any((p) => p.passed)) solid = BAR_MIN - played;
    else played = BAR_MIN - solid;
  }
  solid = Math.min(BAR_MAX, solid);
  played = Math.min(BAR_MAX - solid, played);
  return { solid, played, started };
}
