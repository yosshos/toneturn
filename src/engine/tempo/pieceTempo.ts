// The tempo engine's piece coach (owner priority 2026-12-18: the piece's entry ladder is inside the one tempo engine, no
// second layer in src/engine/piece/). Two things live here, both pure:
//
//  1. WHERE A PIECE STARTS (its first timed tempo, and a new unit's first prior), in the engine's order (start.ts):
//       1. the learner's own measured evidence on this piece (a clean free pass: start.ts pieceStartBpm; the learned
//          part's level: unitEntryLn);
//       2. no evidence: the sub-area level (the profile prior's share, takes/piecePrior.ts) over the piece's complexity
//          (complexity.ts: the same κ the drills read), relative to the plain two-hand piece, PIECE_C_REF;
//       3. the density frame: never under the piece's musical floor (the density floor, step.ts musicalFloor), never over
//          PIECE_SHARE_BOUNDS.max of the target (there is always a climb).
//  2. HOW A PIECE STEPS between takes: a clean run steps up the ladder's ordinary step (PIECE_RUN_STEP, doubling while the runs
//     stay clean), scaled by how clean it was (pieceGradedLn), a miss drops by the one step rule's share at that speed and density (pieceDropBpm: step.ts missShare).
//
// Pass rules are untouched: nothing here reads or sets a passing bar.

import { frame, PIECE_START_SHARE, pieceStartBpm } from './start';
import { gradedShare, MIN_BPM, missShare, stepCap } from './step';

/** The complexity (complexity.ts score) of the plain two-hand piece: the median of the 356 library pieces (1.28, quartiles
 *  1.14–1.44; the owner's minuet 1.28). A piece at or under this complexity starts at the level's share exactly, a harder one lower (never under
 *  the density floor). */
export const PIECE_C_REF = 1.3;
/** The share of the target a no-evidence start stays inside (then the density floor clamps the tempo). The top keeps a
 *  ladder to climb: an estimate starts below a measured clean free pass at the target (start.ts FREE_NEAR_TARGET). */
export const PIECE_SHARE_BOUNDS = { min: 0.3, max: 0.85 } as const;

/** The piece coach never asks a take under this share of the target (the scheduler's ask floor, in addition to the density
 *  floor of its bars). */
export const PIECE_ASK_MIN_SHARE = 0.4;

export interface PieceEntryIn {
  target: number;
  /** The piece's density floor (♩): the lowest musical floor of its bars. */
  floor: number;
  /** The sub-area level's share of the target (takes/piecePrior.ts), when the profile knows one. */
  level?: number | null;
  /** The piece's complexity score (complexity.ts); PIECE_C_REF when unknown. */
  complexity?: number;
}
export interface PieceEntry {
  /** The share of the target a piece (or a new unit of it) starts at, before the floor (the scheduler's prior of every bar:
   *  its asks are floored at ask time, bps.ts bpm). */
  share: number;
  /** The first tempo (♩): the share of the target, never under the density floor (priority 3). */
  bpm: number;
  /** Where it came from: the learner's level, or the plain default. */
  src: 'level' | 'default';
}
/** Priority 2 and 3 of the piece's start: the level (else the plain default) over the complexity, inside the share bounds,
 *  then the density floor on the tempo. */
export function pieceEntry(o: PieceEntryIn): PieceEntry {
  const has = o.level !== null && o.level !== undefined && o.level > 0;
  const base = has ? o.level! : PIECE_START_SHARE;
  const c = o.complexity !== undefined && o.complexity > 0 ? o.complexity : PIECE_C_REF;
  // (a harder piece starts lower; a simpler one keeps the level's share: a piece never starts nearer its target than the level says)
  const share = Math.round(frame(base * Math.min(1, PIECE_C_REF / c), PIECE_SHARE_BOUNDS.min, PIECE_SHARE_BOUNDS.max) * 1000) / 1000;
  return { share, bpm: pieceStartBpm(o.target, o.floor, null, false, share), src: has ? 'level' : 'default' };
}

/** A new unit's first prior in the scheduler (ln of the share of the target): the entry share, never more than `below`
 *  (ln units) under the learned part's level `levelLn` — evidence from the piece's own bars — and never above it. */
export const unitEntryLn = (entryShare: number, levelLn: number, below: number): number => Math.min(Math.max(Math.log(entryShare), levelLn - below), levelLn);

/** The step of a piece's run ladder (ln ratio, 4 %): the climb rate the piece coach was tuned and swept at (no-stall sweep,
 *  "never hold back an advanced player"; false-fast sim) — frozen by the owner 2026-12-10. step.ts's typical step reads the
 *  notes a second and is bigger on a slow line and smaller on a fast one: on a piece it overshot the slow learner (false-fast
 *  sim) and held the expert back (I25), so a piece's run takes this one step at any speed. */
export const PIECE_RUN_STEP = 0.04;
/** One run step (♩) over a clean take at `bpm`, at least one mark. */
export const pieceRunUpBpm = (bpm: number): number => Math.max(bpm + 1, Math.round(bpm * Math.exp(PIECE_RUN_STEP)));
/** A clean run ladder's next ask (ln of the share of the target) from the last clean run: one step (PIECE_RUN_STEP) per clean run
 *  held (streak ≥ `need`), doubling for each further clean run in a row (4, 8, 16 % at the old rate; owner 2026-12-10,
 *  never hold back an advanced player), at most two doublings. */
export const pieceRunUpLn = (lastLn: number, streak: number, need: number): number => lastLn + PIECE_RUN_STEP * 2 ** Math.min(2, streak - need);
/** A piece's biggest step, after a very clean take: this many of its ordinary ones (never over stepCap at that speed). A slow learner
 *  who plays well under his limit climbs in bigger steps and reads as a faster learner (sim, 24 seeds, mean rate: 1.04 without the
 *  quality, 1.07 with two to three ordinary steps, 1.09 with all of stepCap). */
export const PIECE_TOP_TIMES = 3;
/** A piece's step up (ln) after a clean take of quality `q` at `nps` notes a second: `plainLn`, the step the scheduler takes after an
 *  ordinary clean take, on the one scale (step.ts gradedShare): bigger after a very clean one, up to the largest step at that speed,
 *  smaller after one that was only just clean. No quality known: the ordinary step. */
export const pieceGradedLn = (plainLn: number, nps: number, q: number | undefined): number => (q === undefined || plainLn <= 0 ? plainLn : Math.log(1 + gradedShare(Math.exp(plainLn) - 1, Math.min(stepCap(nps), PIECE_TOP_TIMES * (Math.exp(plainLn) - 1)), q)));
/** The next ask (♩) after a clean take at `last` when an ordinary clean take there brings `plain`: that step scaled (pieceGradedLn), at
 *  least one mark up, never over `top` (the climb's own limit; `plain` when that is higher). `big`: clearly more than the ordinary step. */
export function pieceNextBpm(last: number, plain: number, npb: number, q: number | undefined, top: number): { bpm: number; big: boolean } {
  const ln = pieceGradedLn(Math.log(plain / last), (last * Math.max(0.25, npb)) / 60, q);
  const bpm = Math.max(last + 1, Math.min(Math.max(plain, top), Math.round(last * Math.exp(ln))));
  return { bpm, big: bpm >= plain + 2 };
}
/** The tempo (♩) one miss under `bpm`: the one step rule's drop at that speed and density (step.ts missShare: one expected
 *  step, a smaller share when the line is fast), at most the ladder's own step (PIECE_RUN_STEP); the steps in a row `n`
 *  (≥ 0) compound; never under `floor`, at least 1 under `bpm` while above it. */
export function pieceDropBpm(bpm: number, npb: number, n = 1, floor = MIN_BPM): number {
  let b = bpm;
  for (let i = 0; i < n; i++) {
    const share = Math.min(1 - Math.exp(-PIECE_RUN_STEP), missShare((b * Math.max(0.25, npb)) / 60));
    b = Math.min(b - 1, Math.round(b * (1 - share)));
  }
  return Math.max(Math.min(floor, bpm), b);
}
