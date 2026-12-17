// SPEC-WARMUP v0.1 (owner 2026-12-18, all 7 questions per the defaults): ONE warm-up engine for every practice start.
// Every module asks `warmPlan` before an item's first take and `warmNext` after each warm take; no module keeps its own
// warm-up tempo, trigger, redo count or skip rule (tests/warmSweep.test.ts, tests/tempoEngineSweep.test.ts W2).
//
// The policy (one table, WARM_POLICY below):
// - Who warms: a known, timed item (a tempo from an earlier session), cold for this item (its last take ≥ COLD_GAP_H
//   ago, measureSession.ts), on a plain timed take. An in-session return is no warm-up: it starts a notch under
//   (tempo/start.ts RETURN_SHARE). No evidence = no warm-up (the start engine's fresh start already sits under the target).
// - The tempo (Phase 1, numbers unchanged from drills/warmUp.ts): `warmUnder(R, next)` = WARM_SHARE (80 %) of the tempo
//   reached, at least one metronome mark under `next` (the take after the warm-up), at most WARM_SHARE of `next`.
//   Phase 2 (the arc formula, SPEC-WARMUP §2.3) waits for the shadow data (§4.3): not built.
// - The redo: a missed warm take (not clean, not "almost") is played once more at the one graded drop (step.ts missGrade /
//   missBpm); WARM_MAX = 2 warm takes in all. The promotion round keeps one (WARM_MAX_ROUND, Q2: ladder.ts `wu` reads
//   exactly one warm-up before a counted take).
// - The hand-back: then the take after the warm-up is `next`, whatever the warm takes did (a measurement never moves with
//   the warm-up, owner 2026-12-06). The cold-credit rule stays in ladder.ts (WARM_EXCUSE_SHARE, frozen, Q7).
// Pure.

import type { ItemState, TakeMetrics } from '../drills/types';
import { reachedOf } from '../drills/reached';
import { isCold } from '../measureSession';
import { MAELZEL, missBpm, missGrade } from './step';

/** The warm-up's share of the tempo reached: the session's first take on a known item is played this far under it (PI §6.2א). */
export const WARM_SHARE = 0.8;
/** Warm takes per item and session: the warm-up and its one redo after a miss. */
export const WARM_MAX = 2;
/** The promotion round's warm takes (SKILLS-FIX §1.4, SPEC-WARMUP Q2): one, never redone. */
export const WARM_MAX_ROUND = 1;
/** Games: a warm round only from this timed tier up (SPEC-WARMUP Q5: the slower tiers are already slow). */
export const WARM_GAME_TIER = 3;

/** The warm-up tempo under a tempo, never below `floor`. */
export const warmBpm = (work: number, floor = 30): number => Math.max(Math.min(floor, work), Math.round(work * WARM_SHARE));
/** The declared warm-up's tempo from the tempo reached (♩). */
export const warmUpBpm = (reached: number): number => warmBpm(reached);

/** The highest metronome mark strictly under `bpm` (below the marks: 2 ♩ down). */
export const markBelow = (bpm: number): number => {
  let m = 0;
  for (const x of MAELZEL) if (x < bpm - 1e-9) m = x;
  return m || Math.max(1, Math.ceil(bpm) - 2);
};

/**
 * The warm-up tempo before a known take (owner Q42, 2026-12-09): WARM_SHARE of the tempo reached, at least one metronome
 * mark under `next` and never above WARM_SHARE of it (a warm-up over WARM_EXCUSE_SHARE of the measuring take makes that
 * take no cold check: ladder.ts passCold). `next` ≤ 0: unknown.
 */
export function warmUnder(reached: number, next: number): number {
  const w = warmUpBpm(reached);
  return next > 0 ? Math.min(w, markBelow(next), warmUpBpm(next)) : w;
}

/** A warm take "missed" (play it again, once): not clean and not "almost". */
export const warmMissed = (m: Pick<TakeMetrics, 'verdict'>): boolean => m.verdict !== 'clean' && m.verdict !== 'almost';

/** The warm-up again after a miss: the one graded drop (step.ts missGrade / missBpm). `npb`: notes a beat. */
export function warmRedoBpm(m: TakeMetrics, bpm: number, npb: number): number {
  const g = missGrade(m, { nps: (bpm * Math.max(0.25, npb)) / 60 });
  return missBpm(bpm, npb, g);
}

/** What the take is (only a plain timed take warms up). */
export type WarmTakeKind = 'plain' | 'untimed' | 'probe' | 'challenge' | 'variation' | 'test' | 'stage';
/** Why there is no warm-up. */
export type WarmSkip = 'new' | 'in-session' | 'untimed' | 'probe' | 'challenge' | 'variation' | 'test' | 'stage' | 'no-room' | 'slow-tier';

export interface WarmCtx {
  /** timed: a drill item (coaches, list runs, the round); piece-run: a piece span; game: a game tier; sung: a sung run. */
  kind?: 'timed' | 'piece-run' | 'game' | 'sung';
  /** The item's record: its last take (the cold check) and its tempo reached (the reference). */
  st?: ItemState;
  /** The reference tempo (Phase 1: the tempo reached; a piece span's resume tempo). Default: reachedOf(st, now). */
  ref?: number;
  /** The item's last take, where there is no ItemState (a piece span, a game tier, a sung run). Default: st.last. */
  last?: string | number | null;
  /** ♩ of the take after the warm-up (the measuring take when due, else the working tempo); ≤ 0: unknown. */
  next: number;
  /** The time the take is asked at (a coach: its session start, so a take of this session is never cold). */
  now: number;
  take?: WarmTakeKind;
  /** The promotion round (WARM_MAX_ROUND). */
  round?: boolean;
  /** A saved run resumed after a cold break (coach.ts resumeWarm): the run checked the break itself. */
  resume?: boolean;
  /** The lowest warm tempo (the caller's MIN_BPM clamp). */
  floor?: number;
  /** game: the tier played (WARM_GAME_TIER); game / sung: the tempo of the next lower tier / rung (the warm round's). */
  gameTier?: number;
  lower?: number;
}

export type WarmOn = { bpm: number; max: number };
export type WarmPlan = WarmOn | { none: WarmSkip };
export const warmOn = (p: WarmPlan | null | undefined): p is WarmOn => !!p && 'bpm' in p;

/** The policy table: which take kinds never warm up, and the warm takes allowed per item and session. */
export const WARM_POLICY = {
  /** the take kinds that never get a warm-up, with the reason warmPlan gives */
  skip: { untimed: 'untimed', probe: 'probe', challenge: 'challenge', variation: 'variation', test: 'test', stage: 'stage' } as Record<Exclude<WarmTakeKind, 'plain'>, WarmSkip>,
  /** warm takes per item and session: drills, piece spans; the round; a game tier / a sung run (one warm round) */
  max: { timed: WARM_MAX, 'piece-run': WARM_MAX, round: WARM_MAX_ROUND, game: 1, sung: 1 },
} as const;

/**
 * Does this take get a warm-up, at what tempo? A known item (a reference tempo from an earlier session), cold for it (its
 * last take ≥ COLD_GAP_H before `now`), a plain timed take. `{ none }` says why not.
 */
export function warmPlan(ctx: WarmCtx): WarmPlan {
  const take = ctx.take ?? 'plain';
  if (take !== 'plain') return { none: WARM_POLICY.skip[take] };
  const kind = ctx.kind ?? 'timed';
  const ref = ctx.ref ?? (ctx.st ? reachedOf(ctx.st, ctx.now) : 0);
  if (!(ref > 0)) return { none: 'new' };
  const last = ctx.last !== undefined ? ctx.last : ctx.st?.last;
  if (!ctx.resume && !isCold(last, ctx.now)) return { none: 'in-session' };
  if (kind === 'game' && (ctx.gameTier ?? 0) < WARM_GAME_TIER) return { none: 'slow-tier' };
  // a game tier / a sung run: the next lower tier's / rung's tempo (their own grid; no measuring take, no cap)
  const w = kind === 'game' || kind === 'sung' ? ctx.lower ?? 0 : warmUnder(ref, ctx.next);
  const bpm = Math.max(ctx.floor ?? 0, w);
  if (!(bpm > 0) || (ctx.next > 0 && bpm >= ctx.next)) return { none: 'no-room' };
  const max = ctx.round ? WARM_POLICY.max.round : WARM_POLICY.max[kind];
  return { bpm, max };
}

/**
 * After warm take number `played` (1 = the first) of `plan`: a miss with a warm take left → once more at the one graded
 * drop (never under `floor`); else hand back to the take after the warm-up.
 */
export function warmNext(plan: WarmOn, played: number, m: TakeMetrics, ctx: { npb: number; bpm?: number; floor?: number }): { bpm: number } | 'handBack' {
  if (played >= plan.max || !warmMissed(m)) return 'handBack';
  return { bpm: Math.max(ctx.floor ?? 0, warmRedoBpm(m, ctx.bpm ?? plan.bpm, ctx.npb)) };
}

/** Is a stored take a warm-up (ladder.ts TakeOpts kind 'warm')? */
export const isWarmTake = (t: { kind?: string }): boolean => t.kind === 'warm';
