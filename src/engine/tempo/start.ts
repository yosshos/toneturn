// THE one tempo engine (src/engine/tempo/, owner 2026-12-18): every module's first timed tempo and every tempo step come
// from this folder — drills (list runs, the family coach, today's plan), the key session, the piece coach, stretch,
// the sung-run ladder, games, licks and voice timed items. Nothing outside it does start or step tempo arithmetic
// (tests/tempoEngineSweep.test.ts, with its documented allowlist).
//
//   step.ts        the one step up and down (tempoStep, missGrade, missBpm, the musical floor, warm-up, retries)
//   arc.ts         the comfort arc: tempo difficulty = note density x complexity on one U-shaped curve
//   complexity.ts  ONE complexity score of an item (the arc's material kappa + the first-contact terms)
//   start.ts       this file: the start shares and the pure start rules (no item memory; safe to import anywhere)
//   firstTempo.ts  the first timed tempo of a drill / key-session item, read from the shared achievement memory
//
// The first timed tempo, in priority order (owner-approved model, 2026-12-18):
//   1. Measured evidence first: the learner's own takes of this item (a notch under: RETURN_SHARE), then the same
//      exercise in this key (another octave count, motion, form), then other keys (CARRY_KEYS, never above the target),
//      then similar items (the other hand on the same exercise). A shown comfortable tempo beats any formula: evidence is
//      never shrunk toward it (a clean take is a lower bound on what the learner can do: owner 2026-12-06); confidence
//      enters as the order and the shares (own and this key a notch under, other keys CARRY_KEYS).
//   2. Otherwise: the comfortable note density for the learner's LEVEL in the item's sub-area (LEVEL_START_SHARE of the
//      level's benchmark speed), divided by the item's complexity (complexity.ts).
//   3. The density frame clamps a formula start: never under the arc's comfortable floor (too slow loses the flow),
//      never over the speed the level sustains on this material nor the item's target (too fast). Pieces: a share of
//      the piece's target, never under the passage's musical floor.
// New material still starts untimed (rubato-then-tempo): the engine picks the first TIMED tempo and the steps. Pass
// rules and pass targets are frozen and never read here. Pure.

import { MAELZEL, MIN_BPM, typicalUpNps } from './step';

// ───────────────────────────── evidence (priority 1) ─────────────────────────────

/** A return to an exercise starts this share of the tempo reached: a notch under where it left (also the key session's
 *  comfort, "the last clean speed x 0.9"). */
export const RETURN_SHARE = 0.9;
/** The key session's name for the same notch (stages.ts §3.2). One number. */
export const COMFORT = RETURN_SHARE;
/** The same exercise clean in another key starts a new key at this share of that tempo (never above the target there). */
export const CARRY_KEYS = 0.85;
/** Owner 2026-12-22: STRETCH_RUN (stages.ts) clean takes in a row past the target that end at this share of it or more = the
 *  material is too easy: the run goes to something harder (the family coach). The pass rule's own margin line and the most a
 *  challenge may ask (challenge.ts CHAL_CAP); nothing is passed by it. */
export const TOO_EASY = 1.2;
/** Similar items (single-line finger work in another exercise): a new exercise starts this share of the notes a second the
 *  learner reached there, over its own complexity (owner 2026-12-22: triads on every degree opened at 1.5 notes a second for
 *  a learner with scales and Hanon at 4.6 and more). A guess. */
export const SIMILAR_SHARE = 0.7;
/** …and never under its written start once that evidence, over the complexity, is this far above it. */
export const SIMILAR_OVER = 1.25;
/** The climb may go this much above the best clean tempo (KEY-SESSION-2 D5). */
export const STRETCH = 1.1;
/** The lowest comfort start (nps) from evidence in the key session. */
export const EVIDENCE_MIN_NPS = 0.6;

/** A notch under the evidence (RETURN_SHARE): the start of a return. */
export const notchUnder = (x: number): number => x * RETURN_SHARE;
/** Evidence from another key, carried (CARRY_KEYS), never above the target. */
export const carryKeys = (x: number, target = Infinity): number => Math.min(target, x * CARRY_KEYS);


// ───────────────────────────── the level formula (priority 2) ─────────────────────────────

/** A fresh item at the learner's level starts at this share of the level's benchmark speed: the catalogue's default
 *  ladder (a level's start = 0.8 × its target, target = start × 1.25: CAP_START_SHARE), so on plain material at the
 *  learner's own level the formula gives the level's written start, and moves with the level and the complexity. */
export const LEVEL_START_SHARE = 0.8;
/** SPEC-LEVEL-TEST-ADAPTIVE §3.3 (owner-approved 2026-12-18): a level-test probe is one cold take at this share of the
 *  step's catalogue target (named apart from the key session's PROBE_SHARE). */
export const TEST_PROBE_SHARE = 0.9;
/** §3.3: the one level-test probe tempo = the step's target x TEST_PROBE_SHARE, on the metronome grid; nothing else sets it. */
export const testProbeBpm = (targetBpm: number, grid = 1): number => Math.max(MIN_BPM, Math.round((targetBpm * TEST_PROBE_SHARE) / grid) * grid);
/** The engine's one slow start (♩): one note a second. A new technique item's quarter-note stage clicks here (rubato.ts
 *  QUARTERS_BPM), and so does the first timed take of a by-ear echo, after its free stage (owner 2026-12-21). */
export const SLOW_START_BPM = 60;
/** SPEC-LEVEL-TEST-ADAPTIVE §3.3 (owner 2026-12-21, "Echo timing"): the probes of a by-ear unit's echo items. The first is
 *  free (no click: own time, own pulse); the next start at the slow start and rise one typical step of the one step rule
 *  (stretchTryBpm) per probe, never past `testProbeBpm` of the step's target, on the metronome marks. `n` = how many echo
 *  probes of this unit came before (0 = the first). Never a second ramp: the step is the engine's. */
export function echoProbeBpm(n: number, targetBpm: number): number | null {
  if (n <= 0) return null;
  const cap = testProbeBpm(targetBpm);
  let b = Math.min(SLOW_START_BPM, cap);
  for (let i = 1; i < n && b < cap; i++) b = Math.min(cap, markAtOrAbove(stretchTryBpm(b, b, 1), b));
  return b;
}
/** SPEC-CONTENT-PREREQ B.2 (owner 2026-12-21): an improvisation probe's borderline confirmation is the same take one tempo
 *  step up — one typical step of the one step rule (stretchTryBpm) above the probe's tempo, on the metronome marks, inside
 *  the stage's tempo band (never past its target) and never more than that one step. `npb`: the line's notes per beat. */
export function testConfirmBpm(probeBpm: number, targetBpm: number, npb = 2): number {
  const up = markAtOrAbove(stretchTryBpm(probeBpm, probeBpm, npb), probeBpm);
  return Math.max(probeBpm, Math.min(up, Math.round(targetBpm)));
}
/** The first metronome mark at or above `x`, and always above `over` (at least one mark up). */
const markAtOrAbove = (x: number, over: number): number => MAELZEL.find((m) => m >= x - 1e-9 && m > over) ?? Math.max(Math.ceil(x), over + 1);
/** The key session's probe (the first take of a kind never played at the rung's tier) is lower: this share. */
export const PROBE_SHARE = 0.6;
/** A formula start (no evidence) never starts above this share of the item's target: there is always a climb (the
 *  arc's trough clamp, SPEC-TEMPO-ARC §2.3). */
export const FRESH_MAX_SHARE = 0.8;
/** The key session's level floor under a known exercise (owner 2026-12-06): this share of the rung's target, never
 *  more than START_LEVEL_OVER x the evidence. */
export const START_LEVEL_SHARE = 0.4;
export const START_LEVEL_OVER = 1.25;

/** The level formula in nps: LEVEL_START_SHARE x the level's benchmark speed, divided by the complexity score. */
export const levelStartNps = (benchNps: number, complexity = 1): number => (LEVEL_START_SHARE * benchNps) / Math.max(1e-6, complexity);

/** The key session's probe (the first take of a kind never played): the level formula on the rung's tier benchmark,
 *  never under `min` (stages.ts PROBE_NPS). */
export const levelProbeNps = (benchNps: number, min: number): number => Math.max(min, Math.round(PROBE_SHARE * benchNps * 100) / 100);

/** The density frame (priority 3): a formula start clamped to [floor, ceiling]; the floor never above the ceiling. */
export const frame = (x: number, floor: number, ceil: number): number => Math.min(ceil, Math.max(Math.min(floor, ceil), x));

// ───────────────────────────── pieces ─────────────────────────────

/** The share of the free pass's tempo the piece's timed ladder starts at (owner 2026-12-09: "about 85–90 %"). */
export const FREE_START = 0.87;
/** A clean free pass at or above the target starts the ladder at least this share of it ("near the target"). */
export const FREE_NEAR_TARGET = 0.9;
/** A piece with no prior starts at this share of its target (takes/piecePrior.ts gives a profile's own share). */
export const PIECE_START_SHARE = 0.55;
/** A fluent read-through moves the start up one step, never above this share of the target. */
export const PROBE_FLUENT_MAX = 0.65;

/**
 * The piece's first timed tempo (owner 2026-12-09, "In May": free at ♩100, timed at ♩36). Evidence first: a clean,
 * measured free pass starts at FREE_START of the tempo played (at least FREE_NEAR_TARGET of the target when it was played
 * at the target or faster). Otherwise the start share of the target. Either way never under the passage's musical floor
 * (`floor`, the density floor: step.ts musicalFloor) nor over the target.
 */
export function pieceStartBpm(target: number, floor: number, free: number | null | undefined, clean: boolean, share = PIECE_START_SHARE): number {
  if (!clean || !free || !(free > 0)) return Math.min(target, Math.max(floor, Math.round(target * share)));
  let t = Math.round(free * FREE_START);
  if (free >= target) t = Math.max(t, Math.round(target * FREE_NEAR_TARGET));
  return Math.min(target, Math.max(floor, t));
}
/** A fluent read-through's start: one typical step up from `bpm` (step.ts typicalUpNps), capped at PROBE_FLUENT_MAX of
 *  the target, never under the floor. */
export function pieceFluentStart(bpm: number, npb: number, target: number, floor: number): number {
  const up = Math.round((typicalUpNps((bpm * npb) / 60) * 60) / npb);
  return Math.max(floor, Math.min(Math.round(target * PROBE_FLUENT_MAX), up));
}
/** A repeat's start: the tempo its learned copy reached (evidence), clamped to the target; 0 = no evidence. */
export const repeatStartBpm = (target: number, reached: number): number => (reached > 0 ? Math.min(target, reached) : 0);

/** A passage's slow start (a hand alone, a slowed pass): this share of the target, never under the musical floor. */
export const PIECE_SLOW_SHARE = 0.4;
export const pieceSlowStartBpm = (target: number, floor: number): number => Math.max(floor, Math.round(target * PIECE_SLOW_SHARE));

// ───────────────────────────── catalogue starts and licks ─────────────────────────────

/** A catalogue item's written start: its own share of a reference tempo (a chart's, a head's, a piece's), on a ♩ grid.
 *  The share is the item's content (its ladder's first rung); the engine reads it only as the catalogue fallback
 *  (firstTempo.ts startBpm) when there is no evidence and no learner level. */
export const writtenStartBpm = (refBpm: number, share: number, grid = 1): number => Math.round((refBpm * share) / grid) * grid;
/** A lick assigned at a goal tempo is planned from this share of it (the played tempo its plan starts from). */
export const LICK_START_SHARE = 0.8;
export const lickPlannedFrom = (goalBpm: number): number => goalBpm * LICK_START_SHARE;

/** A library lick's written start (♩), the catalogue fallback of its items (owner 2026-12-19: licks are Improvisation ›
 *  Vocabulary content; their old four-rung ladder in licks.ts is gone): faster figures (shorter than an eighth)
 *  start lower, a lick of only long notes higher, and every level a little faster. */
export function lickWrittenStart(o: { level: number; fast: boolean; long: boolean }): number {
  return Math.max(56, (o.fast ? 72 : 84) + (o.level - 1) * 4 + (o.long ? 12 : 0));
}
/** A library lick's target: its written start times the level's climb (the target it is closed at). */
export const LICK_CLIMB = { low: 1.6, high: 1.75 } as const;
export const lickWrittenTarget = (start: number, level: number): number => Math.round(start * (level >= 4 ? LICK_CLIMB.high : LICK_CLIMB.low));
/** The band's tempo for a lick in improvisation ("Use it", "Improvise with it"): a third of the way from start to target. */
export const lickBandBpm = (start: number, target: number): number => Math.round(start + (target - start) / 3);

// ───────────────────────────── more piece and combination starts ─────────────────────────────

/** A new piece starts at this share of what similar pieces reached (evidence from similar items: a first reading is
 *  below a practised piece) — takes/piecePrior.ts. */
export const PIECE_SHARE = 0.8;
/** A new piece starts at this share of the learner's recent clean technique speed (nps): reading new notes is slower
 *  than a drilled pattern. */
export const TECH_SHARE = 0.7;
/** The prior's evidence as shares of the piece's target: from similar pieces' reached share (median), from technique
 *  speed (nps) over the piece's speed at its target (nps); null when absent. */
export const priorFromPieces = (medianReachedShare: number): number => PIECE_SHARE * medianReachedShare;
export const priorFromTech = (techNps: number, pieceNpsAtTarget: number): number => (TECH_SHARE * techNps) / pieceNpsAtTarget;
/** SPEC-PIECE-TOUCH §3 stage 7: a touch-only span's visit starts timed at this share of its bars' steady tempo. */
export const TOUCH_START = 0.9;
/** The ornament step's first timed ask: this share of the bars' steady tempo (never under their floor). */
export const ORN_START = 0.75;
/** The ornament / touch visit's first timed tempo: a share of the steady tempo `top`, never under the floor nor the
 *  tempo already asked (`prev`), never over `top`. */
export const ornStartBpm = (top: number, floor: number, prev: number, touchOnly: boolean): number => Math.min(top, Math.max(floor, Math.round(top * (touchOnly ? TOUCH_START : ORN_START)), prev));
/** §2.9 (c) of the drill link: a linked drill starts at this share of the passage's own speed. */
export const LINK_START = 0.8;
export const linkStartNps = (passageNps: number): number => Math.round(LINK_START * passageNps * 100) / 100;
/** VL §5.1: a combination's first take sits under the expected settled tempo (reason: the step's WARM_SHARE). Guess. */
export const COMBO_START = 0.8;
/** A combination's raw start (♩, before the caller's snap and floor): COMBO_START × the expected settled tempo, kept in
 *  the start band [lo, hi] of the plain tempo, never above it. */
export const comboStartRaw = (expected: number, baseBpm: number, band: readonly [number, number]): number => Math.min(baseBpm, Math.max(band[0] * baseBpm, Math.min(band[1] * baseBpm, COMBO_START * expected)));
/** A capped technique level's start (nps): its written start, never above CAP_START_SHARE of its capped top (the default
 *  ladder: top = start × 1.25) — drills/gradeSpeeds.ts. */
export const CAP_START_SHARE = 0.8;
export const capStartNps = (written: number | undefined, top: number): number => Math.round(Math.min(written ?? Infinity, top * CAP_START_SHARE) * 100) / 100;

// ───────────────────────────── stretch ─────────────────────────────

/** A take at least this share of the clean best is at the working tempo (stretch.ts SLOW_SHARE). */
export const SLOW_SHARE = 0.9;
/** The tempo the comfort line suggests: back to the clean best after a slow take, else one typical step of the one step
 *  rule above the higher of the best and the take (the step reads the speed, not a flat %: memory tempo-step-inputs).
 *  `npb`: the item's notes per beat (eighths when unknown). */
export function stretchTryBpm(takeBpm: number, bestBpm: number, npb = 2): number {
  const best = Math.max(0, bestBpm || 0);
  if (best > 0 && takeBpm < SLOW_SHARE * best) return Math.round(best);
  const at = Math.max(best, takeBpm || 0, MIN_BPM);
  return Math.round((typicalUpNps((at * npb) / 60) * 60) / npb);
}

// ───────────────────────────── sung runs (voice) ─────────────────────────────

/** The sung-run ladder's rungs, shares of the level's run speed (SPEC-SUNG-TIME §15.2): a fresh level starts slow. */
export type Rung = 0.6 | 0.8 | 1;
export const RUNGS: readonly Rung[] = [0.6, 0.8, 1];
export const FIRST_RUNG: Rung = 0.6;
/** A run's speed at a rung (nps). */
export const rungNps = (fullNps: number, rung: number): number => fullNps * rung;

// ───────────────────────────── games ─────────────────────────────

/** A game's tempo is its tier's catalogue tempo (gameTiers.ts params.bpm: the tier is the rung, its tempo is part of the
 *  tier's content and its target); `fallback` when the tier names none. */
export const gameTierBpm = (tierBpm: unknown, fallback: number): number => (typeof tierBpm === 'number' && tierBpm > 0 ? tierBpm : fallback);
