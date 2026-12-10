// The piece coach (SPEC-PIECE §2): chunks, an accuracy-adaptive tempo ladder, step-back loops on the bar with the
// error, adding and joining chunks with a seam, interleaving, a warm-up on a new day, and the finish. Pure:
// every function takes the plan state and returns a new one plus what happened (for the coach's words).
//
// The ladder (FIXES-FROM-PRACTICE-2026-12-02 items 1, 15; owner rules "rise every clean take", "never the same take
// twice at one tempo"): every clean take raises the tempo, by more when the take had room to spare (judge.ts margin);
// a near miss eases the tempo a little, a real miss loops the bar with the error once, slower; no fixed rep counts.
// Fatigue and interleaving: at most TAKE_CAP takes in a row on one passage, then another passage (the weakest open
// one, or the next new one) and back later — Carter & Grahn 2016 (interleaved beats blocked in advanced players),
// Duke, Simmons & Cash 2009 (the best pianists fixed errors at once and moved on once a passage was right).
// Multi-chunk tasks (joins, whole runs, a block's warm-up; 2026-12-07): judged per chunk, so a miss whose errors sit in
// one chunk works that chunk, its seam, then the block (the concentration rule, below) — never the whole block slower.
// The trouble spot (owner 2026-12-08, the Minuet bars 46–47 — 9 fails over two days, the whole piece rerun at 75, 71,
// 67): a bar that failed in SPOT_FAILS takes is a known spot. A multi-chunk miss there goes straight to the spot — the
// bars plus one entry bar — and never lowers the whole run's tempo; an untimed pass first when the spot is far under
// "almost" or keeps failing; a local loop up to the tempo the rest of the piece is played at, SPOT_EXIT clean in a row
// there; then joined backwards in widening steps at that tempo; the whole piece once, as the final check (section below).

import type { Piece } from './score';
import { afterMiss, CATCH_UP, HOLDS_BACK, missBpm, musicalFloor, passageNoteValue, stepCtx, tempoStep } from '../drills/tempoRule';
import { ALMOST_SEV, VERDICT_PROFILES, verdictOf } from '../drills/analyze';
import { tempoShare } from '../drills/itemStatus';
import type { Verdict } from '../drills/types';
import { writtenBar, type BpsState, type BpsWhy } from './bps';
import type { ChalEpisode } from '../challenge';
import { balancedDay, balancedFree, balancedRep, balancedReview, balancedSkipFree, balancedTask, isBalanced } from './balanced';
import { isCold } from '../measure/sessionsAdapter';
import { COLD_GAP_H, isCold as coldSince } from '../measureSession';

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
export interface Chunk {
  id: string;
  kind: ChunkKind;
  from: number;
  to: number;
  /** Working tempo (bpm). */
  tempo: number;
  status: 'locked' | 'open' | 'done';
  /** Clean / not for the latest reps at this tempo (newest last, at most 5). */
  recent: boolean[];
  /** Failed reps in a row. */
  fails: number;
  /** Step-backs in a row. */
  downs: number;
  /** Highest tempo with a passed criterion. */
  best: number;
  /** Clean takes of this chunk (any tempo). */
  cleans?: number;
  /** "Almost" takes in a row at its tempo (the one rule: held; the HOLDS_BACK-th steps back one mark). */
  holds?: number;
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
  /** Bar (piece index) with the most errors, when known. */
  errorBar?: number | null;
  /** How far inside the clean bar the take was (0 = just clean … 1 = near perfect; judge.ts). Absent: from `acc`. */
  margin?: number;
  /** The worst timing measure ÷ its tolerance (judge.ts; ≤ 1 = fine). Absent: from `timingOk` (fine, or past it). */
  timeSev?: number;
  /** Per bar (piece index): notes not right, and written notes, in the take (judge.ts barCounts) — the concentration
   *  rule of a multi-chunk task (2026-12-07). Absent: the take is judged as a whole, as before. */
  barErrors?: Record<number, number>;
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
  /** §2.5: a memory take / a performance run. */
  memory?: boolean;
  perf?: boolean;
  /** Owner 2026-12-10: an announced challenge take (../challenge.ts) — a missed one is no miss anywhere. */
  chal?: boolean;
  /** SPEC-PRACTICE-LOOP §3.7: played at the learner's own tempo (faster or slower than the coach's ask). */
  own?: 'fast' | 'slow';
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
  backward: boolean;
  chunks: Chunk[];
  /** Base chunk ids in learning order. */
  order: string[];
  cursor: string;
  upsInRow: number;
  repsOnCursor: number;
  totalUps: number;
  /**
   * 2026-12-07 (SPEC-PIECE §2.5 / §2.6 amendment): the errors of a multi-chunk take (a join, a whole run, a block's
   * warm-up) sat in one chunk — that chunk at `tempo` (stage 'chunk'), then its seam into the neighbour ('seam'), then
   * back to the block (`block`) at the tempo it was left at. `takes`: takes on the current stage (at most FOCUS_TAKES).
   */
  focus?: { block: string; chunk: string; seam: string; stage: 'chunk' | 'seam'; tempo: number; takes: number } | null;
  /** Fix-the-bar loop after a step back. */
  loop: { chunk: string; bar: number; tempo: number; clean: number; takes?: number } | null;
  /** One short burst at target tempo is due (every 5th step up). */
  burst: { chunk: string } | null;
  /** Warm-up queue on a new day (chunk ids). */
  warm: string[];
  /** Trouble bars by piece bar index (0.49). */
  trouble?: Record<number, Trouble>;
  /** Trouble-bar drills queued for this session (bar indexes). */
  troubleQueue?: number[];
  day: string;
  /** Days with a clean full run at target. */
  fullRuns: string[];
  done: boolean;
  log: RepLog[];
  /** 2026-12-08: the trouble spot being worked (null / absent: none). */
  spot?: Spot | null;
  /** Section starts (piece bar indexes: the score's section boundaries) — the spot's widest join-back step. */
  sections?: number[];
  /** Phrase ends (piece bar indexes: the last bar of each slur of the score, PHRASE_MAX bars long at most) — a spot's
   *  loop ends on one. Absent (no slurs, or a plan made before 2026-12-08): the loop ends with its 4-bar group. */
  phraseEnds?: number[];
  /**
   * Maintenance after the piece is done (SPEC-PIECE §2.10): the next spaced review run. `step` indexes MAINT_DAYS; a
   * clean run moves it on, a run that breaks down brings the piece back tomorrow one step lower. Absent on a plan
   * finished before maintenance existed — it is then due the day after its last full run.
   */
  maint?: { step: number; due: string; runs: number };
  /** 2026-12-08: the Balanced Piece Spiral's state (piece/bps.ts, piece/balanced.ts) — present: it schedules the plan. */
  bps?: BpsState;
  /** SPEC-REPERTOIRE-READING §5: the repertoire state derived from the log and cached (the tier high-water, the learned
   *  record, learned sections, performance runs, the teacher's confirmation); piece/repState.ts. The log stays the source of
   *  truth. */
  rep?: import('./repState').RepCache;
  /** SPEC-REPERTOIRE-READING §3.1 source 3 (P5): the piece's first reads — the read-through of each passage when the
   *  learner chose "Read it first" (nothing heard before). Each is one fresh Sight-reading attempt (never Repertoire). */
  reads?: PieceRead[];
  /** AUDIT-UNIFY step 7: the profile's start prior, set when the piece was added (takes/piecePrior.ts): the timed start
   *  while no clean free pass is measured. Absent: the default share. */
  prior?: import('../takes/piecePrior').PiecePrior;
}

export type CoachEvent =
  /** `big`: the take had room to spare, so the step was bigger. */
  | { k: 'stepUp'; chunk: string; tempo: number; big?: boolean }
  /** A near miss: a touch slower for the next take (never the same take twice at one tempo). */
  | { k: 'ease'; chunk: string; tempo: number }
  /** "Almost" (the one verdict): the same tempo again (AUDIT-UNIFY §2, tempoRule: "almost" holds). */
  | { k: 'hold'; chunk: string; tempo: number }
  | { k: 'stepBack'; chunk: string; bar: number; tempo: number }
  | { k: 'loopDone'; chunk: string }
  | { k: 'slower'; chunk: string; tempo: number }
  | { k: 'newChunk'; chunk: string }
  | { k: 'seam'; chunk: string }
  | { k: 'join'; chunk: string }
  | { k: 'rotate'; chunk: string }
  | { k: 'chunkDone'; chunk: string }
  | { k: 'burst'; chunk: string }
  | { k: 'rest' }
  /** Owner 2026-12-10: the next take is an announced challenge at ♩`tempo` (../challenge.ts). */
  | { k: 'challenge'; tempo: number; /** SPEC-PRACTICE-LOOP §3.6.4: a follow-up of a missed challenge (its number). */ follow?: number }
  /** The challenge take's outcome; `back`: the ask the next take returns to. */
  | { k: 'chalDone'; clean: boolean; tempo: number; back: number; /** A localized miss: the bars that broke (the next visit). */ spot?: [number, number] }
  /** SPEC-PRACTICE-LOOP §3.7: a take at the learner's own tempo; `back`: the coach's ask now. */
  | { k: 'own'; kind: 'fast' | 'slow'; clean: boolean; tempo: number; back: number }
  | { k: 'fullRun' }
  | { k: 'pieceDone' }
  /** A maintenance run: clean → the next review in `days`; not clean → tomorrow. */
  | { k: 'reviewRun'; clean: boolean; days: number }
  /** 2026-12-07: the block's errors sat in one chunk — that chunk alone at `tempo`, then its seam, then the block. */
  | { k: 'focus'; chunk: string; block: string; from: number; to: number; tempo: number; clean: boolean }
  /** The focused chunk and its seam are done: back to the whole block at `tempo`. */
  | { k: 'reconnect'; chunk: string; tempo: number }
  /** 2026-12-08: a miss in a known trouble spot — bars `lo`–`hi` (`errors` notes not right there) — the loop `from`–`to`
   *  alone; `free`: an untimed pass first (else timed at `tempo`). */
  | { k: 'spot'; from: number; to: number; lo: number; hi: number; errors: number; tempo: number; free: boolean }
  /** The spot again untimed: a timed take there under SPOT_FREE_BELOW (`acc`). */
  | { k: 'spotFree'; from: number; to: number; acc: number }
  /** The untimed passes are through: the loop in time at `tempo`. */
  | { k: 'spotTimed'; tempo: number }
  /** A clean loop take under the exit tempo: up to `tempo`, on the way to `goal`. */
  | { k: 'spotUp'; tempo: number; goal: number }
  /** A clean loop take at the exit tempo: `n` of `of` in a row. */
  | { k: 'spotStreak'; n: number; of: number; tempo: number }
  /** The loop held at the exit tempo: joined backwards, bars `from`–`to` at `tempo`. */
  | { k: 'spotJoin'; from: number; to: number; tempo: number }
  /** The spot broke again inside a join step: back to the loop at `tempo`. */
  | { k: 'spotBack'; from: number; to: number; tempo: number }
  /** The loop stalled: another section (`from`–`to`) for a moment, then back to the spot. */
  | { k: 'spotAway'; from: number; to: number; spotFrom: number; spotTo: number }
  /** Back from the break to the spot at `tempo`. */
  | { k: 'spotReturn'; from: number; to: number; tempo: number }
  /** The spot is fixed: the whole block (`chunk`) once at `tempo`, the final check. */
  | { k: 'spotDone'; chunk: string; tempo: number; from: number; to: number }
  /** 2026-12-08 (balanced): a run of the surrounding bars `from`–`to` at `tempo`, a likely success, then back. */
  | { k: 'zoomOut'; from: number; to: number; tempo: number }
  /** Bars `from`–`to` rest for now (they open tomorrow's session, or come back after other work); next `nextFrom`–`nextTo`. */
  | { k: 'park'; from: number; to: number; nextFrom: number; nextTo: number };

/** The stages of the trouble spot (2026-12-08): untimed, the timed loop, the joins back, a break elsewhere. */
export type SpotStage = 'free' | 'loop' | 'join' | 'away';

export interface Task {
  chunk: string;
  kind: ChunkKind | 'loop' | 'burst' | 'warm' | 'trouble' | 'review';
  from: number;
  to: number;
  tempo: number;
  /** 2026-12-08: a task of the trouble spot (PlanState.spot), and which stage. */
  spot?: SpotStage;
  /** 2026-12-08: a task of the balanced scheduler — its segment, why it was chosen, a zoom-out (around: the bars it widens). */
  bps?: { seg: string; why: BpsWhy; zoom: boolean; ctx: boolean; around?: [number, number]; chal?: { base: number; follow?: number }; /** SPEC-PRACTICE-LOOP §5.3: every bar played is a copy of these bars (the originals), named once a session. */ copyOf?: [number, number]; /** SPEC-PRACTICE-LOOP P6: the §1.4 branch that decided it. */ branch?: import('../practice/loop').LoopBranch; /** SPEC-PRACTICE-LOOP §3.7: at the learner's own tempo (balanced.ts pieceOwnTask): the scheduler's ask and, faster, the self-announced challenge's episode. */ own?: { kind: 'fast' | 'slow'; ask: number; ep?: ChalEpisode } };
}

/** The trouble spot being worked (2026-12-08). Bars are piece indexes. */
export interface Spot {
  /** The trouble bars. */
  lo: number;
  hi: number;
  /** The loop: one bar before the trouble bars (the entry) to the last of them. */
  from: number;
  to: number;
  /** The base chunk holding the last trouble bar (the loop task's chunk id). */
  chunk: string;
  /** The block the miss came from (a join, the whole run; else the base chunk): the final check and where play returns. */
  block: string;
  /** The exit tempo: the tempo the rest of the piece is played at (the block's working tempo when the spot opened). */
  goal: number;
  stage: SpotStage;
  /** The timed loop's working tempo. */
  tempo: number;
  /** Untimed: clean passes, and takes. */
  free: number;
  freeTakes: number;
  /** Untimed rounds offered (the first included). */
  rounds: number;
  /** Clean takes in a row at the exit tempo (the loop) / on the current join step. */
  streak: number;
  /** Misses in a row (the loop: a stall; a join step: misses elsewhere). */
  misses: number;
  /** "Almost" takes in a row at one tempo. */
  holds: number;
  /** The loop's best and last clean tempo this time. */
  best: number;
  lastClean: number;
  /** Join steps still to play ([from, to]); the first is the current one in the join stage. */
  joins: [number, number][];
  /** A break elsewhere (the stall rule): the chunk and the takes left there. */
  away?: { chunk: string; left: number } | null;
}

// ---------------------------------------------------------------- tuning (⚙ research defaults, SPEC-PIECE §2)

/** The notes a clean piece take needs: the one verdict's piece profile (analyze VERDICT_PROFILES). */
export const CLEAN_ACC = VERDICT_PROFILES.piece.clean;
/**
 * AUDIT-UNIFY §2: a piece rep on THE verdict (analyze verdictOf, the piece profile: clean at CLEAN_ACC, "almost" from 90 %
 * of the notes right with the time within the almost edge; stopping is a miss). Every piece screen and module reads this.
 */
export function repVerdict(res: Pick<RepResult, 'acc' | 'timingOk' | 'stopped' | 'timeSev'>): Verdict {
  // (no measured severity: time in tolerance is 0, out of it a miss — past the almost edge)
  return verdictOf({ right: res.acc, worst: res.timeSev ?? (res.timingOk ? 0 : ALMOST_SEV + 1), stopped: !!res.stopped, profile: 'piece' });
}
export const repClean = (res: Pick<RepResult, 'acc' | 'timingOk' | 'stopped' | 'timeSev'>): boolean => repVerdict(res) === 'clean';
const UNLOCK_AT = 0.7;
/** Takes in a row on one passage before the coach moves to another (fatigue, interleaving). */
export const TAKE_CAP = 4;
/** A burst at full tempo after this many step-ups. */
const BURST_EVERY = 8;
/**
 * …and only from this share of the target (2026-12-08: the Minuet at ♩79 got a burst at ♩140 — 1.8× his tempo, started
 * by itself after a 100-second run; one note was played and logged as a miss at ♩140). A burst far above the reliable
 * tempo is exploration, not practice (SPEC-CLIMB-SYNC §9.2a: above one's best a miss is exploration); Gebrian's bursts
 * are a short taste of the target once it is in reach.
 */
export const BURST_FROM = 0.8;
/** Clean takes a new chunk / a seam needs before it is joined to what came before. */
const JOIN_AFTER = 2;
// 2026-12-07 — the concentration rule of every multi-chunk task (a join, a whole run, a block's warm-up): a share of the
// whole passage hides a broken bar (on a 40-bar block "90 % right" allows ~37 wrong notes, all in one place).
/** Errors this concentrated (share of the take's) in one chunk, one bar or two neighbouring bars → focus there. */
export const CONC_SHARE = 0.6;
/** … and only when that chunk is under this accuracy. */
export const CONC_PART_ACC = 0.95;
/** Fewer errors than this in the whole take are a slip, never a concentration. */
export const CONC_MIN_ERRORS = 3;
/** A clean multi-chunk take with one chunk under this accuracy: its bars are trouble, and the chunk gets its focus. */
export const WEAK_PART_ACC = 0.9;
/** Takes at most on each focus stage (the chunk, then its seam), then back to the block whatever happened. */
export const FOCUS_TAKES = 3;
/** Task kinds the concentration rule never applies to: one-chunk drills and the review (its own spaced rule). */
const SINGLE_KINDS: ReadonlySet<Task['kind']> = new Set(['seam', 'loop', 'trouble', 'burst', 'review']);
const r = (x: number) => Math.round(x);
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
 * not count toward the new one. A learned (done) plan is left as it is. Pure.
 */
export function retarget(s: PlanState, target: number): PlanState {
  if (s.done || !(target > 0) || target === s.target) return s;
  const d = Math.log(s.target / target);
  const out: PlanState = { ...s, target, fullRuns: [], chunks: s.chunks.map((c) => ({ ...c, recent: [...c.recent] })) };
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
/** The piece's speed in notes a second at ♩ `tempo`. */
const npsAt = (s: PlanState, tempo: number) => (tempo * (s.npb ?? NPB_DEFAULT)) / 60;
/** ♩ at `nps` notes a second. */
const bpmAt = (s: PlanState, nps: number) => (nps * 60) / (s.npb ?? NPB_DEFAULT);
/**
 * SPEC-CLIMB-SYNC §9.2b: the tempo after a clean take — the one tempo step (tempoRule tempoStep: stepCap × the take's
 * quality, here its margin above the clean bar; halved near the target, never past it); the grid here is whole ♩, at
 * least 1 ♩ up. (Was the 5 / 3 / 2 % closeness-to-target curve × the margin.)
 */
export function stepUpBpm(s: PlanState, tempo: number, margin: number, best = 0): number {
  // the climb's context through the one helper (tempoRule stepCtx): the passage's best clean tempo and the target
  const ctx = stepCtx({ cleanBpm: best }, { npb: s.npb ?? NPB_DEFAULT, now: 0, targetBpm: s.target });
  const st = tempoStep({ verdict: 'clean', accuracy: 1, wrong: 0, missing: 0 }, { nps: npsAt(s, tempo), margin, ...ctx });
  return Math.min(s.target, Math.max(tempo + 1, r(bpmAt(s, st.nps))));
}
/** A take's margin when the caller gave none: the notes' room above the clean bar (timing assumed in tolerance). */
const marginOf = (res: RepResult) => res.margin ?? Math.max(0, Math.min(1, (res.acc - CLEAN_ACC) / (1 - CLEAN_ACC))) * 0.7;

// ---------------------------------------------------------------- segmentation

/** Per-bar difficulty at the target tempo: notes per second, chord size, leaps, both hands. */
export function barDifficulty(p: Piece, target: number): number[] {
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

export function initPlan(p: Piece, o: CoachOpts, day: string): PlanState {
  const segs = segment(p, o.target, o.chunkBars ?? 4);
  const start = o.startPct ?? 0.55;
  const beats = p.bars.reduce((a, b) => a + b.beats, 0);
  const onsets = new Set(p.notes.map((n) => `${n.bar}:${Math.round(n.start * 48)}`)).size;
  const npb = beats > 0 && onsets > 0 ? Math.round((onsets / beats) * 100) / 100 : undefined;
  const barFloor = barFloors(p, segs, o.target);
  const chunks: Chunk[] = segs.map((s, i) => ({
    id: `c${i}`,
    kind: s.spot ? 'spot' : 'chunk',
    from: s.from,
    to: s.to,
    tempo: Math.max(floorOf({ target: o.target, barFloor }, s), r(o.target * (s.spot ? 0.4 : start))),
    status: 'locked',
    recent: [],
    fails: 0,
    downs: 0,
    best: 0,
  }));
  const order = chunks.map((c) => c.id);
  if (o.backward) order.reverse();
  chunks.find((c) => c.id === order[0])!.status = 'open';
  const sections = sectionStarts(p);
  const ends = phraseEnds(p);
  return { target: o.target, backward: !!o.backward, chunks, order, cursor: order[0], upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day, fullRuns: [], done: false, log: [], ...(npb ? { npb } : {}), barFloor, ...(sections.length > 1 ? { sections } : {}), ...(ends.length ? { phraseEnds: ends } : {}) };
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

const byId = (s: PlanState, id: string) => s.chunks.find((c) => c.id === id)!;
const cloneSpot = (x: Spot | null | undefined): Spot | null | undefined => (x ? { ...x, joins: x.joins.map((j) => [j[0], j[1]] as [number, number]), away: x.away ? { ...x.away } : x.away } : x);
const clone = (s: PlanState): PlanState => ({ ...s, chunks: s.chunks.map((c) => ({ ...c, recent: [...c.recent] })), order: [...s.order], warm: [...s.warm], fullRuns: [...s.fullRuns], log: [...s.log], ...(s.trouble ? { trouble: Object.fromEntries(Object.entries(s.trouble).map(([k, v]) => [k, { ...v, days: [...v.days] }])) } : {}), troubleQueue: [...(s.troubleQueue ?? [])], focus: s.focus ? { ...s.focus } : s.focus, ...(s.spot ? { spot: cloneSpot(s.spot) } : {}) });

/**
 * The trouble memory. On the scheduler (SPEC-PRACTICE-LOOP P5, no two layers) it is derived from the log — the source of
 * truth — with the classic coach's rules: a missed take's worst bar and every bar with 2+ wrong notes failed (its written
 * bar's record), a clean take passes every bar it covered; a missed challenge or an own-tempo take that gave no evidence is
 * no miss. The stored `trouble` of a plan from before the scheduler was read once, at adoption (its estimates). Pure.
 */
export function troubleOf(s: PlanState): Record<number, Trouble> {
  if (!s.bps) return s.trouble ?? {};
  const wb = (b: number) => writtenBar(s.bps, b);
  const out: Record<number, Trouble> = {};
  const span = (x: RepLog): [number, number] | null => {
    if (x.from !== undefined && x.to !== undefined) return [x.from, x.to];
    const c = s.chunks.find((k) => k.id === x.chunk);
    return c ? [c.from, c.to] : null;
  };
  for (const x of s.log) {
    if ((x.chal && !x.clean) || x.own === 'slow' || (x.own && !x.clean)) continue;
    const day = x.at.slice(0, 10);
    const fail = new Set<number>();
    if (!x.clean) {
      if (x.bar !== null && x.bar !== undefined) fail.add(wb(x.bar));
      for (const [b, e] of Object.entries(x.be ?? {})) if (e >= 2) fail.add(wb(Number(b)));
    }
    for (const b of fail) {
      const t = (out[b] ??= { fails: 0, clean: 0, days: [] });
      t.fails++;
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
  return out;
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
const share = (s: PlanState, c: Chunk) => c.tempo / s.target;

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
export function maintOf(s: PlanState): { step: number; due: string; runs: number } | null {
  if (!s.done) return null;
  if (s.maint) return s.maint;
  const lastRun = [...s.fullRuns].sort().pop() ?? s.day;
  return { step: 0, due: addDay(lastRun, MAINT_DAYS[0]), runs: 0 };
}
/** A learned piece whose review run is due on `day`. */
export const reviewDue = (s: PlanState, day: string): boolean => {
  const m = maintOf(s);
  return !!m && m.due <= day;
};

/**
 * A new practice day: yesterday's open chunks first, a little slower (retrieval warm-up). A balanced plan (2026-12-08): the
 * scheduler's new day instead — forgetting, the day opens on the highest-need segment (no fixed warm-up), the learner's
 * `pace` (learnerRate) and the session's length.
 */
export function startDay(st: PlanState, day: string, o: { pace?: number; sessionSec?: number; now?: Date } = {}): PlanState {
  if (isBalanced(st) && o.now) {
    // owner 2026-12-09 (sessions, not days; measure/sessionsAdapter): a new session starts when the piece's last take is
    // ≥ 2 h back (isCold), on the same day too; midnight crossed inside a session only rolls the day. A session that has
    // played nothing yet goes on (opening the screen twice is not two sessions).
    const lastAt = st.log[st.log.length - 1]?.at;
    const played = Object.keys(st.bps!.sess.visitsToday).length > 0;
    const fresh = lastAt ? isCold(o.now.getTime(), lastAt) && (played || st.day !== day) : st.day !== day;
    if (!fresh && st.day === day) return st;
    const s = clone(st);
    s.day = day;
    balancedDay(s, day, { ...o, roll: !fresh });
    return s;
  }
  if (st.day === day) return st;
  if (isBalanced(st)) {
    const s = clone(st);
    s.day = day;
    balancedDay(s, day, o);
    return s;
  }
  if (st.done) {
    // SPEC-PRACTICE-LOOP P5 (§1.2 review): a learned piece is the loop's review state — on its spaced day one review run of
    // the whole piece (no trouble queue of the classic coach). On the scheduler the day is a session of it (forgetting).
    if (!reviewDue(st, day)) return st;
    const s = clone(st);
    s.day = day;
    s.maint = maintOf(st)!;
    if (s.bps) balancedDay(s, day, o);
    return s;
  }
  const s = clone(st);
  s.day = day;
  // 2026-12-07: a block already done (a join replaced by a bigger one, a seam joined) is no warm-up any more
  s.warm = s.chunks.filter((c) => c.status !== 'locked' && c.best > 0 && !(c.status === 'done' && (c.kind === 'join' || c.kind === 'seam'))).sort((a, b) => a.from - b.from).map((c) => c.id).slice(0, 3);
  s.loop = null;
  s.focus = null;
  s.burst = null;
  s.upsInRow = 0;
  // 2026-12-08 (rule 5): the trouble memory carries across days — the session opens on the hardest spot, after the short
  // warm-ups (a block holding the spot is no warm-up: it is the spot's final check)
  const sp = spotFromMemory(s);
  if (sp) {
    s.spot = sp;
    s.warm = s.warm.filter((id) => {
      const c = byId(s, id);
      return !(c.kind === 'join' && c.from <= sp.lo && c.to >= sp.hi);
    });
    s.troubleQueue = [];
  } else {
    delete s.spot;
    s.troubleQueue = troubleBars(s).slice(0, 2);
  }
  return s;
}

/** §9.2b: the one rule's drops on the piece's whole-♩ grid — `one` the single drop, `two` the double (tempoRule missBpm),
 *  at least 1 ♩ below and never under the piece's musical floor (floorOf). */
const downBpm = (s: PlanState, tempo: number, grade: 'one' | 'two', at?: { from: number; to: number }): number => Math.max(floorOf(s, at), Math.min(tempo - 1, missBpm(tempo, s.npb ?? NPB_DEFAULT, { grade })));
/** A start under a known tempo (a trouble bar, a spot chunk): the catch-up share of it (tempoRule CATCH_UP), never under
 *  the floor. */
const underBpm = (s: PlanState, tempo: number, at?: { from: number; to: number }): number => Math.max(floorOf(s, at), r(tempo * CATCH_UP));

/** What to play next. */
export function nextTask(s: PlanState): Task | null {
  if (s.done) {
    // the review state (SPEC-PRACTICE-LOOP §1.2): one review run of the whole piece at the target when it is due
    if (!reviewDue(s, s.day)) return null;
    const end = lastBar(s);
    const whole = s.chunks.find((x) => x.kind === 'join' && x.from === 0 && x.to === end) ?? s.chunks[0];
    return { chunk: whole.id, kind: 'review', from: 0, to: end, tempo: s.target, ...(s.bps ? { bps: { seg: 'review', why: 'review' as const, zoom: true, ctx: true, branch: 'N6' as const } } : {}) };
  }
  if (isBalanced(s)) return balancedTask(s);
  if (s.warm.length) {
    const c = byId(s, s.warm[0]);
    return { chunk: c.id, kind: 'warm', from: c.from, to: c.to, tempo: Math.max(floorOf(s, c), afterMiss(c.tempo, s.npb ?? NPB_DEFAULT)) };
  }
  if (s.spot) return spotTask(s, s.spot);
  if (s.troubleQueue?.length) {
    const bar = s.troubleQueue[0];
    const c = s.chunks.find((x) => x.kind !== 'join' && bar >= x.from && bar <= x.to) ?? s.chunks[0];
    return { chunk: c.id, kind: 'trouble', from: Math.max(c.from, bar - (bar > c.from ? 1 : 0)), to: bar, tempo: underBpm(s, Math.max(c.best, c.tempo), c) };
  }
  if (s.loop) {
    const c = byId(s, s.loop.chunk);
    // the error bar with one beat of lead-in is shown as the bar before it when there is one
    return { chunk: c.id, kind: 'loop', from: Math.max(c.from, s.loop.bar - (s.loop.bar > c.from ? 1 : 0)), to: s.loop.bar, tempo: s.loop.tempo };
  }
  if (s.burst) {
    const c = byId(s, s.burst.chunk);
    return { chunk: c.id, kind: 'burst', from: c.from, to: c.from, tempo: s.target };
  }
  if (s.focus) {
    // the focused chunk at its focus tempo, then its seam — the passage task kinds, so every screen already knows them
    const c = byId(s, s.focus.stage === 'chunk' ? s.focus.chunk : s.focus.seam);
    return { chunk: c.id, kind: s.focus.stage === 'chunk' ? (c.kind === 'spot' ? 'spot' : 'chunk') : 'seam', from: c.from, to: c.to, tempo: s.focus.tempo };
  }
  const c = byId(s, s.cursor);
  return { chunk: c.id, kind: c.kind, from: c.from, to: c.to, tempo: c.tempo };
}

/** The open chunk that needs work most (lowest share of the target), other than `not`. */
function weakest(s: PlanState, not?: string): Chunk | null {
  const open = s.chunks.filter((c) => c.status === 'open' && c.id !== not);
  if (!open.length) return null;
  return open.sort((a, b) => share(s, a) - share(s, b) || a.from - b.from)[0];
}

// ---------------------------------------------------------------- the concentration rule (2026-12-07)

/** A base chunk of a multi-chunk take, clipped to the take: its written notes, the notes not right, its accuracy. */
export interface Part {
  c: Chunk;
  from: number;
  to: number;
  notes: number;
  errors: number;
  acc: number;
}
/** The base chunks a multi-chunk take spans (a join, a whole run, a block's warm-up), or null for a one-chunk task. */
export function partsOf(s: PlanState, task: Pick<Task, 'kind' | 'from' | 'to'>, res: RepResult): Part[] | null {
  if (!res.barErrors || !res.barNotes || SINGLE_KINDS.has(task.kind)) return null;
  const base = s.order.map((id) => byId(s, id)).filter((b) => b.to >= task.from && b.from <= task.to).sort((a, b) => a.from - b.from);
  if (base.length < 2) return null;
  return base.map((c) => {
    const from = Math.max(c.from, task.from);
    const to = Math.min(c.to, task.to);
    let notes = 0;
    let errors = 0;
    for (let b = from; b <= to; b++) {
      notes += res.barNotes![b] ?? 0;
      errors += res.barErrors![b] ?? 0;
    }
    return { c, from, to, notes, errors, acc: notes ? 1 - errors / notes : 1 };
  });
}
export interface Concentration {
  /** The chunk to work (the one holding the heaviest bar of the concentration). */
  part: Part;
  /** The bars the errors sit in. */
  bars: number[];
  /** One bar: the bar loop first. */
  single: boolean;
  /** The neighbour the seam leads into (the other chunk of a pair across a boundary, else the one with more errors). */
  neighbour: Part | null;
}
function focusOn(parts: Part[], bars: number[], e: (b: number) => number, needWeak: boolean): Concentration | null {
  if (!bars.length) return null;
  const heavy = bars.reduce((a, b) => (e(b) > e(a) ? b : a), bars[0]);
  const touched = parts.filter((x) => bars.some((b) => b >= x.from && b <= x.to));
  if (needWeak && !touched.some((x) => x.acc < CONC_PART_ACC)) return null;
  const part = parts.find((x) => heavy >= x.from && heavy <= x.to) ?? touched[0];
  const i = parts.indexOf(part);
  const prev = parts[i - 1];
  const next = parts[i + 1];
  const neighbour = touched.find((x) => x !== part) ?? (prev && next ? (prev.errors > next.errors ? prev : next) : (prev ?? next ?? null));
  return { part, bars, single: bars.length === 1, neighbour };
}
/**
 * Where a multi-chunk take's errors sit: one bar, two neighbouring bars, or one chunk holding CONC_SHARE of them (at
 * least CONC_MIN_ERRORS), in a chunk under CONC_PART_ACC. Null when they are spread (the one-mark ease stays right).
 */
export function concentration(parts: Part[], res: RepResult): Concentration | null {
  const errs = res.barErrors ?? {};
  const total = parts.reduce((a, x) => a + x.errors, 0);
  if (total < CONC_MIN_ERRORS) return null;
  const lo = parts[0].from;
  const hi = parts[parts.length - 1].to;
  const e = (b: number) => (b >= lo && b <= hi ? (errs[b] ?? 0) : 0);
  let b1 = lo;
  for (let b = lo; b <= hi; b++) if (e(b) > e(b1)) b1 = b;
  if (e(b1) / total >= CONC_SHARE) return focusOn(parts, [b1], e, true);
  let b2 = lo;
  for (let b = lo; b < hi; b++) if (e(b) + e(b + 1) > e(b2) + e(b2 + 1)) b2 = b;
  if (b2 < hi && (e(b2) + e(b2 + 1)) / total >= CONC_SHARE) return focusOn(parts, [b2, b2 + 1].filter((b) => e(b) > 0), e, true);
  const wp = [...parts].sort((a, b) => b.errors - a.errors || a.from - b.from)[0];
  if (wp.errors / total < CONC_SHARE) return null;
  const bars: number[] = [];
  for (let b = wp.from; b <= wp.to; b++) if (e(b) > 0) bars.push(b);
  return focusOn(parts, bars, e, true);
}
/** A clean multi-chunk take's weak chunk (under WEAK_PART_ACC): where to focus (the concentration, else that chunk). */
function weakFocus(parts: Part[], res: RepResult): Concentration | null {
  const worst = parts.reduce((a, x) => (x.acc < a.acc ? x : a));
  if (worst.acc >= WEAK_PART_ACC) return null;
  const errs = res.barErrors ?? {};
  const e = (b: number) => errs[b] ?? 0;
  const conc = concentration(parts, res);
  if (conc) return conc;
  const bars: number[] = [];
  for (let b = worst.from; b <= worst.to; b++) if (e(b) > 0) bars.push(b);
  return focusOn(parts, bars, e, false);
}
/** Work the chunk the errors sat in (its bar loop first when it is one bar), then its seam, then the block again. */
function startFocus(s: PlanState, block: Chunk, k: Concentration, played: number, ev: CoachEvent[], clean: boolean) {
  const X = k.part.c;
  const N = k.neighbour?.c ?? null;
  let seam = X.id;
  if (N && N.id !== X.id) {
    const [a, b] = N.from < X.from ? [N, X] : [X, N];
    seam = `s${a.id}-${b.id}`;
    // the seam of two learned chunks exists already (grow); a block from an older plan may lack it: a container only
    // ('locked': no rotation picks it, no warm-up, no mastery from it)
    if (!s.chunks.some((x) => x.id === seam)) s.chunks.push({ id: seam, kind: 'seam', from: a.to, to: b.from, tempo: Math.min(a.tempo, b.tempo), status: 'locked', recent: [], fails: 0, downs: 0, best: 0 });
  }
  // SPEC-CLIMB-SYNC §9: the work costs one mark below the take's tempo (the bar loop: the loop's own two, as ever)
  const tempo = downBpm(s, played, 'one', X);
  s.focus = { block: block.id, chunk: X.id, seam, stage: 'chunk', tempo, takes: 0 };
  if (k.single) {
    s.loop = { chunk: X.id, bar: k.bars[0], tempo: downBpm(s, played, 'two', X), clean: 0, takes: 0 };
    ev.push({ k: 'stepBack', chunk: X.id, bar: k.bars[0], tempo: s.loop.tempo });
  }
  ev.push({ k: 'focus', chunk: X.id, block: block.id, from: X.from, to: X.to, tempo, clean });
}

// ---------------------------------------------------------------- the trouble spot (owner 2026-12-08)
//
// The Minuet, bars 46–47: 9 fails and 2 clean over two days. After a miss there on the whole-piece run the coach dropped
// the whole run's tempo (83 → 79) and looped bars 39–40 at 75, 71, 67; it released the spot after 1–2 clean takes at
// 67–72 while the rest was at 88, and it never offered a pass without the click (he paused the session for 6 minutes to
// practise the bars alone, then played the whole piece clean). There is no gain in replaying bars he already knows: the
// precision belongs on the spot, and a player should never have to pause the trainer to practise.

/** A bar is a known trouble spot once it failed in this many takes (or on two days)… */
export const SPOT_FAILS = 2;
/** …until this many clean passes over it since its last fail (the trouble memory's own count). */
export const SPOT_RETIRE = 3;
/** Untimed first when the spot's own accuracy is under this — "well under almost" (the piece profile's "almost" is 90 %;
 *  70 % is past the one rule's "two" line, SPEC-CLIMB-SYNC §9.2a) … */
export const SPOT_FREE_BELOW = 0.7;
/** … or when the same bars have failed this many times (they keep failing: the click is not what helps now). */
export const SPOT_FREE_FAILS = 3;
/** Clean untimed passes before the timed loop (stages.ts RUBATO_PASSES, the rubato-then-tempo rule), and untimed takes at
 *  most (no grinding: the loop starts after them whatever happened). */
export const SPOT_FREE_PASSES = 2;
export const SPOT_FREE_TAKES = 4;
/** Untimed rounds at most per spot (the first offer and one return after a very rough timed take). */
const SPOT_FREE_ROUNDS = 2;
/**
 * Clean takes in a row at the exit tempo before the loop is left: 3. SPEC-PIECE §1 (Klickstein's mastery criterion:
 * 3 clean runs in a row, 5 for complex passages; Duke, Simmons & Cash 2009: the best pianists repeated a fixed passage
 * until it was correct several times in a row, at a tempo they could play). A spot that failed in several takes on two
 * days is the complex end of that range, so never 2 — and never the first clean take (the owner's 12-07/12-08 releases
 * after 1–2 clean takes broke again at once).
 */
export const SPOT_EXIT = 3;
/** Misses in a row in the loop with no clean take between: a stall → SPOT_AWAY takes on another section, then back. */
export const SPOT_STALL = 3;
export const SPOT_AWAY = 2;
/** Trouble bars in one spot at most (plus the entry bar before them). */
const SPOT_BARS = 3;
/** Misses on one join-back step with the spot itself clean (the errors elsewhere): the spot hands back to the block. */
const JOIN_STEP_MISSES = 3;
/** A multi-chunk miss: a bar this far wrong (and at least 2 notes) is remembered as failed too, not only the worst bar
 *  (SPEC-PIECE §2.5's "< 80 %" line). */
const BAR_FAIL_ACC = 0.8;

/** A known trouble spot: failed in SPOT_FAILS takes (or on two days), not yet clean SPOT_RETIRE times since. */
export const isTroubleBar = (s: PlanState, b: number): boolean => {
  const t = troubleOf(s)[b];
  return !!t && (t.fails >= SPOT_FAILS || t.days.length >= 2) && t.clean < SPOT_RETIRE;
};
const basesOf = (s: PlanState) => s.order.map((id) => byId(s, id)).sort((a, b) => a.from - b.from);
const baseAt = (s: PlanState, b: number): Chunk | null => basesOf(s).find((c) => b >= c.from && b <= c.to) ?? null;
/** The neighbouring bars around `w` that pass `ok`, SPOT_BARS at most, inside from…to. */
function clusterAt(w: number, ok: (b: number) => boolean, from: number, to: number): [number, number] {
  let lo = w;
  let hi = w;
  while (hi - lo + 1 < SPOT_BARS && hi + 1 <= to && ok(hi + 1)) hi++;
  while (hi - lo + 1 < SPOT_BARS && lo - 1 >= from && ok(lo - 1)) lo--;
  return [lo, hi];
}
/** A multi-chunk take's failed trouble bars: the cluster around the worst of them, and the notes not right there. */
export function spotOfTake(s: PlanState, task: Pick<Task, 'from' | 'to'>, res: RepResult): { lo: number; hi: number; errors: number } | null {
  const errs = res.barErrors;
  if (!errs) return null;
  const notes = res.barNotes ?? {};
  const failed = (b: number) => (errs[b] ?? 0) > 0 && isTroubleBar(s, b) && (!notes[b] || 1 - errs[b] / notes[b] < CLEAN_ACC);
  let w = -1;
  for (let b = task.from; b <= task.to; b++) if (failed(b) && (w < 0 || errs[b] >= errs[w])) w = b;
  if (w < 0) return null;
  const [lo, hi] = clusterAt(w, failed, task.from, task.to);
  let errors = 0;
  for (let b = lo; b <= hi; b++) errors += errs[b] ?? 0;
  return { lo, hi, errors };
}
/** The block a spot of bars lo–hi returns to (no block given): the widest open join over them, else their base chunk. */
function containerOf(s: PlanState, lo: number, hi: number): Chunk | null {
  const joins = s.chunks.filter((c) => c.kind === 'join' && c.status === 'open' && c.from <= lo && c.to >= hi).sort((a, b) => b.to - b.from - (a.to - a.from));
  return joins[0] ?? baseAt(s, hi);
}
function openSpot(s: PlanState, lo: number, hi: number, block: Chunk, goal: number, free: boolean): Spot {
  const g = Math.max(floorOf(s, { from: lo, to: hi }), Math.min(s.target, r(goal)));
  return {
    lo,
    hi,
    // the trouble bars plus one bar before them (the entry), never before the block; to the end of the phrase (a loop
    // never stops mid-phrase — coordinator 2026-12-08)
    from: Math.max(block.from, lo - 1),
    to: phraseEndOf(s, hi, block),
    chunk: (baseAt(s, hi) ?? block).id,
    block: block.id,
    goal: g,
    stage: free ? 'free' : 'loop',
    // the loop starts at the catch-up share of the exit tempo (tempoRule CATCH_UP) and climbs by the one tempo step
    tempo: Math.min(g, underBpm(s, g)),
    free: 0,
    freeTakes: 0,
    rounds: free ? 1 : 0,
    streak: 0,
    misses: 0,
    holds: 0,
    best: 0,
    lastClean: 0,
    joins: [],
    away: null,
  };
}
/**
 * The end of the phrase bar `hi` is in, never past the block: the next phrase end of the score's slurs (within
 * PHRASE_MAX bars), else the end of its 4-bar group (the base chunk, cut at the score's sections).
 */
export function phraseEndOf(s: PlanState, hi: number, block: Pick<Chunk, 'to'>): number {
  const slur = s.phraseEnds?.find((x) => x >= hi && x - hi < PHRASE_MAX);
  const end = slur ?? baseAt(s, hi)?.to ?? hi;
  return Math.max(hi, Math.min(block.to, end));
}
/** The most failures of the spot's bars (the trouble memory). */
const spotFails = (s: PlanState, lo: number, hi: number) => Math.max(0, ...Array.from({ length: hi - lo + 1 }, (_, k) => s.trouble?.[lo + k]?.fails ?? 0));
/** Rule 5: a new day opens on the hardest known spot of the trouble memory (isTroubleBar; most fails over cleans first). */
function spotFromMemory(s: PlanState): Spot | null {
  const bars = Object.entries(s.trouble ?? {})
    .map(([k, t]) => ({ b: Number(k), w: t.fails - t.clean }))
    .filter((x) => isTroubleBar(s, x.b) && x.b <= lastBar(s))
    .sort((a, z) => z.w - a.w || a.b - z.b)
    .map((x) => x.b);
  if (!bars.length) return null;
  const [lo, hi] = clusterAt(bars[0], (b) => isTroubleBar(s, b), 0, lastBar(s));
  const block = containerOf(s, lo, hi);
  if (!block || block.status === 'locked' || block.best <= 0) return null;
  // no accuracy known yet today: untimed first when the bars keep failing
  return openSpot(s, lo, hi, block, block.tempo, spotFails(s, lo, hi) >= SPOT_FREE_FAILS);
}
/**
 * A miss AT the passage's musical floor (owner 2026-12-09, the scheduler's rule too): no slower tempo below it — slower
 * would be harder — so the passage goes untimed (the spot's free pass), then its loop climbs from the floor. Simulated
 * on "In May": without it the classic coach repeated the floor take (122 misses in a row, no learner reached the piece).
 * Mutates `s`; false (nothing done) above the floor or inside a spot.
 */
function floorFree(s: PlanState, c: Chunk, task: Task, res: RepResult, ev: CoachEvent[]): boolean {
  if (s.spot || task.tempo > floorOf(s, c)) return false;
  let errors = 0;
  for (let b = c.from; b <= c.to; b++) errors += res.barErrors?.[b] ?? 0;
  const sp = openSpot(s, c.from, c.to, c, c.tempo, true);
  s.spot = sp;
  s.loop = null;
  s.focus = null;
  s.burst = null;
  s.warm = [];
  ev.push({ k: 'spot', from: sp.from, to: sp.to, lo: sp.lo, hi: sp.hi, errors, tempo: sp.tempo, free: true });
  return true;
}
/** Rule 1: a multi-chunk take that failed in a known spot — the spot, at once; the block's tempo is left as it is. */
function enterSpot(s: PlanState, block: Chunk, k: { lo: number; hi: number; errors: number }, res: RepResult, goal: number, ev: CoachEvent[]) {
  const from = Math.max(block.from, k.lo - 1);
  let notes = 0;
  let errs = 0;
  for (let b = from; b <= k.hi; b++) {
    notes += res.barNotes?.[b] ?? 0;
    errs += res.barErrors?.[b] ?? 0;
  }
  const acc = notes ? 1 - errs / notes : res.acc;
  const free = acc < SPOT_FREE_BELOW || spotFails(s, k.lo, k.hi) >= SPOT_FREE_FAILS;
  const sp = openSpot(s, k.lo, k.hi, block, goal, free);
  s.spot = sp;
  s.loop = null;
  s.focus = null;
  s.burst = null;
  // straight to the spot (the warm-ups left are no help now)
  s.warm = [];
  ev.push({ k: 'spot', from: sp.from, to: sp.to, lo: sp.lo, hi: sp.hi, errors: k.errors, tempo: sp.tempo, free });
}
/**
 * Rule 4: the join-back steps after the loop, narrowest first, each ending on the spot — from the chunk before it (and its
 * entry bar), then from the start of the section (the score's boundary; the block's half when the plan does not know the
 * sections). A step as wide as the block is left out: the block itself is the final check.
 */
export function joinSteps(s: PlanState, sp: Pick<Spot, 'from' | 'to' | 'lo' | 'block'>): [number, number][] {
  const block = s.chunks.find((c) => c.id === sp.block);
  if (!block) return [];
  const base = basesOf(s);
  const i = base.findIndex((c) => sp.from >= c.from && sp.from <= c.to);
  const starts: number[] = [];
  if (i > 0) starts.push(Math.max(block.from, base[i - 1].from - 1));
  const secs = s.sections ?? [];
  const sec = secs.length > 1 ? secs.filter((x) => x <= sp.lo).pop() : undefined;
  starts.push(sec ?? block.from + Math.floor((block.to - block.from + 1) / 2));
  return [...new Set(starts)]
    .filter((x) => x < sp.from && x > block.from && x >= 0)
    .sort((a, b) => b - a)
    .map((x) => [x, sp.to] as [number, number]);
}
/** The task of the spot's stage. */
function spotTask(s: PlanState, sp: Spot): Task {
  if (sp.stage === 'away' && sp.away) {
    const c = byId(s, sp.away.chunk);
    return { chunk: c.id, kind: c.kind === 'spot' ? 'spot' : 'chunk', from: c.from, to: c.to, tempo: c.tempo, spot: 'away' };
  }
  if (sp.stage === 'join' && sp.joins.length) return { chunk: sp.block, kind: 'join', from: sp.joins[0][0], to: sp.joins[0][1], tempo: sp.goal, spot: 'join' };
  return { chunk: sp.chunk, kind: 'trouble', from: sp.from, to: sp.to, tempo: sp.tempo, spot: sp.stage === 'free' ? 'free' : 'loop' };
}
/** The spot is fixed (or hands back): the block once, the final check, at its own tempo (never lowered by the spot). */
function finishSpot(s: PlanState, ev: CoachEvent[]) {
  const sp = s.spot!;
  const blk = s.chunks.find((c) => c.id === sp.block);
  s.spot = null;
  s.loop = null;
  s.focus = null;
  if (blk) {
    blk.tempo = Math.max(blk.tempo, Math.min(s.target, sp.goal));
    if (blk.status === 'open') {
      s.cursor = blk.id;
      s.repsOnCursor = 0;
      s.upsInRow = 0;
    }
  }
  ev.push({ k: 'spotDone', chunk: sp.block, tempo: blk?.tempo ?? sp.goal, from: sp.from, to: sp.to });
}
/** A miss in the loop: the one rule's severity-graded drop (tempoRule tempoStep: hold / one / two / back to the last clean). */
function spotDrop(s: PlanState, tempo: number, acc: number, lastClean: number, at?: { from: number; to: number }): number {
  const st = tempoStep({ verdict: 'not', accuracy: acc, wrong: 0, missing: 0 }, { nps: npsAt(s, tempo), ...(lastClean > 0 ? { lastClean: npsAt(s, lastClean) } : {}) });
  return Math.max(floorOf(s, at), Math.min(tempo - 1, r(bpmAt(s, st.nps))));
}
/** Rule 6: a learned section elsewhere for the stall's break — the weakest one, not touching the spot. */
function awayChunk(s: PlanState, sp: Spot): Chunk | null {
  const xs = basesOf(s).filter((c) => c.status !== 'locked' && c.best > 0 && (c.to < sp.from - 1 || c.from > sp.to + 1));
  return xs.sort((a, b) => share(s, a) - share(s, b) || Math.abs(a.from - sp.from) - Math.abs(b.from - sp.from))[0] ?? null;
}
/** The errors of a take sat in the spot's own bars (the spot not clean there). */
function spotBroke(sp: Spot, res: RepResult): boolean {
  if (!res.barErrors) return res.errorBar !== null && res.errorBar !== undefined && res.errorBar >= sp.lo && res.errorBar <= sp.hi;
  let notes = 0;
  let errs = 0;
  for (let b = sp.lo; b <= sp.hi; b++) {
    notes += res.barNotes?.[b] ?? 0;
    errs += res.barErrors[b] ?? 0;
  }
  return errs > 0 && (!notes || 1 - errs / notes < CLEAN_ACC);
}
/** One untimed pass of the spot (stages.ts recordPre routes it here): practice, never toward the tempo. Pure. */
export function recordSpotFree(st: PlanState, r0: { acc: number; stopped?: boolean }): { state: PlanState; events: CoachEvent[] } {
  if (isBalanced(st)) return st.bps!.sess.visit?.freeLeft ? balancedFree(st, r0.acc, r0.stopped) : { state: st, events: [] };
  if (!st.spot || st.spot.stage !== 'free') return { state: st, events: [] };
  const s = clone(st);
  const sp = s.spot!;
  const ev: CoachEvent[] = [];
  sp.freeTakes++;
  if (repClean({ acc: r0.acc, timingOk: true, stopped: r0.stopped })) sp.free++;
  if (sp.free >= SPOT_FREE_PASSES || sp.freeTakes >= SPOT_FREE_TAKES) {
    sp.stage = 'loop';
    ev.push({ k: 'spotTimed', tempo: sp.tempo });
  }
  return { state: s, events: ev };
}
/** The untimed offer skipped (one tap): the timed loop at once. Pure. */
export function skipSpotFree(st: PlanState): { state: PlanState; events: CoachEvent[] } {
  if (isBalanced(st)) return balancedSkipFree(st);
  if (!st.spot || st.spot.stage !== 'free') return { state: st, events: [] };
  const s = clone(st);
  s.spot!.stage = 'loop';
  return { state: s, events: [{ k: 'spotTimed', tempo: s.spot!.tempo }] };
}
/** A timed take of the spot (the loop, a join-back step, the break elsewhere). Mutates `s` (a clone). */
function spotRep(s: PlanState, task: Task, res: RepResult, v: Verdict, ev: CoachEvent[]) {
  const sp = s.spot!;
  const clean = v === 'clean';
  if (task.spot === 'free') {
    const r1 = recordSpotFree(s, res);
    s.spot = r1.state.spot;
    ev.push(...r1.events);
    return;
  }
  if (task.spot === 'away') {
    const c = byId(s, task.chunk);
    if (clean) {
      c.best = Math.max(c.best, task.tempo);
      c.cleans = (c.cleans ?? 0) + 1;
      if (c.tempo < s.target) c.tempo = stepUpBpm(s, c.tempo, marginOf(res), c.best);
    } else if (v === 'not') c.tempo = downBpm(s, c.tempo, 'one', c);
    const left = (sp.away?.left ?? 1) - 1;
    if (left > 0) sp.away = { chunk: c.id, left };
    else {
      sp.away = null;
      sp.stage = 'loop';
      if (sp.lastClean > 0) sp.tempo = Math.min(sp.tempo, sp.lastClean);
      ev.push({ k: 'spotReturn', from: sp.from, to: sp.to, tempo: sp.tempo });
    }
    return;
  }
  if (task.spot === 'join') {
    if (spotBroke(sp, res) && !clean) {
      // the spot itself broke again in the join: back to the loop a mark under the exit tempo (§9: one mark)
      sp.stage = 'loop';
      sp.streak = 0;
      sp.misses = 0;
      sp.joins = [];
      sp.tempo = downBpm(s, sp.goal, 'one', sp);
      ev.push({ k: 'spotBack', from: sp.from, to: sp.to, tempo: sp.tempo });
      return;
    }
    if (clean) {
      sp.misses = 0;
      sp.streak++;
      if (sp.streak < JOIN_AFTER) {
        ev.push({ k: 'spotStreak', n: sp.streak, of: JOIN_AFTER, tempo: sp.goal });
        return;
      }
      sp.streak = 0;
      sp.joins.shift();
      if (sp.joins.length) ev.push({ k: 'spotJoin', from: sp.joins[0][0], to: sp.joins[0][1], tempo: sp.goal });
      else finishSpot(s, ev);
      return;
    }
    // the errors sat elsewhere: the step again at the same tempo (the rest of the piece is played there); after
    // JOIN_STEP_MISSES the block takes over (its own rules see those bars)
    sp.streak = 0;
    sp.misses++;
    if (sp.misses >= JOIN_STEP_MISSES) finishSpot(s, ev);
    else ev.push({ k: 'hold', chunk: task.chunk, tempo: sp.goal });
    return;
  }
  // the loop: climb by the one tempo step up to the exit tempo; SPOT_EXIT clean in a row there
  if (clean) {
    sp.misses = 0;
    sp.holds = 0;
    sp.best = Math.max(sp.best, task.tempo);
    sp.lastClean = task.tempo;
    if (task.tempo >= sp.goal) {
      sp.streak++;
      if (sp.streak < SPOT_EXIT) {
        ev.push({ k: 'spotStreak', n: sp.streak, of: SPOT_EXIT, tempo: sp.goal });
        return;
      }
      sp.streak = 0;
      sp.joins = joinSteps(s, sp);
      if (sp.joins.length) {
        sp.stage = 'join';
        ev.push({ k: 'spotJoin', from: sp.joins[0][0], to: sp.joins[0][1], tempo: sp.goal });
      } else finishSpot(s, ev);
      return;
    }
    sp.streak = 0;
    sp.tempo = Math.min(sp.goal, stepUpBpm(s, task.tempo, marginOf(res), sp.best));
    ev.push({ k: 'spotUp', tempo: sp.tempo, goal: sp.goal });
    return;
  }
  sp.streak = 0;
  if (v === 'almost') {
    // the one rule: "almost" holds; the HOLDS_BACK-th in a row steps back one mark
    sp.holds++;
    if (sp.holds >= HOLDS_BACK) {
      sp.holds = 0;
      sp.tempo = downBpm(s, task.tempo, 'one', task);
      ev.push({ k: 'ease', chunk: task.chunk, tempo: sp.tempo });
    } else ev.push({ k: 'hold', chunk: task.chunk, tempo: sp.tempo });
    return;
  }
  sp.holds = 0;
  sp.misses++;
  // far under "almost" (twice at most), or a miss at the musical floor — nothing slower to go to, and never the same
  // take again at one tempo: an untimed pass after every such miss (the scheduler's rule; In May sim 2026-12-09: capped
  // at two rounds the loop repeated ♩77 indefinitely)
  if ((res.acc < SPOT_FREE_BELOW && sp.rounds < SPOT_FREE_ROUNDS) || task.tempo <= floorOf(s, task)) {
    // rule 2 again: far under "almost" in time — untimed once more, then the loop from where it was
    sp.stage = 'free';
    sp.free = 0;
    sp.freeTakes = 0;
    sp.rounds++;
    sp.misses = 0;
    ev.push({ k: 'spotFree', from: sp.from, to: sp.to, acc: Math.round(res.acc * 100) / 100 });
    return;
  }
  sp.tempo = spotDrop(s, task.tempo, res.acc, sp.lastClean, task);
  if (sp.misses >= SPOT_STALL) {
    // rule 6: stalled — another section for a moment, then back
    const other = awayChunk(s, sp);
    sp.misses = 0;
    if (other) {
      sp.stage = 'away';
      sp.away = { chunk: other.id, left: SPOT_AWAY };
      ev.push({ k: 'spotAway', from: other.from, to: other.to, spotFrom: sp.from, spotTo: sp.to });
      return;
    }
  }
  ev.push({ k: 'slower', chunk: task.chunk, tempo: sp.tempo });
}

/**
 * Record one rep of the current task. `gate.fullRun === false` (the staged flow, piece/stages.ts: the music layer is not
 * passed yet) keeps a clean run of the whole piece at target from counting as one of the two full runs.
 */
export function recordRep(st: PlanState, task: Task, res: RepResult, now: Date, gate?: { fullRun?: boolean }): { state: PlanState; events: CoachEvent[] } {
  const s = clone(st);
  const ev: CoachEvent[] = [];
  const v = repVerdict(res);
  const clean = v === 'clean';
  // (2026-12-08: the wrong notes per bar too, whenever the take knew them — §5 Q8)
  const be = res.barErrors ? Object.fromEntries(Object.entries(res.barErrors).filter(([, n]) => n > 0)) : null;
  // SPEC-REPERTOIRE-READING §5: the span, cold (the first take of the piece in a session: ≥ COLD_GAP_H after its last,
  // owner 2026-12-09), stops and u
  const prevAt = s.log[s.log.length - 1]?.at;
  const cold = coldSince(prevAt, now.getTime());
  // owner 2026-12-10: a missed challenge take costs nothing — no trouble memory, no miss counted (its log entry says so)
  const chal = !!task.bps?.chal;
  // SPEC-PRACTICE-LOOP §3.7: an own slower take is practice (no evidence); an own faster one missed costs nothing
  const own = task.bps?.own;
  const ownNoEv = !!own && (own.kind === 'slow' || !clean);
  // §2.8: continuity as measured (stops, restarts, recovery); a flexible run's u from its reached tempo (the median local
  // tempo, never above the task's)
  const cont = res.continuity;
  const stops = Math.max(res.stopped ? 1 : 0, cont?.stops ?? 0);
  const runBpm = res.reachedBpm && res.reachedBpm > 0 ? Math.min(task.tempo, res.reachedBpm) : task.tempo;
  s.log = [...s.log, { at: now.toISOString(), chunk: task.chunk, tempo: task.tempo, acc: Math.round(res.acc * 1000) / 1000, clean, bar: res.errorBar ?? null, ...(be ? { be } : {}), from: task.from, to: task.to, cold, stops, ...(cont?.restarts ? { restarts: cont.restarts } : {}), ...(cont?.rec !== null && cont?.rec !== undefined ? { rec: cont.rec } : {}), u: Math.round((runBpm / (s.target || task.tempo || 1)) * 1000) / 1000, ...(chal ? { chal: true } : {}), ...(own ? { own: own.kind } : {}) }].slice(-2000);
  const c = byId(s, task.chunk);
  // 2026-12-07, one rule for every multi-chunk task: where did the errors sit? A miss concentrated in one chunk (or bar)
  // works that chunk, not the whole block; a clean take with one chunk under WEAK_PART_ACC is not only a step up
  const parts = partsOf(s, task, res);
  const worstAcc = parts ? Math.min(...parts.map((x) => x.acc)) : res.acc;
  const conc = !parts ? null : clean ? weakFocus(parts, res) : concentration(parts, res);
  const weakClean = clean && !!conc;
  // trouble memory: a failing bar is remembered with the day; clean passes over it count down
  // (on the scheduler it is derived from the log, troubleOf — never stored: SPEC-PRACTICE-LOOP P5)
  const mem: Record<number, Trouble> = s.bps ? {} : (s.trouble ??= {});
  const failBars = new Set<number>();
  // (a burst at the target is a taste of it, never evidence about a bar — 2026-12-08: a one-note burst at ♩140 put bar 1
  // into the trouble memory)
  const evidence = task.kind !== 'burst' && !(chal && !clean) && !ownNoEv;
  if (evidence && !clean && res.errorBar !== null && res.errorBar !== undefined) failBars.add(res.errorBar);
  for (const b of conc?.bars ?? []) failBars.add(b);
  // 2026-12-08: a multi-chunk miss remembers every bar that broke in it (BAR_FAIL_ACC), not only the worst one — the
  // known spots are what rule 1 goes to
  if (evidence && parts && !clean && res.barErrors) for (let b = task.from; b <= task.to; b++) {
    const e = res.barErrors[b] ?? 0;
    const n = res.barNotes?.[b] ?? 0;
    if (e >= 2 && n > 0 && 1 - e / n < BAR_FAIL_ACC) failBars.add(b);
  }
  // written bars (owner 2026-12-09): a later pass's trouble is its written bar's (its first copy's index)
  const wb = (b: number) => writtenBar(s.bps, b);
  for (const b of new Set([...failBars].map(wb))) {
    const t = (mem[b] ??= { fails: 0, clean: 0, days: [] });
    t.fails++;
    t.clean = 0;
    if (!t.days.includes(s.day)) t.days = [...t.days, s.day].slice(-10);
  }
  if (evidence && clean) {
    const failW = new Set([...failBars].map(wb));
    const passed = new Set<number>();
    for (let b = task.from; b <= task.to; b++) passed.add(wb(b));
    for (const b of passed) if (mem[b] && !failW.has(b)) mem[b].clean++;
  }
  // 2026-12-08: a balanced plan's take goes to the scheduler (per-bar evidence, the visit, the zoom-outs); the whole piece at
  // the target still counts its full runs here
  if (isBalanced(s) && task.bps) {
    balancedRep(s, task, res, clean, ev);
    const end = lastBar(s);
    // (a challenge take is no full run: the piece is learned at its target by ordinary runs)
    if (!chal && !own && task.from === 0 && task.to === end && clean && !weakClean && task.tempo >= s.target && gate?.fullRun !== false && !s.fullRuns.includes(s.day)) {
      s.fullRuns = [...s.fullRuns, s.day];
      ev.push({ k: 'fullRun' });
      if (s.fullRuns.length >= 2) {
        s.done = true;
        s.maint = { step: 0, due: addDay(s.day, MAINT_DAYS[0]), runs: 0 };
        ev.push({ k: 'pieceDone' });
      }
    }
    const last9 = s.log.filter((x) => !x.chal).slice(-9);
    if (last9.length === 9) {
      const blk = [0, 3, 6].map((k) => last9.slice(k, k + 3).reduce((a, x) => a + x.acc, 0) / 3);
      if (blk[0] > blk[1] + 0.02 && blk[1] > blk[2] + 0.02) ev.push({ k: 'rest' });
    }
    return { state: s, events: ev };
  }
  // 2026-12-08: a take of the trouble spot goes to its own rules
  if (task.spot && s.spot) {
    spotRep(s, task, res, v, ev);
    return { state: s, events: ev };
  }
  // rule 1: a multi-chunk take that failed in a known spot goes straight to the spot; the block keeps its tempo
  const known = parts && !clean && task.kind !== 'review' ? spotOfTake(s, task, res) : null;
  if (known) {
    if (task.kind === 'warm') s.warm.shift();
    enterSpot(s, c, known, res, task.kind === 'warm' ? c.tempo : Math.max(c.tempo, task.tempo), ev);
    return { state: s, events: ev };
  }
  if (task.kind === 'review') {
    const m = maintOf(s) ?? { step: 0, due: s.day, runs: 0 };
    const step = clean ? Math.min(MAINT_DAYS.length - 1, m.step + 1) : Math.max(0, m.step - 1);
    const days = clean ? MAINT_DAYS[step] : 1;
    s.maint = { step, due: addDay(s.day, days), runs: m.runs + 1 };
    // (SPEC-PRACTICE-LOOP P5: the run's evidence lands in the one scheduler state)
    if (s.bps) balancedReview(s, task, res, clean);
    else s.troubleQueue = [];
    ev.push({ k: 'reviewRun', clean, days });
    return { state: s, events: ev };
  }
  if (task.kind === 'trouble') {
    // two clean takes of the trouble bar retire it for today
    const bar = task.to;
    const lastTwo = s.log.filter((x) => x.chunk === task.chunk).slice(-2);
    if (clean && lastTwo.length === 2 && lastTwo.every((x) => x.clean)) s.troubleQueue = (s.troubleQueue ?? []).filter((x) => x !== bar);
    return { state: s, events: ev };
  }
  /** A weak part of a clean multi-chunk take: a known spot there goes to the spot (rule 1), else the focus. */
  const focusOrSpot = (k: Concentration, cl: boolean) => {
    const sp = cl ? spotOfTake(s, task, res) : null;
    if (sp) enterSpot(s, c, sp, res, task.tempo, ev);
    else startFocus(s, c, k, task.tempo, ev, cl);
  };

  if (task.kind === 'warm') {
    s.warm.shift();
    if (v === 'not') {
      // §9.2b: the one rule's single drop (tempoRule afterMiss), whole ♩, at least 1 ♩ ("almost" holds)
      c.tempo = Math.max(floorOf(s, c), Math.min(c.tempo - 1, afterMiss(c.tempo, s.npb ?? NPB_DEFAULT)));
      ev.push({ k: 'slower', chunk: c.id, tempo: c.tempo });
    }
    // a block's warm-up feeds the same rule: its weak chunk is worked once the warm-ups are through
    if (conc) focusOrSpot(conc, clean);
    return { state: s, events: ev };
  }
  if (task.kind === 'burst') {
    s.burst = null;
    return { state: s, events: ev };
  }
  if (task.kind === 'loop' && s.loop) {
    // one clean take of the bar fixes it; a miss goes slower (never the same take twice at one tempo); three takes at
    // most, then back to the passage whatever happened (no grinding on one bar)
    s.loop = { ...s.loop, takes: (s.loop.takes ?? 0) + 1, clean: s.loop.clean + (clean ? 1 : 0) };
    if (s.loop.clean >= 1 || (s.loop.takes ?? 0) >= 3) {
      s.loop = null;
      ev.push({ k: 'loopDone', chunk: c.id });
      rotateIfDue(s, c, ev);
    } else if (v === 'not') s.loop.tempo = downBpm(s, s.loop.tempo, 'one', { from: s.loop.bar, to: s.loop.bar });
    return { state: s, events: ev };
  }
  if (s.focus && (task.kind === 'chunk' || task.kind === 'spot' || task.kind === 'seam') && task.chunk === (s.focus.stage === 'chunk' ? s.focus.chunk : s.focus.seam)) {
    // the focus: the chunk clean (or FOCUS_TAKES takes), then its seam the same, then back to the block — work the
    // section, then reconnect (SPEC-PIECE §2.5 / §2.6); a miss eases a mark, a rough one loops its bar
    const f = s.focus;
    f.takes++;
    if (clean) {
      c.best = Math.max(c.best, task.tempo);
      c.cleans = (c.cleans ?? 0) + 1;
    }
    if (clean || f.takes >= FOCUS_TAKES) {
      if (f.stage === 'chunk' && f.seam !== f.chunk) {
        s.focus = { ...f, stage: 'seam', takes: 0 };
        ev.push({ k: 'seam', chunk: f.seam });
      } else {
        const blk = s.chunks.find((x) => x.id === f.block);
        s.focus = null;
        if (blk && blk.status === 'open') {
          s.cursor = blk.id;
          s.repsOnCursor = 0;
          s.upsInRow = 0;
        }
        ev.push({ k: 'reconnect', chunk: f.block, tempo: blk?.tempo ?? task.tempo });
      }
    } else if (v === 'almost') {
      // the one rule: "almost" holds the tempo
      ev.push({ k: 'hold', chunk: c.id, tempo: f.tempo });
    } else {
      f.tempo = downBpm(s, f.tempo, 'one', c);
      if (f.stage === 'chunk' && res.errorBar !== null && res.errorBar !== undefined && res.errorBar >= c.from && res.errorBar <= c.to) {
        s.loop = { chunk: c.id, bar: res.errorBar, tempo: downBpm(s, task.tempo, 'two', task), clean: 0, takes: 0 };
        ev.push({ k: 'stepBack', chunk: c.id, bar: res.errorBar, tempo: s.loop.tempo });
      } else ev.push({ k: 'ease', chunk: c.id, tempo: f.tempo });
    }
    return { state: s, events: ev };
  }

  s.repsOnCursor++;
  c.recent = [...c.recent, clean].slice(-5);
  if (clean) {
    // every clean take rises (or, at the target, finishes the passage)
    c.fails = 0;
    c.downs = 0;
    c.holds = 0;
    c.cleans = (c.cleans ?? 0) + 1;
    c.best = Math.max(c.best, c.tempo);
    const isWhole = c.kind === 'join' && c.from === 0 && c.to === lastBar(s);
    if (c.tempo >= s.target) {
      // the whole piece stays open until two clean full runs on different days (below)
      if (c.status !== 'done' && !isWhole) {
        c.status = 'done';
        ev.push({ k: 'chunkDone', chunk: c.id });
      }
    } else {
      const m = marginOf(res);
      const from = c.tempo;
      c.tempo = stepUpBpm(s, c.tempo, m, c.best);
      s.upsInRow++;
      s.totalUps++;
      ev.push({ k: 'stepUp', chunk: c.id, tempo: c.tempo, ...(m >= 0.85 && c.tempo - from >= 3 ? { big: true } : {}) });
      if (s.totalUps % BURST_EVERY === 0 && c.kind !== 'seam' && c.tempo < s.target && c.tempo >= BURST_FROM * s.target) {
        s.burst = { chunk: c.id };
        ev.push({ k: 'burst', chunk: c.id });
      }
    }
    grow(s, c, ev);
    if (conc) focusOrSpot(conc, true);
  } else if (v !== 'almost' && floorFree(s, c, task, res, ev)) {
    /* a miss at the floor, wherever its errors sat: untimed (the focus could only go slower) */
  } else if (conc) {
    // the errors sat in one chunk: the block a mark slower (§9: never more), and that chunk is worked first
    c.fails = 0;
    c.downs++;
    c.tempo = downBpm(s, c.tempo, 'one', c);
    startFocus(s, c, conc, task.tempo, ev, false);
  } else if (v === 'almost' && verdictOf({ right: worstAcc, profile: 'piece' }) !== 'not') {
    // "almost" (the one verdict) at the scale of the worst chunk too, not only the whole passage (a 40-bar block's 90 %
    // hides a broken bar): the one rule holds the tempo; the HOLDS_BACK-th "almost" in a row steps back one mark (never
    // the same take twice at one tempo indefinitely)
    c.holds = (c.holds ?? 0) + 1;
    if (c.holds >= HOLDS_BACK && floorFree(s, c, task, res, ev)) c.holds = 0;
    else if (c.holds >= HOLDS_BACK) {
      c.holds = 0;
      c.tempo = downBpm(s, c.tempo, 'one', c);
      ev.push({ k: 'ease', chunk: c.id, tempo: c.tempo });
    } else ev.push({ k: 'hold', chunk: c.id, tempo: c.tempo });
  } else {
    // a miss (the one verdict's "not")
    c.fails = 0;
    c.holds = 0;
    c.downs++;
    if (floorFree(s, c, task, res, ev)) {
      /* untimed at the floor */
    } else if (res.errorBar !== null && res.errorBar !== undefined) {
      // a note problem: the bar with the error, slower, once clean
      s.loop = { chunk: c.id, bar: Math.max(c.from, Math.min(c.to, res.errorBar)), tempo: downBpm(s, c.tempo, 'two', c), clean: 0, takes: 0 };
      ev.push({ k: 'stepBack', chunk: c.id, bar: s.loop.bar, tempo: s.loop.tempo });
      c.tempo = downBpm(s, c.tempo, 'one', c);
    } else {
      // a time problem across the passage: the whole passage slower
      c.tempo = downBpm(s, c.tempo, 'two', c);
      ev.push({ k: 'slower', chunk: c.id, tempo: c.tempo });
    }
  }

  // Whole piece at target: a clean full run counts once per day; two days → done.
  const whole = s.chunks.find((x) => x.kind === 'join' && x.from === 0 && x.to === lastBar(s));
  // (played at the target: the take's own tempo, not the tempo the clean take just stepped up to — §9.2b's step lands
  // exactly on the target, so a clean run under it would otherwise count as a full run at it)
  // (a run with one chunk under WEAK_PART_ACC is clean by the share, but not a performance run)
  if (whole && whole.id === c.id && clean && !weakClean && task.tempo >= s.target && gate?.fullRun !== false && !s.fullRuns.includes(s.day)) {
    s.fullRuns = [...s.fullRuns, s.day];
    ev.push({ k: 'fullRun' });
    if (s.fullRuns.length >= 2) {
      s.done = true;
      s.maint = { step: 0, due: addDay(s.day, MAINT_DAYS[0]), runs: 0 };
      ev.push({ k: 'pieceDone' });
      return { state: s, events: ev };
    }
  }

  rotateIfDue(s, c, ev);

  // Fatigue: the last 9 reps in 3 blocks, each block worse than the one before → suggest a break.
  const last = s.log.slice(-9);
  if (last.length === 9) {
    const blk = [0, 3, 6].map((k) => last.slice(k, k + 3).reduce((a, x) => a + x.acc, 0) / 3);
    if (blk[0] > blk[1] + 0.02 && blk[1] > blk[2] + 0.02) ev.push({ k: 'rest' });
  }
  return { state: s, events: ev };
}

const lastBar = (s: PlanState) => Math.max(...s.chunks.filter((c) => c.kind === 'chunk' || c.kind === 'spot').map((c) => c.to));

/**
 * Interleave (and fatigue): after TAKE_CAP takes in a row on one passage, or when it is done, move on — to the weakest
 * other open passage, else the next new chunk (opened early) — and come back to this one later. Waits for a loop to end.
 */
function rotateIfDue(s: PlanState, c: Chunk, ev: CoachEvent[]) {
  const due = s.repsOnCursor >= TAKE_CAP;
  if (!(due || c.status === 'done') || s.loop || s.focus || s.cursor !== c.id) return;
  const w = weakest(s, c.id) ?? openNext(s, c);
  if (w) {
    s.cursor = w.id;
    s.upsInRow = 0;
    s.repsOnCursor = 0;
    ev.push({ k: 'rotate', chunk: w.id });
    return;
  }
  if (c.status === 'done') {
    const any = s.chunks.find((x) => x.status === 'open');
    if (any) s.cursor = any.id;
  }
  s.repsOnCursor = 0;
}

/** The next locked base chunk in learning order, opened now (rotation when nothing else is open). */
function openNext(s: PlanState, c: Chunk): Chunk | null {
  // even a passage not yet clean is left for a while: fresh material, then back to it (no grinding)
  const next = s.order.map((id) => byId(s, id)).find((b) => b.status === 'locked');
  if (!next) return null;
  next.status = 'open';
  if (c.best > 0) next.tempo = Math.max(next.tempo, Math.min(downBpm(s, c.best, 'two', c), s.target));
  if (next.kind === 'spot' && c.best > 0) next.tempo = underBpm(s, next.tempo, next);
  return next;
}

/** After a clean take: open the next base chunk, then a seam, then the joined block. */
function grow(s: PlanState, c: Chunk, ev: CoachEvent[]) {
  const base = s.order.map((id) => byId(s, id));
  const idx = base.findIndex((b) => b.id === c.id);
  // 1. the next base chunk opens when this one reaches 70 % of the target
  if (idx >= 0 && share(s, c) >= UNLOCK_AT) {
    const next = base[idx + 1];
    if (next && next.status === 'locked') {
      next.status = 'open';
      next.tempo = Math.max(next.tempo, Math.min(downBpm(s, c.tempo, 'two', c), s.target));
      if (next.kind === 'spot') next.tempo = underBpm(s, next.tempo, next);
      s.cursor = next.id;
      s.upsInRow = 0;
      s.repsOnCursor = 0;
      ev.push({ k: 'newChunk', chunk: next.id });
      return;
    }
  }
  // 2. a base chunk that just passed its first step, and whose predecessor is open → the seam between them
  if (idx > 0 && (c.cleans ?? 0) >= JOIN_AFTER) {
    const prev = base[idx - 1];
    const [a, b] = prev.from < c.from ? [prev, c] : [c, prev];
    const seamId = `s${a.id}-${b.id}`;
    if (!s.chunks.some((x) => x.id === seamId)) {
      s.chunks.push({ id: seamId, kind: 'seam', from: a.to, to: b.from, tempo: Math.min(a.tempo, b.tempo), status: 'open', recent: [], fails: 0, downs: 0, best: 0 });
      s.cursor = seamId;
      s.upsInRow = 0;
      s.repsOnCursor = 0;
      ev.push({ k: 'seam', chunk: seamId });
      return;
    }
  }
  // 3. a seam that passed → the joined block of everything learned so far (replaces the previous join)
  if (c.kind === 'seam' && (c.cleans ?? 0) >= JOIN_AFTER) {
    const learned = base.filter((b) => b.status !== 'locked');
    const from = Math.min(...learned.map((b) => b.from));
    const to = Math.max(...learned.map((b) => b.to));
    const joinId = `j${from}-${to}`;
    if (!s.chunks.some((x) => x.id === joinId)) {
      for (const old of s.chunks) if (old.kind === 'join' && old.status === 'open') old.status = 'done';
      c.status = 'done';
      s.chunks.push({ id: joinId, kind: 'join', from, to, tempo: Math.min(...learned.map((b) => b.tempo)), status: 'open', recent: [], fails: 0, downs: 0, best: 0 });
      s.cursor = joinId;
      s.upsInRow = 0;
      s.repsOnCursor = 0;
      ev.push({ k: 'join', chunk: joinId });
    }
  }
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
