// One tempo rule for every planner (owner 2026-12-05, "one engine, two axes"; SPEC-PRACTICE-INTELLIGENCE §6.1, accepted
// 2026-11-27): the weighted staircase. A clean take climbs by the graded step (stepCap × how clean it was: coach.ts
// climbFrom, keyCoach gradedUp); a miss drops by a small measured amount — one expected step at that speed, never more
// than 5 % — one metronome mark (owner 2026-12-06, SPEC-CLIMB-SYNC §9: −16 clicks after one take, ♩88 → ♩72, was far too much; it had been
// 4 expected steps, up to 15 %, then snapped down a further mark) — and nothing ever rises after a miss; "almost" holds the
// tempo, and so do a take whose only fault is 1–2 wrong notes and a take whose only fault is a whole-take octave
// displacement (noTempoPenalty). The same drop serves the family coach, the key session's stages, list runs and the
// ladder's goal (ladder.ts), so a miss means the same thing everywhere. The warm-up opens a session under the working tempo
// (SPEC-PRACTICE-INTELLIGENCE §6.2א): one take at WARM_SHARE of it. Pure.

import { stepCap } from './stages';
import type { TakeMetrics } from './types';

/** The staircase's ratio: a miss costs this many expected steps (PI §6.1; owner 2026-12-06: one, was 4). */
export const MISS_STEPS = 1;
/** …never more than this share of the tempo (owner 2026-12-06: 5 %, was 15 %). On the metronome marks the drop lands on
 *  the mark at or above the dropped tempo — one mark at least, never a further mark down (keyCoach missDrop). */
export const MISS_MAX = 0.05;
/** The expected climb per clean take: half the largest step at that speed (a typical take is not perfect). */
export const expectedStep = (nps: number): number => stepCap(nps) / 2;
/** The share a miss takes off at this speed (notes per second): one expected step, capped at 5 %. */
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

/**
 * Owner 2026-12-06 (SPEC-CLIMB-SYNC §9): a take that is not clean but earns no tempo penalty — the right notes in the wrong
 * octave as a whole (`octave.only`, analyze.ts), or only 1–2 wrong / missing notes with the rest within "almost" (`slip`),
 * or every note right but the take ran away from the click (`drift.only`, L-143: rushing is named, never cured by "slower").
 * It counts as not clean; the coaches hold the tempo as after "almost" ("X wrong, again").
 */
export const noTempoPenalty = (m: Pick<TakeMetrics, 'verdict' | 'octave' | 'slip' | 'drift'>): boolean => m.verdict !== 'clean' && (!!m.octave?.only || !!m.slip || !!m.drift?.only);
