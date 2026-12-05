// One tempo rule for every planner (owner 2026-12-05, "one engine, two axes"; SPEC-PRACTICE-INTELLIGENCE §6.1, accepted
// 2026-11-27): the weighted staircase. A clean take climbs by the graded step (stepCap × how clean it was: coach.ts
// climbFrom, keyCoach gradedUp); a miss drops by a measured amount — 4 × the expected step at that speed, never more than
// 15 % — and nothing ever rises after a miss; "almost" holds the tempo. The same drop serves the family coach, the key
// session's coordination stages, list runs and the ladder's goal (ladder.ts), so a miss means the same thing everywhere.
// The warm-up opens a session under the working tempo (SPEC-PRACTICE-INTELLIGENCE §6.2א): one take at WARM_SHARE of it.
// Pure.

import { stepCap } from './stages';

/** The staircase's ratio: a miss costs this many expected steps (PI §6.1). */
export const MISS_STEPS = 4;
/** …never more than this share of the tempo. */
export const MISS_MAX = 0.15;
/** The expected climb per clean take: half the largest step at that speed (a typical take is not perfect). */
export const expectedStep = (nps: number): number => stepCap(nps) / 2;
/** The share a miss takes off at this speed (notes per second): 4 × the expected step, capped at 15 %. */
export const missShare = (nps: number): number => Math.min(MISS_MAX, MISS_STEPS * expectedStep(nps));

/** The tempo after a miss (♩ at `npb` notes a beat): the measured drop, never below `floor`. Never higher than `bpm`. */
export function afterMiss(bpm: number, npb: number, floor = 30): number {
  const nps = (bpm * Math.max(0.25, npb)) / 60;
  return Math.max(Math.min(floor, bpm), Math.round(bpm * (1 - missShare(nps))));
}

/** The tempo after an "almost": held (never up, never down). */
export const afterAlmost = (bpm: number): number => bpm;

/** The warm-up's share of the working tempo: the session's first take is played this far under it (PI §6.2א: slow). */
export const WARM_SHARE = 0.8;
/** The warm-up tempo under a working tempo, never below `floor`. */
export const warmBpm = (work: number, floor = 30): number => Math.max(Math.min(floor, work), Math.round(work * WARM_SHARE));
