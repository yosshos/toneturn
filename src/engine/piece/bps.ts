// The Balanced Piece Spiral (BPS) — the piece coach's scheduler (.claude/docs-src/pedagogy/balanced-piece-practice.md §2
// with the tuned changes of §6.5–6.6 that win over §2; owner 2026-12-08: even mastery across the whole piece, the hardest
// bars included, without grinding). The piece is the third axis of the one spiral (select.ts): the segments of a piece.
//
//   - Per-bar mastery: the shared tempo estimator (mastery/tempoEstimate.ts) of each bar's IN-CONTEXT clean tempo; loop /
//     unit takes count ×ρ (0.92: the parts run faster than the whole), runs and joins count as played. A segment is as good
//     as its weakest bar, so one run updates every segment at once and a miss in bar 46 lowers only bar 46.
//   - Segments: units (the base chunks, cut at phrase / section ends) and the joins between them.
//   - Selection: the one engine's need (select.ts needOf) through nextVisit, on the segment's lower bound; a visit is at most
//     k takes or 2 minutes (+1 when the next clean take would finish the streak), exits on 3 clean in a row (owner
//     2026-12-09: every clean take counts, not only those at its goal — the climb aims under the goal, so visits ran to
//     their cap), climbs aiming at a 70 % chance of a clean take toward its goal (the tempo the rest of its section is
//     played at). Weakest first: while the learned part is unbalanced, the segment holding its lowest bar gets +0.5 need.
//     A segment visited this session keeps its previous session's day as "last played" (needOf's recent penalty is about
//     the last session; a visit today used to win the 0.3 back, so the session circled what it had already visited).
//   - Zoom-outs after every 2nd visit on a short segment (≤ 4 bars), after a stall, and after 8 takes without a run: the
//     surrounding section (wider than the visit, ≥ 5 bars), every 3rd time the whole learned part, played one step below
//     what that block reliably plays (its lower-quartile bar at a 90 % chance) — a likely success that gives in-context
//     evidence to every bar in it.
//   - Balance before advance: the next unit opens when every open segment is within δ of the learned part's level and the
//     level is ≥ 62 % in context; or when a lone stuck segment would be all that is left (the open-next override); at most
//     2 new units a session. Until every unit is open the goal is capped at 80 % of the target, then all climb together.
//     Unbalanced for 2 sessions and 25 minutes: the next unit opens anyway and the laggard is carried (+need) until it
//     catches up. One weak bar must not freeze new material (owner 2026-12-09): at most 2 bars lag, their segments were
//     visited this session, and 2 clean runs over them in a row — they are carried and the next unit opens.
//   - The run ladder (owner 2026-12-09, the spot-fix rule): one clean run of a block today holds its tempo as the floor of
//     the next; 2 clean in a row step it up 4 % (never past the block's median bar or the cap). Carried bars are left out
//     of the run's reference tempo (they are visited on their own).
//   - Frustration ladder: 2 misses → narrow to the failing bar and its entry; far under "almost" → untimed first; 3 misses
//     → zoom out now; the 2nd stall today → half the bars; the 3rd (or 3 visits today) → parked, tomorrow's first visit.
//   - No stall (owner 2026-12-10, tests/practiceNoStall.test.ts): the opening condition reads a session-fixed reference
//     (frozen, only ever lowered, never above the goal the bars may be asked at) and each bar's smallest spread today;
//     new bars open on the take that meets it; a miss never raises the next ask (visit or run); a visit with nothing to
//     climb becomes a run over the bars the opening waits on; a clean take at the musical floor lifts the bar to it.
//   - The day opens on the highest-need segment (its first take is the cold take), then one short safe run — no fixed
//     warm-up list. A session ends on a likely success.
//   - The learner's rate (mastery/learnerRate.ts) moves only the structure (visit length, how soon new units open, the climb
//     within its bounds, how often the zoom-out is the whole learned part); `pace` 1 = the defaults exactly. Cold values of
//     each unit (its first take of a day) give the cold-pair events the rate is estimated from.
// Pure: the whole state is one plain serializable record (BpsState, stored in the plan); the Bps class only wraps it.

import { nextVisit, type VisitCand } from '../drills/select';
import { frustration, FRUSTRATION, missBpm, STEP_MAX, typicalUpNps } from '../tempo/step';
import { PIECE_ASK_MIN_SHARE, pieceDropBpm, pieceGradedLn, pieceNextBpm, pieceRunUpBpm, pieceRunUpLn, PIECE_RUN_STEP, unitEntryLn } from '../tempo/pieceTempo';
import { warmOn, warmPlan } from '../tempo/warm';
import { dayString, decayEst, EST_V0, gradeOf, logit, newEst, observeEst, type EstConfig, type TempoEst } from '../mastery/tempoEstimate';
import { coldGainEvent, paceKnobs, type RateEvent } from '../mastery/learnerRate';
import { isCopySpan, pairCanonOf } from '../practice/material';
import type { LoopBranch } from '../practice/loop';
import { CHAL_STEP, chalAreaOfInst, chalBeta, chalInstOfId, chalClose, chalCountStart, chalDue, chalEnd, chalGrade, chalLambda, chalOpen, chalOwnEnd, chalOwnLog, chalOwnOpen, chalSize, runClean, runCut, runNext, stepDue, stepEasy, stepOpen, type ChalCount, type ChalEpisode, type ChalInst, type PracticeRun } from '../challenge';
import { ornStartBpm, PIECE_START_SHARE } from '../tempo/start';

/** I25: a bar played today whose estimate's spread is down to this is settled — learned enough for a challenge. */
const SETTLED_SD = 0.09;
export interface BpsConfig {
  /** Logistic width (log units). */
  w: number;
  /** Lower-confidence multiplier. */
  z: number;
  /** Prior of ρ (in-context ÷ isolated clean tempo). */
  rho0: number;
  /** Forgetting depth and variance growth a day. */
  D: number;
  q: number;
  /** Process noise a covered take (variance). */
  qTake: number;
  /** Balance tolerance (log units). */
  delta: number;
  /** Open the next unit when the learned part's level reaches this (log units). */
  eOpen: number;
  /** The level cap while units are locked: eOpen + capAbove (Infinity = no cap). */
  capAbove: number;
  /** Predicted success of a climb take / a zoom-out. */
  pClimb: number;
  pZoom: number;
  /** In-session spacing credit per take since the segment's last visit. */
  lambda: number;
  /** Visit cap: takes and seconds. */
  k: number;
  tVisit: number;
  /** Visits per segment per session, then parked. */
  rMax: number;
  /** Share of the session one segment may take, then parked. */
  spotShare: number;
  /** New units per session; Infinity = whenever balanced. */
  newMax: number;
  /** Balancing cap: sessions unbalanced in a row and seconds since the last opening, then open anyway (carried). */
  balSessions: number;
  balSec: number;
  /** Zoom-outs on (false = the simulation's ablation C). */
  zoom: boolean;
  /** A zoom-out after every n-th visit on a short segment. */
  zoomEveryVisits: number;
  /** Every n-th zoom-out plays the learned prefix. */
  prefixEvery: number;
  /** A zoom-out when this many takes passed without a run. */
  zEvery: number;
  /** Joins count as in-context evidence. */
  joinCtx: boolean;
  /** Clean takes in a row at the visit goal that end a visit (SPOT_EXIT). */
  spotExit: number;
  /** Tempo floor (log units) for the gap. */
  uFloor: number;
  /** The new-material override: open the next unit when fewer than two segments are left to rotate between. */
  openWhenAlone: boolean;
  /** The zoom-out tempo's reference: this quantile of the block's bars (0 = its weakest). */
  zoomQ: number;
  /** Learn ρ from recent in-context ÷ isolated clean tempo (off by default: the safe zoom-outs bias it low). */
  rhoLearn: boolean;
  /** A new unit's prior: never more than this below the learned part's level (Infinity = the fixed entry prior). */
  entryBelowLevel: number;
  /** A short safe run after the day's first visit (replaces the fixed warm-up; owner default 2026-12-08). */
  dayRun: boolean;
  /** Weakest first (owner 2026-12-09): extra need of the segment holding the lowest bar while it blocks balance or the
   *  opening (0 = off). */
  blockerBonus: number;
  /** A visit's streak counts every clean timed take (true), not only those at its goal (the climb aims under the goal, so
   *  "at the goal" was rarely met and visits ran to their cap). */
  streakAnyClean: boolean;
  /** One weak bar must not freeze new material: after this many clean in-context runs in a row while at most `carryBars`
   *  bars lag (and their segments were visited this session), they are carried and the next unit opens (Infinity = off). */
  carryRuns: number;
  carryBars: number;
  /** The run ladder: after `runStreak` clean runs of a block in a row (this session), its next run is one step of the
   *  tempo engine's piece ladder (tempo/pieceTempo.ts PIECE_RUN_STEP) over the last one; one clean run holds its tempo as a
   *  floor (false = off). */
  runLadder: boolean;
  runStreak: number;
  /** In the re-pick, a segment visited this session keeps its previous session's day as "last played" (needOf's recent
   *  penalty is about the last session; without this a visit today won back the 0.3 that yesterday's segments kept, so the
   *  session circled what it had already visited); in-session spacing is the `since` credit. */
  prevSessionLast: boolean;
  /** Owner 2026-12-09 (the Minuet: "no new bars opened, I played nothing new"): the learning material is the written bars
   *  (BpsState.canon) — a later pass of a written bar shares its estimate, a unit of later passes only opens with its
   *  originals at once (never new material, never a visit of its own), and every count is in written bars. */
  writtenBars: boolean;
  /** Owner 2026-12-10 (approved): a part past the session's `newMax` is earned — every open bar at the session's goal (its
   *  lower bound within δ of it, the balance tolerance) and the last `earnRuns` runs of the whole open part clean. Each
   *  further part needs the same proof again (Infinity = off). */
  earnRuns: number;
  /** Owner 2026-12-10 (approved): announced challenge takes on learned, stable passages (the shared policy,
   *  ../challenge.ts): a clean one is evidence at its tempo, a missed one costs nothing. */
  challenge: boolean;
  /** SPEC-PRACTICE-LOOP §3.5 (owner-approved 2026-12-10; In May: every opening started the whole run's ladder again at
   *  the floor): the whole open part has ONE run ladder per session (`ladder.W`), carried across openings — an opening
   *  keeps its tempo, holds the next run there (streak at most 1: never a step up over brand-new bars) and starts the
   *  earned part's run count again. False: a ladder per bar range (the new whole is a new block). */
  wholeLadder: boolean;
  /** Owner 2026-12-12 (F2, the Minuet: bars 1–4 climbed to ♩130 while the whole run was asked at ♩99; memory piece-spot-fix
   *  rule 3 "a passage loop stops at the piece's run tempo"): once every part is open, a passage visit is a check, not a
   *  climb — its asks stop at `checkOver` × the whole run's current tempo, and a clean take there ends the visit (the
   *  takes saved go to the weak bars and the whole runs; the whole-run ladder keeps rising). 0 = off. */
  checkOver: number;
  /** Owner 2026-12-12 (F6; the drills' rule "80 % warm-up, then last tempo", owner Q42): when the last session's last whole
   *  run was clean, this session's first whole run is a declared warm-up (drills warmUnder of that tempo), and once it is
   *  clean the next whole run goes straight back to that tempo (under the run ladder's cap) — never a climb again. */
  warmResume: boolean;
  /** Owner 2026-12-08 (piece-spot-fix: "on the first full-run miss there, go straight to the spot"), 2026-12-23: after a run that
   *  was not clean the next work is the bars that broke, with a bar of lead-in, in the pass where they broke — then the run
   *  again. A bar broken once gets one visit (it closes on a clean take); broken again it stays until clean twice in a row. A
   *  visit keeps its limits; one that runs into them lets the plan go on, and the bar's segment keeps first need. */
  fixBroken: boolean;
  /** The most spots worked on after one missed run (the worst first), and how often one bar is sent there in a session: then the
   *  plan goes on (no stall); a bar broken again keeps first need (BpsState.trouble). */
  fixSpots: number;
  fixRounds: number;
  /** Owner 2026-12-23: a stop is evidence against its own bar and the join before it, not against every bar of the take. */
  stopLocal: boolean;
}

/** §2.8 exactly as written (the simulation's B-doc). */
export const BPS_DOC: BpsConfig = {
  w: 0.04,
  z: 1,
  rho0: 0.92,
  D: 0.08,
  q: 0.002,
  qTake: 0.02 ** 2,
  delta: 0.04,
  eOpen: Math.log(0.7),
  capAbove: 0.1,
  pClimb: 0.8,
  pZoom: 0.9,
  lambda: 0.02,
  k: 5,
  tVisit: 120,
  rMax: 3,
  spotShare: 0.35,
  newMax: 1,
  balSessions: 2,
  balSec: 25 * 60,
  zoom: true,
  zoomEveryVisits: 1,
  prefixEvery: 3,
  zEvery: 8,
  joinCtx: true,
  spotExit: 3,
  uFloor: Math.log(PIECE_ASK_MIN_SHARE),
  openWhenAlone: false,
  zoomQ: 0,
  rhoLearn: true,
  entryBelowLevel: Infinity,
  dayRun: false,
  blockerBonus: 0,
  streakAnyClean: false,
  carryRuns: Infinity,
  carryBars: 2,
  runLadder: false,
  runStreak: 2,
  prevSessionLast: false,
  writtenBars: false,
  earnRuns: Infinity,
  challenge: false,
  wholeLadder: false,
  checkOver: 0,
  warmResume: false,
  fixBroken: false,
  fixSpots: 1,
  fixRounds: 1,
  stopLocal: false,
};

/** The tuned defaults (§6.5) + the owner's defaults of 2026-12-08 (§5: the cap at ~80 % of the target until every phrase
 *  is open; the day opens on the highest-need segment and one short safe run). What the app runs. */
export const BPS_TUNED: BpsConfig = {
  ...BPS_DOC,
  openWhenAlone: true,
  pClimb: 0.7,
  zoomQ: 0.25,
  qTake: 0.03 ** 2,
  rhoLearn: false,
  w: 0.08,
  entryBelowLevel: 0.1,
  delta: 0.08,
  eOpen: Math.log(0.62),
  zoomEveryVisits: 2,
  newMax: 2,
  capAbove: Math.log(0.8 / 0.62),
  dayRun: true,
  // owner 2026-12-09 (the Minuet: whole runs with 2 wrong notes, yet no new bars and the run tempo stuck at ♩81–85):
  // weakest first, 3 clean takes end a visit, one weak bar is carried after 2 clean runs, the run ladder
  blockerBonus: 0.5,
  streakAnyClean: true,
  carryRuns: 2,
  carryBars: 2,
  runLadder: true,
  runStreak: 2,
  prevSessionLast: true,
  writtenBars: true,
  // owner 2026-12-10: a part past newMax, earned (every open bar at the goal + 2 clean whole runs)
  earnRuns: 2,
  // owner 2026-12-10: the challenge take (one policy app-wide)
  challenge: true,
  // SPEC-PRACTICE-LOOP §3.5 (2026-12-10): one whole-run ladder per session, carried across openings
  wholeLadder: true,
  // owner 2026-12-12 (F2): every part open → a visit stops at 1.10 × the whole run's tempo
  checkOver: 1.1,
  // owner 2026-12-12 (F6): the session's first whole run a warm-up, then straight back to last session's clean tempo
  warmResume: true,
  // owner 2026-12-08 / 2026-12-23: the broken bars right after the run they broke in; a stop is its own bar's
  // (one spot after a run, each bar once a session: with two spots and two rounds a learner stuck at the floor of "In May" ran and
  // broke all session, tests/pieceFloorSim: learned 46 % of the time against 79 % without the rule; so, 83 %)
  fixBroken: true,
  fixSpots: 1,
  fixRounds: 1,
  stopLocal: true,
};
/** The longest spot (bars, its lead-in bar included). */
export const FIX_SPAN = 4;

/** Why this take (the one reason line on the piece screen). */
export type BpsWhy = 'weakest' | 'new' | 'carried' | 'tomorrow' | 'cold' | 'untimed' | 'zoom' | 'safeRun' | 'end' | 'deferred' | 'stall' | 'narrow' | 'challenge' | 'spot' | 'chosen' | 'review' | 'orn';
/** What the scheduler asks the learner to play. `bpm` null: an untimed pass. */
export interface BpsTake {
  from: number;
  to: number;
  bpm: number | null;
  /** Counted as in-context evidence by the estimator. */
  ctx: boolean;
  zoom: boolean;
  seg: string;
  why?: BpsWhy;
  /** A zoom-out: the segment it widens from. */
  around?: [number, number];
  /** A challenge take (announced; ../challenge.ts): the ask it rose from (♩). */
  chal?: { base: number; follow?: number; ep?: ChalEpisode };
  /** SPEC-PRACTICE-LOOP §3.7: played at the learner's own tempo (`bpm` is it; `ask` the scheduler's ♩) — faster: a
   *  self-announced challenge with its episode; slower: practice only (no evidence, the visit holds its ask). */
  own?: { kind: 'fast' | 'slow'; ask: number; ep?: ChalEpisode };
  /** F6 (owner 2026-12-12): the session's declared warm-up run; the tempo the next whole run goes back to (♩). */
  warmTo?: number;
  /** Owner 2026-12-13: the ask starts from the learner's own clean tempo on this span this session (BpsSession.ownAt, ♩). */
  ownFrom?: number;
  /** Owner 2026-12-13 (ornaments: two marks): the add-ornaments step — the take is clean only with every ornament of its
   *  bars played clean; practice for the ornaments, never evidence for the bars' tempo (BpsState.orn). */
  orn?: true;
  /** Owner 2026-12-20: this run's ask was lifted by a clean run over a longer span (nestedFloor); owner 2026-12-23: or this
   *  take's by its part's own last clean tempo this session (cleanAt). Clean, it updates the estimate with NEST_FLOOR_WEIGHT
   *  only (that clean take's evidence again); a bar that missed counts in full. */
  nestFloor?: true;
  /** A visit on bars that broke in the last run (BpsConfig.fixBroken). */
  fix?: true;
  /** The step up to this take is bigger than an ordinary one (the visit's last take was very clean). */
  big?: true;
}
/** What came back: per-bar wrong and written notes (judge.ts barCounts), whole-take accuracy and the verdict. */
export interface BpsOutcome {
  barErrors: Record<number, number>;
  barNotes: Record<number, number>;
  acc: number;
  clean: boolean;
  dur: number;
  timingOk?: boolean;
  /** A microphone take (§3.6.4: the input's false wrong notes are subtracted before a challenge is graded). */
  mic?: boolean;
  /** Graded on notes only (an uncalibrated output, a flexible piece): a timing failure never sets a challenge's ceiling. */
  notesOnly?: boolean;
  /** Stopped before the end. */
  stopped?: boolean;
  /** Owner 2026-12-13: an add-ornaments take — false when no ornament was played at all (left out, not tried). */
  ornTried?: boolean;
  /** The bars the player stopped in (judge.ts stopBarsOf). */
  stopBars?: number[];
  /** A take that was not clean: the bars it broke on → how often each broke since it was last closed (coach.ts brokenIn,
   *  openBreaks: the one trouble memory). */
  broke?: Record<number, number>;
  /** SPEC-STOPPED-TAKES: a take made of stops: the bars with no written note counted were not reached, and are no evidence. */
  part?: true;
  /** Not clean, "almost" (the one verdict): a hold — the same tempo again until FRUSTRATION.list.holdsBack in a row. */
  almost?: boolean;
  /** How clean a clean take was (tempo/step.ts takeQuality): it scales the next step (pieceGradedLn). Absent: an ordinary clean take. */
  q?: number;
}

/** What opens the next part or raises the run tempo (Bps.gate; the take screen's condition line). Tempos in ♩. */
export type BpsGate =
  /** A lagging bar must reach `need` (its estimate now `now`). */
  | { k: 'bar'; bar: number; need: number; now: number }
  /** The carry rule: `need` clean runs over the lagging bars, `done` so far. */
  | { k: 'runs'; need: number; done: number }
  /** The learned part (bars from–to) must reach `need` reliably (now `now`). */
  | { k: 'level'; from: number; to: number; need: number; now: number }
  /** Ready: the session's new-unit cap was reached (with the earned part off). */
  | { k: 'nextSession' }
  /** The session's share of new parts is used; one more is earned (BpsConfig.earnRuns): every open bar at `need` (the
   *  weakest short of it: `bar`, its estimate `now`; null = every bar there) and `runs` clean runs in a row of bars
   *  from–to, the whole open part (`done` so far). */
  | { k: 'earn'; bar: number | null; need: number; now: number; from: number; to: number; runs: number; done: number }
  /** The level is reached and this session may still open a part: the next take brings the new bars. */
  | { k: 'openNow' }
  /** Every part open: the run tempo rises after `need` clean runs in a row (`done` so far) … (F4, owner 2026-12-12: `cur`
   *  the whole run's tempo now — its last clean run, else the next ask — of the target `of`) */
  | { k: 'tempoRuns'; need: number; done: number; cur?: number; of?: number }
  /** … and the next clean run is played at `bpm`. */
  | { k: 'tempoNext'; bpm: number; cur?: number; of?: number }
  /** A challenge on the whole open part (bars 0–`to`; `all`: every part open) is the next take, at `bpm`; `follow`: it is
   *  a follow-up of a missed one (SPEC-PRACTICE-LOOP §3.6.5). */
  | { k: 'chalRun'; bpm: number; follow?: boolean; all: boolean; to: number; /** The run's first bar (absent = 0; a backward-chaining plan's open part ends on the last bar). */ from?: number };

export interface BarEst extends TempoEst {
  /** Best clean isolated / in-context tempo (log units) and the day, for a learned ρ. */
  iso: number;
  isoDay: number;
  ctxBest: number;
  ctxDay: number;
}
interface Seg {
  id: string;
  from: number;
  to: number;
  kind: 'unit' | 'join';
  /** The highest unit index it needs opened. */
  needs: number;
  /** Identical material a segment before it already holds (writtenBars; practice/material.ts): never visited, never
   *  counted as new. */
  copy?: boolean;
}
export interface BpsVisit {
  /** "Almost" takes in a row (BpsOutcome.almost; P9). */
  holds?: number;
  seg: string;
  from: number;
  to: number;
  takes: number;
  secs: number;
  streak: number;
  misses: number;
  narrowed: boolean;
  free: number;
  freeTakes: number;
  freeLeft: boolean;
  /** The step-down (owner 2026-12-11, tempoRule frustration): 'owed' — 2 misses in a row at the musical floor, the
   *  untimed pass is next; 'done' — given (once a session per segment: BpsSession.stepped; the next floor double-miss
   *  leaves). `easeMiss`: its untimed misses. */
  stepDown?: 'owed' | 'done';
  easeMiss?: number;
  why: BpsWhy;
  /** The tempo of the visit's last miss (♩), until a clean take: the next ask is never above it (a take's clean bars rise
   *  while its broken one falls, so the passage's weakest estimate — the ask — could rise after a miss). */
  missBpm?: number;
  /** The add-ornaments step (owner 2026-12-13): this visit's ask (♩) and the tempo it climbs to (the bars' own steady
   *  tempo); `key` the ornament span (`from-to`, BpsState.orn.at). */
  orn?: { bpm: number; top: number; key: string };
  /** The visit's last take, when it was clean: its tempo and how clean it was (the next step is scaled by it). */
  clean?: { bpm: number; q?: number };
  /** A visit on bars that broke in a run: the clean takes in a row that close it, and the run to play again after it. `at` (♩): the
   *  most it asks — the tempo of the run they broke in, then one run step over each clean take (owner 2026-12-23: a faster start is no
   *  repair and reads as faster after a miss). */
  fix?: { need: number; at: number; run: { from: number; to: number } };
}
interface BpsSession {
  /** The broken spots still to visit (fixBroken), the worst first; `fixRounds`: how often each broken bar (written) was sent here. */
  fix?: { from: number; to: number; need: number; at: number; run: { from: number; to: number }; bar: number }[];
  fixRounds?: Record<string, number>;
  budget: number;
  /** The takes of the visit that just ended (a challenge never stretches a visit past its cap). */
  endedTakes?: number;
  elapsed: number;
  lastVisitTake: Record<string, number>;
  visitsToday: Record<string, number>;
  secsToday: Record<string, number>;
  stallsToday: Record<string, number>;
  parked: string[];
  narrowNext: string[];
  visit: BpsVisit | null;
  prevSeg: string;
  queue: BpsTake[];
  shortVisits: number;
  zooms: number;
  sinceRun: number;
  sinceZoom: number;
  openedThisSession: number;
  /** The level the open bars are balanced against, frozen at the session's first take (and after each opening): the
   *  new-bars target holds still take after take (owner 2026-12-10, In May). */
  balRef?: number;
  /** Per written bar: the smallest spread (variance) its estimate had this session. The opening condition reads a bar's
   *  lower bound with it, so the need shown for a bar never rises take after take (a take far from the estimate adds
   *  more process noise than it brings evidence; owner 2026-12-10 sweep: "bar 12 at ♩92" became ♩93 after a clean run). */
  vMin?: Record<number, number>;
  recent: boolean[];
  slump: boolean;
  firstVisitDone: boolean;
  lastSpotClean: boolean | null;
  afterZoomSeg: string;
  /** Per segment visited this session: the day it was last played before this session (prevSessionLast). */
  prevLast?: Record<string, number>;
  /** The segments whose step-down was given this session (owner 2026-12-11: once a session — after it, a floor
   *  double-miss leaves the segment). */
  stepped?: string[];
  /** The run ladder per zoom block (`from-to`): the last run's tempo and the clean runs in a row this session. The whole
   *  open part's is `W` (BpsConfig.wholeLadder, SPEC-PRACTICE-LOOP §3.5), carried across openings: `earn` its clean
   *  whole runs in a row since the last opening (the earned part's count), `to` the open end it was last played to. */
  ladder?: Record<string, RunLadder>;
  /** The challenge takes this session (../challenge.ts): the shared counters, clean timed takes in a row, missed
   *  challenges per passage (`from-to`). */
  chal?: ChalCount & { /** The one practice run per span (`from-to`; ../challenge.ts runNext, the challenge reads runClean). */ run?: PracticeRun; fails: Record<string, number> };
  /** SPEC-PRACTICE-LOOP §5.3: the canonical spans (`from-to`, the originals) whose copy the reason line has named this
   *  session — "(same as bars 17–18)" is said the first time a copy is played in a session only. */
  copyNoted?: string[];
  /** "Practise these bars" (Bps.choose): the learner's chosen spans still to visit, in order (`free`: untimed first). */
  chosen?: { from: number; to: number; free?: boolean }[];
  /** F6 (owner 2026-12-12; BpsConfig.warmResume): the last session's last whole run was clean at `bpm` over bars 0–`to`:
   *  this session's first whole run is the warm-up, and the run after a clean warm-up goes back to `bpm`. Carried through
   *  sessions that played no whole run. */
  resume?: { bpm: number; to: number };
  /** Owner 2026-12-13 (Melody in F ♩110 → his ♩120 clean; the Minuet ♩110 → his ♩138 clean run): a clean take at the
   *  learner's own faster tempo is that span's reached tempo this session (`from-to` → ♩). The next asks on the span start
   *  from it (one tempo step up, never over the target) and never fall under it without a stated reason (a miss there
   *  clears it — the miss line says why). */
  ownAt?: Record<string, number>;
  /** Owner 2026-12-23 (Czerny Op. 599 No. 89: clean at ♩34 then asked ♩33, a clean challenge at ♩42 then ♩41; before it
   *  2026-12-13, the challenge alone): per span (`from-to` → ♩) the tempo of its last clean timed take this session, a
   *  challenge included. The same part never comes back under it (visitAsk, runPlain) until a take breaks on its bars: a miss
   *  with wrong notes there, or a miss with none named (the time, a stop) over them. A missed challenge clears nothing. */
  cleanAt?: Record<string, number>;
  /** Per span (`from-to`): the tempo it was last missed at this session and the written bars it broke on, until a clean take over
   *  them: a later visit of it is never asked faster (a clean bar of a run missed elsewhere is no clean take of the passage). */
  missAt?: Record<string, { bpm: number; bars: number[] }>;
  /** Owner 2026-12-13: the ornament spans whose add-ornaments visit started this session (once a session each). */
  ornToday?: string[];
  /** The last take was a challenge or the learner's own tempo: no add-ornaments visit opens with the next take. */
  ornHold?: true;
}
/** One block's run ladder this session (BpsSession.ladder). */
export interface RunLadder {
  bpm: number;
  streak: number;
  /** SPEC-STOPPED-TAKES: a run of the block was stopped after errors: its clean runs in a row start again at the next one (`streak`
   *  stays 1, so the block's tempo holds: the last clean run is still what it was). */
  cut?: true;
  miss?: number;
  /** The whole run's (`W`): clean whole runs in a row since the last opening (the earned part's proof). */
  earn?: number;
  /** The whole run's (`W`): the open end it was last played to. */
  to?: number;
  /** The step-down of this block today (owner 2026-12-11): 'owed' — missed twice in a row at its musical floor, an
   *  untimed run is next; 'done' — given (a clean untimed run: timed again at the floor); 'failed' — its untimed runs
   *  missed STEP_MAX_EASY times (challenge.ts stepEasy), or a floor double-miss after the rescue: left for the session. */
  stepDown?: 'owed' | 'done' | 'failed';
  easeMiss?: number;
  /** Owner 2026-12-20: the lowest tempo this block missed at this session (sticky: a later clean run does not clear it).
   *  A clean run over a longer span at or over it is no floor for this block's runs (nestedFloor): the miss is the news. */
  missLow?: number;
  /** How clean its last clean run was (BpsOutcome.q). */
  q?: number;
}
/**
 * The weight (0..1) of a clean take the nested floor asked in the estimate's update (BpsTake.nestFloor): the containing run
 * already told the estimate that the bars hold that tempo, so the nested clean take is that evidence again. Taken in full
 * (1), the floor made the sim's slow learner reach mastery ~10 % sooner and the learner rate (cold gain per minute) read it
 * as a faster learner: tests/pieceBalanceSim.test.ts "a slow learner never gets a speed-up (no false fast)", rate 1.116
 * against its 1.1 gate; at 0 (no evidence) practiceNoStall I13/I25 fail (every take over a bar moves its estimate).
 */
export const NEST_FLOOR_WEIGHT = 0.33;
/** The whole open part's run ladder key (BpsSession.ladder). */
export const WHOLE = 'W';
/** The piece's clean run for the challenge is the session's (any span: a challenge needs the piece's own streak, I10). */
const PIECE_RUN = 'piece';
/** The step-down's easier take on a span (SPEC-VARIATION-STEPS §2.5–§2.6, the shared challenge.ts stepEasy): clean →
 *  'return' (in time again at the floor); a miss → 'again', the STEP_MAX_EASY-th → 'leave'. `fails`: the misses so far. */
function easeTake(fails: number, clean: boolean): { step: 'return' | 'again' | 'leave'; fails: number } {
  const e = stepEasy({ ...stepOpen('span', 'span', { kind: 'untimed' }, 'floor', 'one'), easy: fails }, clean ? 'clean' : 'miss');
  return { step: e.step, fails: clean ? fails : fails + 1 };
}

/** A run ladder's step-down, carried when the ladder is rebuilt after a take (owner 2026-12-11). */
const stepDownOf = (lad: RunLadder | undefined): Pick<RunLadder, 'stepDown' | 'easeMiss' | 'missLow'> => ({
  ...(lad?.stepDown ? { stepDown: lad.stepDown, ...(lad.easeMiss ? { easeMiss: lad.easeMiss } : {}) } : {}),
  ...(lad?.missLow !== undefined ? { missLow: lad.missLow } : {}),
});
/** A block's clean runs in a row so far (none after a stopped run). */
const inRowOf = (lad: RunLadder | undefined): number => (lad?.cut ? 0 : (lad?.streak ?? 0));
/**
 * SPEC-STOPPED-TAKES rule 3: the take of bars `from`–`to` (the scheduler's) was stopped after errors: every run of clean takes over
 * them starts again (the visit's, the run ladder's and the earned part's, the carry rule's, the challenge's). No tempo, no
 * estimate and no miss is touched. Pure.
 */
export function bpsStopBreak(st0: BpsState, from: number, to: number): BpsState {
  const st = cloneBps(st0);
  const s = st.sess;
  if (s.visit && s.visit.from <= to && s.visit.to >= from) s.visit.streak = 0;
  if (s.ladder)
    s.ladder = Object.fromEntries(
      Object.entries(s.ladder).map(([k, l]) => {
        const [a, b] = k === WHOLE ? [0, l.to ?? Infinity] : k.split('-').map(Number);
        if (a > to || b < from || (!l.streak && !l.earn)) return [k, l];
        return [k, { ...l, streak: Math.min(1, l.streak), ...(l.streak ? { cut: true as const } : {}), ...(l.earn !== undefined ? { earn: 0 } : {}) }];
      }),
    );
  if (s.chal?.run) s.chal.run = runCut(s.chal.run, PIECE_RUN);
  if (st.lagRuns) st.lagRuns = 0;
  return st;
}
export interface BpsStats {
  zooms: number;
  visits: number;
  untimed: number;
  parks: number;
  forcedOpens: number;
  /** Openings by the carry rule (one weak bar carried). */
  carryOpens?: number;
  /** Openings past the session's newMax, earned (BpsConfig.earnRuns). */
  earnOpens?: number;
  opens: number;
  refreshBefore: boolean[];
  refreshAfter: boolean[];
}
export interface BpsState {
  v: 1;
  /** A teacher switched challenges off for this piece (§3.6.8, Q12): chalDue says no ('teacher'). */
  noChal?: boolean;
  units: { from: number; to: number }[];
  sections: number[];
  target: number;
  /** The share of the target a new bar starts at (tempo/pieceTempo.ts pieceEntry); absent = PIECE_START_SHARE. */
  entry?: number;
  nBars: number;
  opened: number;
  /** Backward chaining (SPEC-PRACTICE-LOOP P5, §7: "the opening order runs from the last unit"): the state is the piece
   *  mirrored — the scheduler's bar x is the piece's bar nBars − 1 − x, so its opening order (a prefix of units) runs from
   *  the piece's end, and every run of the open part ends on the last bar. The scheduler itself never reads this flag (one
   *  engine, nothing forked); piece/balanced.ts maps bars at its boundary. Absent = the piece as written. */
  rev?: boolean;
  /** Per bar index: the first bar with the same material (practice/material.ts canonOf: identical notes — a repeat sign's
   *  later pass and a literal copy alike; absent = every bar its own). The estimate of a copy is its first bar's
   *  (est[canon[b]]); est[b] of a copy is not read. */
  canon?: number[];
  /** The material map's version (absent = 1, the repeat-sign map of 2026-12-09; 2 = canonOf, SPEC-PRACTICE-LOOP §5.3). */
  canonV?: number;
  /** Per bar, its passage's musical floor (♩; coach barFloors). Absent: ♩30 (states and simulations without a piece). */
  floor?: number[];
  est: BarEst[];
  rho: number;
  segLastDay: Record<string, number>;
  segDays: Record<string, number[]>;
  carried: string[];
  /** Written bars that broke at least twice and are not closed yet (coach.ts openBreaks, kept in step by balanced.ts): their
   *  segments come first. */
  trouble?: number[];
  parkedTomorrow: string[];
  /** Clean in-context runs in a row over the lagging bars since the last opening (the carry rule). */
  lagRuns?: number;
  /** Owner 2026-12-10 (approved): the run step-down carried across sessions — per run block (`from-to`), while its last run missed:
   *  that run's tempo, the misses in a row and the tempo of the clean run before them (when there was one). The next
   *  session's first run of that block is asked at that clean tempo, else one step under the missed runs (never above
   *  yesterday's missed runs). Absent = no carry. */
  runMiss?: Record<string, { bpm: number; miss: number; clean?: number }>;
  /** Owner 2026-12-10 (approved): per written bar, the lowest need (♩) the new-bars line has had for it since the last
   *  opening. The 'bar' need never rises from one session to the next: the line shows min(this, today's need) and the
   *  opening condition is that very number. Cleared when a part opens (a new goal). Absent = none kept. */
  barNeed?: Record<number, number>;
  /** Per passage (`from-to`): the lowest missed challenge (♩) and its day — it sizes the next challenge only, never an
   *  ordinary ask (30 days fresh). */
  chalCeil?: Record<string, { bpm: number; day: number; /** The graded edge (♩) of that miss (§3.6.4; absent = none). */ e?: number }>;
  /** The piece's 4-bar windows (hop 2) for the challenge's material jump (SPEC-PRACTICE-LOOP §3.6.3): [first bar, last bar,
   *  onsets a beat (chords once), tempo-free points (pieceDifficulty windowParts, full weight)]. Derived from the piece on
   *  adoption (balanced.ts); absent on states without a piece (the notes a beat and λ 0 stand in). */
  chalWin?: [number, number, number, number][];
  /** The instrument the piece is practised on (the challenge's speed scale); absent = piano. */
  inst?: ChalInst;
  /** Per bar: written notes and beats (balanced.ts keeps them on the stored state; a challenge's notes a beat). */
  notes?: number[];
  beats?: number[];
  unbalancedSessions: number;
  secsSinceOpen: number;
  day: number;
  takeNo: number;
  sess: BpsSession;
  stats: BpsStats;
  /** The learner's applied pace (learnerRate stepPace; 1 = the defaults). */
  pace: number;
  /** Per unit: its last cold value (mean μ of its bars after its first take of a day), the day, its active seconds then. */
  cold: Record<number, { u: number; day: number; secs: number }>;
  /** Per unit: active seconds so far, and the day its cold value was last taken. */
  unitSecs: number[];
  coldDay: Record<number, number>;
  /** Cold-pair events for the learner-rate store, not yet taken by the caller (drained). */
  rateEvents: RateEvent[];
  /** The element id prefix of those events (e.g. `piece:<id>`). */
  rateItem: string;
  /** F3 (owner 2026-12-12): the one-time "every bar is in" line was given (balanced.ts: once a piece, kept with the plan). */
  allOpenSaid?: boolean;
  /**
   * Owner 2026-12-13 (ornaments: two marks). `bars`: the scheduler's bars holding an ornament sign (balanced.ts, from the
   * piece). `at`: per ornament span (`from-to`, see ornSpans), the best tempo (♩) its ornaments were all played clean at
   * in a timed take — any take, so a learner who plays them from the start needs no step. `only`: a learned plan whose
   * learner asked to add the ornaments: the scheduler serves the ornament step and then the whole run with them, nothing
   * else. Absent on a piece without signs.
   */
  orn?: { bars: number[]; at: Record<string, number>; only?: true; /** Per span: sessions to wait before the step is
   *  offered again — the learner played no ornament at all in its take (ORN_WAIT; a learned plan adding them ignores it). */ wait?: Record<string, number>;
    /** SPEC-PIECE-TOUCH §3 stage 7 (one add-a-layer step): the scheduler's bars whose touch failed in the last whole run at
     *  the target — visited by the same step as the ornament bars, on a learned plan adding its layers (`only`). */ tb?: number[] };
}
/** The touch-only and ornament starts are the tempo engine's (tempo/start.ts TOUCH_START, ORN_START, ornStartBpm). */
export { ORN_START, TOUCH_START } from '../tempo/start';
/** Owner 2026-12-13: the ornament step opens on bars steady at this share of the target (and learned, Bps.learned). */
export const ORN_STEADY = 0.9;
/** The longest ornament span (bars). */
export const ORN_SPAN = 4;
/** Add-ornaments visits a session on a plan still learning (a learned plan adding them: as many as it takes). */
export const ORN_PER_SESSION = 2;
/** Sessions the step waits on a span after a take of it with no ornament played at all (the learner left them out). */
export const ORN_WAIT = 3;

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const freshSession = (budget: number): BpsSession => ({
  budget,
  elapsed: 0,
  lastVisitTake: {},
  visitsToday: {},
  secsToday: {},
  stallsToday: {},
  parked: [],
  narrowNext: [],
  visit: null,
  prevSeg: '',
  queue: [],
  shortVisits: 0,
  zooms: 0,
  sinceRun: 0,
  sinceZoom: 0,
  openedThisSession: 0,
  recent: [],
  slump: false,
  firstVisitDone: false,
  lastSpotClean: null,
  afterZoomSeg: '',
  prevLast: {},
  ladder: {},
});

/** The material map's current version (BpsState.canonV). */
export const CANON_V = 2;

/** A new scheduler state: the first unit open. `canon`: practice/material.ts canonOf of the piece. */
export function newBpsState(units: { from: number; to: number }[], sections: number[], target: number, cfg: BpsConfig = BPS_TUNED, rateItem = 'piece', canon?: readonly number[], entryShare: number = PIECE_START_SHARE): BpsState {
  const nBars = Math.max(...units.map((u) => u.to)) + 1;
  // the piece's entry (tempo/pieceTempo.ts pieceEntry: level over complexity, in the density frame): the prior of every bar
  const entry = Math.log(entryShare);
  const cn = canonFor(canon, nBars);
  return {
    v: 1,
    units: units.map((u) => ({ from: u.from, to: u.to })),
    sections: sections.length ? [...sections] : [0],
    target,
    ...(entryShare !== PIECE_START_SHARE ? { entry: entryShare } : {}),
    nBars,
    opened: 1,
    ...(cn ? { canon: cn } : {}),
    canonV: CANON_V,
    est: Array.from({ length: nBars }, () => ({ ...newEst(entry, EST_V0), iso: -Infinity, isoDay: -99, ctxBest: -Infinity, ctxDay: -99 })),
    rho: cfg.rho0,
    segLastDay: {},
    segDays: {},
    carried: [],
    parkedTomorrow: [],
    unbalancedSessions: 0,
    secsSinceOpen: 0,
    day: 0,
    takeNo: 0,
    sess: freshSession(25 * 60),
    stats: { zooms: 0, visits: 0, untimed: 0, parks: 0, forcedOpens: 0, opens: 0, refreshBefore: [], refreshAfter: [] },
    pace: 1,
    cold: {},
    unitSecs: units.map(() => 0),
    coldDay: {},
    rateEvents: [],
    rateItem,
  };
}

/** Bar b of the piece (as written) → the piece bar whose estimate it shares (its written bar's first copy in the order
 *  the scheduler learns it: a mirrored state's map read back). b itself without a map or a state. */
export function writtenBar(st: Pick<BpsState, 'canon' | 'rev' | 'nBars'> | null | undefined, b: number): number {
  const c = st?.canon;
  if (!c) return b;
  if (!st.rev) return c[b] ?? b;
  const N = st.nBars - 1;
  return N - (c[N - b] ?? N - b);
}

/** The written-bar map to keep: only when it has a later pass and fits the bars (else none: every bar its own). */
export function canonFor(canon: readonly number[] | undefined, nBars: number): number[] | undefined {
  if (!canon || canon.length !== nBars || !canon.some((c, b) => c !== b)) return undefined;
  return canon.every((c, b) => Number.isInteger(c) && c >= 0 && c <= b) ? [...canon] : undefined;
}

/** A deep copy (the plan stays immutable: the coach clones before it records). -Infinity survives (JSON would not). */
export function cloneBps(s: BpsState): BpsState {
  return {
    ...s,
    units: s.units.map((u) => ({ ...u })),
    sections: [...s.sections],
    ...(s.canon ? { canon: [...s.canon] } : {}),
    ...(s.floor ? { floor: [...s.floor] } : {}),
    est: s.est.map((e) => ({ ...e })),
    segLastDay: { ...s.segLastDay },
    segDays: Object.fromEntries(Object.entries(s.segDays).map(([k, v]) => [k, [...v]])),
    carried: [...s.carried],
    parkedTomorrow: [...s.parkedTomorrow],
    ...(s.runMiss ? { runMiss: Object.fromEntries(Object.entries(s.runMiss).map(([k, v]) => [k, { ...v }])) } : {}),
    ...(s.barNeed ? { barNeed: { ...s.barNeed } } : {}),
    ...(s.chalCeil ? { chalCeil: Object.fromEntries(Object.entries(s.chalCeil).map(([k, v]) => [k, { ...v }])) } : {}),
    ...(s.chalWin ? { chalWin: s.chalWin.map((w) => [...w] as [number, number, number, number]) } : {}),
    ...(s.orn ? { orn: { ...s.orn, bars: [...s.orn.bars], at: { ...s.orn.at }, ...(s.orn.wait ? { wait: { ...s.orn.wait } } : {}), ...(s.orn.tb ? { tb: [...s.orn.tb] } : {}) } } : {}),
    sess: {
      ...s.sess,
      ...(s.sess.ornToday ? { ornToday: [...s.sess.ornToday] } : {}),
      lastVisitTake: { ...s.sess.lastVisitTake },
      visitsToday: { ...s.sess.visitsToday },
      secsToday: { ...s.sess.secsToday },
      stallsToday: { ...s.sess.stallsToday },
      parked: [...s.sess.parked],
      narrowNext: [...s.sess.narrowNext],
      visit: s.sess.visit ? { ...s.sess.visit } : null,
      queue: s.sess.queue.map((t) => ({ ...t, ...(t.around ? { around: [t.around[0], t.around[1]] as [number, number] } : {}), ...(t.chal ? { chal: { ...t.chal, ...(t.chal.ep ? { ep: { ...t.chal.ep, probes: t.chal.ep.probes.map((p) => ({ ...p })) } } : {}) } } : {}) })),
      ...(s.sess.chal ? { chal: { ...s.sess.chal, fails: { ...s.sess.chal.fails } } } : {}),
      recent: [...s.sess.recent],
      prevLast: { ...(s.sess.prevLast ?? {}) },
      ...(s.sess.vMin ? { vMin: { ...s.sess.vMin } } : {}),
      ladder: Object.fromEntries(Object.entries(s.sess.ladder ?? {}).map(([k, v]) => [k, { ...v }])),
      ...(s.sess.copyNoted ? { copyNoted: [...s.sess.copyNoted] } : {}),
      ...(s.sess.chosen ? { chosen: s.sess.chosen.map((c) => ({ ...c })) } : {}),
      ...(s.sess.fix ? { fix: s.sess.fix.map((f) => ({ ...f, run: { ...f.run } })) } : {}),
      ...(s.sess.missAt ? { missAt: { ...s.sess.missAt } } : {}),
      ...(s.sess.fixRounds ? { fixRounds: { ...s.sess.fixRounds } } : {}),
    },
    stats: { ...s.stats, refreshBefore: [...s.stats.refreshBefore], refreshAfter: [...s.stats.refreshAfter] },
    cold: Object.fromEntries(Object.entries(s.cold).map(([k, v]) => [k, { ...v }])),
    unitSecs: [...s.unitSecs],
    coldDay: { ...s.coldDay },
    rateEvents: [...s.rateEvents],
  };
}

/** Stored state back from JSON (−Infinity became null). */
export function reviveBps(s: BpsState): BpsState {
  for (const e of s.est) {
    if (typeof e.iso !== 'number') e.iso = -Infinity;
    if (typeof e.ctxBest !== 'number') e.ctxBest = -Infinity;
  }
  return s;
}

export class Bps {
  readonly cfg: BpsConfig;
  readonly st: BpsState;
  readonly segs: Seg[];
  /** Per bar, the first position of its seam's pair (practice/material.ts pairCanonOf); null without written bars. */
  private readonly pairs: number[] | null;

  /** `canon` (a new state only): per bar, the first bar with the same material (practice/material.ts canonOf). */
  constructor(units: { from: number; to: number }[], sections: number[], target: number, cfg: Partial<BpsConfig> = {}, state?: BpsState, canon?: readonly number[]) {
    this.cfg = { ...BPS_DOC, ...cfg };
    this.st = state ?? newBpsState(units, sections, target, this.cfg, 'piece', canon);
    const us = this.st.units;
    const segs: Seg[] = us.map((u, i) => ({ id: `U${i}`, from: u.from, to: u.to, kind: 'unit', needs: i }));
    for (let i = 0; i + 1 < us.length; i++) segs.push({ id: `J${i}`, from: us[i].to, to: us[i + 1].from, kind: 'join', needs: i + 1 });
    // identical material (SPEC-PRACTICE-LOOP §5.2, practice/material.ts): a unit whose bars and inner seams are all copies
    // of earlier material, and a join whose pair (canon a, canon a + 1) was already played, are copies
    this.pairs = this.cfg.writtenBars && this.st.canon ? pairCanonOf(this.st.canon) : null;
    for (const sg of segs) {
      if (sg.kind === 'unit') {
        if (this.isCopyUnit(sg.needs)) sg.copy = true;
      } else if (this.pairs && (this.pairs[sg.from] ?? sg.from) < sg.from) sg.copy = true;
    }
    this.segs = segs;
  }
  /** The engine over a stored state (not copied: clone first to keep the stored one). */
  static of(state: BpsState, cfg: Partial<BpsConfig> = BPS_TUNED): Bps {
    return new Bps(state.units, state.sections, state.target, cfg, state);
  }

  // views of the state (the simulation reads and sets these)
  get opened(): number {
    return this.st.opened;
  }
  set opened(n: number) {
    this.st.opened = n;
  }
  get est(): BarEst[] {
    return this.st.est;
  }
  get rho(): number {
    return this.st.rho;
  }
  get stats(): BpsStats {
    return this.st.stats;
  }
  get units(): { from: number; to: number }[] {
    return this.st.units;
  }
  get target(): number {
    return this.st.target;
  }
  private get s(): BpsSession {
    return this.st.sess;
  }
  /** §3.7: a measuring take is still due this session (the first visit: the cold take) — the learner's own tempo waits. */
  get measuring(): boolean {
    return !this.st.sess.firstVisitDone;
  }
  /** §3.7: the self-announced challenge of a take at the learner's own tempo `bpm` (♩) over the scheduler's ask `t.bpm`:
   *  the span's evidence and material, as a challenge on it reads them. */
  ownEp(t: BpsTake, bpm: number): ChalEpisode {
    const T = this.st.target;
    const ev = this.chalEvidence(t.from, t.to, t.zoom, t.ctx);
    const mat = this.chalMaterialOf(t.from, t.to);
    const base = t.bpm ?? T;
    return chalOwnOpen({ module: 'piece', mat: `${this.st.rateItem}:${t.from}-${t.to}`, area: this.chalArea, base, bpm, target: T, mu: ev.mu, sigma: ev.sigma, nps: (mat.npb * base) / 60, lam: mat.lam, inst: chalInstOfId(this.st.inst), pace: this.st.pace, beta: chalBeta(this.chalArea), st: CHAL_STEP });
  }
  private get estCfg(): EstConfig {
    return { w: this.cfg.w, z: this.cfg.z, D: this.cfg.D, q: this.cfg.q, qTake: this.cfg.qTake };
  }
  /** The knobs the learner's pace moves (pace 1 = the config exactly). */
  private get knobs() {
    return paceKnobs(this.st.pace, { visitTakes: this.cfg.k, newMax: this.cfg.newMax, pClimb: this.cfg.pClimb, prefixEvery: this.cfg.prefixEvery });
  }

  // ------------------------------------------------------------ written bars (owner 2026-12-09)
  /** The bar whose estimate bar b uses: its written bar's first played copy (b itself without writtenBars). */
  c(b: number): number {
    if (!this.cfg.writtenBars) return b;
    const k = this.st.canon?.[b];
    return k === undefined ? b : k;
  }
  /** Bar b's estimate (a later pass shares its first copy's). */
  E(b: number): BarEst {
    return this.st.est[this.c(b)];
  }
  /** Unit i holds later passes of written bars only (each bar's first copy is played before it): not new material. */
  isCopyUnit(i: number): boolean {
    const u = this.st.units[i];
    if (!u || !this.cfg.writtenBars || !this.st.canon) return false;
    return isCopySpan(this.st.canon, this.pairs ?? pairCanonOf(this.st.canon), u.from, u.to);
  }
  /** Units of later passes right after the open part open with it, at once (no new material, no opening of their own:
   *  the session's new-unit cap, the balancing wait and the carry count are left as they are). Idempotent. */
  syncRepeats(): void {
    const st = this.st;
    while (st.opened < st.units.length && this.isCopyUnit(st.opened)) {
      const u = st.units[st.opened];
      let ok = true;
      for (let b = u.from; b <= u.to; b++) if (this.c(b) > this.openEnd) ok = false;
      if (!ok) break;
      st.opened++;
    }
  }
  /** The written bars of from..to (each bar's first copy, once, in playing order). */
  writtenIn(from: number, to: number): number[] {
    const out: number[] = [];
    for (let b = from; b <= to; b++) if (!out.includes(this.c(b))) out.push(this.c(b));
    return out;
  }

  /** The run ladder's key of block from..to: the whole open part is one ladder (`W`, BpsConfig.wholeLadder); a section
   *  its bar range. */
  ladKey(from: number, to: number): string {
    return this.cfg.wholeLadder && from === 0 && to === this.openEnd ? WHOLE : `${from}-${to}`;
  }
  /** The whole open part's run ladder this session (undefined before its first run). */
  wholeLadder(): RunLadder | undefined {
    return this.s.ladder?.[this.ladKey(0, this.openEnd)];
  }

  // ------------------------------------------------------------ the estimate (§2.2)
  L(b: number): number {
    const e = this.E(b);
    return e.mu - this.cfg.z * Math.sqrt(e.v);
  }
  M(from: number, to: number): number {
    let m = Infinity;
    for (let b = from; b <= to; b++) m = Math.min(m, this.L(b));
    return m;
  }
  /** The bars' own recorded clean tempo (♩): the slowest bar's best clean take in the last week (in context or alone),
   *  or null when a bar has none. */
  /** Owner 2026-12-13 (ornaments: two marks): the ornament spans — the written bars holding a sign (a copy's sign is its
   *  original's), neighbours joined inside one unit, ORN_SPAN bars at most; `key` is `from-to`. */
  ornSpans(): { from: number; to: number; key: string }[] {
    // (SPEC-PIECE-TOUCH: a learned plan adding its layers visits the bars whose touch failed too — the one step)
    const bars = [...new Set([...(this.st.orn?.bars ?? []), ...(this.st.orn?.only ? (this.st.orn.tb ?? []) : [])].map((b) => this.c(b)))].sort((a, b) => a - b);
    const unitOf = (b: number) => this.st.units.findIndex((u) => b >= u.from && b <= u.to);
    const out: { from: number; to: number; key: string }[] = [];
    for (const b of bars) {
      const last = out[out.length - 1];
      if (last && b === last.to + 1 && unitOf(b) === unitOf(last.from) && b - last.from < ORN_SPAN) last.to = b;
      else out.push({ from: b, to: b, key: '' });
    }
    return out.map((x) => ({ ...x, key: `${x.from}-${x.to}` }));
  }
  /** The tempo an ornament span's step climbs to: its bars' own recorded clean tempo (never over the target), or null when
   *  the bars are not steady at tempo yet (learned and at ORN_STEADY of the target). */
  ornTop(from: number, to: number): number | null {
    const rec = this.recordedBpm(from, to);
    if (rec === null || rec < ORN_STEADY * this.st.target - 1e-9) return null;
    if (!this.st.orn?.only && !this.learned(from, to)) return null;
    return Math.min(this.st.target, rec);
  }
  /** The ornament spans still to add (their ornaments not yet clean at the bars' steady tempo), steady ones only. */
  ornDue(): { from: number; to: number; key: string; top: number }[] {
    const at = this.st.orn?.at ?? {};
    const out: { from: number; to: number; key: string; top: number }[] = [];
    for (const sp of this.ornSpans()) {
      if (sp.to > this.openEnd) continue;
      if (!this.st.orn?.only && (this.st.orn?.wait?.[sp.key] ?? 0) > 0) continue;
      const top = this.ornTop(sp.from, sp.to);
      if (top !== null && (at[sp.key] ?? 0) < top) out.push({ ...sp, top });
    }
    return out;
  }
  /** Every ornament span's ornaments clean at its bars' steady tempo (true for a piece without signs). */
  ornAllAdded(): boolean {
    const at = this.st.orn?.at ?? {};
    return this.ornSpans().every((sp) => (at[sp.key] ?? 0) >= Math.min(this.st.target, this.recordedBpm(sp.from, sp.to) ?? this.st.target));
  }
  /** The add-ornaments visit of a span: untimed first, then timed from ORN_START of its steady tempo (or the tempo its
   *  ornaments were clean at before), climbing to it. No scheduler bookkeeping: a visit for the ornaments only. */
  private ornVisit(sp: { from: number; to: number; key: string; top: number }): BpsVisit {
    const s = this.s;
    s.ornToday = [...(s.ornToday ?? []), sp.key];
    const prev = this.st.orn?.at[sp.key] ?? 0;
    // a span with no ornament sign is the touch layer's (SPEC-PIECE-TOUCH §3 stage 7): timed from ~90 % of its steady tempo
    const touchOnly = !(this.st.orn?.bars ?? []).some((b) => this.c(b) >= sp.from && this.c(b) <= sp.to);
    const bpm = ornStartBpm(sp.top, this.floorOf(sp.from, sp.to), prev, touchOnly);
    return { seg: this.segOver(sp.from, sp.to).id, from: sp.from, to: sp.to, takes: 0, secs: 0, streak: 0, misses: 0, narrowed: true, free: 0, freeTakes: 0, freeLeft: !touchOnly, why: 'orn', orn: { bpm, top: sp.top, key: sp.key } };
  }
  /** The take of an open add-ornaments visit. */
  private ornTakeOf(v: BpsVisit): BpsTake {
    if (v.freeLeft) return { from: v.from, to: v.to, bpm: null, ctx: false, zoom: false, seg: v.seg, why: 'untimed', orn: true };
    return { from: v.from, to: v.to, bpm: v.orn!.bpm, ctx: false, zoom: false, seg: v.seg, why: 'orn', orn: true };
  }
  /** A learned plan adding its ornaments (`orn.only`): the step on each span still to add, then the whole piece with them
   *  at the target; nothing else. */
  private ornOnlyTake(): BpsTake {
    const s = this.s;
    if (s.visit?.orn) return this.ornTakeOf(s.visit);
    s.visit = null;
    s.queue = [];
    const due = this.ornDue();
    // (spans not visited this session first; all of them visited: round again)
    const pick = due.find((d) => !s.ornToday?.includes(d.key)) ?? due[0];
    if (pick) {
      s.visit = this.ornVisit(pick);
      return this.ornTakeOf(s.visit);
    }
    const end = this.st.nBars - 1;
    return { from: 0, to: end, bpm: this.st.target, ctx: true, zoom: true, seg: this.segOver(0, end).id, why: 'orn', orn: true };
  }
  /** The learner played no ornament in the step's take: the visit ends, the span waits ORN_WAIT sessions (never on a
   *  learned plan adding them: it asked for them). True when it ended. */
  private ornLeftOut(v: BpsVisit, o: BpsOutcome): boolean {
    if (o.ornTried !== false || this.st.orn?.only || !this.st.orn) return false;
    this.st.orn.wait = { ...(this.st.orn.wait ?? {}), [v.orn!.key]: ORN_WAIT };
    this.s.visit = null;
    this.s.prevSeg = v.seg;
    return true;
  }
  /** An add-ornaments take recorded (the visit's own climb; never evidence for the bars' tempo). */
  private recordOrn(v: BpsVisit, t: BpsTake, o: BpsOutcome): void {
    const s = this.s;
    if (this.ornLeftOut(v, o)) return;
    const orn = v.orn!;
    const at = this.st.orn ? this.st.orn.at : {};
    const bpm = t.bpm ?? orn.bpm;
    let end = false;
    if (o.clean) {
      v.misses = 0;
      v.streak++;
      at[orn.key] = Math.max(at[orn.key] ?? 0, bpm);
      if (bpm >= orn.top) end = true;
      else orn.bpm = Math.min(orn.top, Math.max(bpm + 1, this.ownStep(bpm, v.from, v.to)));
    } else {
      v.streak = 0;
      v.misses++;
      const atFloor = bpm <= this.floorOf(v.from, v.to);
      // the one frustration ladder: untimed when far or at the floor, never narrowed (the span is the ornaments' bars);
      // 2 misses in a row a step down; the stall leaves the visit (no park: the bars' own practice goes on)
      // (the piece's own rule, owner 2026-12-08: an untimed pass first when far or at the floor)
      const fr = frustration('segment', { misses: v.misses, atFloor, far: o.acc < FRUSTRATION.segment.farAcc || atFloor, helped: v.freeTakes > 0, canNarrow: false, stalls: 1, steps: STEP_MAX });
      if (fr.ease?.kind === 'untimed') {
        v.freeLeft = true;
        v.free = 0;
      } else if (v.misses >= FRUSTRATION.segment.narrow) orn.bpm = Math.max(this.floorOf(v.from, v.to), pieceDropBpm(bpm, this.npbOf(v.from, v.to)));
      if (fr.leave) end = true;
    }
    if (v.takes >= this.knobs.visitTakes + 2 || v.secs >= this.cfg.tVisit) end = true;
    if (end) {
      s.visit = null;
      s.prevSeg = v.seg;
    }
  }
  recordedBpm(from: number, to: number): number | null {
    let m = Infinity;
    for (let b = from; b <= to; b++) {
      const e = this.E(b);
      const ctx = this.st.day - e.ctxDay <= 7 ? e.ctxBest : -Infinity;
      const iso = this.st.day - e.isoDay <= 7 ? e.iso : -Infinity;
      const u = Math.max(ctx, iso);
      if (!(u > -9)) return null;
      m = Math.min(m, u);
    }
    return Number.isFinite(m) ? Math.min(this.st.target, Math.round(this.st.target * Math.exp(m))) : null;
  }
  private muMin(from: number, to: number): number {
    let m = Infinity;
    for (let b = from; b <= to; b++) m = Math.min(m, this.E(b).mu);
    return m;
  }
  get openEnd(): number {
    return this.st.units[this.st.opened - 1].to;
  }
  /** The open segments to learn (copies of written bars left out: they are their originals). */
  openSegs(): Seg[] {
    return this.segs.filter((s) => s.needs < this.st.opened && !s.copy);
  }
  /** The learned part's level ℓ: the median M of the open units (written material: units of later passes left out). */
  level(): number {
    return median(this.st.units.slice(0, this.st.opened).filter((_, i) => !this.isCopyUnit(i)).map((u) => this.M(u.from, u.to)));
  }
  /** The level the open bars are balanced against. Owner 2026-12-10 (In May: "each clean take raises the bar the new
   *  bars wait for"): while parts are still locked, the reference is the level frozen at the session's first take, so a
   *  lagging bar's target is not pushed up by every clean run of the rest; once every part is open it is the current level. */
  //  Owner 2026-12-10 (the no-stall sweep, tests/practiceNoStall.test.ts): the reference never rises within a session (record
  //  lowers the frozen value with the level, never raises it), and it is never above the goal the open bars are asked at —
  //  clean takes at the 80 % cap carry the estimates past it (In May: "bar 21 at ♩105" on a ♩96 piece played at ♩77),
  //  and a target no take may be asked at is a gate with no exit.
  private balRef(): number {
    const l = this.level();
    const f = this.st.sess.balRef;
    const r = this.st.opened < this.st.units.length && f !== undefined ? Math.min(l, f) : l;
    return Math.min(r, this.goal());
  }
  /** The spread the opening condition reads for bar b: its smallest this session (BpsSession.vMin). */
  private gateV(b: number): number {
    const v = this.E(b).v;
    const m = this.st.sess.vMin?.[this.c(b)];
    return m === undefined ? v : Math.min(m, v);
  }
  /** `gating`: the opening condition's reading (the session's reference and smallest spreads, each bar's need as the line
   *  shows it), else the live bounds. */
  balanced(ref = this.level(), gating = false): boolean {
    if (gating) return this.laggingBars(ref, true).length === 0;
    const l = ref;
    return this.openSegs().every((s) => this.M(s.from, s.to) >= l - this.cfg.delta);
  }
  /** The open bars that keep the learned part unbalanced: lower bound under the level − δ. `gating`: the opening
   *  condition — the bar's estimate under its need (gateNeed: the number the new-bars line shows). */
  laggingBars(ref = this.level(), gating = false): number[] {
    const thr = ref - this.cfg.delta;
    const out: number[] = [];
    for (let b = 0; b <= this.openEnd; b++) if (this.c(b) === b && (gating ? !this.reaches(b, this.gateNeed(b, ref)) : this.L(b) < thr)) out.push(b);
    return out;
  }
  /** Bar b's need for the next opening (♩, the new-bars line's number): its lower bound (the session's smallest spread)
   *  within δ of the reference, in its estimate's terms — never above the lowest need it had in an earlier session since
   *  the last opening (BpsState.barNeed; owner 2026-12-10, approved: the number never rises from one session to the
   *  next). The bar is there when its estimate reaches this number, not a higher one. */
  gateNeed(b: number, ref = this.balRef()): number {
    const cur = this.needBpm(b, ref);
    const low = this.st.barNeed?.[this.c(b)];
    return low !== undefined ? Math.min(cur, low) : cur;
  }
  /** The opening condition's reference (the session's frozen level, never above the goal). */
  gateRef(): number {
    return this.balRef();
  }
  /** The carry rule is what opens the next part now (the gate line's "after 2 clean runs"): its lagging bars, else null. */
  private carryLag(): number[] | null {
    const lag = this.openLag();
    return lag && Number.isFinite(this.cfg.carryRuns) && lag.length <= this.cfg.carryBars && this.level() >= this.cfg.eOpen + this.knobs.openShift ? lag : null;
  }
  /** The bars the next opening waits on today (the gate line's lagging bars), else null. */
  private openLag(): number[] | null {
    const st = this.st;
    if (st.opened >= st.units.length || st.sess.openedThisSession >= this.knobs.newMax) return null;
    const lag = this.laggingBars(this.balRef(), true);
    return lag.length ? lag : null;
  }
  /** Weakest first: the open segment holding the lowest bar while the learned part is unbalanced (null when balanced).
   *  Ties: a unit before a join (the unit holds the bar with its own phrase around it). */
  blocker(): Seg | null {
    if (this.balanced()) return null;
    let best: Seg | null = null;
    let bm = Infinity;
    for (const s of this.openSegs()) {
      const m = this.M(s.from, s.to);
      if (m < bm - 1e-12) {
        best = s;
        bm = m;
      }
    }
    return best;
  }
  /** The carry rule (owner 2026-12-09: one weak bar must not freeze new material): at most carryBars bars lag, the level
   *  is high enough to open, carryRuns clean runs over them in a row, and each was visited this session. */
  private carryReady(): boolean {
    const st = this.st;
    if (!Number.isFinite(this.cfg.carryRuns) || st.opened >= st.units.length) return false;
    if ((st.lagRuns ?? 0) < this.cfg.carryRuns || this.level() < this.cfg.eOpen + this.knobs.openShift) return false;
    // the gate line's lagging bars (the session's reference): the runs it counts are over the bars it names
    const lag = this.laggingBars(this.balRef(), true);
    if (!lag.length || lag.length > this.cfg.carryBars) return false;
    const segs = this.openSegs();
    return lag.every((b) => segs.some((sg) => (this.s.visitsToday[sg.id] ?? 0) > 0 && sg.from <= b && b <= sg.to));
  }
  /** A bar's need against reference `ref` in its estimate's terms (♩, as the line shows it): the opening condition is on
   *  its lower bound (the session's smallest spread) reaching ref − δ, i.e. on its estimate reaching this number. */
  private needBpm(b: number, ref: number): number {
    return Math.round(this.st.target * Math.exp(ref - this.cfg.delta + this.cfg.z * Math.sqrt(this.gateV(b))));
  }
  /** Bar b's estimate has reached `need` ♩ (the number the line shows, not a rounding of it). */
  private reaches(b: number, need: number): boolean {
    return this.st.target * Math.exp(this.E(b).mu) >= need - 1e-9;
  }
  // ---- the earned part (owner 2026-12-10, approved): past the session's newMax, one more part opens when every open bar
  //      is at the session's goal (the run target it can ask for; within δ in lower-bound terms, the balance tolerance)
  //      and the last earnRuns runs of the whole open part were clean. Each further part needs the same proof again (a new
  //      open part is a new whole-run block, its streak starts at 0).
  /** The session's share is used and a part is left to earn. */
  private earning(): boolean {
    const st = this.st;
    return Number.isFinite(this.cfg.earnRuns) && st.opened < st.units.length && st.sess.openedThisSession >= this.knobs.newMax;
  }
  /** Bar b's need for the earned part (♩): its lower bound within δ of the goal, in its estimate's terms — never over the
   *  goal's own tempo (a bar estimated at the run target is there, however wide its spread: a need over the tempo any
   *  take is asked at would be a gate with no exit). */
  private earnNeed(b: number): number {
    const g = this.goal();
    return Math.min(this.needBpm(b, g), Math.round(this.st.target * Math.exp(g)));
  }
  /** The open written bars short of the goal for the earned part (the engine's own check; the sweep probes it). */
  earnShort(): number[] {
    const out: number[] = [];
    for (let b = 0; b <= this.openEnd; b++) if (this.c(b) === b && !this.reaches(b, this.earnNeed(b))) out.push(b);
    return out;
  }
  /** Clean runs in a row of the whole open part since the last opening this session (the whole ladder's `earn`; on
   *  range-keyed ladders the new whole's streak). */
  earnDone(): number {
    const lad = this.wholeLadder();
    return (this.cfg.wholeLadder ? lad?.earn : lad?.streak) ?? 0;
  }
  private earnReady(): boolean {
    return this.earning() && this.earnDone() >= this.cfg.earnRuns && this.earnShort().length === 0;
  }
  /** Every open bar is at the goal and the earned part waits on whole runs: every run is the whole open part. */
  private earnRunsPending(): boolean {
    return this.earning() && this.earnShort().length === 0;
  }
  /** What opens the next part, or (every part open) what raises the run tempo — the take screen's one condition line. */
  gate(): BpsGate {
    const st = this.st;
    const bpmOf = (u: number) => Math.round(st.target * Math.exp(u));
    // a whole-run challenge (or its follow-up) is the next take: the line names it (SPEC-PRACTICE-LOOP §3.6.5, red team B1)
    const q0 = st.sess.queue[0];
    if (q0?.chal && q0.zoom && q0.from === 0 && q0.to === this.openEnd && q0.bpm !== null) return { k: 'chalRun', bpm: q0.bpm, ...(q0.chal.follow ? { follow: true } : {}), all: st.opened >= st.units.length, to: q0.to };
    if (st.opened >= st.units.length) {
      const lad = this.wholeLadder();
      const streak = inRowOf(lad);
      // the next whole run's own tempo (zoomTake's), not a step computed apart from it (owner 2026-12-10 sweep: the line
      // said ♩78, the run came at ♩80)
      // F4 (owner 2026-12-12): the whole run's tempo now — its last clean run this session, else the tempo it goes back to
      // (F6), else its next ask — of the target
      const R = this.resumeOf(0, this.openEnd);
      const cur = lad && lad.streak >= 1 && !(lad.miss ?? 0) ? lad.bpm : !lad && R !== null ? R : this.runBpm(0, this.openEnd);
      const where = { cur, of: st.target };
      if (this.cfg.runLadder && lad && streak >= this.cfg.runStreak) return { k: 'tempoNext', bpm: this.runBpm(0, this.openEnd), ...where };
      return { k: 'tempoRuns', need: this.cfg.runStreak, done: Math.min(streak, this.cfg.runStreak - 1), ...where };
    }
    // this session opened its share of new parts: nothing opens before the next session, whatever the bars do (a lagging
    // bar's line here named a condition that decided nothing today, and a clean run with one slip in it turned "next
    // session" back into "2 clean runs" — owner 2026-12-10 sweep) — unless one more part is earned (BpsConfig.earnRuns)
    if (st.sess.openedThisSession >= this.knobs.newMax) {
      if (!this.earning()) return { k: 'nextSession' };
      const short = this.earnShort();
      const runs = { from: 0, to: this.openEnd, runs: this.cfg.earnRuns, done: Math.min(this.earnDone(), this.cfg.earnRuns) };
      if (!short.length) return { k: 'earn', bar: null, need: this.earnNeed(0), now: bpmOf(this.E(0).mu), ...runs };
      // the bar furthest from its need
      let b0 = short[0];
      const gap = (b: number) => Math.log(this.earnNeed(b) / st.target) - this.E(b).mu;
      for (const b of short) if (gap(b) > gap(b0) + 1e-12) b0 = b;
      const need = this.earnNeed(b0);
      return { k: 'earn', bar: b0, need, now: Math.min(bpmOf(this.E(b0).mu), need - 1), ...runs };
    }
    const lvl = this.level();
    const lag = this.laggingBars(this.balRef(), true);
    if (lag.length) {
      if (Number.isFinite(this.cfg.carryRuns) && lag.length <= this.cfg.carryBars && lvl >= this.cfg.eOpen + this.knobs.openShift)
        return { k: 'runs', need: this.cfg.carryRuns, done: Math.min(st.lagRuns ?? 0, this.cfg.carryRuns - 1) };
      // the bar furthest from its need; the condition is on the bar's lower bound, shown in its estimate's terms (the bound
      // plus its current spread) measured against the session's frozen level — against the live level it rose with every
      // clean run of the rest — and never above the need it had in an earlier session (gateNeed)
      const ref = this.balRef();
      const gap = (b: number) => Math.log(this.gateNeed(b, ref) / st.target) - this.E(b).mu;
      let b0 = lag[0];
      for (const b of lag) if (gap(b) > gap(b0) + 1e-12) b0 = b;
      const need = this.gateNeed(b0, ref);
      // (unmet: "now" stays under the need on the screen, whatever the rounding)
      return { k: 'bar', bar: b0, need, now: Math.min(bpmOf(this.E(b0).mu), need - 1) };
    }
    const need = this.cfg.eOpen + this.knobs.openShift;
    if (lvl < need) return { k: 'level', from: 0, to: this.openEnd, need: bpmOf(need), now: Math.min(bpmOf(lvl), bpmOf(need) - 1) };
    // reached: the next take opens the part
    return { k: 'openNow' };
  }
  /** The goal of the gap and of the visits: the level cap while units are locked, else the target. */
  goal(): number {
    // owner 2026-12-10 (In May, stuck at ♩77 = 80% for a whole session): once this session's share of new parts is used,
    // nothing new can open today, so the cap no longer protects new material: the open part climbs toward the target
    const capped = this.st.opened < this.st.units.length && this.st.sess.openedThisSession < this.knobs.newMax;
    return capped ? Math.min(0, this.cfg.eOpen + this.cfg.capAbove) : 0;
  }
  private isCtx(from: number, to: number, seg?: Seg): boolean {
    if (seg?.kind === 'join') return this.cfg.joinCtx;
    return to - from + 1 > 4;
  }

  /** One take's evidence: the logistic update per covered bar; the cold take's stability; ρ; the units' cold values. */
  observe(t: Pick<BpsTake, 'from' | 'to' | 'bpm' | 'ctx' | 'nestFloor'> & Partial<Pick<BpsTake, 'warmTo' | 'zoom' | 'chal'>>, o: Pick<BpsOutcome, 'barErrors' | 'barNotes' | 'stopBars'> & { timingOk?: boolean }, partial = false): void {
    if (t.bpm === null) return;
    const st = this.st;
    const u = Math.log(t.bpm / st.target);
    const ueff = t.ctx ? u : u + Math.log(st.rho);
    // one observation per written bar: a take over both passes of a bar sums their notes (a later pass updates the
    // shared written bar, never a copy of its own)
    const notes = new Map<number, number>();
    const errs = new Map<number, number>();
    for (let b = t.from; b <= t.to; b++) {
      // (partial: only the bars given — a missed challenge's bars that held, §3.6.4)
      if (partial && o.barNotes[b] === undefined) continue;
      const k = this.c(b);
      notes.set(k, (notes.get(k) ?? 0) + (o.barNotes[b] ?? 0));
      errs.set(k, (errs.get(k) ?? 0) + (o.barErrors[b] ?? 0));
    }
    // a take at the passage's musical floor: nothing slower is asked (slower would be harder), so a clean bar there is
    // known to hold the floor — its estimate is lifted to it. Below the floor the logistic's "slower is easier" does not
    // hold; an estimate left under it kept every ask pinned at the floor while clean takes piled up (owner 2026-12-10
    // sweep: 7 clean takes in a row at ♩60 while the estimate climbed from ♩54)
    const atFloor = t.bpm <= this.floorOf(t.from, t.to);
    // owner 2026-12-23 (Czerny Op. 599 No. 89: one stop in bar 28 lowered all 32 bars): a stop is its own bar's and the join before it's
    const late = this.cfg.stopLocal && !(o.timingOk ?? true) && o.stopBars?.length ? new Set(o.stopBars.flatMap((b) => [this.c(b), ...(b > t.from ? [this.c(b - 1)] : [])])) : null;
    for (const [b, n] of notes) {
      const e = st.est[b];
      if (!e) continue;
      const acc = n ? 1 - (errs.get(b) ?? 0) / n : 1;
      const y = gradeOf(acc, late ? !late.has(b) : (o.timingOk ?? true));
      const mu0 = e.mu;
      const v0 = e.v;
      // I25 (owner 2026-12-10, "never hold back an advanced player"): a clean take at T is at least what the climb asks for
      // at T — the bar holds T with the climb's own chance (pClimb) — so its estimate starts the update from there. The
      // musical floor's lift below was the special case; an estimate left under a tempo already played clean only made
      // the next asks re-climb to it 2–3 % a take (an expert at ♩76 clean was asked ♩68, ♩70, ♩71 …)
      if (y >= 1) e.mu = Math.max(e.mu, ueff + this.cfg.w * logit(this.knobs.pClimb));
      observeEst(e, ueff, y, st.day, this.estCfg);
      // (in context too: nothing in context is asked under the floor either, so an isolated pass there lifts it as far)
      // Lifted to where the floor is the climb's own aim (its pClimb point), not to an even chance there: the climb asks at
      // μ − w·logit(pClimb), ~7 % under μ, so an estimate lifted only to the floor kept the ask pinned at the floor for
      // three more clean takes (SPEC-PRACTICE-LOOP P3, the chorale's no-stall I2: bars 4–5 at ♩60 three times while the
      // estimate rose ♩57 → ♩63, then a passage at the 80 % cap — six clean takes, nothing moved)
      if (atFloor && y >= 1) e.mu = Math.max(e.mu, u + this.cfg.w * logit(this.knobs.pClimb));
      // a bar played clean in a run the nested floor asked: the containing run's evidence again, at NEST_FLOOR_WEIGHT of the
      // update (at the take level only — a clean bar of a missed take included — the sim's rate stayed 1.146 at 0.5, 1.134 at 0.33)
      if (t.nestFloor && y >= 1) {
        e.mu = mu0 + NEST_FLOOR_WEIGHT * (e.mu - mu0);
        e.v = v0 + NEST_FLOOR_WEIGHT * (e.v - v0);
      }
      if (y >= 1) {
        if (t.ctx && u > e.ctxBest - (st.day - e.ctxDay > 3 ? 9 : 0)) {
          e.ctxBest = u;
          e.ctxDay = st.day;
        } else if (!t.ctx && u > e.iso - (st.day - e.isoDay > 3 ? 9 : 0)) {
          e.iso = u;
          e.isoDay = st.day;
        }
      }
    }
    if (this.cfg.rhoLearn) {
      const rs: number[] = [];
      for (const e of st.est) if (st.day - e.ctxDay <= 3 && st.day - e.isoDay <= 3 && e.iso > -9 && e.ctxBest > -9) rs.push(Math.exp(e.ctxBest - e.iso));
      if (rs.length) {
        const k = Math.min(1, rs.length / 8);
        st.rho = Math.max(0.75, Math.min(1, (1 - k) * this.cfg.rho0 + k * Math.min(1, median(rs))));
      }
    }
    // the cold value of each unit the take covered whole (its first take of the day): the learner-rate's cold pairs
    // (a passage's warm-up take is no cold take, SPEC-WARMUP §2.6: it is played under the tempo, so the measuring take after it
    // — the visit's own ask — gives the cold value; a warm-up miss or clean never reads as forgetting or as a gain)
    if (partial || (t.warmTo !== undefined && !t.zoom && !t.chal)) return;
    for (let i = 0; i < Math.min(st.opened, st.units.length); i++) {
      const un = st.units[i];
      if (un.from < t.from || un.to > t.to || st.coldDay[i] === st.day || this.isCopyUnit(i)) continue;
      st.coldDay[i] = st.day;
      let sum = 0;
      for (let b = un.from; b <= un.to; b++) sum += this.E(b).mu;
      const cu = sum / (un.to - un.from + 1);
      const prev = st.cold[i];
      if (prev && prev.day < st.day) {
        const ev = coldGainEvent(`${st.rateItem}:U${i}`, { u: prev.u, day: dayString(prev.day) }, { u: cu, day: dayString(st.day) }, (st.unitSecs[i] - prev.secs) / 60);
        if (ev) st.rateEvents = [...st.rateEvents, ev].slice(-50);
      }
      st.cold[i] = { u: cu, day: st.day, secs: st.unitSecs[i] };
    }
  }

  // ------------------------------------------------------------ sessions
  startSession(day: number, budgetSec: number): void {
    const st = this.st;
    // (the add-ornaments step's waits count sessions)
    if (st.orn?.wait) {
      const w = Object.fromEntries(Object.entries(st.orn.wait).map(([k, n]) => [k, n - 1] as const).filter(([, n]) => n > 0));
      st.orn = { ...st.orn, ...(Object.keys(w).length ? { wait: w } : { wait: undefined }) };
      if (!st.orn.wait) delete st.orn.wait;
    }
    if (day !== st.day || st.takeNo === 0) for (const e of st.est) decayEst(e, day, this.estCfg);
    st.day = day;
    // F6 (owner 2026-12-12): the last session's last whole run, when clean, is where this session's runs go back to after
    // the warm-up (a session without a whole run carries the one before it on)
    const W0 = st.sess.ladder?.[WHOLE];
    const resume = !this.cfg.warmResume || !this.cfg.wholeLadder ? undefined : W0 ? (W0.streak >= 1 && !(W0.miss ?? 0) && W0.to !== undefined ? { bpm: W0.bpm, to: W0.to } : undefined) : st.sess.resume;
    st.sess = freshSession(budgetSec);
    if (resume) st.sess.resume = resume;
    this.syncRepeats();
    // the balancing cap (§2.5): unbalanced for balSessions sessions and balSec of practice since the last opening
    if (st.opened < st.units.length && st.unbalancedSessions >= this.cfg.balSessions && st.secsSinceOpen >= this.cfg.balSec) {
      const l = this.level();
      for (const s of this.openSegs()) if (this.M(s.from, s.to) < l - this.cfg.delta && !st.carried.includes(s.id)) st.carried.push(s.id);
      this.openUnit();
      st.stats.forcedOpens++;
    }
  }
  /** A new calendar day inside one session (midnight crossed with no 2 h gap): forgetting only, the session goes on. */
  rollDay(day: number): void {
    const st = this.st;
    if (day === st.day) return;
    for (const e of st.est) decayEst(e, day, this.estCfg);
    st.day = day;
  }
  /** `qualifying` (owner 2026-12-09, measure/sessionsAdapter `qualifies`): only a session of ≥ 3 takes or ≥ 5 minutes
   *  counts toward the balancing wait; a short one leaves the count as it was (a balanced plan still resets it). */
  endSession(qualifying = true): void {
    const st = this.st;
    st.unbalancedSessions = this.balanced() ? 0 : qualifying ? st.unbalancedSessions + 1 : st.unbalancedSessions;
    for (const id of st.sess.parked) if (!st.parkedTomorrow.includes(id)) st.parkedTomorrow.push(id);
  }
  private openUnit(): void {
    const st = this.st;
    if (st.opened >= st.units.length) return;
    const u = st.units[st.opened];
    const oldEnd = this.openEnd;
    const lvl = this.level();
    st.opened++;
    st.sess.openedThisSession++;
    delete st.sess.balRef;
    // a new goal: the needs kept for the last opening go
    delete st.barNeed;
    st.secsSinceOpen = 0;
    st.lagRuns = 0;
    st.stats.opens++;
    const entry = unitEntryLn(st.entry ?? PIECE_START_SHARE, lvl, this.cfg.entryBelowLevel);
    for (let b = u.from; b <= u.to; b++) if (this.E(b).t < 0) this.E(b).mu = Math.max(this.E(b).mu, entry);
    // the later passes right after it open with it (written bars: nothing new to learn there)
    this.syncRepeats();
    // the whole run's ladder carries across the opening (SPEC-PRACTICE-LOOP §3.5): its tempo kept, the next whole run held
    // there and never stepped up over the new bars (streak at most 1), the earned part's count starts again; the old
    // block keeps its own ladder under its range (a section run of it later finds it)
    const W = this.cfg.wholeLadder ? st.sess.ladder?.[WHOLE] : undefined;
    if (W) {
      const { earn: _e, to: _t, ...own } = W;
      st.sess.ladder = { ...st.sess.ladder, [`0-${oldEnd}`]: own, [WHOLE]: { ...W, streak: Math.min(W.streak, 1), earn: 0, to: this.openEnd } };
    }
  }
  private maybeOpen(): void {
    const st = this.st;
    const kn = this.knobs;
    if (this.earnReady()) {
      // the earned part (the gate line's "More new bars today")
      this.openUnit();
      st.stats.earnOpens = (st.stats.earnOpens ?? 0) + 1;
      return;
    }
    if (st.opened >= st.units.length || st.sess.openedThisSession >= kn.newMax) return;
    // opening is checked against the fixed reference (the gate line's target); practice still chases evenness at the
    // current level (blocker, laggingBars default)
    if (this.balanced(this.balRef(), true) && this.level() >= this.cfg.eOpen + kn.openShift) this.openUnit();
    else if (this.carryReady()) {
      // the lagging bars' segments are carried (+need, still visited every session) and the next unit opens
      const lag = this.laggingBars(this.balRef(), true);
      for (const s of this.openSegs()) if (!st.carried.includes(s.id) && lag.some((lb) => this.writtenIn(s.from, s.to).includes(lb))) st.carried.push(s.id);
      this.openUnit();
      st.stats.carryOpens = (st.stats.carryOpens ?? 0) + 1;
    } else if (this.cfg.openWhenAlone && this.openSegs().filter((s) => !st.sess.parked.includes(s.id)).length < 2) this.openUnit();
  }

  private gapOf(s: Seg): number {
    // F2: every part open, a strong passage's goal is the whole run's check tempo (at it: nothing to climb — a run instead)
    const chk = this.checkFor(s.from, s.to);
    const g = chk !== null ? Math.min(this.goal(), Math.log(chk / this.st.target)) : this.goal();
    return Math.max(0, Math.min(1, (g - this.M(s.from, s.to)) / (g - this.cfg.uFloor)));
  }
  /** The candidates of the one engine's re-pick (select.ts nextVisit). */
  private cands(): VisitCand[] {
    const st = this.st;
    const opening = !st.sess.firstVisitDone;
    const blk = this.cfg.blockerBonus > 0 ? this.blocker() : null;
    return this.openSegs().map((s) => {
      const days = st.segDays[s.id] ?? [];
      const visited = (st.sess.visitsToday[s.id] ?? 0) > 0;
      // prevSessionLast: a segment visited this session keeps its previous session's day (see BpsConfig)
      const prev = st.sess.prevLast?.[s.id];
      const last = this.cfg.prevSessionLast && visited && prev !== undefined ? (prev < 0 ? undefined : prev) : st.segLastDay[s.id];
      const gap = this.gapOf(s);
      const carried = st.carried.includes(s.id);
      const tomorrow = st.parkedTomorrow.includes(s.id);
      // (a bar that broke twice and is not closed: its passage first, played yesterday or not; a join holds it too, the unit wins)
      const broken = this.cfg.fixBroken && s.kind === 'unit' && !!st.trouble?.some((b) => this.writtenIn(s.from, s.to).includes(b));
      return {
        id: s.id,
        order: s.from,
        gap,
        last: last === undefined ? '' : dayString(last),
        week: days.filter((d) => st.day - d < 7).length,
        ready: true,
        since: st.takeNo - (st.sess.lastVisitTake[s.id] ?? st.takeNo - 15),
        today: !this.cfg.prevSessionLast && last === st.day,
        parked: st.sess.parked.includes(s.id),
        // the day opens on a spot parked yesterday (the frustration ladder's last rung: "tomorrow first")
        must: opening && tomorrow,
        bonus: (carried || tomorrow || broken ? 1 : 0) + (gap <= 0 && !carried && !broken ? -1 : 0) + (blk?.id === s.id ? this.cfg.blockerBonus : 0),
      };
    });
  }
  private pick(): Seg | null {
    const id = nextVisit(this.cands(), this.st.sess.prevSeg, dayString(this.st.day), this.cfg.lambda);
    return id ? (this.segs.find((s) => s.id === id) ?? null) : null;
  }

  /** The zoom-out block (§2.4). */
  private zoomBlock(from: number, to: number): [number, number] | null {
    const end = this.openEnd;
    this.s.zooms++;
    if (end + 1 <= Math.max(4, to - from + 1)) return null;
    if (this.s.zooms % this.knobs.prefixEvery === 0) return [0, end];
    const secs = this.st.sections.filter((x) => x <= end);
    const startsBefore = secs.filter((x) => x <= from);
    const secStart = startsBefore[startsBefore.length - 1] ?? 0;
    const nextSec = secs.find((x) => x > to);
    let hi = Math.min(end, (nextSec ?? end + 1) - 1);
    const lo0 = Math.min(secStart, secs.filter((x) => x <= to).pop() ?? secStart);
    const prevStart = startsBefore.length >= 2 ? startsBefore[startsBefore.length - 2] : lo0;
    const lo = this.s.zooms % 2 === 0 ? prevStart : lo0;
    if (hi - lo + 1 < 8) hi = Math.min(end, Math.max(hi, lo + 7));
    if (hi - lo + 1 <= to - from + 1 || hi - lo + 1 < 5) return end + 1 > Math.max(4, to - from + 1) ? [0, end] : null;
    return [lo, hi];
  }
  private zoomTake(from: number, to: number, seg: string, why: BpsWhy, cover = false): BpsTake | null {
    let blk = this.zoomBlock(from, to);
    if (!blk) return null;
    // every open bar at the goal and the earned part waits on clean whole runs: the run is the whole open part (a run
    // around a section counted for nothing toward it)
    if (this.earnRunsPending()) blk = [0, this.openEnd];
    // I25: the whole piece open and short (a minute or less at its run tempo): every run is the whole run — a run of a
    // part of it, slower than the whole run's own ladder, was a take spent where nothing waited (an expert ended a session
    // one whole run short of the target after sub-block runs at ♩94–97 under a whole run at ♩104)
    else if (this.st.opened === this.st.units.length && this.st.beats?.length) {
      let bt = 0;
      for (let b = 0; b <= this.openEnd; b++) bt += this.st.beats[b] ?? 4;
      if ((bt * 60) / this.runBpm(0, this.openEnd) <= 60) blk = [0, this.openEnd];
    }
    // while the carry rule opens the next part ("New bars after 2 clean runs"), every run covers its lagging bars — a run
    // around another section counted for nothing and the line sat at "1 so far" (owner 2026-12-10 sweep); `cover`: the
    // run replacing a visit with nothing to climb covers whatever bars the opening waits on
    const lag = this.cfg.runLadder ? (cover ? this.openLag() : this.carryLag()) : null;
    if (lag) {
      blk[0] = Math.min(blk[0], ...lag);
      blk[1] = Math.max(blk[1], ...lag);
    }
    // P9 (the one sweep's beginner: whole runs at ♩77 missed ten times in a row) and the floor rule (owner 2026-12-11): a
    // run of a block missed twice in a row at its musical floor has no slower ask — an untimed run of it first (the floor
    // rescue, recordTake); only when that fails too is the block left: no run of it again this session, the visits go on
    if (this.runStuck(blk[0], blk[1])) return null;
    return { from: blk[0], to: blk[1], bpm: this.runBpm(blk[0], blk[1]), ctx: true, zoom: true, seg, why, around: [from, to] };
  }
  /** The run of lo..hi left for the session by the floor rule (P9; owner 2026-12-11): its step-down failed. */
  private runStuck(lo: number, hi: number): boolean {
    const lad = this.s.ladder?.[this.ladKey(lo, hi)];
    return !!lad && lad.stepDown === 'failed' && (lad.to === undefined || lad.to === hi);
  }
  /** The step-down's untimed run of bars from..to (owner 2026-12-11): the next take. */
  private easeRun(t: BpsTake): void {
    this.s.queue.unshift({ from: t.from, to: t.to, bpm: null, ctx: true, zoom: true, seg: t.seg, why: 'untimed', ...(t.around ? { around: t.around } : {}) });
  }
  /** A zoom-out's tempo over bars lo..hi (the run ladder included): what the next run of that block is asked at. */
  runBpm(lo: number, hi: number, warm = true): number {
    return Math.max(this.runPlain(lo, hi, warm), this.nestedFloor(lo, hi));
  }
  /** The run's ask before the nested floor (runBpm). */
  private runPlain(lo: number, hi: number, warm = true): number {
    const blk = [lo, hi];
    const p = this.s.slump ? Math.min(0.97, this.cfg.pZoom + 0.05) : this.cfg.pZoom;
    const mus = this.runMus(lo, hi);
    const ref = mus[Math.floor(this.cfg.zoomQ * (mus.length - 1))];
    const cap = this.goal() + 0.02;
    let u = Math.min(cap, ref - this.cfg.w * logit(p));
    // the run ladder: one clean run of this block today holds its tempo; runStreak in a row step it up — never over the
    // block's median bar (an even chance there) nor the cap
    const lad = this.cfg.runLadder ? this.s.ladder?.[this.ladKey(blk[0], blk[1])] : undefined;
    if (lad && lad.streak >= 1) {
      const last = Math.log(lad.bpm / this.st.target);
      // I25 (owner 2026-12-10, never hold back an advanced player): a ladder that keeps coming back clean gallops — each
      // further clean run in a row doubles the step (4, 8, 16 %), still under the block's median bar and the goal; one
      // miss and the run is asked where it was last clean (runAfterMiss). A learner who plays everything clean was asked
      // whole runs ♩60, 65, 71, 74, 77, 80, 83 over 50 takes while every bar was already clean at ♩85
      const lu = lad.streak >= this.cfg.runStreak ? last + pieceGradedLn(pieceRunUpLn(last, lad.streak, this.cfg.runStreak) - last, (lad.bpm * this.npbOf(lo, hi)) / 60, lad.q) : last;
      u = Math.max(u, Math.min(lu, this.ladderCap(lo, hi)));
    }
    // F6 (owner 2026-12-12, "80 % warm-up, then last tempo"): last session's whole run was clean at R — this session's first
    // whole run is the declared warm-up (the one warm-up engine, tempo/warm.ts warmPlan: 80 % of R, a mark under it; the
    // coach's own new session is the cold break, `resume`), and after a clean warm-up the run
    // goes straight back to R (under the ladder's cap: the median bar, the goal); a missed run here leaves both to the miss
    // rules (never above a missed run, I7)
    // (`warm` false: the run's own tempo as if the warm-up were played — F2's check reads it)
    const R = this.resumeOf(lo, hi);
    const wp = R !== null && !lad && warm ? warmPlan({ kind: 'piece-run', ref: R, next: R, now: 0, resume: true }) : null;
    if (warmOn(wp)) u = Math.min(u, Math.log(wp.bpm / this.st.target));
    else if (R !== null && (!lad || (lad.streak >= 1 && !(lad.miss ?? 0) && lad.bpm < R))) u = Math.max(u, Math.min(Math.log(R / this.st.target), this.ladderCap(lo, hi)));
    // owner 2026-12-20 (Clementi Op. 36/1: a clean run over bars 0–29 at ♩92, then 0–14 asked at ♩83): a clean run over a
    // LONGER span is the floor of the ask of every run nested in it this session (nestedFloor)
    return this.runAfterMiss(u, lad, blk);
  }
  /**
   * Owner 2026-12-20: the tempo (♩) a clean run over a span CONTAINING lo..hi this session holds for the run of lo..hi — the
   * session's run ladder and its own-tempo marks (BpsSession.ownAt) read through span containment, not the exact key; 0 when
   * none. Never when lo..hi itself missed last (its own miss rules ask it), nor from a span a miss over it or over a superset
   * of it followed (any ladder block holding that span with a miss: the miss, not the older clean run, is the news). A clean
   * run over a sub-span never raises a longer span's ask (only supersets are read). Frozen: the run ladder's steps and the first run's start.
   */
  private nestedFloor(lo: number, hi: number): number {
    const own = this.s.ladder?.[this.ladKey(lo, hi)];
    if (!this.cfg.runLadder || (own && (own.miss ?? 0) > 0)) return 0;
    const missLow = own?.missLow ?? Infinity;
    // (the block's first run today after an earlier session's missed run of it: that step-down decides, I7 — runAfterMiss)
    if (!own && (this.st.runMiss?.[`${lo}-${hi}`]?.miss ?? 0) > 0) return 0;
    const span = (k: string, lad?: RunLadder): [number, number] | null => {
      if (k === WHOLE) return [0, lad?.to ?? this.openEnd];
      const m = /^(\d+)-(\d+)$/.exec(k);
      return m ? [Number(m[1]), Number(m[2])] : null;
    };
    const ladders = Object.entries(this.s.ladder ?? {}).flatMap(([k, l]) => {
      const sp = span(k, l);
      return sp ? [{ sp, l }] : [];
    });
    const holds = (a: [number, number], b: [number, number]) => a[0] <= b[0] && a[1] >= b[1];
    const sup = (a: [number, number]) => holds(a, [lo, hi]) && !(a[0] === lo && a[1] === hi);
    // (a miss over a block that holds the span — or the span itself — voids it)
    const missed = (a: [number, number]) => ladders.some((x) => (x.l.miss ?? 0) > 0 && holds(x.sp, a));
    let f = 0;
    for (const x of ladders) if (sup(x.sp) && x.l.streak >= 1 && !(x.l.miss ?? 0) && !missed(x.sp)) f = Math.max(f, x.l.bpm);
    for (const [k, v] of Object.entries(this.s.ownAt ?? {})) {
      const sp = span(k);
      if (sp && sup(sp) && !missed(sp)) f = Math.max(f, v);
    }
    // (a tempo this span itself missed at this session is no floor: the miss is the news — a clean run just under it asks it
    // there again, never at or over the missed tempo, I7)
    if (f >= missLow) f = 0;
    // owner 2026-12-23: the same run never comes back under its own last clean tempo this session (its median bar may sit
    // under it after a slip in a clean run)
    return Math.max(f, Math.min(this.st.target, this.s.cleanAt?.[`${lo}-${hi}`] ?? 0));
  }
  /** F6: the tempo the whole run of bars lo..hi goes back to after this session's warm-up (♩), or null (parts still to
   *  open, not the whole piece, or no clean whole run of it last session). */
  private resumeOf(lo: number, hi: number): number | null {
    const r = this.s.resume;
    // (the last stage only — every part open, the whole piece to tempo: before it each opening changes the open part's run)
    return r && this.st.opened >= this.st.units.length && this.ladKey(lo, hi) === WHOLE && r.to === hi ? r.bpm : null;
  }
  /**
   * SPEC-WARMUP §2.7: the session's first take is a passage visit's timed take over bars with a recorded clean tempo (a clean
   * take of those bars within the last week, `recordedBpm`, else the segment's estimate): it is played as the declared warm-up — `bpm` from the one
   * warm-up engine (80 % of the recorded tempo, a mark under the ask, never above 80 % of it) — and `back` is the ask it hands
   * back to (the visit's own climb, unchanged by the warm-up). Not the learner's chosen bars, a challenge, an untimed pass,
   * an add-ornaments take, nor any take after the session's first; new material (nothing recorded) has none. Null otherwise.
   */
  private passageWarm(t: BpsTake): { bpm: number; back: number } | null {
    const s = this.s;
    const v = s.visit;
    if (!this.cfg.warmResume || !v || t.bpm === null || t.chal || t.orn || t.zoom) return null;
    if (v.takes > 0 || v.why === 'chosen' || v.freeLeft || s.queue.length || s.elapsed > 0 || s.firstVisitDone) return null;
    // the reference: the bars' recorded clean tempo; else, for a segment played in an earlier session, its estimate (a plan
    // adopted from a log has no recorded tempos yet)
    const known = (s.prevLast?.[v.seg] ?? -1) >= 0 && v.why !== 'new';
    const R = this.recordedBpm(t.from, t.to) ?? (known ? Math.min(this.st.target, Math.round(this.st.target * Math.exp(this.muMin(t.from, t.to)))) : null);
    if (R === null) return null;
    const wp = warmPlan({ kind: 'piece-run', ref: R, next: t.bpm, now: 0, resume: true, floor: this.floorOf(t.from, t.to) });
    return warmOn(wp) ? { bpm: Math.round(wp.bpm), back: Math.round(t.bpm) } : null;
  }
  /** F6: the whole run of bars lo..hi asked now is the session's declared warm-up — the tempo after it (♩), else null. */
  warmOf(lo: number, hi: number): number | null {
    const R = this.resumeOf(lo, hi);
    return R !== null && !this.s.ladder?.[WHOLE] ? R : null;
  }
  /**
   * F2 (owner 2026-12-12): with every part open, the tempo a passage visit stops at — `checkOver` × the whole run's current
   * tempo (its ask without the warm-up, and never under the tempo the session goes back to); null while parts are locked
   * (a visit climbs to the open part's goal then), while the whole run is in trouble, or with the rule off.
   */
  checkBpm(): number | null {
    const end = this.openEnd;
    if (!(this.cfg.checkOver > 0) || this.st.opened < this.st.units.length || end < 3) return null;
    // (the whole run in trouble — missed last time this session, or left for the session by the floor rule: its tempo is no
    // place to stop at, the passages climb as before; a beginner's checks circled at 1.10 × a stuck run, the no-stall sweep)
    if ((this.s.ladder?.[WHOLE]?.miss ?? 0) > 0 || this.runStuck(0, end)) return null;
    return Math.min(this.st.target, Math.round(this.cfg.checkOver * this.runBpm(0, end, false)));
  }
  /** F2: the check tempo for a passage over bars from..to — only a strong one: every bar of it above the bars that set the
   *  whole run (its lower-quartile reference); the weak bars climb as before (they are what the run waits on). */
  checkFor(from: number, to: number): number | null {
    const chk = this.checkBpm();
    if (chk === null) return null;
    const mus = this.runMus(0, this.openEnd);
    const ref = mus[Math.floor(this.cfg.zoomQ * (mus.length - 1))];
    return this.muMin(from, to) > ref + 1e-9 ? chk : null;
  }
  /**
   * F1 (owner 2026-12-12): the bars that set the run's tempo over lo..hi — the written bars at or under its reference (the
   * lower-quartile bar), their biggest cluster (gaps of up to 2 bars joined): [first, last], or null.
   */
  runWeak(lo: number, hi: number): [number, number] | null {
    const mus = this.runMus(lo, hi);
    if (!mus.length) return null;
    const ref = mus[Math.floor(this.cfg.zoomQ * (mus.length - 1))];
    const weak: number[] = [];
    for (let b = lo; b <= hi; b++) if (this.c(b) === b && this.E(b).mu <= ref + 1e-9) weak.push(b);
    if (!weak.length) return null;
    let best: number[] = [];
    let cur: number[] = [];
    for (const b of weak) {
      if (cur.length && b - cur[cur.length - 1] > 3) cur = [];
      cur.push(b);
      if (cur.length > best.length) best = [...cur];
    }
    return [best[0], best[best.length - 1]];
  }
  /** The run ladder's ceiling over bars lo..hi (log units): the block's median bar (an even chance there), never over the
   *  goal's cap (SPEC-PRACTICE-LOOP I12 reads it). */
  ladderCap(lo: number, hi: number): number {
    const mus = this.runMus(lo, hi);
    return Math.min(mus[(mus.length - 1) >> 1], this.goal() + 0.02);
  }
  /** The run's reference bars lo..hi, sorted (their estimates, each through its canonical bar): the carried bars left out
   *  (they are visited on their own; a carried bar pinned the whole run's tempo to itself) while at least half is left. */
  private runMus(lo: number, hi: number): number[] {
    const blk = [lo, hi];
    const carried = this.cfg.runLadder ? this.segs.filter((s) => this.st.carried.includes(s.id)) : [];
    const carriedBars = new Set<number>();
    for (const s of carried) for (let b = s.from; b <= s.to; b++) carriedBars.add(this.c(b));
    const all: number[] = [];
    const rest: number[] = [];
    for (let b = blk[0]; b <= blk[1]; b++) {
      all.push(this.E(b).mu);
      if (!carriedBars.has(this.c(b))) rest.push(this.E(b).mu);
    }
    return (rest.length * 2 >= all.length ? rest : all).sort((a, z) => a - z);
  }
  /** The miss rules on a run's ask `u` (log units) of block blk, with its ladder this session (or none). */
  private runAfterMiss(u: number, lad: RunLadder | undefined, blk: number[]): number {
    // a missed run is never asked faster the next time, and each further miss in a row steps it down (owner 2026-12-10
    // sweep: the reference is the block's lower-quartile bar, so a run that broke on its two weakest bars was asked
    // faster after each miss — ♩86, 87, 89, 91, all missed; memory "miss drop by severity")
    // Carried across sessions (owner 2026-12-10, approved: BpsState.runMiss): the block's first run of a session whose
    // last run of it missed is asked where the in-session rule would have asked it — a day starts where the runs were
    // last clean, never above yesterday's missed runs.
    // Where the block was last clean before the misses, when known (the misses in a row start again today: carrying the
    // count stepped the run down day after day — the Minuet simulation's hard-spot learners lost ~10 % of their minutes);
    // else one in-session step under the missed runs.
    if (lad && (lad.miss ?? 0) > 0) u = Math.min(u, Math.log(pieceDropBpm(lad.bpm, this.npbOf(blk[0], blk[1]), (lad.miss ?? 1) - 1) / this.st.target));
    const rm = !lad && this.cfg.runLadder ? this.st.runMiss?.[`${blk[0]}-${blk[1]}`] : undefined;
    if (rm && rm.miss > 0) u = Math.min(u, rm.clean !== undefined ? Math.log(Math.min(rm.clean, rm.bpm) / this.st.target) : Math.log(pieceDropBpm(rm.bpm, this.npbOf(blk[0], blk[1]), rm.miss - 1) / this.st.target));
    return this.bpm(u, blk[0], blk[1]);
  }
  /** The take's ♩: never under the musical floor of its bars (BpsState.floor; owner 2026-12-09), nor over the target. */
  private bpm(u: number, from: number, to: number): number {
    return Math.max(this.floorOf(from, to), Math.min(this.st.target, Math.round(this.st.target * Math.exp(Math.max(this.cfg.uFloor, u)))));
  }
  /** The musical floor of bars from..to: the lowest of theirs (coach barFloors); ♩30 on a state without floors. */
  floorOf(from: number, to: number): number {
    const f = this.st.floor;
    if (!f?.length) return Math.min(30, this.st.target);
    let m = Infinity;
    for (let b = Math.max(0, from); b <= Math.min(f.length - 1, to); b++) m = Math.min(m, f[b]);
    return Number.isFinite(m) ? Math.min(m, this.st.target) : Math.min(30, this.st.target);
  }

  /** The visit's goal: the level of the rest of its section, capped by goal() (isolated terms for a unit / spot loop). */
  private visitGoal(v: Pick<BpsVisit, 'from' | 'to'>, ctx: boolean): number {
    const secs = this.st.sections;
    const lo = secs.filter((x) => x <= v.from).pop() ?? 0;
    const hi = Math.min(this.openEnd, (secs.find((x) => x > v.to) ?? this.openEnd + 1) - 1);
    const others: number[] = [];
    for (let b = lo; b <= hi; b++) if (b < v.from || b > v.to) others.push(this.E(b).mu);
    const nb = others.length ? median(others) : this.goal();
    const g = Math.min(this.goal(), Math.max(nb, this.muMin(v.from, v.to) + 0.04));
    return ctx ? g : g - Math.log(this.st.rho);
  }

  private startVisit(s: Seg): BpsVisit {
    const st = this.st;
    let from = s.from;
    let to = s.to;
    let why: BpsWhy = 'weakest';
    if (st.carried.includes(s.id)) why = 'carried';
    if (st.parkedTomorrow.includes(s.id)) why = 'tomorrow';
    else if (!this.s.firstVisitDone) why = 'cold';
    if (st.segLastDay[s.id] === undefined && s.kind === 'unit' && s.needs > 0) why = 'new';
    if (this.s.narrowNext.includes(s.id) && to > from) {
      // the 2nd stall today: doable-ize further — the weaker half of the bars
      const mid = (from + to) >> 1;
      if (this.M(from, mid) <= this.M(mid + 1, to)) to = mid;
      else from = mid + 1;
      this.s.narrowNext = this.s.narrowNext.filter((x) => x !== s.id);
      why = 'narrow';
    }
    st.stats.visits++;
    if (!((this.s.visitsToday[s.id] ?? 0) > 0)) this.s.prevLast = { ...(this.s.prevLast ?? {}), [s.id]: st.segLastDay[s.id] ?? -1 };
    this.s.visitsToday[s.id] = (this.s.visitsToday[s.id] ?? 0) + 1;
    st.segLastDay[s.id] = st.day;
    const days = st.segDays[s.id] ?? [];
    if (!days.includes(st.day)) st.segDays[s.id] = [...days, st.day].slice(-30);
    st.parkedTomorrow = st.parkedTomorrow.filter((x) => x !== s.id);
    return { seg: s.id, from, to, takes: 0, secs: 0, streak: 0, misses: 0, narrowed: false, free: 0, freeTakes: 0, freeLeft: false, why };
  }

  /** The branch of SPEC-PRACTICE-LOOP §1.4 the last `next` took (practice/loop.ts; a label, it decides nothing). */
  branch: LoopBranch = 'N3';
  /** The next take (mutates the state: a visit may start, a unit may open). `remaining`: seconds left in the session. The
   *  path it took is named in `branch` (§1.4: N0 the learner's chosen bars, N1 the queue, N2 the session's end run, N3 a
   *  new visit, N4 an owed untimed pass, N5 the climb on the open visit). */
  next(remaining: number): BpsTake {
    const s = this.s;
    const queued = s.queue.length > 0;
    const chosen = !queued && !s.visit && !!s.chosen?.length;
    const open = !!s.visit;
    const t1 = this.nextTake(remaining);
    // owner 2026-12-13: a span cleared at the learner's own faster tempo this session is asked from there — one tempo step
    // up (tempoRule's typical clean step at that speed and density), never over the target
    const own = t1.bpm !== null && !t1.chal && !t1.orn ? s.ownAt?.[`${t1.from}-${t1.to}`] : undefined;
    const t0 = own !== undefined && t1.bpm !== null ? { ...t1, bpm: Math.max(t1.bpm, this.ownStep(own, t1.from, t1.to)), ownFrom: own } : t1;
    // F6: the session's first whole run is the declared warm-up — the take names the tempo the next run goes back to
    // (never after an own clean run of it: that run is the warm-up, played)
    const w = t0.zoom && t0.bpm !== null && !t0.chal && !t0.orn && own === undefined ? this.warmOf(t0.from, t0.to) : null;
    // SPEC-WARMUP §2.7 (owner 2026-12-21: a session opened on a passage at ♩132, no warm-up): the session's first timed visit
    // take of a passage is the declared warm-up too (the same one engine, tempo/warm.ts), then straight back to its ask
    const pw = !t0.zoom && own === undefined ? this.passageWarm(t0) : null;
    const t2 = w !== null ? { ...t0, warmTo: w } : pw ? { ...t0, bpm: pw.bpm, warmTo: pw.back } : t0;
    // owner 2026-12-20: a run asked above its own estimate by the nested floor is marked (NEST_FLOOR_WEIGHT)
    const t = t2.zoom && t2.bpm !== null && !t2.chal && !t2.orn && !t2.own && t1.bpm !== null && t1.bpm > this.runPlain(t1.from, t1.to) && t1.bpm <= this.nestedFloor(t1.from, t1.to) ? { ...t2, nestFloor: true as const } : t2;
    this.branch = queued ? 'N1' : chosen ? 'N0' : !open && t.why === 'end' ? 'N2' : !open ? 'N3' : t.bpm === null ? 'N4' : 'N5';
    return t;
  }
  private nextTake(remaining: number): BpsTake {
    const s = this.s;
    // owner 2026-12-13: a learned plan adding its ornaments plays nothing else
    if (this.st.orn?.only) return this.ornOnlyTake();
    if (s.queue.length) return s.queue[0];
    // the add-ornaments step's open visit plays on
    if (s.visit?.orn) return this.ornTakeOf(s.visit);
    // "New bars: now" is true on the next take even inside an open visit (P9, I5: the one sweep's beginner was shown it
    // after a clean take mid-visit, missed the next take of the visit, and nothing opened)
    if (s.visit && this.gate().k === 'openNow') this.maybeOpen();
    // the learner's chosen bars ("Practise these bars", choose): each span a visit of its own, before the coach's pick
    if (!s.visit && s.chosen?.length) {
      // (an opening already due opens first — "New bars: now" stays true — and its bars wait for the next pick)
      this.maybeOpen();
      const [c, ...rest] = s.chosen;
      s.chosen = rest;
      // (the segment is the canonical one when the bars are a copy of one passage — the visit plays the printed bars)
      const ca = this.c(c.from);
      const cz = this.c(c.to);
      const v = this.startVisit(cz - ca === c.to - c.from ? this.segOver(ca, cz) : this.segOver(c.from, c.to));
      s.visit = { ...v, from: c.from, to: c.to, why: 'chosen', freeLeft: !!c.free };
    }
    // owner 2026-12-08 / 2026-12-23: the bars that broke in the run just played, before anything else is picked
    if (!s.visit && s.fix?.length) {
      // (an opening already due opens first, as for the chosen bars)
      this.maybeOpen();
      const [f, ...rest] = s.fix;
      if (rest.length) s.fix = rest;
      else delete s.fix;
      const [ca, cz] = [this.c(f.from), this.c(f.to)];
      // (no visit of its segment: the segment's visits a session are not used up)
      const sg = cz - ca === f.to - f.from ? this.segOver(ca, cz) : this.segOver(f.from, f.to);
      s.visit = { seg: sg.id, from: f.from, to: f.to, takes: 0, secs: 0, streak: 0, misses: 0, narrowed: false, free: 0, freeTakes: 0, freeLeft: false, why: 'spot', fix: { need: f.need, at: f.at, run: f.run } };
    }
    // every session ends on a likely success: a zoom-out when time is short and none was played lately
    if (this.cfg.zoom && remaining < 60 && s.sinceZoom >= 5 && !s.visit) {
      const seg = s.prevSeg ? this.segs.find((x) => x.id === s.prevSeg)! : this.segs[0];
      const z = this.zoomTake(seg.from, seg.to, seg.id, 'end');
      if (z) {
        s.queue.push(z);
        return z;
      }
    }
    const first0 = s.firstVisitDone;
    // owner 2026-12-13 (ornaments: two marks): bars steady at tempo whose ornaments the learner has not played clean there
    // get the add-ornaments step — once every part is open (the new bars and their openings come first: the ornaments are
    // the last layer, and the step never takes an opening's or a challenge's place), never the session's first visit (the
    // cold take), ORN_PER_SESSION visits a session
    // (and never right after a challenge or the learner's own tempo: its line names the take that follows it)
    if (!s.visit && first0 && !s.ornHold && this.st.opened >= this.st.units.length && (s.ornToday?.length ?? 0) < ORN_PER_SESSION) {
      const due = this.ornDue().filter((d) => !s.ornToday?.includes(d.key));
      if (due.length) {
        s.visit = this.ornVisit(due[0]);
        return this.ornTakeOf(s.visit);
      }
    }
    if (!s.visit) {
      this.maybeOpen();
      const prev = s.prevSeg;
      let seg = this.pick();
      if (!seg) {
        s.prevSeg = '';
        seg = this.pick();
        // the passage just left, straight again (every other one parked): a run around it between the two visits — six
        // clean takes of the same bars at the same tempo in a row otherwise (owner 2026-12-10 sweep)
        if (seg && seg.id === prev && this.cfg.zoom && this.cfg.runLadder) {
          const z = this.zoomTake(seg.from, seg.to, seg.id, 'zoom');
          if (z) {
            s.queue.push(z);
            return z;
          }
        }
      }
      if (!seg) {
        s.parked = [];
        seg = this.pick();
      }
      s.visit = this.startVisit(seg ?? this.segs[0]);
      // a passage already at its goal has nothing to climb: a run around it instead (its evidence in context, the run
      // ladder and the carry rule's runs) — two visits of clean takes at the cap before a run was the plateau the owner
      // played (owner 2026-12-10 sweep). The day's first visit stays (its first take is the cold take).
      // Only while the run has room to climb or the opening waits on lagging bars (the run covers them: in-context
      // evidence for a bar whose own segment is parked): at the target there is nothing to climb either way.
      // The same holds when every open bar is at the goal and the earned part waits only on clean whole runs (the gate's
      // "earn" with no bar short): a visit's asks stop at the goal and move nothing the gate waits on, so the whole run is
      // next while the whole runs are clean — after a missed one, the visits come back (aria-516's expert spent 8 takes,
      // over two minutes, on visits at the target between the runs that opened its parts).
      const vs = this.segs.find((x) => x.id === s.visit!.seg)!;
      const runsOnly = this.earnRunsPending() && !((this.wholeLadder()?.miss ?? 0) > 0);
      if (this.cfg.zoom && this.cfg.runLadder && first0 && (this.gapOf(vs) <= 0 || runsOnly) && !this.st.carried.includes(vs.id)) {
        const zooms = s.zooms;
        const z = this.zoomTake(vs.from, vs.to, vs.id, 'zoom', true);
        if (z && z.bpm !== null && (z.bpm < this.bpm(this.goal(), z.from, z.to) || this.openLag() || this.earnRunsPending())) {
          s.prevSeg = vs.id;
          s.visit = null;
          s.queue.push(z);
          return z;
        }
        // I25: the passage and the run around it are at the goal, but the whole open part's run still climbs: that run is
        // what is left to play (an expert's spots sat at the target three takes a visit, again and again, while the
        // whole run climbed ♩99 → 105 between them)
        const end = this.openEnd;
        const wb = end >= 3 ? this.runBpm(0, end) : null;
        if (wb !== null && wb < this.bpm(this.goal(), 0, end) && !this.runStuck(0, end)) {
          s.prevSeg = vs.id;
          s.visit = null;
          const w: BpsTake = { from: 0, to: end, bpm: wb, ctx: true, zoom: true, seg: vs.id, why: 'zoom', around: [vs.from, vs.to] };
          s.queue.push(w);
          return w;
        }
        s.zooms = zooms;
      }
    }
    const v = s.visit;
    const segOf = this.segs.find((x) => x.id === v.seg);
    if (v.freeLeft) return { from: v.from, to: v.to, bpm: null, ctx: false, zoom: false, seg: v.seg, why: 'untimed', ...(v.fix ? { fix: true as const } : {}) };
    const ctx = this.isCtx(v.from, v.to, segOf);
    const pc = this.knobs.pClimb;
    const pAim = s.slump ? Math.min(0.95, pc + 0.05) : pc;
    let u = this.muMin(v.from, v.to) - this.cfg.w * logit(pAim);
    if (!ctx) u -= Math.log(this.st.rho);
    u = Math.min(u, this.visitGoal(v, ctx));
    // a miss never raises the tempo (owner 2026-12-10 sweep: missed at ♩90 on bar 21, asked again at ♩91)
    // P9 (I4, the one sweep's struggling learner: one bar missed twice at ♩240, asked a third time there): 2 misses in a row
    // on a span that cannot narrow (one bar, or narrowed already) step the ask down a run step under the miss — the one
    // ladder's "lower" when "narrow" is not there (at the floor, frustration leaves instead)
    // ("almost" holds: the step down waits for FRUSTRATION.list.holdsBack of them in a row, the one hold rule)
    const cannot = v.missBpm !== undefined && v.misses >= FRUSTRATION.segment.narrow && (v.narrowed || v.to === v.from) && !((v.holds ?? 0) > 0 && (v.holds ?? 0) < FRUSTRATION.list.holdsBack);
    const missCap = v.missBpm === undefined ? Infinity : cannot ? pieceDropBpm(v.missBpm, this.npbOf(v.from, v.to)) : v.missBpm;
    let bpm = v.missBpm !== undefined ? Math.min(this.bpm(u, v.from, v.to), Math.max(missCap, this.floorOf(v.from, v.to))) : this.bpm(u, v.from, v.to);
    // owner 2026-12-23: the step from the visit's last clean take follows how clean it was (an ordinary one: as asked above)
    let big = false;
    if (v.clean && v.missBpm === undefined && bpm > v.clean.bpm) {
      const top = Math.min(this.st.target, Math.round(this.st.target * Math.exp(this.goal() + 0.02)));
      ({ bpm, big } = pieceNextBpm(v.clean.bpm, bpm, this.npbOf(v.from, v.to), v.clean.q, top));
    }
    const missed = s.missAt?.[`${v.from}-${v.to}`];
    if (missed && v.missBpm === undefined) bpm = Math.max(this.floorOf(v.from, v.to), Math.min(bpm, missed.bpm));
    // owner 2026-12-13 (the Minuet: "Practise these bars" opened bars 11–12 at ♩84 while he played them clean at ♩140 and
    // ran the whole piece at ♩138 that session): a spot the learner chose is asked from the bars'
    // own recorded clean tempo — one tempo step under it (the miss rule's one step at that speed and density) — never
    // from an estimate a stale or copied bar pulled down; a miss on the visit still never raises it
    if (v.why === 'chosen' && v.missBpm === undefined) {
      const rec = this.recordedBpm(v.from, v.to);
      if (rec !== null) bpm = Math.max(bpm, Math.min(this.st.target, missBpm(rec, this.npbOf(v.from, v.to), { grade: 'one' })));
    }
    // F2 (owner 2026-12-12): every part open — the visit stops at the whole run's check tempo (the learner's chosen bars
    // climb as asked)
    const chk = v.why === 'chosen' ? null : this.checkFor(v.from, v.to);
    // (a ceiling on the climb, never a step down: a visit holding on "almost" keeps its ask until the HOLDS_BACK-th in a
    // row — the one hold rule; the run's tempo dipping on that "almost" must not pull the passage under it)
    const held = (v.holds ?? 0) > 0 && (v.holds ?? 0) < FRUSTRATION.list.holdsBack && v.missBpm !== undefined ? v.missBpm : 0;
    // (owner 2026-12-13, "a lower ask after a challenge"; sweep I9: a clean challenge at ♩80 on a base of ♩68, the next visit
    // asked ♩66 — the check under both): the check holds back a passage the whole run has not proved, never one that has
    // proved itself. The cap is the higher of the check tempo and the tempo of the passage's last clean challenge this session
    // (`cleanAt`: never under that challenge's base either; a miss over the passage clears it). F2's purpose holds: the ask is still
    // `min(climb ask, cap)`, so it never goes above a tempo the passage has itself just played clean (nor above the check
    // where nothing clean stands over it), and a clean take at or over the check still ends the visit (no climb on top)
    const proved = this.cleanOver(v.from, v.to);
    if (chk !== null) bpm = Math.max(this.floorOf(v.from, v.to), Math.min(bpm, Math.max(chk, held, proved)));
    // owner 2026-12-23: after a clean take the same part never comes back slower this session, whatever set the lower ask
    // (the check's ceiling, a bar that slipped in a clean take, the section's level); a miss on the visit decides instead
    const kept = v.missBpm === undefined && !v.fix && proved > bpm;
    if (kept) bpm = proved;
    if (v.fix) bpm = Math.max(Math.min(this.floorOf(v.from, v.to), v.fix.at), Math.min(bpm, v.fix.at));
    return { from: v.from, to: v.to, bpm, ctx, zoom: false, seg: v.seg, why: v.why, ...(kept ? { nestFloor: true as const } : {}), ...(big && !kept && !v.fix && chk === null ? { big: true as const } : {}), ...(v.fix ? { fix: true as const } : {}) };
  }

  /** "After one run" (owner default: one small choice): a run around the coming visit first, then the visit. */
  defer(): boolean {
    const s = this.s;
    const v = s.visit;
    if (!this.cfg.zoom || !v || v.takes > 0 || s.queue.length) return false;
    const z = this.zoomTake(v.from, v.to, v.seg, 'deferred');
    if (!z) return false;
    s.queue.push(z);
    return true;
  }
  /**
   * "Practise these bars" (SPEC-PRACTICE-LOOP P5; the session summary's choice): the learner's chosen spans (played bar
   * indexes, each from..to) come first, in order, each a visit of its own — a spot the learner chose, asked at those bars'
   * own climb point, with the visit's miss rules, and its takes evidence on the same bars' estimates like any other. The
   * visit now open ends and the queued runs wait (they are planned again after). Bars past the open part are left out (a
   * repeat's later pass or a written-out copy of open material is open: its evidence is its original's). `untimed`: bars
   * that go without the click first (where the learner stopped). False when no span is left.
   */
  choose(spans: readonly [number, number][], untimed: readonly number[] = []): boolean {
    const end = this.openEnd;
    const ok: { from: number; to: number; free?: boolean }[] = [];
    for (const [a0, b0] of spans) {
      const a = Math.max(0, Math.min(a0, b0));
      const b = Math.min(end, Math.max(a0, b0));
      if (a > b) continue;
      ok.push({ from: a, to: b, ...(untimed.some((x) => x >= a && x <= b) ? { free: true } : {}) });
    }
    if (!ok.length) return false;
    const s = this.s;
    s.visit = null;
    s.queue = [];
    delete s.fix;
    s.chosen = ok;
    return true;
  }
  /** Skip the untimed offer (one tap): the timed visit at once. */
  skipFree(): void {
    const s = this.s;
    const q = s.queue[0];
    if (q && q.zoom && q.bpm === null) {
      // the floor rule's untimed run skipped: the run in time at its floor at once (the rescue counts as given)
      const lk = this.ladKey(q.from, q.to);
      const lad = s.ladder?.[lk];
      if (lad?.stepDown === 'owed') s.ladder = { ...s.ladder, [lk]: { ...lad, stepDown: 'done', miss: 1 } };
      s.queue[0] = { ...q, bpm: this.runBpm(q.from, q.to), why: 'zoom' };
      return;
    }
    const v = s.visit;
    if (v) {
      v.freeLeft = false;
      // (a skipped step-down counts as given: in time at the floor, the next floor miss leaves)
      if (v.stepDown === 'owed') {
        v.stepDown = 'done';
        v.misses = 1;
      }
    }
  }

  /** Record the outcome of the take `next` returned. */
  record(t: BpsTake, o: BpsOutcome): void {
    const before = { opened: this.st.opened, visit: !!this.s.visit, chal: !!this.s.queue[0]?.chal };
    this.recordTake0(t, o);
    // the branches of §1.4's first moment that acted on this take, in their order (labels only)
    const f: LoopBranch[] = [];
    if (t.chal || t.own?.kind === 'fast') f.push('A1');
    else if (!o.clean && t.bpm !== null && before.visit) f.push('A2');
    if (before.visit && !this.s.visit) f.push('A3');
    if (!before.chal && this.s.queue[0]?.chal) f.push('A4');
    if (this.st.opened > before.opened) f.push('A5');
    this.fired = f;
  }
  /** The branches of SPEC-PRACTICE-LOOP §1.4's "after a take" moment the last `record` went through (A1–A5). */
  fired: LoopBranch[] = [];
  private recordTake0(t: BpsTake, o: BpsOutcome): void {
    const st = this.st;
    // (the add-ornaments step never follows a challenge or an own-tempo take at once: their line names the next take)
    if (t.own || t.chal) this.s.ornHold = true;
    else delete this.s.ornHold;
    if (!st.sess.vMin) st.sess.vMin = Object.fromEntries(st.est.map((e, b) => [b, e.v]));
    if (t.own?.kind === 'fast') {
      // §3.7 the learner's own faster tempo: a self-announced challenge — a missed one costs nothing
      if (!this.recordOwnFast(t, o)) return;
      this.noteClean(t, o);
    } else if (t.chal) {
      // the challenge take: a missed one costs nothing (nothing below runs)
      if (!this.recordChallenge(t, o)) return;
      this.noteClean(t, o);
      // (a run already queued is asked from here on too: the condition line names the run's own next tempo, sweep I5)
      this.s.queue = this.s.queue.map((q) => (q.zoom && !q.chal && q.bpm !== null ? { ...q, bpm: Math.max(q.bpm, this.runBpm(q.from, q.to)) } : q));
    } else {
      this.recordTake(t, o);
      if (!t.orn && t.own?.kind !== 'slow') this.noteClean(t, o);
    }
    this.afterTake();
    if (!t.chal && !t.own && !t.orn) this.maybeChallenge(t, o);
  }
  /** BpsSession.cleanAt after a timed take: a clean one is its span's last clean tempo; a miss clears the spans it broke on
   *  (its bars with wrong notes; with none named, every span it touches). */
  private noteClean(t: BpsTake, o: BpsOutcome): void {
    if (t.bpm === null) return;
    const s = this.s;
    const key = `${t.from}-${t.to}`;
    if (o.clean && s.missAt) {
      const over = new Set(this.writtenIn(t.from, t.to));
      const left = Object.entries(s.missAt).filter(([k, m]) => k !== key && !m.bars.every((b) => over.has(b)));
      if (left.length) s.missAt = Object.fromEntries(left);
      else delete s.missAt;
    } else if (!o.clean && !t.chal && !t.own && !t.zoom) {
      const was = s.missAt?.[key];
      const bars = this.writtenIn(t.from, t.to).filter((b) => Object.entries(o.barErrors).some(([x, n]) => n > 0 && this.c(Number(x)) === b));
      s.missAt = { ...(s.missAt ?? {}), [key]: { bpm: Math.min(was?.bpm ?? Infinity, t.bpm), bars: [...new Set([...(was?.bars ?? []), ...(bars.length ? bars : this.writtenIn(t.from, t.to))])] } };
    }
    if (o.clean) {
      s.cleanAt = { ...(s.cleanAt ?? {}), [key]: t.bpm };
      return;
    }
    if (!s.cleanAt) return;
    const broke = Object.keys(o.barErrors).map(Number).filter((b) => o.barErrors[b] > 0);
    const hit = (a: number, b: number) => (broke.length ? broke.some((x) => x >= a && x <= b) : !(b < t.from || a > t.to));
    const rest = Object.fromEntries(Object.entries(s.cleanAt).filter(([k]) => {
      const [a, b] = k.split('-').map(Number);
      return k !== key && !hit(a, b);
    }));
    if (Object.keys(rest).length) s.cleanAt = rest;
    else delete s.cleanAt;
  }
  /** The last clean tempo this session of a passage covering bars from..to (0 when none), never over the target. */
  private cleanOver(from: number, to: number): number {
    let m = 0;
    for (const [k, v] of Object.entries(this.s.cleanAt ?? {})) {
      const [a, b] = k.split('-').map(Number);
      if (a <= from && b >= to) m = Math.max(m, v);
    }
    return Math.min(this.st.target, m);
  }
  /** Each lagging bar's lowest need so far (the next session's line never shows it higher; owner 2026-12-10, approved).
   *  Kept as the line showed it (before a take's evidence moves the reference too: a bar the line named right after an
   *  opening, whose need fell away with the first take's miss, once left no trace and the next session named it higher —
   *  the sweep's I8, 2026-12-14) and again after the take. */
  private keepNeeds(): void {
    const st = this.st;
    if (st.opened < st.units.length && st.sess.openedThisSession < this.knobs.newMax) {
      const ref = this.balRef();
      const lag = this.laggingBars(ref, true);
      if (lag.length) {
        const low = { ...(st.barNeed ?? {}) };
        for (const b of lag) low[b] = this.gateNeed(b, ref);
        st.barNeed = low;
      }
    }
  }
  /** After a take's evidence: the spreads, the session's reference and each lagging bar's need; an opening. */
  private afterTake(): void {
    const st = this.st;
    const sess = this.st.sess;
    const vm = sess.vMin!;
    for (let b = 0; b < st.est.length; b++) vm[b] = Math.min(vm[b] ?? st.est[b].v, st.est[b].v);
    // the session's balance reference only ever falls (a miss may lower the level; the clean takes after it must not
    // carry the target back up — owner 2026-12-10, "the bar that keeps rising")
    if (sess.balRef !== undefined) sess.balRef = Math.min(sess.balRef, this.level());
    this.keepNeeds();
    // new bars open as soon as their condition holds (the take screen's "New bars: now" is the next take, not the end of
    // the visit; owner 2026-12-10 sweep)
    this.maybeOpen();
  }
  // ---- the challenge take (owner 2026-12-10, approved; the shared policy ../challenge.ts): now and then, announced, a take
  //      clearly faster than the climb on a passage already learned and stable. Clean: evidence at its tempo through
  //      observe (the estimate moves up by the take, never set by hand), a run's ladder holds it. Missed: nothing counted
  //      — no evidence, no drop, no step-down, no carried run miss, no miss in the visit or the streaks; the lowest missed
  //      challenge on the passage sizes the next one only.
  /** The passage's notes a beat (its written notes over its beats; 2 when the state does not know them). */
  /** The ask after a clean own take at ♩`bpm` on bars from..to: one typical clean step up at that speed and density
   *  (tempoRule typicalUpNps — the step depends on the base speed and the passage's notes a beat), never over the target. */
  ownStep(bpm: number, from: number, to: number): number {
    const npb = Math.max(0.25, this.npbOf(from, to));
    return Math.min(this.st.target, Math.max(Math.round(bpm), Math.round((typicalUpNps((bpm * npb) / 60) * 60) / npb)));
  }
  private npbOf(from: number, to: number): number {
    const n = this.st.notes;
    const bt = this.st.beats;
    if (!n || !bt) return 2;
    let notes = 0;
    let beats = 0;
    for (let b = from; b <= to; b++) {
      notes += n[b] ?? 0;
      beats += bt[b] ?? 4;
    }
    return beats > 0 && notes > 0 ? notes / beats : 2;
  }
  /** Learned and stable: bar b's written bar belongs to a part played on an earlier day (never bars opened today), its
   *  segment neither carried nor parked after stalls. */
  private learnedBar(b: number): boolean {
    const st = this.st;
    const w = this.c(b);
    const i = st.units.findIndex((u) => u.from <= w && w <= u.to);
    if (i < 0 || i >= st.opened) return false;
    const id = `U${i}`;
    // parked after three stalls today is unstable; parked for its share of the day (rMax visits, its time) is not — an
    // expert's every part reached that share and no run of them could be challenged (I10, a clean learner's 5th session)
    if (st.carried.includes(id) || (this.s.stallsToday[id] ?? 0) >= 3) return false;
    if ((st.segDays[id] ?? []).some((d) => d < st.day)) return true;
    // played clean on an earlier day inside a run, never visited on its own then (a fast learner's part opened and carried
    // by whole runs: its segment's first visit came days later, and no run over it could be challenged — I10)
    const e0 = st.est[w];
    if (e0 && ((e0.ctxDay >= 0 && e0.ctxDay < st.day) || (e0.isoDay >= 0 && e0.isoDay < st.day))) return true;
    // I25: settled today — played today and its estimate's spread down to SETTLED_SD, which only clean takes over it bring
    // (three from the prior's 0.15); a learner who plays new material clean from the first take is challenged the same day
    const e = st.est[w];
    return (st.segDays[id] ?? []).includes(st.day) && !!e && Math.sqrt(e.v) <= SETTLED_SD;
  }
  /** Every bar of from..to is learned and stable. */
  learned(from: number, to: number): boolean {
    for (let b = from; b <= to; b++) if (!this.learnedBar(b)) return false;
    return true;
  }
  /** The passage a challenge may take from a clean take over from..to: all of it when learned; a run that reaches into
   *  bars opened today, its learned opening (at least half the run and 4 bars) — never the new bars; else null. */
  private chalSpan(from: number, to: number, run: boolean): [number, number] | null {
    let e = from - 1;
    while (e < to && this.learnedBar(e + 1)) e++;
    if (e === to) return [from, to];
    if (!run) return null;
    if (e - from + 1 >= Math.max(4, (to - from + 1) / 2)) return [from, e];
    // the run's longest learned stretch of at least 8 bars (a section or two): a long run whose new bars sit in several
    // places had no learned prefix half its length, and a fast learner's every run of the session went unchallenged (I10)
    let best: [number, number] | null = null;
    for (let a = from; a <= to; ) {
      if (!this.learnedBar(a)) { a++; continue; }
      let z = a;
      while (z < to && this.learnedBar(z + 1)) z++;
      if (z - a + 1 >= 8 && (!best || z - a > best[1] - best[0])) best = [a, z];
      a = z + 1;
    }
    return best;
  }
  /** The challenge's material at a span (SPEC-PRACTICE-LOOP §3.6.3): onsets a beat and the tempo-free points of its
   *  80th-percentile 4-bar window (the piece's stored windows); without them, the written notes a beat and λ 0. */
  chalMaterialOf(from: number, to: number): { npb: number; lam: number } {
    const ws = (this.st.chalWin ?? []).filter((w) => w[0] <= to && w[1] >= from && w[0] >= from - 3);
    if (!ws.length) return { npb: this.npbOf(from, to), lam: 0 };
    const p80 = (xs: number[]) => {
      const s = [...xs].sort((a, b) => a - b);
      return s[Math.min(s.length - 1, Math.max(0, Math.ceil(0.8 * s.length) - 1))];
    };
    return { npb: Math.max(0.25, p80(ws.map((w) => w[2]))), lam: chalLambda(700 + p80(ws.map((w) => w[3]))) };
  }
  /** The span's evidence for a challenge (§3.6.1): a run reads its lower-quartile bar, a visit its weakest bar — μ in the
   *  take's own terms (an isolated take ÷ρ) and that bar's spread. */
  private chalEvidence(from: number, to: number, run: boolean, ctx: boolean): { mu: number; sigma: number } {
    const bars = this.writtenIn(from, to).map((b) => this.st.est[b]).filter(Boolean).sort((a, z) => a.mu - z.mu);
    const e = bars[run ? Math.floor(this.cfg.zoomQ * (bars.length - 1)) : 0] ?? this.E(from);
    return { mu: e.mu - (ctx ? 0 : Math.log(this.st.rho)), sigma: Math.sqrt(e.v) };
  }
  /** The challenge's course area (β is per learner and course area, shared with the drills). */
  private get chalArea(): string {
    return chalAreaOfInst(chalInstOfId(this.st.inst));
  }
  /** After a timed take: the tidy streak, and maybe the next take is a challenge on the same bars (queued first; the
   *  adaptive policy of SPEC-PRACTICE-LOOP §3.6: the hazard decides when, the evidence and the material how big). */
  private maybeChallenge(t: BpsTake, o: BpsOutcome): void {
    if (!this.cfg.challenge || t.bpm === null) return;
    const s = this.s;
    const ch = (s.chal ??= { ...chalCountStart(), run: {}, fails: {} });
    ch.run = runNext(ch.run, PIECE_RUN, o.clean ? 'clean' : 'miss', false);
    if (!o.clean || t.fix || s.fix?.length || s.queue.some((q) => q.chal)) return;
    // (never in place of "New bars: now": the line promised the next take opens them)
    if (this.gate().k === 'openNow') return;
    const why = t.why ?? 'weakest';
    // (never on new bars, an untimed pass, a narrowed or stalled spot, a carried laggard, the session's last run; a spot
    // parked yesterday may: the tidy streak just played on it is today's proof that it holds)
    if (why === 'new' || why === 'untimed' || why === 'narrow' || why === 'stall' || why === 'carried' || why === 'end') return;
    // a visit already at its cap of takes (a struggle: misses and untimed passes) is not stretched by one more ask on its bars
    if (!t.zoom && (s.visit ? s.visit.takes : (s.endedTakes ?? 0)) >= this.knobs.visitTakes) return;
    // F2 (owner 2026-12-12): every part open, a passage already at the whole run's check tempo is not raised further — a
    // challenge there is the climb F2 stops (the whole run's own challenges stay)
    if (!t.zoom && why !== 'chosen') {
      const chk = this.checkFor(t.from, t.to);
      if (chk !== null && t.bpm >= chk - 1) return;
    }
    const span = this.chalSpan(t.from, t.to, t.zoom);
    if (!span) return;
    const [from, to] = span;
    // stable: no bar of it lags the learned part (the balance line, or the bar the next opening waits on)
    const lag = new Set([...this.laggingBars(), ...(this.st.opened < this.st.units.length ? this.laggingBars(this.balRef(), true) : [])]);
    if (this.writtenIn(from, to).some((b) => lag.has(b))) return;
    const whole = from === t.from && to === t.to;
    const ctx = whole ? t.ctx : this.isCtx(from, to);
    const key = `${from}-${to}`;
    const T = this.st.target;
    // the size (§3.6.3): the evidence jump and the material jump at the effective speed, softly the smaller
    const ev = this.chalEvidence(from, to, t.zoom, ctx);
    const mat = this.chalMaterialOf(from, to);
    const c = this.st.chalCeil?.[key];
    const fresh = c && this.st.day - c.day <= 30 ? c : undefined;
    const sz = chalSize({ base: t.bpm, target: T, mu: ev.mu, sigma: ev.sigma, nps: (mat.npb * t.bpm) / 60, lam: mat.lam, inst: chalInstOfId(this.st.inst), pace: this.st.pace, beta: chalBeta(this.chalArea), ceil: fresh ? { m: fresh.bpm, e: fresh.e ?? t.bpm } : null, st: CHAL_STEP });
    if (!sz.bpm) return;
    // how often (§3.6.2): the hazard, with the whole run's lag behind the spots (g_lag) and a stalled span (g_stuck)
    const wholeRun = t.zoom && from === 0 && to === this.openEnd;
    let runLag = 0;
    if (wholeRun) {
      const mus = this.runMus(0, this.openEnd);
      const p70 = Math.min(this.goal() + 0.02, mus[Math.floor(this.cfg.zoomQ * (mus.length - 1))] - this.cfg.w * logit(this.knobs.pClimb));
      runLag = p70 - Math.log(t.bpm / T);
    }
    const stuck = (s.stallsToday[t.seg] ?? 0) > 0;
    const go = chalDue(ch, { module: 'piece', tidy: runClean(ch.run, PIECE_RUN), takes: this.st.takeNo, fails: ch.fails[key] ?? 0, seed: this.st.day * 86_400_000, startedAt: 0, now: s.elapsed * 1000, minutes: s.budget / 60, recent: s.recent, pace: this.st.pace, lag: runLag, runStep: PIECE_RUN_STEP, stuck, mat: `${this.st.rateItem}:${this.writtenIn(from, to).join(',')}`, coldPending: !s.firstVisitDone, teacherOff: !!this.st.noChal });
    if (!go) return;
    const ep = chalOpen(sz, { module: 'piece', mat: `${this.st.rateItem}:${from}-${to}`, area: this.chalArea, base: t.bpm, target: T, lam: mat.lam, st: CHAL_STEP });
    s.queue.unshift({ from, to, bpm: sz.bpm, ctx, zoom: t.zoom, seg: t.seg, why: 'challenge', ...(t.around ? { around: [t.around[0], t.around[1]] as [number, number] } : {}), chal: { base: t.bpm, ep } });
  }
  /** Credit the bars of a missed challenge that held (§3.6.4, Q7 approved): each written bar with notes and no wrong note
   *  is observed clean at the challenge's tempo — real per-bar evidence; a bar with a wrong note gets none (never lowered). */
  private creditClean(t: BpsTake, o: BpsOutcome): void {
    const notes: Record<number, number> = {};
    const errs: Record<number, number> = {};
    const bad = new Set<number>();
    for (let b = t.from; b <= t.to; b++) if ((o.barErrors[b] ?? 0) > 0) bad.add(this.c(b));
    for (let b = t.from; b <= t.to; b++) {
      if (bad.has(this.c(b)) || !(o.barNotes[b] > 0)) continue;
      notes[b] = o.barNotes[b];
      errs[b] = 0;
    }
    if (Object.keys(notes).length) this.observe(t, { barErrors: errs, barNotes: notes, timingOk: true }, true);
  }
  /** The segment holding printed bars a..b (a unit first, else the join between two units, else a's unit). */
  private segOver(a: number, b: number): Seg {
    return this.segs.find((x) => x.kind === 'unit' && x.from <= a && b <= x.to) ?? this.segs.find((x) => x.kind === 'join' && x.from <= a && b <= x.to) ?? this.segs.find((x) => x.kind === 'unit' && x.from <= a && a <= x.to) ?? this.segs[0];
  }
  /** The challenge take's outcome; true when it was clean (its evidence is in). A missed one is graded (§3.6.4): a near
   *  miss queues a follow-up first, a localized one makes its window the next visit, a big one only notes the ceiling —
   *  nothing is lowered, no miss is counted, no ladder moves (I9). */
  private recordChallenge(t: BpsTake, o: BpsOutcome): boolean {
    const st = this.st;
    const s = this.s;
    if (s.queue[0]?.chal && s.queue[0].from === t.from && s.queue[0].to === t.to) s.queue.shift();
    // the session's clock runs (the take was played); the take count does not (the schedule's spacing is untouched)
    s.elapsed += o.dur;
    st.secsSinceOpen += o.dur;
    const key = `${t.from}-${t.to}`;
    const T = st.target;
    const ep0 = t.chal?.ep ?? chalOpen({ bpm: t.bpm ?? T, u: Math.log((t.bpm ?? T) / T), dE: 0, dM: 0, d: 0, pc: 0.45, nuEff: 3 }, { module: 'piece', mat: `${st.rateItem}:${key}`, area: this.chalArea, base: t.chal?.base ?? t.bpm ?? T, target: T, lam: 0 });
    const ep1 = { ...ep0, uc: Math.log((t.bpm ?? T) / T) };
    const g = chalGrade(ep1, { clean: o.clean, acc: o.acc, timingOk: o.timingOk, stopped: o.stopped, unitErrors: o.barErrors, unitNotes: o.barNotes, mic: o.mic, notesOnly: o.notesOnly });
    const ch = (s.chal ??= { ...chalCountStart(), run: {}, fails: {} });
    const end = () => {
      chalEnd(ch, st.takeNo, s.elapsed * 1000);
      chalClose(g.ep, g, st.day * 86_400_000 + s.elapsed * 1000);
    };
    if (!o.clean) {
      if (g.big) ch.fails = { ...ch.fails, [key]: (ch.fails[key] ?? 0) + 1 };
      // the ceiling: the lowest missed probe and its graded edge (a lower miss replaces a higher one; under the span's own
      // best clean it is no ceiling)
      if (g.ceil) {
        const prev = st.chalCeil?.[key];
        const fresh = prev && st.day - prev.day <= 30 ? prev : undefined;
        if (!fresh || g.ceil.m <= fresh.bpm) st.chalCeil = { ...(st.chalCeil ?? {}), [key]: { bpm: g.ceil.m, day: st.day, e: g.ceil.e } };
      }
      // the bars that held are credited at the challenge's tempo (near and localized misses)
      if (g.g === 'near' || g.g === 'local') this.creditClean(t, o);
      if (!g.done && g.next) {
        // a follow-up strictly between the base and this probe, first in the queue (the same episode)
        s.queue.unshift({ ...t, bpm: g.next, why: 'challenge', chal: { base: t.chal?.base ?? Math.round(T * Math.exp(ep0.ub)), follow: g.ep.follow, ep: g.ep } });
        return false;
      }
      end();
      // a localized miss: its window becomes the next visit, at its own climb ask (I20)
      if (g.g === 'local' && g.win) this.spotVisit(g.win[0], g.win[1]);
      return false;
    }
    end();
    // owner 2026-12-13 (Melody in F: a challenge passed, "that's your level now", then a lower ask with no reason): the span's
    // reached tempo this session is the target (a challenge above it is a bonus, never the level; under the target the
    // ladder and the estimate carry it as before — the pass rule is frozen)
    if (t.bpm !== null && t.bpm >= T) s.ownAt = { ...(s.ownAt ?? {}), [key]: Math.max(s.ownAt?.[key] ?? 0, Math.min(T, t.bpm)) };
    if (st.sess.balRef === undefined) st.sess.balRef = this.level();
    this.observe(t, o);
    if (st.chalCeil?.[key] && (t.bpm ?? 0) >= st.chalCeil[key].bpm) {
      const cc = { ...st.chalCeil };
      delete cc[key];
      if (Object.keys(cc).length) st.chalCeil = cc;
      else delete st.chalCeil;
    }
    if (t.zoom && t.bpm !== null && this.cfg.runLadder) {
      // a clean run at the challenge's tempo: the block's ladder holds it (its next run at least there, within its bounds)
      const lk = this.ladKey(t.from, t.to);
      const lad = s.ladder?.[lk];
      const whole = lk === WHOLE ? { earn: (lad?.earn ?? 0) + 1, to: t.to } : {};
      s.ladder = { ...(s.ladder ?? {}), [lk]: { bpm: Math.max(t.bpm, lad?.bpm ?? 0), streak: inRowOf(lad) + 1, miss: 0, ...whole, ...stepDownOf(lad) } };
      if (st.runMiss?.[key]) {
        const rm = { ...st.runMiss };
        delete rm[key];
        if (Object.keys(rm).length) st.runMiss = rm;
        else delete st.runMiss;
      }
      // a clean challenge run counts as a clean run over the lagging bars (the carry rule; red team should-fix 11)
      const lagB = this.laggingBars(this.balRef(), true);
      const inRun = this.writtenIn(t.from, t.to);
      if (lagB.length && lagB.every((b) => inRun.includes(b))) st.lagRuns = (st.lagRuns ?? 0) + 1;
    }
    return true;
  }
  /** §3.7: a take at the learner's own faster tempo — graded as a challenge (no follow-up); clean, it is a clean take at
   *  that tempo (its evidence, the visit); missed, nothing counts but the clock, the bars that held are credited, and the
   *  span's ceiling is noted. The CHAL_GAP spacing counts from it; the hazard's episode does not. True when clean. */
  private recordOwnFast(t: BpsTake, o: BpsOutcome): boolean {
    const st = this.st;
    const s = this.s;
    const T = st.target;
    const key = `${t.from}-${t.to}`;
    const ask = t.own!.ask;
    const ep0 = t.own!.ep ?? this.ownEp({ ...t, bpm: ask }, t.bpm ?? T);
    const g = chalGrade({ ...ep0, uc: Math.log((t.bpm ?? T) / T) }, { clean: o.clean, acc: o.acc, timingOk: o.timingOk, stopped: o.stopped, unitErrors: o.barErrors, unitNotes: o.barNotes, mic: o.mic, notesOnly: o.notesOnly });
    const ch = (s.chal ??= { ...chalCountStart(), run: {}, fails: {} });
    const wall = st.day * 86_400_000 + s.elapsed * 1000;
    chalOwnEnd(ch, st.takeNo, `${st.rateItem}:${this.writtenIn(t.from, t.to).join(',')}`, 'piece', wall);
    chalClose(g.ep, g, wall);
    chalOwnLog({ at: wall, mod: 'piece', mat: `${st.rateItem}:${key}`, ask, bpm: t.bpm ?? T, k: 'fast', clean: o.clean });
    const { own: _o, ...plain } = t;
    if (o.clean) {
      // owner 2026-12-13: the span's reached tempo this session (the next asks on it start from here, capped at the target)
      if (t.bpm !== null) s.ownAt = { ...(s.ownAt ?? {}), [key]: Math.max(s.ownAt?.[key] ?? 0, Math.min(T, t.bpm)) };
      this.recordTake(plain, o);
      return true;
    }
    s.elapsed += o.dur;
    st.secsSinceOpen += o.dur;
    if (g.ceil) {
      const prev = st.chalCeil?.[key];
      const fresh = prev && st.day - prev.day <= 30 ? prev : undefined;
      if (!fresh || g.ceil.m <= fresh.bpm) st.chalCeil = { ...(st.chalCeil ?? {}), [key]: { bpm: g.ceil.m, day: st.day, e: g.ceil.e } };
    }
    if (g.g === 'near' || g.g === 'local') this.creditClean(plain, o);
    return false;
  }
  /** The visit a localized miss leaves (§3.6.4): printed bars a..b of their segment, a spot at its own climb ask. */
  private spotVisit(a: number, b: number): void {
    const s = this.s;
    // identical material is one material (I13): a miss on a copy's printed bars is a spot on its original's segment, the
    // visit still plays the printed bars (as a chosen span does) — never a visit of a copy segment of its own
    const ca = this.c(Math.min(a, b));
    const cz = this.c(Math.max(a, b));
    const own = cz - ca === Math.max(a, b) - Math.min(a, b) && (ca !== Math.min(a, b) || cz !== Math.max(a, b));
    const sg = own ? this.segOver(ca, cz) : this.segOver(a, b);
    const lo = own ? Math.min(a, b) : Math.max(sg.from, Math.min(a, b));
    const hi = own ? Math.max(a, b) : Math.min(sg.to, Math.max(a, b));
    s.visit = { seg: sg.id, from: lo, to: Math.max(lo, hi), takes: 0, secs: 0, streak: 0, misses: 0, narrowed: false, free: 0, freeTakes: 0, freeLeft: false, why: 'spot' };
  }

  private recordTake(t: BpsTake, o: BpsOutcome): void {
    const st = this.st;
    const s = this.s;
    this.keepNeeds();
    if (st.sess.balRef === undefined) st.sess.balRef = this.level();
    st.takeNo++;
    s.elapsed += o.dur;
    st.secsSinceOpen += o.dur;
    // active seconds per unit (the rate's minutes between cold values)
    const span = t.to - t.from + 1;
    for (let i = 0; i < st.units.length; i++) {
      const ov = Math.min(t.to, st.units[i].to) - Math.max(t.from, st.units[i].from) + 1;
      if (ov > 0) st.unitSecs[i] = (st.unitSecs[i] ?? 0) + (o.dur * ov) / span;
    }
    // §3.7: an own slower take is practice — no evidence, no slump count, no run ladder, the visit holds its ask
    const ownSlow = t.own?.kind === 'slow';
    if (ownSlow) {
      const tw = st.day * 86_400_000 + s.elapsed * 1000;
      chalOwnLog({ at: tw, mod: 'piece', mat: `${st.rateItem}:${t.from}-${t.to}`, ask: t.own!.ask, bpm: t.bpm ?? 0, k: 'slow', clean: o.clean });
      if (s.chal) chalOwnEnd(s.chal, st.takeNo);
    }
    // owner 2026-12-13: a miss on a span asked from the learner's own reached tempo clears it (the miss line says why)
    if (t.bpm !== null && !o.clean && s.ownAt?.[`${t.from}-${t.to}`] !== undefined) {
      const { [`${t.from}-${t.to}`]: _gone, ...oa } = s.ownAt;
      if (Object.keys(oa).length) s.ownAt = oa;
      else delete s.ownAt;
    }
    // F2: the check tempo as the take was asked (before its evidence moves the run's ask)
    const chk = !t.zoom && s.visit && s.visit.why !== 'chosen' ? this.checkFor(s.visit.from, s.visit.to) : null;
    // (an add-ornaments take is practice for the ornaments: no evidence for the bars' tempo)
    // (a passage's warm-up take, SPEC-WARMUP §2.7, is evidence like any take: the one estimate moves with it)
    const warmPass = t.warmTo !== undefined && !t.zoom && !t.chal;
    if (!ownSlow && !t.orn) this.observe(t, o, !!o.part);
    if (t.bpm !== null && !ownSlow && !t.orn) {
      s.recent = [...s.recent, o.clean].slice(-10);
      const rate = s.recent.filter(Boolean).length / s.recent.length;
      if (s.recent.length >= 10 && rate < 0.6) s.slump = true;
      else if (s.slump && rate >= 0.75) s.slump = false;
    }
    const isRun = t.to - t.from + 1 >= 16 || (t.from === 0 && t.to === this.openEnd && t.to - t.from >= 7);
    s.sinceRun = isRun ? 0 : s.sinceRun + 1;
    if (s.queue.length && s.queue[0].zoom && s.queue[0].from === t.from && s.queue[0].to === t.to) {
      // a zoom-out
      s.queue.shift();
      st.stats.zooms++;
      s.sinceZoom = 0;
      if (t.bpm !== null && !ownSlow) {
        // the run ladder of this block, and the carry rule's clean runs over the lagging bars
        const key = `${t.from}-${t.to}`;
        const lk = this.ladKey(t.from, t.to);
        const lad = s.ladder?.[lk];
        const miss = o.clean ? 0 : (lad?.miss ?? 0) + 1;
        const whole = lk === WHOLE ? { earn: o.clean ? (lad?.earn ?? 0) + 1 : 0, to: t.to } : {};
        s.ladder = { ...(s.ladder ?? {}), [lk]: { bpm: t.bpm, streak: o.clean ? inRowOf(lad) + 1 : 0, miss, ...(o.clean && o.q !== undefined ? { q: o.q } : {}), ...whole, ...stepDownOf(lad), ...(o.clean ? {} : { missLow: Math.min(lad?.missLow ?? Infinity, t.bpm) }) } };
        // the floor rule (owner 2026-12-11; the one ladder, tempoRule frustration): 2 misses in a row at the block's
        // musical floor → an untimed run of it next (once a session); after it, the next floor double-miss leaves the block
        if (!o.clean) {
          const atFloor = t.bpm <= this.floorOf(t.from, t.to);
          const due = stepDue({ [lk]: { n: -miss, notClean: miss, floor: atFloor ? miss : 0 } }, lk, { module: 'piece', atFloor, open: lad?.stepDown === 'owed', mat: `${st.rateItem}:${lk}` });
          const fr = frustration('segment', { misses: miss, atFloor, helped: true, canNarrow: false, step: due === 'floor' ? due : null, steps: lad?.stepDown ? STEP_MAX : 0 });
          if (fr.step) {
            s.ladder[lk] = { ...s.ladder[lk], stepDown: 'owed', easeMiss: 0 };
            this.easeRun(t);
          } else if (fr.leave && atFloor && lad?.stepDown) s.ladder[lk] = { ...s.ladder[lk], stepDown: 'failed' };
        }
        // the step-down kept across sessions (owner 2026-12-10, approved): the missed runs and the tempo the block was last
        // clean at before them; a clean run clears it
        if (this.cfg.runLadder) {
          const rm = { ...(st.runMiss ?? {}) };
          const was = rm[key];
          delete rm[key];
          if (miss > 0) {
            const clean = lad && (lad.miss ?? 0) === 0 && lad.streak > 0 ? lad.bpm : was?.clean;
            rm[key] = { bpm: t.bpm, miss: (lad ? miss : (was?.miss ?? 0) + 1), ...(clean !== undefined ? { clean } : {}) };
          }
          const keys = Object.keys(rm);
          if (keys.length > 24) delete rm[keys[0]];
          if (Object.keys(rm).length) st.runMiss = rm;
          else delete st.runMiss;
        }
        if (!o.clean) this.fixAfter(t, o);
        const lag = this.laggingBars(this.balRef(), true);
        const inRun = this.writtenIn(t.from, t.to);
        if (lag.length && lag.every((b) => inRun.includes(b))) st.lagRuns = o.clean ? (st.lagRuns ?? 0) + 1 : 0;
      } else if (t.bpm === null) {
        // the step-down's untimed run (owner 2026-12-11): clean → the block in time again at its floor (next); its
        // untimed misses → another untimed run, then the block is left for the session
        const lk = this.ladKey(t.from, t.to);
        const lad = s.ladder?.[lk];
        if (lad?.stepDown === 'owed') {
          const r = easeTake(lad.easeMiss ?? 0, o.clean);
          // (timed again: the ladder holds the floor run's tempo and one miss in a row — the next floor miss leaves it)
          const nx: RunLadder = r.step === 'return' ? { ...lad, stepDown: 'done', easeMiss: r.fails, miss: 1 } : r.step === 'leave' ? { ...lad, stepDown: 'failed', easeMiss: r.fails } : { ...lad, easeMiss: r.fails };
          s.ladder = { ...s.ladder, [lk]: nx };
          if (r.step === 'again') this.easeRun(t);
          else if (r.step === 'return') s.queue.unshift({ from: t.from, to: t.to, bpm: this.runBpm(t.from, t.to), ctx: true, zoom: true, seg: t.seg, why: 'zoom', ...(t.around ? { around: t.around } : {}) });
        }
      }
      if (s.lastSpotClean !== null) s.afterZoomSeg = t.seg;
      this.maybeOpen();
      return;
    }
    s.sinceZoom++;
    const v = s.visit;
    if (!v) return;
    v.takes++;
    v.secs += o.dur;
    s.secsToday[v.seg] = (s.secsToday[v.seg] ?? 0) + o.dur;
    s.lastVisitTake[v.seg] = st.takeNo;
    if (t.bpm === null) {
      v.freeTakes++;
      st.stats.untimed++;
      if (v.orn && this.ornLeftOut(v, o)) return;
      if (v.stepDown === 'owed') {
        // the step-down's untimed pass (owner 2026-12-11): clean → in time again at the floor (the visit's missBpm holds
        // the ask there; one miss in a row kept, so the next floor miss leaves); its untimed misses → another pass, then
        // the span is left for the session (parked) and a run around it follows, as for the ladder's other leaves
        const r = easeTake(v.easeMiss ?? 0, o.clean);
        v.easeMiss = r.fails;
        if (r.step === 'again') return;
        v.stepDown = 'done';
        v.freeLeft = false;
        if (r.step === 'return') {
          v.misses = 1;
          return;
        }
        s.stallsToday[v.seg] = (s.stallsToday[v.seg] ?? 0) + 1;
        if (!s.parked.includes(v.seg)) s.parked.push(v.seg);
        st.stats.parks++;
        this.endVisit(v, true);
        return;
      }
      // an untimed pass (rule 2): 2 clean or 4 takes, then the timed loop
      if (o.clean) v.free++;
      if (v.free >= 2 || v.freeTakes >= 4) v.freeLeft = false;
      return;
    }
    if (v.orn) {
      this.recordOrn(v, t, o);
      return;
    }
    const short = v.to - v.from + 1 <= 4;
    if (short && s.afterZoomSeg === v.seg && s.lastSpotClean !== null) {
      st.stats.refreshBefore.push(s.lastSpotClean);
      st.stats.refreshAfter.push(o.clean);
      s.afterZoomSeg = '';
    }
    if (short) s.lastSpotClean = o.clean;
    // the spot's own accuracy: its worst two neighbouring bars (the trouble bars, as the classic spot measured them — a
    // 4-bar visit's share hides two broken bars behind two clean ones)
    let spotAcc = o.acc;
    if (short) {
      spotAcc = 1;
      for (let b = t.from; b <= Math.max(t.from, t.to - 1); b++) {
        let n = 0;
        let e = 0;
        for (let k = b; k <= Math.min(t.to, b + 1); k++) {
          n += o.barNotes[k] ?? 0;
          e += o.barErrors[k] ?? 0;
        }
        if (n) spotAcc = Math.min(spotAcc, 1 - e / n);
      }
    }
    const goal = this.visitGoal(v, t.ctx);
    const atGoal = Math.log((t.bpm ?? 0) / st.target) >= goal - 0.005;
    let end = false;
    let zoomNow = false;
    let checked = false;
    if (ownSlow) {
      // (practice at the learner's slower tempo: the visit's streak and misses hold — only its takes and time count)
    } else if (o.clean) {
      v.misses = 0;
      delete v.missBpm;
      if (v.fix && t.bpm !== null) v.fix = { ...v.fix, at: pieceRunUpBpm(t.bpm) };
      if (t.bpm !== null && !warmPass) v.clean = { bpm: t.bpm, ...(o.q !== undefined ? { q: o.q } : {}) };
      // (a clean warm-up take is the visit's start, not a step of its exit streak)
      v.streak = warmPass ? 0 : atGoal || this.cfg.streakAnyClean ? v.streak + 1 : 0;
      if (v.streak >= this.cfg.spotExit) end = true;
      // I25: clean at the target itself — the take is never asked faster (bpm() caps it), so the visit has nothing left to
      // climb; the same take again was the expert's plateau (three clean takes at ♩105 a visit, visit after visit)
      if (t.bpm !== null && t.bpm >= st.target) end = true;
      // F2 (owner 2026-12-12; piece-spot-fix rule 3): every part open — clean at the whole run's check tempo, the passage
      // is checked: the visit ends (its first take, or where its climb meets the run), the takes saved go elsewhere
      if (chk !== null && t.bpm !== null && t.bpm >= chk) {
        end = true;
        checked = true;
      }
      // I25: a visit that keeps coming back clean gallops like the run ladder — after its second clean take in a row the
      // bars' climb point moves one tempo step further each clean take (the next ask one step, then two over this one),
      // never past the goal; a miss and the visit's miss rules take over (an expert's spots had climbed 2–3 % a take)
      if (v.streak >= 2 && t.bpm !== null && this.cfg.runLadder) {
        const u = Math.log(t.bpm / st.target) + (t.ctx ? 0 : Math.log(st.rho));
        const lift = Math.min(this.goal() + 0.02 + this.cfg.w * logit(this.knobs.pClimb), u + this.cfg.w * logit(this.knobs.pClimb) + PIECE_RUN_STEP * 2 ** Math.min(1, v.streak - 2));
        for (const b of this.writtenIn(t.from, t.to)) {
          const e = st.est[b];
          if (e && (o.barErrors[b] ?? 0) === 0) e.mu = Math.max(e.mu, lift);
        }
      }
    } else {
      v.streak = 0;
      v.misses++;
      v.missBpm = Math.min(v.missBpm ?? Infinity, t.bpm);
      delete v.clean;
      v.holds = o.almost ? (v.holds ?? 0) + 1 : 0;
      // far under "almost" → an untimed pass first (once per visit); and a miss AT the passage's musical floor (owner
      // 2026-12-09: no slower tempo below it — slower would be harder) → the untimed pass, not the same tempo again
      const atFloor = t.bpm !== null && t.bpm <= this.floorOf(t.from, t.to);
      // (the one frustration ladder, drills/tempoRule.ts frustration: untimed → narrow → stall → park)
      // (the failing bar and its entry bar: a span that is already those two bars cannot narrow — P9, the one sweep's
      // beginner missed bars 2–3 at the floor three times; at the floor that is leave, frustration's rule)
      let wb0 = v.from;
      for (let b = v.from; b <= v.to; b++) if ((o.barErrors[b] ?? 0) > (o.barErrors[wb0] ?? 0)) wb0 = b;
      const narrower = Math.max(v.from, wb0 - 1) !== v.from || Math.max(Math.max(v.from, wb0 - 1), wb0) !== v.to;
      const eased = v.stepDown !== undefined || !!s.stepped?.includes(v.seg);
      const due = stepDue({ [v.seg]: { n: -v.misses, notClean: v.misses, floor: atFloor ? v.misses : 0 } }, v.seg, { module: 'piece', atFloor, open: v.stepDown === 'owed', mat: `${st.rateItem}:${v.seg}` });
      // (the piece's own rule, owner 2026-12-08: an untimed pass first when far or at the floor; one step-down a session
      // per segment, its owner rule of 2026-12-11; 3 misses in a row keep the piece's stall meaning — only T1 fires here)
      const fr = frustration('segment', { misses: v.misses, far: (short && spotAcc < FRUSTRATION.segment.farAcc) || atFloor, atFloor, helped: v.freeTakes > 0, canNarrow: !v.narrowed && v.to > v.from && narrower, stalls: (s.stallsToday[v.seg] ?? 0) + 1, step: due === 'floor' ? due : null, steps: eased ? STEP_MAX : 0 });
      // the floor rule (owner 2026-12-11): 2 misses in a row at the floor → the untimed pass next, never a drop (once a
      // session per segment)
      if (fr.step) {
        v.stepDown = 'owed';
        v.easeMiss = 0;
        s.stepped = [...(s.stepped ?? []), v.seg];
      }
      // (already the failing bar and its entry: nothing narrower exists — the span counts as narrowed, the ask steps down)
      if (v.misses >= FRUSTRATION.segment.narrow && !narrower) v.narrowed = true;
      if (fr.ease?.kind === 'untimed') {
        v.freeLeft = true;
        v.free = 0;
      }
      // 2 misses in a row → narrow to the failing bar and its entry bar (once per visit)
      if (fr.narrow) {
        let wb = v.from;
        for (let b = v.from; b <= v.to; b++) if ((o.barErrors[b] ?? 0) > (o.barErrors[wb] ?? 0)) wb = b;
        v.from = Math.max(v.from, wb - 1);
        v.to = Math.max(v.from, wb);
        v.narrowed = true;
      }
      // 3 misses in a row → zoom out now; the 2nd stall today narrows, the 3rd parks the segment (tomorrow first)
      if (fr.leave) {
        s.stallsToday[v.seg] = (s.stallsToday[v.seg] ?? 0) + 1;
        if (fr.leave === 'park') {
          if (!s.parked.includes(v.seg)) s.parked.push(v.seg);
          st.stats.parks++;
        } else if (fr.leave === 'narrowNext' && !s.narrowNext.includes(v.seg)) s.narrowNext.push(v.seg);
        end = true;
        zoomNow = true;
      }
    }
    // the visit cap: k takes or T_visit seconds; +1 when the next clean take would finish the streak
    // (never over an owed step-down: its untimed pass is the next take — the floor rule, owner 2026-12-11)
    const finishing = v.streak === this.cfg.spotExit - 1;
    // the broken bars: closed by the clean takes they need, nothing before that ends the visit but its limits
    const fixed = !!v.fix && o.clean && !ownSlow && v.streak >= v.fix.need;
    if (v.fix && o.clean) end = fixed;
    if (v.stepDown !== 'owed' && (v.takes >= this.knobs.visitTakes + (finishing ? 1 : 0) || v.secs >= this.cfg.tVisit)) end = true;
    if (!end) return;
    this.endVisit(v, zoomNow);
    if (v.fix) {
      // closed: the next broken spot, else the run they broke in again (in place of a run the visit's end may have queued)
      const r = v.fix.run;
      if (fixed && !s.queue.some((q) => q.chal || q.bpm === null)) s.queue = s.fix?.length || this.runStuck(r.from, r.to) ? [] : [{ from: r.from, to: r.to, bpm: this.runBpm(r.from, r.to), ctx: true, zoom: true, seg: v.seg, why: 'zoom', around: [v.from, v.to] }];
      return;
    }
    // F2: a checked passage is ready — the whole piece is what is left to play: its run next (in place of a run around the
    // passage the visit's end may have queued), unless the run is left for the session (the floor rule)
    const wEnd = this.openEnd;
    if (checked && !this.runStuck(0, wEnd) && !s.queue.some((q) => q.chal || q.bpm === null)) {
      s.queue = [{ from: 0, to: wEnd, bpm: this.runBpm(0, wEnd), ctx: true, zoom: true, seg: v.seg, why: 'zoom', around: [v.from, v.to] }];
    }
  }
  /** A run that was not clean: its broken bars, neighbours together, each with a bar of lead-in, the worst first, are the next
   *  visits (BpsConfig.fixBroken). In the bars as played: the second time of a repeat is practised from what comes before it. */
  private fixAfter(t: BpsTake, o: BpsOutcome): void {
    const s = this.s;
    const bars = Object.keys(o.broke ?? {}).map(Number).filter((b) => b >= t.from && b <= t.to).sort((a, b) => a - b);
    if (!this.cfg.fixBroken || !bars.length || t.to - t.from < 4) return;
    const slipped = (b: number) => bars.includes(b) || (o.barErrors[b] ?? 0) > 0;
    const spots: { from: number; to: number; w: number; n: number; /** its first broken bar */ bar: number }[] = [];
    for (const b of bars) {
      const last = spots[spots.length - 1];
      const n = o.broke![b];
      if (last && b <= last.to + 1 && b - last.from < FIX_SPAN - 1) {
        last.to = b;
        last.n = Math.max(last.n, n);
        last.w += o.barErrors[b] ?? 0;
      } else if (!last || b > last.to) spots.push({ from: b, to: b, w: o.barErrors[b] ?? 0, n, bar: b });
    }
    for (const x of spots) {
      while (x.to - x.from < FIX_SPAN - 2 && x.to < t.to && slipped(x.to + 1)) x.to++;
      while (x.to - x.from < FIX_SPAN - 2 && x.from > t.from && slipped(x.from - 1)) x.from--;
      // the way in (a mirrored state's bars run backwards: the bar before is the next index)
      if (this.st.rev) x.to = Math.min(t.to, x.to + 1);
      else x.from = Math.max(t.from, x.from - 1);
      // (the run's own first bar has nothing before it: with the bar after)
      if (x.from === x.to) x.to = Math.min(t.to, x.to + 1);
    }
    // (a part never visited yet comes as new material, whole and announced as such: its first visit is the work)
    const met = spots.filter((x) => {
      const sg = this.segOver(this.c(x.to), this.c(x.to));
      return (sg.needs === 0 || this.st.segLastDay[sg.id] !== undefined) && (s.fixRounds?.[this.c(x.bar)] ?? 0) < this.cfg.fixRounds;
    });
    if (!met.length) return;
    s.fix = met.sort((a, b) => b.n - a.n || b.w - a.w || a.from - b.from).slice(0, this.cfg.fixSpots).map((x) => ({ from: x.from, to: x.to, need: x.n >= 2 ? 2 : 1, at: t.bpm ?? this.st.target, run: { from: t.from, to: t.to }, bar: this.c(x.bar) }));
    s.fixRounds = { ...(s.fixRounds ?? {}), ...Object.fromEntries(s.fix.map((f) => [f.bar, (s.fixRounds?.[f.bar] ?? 0) + 1])) };
  }
  /** The visit is over (its cap, its exit streak, or the frustration ladder's leave: `zoomNow`, a run around it now). */
  private endVisit(v: BpsVisit, zoomNow: boolean): void {
    const st = this.st;
    const s = this.s;
    s.visit = null;
    s.endedTakes = v.takes;
    s.prevSeg = v.seg;
    const seg = this.segs.find((x) => x.id === v.seg)!;
    if ((s.visitsToday[v.seg] ?? 0) >= this.cfg.rMax || (s.secsToday[v.seg] ?? 0) > this.cfg.spotShare * s.budget) {
      if (!s.parked.includes(v.seg)) {
        st.stats.parks++;
        s.parked.push(v.seg);
      }
    }
    if (st.carried.includes(v.seg) && this.M(seg.from, seg.to) >= this.level() - this.cfg.delta) st.carried = st.carried.filter((x) => x !== v.seg);
    const first = !s.firstVisitDone;
    s.firstVisitDone = true;
    if (this.cfg.zoom) {
      const narrow = seg.to - seg.from + 1 <= 4;
      if (narrow) s.shortVisits++;
      const dayRun = first && this.cfg.dayRun;
      if (zoomNow || dayRun || (narrow && s.shortVisits % this.cfg.zoomEveryVisits === 0) || s.sinceRun >= this.cfg.zEvery) {
        const z = this.zoomTake(v.from, v.to, v.seg, zoomNow ? 'stall' : dayRun ? 'safeRun' : 'zoom');
        if (z) s.queue.push(z);
      }
    }
    this.maybeOpen();
  }

  // ------------------------------------------------------------ views
  /** Per bar: the lower bound's share of the target (0..1) and whether it is open — the heat strip. */
  heat(): { share: number; open: boolean }[] {
    const end = this.openEnd;
    return this.st.est.map((_, b) => ({ share: Math.max(0, Math.min(1, Math.exp(this.L(b)))), open: b <= end }));
  }
  /** The open segment with the lowest lower bound. */
  weakest(): { from: number; to: number } | null {
    let best: Seg | null = null;
    for (const s of this.openSegs()) if (!best || this.M(s.from, s.to) < this.M(best.from, best.to)) best = s;
    return best ? { from: best.from, to: best.to } : null;
  }
}
