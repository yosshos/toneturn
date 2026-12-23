// The piece plan (SPEC-PIECE, SPEC-PRACTICE-LOOP): the plan's types, its segmentation into units, the musical floor, the
// trouble memory and the views — and the entry points every screen calls (initPlan, startDay, nextTask, recordRep). Every
// plan is run by the one practice loop, the balanced scheduler (piece/bps.ts through piece/balanced.ts): a new plan is
// born on it, a stored plan from before it is adopted on read (balanced.ts adoptBalanced, the migration), a learned plan
// is its review state, a backward-chaining plan its mirror (BpsState.rev). SPEC-PRACTICE-LOOP P5 (2026-12-11) deleted the
// classic coach's machine that ran here before (the chunk ladder, the trouble spot's loop and join-back steps, the focus,
// the burst, the fixed warm-up, the rotation), and its per-chunk and per-plan fields: the scheduler is the one source of
// truth, the log the one history. Pure: every function takes the plan state and returns a new one plus what happened.

import type { Piece } from './score';
import { chartBarDifficulty } from './chartTake';
import { musicalFloor, passageNoteValue } from '../tempo/step';
import { pieceSlowStartBpm, pieceStartBpm } from '../tempo/start';
import { pieceEntry } from '../tempo/pieceTempo';
import { pieceComplexity } from './toDrill';
import { ALMOST_SEV, VERDICT_PROFILES, verdictOf } from '../drills/analyze';
import { tempoShare } from '../drills/itemStatus';
import type { Verdict } from '../drills/types';
import { writtenBar, type BpsState, type BpsWhy } from './bps';
import type { ChalEpisode } from '../challenge';
import { adoptBalanced, balancedDay, balancedFree, balancedRep, balancedReview, balancedSkipFree, balancedTask } from './balanced';
import { isCold } from '../measure/sessionsAdapter';
import { COLD_GAP_H, isCold as coldSince } from '../measureSession';
import { allOrnamentsClean, type OrnGrade } from './ornTake';
import { localDayOf } from '../localDay';
import { touchItems, type TouchFail } from './touchLayer';
import type { Piece as TouchPiece } from './score';

/** SPEC-REPERTOIRE-READING §2.5 (b), owner 2026-12-09: a take is cold ≥ COLD_GAP_H (measureSession.ts, the one
 *  constant: 2 h — was 8 h and another local day) after the piece's previous take. */
export { COLD_GAP_H };

export interface CoachOpts {
  /** Target tempo (quarter bpm). */
  target: number;
  /** Bars per chunk (default 4). */
  chunkBars?: number;
  /** Start from the end and work backwards (backward chaining). */
  backward?: boolean;
  /** Start tempo as a share of the target (default 0.55; spot chunks 0.4). */
  startPct?: number;
}

export type ChunkKind = 'chunk' | 'spot' | 'seam' | 'join';
/** A unit of the plan (the segmentation the log and flow reference) and what the screens show of it — status, working
 *  tempo and best clean tempo follow the scheduler (balanced.ts syncChunks). */
export interface Chunk {
  id: string;
  kind: ChunkKind;
  from: number;
  to: number;
  /** Working tempo (bpm): the scheduler's estimate of its weakest bar (in isolation). */
  tempo: number;
  status: 'locked' | 'open' | 'done';
  /** Highest tempo played clean. */
  best: number;
  /** The tempo its last clean free (untimed) pass was played at (♩; waitTake freeTempo): its timed start came from it. */
  free?: number;
}

export interface RepResult {
  /** Share of notes right (0..1). */
  acc: number;
  /** Timing inside the tolerance. */
  timingOk: boolean;
  /** The player stopped / broke off. */
  stopped?: boolean;
  /** SPEC-STOPPED-TAKES: judged up to a stop only: a bar without `barNotes` was not reached (no evidence, good or bad). */
  part?: true;
  /** Bar (piece index) with the most errors, when known. */
  errorBar?: number | null;
  /** The bars (piece indexes) the player stopped in (judge.ts stopBarsOf), when known: the stop counts against them and the
   *  bar before each, never against the rest of the take (owner 2026-12-23). */
  stopBars?: number[];
  /** How clean the take was (tempo/step.ts takeQuality, the one function of every module: it sizes the next step). Absent: from `acc`. */
  q?: number;
  /** The worst timing measure ÷ its tolerance (judge.ts; ≤ 1 = fine). Absent: from `timingOk` (fine, or past it). */
  timeSev?: number;
  /** Per bar (piece index): notes not right, and written notes, in the take (judge.ts barCounts) — the concentration
   *  rule of a multi-chunk task (2026-12-07). Absent: the take is judged as a whole, as before. */
  barErrors?: Record<number, number>;
  /** The take's errors by kind and place (verdict/count.ts); absent on a take judged by its accuracy alone. */
  errors?: import('../verdict/count').TakeErrors;
  barNotes?: Record<number, number>;
  /** SPEC-REPERTOIRE-READING §2.8 continuity, a signal of its own beside accuracy (piece/continuity.ts): stops, restarts
   *  and the mean beats back on track after a slip. Absent: from `stopped` (one stop or none), as before. */
  continuity?: { stops: number; restarts: number; rec: number | null };
  /** §2.8 a flexible piece's reached tempo (the median local tempo, rubato.ts); the run's u is read from it. */
  reachedBpm?: number;
  /** SPEC-PRACTICE-LOOP §3.6.4: heard through a microphone (a challenge subtracts the input's false wrong notes). */
  mic?: boolean;
  /** §3.6.4: graded on notes only (an uncalibrated output route, a flexible piece): a challenge's timing-only failure sets
   *  no ceiling. */
  notesOnly?: boolean;
  /** Owner 2026-12-13 (ornaments: two marks): every ornament sign in the take's bars, graded (ornTake.ts: left out,
   *  clean, or rough). Never part of the take's own verdict; absent when the bars hold no sign. */
  orn?: OrnGrade[];
  /** SPEC-CHART-PLAYER §3.2: the take's own verdict, read before repVerdict (a chart take's `timed` verdict, never the
   *  piece profile's: routing a chart through the piece coach must not loosen "clean"). Absent: repVerdict. */
  verdict?: Verdict;
  /** SPEC-CHART-PLAYER §1.6: a chart take's fault kinds per bar, the take key and the variant step and seed (logged). */
  chart?: { cf?: Record<number, import('./chartTake').ChartFault[]>; key?: number; step?: string; seed?: number };
  /** SPEC-PIECE-TOUCH §4 / §8: every touch line of the piece's level passed (MIDI takes of a piece with a touch layer only;
   *  absent elsewhere: never a fail) — the "fully learned" verdict's touch part. */
  tOk?: boolean;
  /** The failed touch lines (id, hand, bars), when `tOk` is false. */
  tf?: TouchFail[];
}

export interface RepLog {
  at: string;
  chunk: string;
  tempo: number;
  acc: number;
  clean: boolean;
  /** The bar with the most errors in this rep (when known). */
  bar?: number | null;
  /** 2026-12-08 (balanced-piece-practice §5 Q8): the notes not right per bar (piece bar index → count; bars with none left
   *  out), stored on every take that knew them — the per-bar mastery picture and its validation need more than the worst bar. */
  be?: Record<number, number>;
  /** Owner 2026-12-23: the bars the player stopped in, on a take that was not clean (troubleOf: a stop breaks its bar). */
  sb?: number[];
  // ---- SPEC-REPERTOIRE-READING §5 (written at take time; absent on older takes: derived, piece/repState.ts) ----
  /** The bars the take covered (piece indexes): a full-passage run is told by them. */
  from?: number;
  to?: number;
  /** §2.5 (b): the first take of the piece that local day, ≥ 8 h after its last take. */
  cold?: boolean;
  /** §2.5.1 continuity: stops (a gap > 1 beat with no rest), restarts (a bar played again). */
  stops?: number;
  restarts?: number;
  /** §2.8 recovery: the mean beats back on track after a slip (recovery.ts); absent when there was no slip or no MIDI. */
  rec?: number;
  /** §1: a first-contact take (feeds Reading, never a run). */
  fc?: boolean;
  /** u = the take's tempo / the target. */
  u?: number;
  /** §2.5: a memory take. */
  memory?: boolean;
  /** Owner 2026-12-10: an announced challenge take (../challenge.ts) — a missed one is no miss anywhere. */
  chal?: boolean;
  /** SPEC-PRACTICE-LOOP §3.7: played at the learner's own tempo (faster or slower than the coach's ask). */
  own?: 'fast' | 'slow';
  /** SPEC-PRACTICE-LOOP P5: the whole-run check held — a clean run of the whole piece at the target (no challenge, no own
   *  tempo, no part under WEAK_PART_ACC, the music gate passed): the plan's day it counted for (fullRunsOf). */
  full?: string;
  /** Owner 2026-12-13: an add-ornaments step take (practice for the ornaments; `clean` is still the notes' verdict). */
  orn?: boolean;
  /** Owner 2026-12-13: every ornament of the take's bars was played clean. */
  ornOk?: boolean;
  /** SPEC-PIECE-TOUCH §8: every graded touch line of the level passed on this take (MIDI, a piece with a touch layer);
   *  absent: not graded — never read as a fail. */
  tOk?: boolean;
  /** §5: a whole run's failed touch lines (the status line names them; the add-a-layer step visits their bars). */
  tf?: TouchFail[];
  /** SPEC-CHART-PLAYER §1.6: a chart take's fault kinds per bar (feedback and the shadow log; troubleOf reads `be`). */
  cf?: Record<number, import('./chartTake').ChartFault[]>;
  /** SPEC-CHART-PLAYER §1.6, §2.4: the take key (tonic pc), the variant step and its seed (a reload resumes the same chart). */
  key?: number;
  step?: string;
  seed?: number;
}

/** One first-contact read of a passage (§3.1, §3.4): clean = notes ≥ 85 % with no stop; `tier` = the passage's reading
 *  tier, `R` its credited tier (untimed: tier − 2). Bars are piece indexes. */
export interface PieceRead {
  at: string;
  from: number;
  to: number;
  acc: number;
  clean: boolean;
  tier: number;
  R: number;
}

/** Trouble bars (0.49): a bar that keeps failing across sessions — failures, clean passes since, the days it failed. */
export interface Trouble {
  /** Breaks since the bar was last closed (openBreaks). */
  open?: number;
  fails: number;
  clean: number;
  days: string[];
}

export interface PlanState {
  target: number;
  /** A teacher switched challenges off for this piece (SPEC-PRACTICE-LOOP §3.6.8, Q12; default on). */
  noChal?: boolean;
  /** SPEC-CLIMB-SYNC §9.2b: the piece's onsets a beat (its speed in notes a second for the one tempo step); absent = 2. */
  npb?: number;
  /** Per bar, the musical floor of its base chunk (♩; tempoRule musicalFloor of the chunk's own common note value): no
   *  start and no drop goes below it (owner 2026-12-09). Absent on plans stored before: withFloors adds it on read. */
  barFloor?: number[];
  /** Backward chaining: the opening order runs from the last unit (the scheduler's mirror, BpsState.rev). */
  backward: boolean;
  chunks: Chunk[];
  /** Base chunk ids in learning order. */
  order: string[];
  day: string;
  done: boolean;
  log: RepLog[];
  /** Section starts (piece bar indexes: the score's section boundaries). */
  sections?: number[];
  /** Phrase ends (piece bar indexes: the last bar of each slur of the score, PHRASE_MAX bars long at most). */
  phraseEnds?: number[];
  /**
   * The review state's schedule after the piece is learned (SPEC-PIECE §2.10, SPEC-PRACTICE-LOOP §1.2 review): the next
   * spaced review run. `step` indexes MAINT_DAYS; a clean run moves it on, a run that breaks down brings the piece back
   * tomorrow one step lower.
   */
  maint?: { step: number; due: string; runs: number; /** Owner 2026-12-13: learned under the one-performance rule and not
   *  (yet) kept in the repertoire — no review run is offered until the learner taps "Keep it in my repertoire"
   *  (keepPiece). Absent on plans learned before: they keep their reviews. */ off?: boolean };
  /** The one practice loop's state (piece/bps.ts, piece/balanced.ts): every plan carries it (adopted on read). */
  bps?: BpsState;
  /** SPEC-REPERTOIRE-READING §5: the repertoire state derived from the log and cached; piece/repState.ts. */
  rep?: import('./repState').RepCache;
  /** SPEC-REPERTOIRE-READING §3.1 source 3 (P5): the piece's first reads. */
  reads?: PieceRead[];
  /** SPEC-STOPPED-TAKES: the last passages stopped after errors (piece bar indexes): a broken bar's clean takes in a row start again
   *  there (troubleOf). Never a take: nothing else reads it. */
  stops?: { at: string; from: number; to: number }[];
  /** AUDIT-UNIFY step 7: the profile's start prior, set when the piece was added (takes/piecePrior.ts). */
  prior?: import('../takes/piecePrior').PiecePrior;
  /** The share of the target the piece starts at without evidence (tempo/pieceTempo.ts pieceEntry); the scheduler's prior for every bar. */
  entry?: number;
  /** Owner 2026-12-13 (ornaments: two marks): fully learned — the first clean whole run at the target with every
   *  ornament played clean (the full score, exam-ready). "Learned" (`done`) never waits for it. SPEC-PIECE-TOUCH §3, §8:
   *  every layer the piece's level asks for — the ornaments and the touch items (`touch`). `v`: 1 = earned with the
   *  ornaments only (before the touch layer), 2 = every layer; `migrated`: granted at migration from the music stage. */
  full?: { at: string; tempo: number; v?: 1 | 2; migrated?: true };
  /** SPEC-PIECE-TOUCH §4: the piece's touch items at its level (touchLayer.ts touchItems): the line ids, the bars (piece
   *  indexes) and the level they were read at. Absent: no touch layer (one mark, or the ornaments only). */
  touch?: { lv: number | null; ids: string[]; bars: number[] };
}

/**
 * The classic coach's fields a plan stored before SPEC-PRACTICE-LOOP P5 may still carry (read once by the migration,
 * balanced.ts adoptBalanced, then dropped): the trouble memory seeds the estimates of a plan adopted fresh, the full runs
 * are logged on their takes (RepLog.full); everything else was the classic machine's session state.
 */
export interface LegacyPlanFields {
  cursor?: string;
  upsInRow?: number;
  repsOnCursor?: number;
  totalUps?: number;
  focus?: unknown;
  loop?: unknown;
  burst?: unknown;
  warm?: string[];
  trouble?: Record<number, Trouble>;
  troubleQueue?: number[];
  spot?: unknown;
  fullRuns?: string[];
}
export const LEGACY_PLAN_KEYS: readonly (keyof LegacyPlanFields)[] = ['cursor', 'upsInRow', 'repsOnCursor', 'totalUps', 'focus', 'loop', 'burst', 'warm', 'trouble', 'troubleQueue', 'spot', 'fullRuns'];
/** The classic coach's per-chunk fields a stored chunk may still carry (dropped on read). */
export const LEGACY_CHUNK_KEYS = ['recent', 'fails', 'downs', 'holds', 'cleans'] as const;

export type CoachEvent =
  /** The next take of the same bars is faster. */
  | { k: 'stepUp'; chunk: string; tempo: number; big?: boolean }
  /** The next take of the same bars is slower. */
  | { k: 'slower'; chunk: string; tempo: number }
  /** "Almost" (the one verdict): the same tempo again. */
  | { k: 'hold'; chunk: string; tempo: number }
  | { k: 'newChunk'; chunk: string }
  | { k: 'rotate'; chunk: string }
  | { k: 'rest' }
  /** Owner 2026-12-10: the next take is an announced challenge at ♩`tempo` (../challenge.ts). */
  | { k: 'challenge'; tempo: number; /** SPEC-PRACTICE-LOOP §3.6.4: a follow-up of a missed challenge (its number). */ follow?: number }
  /** The challenge take's outcome; `back`: the ask the next take returns to. */
  | { k: 'chalDone'; clean: boolean; tempo: number; back: number; /** A localized miss: the bars that broke (the next visit). */ spot?: [number, number] }
  /** SPEC-PRACTICE-LOOP §3.7: a take at the learner's own tempo; `back`: the coach's ask now. */
  | { k: 'own'; kind: 'fast' | 'slow'; clean: boolean; tempo: number; back: number; /** the coach's ask the own tempo was set over */ ask?: number; /** owner 2026-12-13: a clean own faster take — the next ask on the same bars starts from it (`back` ≥ tempo, capped at the target) */ reached?: boolean; /** the next take is on the same bars */ same?: boolean }
  /** A clean whole-piece run at ♩`tempo` ≥ the target (a challenge or the learner's own faster tempo included: owner
   *  2026-12-13, In May). Since the one-performance rule (owner 2026-12-13, LEARN_RUNS = 1) it always learns the piece:
   *  `first` is true and a `pieceDone` follows it. `again` is kept for the type only (no event carries it any more). */
  | { k: 'fullRun'; tempo: number; target: number; first: boolean; again?: boolean }
  /** Owner 2026-12-14 (never a bare not-yet): a whole continuous-run attempt at or above the target that was not clean —
   *  what was measured against what the run needs: `notes` the share of notes right (`acc`, floored, against `need`), `timing`
   *  (the notes held, the beat did not), `stop` (the run stopped or broke off; a learned run has none). */
  | { k: 'fullMiss'; tempo: number; target: number; why: 'notes' | 'timing' | 'stop'; acc: number; need: number }
  /** The piece learned (the one-performance rule): ♩`tempo` the run played, ♩`target` the piece's target (absent on an
   *  event made before 2026-12-13). */
  | { k: 'pieceDone'; tempo?: number; target?: number }
  /** Owner 2026-12-13: fully learned (PlanState.full) — ♩`tempo` the run played; `both`: the same run learned the piece. */
  | { k: 'pieceFull'; tempo: number; target: number; both?: boolean }
  /** Owner 2026-12-13: the next take opens the add-ornaments step on bars `from`–`to` (untimed first). */
  | { k: 'ornStep'; from: number; to: number }
  /** A review run: clean → the next review in `days`; not clean → tomorrow. */
  | { k: 'reviewRun'; clean: boolean; days: number }
  /** The next take is untimed (bars `from`–`to`): a timed take there was far under "almost" (`acc`). */
  | { k: 'spotFree'; from: number; to: number; acc: number }
  /** The untimed passes are through: the visit in time at `tempo`. */
  | { k: 'spotTimed'; tempo: number }
  /** SPEC-WARMUP §2.7: the session's warm-up take of a passage was clean — the visit goes on at its own ask, `tempo`. */
  | { k: 'warmDone'; tempo: number }
  /** A run of the surrounding bars `from`–`to` at `tempo`, a likely success, then back. */
  | { k: 'zoomOut'; from: number; to: number; tempo: number; /** F1 (owner 2026-12-12): the run is much slower than the passage just played clean — that passage (`prev`, its last ♩), the bars that set the run's tempo (`weak`, written bars) and whether the run is the whole piece. */ prev?: { from: number; to: number; tempo: number }; weak?: [number, number]; whole?: boolean; /** Owner 2026-12-13 (the Minuet: a run at ♩110 after ♩140 with no reason): the run is this session's declared warm-up (F6) — the tempo the next run goes back to. */ warmTo?: number }
  /** F3 (owner 2026-12-12): the last part just opened (or a plan already there, once): from here the whole piece rises to ♩`target`. Once a piece (BpsState.allOpenSaid). */
  | { k: 'allOpen'; target: number; /** The tempo of the whole-piece take that comes with the line (the next take is that run). */ tempo: number }
  /** Owner 2026-12-23: the next take is the bars `from`–`to` that broke in the run just played (their lead-in included), at ♩`tempo`. */
  | { k: 'fix'; from: number; to: number; tempo: number }
  /** Bars `from`–`to` rest for now (they open tomorrow's session, or come back after other work); next `nextFrom`–`nextTo`. */
  | { k: 'park'; from: number; to: number; nextFrom: number; nextTo: number };

/** An untimed take ('free': the loop's meet / untimed-first pass, SPEC-PRACTICE-LOOP §1.2). */
export type SpotStage = 'free';

export interface Task {
  chunk: string;
  kind: ChunkKind | 'trouble' | 'review';
  from: number;
  to: number;
  tempo: number;
  /** An untimed pass (no click). */
  spot?: SpotStage;
  /** The loop's take — its segment, why it was chosen, a zoom-out (around: the bars it widens). */
  bps?: { /** The step to this take is bigger than an ordinary one: the take before it was very clean. */ big?: true; seg: string; why: BpsWhy; zoom: boolean; ctx: boolean; around?: [number, number]; chal?: { base: number; follow?: number }; /** SPEC-PRACTICE-LOOP §5.3: every bar played is a copy of these bars (the originals), named once a session. */ copyOf?: [number, number]; /** SPEC-PRACTICE-LOOP P6: the §1.4 branch that decided it. */ branch?: import('../practice/loop').LoopBranch; /** SPEC-PRACTICE-LOOP §3.7: at the learner's own tempo (balanced.ts pieceOwnTask): the scheduler's ask and, faster, the self-announced challenge's episode. */ own?: { kind: 'fast' | 'slow'; ask: number; ep?: ChalEpisode }; /** F6 (owner 2026-12-12): the session's declared warm-up run — the tempo the next whole run goes back to. */ warmTo?: number; /** Owner 2026-12-13: asked from the learner's own clean tempo on these bars this session (♩). */ ownFrom?: number; /** Owner 2026-12-13: the add-ornaments step (bps.ts BpsTake.orn). */ orn?: true; /** Owner 2026-12-23: the bars that broke in the last run (bps.ts BpsTake.fix). */ fix?: true };
}

// ---------------------------------------------------------------- the verdict


export const CLEAN_ACC = VERDICT_PROFILES.take.clean;
/**
 * AUDIT-UNIFY §2: a piece rep on THE verdict (verdict/bar.ts, the bar of every module: clean at CLEAN_ACC, "almost" from 90 %
 * of the notes right with the time within the almost edge; stopping is a miss). Every piece screen and module reads this.
 */
export function repVerdict(res: Pick<RepResult, 'acc' | 'timingOk' | 'stopped' | 'timeSev'> & Partial<Pick<RepResult, 'errors'>>): Verdict {
  // (no measured severity: time in tolerance is 0, out of it a miss — past the almost edge)
  return verdictOf({ right: res.acc, ...(res.errors ? { errors: res.errors } : {}), worst: res.timeSev ?? (res.timingOk ? 0 : ALMOST_SEV + 1), stopped: !!res.stopped });
}
export const repClean = (res: Pick<RepResult, 'acc' | 'timingOk' | 'stopped' | 'timeSev'> & Partial<Pick<RepResult, 'errors'>>): boolean => repVerdict(res) === 'clean';

/**
 * THE learned run (owner 2026-12-14: one continuous run, clean at the piece profile's 95 %, whatever the level; the extra
 * "no wrong bar" guard is gone). A logged take is a learned run when it is clean by the one verdict (repVerdict) and
 * continuous: no stop, at most one restart. Both the coach (`plan.done`, learnedRun) and the repertoire (`rep.learned`,
 * repState.repStateOf) read this one predicate; a run at a tempo below the target credits a lower tier there, never `done`.
 */
export const runOk = (e: Pick<RepLog, 'clean' | 'stops' | 'restarts'>): boolean => e.clean && (e.stops ?? 0) === 0 && (e.restarts ?? 0) <= 1;
/** The run that learns the piece (`plan.done`): a learned run over bars 0..`end` in one take, at or above the target. */
export const learnedRun = (e: Pick<RepLog, 'clean' | 'stops' | 'restarts' | 'tempo'>, from: number, to: number, end: number, target: number): boolean =>
  runOk(e) && from <= 0 && to >= end && e.tempo >= target;
/** A clean multi-unit run with one base chunk under this accuracy is clean by the share, but not a performance run. */
export const WEAK_PART_ACC = 0.9;
/** SPEC-CLIMB-SYNC §9.2b: notes a beat when the plan does not know the piece's (PlanState.npb). */
const NPB_DEFAULT = 2;

/**
 * The musical floor of bars from..to (owner 2026-12-09, "In May" at ♩32): the lowest of their chunks' floors (a take over
 * a dense and a sparse passage may go as low as the dense one allows); the whole plan when no range is given. A plan with
 * no per-bar floors uses its piece-wide notes a beat. Replaces the raw ♩30 everywhere in the piece coach.
 */
export function floorOf(s: Pick<PlanState, 'target' | 'npb' | 'barFloor'>, at?: { from: number; to: number }): number {
  const f = s.barFloor;
  if (!f?.length) return musicalFloor(s.target, 1 / (s.npb ?? NPB_DEFAULT));
  let m = Infinity;
  const lo = at ? Math.max(0, at.from) : 0;
  const hi = at ? Math.min(f.length - 1, at.to) : f.length - 1;
  for (let b = lo; b <= hi; b++) m = Math.min(m, f[b]);
  return Number.isFinite(m) ? Math.min(m, s.target) : musicalFloor(s.target, 1 / (s.npb ?? NPB_DEFAULT));
}
/** Per bar, the floor of the passage it sits in (each piece of `parts` — the base chunks — its own note value). Pure. */
export function barFloors(p: Piece, parts: readonly { from: number; to: number }[], target: number): number[] {
  const out = new Array<number>(p.bars.length).fill(0);
  for (const c of parts) {
    const fl = musicalFloor(target, passageNoteValue(p.notes.filter((n) => n.bar >= c.from && n.bar <= c.to).map((n) => n.start)));
    for (let b = c.from; b <= c.to && b < out.length; b++) out[b] = fl;
  }
  // bars outside every part (none in a plan): the lowest floor found
  const lo = Math.min(...out.filter((x) => x > 0), target);
  return out.map((x) => (x > 0 ? x : lo));
}
/**
 * A plan on a new target (owner 2026-12-09: "In May" stored at the converter's ♩60). Every tempo the plan keeps in ♩
 * (chunk tempos and bests, the log) stays what was played; the scheduler's estimates, kept as shares of the target, are
 * moved so they still mean the same ♩; the floors are recomputed on read (withFloors); the full runs at the old target do
 * not count toward the new one (fullRunsOf counts runs at the target only). Owner 2026-12-22 (Clementi at ♩113, the target
 * ♩156 → ♩120): the logged shares of the target (RepLog.u, the repertoire cache's u) are moved too, so the past runs are
 * re-read against the new target (rule B credit) with no replay. A learned (done) plan keeps its learned status, its
 * ornament mark and its review schedule; it only reads against the new target. Pure.
 */
export function retarget(s: PlanState, target: number): PlanState {
  if (!(target > 0) || !(s.target > 0) || target === s.target) return s;
  const d = Math.log(s.target / target);
  const k = s.target / target;
  const share = (u: number) => Math.round(u * k * 1000) / 1000;
  const out: PlanState = { ...s, target, chunks: s.chunks.map((c) => ({ ...c })), log: s.log.map((e) => (e.u === undefined ? e : { ...e, u: share(e.u) })) };
  if (s.rep) {
    const rep = { ...s.rep };
    if (rep.learned) rep.learned = { ...rep.learned, u: share(rep.learned.u) };
    if (rep.sections) rep.sections = Object.fromEntries(Object.entries(rep.sections).map(([key, v]) => [key, { ...v, u: share(v.u) }]));
    out.rep = rep;
  }
  delete out.barFloor;
  if (s.bps) {
    const shift = (x: number) => (Number.isFinite(x) ? x + d : x);
    out.bps = {
      ...s.bps,
      target,
      est: s.bps.est.map((e) => ({ ...e, mu: e.mu + d, iso: shift(e.iso), ctxBest: shift(e.ctxBest) })),
      cold: Object.fromEntries(Object.entries(s.bps.cold).map(([k, v]) => [k, { ...v, u: v.u + d }])),
    };
    delete out.bps.floor;
  }
  return out;
}

/** A plan with its per-bar floors (stored plans gain them on read; a plan that has them is returned as it is). Pure. */
export function withFloors(s: PlanState, p: Piece): PlanState {
  if (s.barFloor?.length === p.bars.length) return s;
  const parts = s.order.map((id) => s.chunks.find((c) => c.id === id)).filter((c): c is Chunk => !!c);
  const barFloor = barFloors(p, parts.length ? parts : [{ from: 0, to: p.bars.length - 1 }], s.target);
  // a working tempo under its passage's new floor is lifted to it (a plan stored at ♩32 on a ♩120-floor passage)
  const out: PlanState = { ...s, barFloor };
  out.chunks = s.chunks.map((c) => (c.status !== 'done' && c.tempo < floorOf(out, c) ? { ...c, tempo: floorOf(out, c) } : c));
  return out;
}
// ---------------------------------------------------------------- segmentation

/** Per-bar difficulty at the target tempo: notes per second, chord size, leaps, both hands. */
export function barDifficulty(p: Piece, target: number): number[] {
  // SPEC-CHART-PLAYER §1.6: a chart's own a priori difficulty (attacks, changes, jumps a second), on the same scale
  if (p.layout === 'chart') return chartBarDifficulty(p, target);
  return p.bars.map((b, i) => {
    const ns = p.notes.filter((n) => n.bar === i);
    if (!ns.length) return 0;
    const sec = (b.beats * 60) / target;
    const onsets = new Set(ns.map((n) => Math.round(n.start * 48))).size;
    const chord = ns.length / Math.max(1, onsets);
    const byHand = (h: 'R' | 'L') => ns.filter((n) => n.hand === h).sort((a, c) => a.start - c.start);
    let leaps = 0;
    for (const h of ['R', 'L'] as const) {
      const xs = byHand(h);
      for (let k = 1; k < xs.length; k++) if (Math.abs(xs[k].midi - xs[k - 1].midi) > 7) leaps++;
    }
    const hands = byHand('R').length && byHand('L').length ? 1.25 : 1;
    return (onsets / sec) * (1 + 0.15 * (chord - 1)) * hands + 0.3 * leaps;
  });
}

/** Chunks: up to `size` bars, cut at section boundaries; the hardest bars become their own spot chunk. */
export function segment(p: Piece, target: number, size = 4): { from: number; to: number; spot: boolean }[] {
  const d = barDifficulty(p, target);
  const sorted = [...d].filter((x) => x > 0).sort((a, b) => a - b);
  const med = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const hard = (i: number) => med > 0 && d[i] > 1.7 * med && d[i] - med > 1;
  const out: { from: number; to: number; spot: boolean }[] = [];
  let from = 0;
  for (let i = 0; i < p.bars.length; i++) {
    const len = i - from + 1;
    const nextBoundary = i + 1 < p.bars.length && p.bars[i + 1].boundary;
    if (hard(i) && !(len === 1 && i === from)) {
      // close the chunk before the hard bar, then the hard bar (+ a hard neighbour) as a spot
      if (i > from) out.push({ from, to: i - 1, spot: false });
      const end = i + 1 < p.bars.length && hard(i + 1) ? i + 1 : i;
      out.push({ from: i, to: end, spot: true });
      from = end + 1;
      i = end;
      continue;
    }
    if (hard(i)) {
      const end = i + 1 < p.bars.length && hard(i + 1) ? i + 1 : i;
      out.push({ from: i, to: end, spot: true });
      from = end + 1;
      i = end;
      continue;
    }
    if (len >= size || (nextBoundary && len >= 2) || i === p.bars.length - 1) {
      out.push({ from, to: i, spot: false });
      from = i + 1;
    }
  }
  // fold a dangling 1-bar chunk into its neighbour (spots stay)
  const merged: typeof out = [];
  for (const c of out) {
    const prev = merged[merged.length - 1];
    if (prev && !c.spot && !prev.spot && c.to - c.from === 0 && prev.to - prev.from + 1 < size + 1) prev.to = c.to;
    else merged.push({ ...c });
  }
  return merged;
}

// ---------------------------------------------------------------- the plan

/**
 * The plan's shape before the loop runs it (the units — segment —, the musical floors, the piece's notes a beat, its
 * sections and phrase ends; no scheduler state yet): what initPlan adopts, and the shape of a plan stored before the loop
 * (the migration's input). Pure.
 */
export function planSeed(p: Piece, o: CoachOpts, day: string): PlanState {
  const segs = segment(p, o.target, o.chunkBars ?? 4);
  const beats = p.bars.reduce((a, b) => a + b.beats, 0);
  const onsets = new Set(p.notes.map((n) => `${n.bar}:${Math.round(n.start * 48)}`)).size;
  // SPEC-CHART-PLAYER §1.1 step 6: a chart with no expected notes (a free part) has its stage's line density
  const npb = beats > 0 && onsets > 0 ? Math.round((onsets / beats) * 100) / 100 : p.chart?.npb;
  const barFloor = barFloors(p, segs, o.target);
  // the tempo engine's piece entry (tempo/pieceTempo.ts): the sub-area level's share (`startPct`, the profile prior) over the
  // piece's complexity, in the density frame; evidence (a clean free pass) replaces it later (stages.ts freeStartBpm)
  const entry = pieceEntry({ target: o.target, floor: barFloor.length ? Math.min(...barFloor) : 0, level: o.startPct, complexity: pieceComplexity(p) }).share;
  const chunks: Chunk[] = segs.map((s, i) => ({
    id: `c${i}`,
    kind: s.spot ? 'spot' : 'chunk',
    from: s.from,
    to: s.to,
    tempo: s.spot ? pieceSlowStartBpm(o.target, floorOf({ target: o.target, barFloor }, s)) : pieceStartBpm(o.target, floorOf({ target: o.target, barFloor }, s), null, false, entry),
    status: 'locked',
    best: 0,
  }));
  const order = chunks.map((c) => c.id);
  if (o.backward) order.reverse();
  chunks.find((c) => c.id === order[0])!.status = 'open';
  const sections = sectionStarts(p);
  const ends = phraseEnds(p);
  return { target: o.target, backward: !!o.backward, chunks, order, day, done: false, log: [], entry, ...(npb ? { npb } : {}), barFloor, ...(sections.length > 1 ? { sections } : {}), ...(ends.length ? { phraseEnds: ends } : {}) };
}
/**
 * A new plan, on the one loop from its first take (SPEC-PRACTICE-LOOP P5): its seed (planSeed), then the scheduler's state
 * (balanced.ts adoptBalanced; backward chaining: the piece mirrored). `item`: the learner-rate element prefix (e.g.
 * `piece:<id>`).
 */
export function initPlan(p: Piece, o: CoachOpts, day: string, item = 'piece'): PlanState {
  return adoptBalanced(planSeed(p, o, day), p, item);
}

/** A slur longer than this many bars is a legato mark over a passage, not a phrase. */
export const PHRASE_MAX = 8;
/** The score's phrase ends: the last bar of each slur (PHRASE_MAX bars at most), sorted; none when the score has no slurs. */
export function phraseEnds(p: Piece): number[] {
  const span = new Map<number, [number, number]>();
  for (const n of p.notes) {
    if (n.slur === undefined) continue;
    const x = span.get(n.slur);
    span.set(n.slur, x ? [Math.min(x[0], n.bar), Math.max(x[1], n.bar)] : [n.bar, n.bar]);
  }
  const ends = new Set<number>();
  for (const [a, b] of span.values()) if (b - a < PHRASE_MAX) ends.add(b);
  return [...ends].sort((a, b) => a - b);
}

/** The score's section starts (bar indexes, the first bar included): the boundaries the chunks are cut at. */
export const sectionStarts = (p: Piece): number[] => p.bars.flatMap((b, i) => (i === 0 || b.boundary ? [i] : []));

const clone = (s: PlanState): PlanState => ({ ...s, chunks: s.chunks.map((c) => ({ ...c })), order: [...s.order], log: [...s.log] });

/**
 * The trouble memory (SPEC-PRACTICE-LOOP P5, no two layers): derived from the log — the source of truth: a missed take's worst bar, every bar with 2+ wrong notes and every bar
 * the player stopped in failed (its written bar's record), a clean take passes every bar it covered; a missed challenge or an own-tempo take that gave no evidence is
 * no miss. The stored `trouble` of a plan from before the scheduler was read once, at adoption (its estimates). Pure.
 */
export function troubleOf(s: PlanState): Record<number, Trouble> {
  const wb = (b: number) => writtenBar(s.bps, b);
  const out: Record<number, Trouble> = {};
  const span = (x: RepLog): [number, number] | null => {
    if (x.from !== undefined && x.to !== undefined) return [x.from, x.to];
    const c = s.chunks.find((k) => k.id === x.chunk);
    return c ? [c.from, c.to] : null;
  };
  // (a stopped take over a broken bar starts its count of clean takes again; no miss, no new break)
  const stops = [...(s.stops ?? [])].sort((a, b) => (a.at < b.at ? -1 : 1));
  const stopsTo = (at: string | null) => {
    while (stops.length && (at === null || stops[0].at < at)) {
      const q = stops.shift()!;
      for (let b = q.from; b <= q.to; b++) if (out[wb(b)] && stillOpen(out[wb(b)])) out[wb(b)].clean = 0;
    }
  };
  for (const x of s.log) {
    stopsTo(x.at);
    if ((x.chal && !x.clean) || x.own === 'slow' || (x.own && !x.clean)) continue;
    const day = x.at.slice(0, 10);
    const fail = new Set<number>();
    if (!x.clean) {
      for (const b of brokenIn(x)) fail.add(wb(b));
    }
    for (const b of fail) {
      const t = (out[b] ??= { fails: 0, clean: 0, days: [], open: 0 });
      t.fails++;
      t.open = (stillOpen(t) ? (t.open ?? 0) : 0) + 1;
      t.clean = 0;
      if (!t.days.includes(day)) t.days = [...t.days, day].slice(-10);
    }
    const sp = x.clean ? span(x) : null;
    if (sp) {
      const passed = new Set<number>();
      for (let b = sp[0]; b <= sp[1]; b++) passed.add(wb(b));
      for (const b of passed) if (out[b]) out[b].clean++;
    }
  }
  stopsTo(null);
  return out;
}
/** The bars a missed take broke on (piece indexes): its worst bar, those with 2+ wrong notes, those the player stopped in. */
export function brokenIn(x: Pick<RepLog, 'bar' | 'be' | 'sb'>): number[] {
  const out = new Set<number>(x.sb ?? []);
  if (x.bar !== null && x.bar !== undefined) out.add(x.bar);
  for (const [b, e] of Object.entries(x.be ?? {})) if (e >= 2) out.add(Number(b));
  return [...out].sort((a, b) => a - b);
}
/** Clean takes in a row over a broken bar that close it: one after a single break, two once it broke again (owner 2026-12-23). */
export const FIX_ONCE = 1;
export const FIX_AGAIN = 2;
export const fixNeed = (breaks: number): number => (breaks >= 2 ? FIX_AGAIN : FIX_ONCE);
const stillOpen = (t: Pick<Trouble, 'open' | 'clean'>): boolean => (t.open ?? 0) > 0 && t.clean < fixNeed(t.open ?? 0);
/** The written bars still broken and how often (breaks since they were last closed): what the scheduler works on after a
 *  missed run (balanced.ts), one trouble memory for the coach, the summary and the scheduler. */
export function openBreaks(s: PlanState): Record<number, number> {
  return Object.fromEntries(Object.entries(troubleOf(s)).filter(([, t]) => stillOpen(t)).map(([b, t]) => [Number(b), t.open ?? 0]));
}
/** Bars that failed on at least two different days and are not yet clean three times since — worst first. */
export function troubleBars(s: PlanState): number[] {
  const c = s.bps?.canon;
  const out = Object.entries(troubleOf(s))
    .filter(([, t]) => t.days.length >= 2 && t.clean < 3)
    .sort((a, b) => b[1].fails - b[1].clean - (a[1].fails - a[1].clean))
    .map(([k]) => (c ? writtenBar(s.bps, Number(k)) : Number(k)));
  // a written bar once (a later pass of it is the same bar)
  return out.filter((b, i) => out.indexOf(b) === i);
}
// ---------------------------------------------------------------- maintenance (SPEC-PIECE §2.10)

/** Days between review runs of a learned piece: 1, 3, 7, 14, then longer (the last gap repeats). */
export const MAINT_DAYS = [1, 3, 7, 14, 30, 60, 90];
const addDay = (day: string, n: number) => {
  const [y, m, d] = day.split('-').map(Number);
  if (!y || !m || !d) return day; // not a calendar day (tests use 'd1', 'd2' …)
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
};
/** The maintenance state of a done plan (a plan finished before maintenance existed starts at step 0). */
export function maintOf(s: PlanState): NonNullable<PlanState['maint']> | null {
  if (!s.done) return null;
  if (s.maint) return s.maint;
  const lastRun = fullRunsOf(s).pop() ?? s.day;
  return { step: 0, due: addDay(lastRun, MAINT_DAYS[0]), runs: 0 };
}
/** A learned piece whose review run is due on `day` (never one left out of the repertoire: `maint.off`). */
export const reviewDue = (s: PlanState, day: string): boolean => {
  const m = maintOf(s);
  return !!m && !m.off && m.due <= day;
};
/** Owner 2026-12-13: the first review of a piece kept in the repertoire after the one-performance rule — light, a week on. */
export const KEEP_FIRST_DAYS = 7;
/**
 * Owner 2026-12-13 ("keep it in my repertoire", the what-next panel's quiet link): a learned piece joins the light
 * maintenance list — one cold review run of the whole piece offered a week on, then spaced (MAINT_DAYS). It is never a
 * gate: a review run that breaks only brings the next review closer; the piece stays learned. Not learned, or already
 * kept: the plan as it is. Pure.
 */
export function keepPiece(st: PlanState, day: string): PlanState {
  const m = maintOf(st);
  if (!st.done || !m || !m.off) return st;
  return { ...st, maint: { step: Math.min(2, MAINT_DAYS.length - 1), due: addDay(day, KEEP_FIRST_DAYS), runs: m.runs } };
}
/** A learned piece kept in the repertoire (its review runs are offered): every piece learned before 2026-12-13 too. */
export const keptInRepertoire = (s: PlanState): boolean => !!maintOf(s) && !maintOf(s)!.off;


/** Clean whole-piece runs at or above the target that learn a piece (owner 2026-12-13: one, as an exam passes a piece on
 *  one performance; it was 2, in two sessions, plus a 120 % first-take exception). */
export const LEARN_RUNS = 1;

/** The days with a clean full run at the target (SPEC-PRACTICE-LOOP P5: derived from the log — the takes that held the
 *  whole-run check, RepLog.full — never stored; runs at an earlier, different target do not count). Sorted. */
export function fullRunsOf(s: Pick<PlanState, 'log' | 'target'>): string[] {
  const days = new Set<string>();
  for (const x of s.log) if (x.full && x.tempo >= s.target) days.add(x.full);
  return [...days].sort();
}

/**
 * Owner 2026-12-14 (one definition of a learned run): the log is the evidence. A not-yet-learned plan whose log holds a whole,
 * continuous, clean take at or above the target that carries no whole-run mark (the take was logged under the stricter
 * "no wrong bar" guard) gets the mark (RepLog.full, its local day) now. A learned plan, a plan off the loop and a plan with
 * no such take are returned as they are. Pure.
 */
export function withWholeRuns(st: PlanState): PlanState {
  if (st.done || !st.bps || !st.chunks.length) return st;
  const end = lastBar(st);
  let changed = false;
  const log = st.log.map((x) => {
    if (x.full) return x;
    const c = x.from === undefined || x.to === undefined ? st.chunks.find((k) => k.id === x.chunk) : null;
    const from = x.from ?? c?.from;
    const to = x.to ?? c?.to;
    if (from === undefined || to === undefined || !learnedRun(x, from, to, end, st.target)) return x;
    changed = true;
    return { ...x, full: localDayOf(x.at) };
  });
  return changed ? { ...st, log } : st;
}

/**
 * Owner 2026-12-13 (the one-performance rule) for a plan stored before it: a plan that already holds a clean whole run
 * at the target (RepLog.full, the old rule's first of two) but is not learned is learned now — the rule changed, the
 * evidence did not. Returns the learned plan and the `pieceDone` event (the screen's one-time celebration), or the plan
 * as it is with no event. A learned plan, a plan with no such run and a plan off the loop are left alone. Pure.
 */
export function promoteLearned(st0: PlanState): { state: PlanState; events: CoachEvent[] } {
  const pf = promoteFull(withWholeRuns(st0));
  const st = pf.state;
  if (st.done || !st.bps || fullRunsOf(st).length < LEARN_RUNS) return pf;
  const run = [...st.log].reverse().find((x) => x.full && x.tempo >= st.target);
  const s = clone(st);
  s.done = true;
  s.maint = { step: 0, due: addDay(run?.full ?? s.day, MAINT_DAYS[0]), runs: 0, off: true };
  return { state: s, events: [...pf.events.map((e) => (e.k === 'pieceFull' ? { ...e, both: true } : e)), { k: 'pieceDone', tempo: run?.tempo ?? s.target, target: s.target }] };
}

/**
 * Owner 2026-12-13 (ornaments: two marks): the log is the source of truth — a plan whose log holds a clean whole run at the
 * target with every ornament clean (RepLog.ornOk) but no "fully learned" mark (a copy saved before it, a
 * merge) gets the mark from that run, with its `pieceFull` event (the screen's one-time celebration). Pure.
 */
export function promoteFull(st: PlanState): { state: PlanState; events: CoachEvent[] } {
  if (st.full || !st.bps || !layersOf(st).length || !st.chunks.length) return { state: st, events: [] };
  const end = lastBar(st);
  // (SPEC-PIECE-TOUCH §8: every open layer on the same run — its ornaments clean, its touch passed: RepLog.tOk)
  const run = st.log.find((x) => (!hasOrn(st) || x.ornOk) && (!hasTouch(st) || x.tOk === true) && x.from === 0 && x.to !== undefined && learnedRun(x, 0, x.to, end, st.target));
  if (!run) return { state: st, events: [] };
  const s = clone(st);
  s.full = { at: run.at, tempo: run.tempo, v: 2 };
  if (s.bps?.orn?.only) {
    const { only: _off, ...o } = s.bps.orn;
    s.bps = { ...s.bps, orn: o };
  }
  return { state: s, events: [{ k: 'pieceFull', tempo: run.tempo, target: s.target }] };
}

// ---------------------------------------------------------------- the entry points (the one loop)

/**
 * A new session. The scheduler's new day: forgetting, the day opens on the highest-need segment, the learner's `pace`
 * (learnerRate) and the session's length. A learned piece (the review state) moves only on its spaced day. A plan without
 * the scheduler's state (never adopted on read: balanced.ts adoptBalanced) only takes the day.
 */
export function startDay(st: PlanState, day: string, o: { pace?: number; sessionSec?: number; now?: Date } = {}): PlanState {
  if (!st.bps) return st.day === day ? st : { ...st, day };
  if (!st.done && o.now) {
    // owner 2026-12-09 (sessions, not days; measure/sessionsAdapter): a new session starts when the piece's last take is
    // ≥ 2 h back (isCold), on the same day too; midnight crossed inside a session only rolls the day. A session that has
    // played nothing yet goes on (opening the screen twice is not two sessions).
    const lastAt = st.log[st.log.length - 1]?.at;
    const played = Object.keys(st.bps.sess.visitsToday).length > 0;
    const fresh = lastAt ? isCold(o.now.getTime(), lastAt) && (played || st.day !== day) : st.day !== day;
    if (!fresh && st.day === day) return st;
    const s = clone(st);
    s.day = day;
    balancedDay(s, day, { ...o, roll: !fresh });
    return s;
  }
  if (st.day === day) return st;
  // the review state (SPEC-PRACTICE-LOOP §1.2): a learned piece moves on its spaced day only — a session of the scheduler
  // (forgetting) with one review run of the whole piece
  if (st.done && !reviewDue(st, day)) return st;
  const s = clone(st);
  s.day = day;
  if (st.done) s.maint = maintOf(st)!;
  balancedDay(s, day, o);
  return s;
}

/** The last bar of the piece (piece index). */
const lastBar = (s: PlanState) => Math.max(...s.chunks.filter((c) => c.kind === 'chunk' || c.kind === 'spot').map((c) => c.to));

/** What to play next: the loop's take; a learned piece's review run on its spaced day (N6); null when nothing is due. */
export function nextTask(s: PlanState): Task | null {
  if (!s.bps) return null;
  if (s.done) {
    // owner 2026-12-13: a learned piece whose learner asked to add the ornaments — the step, then the whole run with them
    if (s.bps.orn?.only && !s.full) return balancedTask(s);
    if (!reviewDue(s, s.day)) return null;
    const end = lastBar(s);
    const whole = s.chunks.find((x) => x.kind === 'join' && x.from === 0 && x.to === end) ?? s.chunks[0];
    return { chunk: whole.id, kind: 'review', from: 0, to: end, tempo: s.target, bps: { seg: 'review', why: 'review' as const, zoom: true, ctx: true, branch: 'N6' as const } };
  }
  return balancedTask(s);
}

/** A clean take's weakest base chunk under WEAK_PART_ACC (by the take's per-bar counts): clean by the share, not a
 *  performance run. */
function weakPart(s: PlanState, task: Pick<Task, 'from' | 'to'>, res: RepResult): boolean {
  if (!res.barErrors || !res.barNotes) return false;
  const base = s.order.map((id) => s.chunks.find((c) => c.id === id)).filter((c): c is Chunk => !!c && c.to >= task.from && c.from <= task.to);
  if (base.length < 2) return false;
  return base.some((c) => {
    let notes = 0;
    let errors = 0;
    for (let b = Math.max(c.from, task.from); b <= Math.min(c.to, task.to); b++) {
      notes += res.barNotes![b] ?? 0;
      errors += res.barErrors![b] ?? 0;
    }
    return notes > 0 && 1 - errors / notes < WEAK_PART_ACC;
  });
}

/**
 * One take: logged (the source of truth), then the loop's evidence and its next move (balanced.ts balancedRep); a review
 * run moves the review schedule. The whole-run check — a clean run of the whole piece at or above the target (a clean
 * challenge or own faster run too: owner 2026-12-13, In May), no part under WEAK_PART_ACC, the music gate (`gate.fullRun`)
 * passed — is logged on the take (RepLog.full); one such run learns the piece (the review state; owner 2026-12-13, the
 * one-performance rule: LEARN_RUNS).
 */
export function recordRep(st: PlanState, task: Task, res: RepResult, now: Date, gate?: { fullRun?: boolean }): { state: PlanState; events: CoachEvent[] } {
  const s = clone(st);
  const ev: CoachEvent[] = [];
  const clean = (res.verdict ?? repVerdict(res)) === 'clean';
  // (2026-12-08: the wrong notes per bar too, whenever the take knew them — §5 Q8)
  const be = res.barErrors ? Object.fromEntries(Object.entries(res.barErrors).filter(([, n]) => n > 0)) : null;
  // SPEC-REPERTOIRE-READING §5: the span, cold (the first take of the piece in a session: ≥ COLD_GAP_H after its last,
  // owner 2026-12-09), stops and u
  const prevAt = s.log[s.log.length - 1]?.at;
  const cold = coldSince(prevAt, now.getTime());
  // owner 2026-12-10: a missed challenge take costs nothing (its log entry says so)
  const chal = !!task.bps?.chal;
  // SPEC-PRACTICE-LOOP §3.7: a take at the learner's own tempo
  const own = task.bps?.own;
  // §2.8: continuity as measured (stops, restarts, recovery); a flexible run's u from its reached tempo (the median local
  // tempo, never above the task's)
  const cont = res.continuity;
  const stops = Math.max(res.stopped ? 1 : 0, cont?.stops ?? 0);
  const runBpm = res.reachedBpm && res.reachedBpm > 0 ? Math.min(task.tempo, res.reachedBpm) : task.tempo;
  const end = lastBar(s);
  // the whole-run check (logged on the take: fullRunsOf derives the full runs from it)
  // (owner 2026-12-13, In May: a clean challenge at ♩96 and a clean own run at ♩112, target ♩96, counted for nothing —
  //  a clean take is evidence at the tempo played, whoever chose the tempo)
  // (owner 2026-12-14: no wrong-bar guard — one continuous run clean at 95 % learns it; learnedRun is the one predicate)
  const wholeRun = learnedRun({ clean, stops, restarts: cont?.restarts, tempo: task.tempo }, task.from, task.to, end, s.target);
  const atTarget = task.kind !== 'review' && !!s.bps && !s.done && wholeRun && gate?.fullRun !== false && !weakPart(s, task, res);
  const runsBefore = fullRunsOf(s);
  const full = atTarget && !runsBefore.includes(s.day);
  // owner 2026-12-13 (ornaments: two marks): the add-ornaments step's take is clean only with every ornament of its bars
  // clean; fully learned is the first clean whole run at the target with every ornament clean (learned or not yet)
  const ornTask = !!task.bps?.orn;
  const ornOk = allOrnamentsClean(res.orn);
  // SPEC-PIECE-TOUCH §3: fully learned is every open layer at once — the ornaments (when the piece has signs) and the touch
  // items of its level (when it has them; a MIDI run only: on the microphone the touch is never graded)
  const layersOk = (!hasOrn(s) || (!!res.orn?.length && ornOk)) && (!hasTouch(s) || res.tOk === true);
  const fullNow = !s.full && (hasOrn(s) || hasTouch(s)) && layersOk && !!s.bps && wholeRun && gate?.fullRun !== false && !weakPart(s, task, res);
  // the add-a-layer step's take: clean only with its layers clean (its ornaments, its touch)
  const stepOk = (res.orn?.length ? ornOk : true) && res.tOk !== false;
  s.log = [...s.log, { at: now.toISOString(), chunk: task.chunk, tempo: task.tempo, acc: Math.round(res.acc * 1000) / 1000, clean, bar: res.errorBar ?? null, ...(be ? { be } : {}), ...(!clean && res.stopBars?.length ? { sb: [...res.stopBars] } : {}), from: task.from, to: task.to, cold, stops, ...(cont?.restarts ? { restarts: cont.restarts } : {}), ...(cont?.rec !== null && cont?.rec !== undefined ? { rec: cont.rec } : {}), u: Math.round((runBpm / (s.target || task.tempo || 1)) * 1000) / 1000, ...(chal ? { chal: true } : {}), ...(own ? { own: own.kind } : {}), ...(full ? { full: s.day } : {}), ...(ornTask ? { orn: true } : {}), ...(res.orn?.length && ornOk ? { ornOk: true } : {}), ...(res.tOk !== undefined ? { tOk: res.tOk } : {}), ...(res.tf?.length && task.from === 0 && task.to === end ? { tf: res.tf } : {}), ...(res.chart?.cf && Object.keys(res.chart.cf).length ? { cf: res.chart.cf } : {}), ...(res.chart?.key !== undefined ? { key: res.chart.key } : {}), ...(res.chart?.step ? { step: res.chart.step } : {}), ...(res.chart?.seed !== undefined ? { seed: res.chart.seed } : {}) }].slice(-2000);
  if (!s.bps) return { state: s, events: ev };
  // §3 stage 7: a whole run at the target graded for touch sets the bars the add-a-layer step visits (its failed lines' bars)
  if (hasTouch(s) && res.tOk !== undefined && task.from === 0 && task.to === end && task.tempo >= s.target) touchBarsOf(s, res.tOk ? [] : res.tf ?? []);
  if (task.kind === 'review') {
    // the review state's run (SPEC-PRACTICE-LOOP §1.2): the schedule moves; its evidence lands in the one scheduler state
    const m = maintOf(s) ?? { step: 0, due: s.day, runs: 0 };
    const step = clean ? Math.min(MAINT_DAYS.length - 1, m.step + 1) : Math.max(0, m.step - 1);
    const days = clean ? MAINT_DAYS[step] : 1;
    s.maint = { step, due: addDay(s.day, days), runs: m.runs + 1 };
    balancedReview(s, task, res, clean);
    ev.push({ k: 'reviewRun', clean, days });
    // (a review run with every ornament clean is the full score too)
    if (fullNow) fullOf(s, task, now, ev, false);
    return { state: s, events: ev };
  }
  if (s.done) {
    // a learned piece adding a layer: the step's visits, then the whole run with every layer (fully learned)
    if (ornTask && s.bps.orn?.only) balancedRep(s, task, res, clean && stepOk, ev);
    // (any clean whole run at the target with every ornament clean is the full score, whatever asked for it)
    if (fullNow) fullOf(s, task, now, ev, false);
    return { state: s, events: ev };
  }
  balancedRep(s, task, res, ornTask ? clean && stepOk : clean, ev);
  // owner 2026-12-14: a whole run at or above the target that does not learn the piece says why, measured against needed
  if (!wholeRun && !chal && task.from === 0 && task.to === end && task.tempo >= s.target) {
    const why = stops > 0 || res.stopped ? 'stop' : res.acc < CLEAN_ACC - 1e-9 ? 'notes' : 'timing';
    ev.push({ k: 'fullMiss', tempo: task.tempo, target: s.target, why, acc: why === 'notes' ? Math.min(Math.floor(res.acc * 100 + 1e-9), Math.round(CLEAN_ACC * 100) - 1) : Math.floor(res.acc * 100 + 1e-9), need: Math.round(CLEAN_ACC * 100) });
  }
  // owner 2026-12-13 (the one-performance rule, as music exams judge a piece): ONE clean whole-piece run at or above the
  // target learns the piece — one continuous take of bars 0..last (never sections stitched together), whoever set the
  // tempo. It replaces "two clean runs at the target in two sessions" and the 120 % first-take exception. From here the
  // piece is in the review state: nextTask offers its review run at the target only, so nothing climbs above it.
  if (atTarget) {
    ev.push({ k: 'fullRun', tempo: task.tempo, target: s.target, first: runsBefore.length === 0 });
    if (fullRunsOf(s).length >= LEARN_RUNS) {
      s.done = true;
      // (no review run until the learner keeps it in the repertoire: keepPiece)
      s.maint = { step: 0, due: addDay(s.day, MAINT_DAYS[0]), runs: 0, off: true };
      ev.push({ k: 'pieceDone', tempo: task.tempo, target: s.target });
    }
  }
  if (fullNow) fullOf(s, task, now, ev, s.done && ev.some((e) => e.k === 'pieceDone'));
  // fatigue: the last 9 takes in 3 blocks, each block worse than the one before → suggest a break
  const last9 = s.log.filter((x) => !x.chal).slice(-9);
  if (last9.length === 9) {
    const blk = [0, 3, 6].map((k) => last9.slice(k, k + 3).reduce((a, x) => a + x.acc, 0) / 3);
    if (blk[0] > blk[1] + 0.02 && blk[1] > blk[2] + 0.02) ev.push({ k: 'rest' });
  }
  return { state: s, events: ev };
}

/** Fully learned (owner 2026-12-13): the mark, its event, and the add-a-layer step off (mutates `s`, a clone). */
function fullOf(s: PlanState, task: Task, now: Date, ev: CoachEvent[], both: boolean): void {
  s.full = { at: now.toISOString(), tempo: task.tempo, v: 2 };
  if (s.bps?.orn?.only) {
    const { only: _off, ...o } = s.bps.orn;
    s.bps = { ...s.bps, orn: o };
  }
  ev.push({ k: 'pieceFull', tempo: task.tempo, target: s.target, ...(both ? { both: true } : {}) });
}

/** The piece has ornament signs (the scheduler's ornament bars). */
export const hasOrn = (st: Pick<PlanState, 'bps'>): boolean => !!st.bps?.orn?.bars.length;
/** SPEC-PIECE-TOUCH §4: the piece has touch items at its level (PlanState.touch). */
export const hasTouch = (st: Pick<PlanState, 'touch'>): boolean => !!st.touch?.bars.length;
/** The layers the second mark asks for: the ornaments and the touch, each when the piece has it. */
export type Layer = 'orn' | 'touch';
export const layersOf = (st: Pick<PlanState, 'bps' | 'touch'>): Layer[] => [...(hasOrn(st) ? (['orn'] as const) : []), ...(hasTouch(st) ? (['touch'] as const) : [])];

/**
 * Owner 2026-12-13 ("add the ornaments" on a learned piece), SPEC-PIECE-TOUCH §3 (one step for every layer): the learned
 * plan serves the add-a-layer step — the ornament spans still to add and the bars whose touch failed in the last whole run
 * at the target (BpsState.orn.tb), then the whole run with every layer at the target, until fully learned. `layer`: the
 * layer the learner asked for (both open: one step serves both — one whole run with both clean earns the mark). A plan
 * not learned, already fully learned or without that layer is returned as it is. Pure.
 */
export function addLayer(st: PlanState, layer: Layer): PlanState {
  if (!st.done || st.full || !st.bps || !layersOf(st).includes(layer) || st.bps.orn?.only) return st;
  return { ...st, bps: { ...st.bps, orn: { ...(st.bps.orn ?? { bars: [], at: {} }), only: true }, sess: { ...st.bps.sess, visit: null, queue: [] } } };
}
/** The piece has a layer for the second mark and is not fully learned yet (the second mark is still open). */
export const layersOpen = (st: Pick<PlanState, 'bps' | 'touch' | 'full'>): boolean => layersOf(st).length > 0 && !st.full;

/** §3 stage 7: the bars the step visits for the touch layer (scheduler bars; a span's earlier record is cleared, so a bar
 *  that failed again is visited again). Mutates `s` (a clone). */
function touchBarsOf(s: PlanState, fails: readonly TouchFail[]): void {
  if (!s.bps) return;
  const st = s.bps;
  const mirB = (b: number) => (st.rev ? st.nBars - 1 - b : b);
  const bars = [...new Set(fails.flatMap((f) => Array.from({ length: Math.max(0, f.to - f.from) + 1 }, (_, i) => mirB(f.from + i))).filter((b) => b >= 0 && b < st.nBars))].sort((a, b) => a - b);
  const orn = st.orn ?? { bars: [], at: {} };
  if (!bars.length && !orn.tb?.length) return;
  const at = Object.fromEntries(Object.entries(orn.at).filter(([k]) => {
    const [a, b] = k.split('-').map(Number);
    return !bars.some((x) => x >= a && x <= b);
  }));
  s.bps = { ...st, orn: { ...orn, at, tb: bars } };
}

/**
 * SPEC-PIECE-TOUCH §4, §8: the plan's touch layer read from the piece at its level (PlanState.touch), and the one-time
 * migration the first time a plan gets it: an existing "fully learned" mark is kept (`v: 1`, the ornaments only — never
 * lost, Q2); a learned piece with a touch layer, no ornaments and every marked chunk's music stage passed gets the second
 * mark from that flow (`migrated`). `flow`: the plan's music stage (stages.ts FlowState). Idempotent. Pure.
 */
export function withTouchLayer(st: PlanState, p: TouchPiece, o: { level: number | null | undefined; voicing: boolean; flow?: { marked: string[]; chunks: Record<string, { music?: { done: boolean } }> } | null }): PlanState {
  const ti = touchItems(p, o.level, o.voicing);
  const lv = typeof o.level === 'number' ? o.level : null;
  const first = !st.touch;
  const same = !!st.touch && st.touch.lv === lv && st.touch.ids.join() === ti.ids.join() && st.touch.bars.join() === ti.bars.join();
  let s: PlanState = same ? st : { ...st, touch: { lv, ids: ti.ids, bars: ti.bars } };
  if (s.full && !s.full.v) s = { ...s, full: { ...s.full, v: 1 } };
  if (first && s.done && !s.full && hasTouch(s) && !hasOrn(s) && o.flow?.marked.length && o.flow.marked.every((id) => !!o.flow!.chunks[id]?.music?.done)) {
    const run = s.log.find((x) => x.full && x.tempo >= s.target);
    s = { ...s, full: { at: run?.at ?? s.log[s.log.length - 1]?.at ?? `${s.day}T12:00:00.000Z`, tempo: run?.tempo ?? s.target, v: 2, migrated: true } };
  }
  return s;
}

/** One untimed pass of the open visit, or the floor rule's untimed run (queued; owner 2026-12-11) — stages.ts recordPre
 *  routes it here: practice, never toward the tempo. Pure. */
export function recordSpotFree(st: PlanState, r0: { acc: number; stopped?: boolean; orn?: OrnGrade[] }): { state: PlanState; events: CoachEvent[] } {
  // (an add-ornaments visit's untimed pass is clean only with its ornaments clean; a learned plan adding them too — the
  // visit starts with that pass, so it may not be stored yet: the scheduler's next take says)
  const nt = st.bps && (!st.done || st.bps.orn?.only) ? balancedTask(st) : null;
  const ornV = !!nt?.bps?.orn && nt.spot === 'free';
  const owed = !!st.bps && (ornV || (st.bps.sess.queue.length ? st.bps.sess.queue[0].bpm === null : !!st.bps.sess.visit?.freeLeft));
  return st.bps && (!st.done || (ornV && !!st.bps.orn?.only)) && owed ? balancedFree(st, r0.acc, r0.stopped, ornV ? allOrnamentsClean(r0.orn) : true, ornV ? (r0.orn ?? []) : undefined) : { state: st, events: [] };
}
/** The untimed offer skipped (one tap): the timed visit at once. Pure. */
export function skipSpotFree(st: PlanState): { state: PlanState; events: CoachEvent[] } {
  return st.bps && (!st.done || !!st.bps.orn?.only) ? balancedSkipFree(st) : { state: st, events: [] };
}


// ---------------------------------------------------------------- views

/** Per bar: the best tempo any chunk covering it reached, as a share of the target (0..1) — the heat-map. */
export function barMastery(s: PlanState, bars: number): number[] {
  const out = new Array<number>(bars).fill(0);
  // the one record model's share toward the target (itemStatus tempoShare)
  for (const c of s.chunks) for (let b = c.from; b <= c.to && b < bars; b++) out[b] = Math.max(out[b], tempoShare(c.status === 'done' ? s.target : c.best, s.target));
  // written bars (owner 2026-12-09): both passes of a written bar are one bar — what either reached, both show
  const w = writtenMap(s, bars);
  for (let b = 0; b < bars; b++) if (w[b] !== b) out[w[b]] = Math.max(out[w[b]], out[b]);
  for (let b = 0; b < bars; b++) out[b] = out[w[b]];
  return out;
}

/**
 * Per bar index, the first played copy of its written bar (a balanced plan's written-bar map, piece/bps.ts canon; every
 * bar its own otherwise). Counts of the piece (playable, new bars, progress, trouble) are in written bars.
 */
export function writtenMap(s: Pick<PlanState, 'bps'>, bars: number): number[] {
  const c = s.bps?.canon;
  return Array.from({ length: bars }, (_, b) => (c && c.length === bars ? writtenBar(s.bps, b) : b));
}

/** Overall progress 0..1 (the mean written-bar mastery; 1 only when the piece is done). */
export function planProgress(s: PlanState, bars: number): number {
  if (s.done) return 1;
  const m = barMastery(s, bars);
  const w = writtenMap(s, bars);
  const own = m.filter((_, b) => w[b] === b);
  return Math.min(0.99, own.reduce((a, b) => a + b, 0) / Math.max(1, own.length));
}
