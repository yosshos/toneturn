// "Learn a piece, start to finish" (RESEARCH-CLASSICAL-PIECES-2026-12-01 §3, owner 2026-12-01): the ten stages around
// the piece coach. The coach (coach.ts) already runs the tempo ladder, the joins, the full runs and the review; this
// module adds what comes before and after, each stage measured and gated:
//   0 meet the piece   — listen, see the map (sections, chunks, target tempo); one tap opens the work
//   1 read-through     — one untimed wait-mode pass per chunk; its accuracy sets the start tempo and whether hands
//                        separate is needed (data only, no pass / fail)
//   2 hands separate   — only where needed (probe < 80 % or a hard spot): each hand 1 clean untimed pass
//   3 rubato, HT       — owner rule "rubato then tempo": clean untimed passes hands together open the ladder (required):
//                        1 after a fluent read-through (≥ 95 %, both hands), else 2 (owner 2026-12-02: no grinding)
//   4 tempo ladder     — coach.ts (built)
//   5 joins, sections  — coach.ts (built)
//   6 music layer      — from 80 % of the target: 2 reps (not necessarily in a row) with every touch line passed (dynamics, articulation,
//                        pedal, graded on MIDI); a chunk without written marks has nothing to pass
//   7 performance runs — 1 clean full run at or above the target (coach.ts LEARN_RUNS, owner 2026-12-13); they count only once the music layer is passed
//   8 memory           — an optional mark, never a gate: cold (8 h since the last practice), score hidden, 3 random
//                        cue starts clean + 1 full run from memory
//   9 review           — coach.ts maintenance (built)
// Plans begun before the flow existed keep their progress: a chunk whose ladder has started skips stages 1–3. Pure.

import { VERDICT_PROFILES } from '../verdict/bar';
import { barKeys } from '../practice/material';
import { floorOf, fullRunsOf, nextTask, recordRep, recordSpotFree, repClean, type CoachEvent, type PlanState, type RepResult, type Task } from './coach';
import { balancedFirst, balancedStartAt, isBalanced } from './balanced';
import { pieceFluentStart, pieceStartBpm, PIECE_START_SHARE, repeatStartBpm } from '../tempo/start';
import type { Piece } from './score';
import { noteHandTake, OTHER, turnOver, type HandState } from '../practice/handTurn';
import { creditedReadingTier } from '../measure/readingTier';

export type StageId = 'meet' | 'probe' | 'hands' | 'rubato' | 'ladder' | 'joins' | 'music' | 'runs' | 'memory' | 'review';
export const STAGES: StageId[] = ['meet', 'probe', 'hands', 'rubato', 'ladder', 'joins', 'music', 'runs', 'memory', 'review'];
export type PreStage = 'probe' | 'hands-R' | 'hands-L' | 'rubato';

// ⚙ gates (defaults; a teacher may override later, SPEC-PIECE §4)
/** Below this read-through accuracy a chunk gets hands separate first. */
export const HANDS_BELOW = 0.8;
/** Clean untimed passes per hand (stage 2) and hands together (stage 3; 1 after a fluent read-through, rubatoNeed). */
export const HS_PASSES = 1;
export const RUBATO_PASSES = 2;
/** A read-through this good (hands together) needs one rubato pass, not two. */
export const FLUENT_PROBE = 0.95;
/** The music layer starts at this share of the target tempo and needs this many good reps in a row. */
export const MUSIC_FROM = 0.8;
export const MUSIC_STREAK = 2;
/** Memory: hours since the last practice of the piece (cold), random starts, attempts per session. */
export const MEMORY_COLD_H = 8;
export const MEMORY_STARTS = 3;
export const MEMORY_MAX_FAILS = 3;

export interface ChunkFlow {
  /** Read-through accuracy (stage 1). */
  probe?: number;
  /** Hands separate needed (stage 2). */
  hands?: boolean;
  /** Clean untimed passes: right hand, left hand, hands together. */
  R?: number;
  L?: number;
  rubato?: number;
  /** Owner 2026-12-24 (practice/handTurn.ts, the one rule of every module): the time each hand has worked alone on the passage, while a
   *  hand's clean pass is still owed. Dropped once both hands have theirs. */
  hs?: HandState;
  /** The music layer (stage 6): good reps so far (a miss no longer resets it), passed, the touch line to work on. */
  music?: { streak: number; done: boolean; focus?: string };
}
export interface MemorySession {
  startedAt: string;
  /** 8 h since the last practice when the session began (only a cold session earns the mark). */
  cold: boolean;
  /** Cue bars in the order drawn. */
  cues: number[];
  /** Index of the cue being tried. */
  at: number;
  /** Cue bars played clean from memory. */
  starts: number[];
  fails: number;
  /** The full run from memory was clean. */
  full: boolean;
}
export interface FlowState {
  v: 1;
  met: boolean;
  timing: 'strict' | 'flexible';
  /** Chunk ids (base chunks) whose bars carry written marks (dynamics, articulation, slurs, pedal). */
  marked: string[];
  chunks: Record<string, ChunkFlow>;
  memory: { earned?: string; session?: MemorySession };
  /**
   * SPEC-SESSION-SUMMARY §2.4 ("Practise these bars", review S3): a chosen bar → clean untimed passes it still needs
   * before its ladder (the same rubato-then-tempo order as a chunk or a spot). Absent / 0: straight to the ladder.
   */
  slow?: Record<string, number>;
  /** SPEC-REPERTOIRE-READING §3.1 (P5): the piece was met with "Read it first" (nothing heard before): each passage's
   *  read-through is a fresh Sight-reading attempt. A listen on the meet page (`heard`) forfeits it (allowed, costs only
   *  the reading credit). */
  read?: boolean;
  heard?: boolean;
  /** §3.1 forfeit per passage (2026-12-10): bar ranges listened to between takes before their first read-through — a
   *  read-through touching one of them is no Sight-reading attempt (the take screen's Listen). */
  heardBars?: [number, number][];
  /** Owner 2026-12-13 (on-demand Listen, piece/listen.ts): every bar range listened to — the map's "heard" mark. Never
   *  read by the stages, the ladder, the pass rule or the learned rule (listening never moves piece progress). */
  listened?: [number, number][];
  /** The one-time line "You listened to bars …, so playing them now counts as practice" was shown for this piece. */
  listenNote?: true;
}

export type FlowEvent =
  | { k: 'probe'; chunk: string; acc: number; hands: boolean; tempo: number }
  | { k: 'handDone'; chunk: string; hand: 'R' | 'L' }
  /** Owner 2026-12-18: a hand-separate pass played with both hands, both clean: the other hand's pass (and a hands-together pass, when the hands are done) counted by the same take. */
  | { k: 'handsBoth'; chunk: string; asked: 'R' | 'L' }
  | { k: 'rubatoDone'; chunk: string }
  /** A clean free pass set the passage's timed start: played at ♩`free`, timed from ♩`tempo` (owner 2026-12-09). */
  | { k: 'freeStart'; chunk: string; free: number; tempo: number; from?: number; to?: number }
  | { k: 'prePass'; chunk: string; stage: PreStage; n: number; of: number }
  | { k: 'preMiss'; chunk: string; stage: PreStage }
  | { k: 'musicOn'; chunk: string }
  | { k: 'musicDone'; chunk: string }
  | { k: 'musicFirst' }
  | { k: 'memoryStart'; clean: boolean; n: number }
  | { k: 'memoryRun'; clean: boolean }
  | { k: 'memoryEarned' }
  | { k: 'memoryWarm' }
  | { k: 'memoryRetry' }
  /** Owner 2026-12-13 (Melody in F): the next take is new material's untimed stage, on other bars than the coach's own move
   *  — said in place of that move, so the line names the bars the screen marks and grades. */
  | { k: 'newFirst'; chunk: string; from: number; to: number; pre: PreStage };

export interface FlowTask {
  stage: StageId;
  /** The bars to play (null on the meet page, or when nothing is due). */
  task: Task | null;
  /** Stages 1–3: an untimed pass of this kind (wait mode; slow and click-free on the microphone). */
  pre?: PreStage;
  /** Stage 8: a memory take (score hidden). */
  memory?: 'start' | 'run';
  /** Stage 6 (owner 2026-12-15): this is the first music-layer take of a chunk in the task — "now the music too" is shown and
   *  said once per chunk, never on every take (the chunk's music state exists from its first graded take). */
  musicNew?: boolean;
}

// ---------------------------------------------------------------- set-up

const isBase = (s: PlanState, id: string) => s.order.includes(id);
const lastBarOf = (s: PlanState) => Math.max(...s.chunks.filter((c) => c.kind === 'chunk' || c.kind === 'spot').map((c) => c.to));

/** Bars [from, to] carry something the music layer grades (a dynamic, hairpin, accent, staccato, slur, sf / fp, pedal). */
export function hasMarks(p: Piece, from: number, to: number): boolean {
  const t0 = p.bars[from]?.start ?? 0;
  const t1 = (p.bars[to]?.start ?? t0) + (p.bars[to]?.beats ?? 0);
  if ((p.pedal ?? []).some((x) => x.start < t1 && x.end > t0)) return true;
  return p.notes.some((n) => n.bar >= from && n.bar <= to && (!!n.dyn || !!n.hair || !!n.accent || !!n.staccato || n.slur !== undefined || !!n.sub));
}

export function initFlow(p: Piece, plan: PlanState, timing: 'strict' | 'flexible' = 'strict', met = false): FlowState {
  const marked = plan.chunks.filter((c) => isBase(plan, c.id) && hasMarks(p, c.from, c.to)).map((c) => c.id);
  return { v: 1, met, timing, marked, chunks: {}, memory: {} };
}
/** A plan from before the flow: its started chunks are past stages 1–3; the meet page is behind it. */
export function flowFor(p: Piece, plan: PlanState, flow: FlowState | undefined, timing: 'strict' | 'flexible' = 'strict'): FlowState {
  if (flow) return flow;
  return initFlow(p, plan, timing, plan.log.length > 0);
}

const cf = (f: FlowState, id: string): ChunkFlow => f.chunks[id] ?? {};
/** Clean rubato passes a chunk needs: one after a fluent read-through, else RUBATO_PASSES. */
export const rubatoNeed = (c: ChunkFlow): number => ((c.probe ?? 0) >= FLUENT_PROBE && !c.hands ? 1 : RUBATO_PASSES);
const withChunk = (f: FlowState, id: string, c: ChunkFlow): FlowState => ({ ...f, chunks: { ...f.chunks, [id]: c } });
const bothHands = (p: Piece, from: number, to: number) => {
  const ns = p.notes.filter((n) => n.bar >= from && n.bar <= to);
  return ns.some((n) => n.hand === 'R') && ns.some((n) => n.hand === 'L');
};

// ---------------------------------------------------------------- what to play

/** The pre-ladder stage a base chunk still needs (null = its ladder may run). */
export function preStageOf(plan: PlanState, flow: FlowState, p: Piece, chunkId: string): PreStage | null {
  const c = plan.chunks.find((x) => x.id === chunkId);
  // (a locked chunk the scheduler serves is new material too: the plan's statuses follow the scheduler only after a timed
  // take — owner 2026-12-13, Melody in F: bars 5–8 were asked with the click while still "locked", never read untimed)
  if (!c || !isBase(plan, c.id) || c.best > 0 || c.status === 'done') return null;
  // Owner 2026-12-04 (the Minuet, "at bar 16 it sent me back to bars 1–4, no tempo"): the repeat is played out in
  // performance order, so bars 17–20 are bars 1–4 again — a new chunk with no flow of its own, back to the untimed
  // stages. Music already learned is not new material: its untimed stages are the first time's.
  // ...only when another copy really is past them: a locked copy (a "start from the end" plan meets the repeat first)
  // is not learned yet, so this one goes through the untimed stages itself (review B1). Either direction (review 2
  // S2): in a backward plan the later copy is learned first, and the earlier copy then skips its untimed stages too.
  // sameMusic is the whole class of copies, so each copy's own state is checked once — linear, no recursion (review 3 N2)
  const learned = (x: PlanState['chunks'][number]) => x.best > 0 || x.status === 'done' || (x.status === 'open' && ownPre(flow, p, x) === null);
  if (sameMusic(plan, p, c.id).some(learned)) return null;
  return ownPre(flow, p, c);
}
/** A chunk's own untimed stages, from its own flow only (its copies aside). */
function ownPre(flow: FlowState, p: Piece, c: PlanState['chunks'][number]): PreStage | null {
  const s = cf(flow, c.id);
  if (s.probe === undefined) return 'probe';
  if (s.hands && bothHands(p, c.from, c.to)) {
    const r = (s.R ?? 0) < HS_PASSES;
    const l = (s.L ?? 0) < HS_PASSES;
    // the right hand first; a hand whose clean pass does not come gives the turn to the other one after its share of time, and gets
    // it back the same way (practice/handTurn.ts turnOver)
    if (r && l) {
      const h = s.hs?.run?.h ?? 'R';
      const next = turnOver(s.hs, { ex: c.id, h, shares: { R: 1, L: 1 }, left: Infinity }) ? OTHER[h] : h;
      return next === 'R' ? 'hands-R' : 'hands-L';
    }
    if (r) return 'hands-R';
    if (l) return 'hands-L';
  }
  if ((s.rubato ?? 0) < rubatoNeed(s)) return 'rubato';
  return null;
}

/** Bars from..to hold the same material as bars at..at + (to − from), bar by bar (practice/material.ts: the one identity —
 *  pitch, onset, written duration and hand; dynamics and fingering left out), and hold notes at all. */
const sameAs = (p: Piece, from: number, to: number, at: number): boolean => {
  const k = barKeys(p);
  let notes = false;
  for (let i = 0; i <= to - from; i++) {
    if (k[from + i] === undefined || k[from + i] !== k[at + i]) return false;
    if (!notes && p.notes.some((n) => n.bar === from + i)) notes = true;
  }
  return notes;
};
/**
 * An earlier base chunk with the same music (a repeat played out in performance order, the same bars printed again):
 * the first one, or null. Pure.
 */
export function repeatOf(plan: PlanState, p: Piece, chunkId: string): PlanState['chunks'][number] | null {
  const c = plan.chunks.find((x) => x.id === chunkId);
  if (!c || !isBase(plan, c.id)) return null;
  return plan.chunks.filter((x) => x.id !== c.id && isBase(plan, x.id) && x.from < c.from && x.to - x.from === c.to - c.from).sort((a, b) => a.from - b.from).find((x) => sameAs(p, c.from, c.to, x.from)) ?? null;
}

/** Every other base chunk with the same music, in either direction (the repeat's copies), first bars first. Pure. */
export function sameMusic(plan: PlanState, p: Piece, chunkId: string): PlanState['chunks'] {
  const c = plan.chunks.find((x) => x.id === chunkId);
  if (!c || !isBase(plan, c.id)) return [];
  return plan.chunks.filter((x) => x.id !== c.id && isBase(plan, x.id) && x.to - x.from === c.to - c.from && sameAs(p, c.from, c.to, x.from)).sort((a, b) => a.from - b.from);
}

/**
 * Owner 2026-12-04 (round-1 N5): a repeat that goes to the tempo ladder starts at the tempo its learned copy already
 * reached (the best clean tempo of any same-music copy, either direction), clamped to the target — not at the normal
 * unlock tempo. Only an open base chunk with no clean tempo and no timed take of its own is raised (a chunk that has
 * been slowed down on its own ladder keeps its tempo); a copy with no clean tempo yet changes nothing. Pure; returns
 * the same plan when nothing changes.
 */
export function seedRepeatTempo(plan: PlanState, p: Piece): PlanState {
  let out: PlanState['chunks'] | null = null;
  plan.chunks.forEach((c, i) => {
    if (c.status !== 'open' || c.best > 0 || !isBase(plan, c.id) || plan.log.some((x) => x.chunk === c.id)) return;
    const reached = Math.max(0, ...sameMusic(plan, p, c.id).map((x) => x.best));
    if (reached <= 0) return;
    const t = repeatStartBpm(plan.target, reached);
    if (t <= c.tempo) return;
    out ??= [...plan.chunks];
    out[i] = { ...c, tempo: t };
  });
  return out ? { ...plan, chunks: out } : plan;
}

/** The music layer is on for a chunk / join task (≥ 80 % of the target, written marks in its bars, not yet passed). */
export function musicOn(plan: PlanState, flow: FlowState, t: Task): boolean {
  if (t.tempo < MUSIC_FROM * plan.target) return false;
  return baseIn(plan, t.from, t.to).some((c) => flow.marked.includes(c.id) && !cf(flow, c.id).music?.done);
}
const baseIn = (plan: PlanState, from: number, to: number) => plan.chunks.filter((c) => isBase(plan, c.id) && c.from >= from && c.to <= to);
/** Every marked chunk passed its music layer (the full runs count from then on). */
export const musicReady = (flow: FlowState): boolean => flow.marked.every((id) => !!cf(flow, id).music?.done);

/** The next thing to do, with its stage. */
export function flowTask(plan: PlanState, flow: FlowState, p: Piece): FlowTask {
  const ft = flowTaskBase(plan, flow, p);
  if (ft.stage !== 'music' || !ft.task) return ft;
  return baseIn(plan, ft.task.from, ft.task.to).some((c) => flow.marked.includes(c.id) && !cf(flow, c.id).music) ? { ...ft, musicNew: true } : ft;
}
function flowTaskBase(plan: PlanState, flow: FlowState, p: Piece): FlowTask {
  if (!flow.met) return { stage: 'meet', task: null };
  const ms = flow.memory.session;
  if (ms) return memoryTask(plan, flow, p);
  const t = nextTask(plan);
  if (!t) return { stage: plan.done ? 'review' : 'runs', task: null };
  // 2026-12-08: the trouble spot's untimed pass (rubato then tempo, on just those bars — even mid-piece)
  if (t.spot === 'free') return { stage: 'rubato', task: t, pre: 'rubato' };
  if (t.spot === 'loop') return { stage: 'ladder', task: t };
  // a bar chosen from the summary that stopped (or was never clean slowly): untimed first, then its ladder (review S3)
  if (t.kind === 'trouble' && (flow.slow?.[t.to] ?? 0) > 0) return { stage: 'rubato', task: t, pre: 'rubato' };
  if (t.kind === 'review' || (plan.done && t.kind === 'trouble')) return { stage: 'review', task: t };
  // owner 2026-12-13 (Melody in F: bars 5–8 with the click after only bars 1–4 were read, then "from the start" over bars
  // 1–16, half of them never played): new material always goes untimed first — no timed take, join or run covers a bar
  // whose untimed stages are still owed; those stages come first, and a passage whose stages began finishes them in a row
  const owed = unmetFirst(plan, flow, p, t);
  if (owed) return owed;
  if (t.kind === 'chunk' || t.kind === 'spot') {
    const pre = preStageOf(plan, flow, p, t.chunk);
    if (pre) return { stage: pre === 'probe' ? 'probe' : pre === 'rubato' ? 'rubato' : 'hands', task: t, pre };
  }
  const whole = t.kind === 'join' && t.from === 0 && t.to === lastBarOf(plan);
  if (whole && t.tempo >= plan.target) return { stage: musicOn(plan, flow, t) ? 'music' : 'runs', task: t };
  if (musicOn(plan, flow, t) && !t.spot) return { stage: 'music', task: t };
  if (t.kind === 'seam' || t.kind === 'join') return { stage: 'joins', task: t };
  return { stage: 'ladder', task: t };
}

/** The base chunks in bar order. */
const basesOf = (plan: PlanState) => plan.order.map((id) => plan.chunks.find((c) => c.id === id)).filter((c): c is PlanState['chunks'][number] => !!c).sort((a, b) => a.from - b.from);
/**
 * The untimed stage owed before the coach's timed task `t` (owner 2026-12-13, rubato then tempo, piece-spot-fix): a base
 * chunk whose untimed stages began and are not done (they run in a row), else the first chunk inside `t`'s bars still owed
 * them — or null (the task may run). The chunk's own task is left to the normal path (its stage is the same). Pure.
 */
export function unmetFirst(plan: PlanState, flow: FlowState, p: Piece, t: Pick<Task, 'chunk' | 'kind' | 'from' | 'to' | 'bps'>): FlowTask | null {
  if (plan.done) return null;
  const bs = basesOf(plan);
  const owedOf = (c: PlanState['chunks'][number]) => preStageOf(plan, flow, p, c.id);
  const started = bs.find((c) => cf(flow, c.id).probe !== undefined && owedOf(c) !== null);
  const c = started ?? bs.find((x) => x.from <= t.to && x.to >= t.from && owedOf(x) !== null);
  if (!c) return null;
  if (c.id === t.chunk && (t.kind === 'chunk' || t.kind === 'spot')) return null;
  const pre = owedOf(c)!;
  const seg = `U${bs.indexOf(c)}`;
  const task: Task = { chunk: c.id, kind: c.kind === 'spot' ? 'spot' : 'chunk', from: c.from, to: c.to, tempo: c.tempo, ...(t.bps ? { bps: { seg, why: 'new' as const, zoom: false, ctx: false } } : {}) };
  return { stage: pre === 'probe' ? 'probe' : pre === 'rubato' ? 'rubato' : 'hands', task, pre };
}

/**
 * Owner 2026-12-13 (Melody in F, "now I'll add measures 17–20" while other bars were marked): announced = marked = graded.
 * After a take, when the next flow task is an untimed stage on other bars than the bars just played and than the coach's
 * own next move, the events get a `newFirst` naming them (its line goes first). Pure.
 */
export function withNextUp<E extends { k: string }>(plan: PlanState, flow: FlowState, p: Piece, events0: E[], played: { from: number; to: number }): (E | FlowEvent)[] {
  const ft = flowTask(plan, flow, p);
  // "From here the music counts too" is said only when the music stage really starts: a missed take at the music tempo that
  // sends the learner back to an untimed pass (or down the ladder) is not the start of anything
  const events = ft.stage === 'music' ? events0 : events0.filter((e) => e.k !== 'musicOn');
  const t = ft.task;
  if (!t || !ft.pre || ft.memory || t.spot === 'free') return events;
  if (t.from === played.from && t.to === played.to) return events;
  const own = nextTask(plan);
  if (own && own.from === t.from && own.to === t.to) return events;
  return [...events, { k: 'newFirst', chunk: t.chunk, from: t.from, to: t.to, pre: ft.pre }];
}

// ---------------------------------------------------------------- recording

/** Meet the piece done (stage 0). `read`: met with "Read it first" — the read-throughs count for reading unless the
 *  piece was heard first (§3.1). */
export const meet = (f: FlowState, read = false): FlowState => ({ ...f, met: true, ...(read && !f.heard ? { read: true } : {}) });
/** A listen on the meet page (§3.1 forfeit: a demo or listen of the same notes before the take). */
export const heardOnMeet = (f: FlowState): FlowState => (f.heard ? f : { ...f, heard: true });
/** Bars `from`–`to` listened to before their first read-through (§3.1 forfeit for that passage). */
export const heardIn = (f: FlowState, from: number, to: number): boolean => (f.heardBars ?? []).some(([a, b]) => a <= to && b >= from);
/**
 * Would a listen of bars `from`–`to` now cost reading credit (§3.1)? Only while the piece reads first, nothing was heard on
 * the meet page, and some bar of the passage has had no first read-through yet (plan.reads) — after its first read-through
 * listening is free. The take screen shows its note while this holds.
 */
export function listenCostsRead(plan: Pick<PlanState, 'reads'>, f: FlowState, from: number, to: number): boolean {
  if (!f.read || f.heard) return false;
  for (let b = from; b <= to; b++) if (!(plan.reads ?? []).some((x) => x.from <= b && x.to >= b)) return true;
  return false;
}
/** A listen of bars `from`–`to` between takes: forfeits their first read's credit while it would cost one (§3.1). */
export function heardPassage(plan: Pick<PlanState, 'reads'>, f: FlowState, from: number, to: number): FlowState {
  if (!listenCostsRead(plan, f, from, to) || (f.heardBars ?? []).some(([a, b]) => a <= from && b >= to)) return f;
  return { ...f, heardBars: [...(f.heardBars ?? []), [from, to]] };
}

/** §3.4 clean for a first-contact take: notes ≥ 85 % (key-signature misses counted), no stop. */
export const READ_CLEAN_ACC = VERDICT_PROFILES.sight.clean;

/** One untimed pass (stages 1–3): accuracy and whether the player stopped. */
/**
 * The timed start from a free pass (owner 2026-12-09, "In May": free at ♩100, timed at ♩36): clean and measured — 87 % of
 * the tempo played (at least 90 % of the target when it was played at the target or faster), never under the passage's
 * floor nor over the target; not clean (or not measured) — the floor or the start share (the profile prior's share,
 * takes/piecePrior.ts, else 55 % of the target), whichever is higher. Pure.
 */
export function freeStartBpm(plan: Pick<PlanState, 'target' | 'npb' | 'barFloor' | 'prior' | 'entry'>, at: { from: number; to: number }, free: number | null | undefined, clean: boolean, startPct = plan.entry ?? plan.prior?.share ?? PIECE_START_SHARE): number {
  // the tempo engine's piece start (tempo/start.ts pieceStartBpm), the passage's musical floor as its density floor
  return pieceStartBpm(plan.target, floorOf(plan, at), free, clean, startPct);
}

export function recordPre(plan: PlanState, flow: FlowState, chunkId: string, pre: PreStage, r: { acc: number; stopped?: boolean; bpm?: number | null; /** How long the pass took (ms). */ ms?: number }, o: { bar?: number; /** §3.1 (P5): the passage's reading tier and the time — a first read is kept when the flow reads first. */ read?: { tier: number; at: string } } = {}): { plan: PlanState; flow: FlowState; events: FlowEvent[] } {
  const s = { ...cf(flow, chunkId) };
  const ev: FlowEvent[] = [];
  const clean = repClean({ acc: r.acc, timingOk: true, stopped: r.stopped });
  // a chosen bar's untimed passes (flow.slow): counted on the bar, the chunk's own stages untouched
  const left = o.bar !== undefined ? flow.slow?.[o.bar] ?? 0 : 0;
  if (o.bar !== undefined && left > 0) {
    if (!clean) return { plan, flow, events: [{ k: 'preMiss', chunk: chunkId, stage: 'rubato' }] };
    const slow = { ...flow.slow };
    if (left > 1) slow[o.bar] = left - 1;
    else delete slow[o.bar];
    const of = RUBATO_PASSES;
    ev.push(left > 1 ? { k: 'prePass', chunk: chunkId, stage: 'rubato', n: of - left + 1, of } : { k: 'rubatoDone', chunk: chunkId });
    return { plan, flow: { ...flow, slow }, events: ev };
  }
  let pl = plan;
  if (pre === 'probe') {
    s.probe = Math.round(r.acc * 1000) / 1000;
    const c = plan.chunks.find((x) => x.id === chunkId);
    // §3.1 source 3 (P5): the passage's first read, untimed (wait mode): R = tier − 2, notes and continuity only (§3.3)
    if (c && o.read && flow.read && !flow.heard && !heardIn(flow, c.from, c.to) && !(plan.reads ?? []).some((x) => x.from <= c.to && x.to >= c.from)) {
      const R = creditedReadingTier(o.read.tier, null, false);
      const read = { at: o.read.at, from: c.from, to: c.to, acc: Math.round(r.acc * 1000) / 1000, clean: r.acc >= READ_CLEAN_ACC && !r.stopped, tier: o.read.tier, R };
      pl = { ...pl, reads: [...(pl.reads ?? []), read] };
    }
    s.hands = r.acc < HANDS_BELOW || c?.kind === 'spot';
    if (c) {
      // the read-through sets the start tempo: a rough first pass starts lower, a fluent one a little higher
      // (§9.2b: a rough pass two of the one rule's drops lower, a fluent one an expected step higher — tempoRule)
      const k = r.acc < HANDS_BELOW ? -1 : r.acc >= 0.98 && !r.stopped ? 1 : 0;
      const npb = plan.npb ?? 2;
      // (the fluent one: the one tempo step of a typical clean take, quality 0.5 = an expected step, on the whole-♩ grid)
      // never under the passage's musical floor (owner 2026-12-09)
      // (an inaccurate one: the floor or the old start share, whichever is higher — owner 2026-12-09)
      const tempo = k < 0 ? freeStartBpm(plan, c, null, false) : pieceFluentStart(c.tempo, npb, plan.target, floorOf(plan, c));
      pl = { ...pl, chunks: pl.chunks.map((x) => (x.id === chunkId ? { ...x, tempo: k === 0 ? x.tempo : tempo } : x)) };
      // the read-through's own tempo, measured: the timed start comes from it (freeStartBpm)
      const fs = freeFrom(pl, chunkId, r, clean);
      if (fs) {
        pl = fs.plan;
        ev.push(fs.ev);
      }
      ev.push({ k: 'probe', chunk: chunkId, acc: s.probe, hands: !!s.hands, tempo: pl.chunks.find((x) => x.id === chunkId)!.tempo });
    }
    return { plan: pl, flow: withChunk(flow, chunkId, s), events: ev };
  }
  const key = pre === 'hands-R' ? 'R' : pre === 'hands-L' ? 'L' : 'rubato';
  // a clean free pass hands together, measured: the timed start comes from the tempo played (freeStartBpm)
  if (pre === 'rubato') {
    const fs = freeFrom(pl, chunkId, r, clean);
    if (fs) {
      pl = fs.plan;
      ev.push(fs.ev);
    }
  }
  if (key !== 'rubato' && r.ms) s.hs = noteHandTake(s.hs, { ex: chunkId, hands: key, elapsed: (s.hs?.clock ?? 0) + r.ms, musicMs: r.ms });
  const of = pre === 'rubato' ? rubatoNeed(s) : HS_PASSES;
  if (clean) {
    s[key] = (s[key] ?? 0) + 1;
    if (s[key]! >= of) ev.push(pre === 'rubato' ? { k: 'rubatoDone', chunk: chunkId } : { k: 'handDone', chunk: chunkId, hand: key as 'R' | 'L' });
    else ev.push({ k: 'prePass', chunk: chunkId, stage: pre, n: s[key]!, of });
  } else ev.push({ k: 'preMiss', chunk: chunkId, stage: pre });
  if ((s.R ?? 0) >= HS_PASSES && (s.L ?? 0) >= HS_PASSES) delete s.hs;
  return { plan: pl, flow: withChunk(flow, chunkId, s), events: ev };
}

/**
 * Owner 2026-12-18: a hand-separate pass (stage 2) played with BOTH hands, both clean and together (waitBoth → bothFrom):
 * the one take counts as the asked hand's pass, the other hand's pass, and — once both hands are done — the hands-together
 * untimed pass (stage 3), each through `recordPre`, the one pass writer (the pass rule is `repClean`, untouched). The
 * separate other-hand and hands-together steps are skipped because the flow reads them as done (ownPre). A trouble bar's
 * passes (`o.bar`) are never merged. Events: one `handsBoth` in place of the hands' own lines; a free start and a stage
 * done stay.
 */
export function recordPreBoth(plan: PlanState, flow: FlowState, chunkId: string, pre: 'hands-R' | 'hands-L', r: { acc: number; stopped?: boolean; bpm?: number | null; ms?: number }, together: { bpm: number | null }, o: Parameters<typeof recordPre>[5] = {}): { plan: PlanState; flow: FlowState; events: FlowEvent[] } {
  let out = recordPre(plan, flow, chunkId, pre, r, o);
  if (o.bar !== undefined) return out;
  const key = (h: 'hands-R' | 'hands-L') => (h === 'hands-R' ? 'R' : 'L');
  const otherPre = pre === 'hands-R' ? 'hands-L' : 'hands-R';
  const asked = key(pre);
  const events = [...out.events];
  if ((cf(out.flow, chunkId)[key(otherPre)] ?? 0) < HS_PASSES) {
    const x = recordPre(out.plan, out.flow, chunkId, otherPre, r, o);
    events.push(...x.events);
    out = x;
  }
  const s = cf(out.flow, chunkId);
  if ((s.R ?? 0) >= HS_PASSES && (s.L ?? 0) >= HS_PASSES && s.probe !== undefined && (s.rubato ?? 0) < rubatoNeed(s)) {
    const x = recordPre(out.plan, out.flow, chunkId, 'rubato', { acc: r.acc, stopped: r.stopped, bpm: together.bpm }, o);
    events.push(...x.events);
    out = x;
  }
  const kept = events.filter((e) => e.k !== 'handDone' && e.k !== 'prePass' && e.k !== 'preMiss');
  return { ...out, events: [{ k: 'handsBoth', chunk: chunkId, asked }, ...kept] };
}

/** A free pass's timed start on the chunk (only before its first timed take; a measured clean pass only). */
function freeFrom(plan: PlanState, chunkId: string, r: { bpm?: number | null }, clean: boolean): { plan: PlanState; ev: FlowEvent } | null {
  const c = plan.chunks.find((x) => x.id === chunkId);
  if (!c || !clean || !r.bpm || !(r.bpm > 0) || plan.log.some((x) => x.chunk === chunkId && x.tempo > 0)) return null;
  // the fastest clean free pass so far (the stages ask for "slowly": a slower later pass never lowers the start)
  const free = Math.max(c.free ?? 0, Math.round(r.bpm));
  const tempo = freeStartBpm(plan, c, free, true);
  const pl = balancedStartAt({ ...plan, chunks: plan.chunks.map((x) => (x.id === chunkId ? { ...x, tempo, free } : x)) }, c.from, c.to, tempo);
  return { plan: pl, ev: { k: 'freeStart', chunk: chunkId, free, tempo, from: c.from, to: c.to } };
}

/** One untimed pass of the trouble spot (coach.ts recordSpotFree): practice, never toward the tempo; the flow is untouched. */
export function recordSpotPre(plan: PlanState, flow: FlowState, r: { acc: number; stopped?: boolean; orn?: import('./ornTake').OrnGrade[] }): { plan: PlanState; flow: FlowState; events: CoachEvent[] } {
  const out = recordSpotFree(plan, r);
  return { plan: out.state, flow, events: out.events };
}

/** SPEC-REPERTOIRE-READING §2.5.1 / §2.8 (W6, owner Q11): expression (the music layer) is required for a learned run only
 *  from this piece level; below it, it is a bonus mark and never gates a full run. */
export const MUSIC_GATE_FROM_LEVEL = 4;
/** Whether the music layer gates this piece's full runs: a piece level ≥ 4 only (unknown level = no gate). */
export const musicGates = (level: number | null | undefined): boolean => typeof level === 'number' && level >= MUSIC_GATE_FROM_LEVEL;

/**
 * One rep of a ladder / join / run task: the coach records it (from piece level 4 the full run counts only once the
 * music layer is passed; below it the music layer never gates, W6), and the music layer counts it from 80 % of the
 * target. `touch`: every touch line passed, and the worst one. `level`: the piece's level (L*, or its estimate).
 */
export function recordFlowRep(plan: PlanState, flow: FlowState, task: Task, res: RepResult, now: Date, touch?: { ok: boolean; worst?: string }, level?: number | null): { plan: PlanState; flow: FlowState; events: (CoachEvent | FlowEvent)[] } {
  const ready = musicReady(flow);
  const r = recordRep(plan, task, res, now, { fullRun: ready || !musicGates(level) });
  const ev: (CoachEvent | FlowEvent)[] = [...r.events];
  let f = flow;
  const clean = repClean(res);
  const counted = task.kind === 'chunk' || task.kind === 'spot' || task.kind === 'join';
  if (counted && task.tempo >= MUSIC_FROM * plan.target) {
    for (const c of baseIn(plan, task.from, task.to)) {
      if (!f.marked.includes(c.id)) continue;
      const m = cf(f, c.id).music ?? { streak: 0, done: false };
      if (m.done) continue;
      const first = m.streak === 0 && !m.focus;
      const good = clean && !!touch?.ok;
      const next = { streak: good ? m.streak + 1 : m.streak, done: good && m.streak + 1 >= MUSIC_STREAK, ...(touch?.worst ? { focus: touch.worst } : m.focus ? { focus: m.focus } : {}) };
      f = withChunk(f, c.id, { ...cf(f, c.id), music: next });
      if (first && !next.done) ev.push({ k: 'musicOn', chunk: c.id });
      if (next.done) ev.push({ k: 'musicDone', chunk: c.id });
    }
  }
  const whole = task.kind === 'join' && task.from === 0 && task.to === lastBarOf(plan);
  if (whole && clean && task.tempo >= plan.target && !ready && !musicReady(f) && musicGates(level)) ev.push({ k: 'musicFirst' });
  return { plan: r.state, flow: f, events: ev };
}

// ---------------------------------------------------------------- memory (stage 8, an optional mark)

/** The memory mark can be tried once the piece has had a clean full run at tempo. */
export const memoryOpen = (plan: PlanState): boolean => plan.done || fullRunsOf(plan).length > 0;

/** Cue points: section starts and chunk starts (Chaffin's structural cues), first to last. */
export function cuePoints(p: Piece, plan: PlanState): number[] {
  const last = lastBarOf(plan);
  const xs = new Set<number>([0]);
  p.bars.forEach((b, i) => b.boundary && i < last && xs.add(i));
  for (const c of plan.chunks) if (isBase(plan, c.id) && c.from < last) xs.add(c.from);
  return [...xs].sort((a, b) => a - b);
}

/** Hours since the last practice take of the piece (Infinity when never). */
export function hoursSince(plan: PlanState, now: Date): number {
  const last = plan.log.length ? Date.parse(plan.log[plan.log.length - 1].at) : NaN;
  return Number.isFinite(last) ? (now.getTime() - last) / 3600000 : Infinity;
}

/** Begin a memory session: cold or not, the cues in a random order (`rand` for tests). */
export function startMemory(p: Piece, plan: PlanState, flow: FlowState, now: Date, rand: () => number = Math.random): FlowState {
  const cues = cuePoints(p, plan);
  for (let i = cues.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cues[i], cues[j]] = [cues[j], cues[i]];
  }
  return { ...flow, memory: { ...flow.memory, session: { startedAt: now.toISOString(), cold: hoursSince(plan, now) >= MEMORY_COLD_H, cues, at: 0, starts: [], fails: 0, full: false } } };
}
/**
 * "Practise these bars" (review S3, N1): the chosen bars come first — no warm-up, no memory session in between — and
 * each bar in `slowFirst` gets its untimed passes before its ladder. Pure.
 */
export function practiseFirst(plan: PlanState, flow: FlowState, bars: number[], slowFirst: number[]): { plan: PlanState; flow: FlowState } {
  const slow: Record<string, number> = {};
  for (const b of slowFirst) if (bars.includes(b)) slow[b] = RUBATO_PASSES;
  // (the player's own choice comes before the coach's trouble spot; a balanced plan: those segments open the session)
  // (on the scheduler the untimed passes are the chosen visit's own: SPEC-PRACTICE-LOOP P5, Bps.choose)
  if (isBalanced(plan)) return { plan: balancedFirst(plan, bars, slowFirst.filter((b) => bars.includes(b))), flow: stopMemory(flow) };
  // (a learned piece, the review state: no chosen visit — the flow's slow passes only)
  return { plan, flow: { ...stopMemory(flow), slow } };
}
export const stopMemory = (flow: FlowState): FlowState => ({ ...flow, memory: { ...(flow.memory.earned ? { earned: flow.memory.earned } : {}) } });

function memoryTask(plan: PlanState, flow: FlowState, p: Piece): FlowTask {
  const ms = flow.memory.session!;
  const last = lastBarOf(plan);
  const all = cuePoints(p, plan);
  if (ms.starts.length < Math.min(MEMORY_STARTS, ms.cues.length)) {
    const cue = ms.cues[ms.at];
    const nxt = all.find((x) => x > cue);
    const to = Math.min(last, Math.max(cue + 1, (nxt ?? last + 1) - 1));
    return { stage: 'memory', memory: 'start', task: { chunk: `mem${cue}`, kind: 'chunk', from: cue, to, tempo: plan.target } };
  }
  return { stage: 'memory', memory: 'run', task: { chunk: 'mem-run', kind: 'join', from: 0, to: last, tempo: plan.target } };
}

/** One memory take. The mark is earned by a cold session: 3 cue starts clean, then a clean full run from memory. */
export function recordMemory(flow: FlowState, kind: 'start' | 'run', clean: boolean, day: string): { flow: FlowState; events: FlowEvent[] } {
  const ms = flow.memory.session;
  if (!ms) return { flow, events: [] };
  const s = { ...ms, starts: [...ms.starts] };
  const ev: FlowEvent[] = [];
  if (kind === 'start') {
    if (clean) s.starts.push(s.cues[s.at]);
    else s.fails++;
    s.at++;
    ev.push({ k: 'memoryStart', clean, n: s.starts.length });
    const need = Math.min(MEMORY_STARTS, s.cues.length);
    if (s.fails > MEMORY_MAX_FAILS || (s.starts.length < need && s.at >= s.cues.length)) {
      ev.push({ k: 'memoryRetry' });
      return { flow: stopMemory(flow), events: ev };
    }
    return { flow: { ...flow, memory: { ...flow.memory, session: s } }, events: ev };
  }
  ev.push({ k: 'memoryRun', clean });
  if (!clean) {
    ev.push({ k: 'memoryRetry' });
    return { flow: stopMemory(flow), events: ev };
  }
  if (!s.cold) {
    ev.push({ k: 'memoryWarm' });
    return { flow: stopMemory(flow), events: ev };
  }
  ev.push({ k: 'memoryEarned' });
  return { flow: { ...stopMemory(flow), memory: { earned: day } }, events: ev };
}

// ---------------------------------------------------------------- the stage reached (progress per piece)

/** The furthest stage the learner has reached (the library's progress mark). Memory is a separate mark (`memory.earned`). */
export function stageOf(plan: PlanState | null | undefined, flow: FlowState | null | undefined): StageId | null {
  if (!plan) return null;
  if (plan.done) return 'review';
  if (flow && !flow.met && !plan.log.length) return 'meet';
  if (fullRunsOf(plan).length) return 'runs';
  const chunks = Object.values(flow?.chunks ?? {});
  if (chunks.some((c) => c.music && (c.music.streak > 0 || c.music.done || c.music.focus))) return 'music';
  if (plan.chunks.some((c) => c.kind === 'seam' || c.kind === 'join')) return 'joins';
  if (plan.chunks.some((c) => c.best > 0)) return 'ladder';
  if (chunks.some((c) => (c.rubato ?? 0) > 0)) return 'rubato';
  if (chunks.some((c) => (c.R ?? 0) > 0 || (c.L ?? 0) > 0)) return 'hands';
  return flow?.met || plan.log.length ? 'probe' : 'meet';
}
export const stageIndex = (s: StageId | null): number => (s ? STAGES.indexOf(s) : -1);
