// SPEC-PRACTICE-LOOP P9: the piece driver of the one no-stall sweep (tests/practiceNoStall.test.ts registers its suites;
// this file was tests/pieceNoStall.test.ts). The piece coach never stalls (owner 2026-12-10, after three days on the Minuet and Behr "In May": "Practisers must never
// experience what I experienced today: the tempo that doesn't rise, and the bar that keeps rising"). A principle sweep
// (memory principle-sweep-tests): simulated learners practise library pieces through the app's own entry points — initPlan
// → adoptBalanced → startDay (a session ≥ 2 h after the last take) → nextTask (balancedTask) → recordRep / recordSpotFree,
// the take screen's condition read from balancedGate and printed by gateLine — and five invariants are checked on every
// take:
//   I1  a clean take never moves a goal away: no gate number the learner sees gets harder right after it;
//   I2  progress: in any K = 6 consecutive clean timed takes of a session something moves (a passage is asked faster than
//       its last ask, new bars open, or the gate number gets closer), and never the same passage at the same tempo more
//       than 4 times in a row while clean;
//   I3  a clean player reaches the whole piece at the target within ⌈(U − 1) / newMax⌉ + 4 sessions;
//   I4  misses never raise the tempo; 2 misses in a row on a passage lower it, narrow it, or leave it;
//   I5  the condition line names what the engine decides on: its number is the engine's threshold, "now" is short of it,
//       "New bars: now" opens new bars on the next take, "the next run at ♩X" is the next whole run's tempo.
// The owner's three approved changes of 2026-12-10 (the 4th question, the estimate's climb rate, untouched):
//   I6  a part past the session's newMax is earned: it opens only after the line "More new bars today" whose proof held
//       (every open bar at the goal, the last 2 whole-open-part runs clean); the sweep earns some;
//   I7  the run step-down is carried: a session's first run of a block is never above an earlier session's missed run of it;
//   I8  a bar's need on the new-bars line never rises from one session to the next (until a part opens: a new goal).
// The challenge take (owner 2026-12-10, approved; the shared policy src/engine/challenge.ts):
//   I9  a missed challenge never lowers any later ask — the take after it is the very take the engine had planned before
//       the challenge was queued; after a clean challenge no later ask of that passage this session is under the ask it
//       rose from (until a miss there);
//   I10 a learner who would always pass gets at least one challenge in every session of 15+ minutes with learned material.
// SPEC-PRACTICE-LOOP (2026-12-10, P1–P2):
//   I12 the run ladder survives an opening: the first whole run after an opening in the same session is asked at least at
//       min(the last clean whole run before it, the block's median cap) unless the run before the opening missed; it
//       never steps up over the new bars (never over the plain safe ask or the last whole run); the earned part's count
//       of clean whole runs starts again at the opening (with I6);
//   I13 identical material is never re-earned: copies open with their originals and never count as a new part, never
//       get a visit of their own, one estimate per material, moved by every timed take over a copy.
// The floor rule (owner 2026-12-11, the one frustration ladder, tempoRule frustration / floorRescue):
//   I26 2 misses in a row at the musical floor (a visit: its timed misses in a row, the latest at the floor of its span; a
//       run's block: its runs missed in a row this session, the latest at its floor) are never a silent drop — the next
//       take is an untimed pass of those bars (or of the narrowed span inside them); a clean untimed pass → the next take
//       is those bars in time at the floor; 2 untimed misses → the next take is elsewhere, and a run block is not asked again this session; a segment
//       and a run block are rescued at most once a session, the next floor double-miss leaves them — no loop.
// In I2 a challenge is movement; a missed challenge is no miss for I4.
// K = 6: a visit ends on spotExit (3) clean takes, a zoom-out run follows (1), and the run ladder steps up after runStreak
// (2) clean runs in a row — 3 + 1 + 2 takes is the longest a clean player may go before one of them moves something.
// Same passage, same tempo: at most spotExit + 1 (the visit's cap grows by one take when the next would finish the streak).
import { describe, expect, it } from 'vitest';
import { STEP_MAX_EASY } from '../../src/engine/challenge';

/** The suites of this driver, registered by the one sweep (tests/practiceNoStall.test.ts). */
const SUITES: (() => void)[] = [];
export function pieceSuites(): void {
  for (const s of SUITES) s();
}
import { libraryFor, loadLibraryPiece } from '../../src/content/classicalLibrary';
import type { LibraryItem } from '../../src/engine/library/schema';
import { libraryTarget } from '../../src/engine/piece/libraryTarget';
import type { Piece } from '../../src/engine/piece/score';
import { initPlan, nextTask, recordRep, recordSpotFree, repClean, startDay, type PlanState, type RepResult, type Task } from '../../src/engine/piece/coach';
import { flowTask, initFlow, recordPre } from '../../src/engine/piece/stages';
import { adoptBalanced, balancedFirst, balancedGate, canonMigrate, isBalanced, pieceDecision, pieceOwnTask } from '../../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps, WHOLE, type BpsConfig, type BpsGate, type BpsTake, type RunLadder } from '../../src/engine/piece/bps';
import { gateLine } from '../../src/ui/Pieces';
import { mulberry32, type Rng } from '../../src/engine/measure/sim/prng';
import { chalMemSet, ownMarks } from '../../src/engine/challenge';
import { barKeys, canonOf } from '../../src/engine/practice/material';
import { signsOf } from '../../src/engine/piece/ornTake';

/** 'expert' (I25, owner 2026-12-10 "never hold back an advanced player"): plays every take clean up to 5 % over the
 *  target from the very first take; above it the two hardest bars break. */
/** P9 (SPEC-PRACTICE-LOOP §9, the union of the sweeps' learners): 'beginner' — clean only up to a reach that starts at
 *  55 % of the target and rises 10 % a session (the hardest bar breaks above it); 'struggling' — the lucky-sloppy learner
 *  at p = 0.5: half of the timed takes break on their first bar, at any tempo — and half of the untimed passes (the floor
 *  rule's "untimed fails twice", I26). 'struggling-free' (2026-12-14): the same timed takes, but every untimed pass is
 *  clean (the draw is still taken, so a seed plays the same timed luck) — the variant that showed I13 and I8 on the Minuet
 *  (the test 'struggling-free on the Minuet'). */
export type Profile = 'clean' | 'mostly' | 'ceiling' | 'returning' | 'expert' | 'beginner' | 'struggling' | 'struggling-free';
const K = BPS_TUNED.spotExit + 1 + BPS_TUNED.runStreak;
const SAME_MAX = BPS_TUNED.spotExit + 1;

interface Ctx {
  piece: Piece;
  target: number;
  notes: number[];
  beats: number[];
  hard: number[];
  rng: Rng;
  profile: Profile;
  ceiling: number;
  /** returning: the highest clean tempo of the previous session, and the timed takes so far this session */
  prevBest: number;
  sessBest: number;
  sessTakes: number;
  session: number;
}

/** The tempo (♩) a learner plays an untimed pass at, as the wait mode would measure it (Pieces.tsx onPre → recordPre's `bpm`):
 *  the tempo the profile plays cleanly (the same reach `play` uses for its timed takes). Expert, clean, mostly and a
 *  returning learner's first session: 5 % over the target; ceiling: its ceiling; returning later: 90 % of its best;
 *  beginner: its reach this session; struggling (clean at no tempo): 80 % of the target. */
function freeBpm(c: Ctx): number {
  switch (c.profile) {
    case 'ceiling':
      return c.ceiling;
    case 'returning':
      return c.session > 0 && c.prevBest > 0 ? Math.round(0.9 * c.prevBest) : Math.round(1.05 * c.target);
    case 'beginner':
      return Math.round(c.target * Math.min(1.05, 0.55 + 0.1 * c.session));
    case 'struggling':
    case 'struggling-free':
      return Math.round(0.8 * c.target);
    default:
      return Math.round(1.05 * c.target);
  }
}

/** The learner's take: per-bar wrong notes. */
function play(c: Ctx, t: Task): RepResult {
  const barNotes: Record<number, number> = {};
  const barErrors: Record<number, number> = {};
  let n = 0;
  for (let b = t.from; b <= t.to; b++) {
    barNotes[b] = c.notes[b];
    n += c.notes[b];
  }
  const untimed = t.spot === 'free';
  const miss = (bars: number[]) => {
    for (const b of bars) if (b >= t.from && b <= t.to && c.notes[b] > 0) barErrors[b] = Math.max(2, Math.ceil(c.notes[b] * 0.6));
  };
  if (untimed) {
    if ((c.profile === 'struggling' || c.profile === 'struggling-free') && c.rng() < 0.5 && c.profile === 'struggling') miss([t.from]);
  } else {
    if (c.profile === 'mostly') {
      if (t.from <= c.hard[0] && c.hard[0] <= t.to && c.rng() < 0.3) miss([c.hard[0]]);
    } else if (c.profile === 'ceiling') {
      if (t.tempo > c.ceiling) miss(c.hard.slice(0, 2));
    } else if (c.profile === 'expert') {
      if (t.tempo > 1.05 * c.target) miss(c.hard.slice(0, 2));
    } else if (c.profile === 'returning') {
      if (c.session > 0 && c.sessTakes < 3 && t.tempo > 0.9 * c.prevBest) miss(c.hard.slice(0, 1));
    } else if (c.profile === 'beginner') {
      if (t.tempo > c.target * Math.min(1.05, 0.55 + 0.1 * c.session)) miss(c.hard.slice(0, 1));
    } else if (c.profile === 'struggling' || c.profile === 'struggling-free') {
      if (c.rng() < 0.5) miss([t.from]);
    }
  }
  let e = 0;
  for (const k of Object.keys(barErrors)) e += barErrors[+k];
  const acc = n ? 1 - e / n : 1;
  const wb = Object.keys(barErrors).map(Number).sort((a, b) => barErrors[b] - barErrors[a])[0];
  // how clean it was (tempo/step.ts takeQuality: it scales the next step): the expert plays perfectly, the struggling only just clean, a learner
  // with a limit tighter the further under it; the clean one is an ordinary clean player (no quality). A perfect one passes every rule here
  // but I10 on some seeds: 7 of 107 sessions without a challenge against 3 of 111 (Bach's Duetto: its whole runs take over three minutes)
  const room = (limit: number) => Math.max(0.15, Math.min(1, 0.3 + Math.log(limit / t.tempo) / 0.16));
  const q = c.profile === 'clean' ? undefined : c.profile === 'expert' ? 1 : c.profile === 'mostly' ? 0.7 : c.profile === 'returning' ? 0.5 : c.profile === 'ceiling' ? room(c.ceiling) : c.profile === 'beginner' ? room(c.target * Math.min(1.05, 0.55 + 0.1 * c.session)) : 0.15;
  return { acc, timingOk: true, barErrors, barNotes, errorBar: wb ?? null, ...(q !== undefined ? { q } : {}) };
}

export interface Violation {
  inv: string;
  piece: string;
  profile: Profile;
  session: number;
  take: number;
  msg: string;
}
export interface RunOut {
  violations: Violation[];
  /** I27: the add-ornaments step's takes (the learner left the ornaments out each time). */
  ornTakes?: number;
  sessions: number;
  reachedAt: number | null;
  /** The session minute the whole piece was first played clean at the target (I25). */
  reachedMin?: number;
  /** Minutes of practice over all sessions until the whole piece was first clean at the target (the replay table). */
  reachedTotalMin?: number;
  takes: number;
  topRun: number;
  opened: number;
  units: number;
  /** Parts opened past the session's newMax (earned). */
  earned: number;
  /** First runs of a session checked against an earlier session's missed run of the same bars (I7). */
  carried: number;
  /** 'bar' lines checked against the same bar's need in an earlier session (I8). */
  needChecks: number;
  /** Follow-ups and localized-miss spot visits after a missed challenge (I19, I20). */
  follows?: number;
  spots?: number;
  /** Challenge takes played, clean and missed (I9). */
  chalClean: number;
  chalMissed: number;
  /** Sessions with learned material and no challenge (I10: the 'clean' profile must have none). */
  noChal: number[];
  chalSessions: number;
  /** I13: takes that covered a copy bar (its canonical estimate must move), and copy units opened for free. */
  copyTakes: number;
  copyOpens: number;
  /** I12: first whole runs after an opening checked (the run before it clean). */
  ladderHolds: number;
  /** I26: floor rescues asked (visits, runs), and of them left after 2 untimed misses. */
  rescues?: { visit: number; run: number; left: number };
  /** The plan at the end (SPEC-SESSION-FRAME A2: the replayed readiness against planProgress). */
  plan?: PlanState;
}

/** I26: the floor rescue in progress, and the take the floor rule owes next. */
interface Rescue26 { from: number; to: number; zoom: boolean; fails: number }
interface Want26 { k: 'rescue' | 'timed' | 'left'; from: number; to: number; zoom: boolean; why: string; seg?: string }

const gNum = (g: BpsGate): string => JSON.stringify(g);
const dayStr = (d: number) => new Date(Date.UTC(2026, 11, 10 + d)).toISOString().slice(0, 10);

/** One learner on one piece, session by session, through the app's entry points. */
export function runLearner(id: string, piece: Piece, target: number, profile: Profile, seed: number, o: { sessions: number; stopAtReach?: boolean; minutes?: [number, number] }): RunOut {
  // each learner its own challenge memory (β, the cross-module gap, the log)
  chalMemSet(null);
  const rng = mulberry32(seed);
  const nB = piece.bars.length;
  const notes = Array.from({ length: nB }, (_, b) => piece.notes.filter((x) => x.bar === b).length);
  const beats = piece.bars.map((b) => b.beats);
  const hard = [...notes.keys()].sort((a, b) => notes[b] - notes[a] || a - b);
  let plan = adoptBalanced(initPlan(piece, { target }, dayStr(0)), piece, `piece:${id}`);
  const floorMax = Math.max(...(plan.barFloor ?? [30]));
  const c: Ctx = { piece, target, notes, beats, hard, rng, profile, ceiling: Math.max(Math.round(0.85 * target), floorMax + 3), prevBest: 0, sessBest: 0, sessTakes: 0, session: 0 };
  let flow = initFlow(piece, plan, 'strict', true);
  const V: Violation[] = [];
  const out: RunOut = { violations: V, sessions: 0, reachedAt: null, takes: 0, topRun: 0, opened: 0, units: plan.bps?.units.length ?? 0, earned: 0, carried: 0, needChecks: 0, chalClean: 0, chalMissed: 0, noChal: [], chalSessions: 0, copyTakes: 0, copyOpens: 0, ladderHolds: 0, rescues: { visit: 0, run: 0, left: 0 } };
  const bad = (inv: string, take: number, msg: string) => {
    if (V.filter((v) => v.inv === inv).length < 3) V.push({ inv, piece: id, profile, session: c.session, take, msg: `${msg} [seed ${seed}]` });
  };
  // I13 (b): no two estimates for one matKey — every bar with the same material reads one estimate
  {
    const eng = Bps.of(plan.bps!, BPS_TUNED);
    const keys = barKeys(piece);
    const firstOf = new Map<string, number>();
    keys.forEach((k, b) => {
      if (!piece.notes.some((n) => n.bar === b)) return;
      const a = firstOf.get(k);
      if (a === undefined) firstOf.set(k, b);
      else if (eng.E(a) !== eng.E(b)) bad('I13', 0, `bars ${a + 1} and ${b + 1} are the same material with two estimates`);
    });
  }
  // I7 bookkeeping: per run block, its last run (tempo, clean, session) — kept across sessions
  const lastRun = new Map<string, { tempo: number; clean: boolean; session: number }>();
  // I8 bookkeeping: per bar, the lowest 'bar' need shown since the last opening (all of it, and up to the session before)
  let needOpened = -1;
  let needLow = new Map<number, number>();
  let needPrev = new Map<number, number>();
  const gaps = profile === 'returning' ? [0, 1, 3, 1, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2] : Array(60).fill(1);
  let day = 0;
  let totalSecs = 0;
  let clock = Date.UTC(2026, 11, 10, 8, 0, 0);
  const [m0, m1] = o.minutes ?? [15, 25];
  for (let si = 0; si < o.sessions; si++) {
    day += si === 0 ? 0 : gaps[Math.min(si, gaps.length - 1)];
    clock = Math.max(clock + 3 * 3600_000, Date.UTC(2026, 11, 10 + day, 8, 0, 0));
    plan = startDay(plan, dayStr(day), { now: new Date(clock) });
    if (!isBalanced(plan)) break;
    // SPEC-PRACTICE-LOOP P5: the learner's own choice ("Practise these bars", the summary's weak bar with its entry bar) on
    // every other session — one action, one transition (I15): the next take is exactly those bars
    if (si % 2 === 1) {
      const end = plan.bps!.units[plan.bps!.opened - 1].to;
      const b = hard.find((x) => x > 0 && x <= end);
      if (b !== undefined) {
        plan = balancedFirst(plan, [b], profile === 'ceiling' ? [b] : []);
        const t = nextTask(plan)!;
        if (t.from !== b - 1 || t.to !== b || (t.bps?.why !== 'chosen' && t.spot !== 'free')) bad('I15', 0, `"Practice these bars" ${b}: the next take is bars ${t.from + 1}–${t.to + 1} (${t.bps?.why})`);
      }
    }
    c.session = si;
    c.prevBest = Math.max(c.prevBest, c.sessBest);
    c.sessBest = 0;
    c.sessTakes = 0;
    const budget = (m0 + rng() * (m1 - m0)) * 60;
    let secs = 0;
    let take = 0;
    // I2 bookkeeping
    const lastAsk = new Map<string, number>();
    let sinceMove = 0;
    let same = { key: '', n: 0 };
    // I4 bookkeeping: per passage, the last missed tempo with no clean take since, and misses in a row
    const missAt = new Map<string, { tempo: number; bars: number[] }>();
    let missRun = { key: '', n: 0, tempo: 0 };
    let pendingOpenNow = false;
    let pendingTempoNext: number | null = null;
    const ranToday = new Set<string>();
    needPrev = new Map(needLow);
    // I9 / I10 bookkeeping: challenges this session, and per passage the ask a clean challenge rose from
    let chals = 0;
    const learnedAtStart = !!plan.bps && Object.values(plan.bps.segDays).some((ds) => ds.some((d) => d < plan.bps!.day));
    const chalFloor = new Map<string, number>();
    // I28 (owner 2026-12-23, Czerny Op. 599 No. 89: clean at ♩34 then ♩33): per span, its last clean tempo this session, until
    // a take breaks on its bars
    const cleanTop = new Map<string, number>();
    // I12 bookkeeping: the last whole run this session (its tempo, clean), and an opening waiting for its first whole run
    let lastWhole: { tempo: number; clean: boolean } | null = null;
    let afterOpen: { before: { tempo: number; clean: boolean } | null } | null = null;
    // I26 bookkeeping (the floor rule): a visit's misses in a row (its timed takes of one segment in a row; an untimed pass
    // in between keeps the count, as the visit does), a run block's floor misses in a row, the rescue in progress, what the
    // next take must be, the run blocks left and the rescues per segment / run block this session
    let floorRow = { seg: '', n: 0 };
    const runFloor = new Map<string, number>();
    let rescue: Rescue26 | null = null;
    let want26: Want26 | null = null;
    const leftRuns = new Set<string>();
    const rescuesOf = new Map<string, number>();
    while (secs < budget) {
      if (!isBalanced(plan)) break;
      // I25: every learner takes the app's own route (Pieces.tsx onPre / piece/take.ts): new material is played untimed first
      // (stages.ts flowTask: probe, hands, rubato) and the clean pass's measured tempo seeds the timed start (recordPre →
      // freeFrom → freeStartBpm → balancedStartAt), so a short piece is not held a session by a start the app would never
      // have used, and a slower learner's new bars start where their free pass measured them (I12 / I9 edge cases).
      const fp = flowTask(plan, flow, piece);
      if (fp && fp.pre && fp.task && fp.task.spot !== 'free' && !fp.memory) {
        const pt = fp.task;
        let beatsP = 0;
        for (let b = pt.from; b <= pt.to; b++) beatsP += beats[b];
        const durP = (beatsP * 60) / 45 + 8;
        clock += durP * 1000;
        secs += durP;
        totalSecs += durP;
        // (the struggling learner breaks half of the untimed passes, as `play` does: a missed pass measures nothing)
        const accP = (profile === 'struggling' || profile === 'struggling-free') && rng() < 0.5 && profile === 'struggling' ? 0.7 : 1;
        const rp = recordPre(plan, flow, pt.chunk, fp.pre, { acc: accP, stopped: false, bpm: freeBpm(c) });
        plan = rp.plan;
        flow = rp.flow;
        continue;
      }
      // I27 (owner 2026-12-13, ornaments: two marks): the add-ornaments step is a track of its own, outside the tempo ladder
      // (never evidence for the bars' tempo; its checks: tests/pieceOrnamentMarks.test.ts). The sweep's learners never play
      // an ornament: the step offers itself, the learner leaves them out, and the piece must still be learned (I3, I25).
      const tO = nextTask(plan);
      if (tO?.bps?.orn) {
        out.ornTakes = (out.ornTakes ?? 0) + 1;
        if (TRACE === `${id}:${profile}:${si}:${seed}`) console.log(`ORN t${take} ${tO.from}-${tO.to} ${tO.spot === 'free' ? 'free' : `♩${tO.tempo}`}`);
        let beatsO = 0;
        for (let b = tO.from; b <= tO.to; b++) beatsO += beats[b];
        const durO = (beatsO * 60) / (tO.spot === 'free' ? 45 : tO.tempo) + 8;
        clock += durO * 1000;
        secs += durO;
        totalSecs += durO;
        const signs = signsOf(piece).filter((o) => o.bar >= tO.from && o.bar <= tO.to).map((o) => ({ key: o.key, bar: o.bar, kind: o.kind, mark: 'skip' as const }));
        const before = JSON.stringify(plan.bps!.est.slice(tO.from, tO.to + 1));
        if (tO.spot === 'free') plan = recordSpotFree(plan, { acc: 1, orn: signs }).state;
        else {
          const barNotes: Record<number, number> = {};
          for (let b = tO.from; b <= tO.to; b++) barNotes[b] = notes[b];
          plan = recordRep(plan, tO, { acc: 1, timingOk: true, barErrors: {}, barNotes, orn: signs }, new Date(clock)).state;
        }
        if (JSON.stringify(plan.bps!.est.slice(tO.from, tO.to + 1)) !== before) bad('I27', take, `an add-ornaments take on bars ${tO.from + 1}–${tO.to + 1} moved the bars' estimates`);
        const again = nextTask(plan);
        if (again?.bps?.orn && again.from === tO.from && again.to === tO.to) bad('I27', take, `bars ${tO.from + 1}–${tO.to + 1}: the ornaments were left out, and the step asked again`);
        take++;
        out.takes++;
        continue;
      }
      const g0 = balancedGate(plan)!;
      // I14 (SPEC-PRACTICE-LOOP P6): the branch that decided the take is the first of §1.4's that applies — read here from
      // the stored state with the sweep's own predicates, never from the engine's label alone
      const ss = plan.bps!.sess;
      const rem = Math.max(0, ss.budget - ss.elapsed);
      const want = ss.queue.length ? ['N1'] : !ss.visit && ss.chosen?.length ? ['N0'] : !ss.visit ? (rem < 60 && ss.sinceZoom >= 5 ? ['N2', 'N3'] : ['N3']) : ss.visit.freeLeft ? ['N4'] : ['N5'];
      const t = nextTask(plan)!;
      if (!want.includes(t.bps?.branch ?? '')) bad('I14', take, `branch ${t.bps?.branch} decided bars ${t.from + 1}–${t.to + 1} (${t.bps?.why}); §1.4 says ${want.join(' or ')}`);
      if (ss.queue[0]?.chal && !t.bps?.chal) bad('I14', take, 'a queued challenge was not the next take');
      if (pieceDecision(t, plan).branch !== t.bps?.branch) bad('I14', take, 'the decision label is not the engine’s branch');
      const opened0 = plan.bps!.opened;
      const sessOpened0 = plan.bps!.sess.openedThisSession;
      const end0 = plan.bps!.units[opened0 - 1].to;
      const key = `${t.from}-${t.to}`;
      const untimed = t.spot === 'free';
      const chal = !!t.bps?.chal;
      // I26: the take the floor rule owes
      const floorAt = (a: number, b: number) => Math.min(target, ...(plan.barFloor?.slice(a, b + 1) ?? [30]));
      if (want26 && !chal) {
        const w: Want26 = want26;
        want26 = null;
        const at = `bars ${w.from + 1}–${w.to + 1} (${w.why}): the next take is bars ${t.from + 1}–${t.to + 1} ${untimed ? 'untimed' : `♩${t.tempo}`}`;
        if (w.k === 'rescue') {
          if (!untimed || t.from < w.from || t.to > w.to || !!t.bps?.zoom !== w.zoom) bad('I26', take, `${at}, not an untimed pass of them`);
          else if (!rescue || rescue.from !== t.from || rescue.to !== t.to) {
            const rk = w.zoom ? `run:${w.from}-${w.to}` : `seg:${w.seg}`;
            const n = (rescuesOf.get(rk) ?? 0) + 1;
            rescuesOf.set(rk, n);
            if (n > 1) bad('I26', take, `${at}: rescue number ${n} of ${rk} this session (a loop)`);
            rescue = { from: t.from, to: t.to, zoom: w.zoom, fails: 0 };
            if (w.zoom) out.rescues!.run++;
            else out.rescues!.visit++;
          }
        } else if (w.k === 'timed') {
          if (untimed || t.from !== w.from || t.to !== w.to || t.tempo > floorAt(w.from, w.to)) bad('I26', take, `${at}, not those bars in time at the floor ♩${floorAt(w.from, w.to)}`);
        } else if (t.from === w.from && t.to === w.to) bad('I26', take, `${at}: left after 2 untimed misses, asked again at once`);
      }
      if (t.bps?.zoom && !untimed && !chal && leftRuns.has(key)) bad('I26', take, `bars ${key}: the run was left for the session (its untimed runs missed twice), asked again`);
      /** The take plays bar b's written bar (its own index, or a later pass of it). */
      const cw = (b: number) => plan.bps!.canon?.[b] ?? b;
      const coversW = (b: number) => { for (let x = t.from; x <= t.to; x++) if (cw(x) === cw(b)) return true; return false; };
      // I9: the take the engine had planned before the challenge was queued (the challenge taken off the queue)
      let planned: Task | null = null;
      let gUnder: BpsGate | null = null;
      if (chal) {
        const st = cloneBps(plan.bps!);
        st.sess.queue.shift();
        planned = nextTask({ ...plan, bps: st });
        // (the line under the challenge's: "Challenge next" stands in front of the earn line; I6 reads the one under it)
        gUnder = balancedGate({ ...plan, bps: cloneBps(st) }) ?? null;
        chals++;
      }
      const res = play(c, t);
      const clean = repClean(res);
      // I5: the line names the engine's own condition
      const line = gateLine(g0, piece, 'en');
      if (!line) bad('I5', take, `no condition line for ${gNum(g0)}`);
      checkGateMatches(plan, g0, (m) => bad('I5', take, m));
      // (a challenge in between: the line was about the next ordinary run, and a clean challenge may lift it)
      if (chal) pendingTempoNext = null;
      if (pendingTempoNext !== null && !untimed && t.bps?.zoom && t.from === 0 && t.to === plan.bps!.units[plan.bps!.units.length - 1].to) {
        if (t.tempo !== pendingTempoNext) bad('I5', take, `the line said the next run is at ♩${pendingTempoNext}, the run asked ♩${t.tempo}`);
        pendingTempoNext = null;
      }
      // I8: the 'bar' need never rises from one session to the next (until a part opens: a new goal)
      if (plan.bps!.opened !== needOpened) {
        needOpened = plan.bps!.opened;
        needLow = new Map();
        needPrev = new Map();
      }
      if (g0.k === 'bar') {
        const prev = needPrev.get(g0.bar);
        if (prev !== undefined) {
          out.needChecks++;
          if (g0.need > prev) bad('I8', take, `bar ${g0.bar + 1}: need ♩${prev} in an earlier session, ♩${g0.need} now`);
        }
        needLow.set(g0.bar, Math.min(needLow.get(g0.bar) ?? Infinity, g0.need));
      }
      // I7: the step-down is carried: a block's first run of a session is never above an earlier session's missed run of it
      if (!untimed && !chal && t.bps?.zoom && !ranToday.has(key)) {
        const lr = lastRun.get(key);
        if (lr && !lr.clean && lr.session < si) {
          out.carried++;
          if (t.tempo > lr.tempo) bad('I7', take, `bars ${key}: the last run (session ${lr.session + 1}) missed at ♩${lr.tempo}, the first run today asked ♩${t.tempo}`);
        }
      }
      if (!untimed && !chal && t.bps?.zoom) {
        ranToday.add(key);
        lastRun.set(key, { tempo: t.tempo, clean, session: si });
      }
      // I12: the first whole run after an opening holds the last clean whole run (within the median cap), never a step up
      const wholeRun = !untimed && !!t.bps?.zoom && t.from === 0 && t.to === end0;
      if (afterOpen && wholeRun && !chal) {
        const before = afterOpen.before;
        afterOpen = null;
        if (before?.clean) {
          out.ladderHolds++;
          const e = Bps.of(cloneBps(plan.bps!), BPS_TUNED);
          const cap = Math.round(target * Math.exp(e.ladderCap(0, end0)));
          const floor = Math.min(Math.max(e.floorOf(0, end0), Math.min(before.tempo, cap)), target);
          if (t.tempo < floor - 1) bad('I12', take, `the first whole run after an opening asked ♩${t.tempo}; the last clean whole run before it was ♩${before.tempo} (median cap ♩${cap})`);
          const plain = cloneBps(plan.bps!);
          if (plain.sess.ladder) delete plain.sess.ladder[WHOLE];
          const safe = Bps.of(plain, BPS_TUNED).runBpm(0, end0);
          if (t.tempo > Math.max(safe, before.tempo)) bad('I12', take, `the first whole run after an opening stepped up over the new bars: ♩${t.tempo} (last whole run ♩${before.tempo}, safe ask ♩${safe})`);
        }
      }
      if (wholeRun && !(chal && !clean)) lastWhole = { tempo: t.tempo, clean };
      // I9: no later ask of a passage under the ask its clean challenge rose from (this session, until a miss there)
      if (!untimed && !chal) {
        const f = chalFloor.get(key);
        if (f !== undefined && t.tempo < f) bad('I9', take, `bars ${key}: a clean challenge rose from ♩${f}, asked at ♩${t.tempo} later`);
      }
      // I28: a part played clean this session, alone or inside a longer clean take, is never asked slower until a miss on it
      // (a run inside a longer clean run keeps its own older rules: a run missed in an earlier session starts from that miss, I7)
      if (!untimed && !chal && !t.bps?.warmTo)
        for (const [k, v] of cleanTop) {
          const [a, z] = k.split('-').map(Number);
          if ((k === key || (!t.bps?.zoom && a <= t.from && z >= t.to)) && t.tempo < Math.min(v, target)) bad('I28', take, `bars ${key}: bars ${k} were clean at ♩${v}, asked at ♩${t.tempo} (${t.bps?.why})`);
        }
      // I4: the ask after a miss on this passage
      if (!untimed && !chal) {
        const m = missAt.get(key);
        if (m !== undefined && t.tempo > m.tempo) bad('I4', take, `bars ${key} missed at ♩${m.tempo} (on bars ${m.bars.map((b) => b + 1).join(', ')}), asked again at ♩${t.tempo} with no clean take of those bars between`);
        // (one bar at its musical floor can be neither slower nor narrower: the untimed pass and the zoom-out are its moves)
        const atFloorBar = t.from === t.to && t.tempo <= (plan.barFloor?.[t.from] ?? 0);
        if (missRun.key === key && missRun.n >= 2 && t.tempo >= missRun.tempo && !atFloorBar) bad('I4', take, `bars ${key}: ${missRun.n} misses in a row at ♩${missRun.tempo}, asked again at ♩${t.tempo}`);
      }
      // I13 (a): a copy segment never gets a visit of its own; (c) the canonical estimate of a copy bar the take plays
      const eng0 = Bps.of(plan.bps!, BPS_TUNED);
      if (!t.bps?.zoom && !chal && t.bps?.why !== 'chosen' && eng0.segs.find((sg) => sg.id === t.bps?.seg)?.copy) bad('I13', take, `a visit of its own on copy material: ${t.bps?.seg} (bars ${key})`);
      const copyBars = [...new Set(Array.from({ length: t.to - t.from + 1 }, (_, i) => t.from + i).filter((b) => eng0.c(b) !== b).map((b) => eng0.c(b)))];
      const copyEst0 = copyBars.map((b) => ({ ...plan.bps!.est[b] }));
      // play it
      const now = new Date(clock);
      let beatsN = 0;
      for (let b = t.from; b <= t.to; b++) beatsN += beats[b];
      const dur = (beatsN * 60) / (untimed ? 45 : t.tempo) + 8;
      clock += dur * 1000;
      secs += dur;
      totalSecs += dur;
      take++;
      out.takes++;
      if (untimed) plan = recordSpotFree(plan, { acc: res.acc }).state;
      else {
        const r = recordRep(plan, t, res, now);
        plan = r.state;
        // I13 (a): the "new bars" event never names copy material
        if (isBalanced(plan)) {
          const e1 = Bps.of(plan.bps!, BPS_TUNED);
          const base = plan.order.map((x) => plan.chunks.find((ch) => ch.id === x)!).sort((a, b) => a.from - b.from);
          for (const ev of r.events) if (ev.k === 'newChunk') {
            const i = base.findIndex((ch) => ch.id === ev.chunk);
            if (i >= 0 && e1.isCopyUnit(i)) bad('I13', take, `"new bars" for copy material (unit ${i}, bars ${base[i].from + 1}–${base[i].to + 1})`);
          }
        }
      }
      // I26 bookkeeping (a challenge or an own-tempo take is outside the ladder)
      if (!chal && !t.bps?.own) {
        if (untimed && rescue && t.from === rescue.from && t.to === rescue.to) {
          const r: Rescue26 = rescue;
          if (clean) {
            want26 = { k: 'timed', from: r.from, to: r.to, zoom: r.zoom, why: 'a clean untimed pass' };
            rescue = null;
            // (in time again: one floor miss in a row kept — the next one at the floor leaves: no loop)
            if (r.zoom) runFloor.set(`${r.from}-${r.to}`, 1);
            else floorRow = { seg: floorRow.seg, n: 1 };
          } else if (++r.fails >= STEP_MAX_EASY) {
            want26 = { k: 'left', from: r.from, to: r.to, zoom: r.zoom, why: `${STEP_MAX_EASY} untimed misses` };
            if (r.zoom) leftRuns.add(`${r.from}-${r.to}`);
            out.rescues!.left++;
            rescue = null;
          } else want26 = { k: 'rescue', from: r.from, to: r.to, zoom: r.zoom, why: 'an untimed miss' };
        } else if (!untimed) {
          const atFloor = t.tempo <= floorAt(t.from, t.to);
          if (t.bps?.zoom) {
            // (the block's runs missed in a row, the latest at its floor: the run ladder's count)
            const n = clean ? 0 : (runFloor.get(key) ?? 0) + 1;
            runFloor.set(key, n);
            if (n >= 2 && atFloor && !rescuesOf.get(`run:${key}`)) want26 = { k: 'rescue', from: t.from, to: t.to, zoom: true, why: `${n} runs in a row missed, the last at the floor ♩${t.tempo}` };
            else if (n >= 2 && atFloor) {
              // (rescued already this session: the block is left)
              want26 = { k: 'left', from: t.from, to: t.to, zoom: true, why: 'a floor double-miss after its rescue' };
              leftRuns.add(key);
            }
            floorRow = { seg: '', n: 0 };
          } else {
            const sg = t.bps?.seg ?? '';
            floorRow = clean ? { seg: '', n: 0 } : { seg: sg, n: floorRow.seg === sg ? floorRow.n + 1 : 1 };
            if (floorRow.n >= 2 && atFloor) {
              want26 = rescuesOf.get(`seg:${sg}`) ? { k: 'left', from: t.from, to: t.to, zoom: false, why: 'a floor double-miss after its rescue' } : { k: 'rescue', from: t.from, to: t.to, zoom: false, why: `${floorRow.n} misses in a row, the last at the floor ♩${t.tempo}`, seg: sg };
            }
          }
        }
      }
      if (!untimed && clean) cleanTop.set(key, t.tempo);
      else if (!untimed && !chal) {
        const broke = Object.keys(res.barErrors ?? {}).map(Number);
        for (const k of [...cleanTop.keys()]) {
          const [a, z] = k.split('-').map(Number);
          if (k === key || broke.some((b) => b >= a && b <= z)) cleanTop.delete(k);
        }
      }
      if (!untimed) {
        c.sessTakes++;
        if (clean) c.sessBest = Math.max(c.sessBest, t.tempo);
      }
      if (!isBalanced(plan)) break;
      {
        const e1 = Bps.of(plan.bps!, BPS_TUNED);
        const st1 = plan.bps!;
        // I13 (a): copy units right after the open part are open (they open with their originals, at once)
        if (st1.opened < st1.units.length && e1.isCopyUnit(st1.opened)) bad('I13', take, `unit ${st1.opened} (bars ${st1.units[st1.opened].from + 1}–${st1.units[st1.opened].to + 1}) is copy material of open bars and still locked`);
        // ... and never count toward the session's new parts
        let real = 0;
        for (let i = opened0; i < st1.opened; i++) if (!e1.isCopyUnit(i)) real++;
        let copies = 0;
        for (let i = opened0; i < st1.opened; i++) if (e1.isCopyUnit(i)) copies++;
        out.copyOpens += copies;
        if (st1.sess.openedThisSession - sessOpened0 !== real) bad('I13', take, `${st1.opened - opened0} units opened (${real} new material), the session counted ${st1.sess.openedThisSession - sessOpened0}`);
        // I13 (c): a timed take over a copy moves its canonical estimate
        if (!untimed && !(chal && !clean) && copyBars.length) {
          out.copyTakes++;
          copyBars.forEach((b, i) => {
            const e = st1.est[b];
            if (e.mu === copyEst0[i].mu && e.v === copyEst0[i].v) bad('I13', take, `bars ${key} played copy material of bar ${b + 1}; its estimate did not move`);
          });
        }
      }
      if (chal) {
        if (clean) {
          out.chalClean++;
          // (a clean challenge with wrong notes in it is evidence against those bars too — the struggling learner's slips
          // pass the verdict on a 4-bar take: only a spotless one sets the floor)
          if (!Object.keys(res.barErrors ?? {}).length) chalFloor.set(key, Math.max(chalFloor.get(key) ?? 0, t.bps!.chal!.base));
        } else {
          out.chalMissed++;
          // I9 (restated, SPEC-PRACTICE-LOOP §3.6.4): a missed challenge costs nothing — after the episode the next take is
          // the one planned before it, with two named exceptions: a follow-up (I19: the same span, strictly between the base
          // + one step and the try before − one step, at most 2) and a localized miss's spot visit (I20: a window inside the
          // challenge's span, at that segment's own climb ask)
          const after = nextTask(plan);
          const base = t.bps!.chal!.base;
          const step = (x: number) => Math.round(x * Math.log(1.04));
          if (after?.bps?.chal?.follow) {
            out.follows = (out.follows ?? 0) + 1;
            if (after.from !== t.from || after.to !== t.to) bad('I19', take, `a follow-up on bars ${after.from}-${after.to}, the challenge was on ${key}`);
            if (after.tempo < base + step(base) - 1 || after.tempo > t.tempo - step(t.tempo) + 1 || after.tempo >= t.tempo) bad('I19', take, `a follow-up at ♩${after.tempo}: not strictly between the base ♩${base} and ♩${t.tempo}`);
            if (after.bps.chal.follow > 2) bad('I19', take, `follow-up number ${after.bps.chal.follow}`);
          } else if (after?.bps?.why === 'spot') {
            out.spots = (out.spots ?? 0) + 1;
            if (after.from < t.from || after.to > t.to) bad('I20', take, `a localized miss on ${key} visited bars ${after.from}-${after.to} outside it`);
          } else {
            if (planned && after && (after.from !== planned.from || after.to !== planned.to || after.tempo !== planned.tempo || after.spot !== planned.spot))
              bad('I9', take, `a missed challenge on bars ${key} at ♩${t.tempo}: planned ${planned.from}-${planned.to} ♩${planned.tempo}, asked ${after.from}-${after.to} ♩${after.tempo}`);
            if (planned && after && after.tempo < planned.tempo) bad('I9', take, `a missed challenge lowered the next ask ♩${planned.tempo} → ♩${after.tempo}`);
          }
        }
      }
      const g1 = balancedGate(plan)!;
      if (TRACE === `${id}:${profile}:${si}:${seed}`) console.log(`${chal ? 'challenge ' : ''}t${take} ${key}${t.bps?.zoom ? ' run' : ''} ${untimed ? 'free' : `♩${t.tempo}`} ${clean ? 'clean' : `miss ${JSON.stringify(res.barErrors)}`} why=${t.bps?.why} → ${gNum(g1)} opened ${plan.bps?.opened} hard ${hard[0]}: ${(() => { const e = Bps.of(plan.bps!, BPS_TUNED).E(hard[0]); return `♩${Math.round(target * Math.exp(e.mu))} sd ${Math.sqrt(e.v).toFixed(3)}`; })()}`);
      const opened1 = plan.bps!.opened;
      // I6: a part past the session's newMax is earned — the line before it was "More new bars today", and its proof held:
      // every open bar at the need (or this clean take brought the last one there) and the last earnRuns whole runs clean
      if (opened1 > opened0 && sessOpened0 >= BPS_TUNED.newMax) {
        out.earned++;
        const whole = !!t.bps?.zoom && t.from === 0 && t.to === end0 && !untimed;
        const gE = g0.k === 'chalRun' && gUnder ? gUnder : g0;
        if (gE.k !== 'earn') bad('I6', take, `a part past the session's ${BPS_TUNED.newMax} opened under the line ${gNum(g0)}`);
        else {
          const runs = gE.done + (whole && clean ? 1 : 0);
          if (runs < gE.runs) bad('I6', take, `a part was earned with ${runs} of ${gE.runs} clean whole runs`);
          // (a later pass of the written bar plays it too: written bars share one estimate)
          const covers = (b: number) => { for (let x = t.from; x <= t.to; x++) if ((plan.bps!.canon?.[x] ?? x) === b) return true; return false; };
          if (gE.bar !== null && !(clean && covers(gE.bar))) bad('I6', take, `a part was earned while bar ${gE.bar + 1} was short (${gNum(gE)}) and this take did not play it clean`);
          if (whole && !clean) bad('I6', take, 'a part was earned on a missed whole run');
        }
      }
      // I12: an opening — the next whole run is checked; the earned part's run count starts again (with I6)
      if (opened1 > opened0) {
        afterOpen = { before: lastWhole };
        if (g1.k === 'earn' && g1.done !== 0) bad('I12', take, `a part opened and the earned part's line kept ${g1.done} clean whole runs of the old whole`);
      }
      if (pendingOpenNow && !chal && opened1 === opened0) bad('I5', take, `"New bars: now" was shown, the take after it opened none`);
      if (!chal) pendingOpenNow = g1.k === 'openNow';
      if (g1.k === 'tempoNext') pendingTempoNext = g1.bpm;
      if (t.bps?.zoom && t.from === 0 && clean && !untimed) out.topRun = Math.max(out.topRun, t.to === plan.bps!.units[plan.bps!.units.length - 1].to && opened1 === plan.bps!.units.length ? t.tempo : 0);
      // (I25: the minute of the session the whole piece was first clean at the target)
      if (out.reachedMin === undefined && out.topRun >= target) {
        out.reachedMin = Math.round(secs / 6) / 10;
        out.reachedTotalMin = Math.round(totalSecs / 6) / 10;
      }
      // I1: a clean take never moves a goal away (an opening is progress: the next goal is a new one)
      // (clean with no wrong note at all: a long run passes the verdict with a slip in it, and that slip is honest evidence
      // against its bar)
      const spotless = clean && !Object.keys(res.barErrors ?? {}).length;
      if (spotless && !untimed && opened1 === opened0) {
        const h = harder(g0, g1);
        if (h) bad('I1', take, `${h} after a clean take of bars ${key} at ♩${t.tempo}`);
      }
      // I2: progress within K clean takes (a challenge is movement; a missed one is no miss for I4)
      if (chal) {
        sinceMove = 0;
        same = { key: '', n: 0 };
        // (a clean challenge over the bars a passage broke on is new evidence for them, as any clean take is)
        if (clean) for (const [k, m] of [...missAt]) if (m.bars.every(coversW)) missAt.delete(k);
      } else if (untimed) {
        // (the floor rule, I26: an untimed pass of the missed bars is the move after 2 misses at the floor — in time again
        // at the floor after it is no "same tempo again" for I4)
        const [a, z] = missRun.key ? missRun.key.split('-').map(Number) : [0, -1];
        if (t.from >= a && t.to <= z) missRun = { key: '', n: 0, tempo: 0 };
      } else {
        if (clean) {
          const prev = lastAsk.get(key);
          // (a passage asked at the target has nothing faster to be asked)
          const moved = (prev !== undefined && t.tempo > prev) || t.tempo >= target || opened1 > opened0 || closer(g0, g1);
          sinceMove = moved ? 0 : sinceMove + 1;
          if (sinceMove >= K) bad('I2', take, `${K} clean takes in a row and nothing moved (last: bars ${key} at ♩${t.tempo}, gate ${gNum(g1)}${plan.bps?.sess.slump ? ', slump' : ''})`);
          same = same.key === `${key}@${t.tempo}` ? { key: same.key, n: same.n + 1 } : { key: `${key}@${t.tempo}`, n: 1 };
          if (same.n > SAME_MAX) bad('I2', take, `bars ${key} at ♩${t.tempo} ${same.n} times in a row, all clean`);
        } else {
          // (a miss ends the run of consecutive clean takes)
          sinceMove = 0;
          same = { key: '', n: 0 };
        }
        lastAsk.set(key, t.tempo);
        // I9 bookkeeping: wrong notes over a passage's bars are new evidence against them, in a clean take too (a run passes
        // the verdict with a slip, and the slip lowers its bar): the floor of every passage holding them goes
        const broke = Object.keys(res.barErrors ?? {}).map(Number);
        if (broke.length)
          for (const k of [...chalFloor.keys()]) {
            const [a, z] = k.split('-').map(Number);
            // (a broken copy of a bar is evidence against the bar: one material, one estimate — practice/material.ts)
            const inK = (b: number) => { for (let x = a; x <= z; x++) if (cw(x) === cw(b)) return true; return false; };
            if (k === key || broke.some(inK)) chalFloor.delete(k);
          }
        // I4 bookkeeping
        if (clean) {
          // a clean take over the bars a passage broke on is new evidence for it: its next ask may rise
          // (a later pass of a written bar plays it too: written bars share one estimate)
          for (const [k, m] of [...missAt]) if (m.bars.every(coversW)) missAt.delete(k);
          missRun = { key: '', n: 0, tempo: 0 };
        } else {
          // (a miss over a passage's bars is new evidence against them: its floor went above)
          chalFloor.delete(key);
          const was = missAt.get(key);
          missAt.set(key, { tempo: Math.min(was?.tempo ?? Infinity, t.tempo), bars: [...new Set([...(was?.bars ?? []), ...Object.keys(res.barErrors ?? {}).map(Number)])] });
          missRun = missRun.key === key ? { key, n: missRun.n + 1, tempo: Math.min(missRun.tempo, t.tempo) } : { key, n: 1, tempo: t.tempo };
        }
      }
    }
    if (chals) out.chalSessions++;
    // I10: a session played for 15+ minutes with learned material (a part played on an earlier day) — the clean player
    // gets one (a piece already learned has no session: the coach's review runs take over)
    if (learnedAtStart && secs >= 15 * 60 && !chals) out.noChal.push(si);
    out.sessions = si + 1;
    out.opened = plan.bps?.opened ?? out.units;
    if (out.reachedAt === null && (plan.done || (plan.bps && plan.bps.opened === plan.bps.units.length && out.topRun >= target))) {
      out.reachedAt = si + 1;
      out.reachedTotalMin ??= Math.round(totalSecs / 6) / 10;
    }
    if (o.stopAtReach && out.reachedAt !== null) break;
  }
  out.plan = plan;
  return out;
}

/** The gate's number got harder (I1), or null. */
function harder(a: BpsGate, b: BpsGate): string | null {
  const rank: Record<BpsGate['k'], number> = { bar: 0, runs: 1, level: 2, openNow: 3, nextSession: 3, earn: 3, tempoRuns: 0, tempoNext: 1, chalRun: 2 };
  if (a.k === b.k) {
    // the same bar: its need never rises; another bar: the distance shown (need − now) never grows
    if (a.k === 'bar' && b.k === 'bar' && (a.bar === b.bar ? b.need > a.need : b.need - b.now > a.need - a.now + 1)) return `"bar ${a.bar + 1} ♩${a.need} (now ${a.now})" became "bar ${b.bar + 1} ♩${b.need} (now ${b.now})"`;
    if (a.k === 'runs' && b.k === 'runs' && b.done < a.done) return `clean runs ${a.done} → ${b.done}`;
    if (a.k === 'level' && b.k === 'level' && b.need > a.need) return `level need ♩${a.need} → ♩${b.need}`;
    if (a.k === 'tempoRuns' && b.k === 'tempoRuns' && b.done < a.done) return `tempo runs ${a.done} → ${b.done}`;
    if (a.k === 'earn' && b.k === 'earn') {
      if (b.done < a.done) return `earned part: clean whole runs ${a.done} → ${b.done}`;
      if (a.bar === null && b.bar !== null) return `earned part: every bar was there, now bar ${b.bar + 1} ♩${b.need} (now ${b.now})`;
      if (a.bar !== null && b.bar !== null && (a.bar === b.bar ? b.need > a.need : b.need - b.now > a.need - a.now + 1)) return `earned part: "bar ${a.bar + 1} ♩${a.need} (now ${a.now})" became "bar ${b.bar + 1} ♩${b.need} (now ${b.now})"`;
    }
    return null;
  }
  const opening = ['bar', 'runs', 'level', 'openNow', 'nextSession', 'earn'];
  if (opening.includes(a.k) && opening.includes(b.k) && rank[b.k] < rank[a.k]) return `"${a.k}" fell back to "${b.k}" (${gNum(b)})`;
  if (a.k === 'tempoNext' && b.k === 'tempoRuns') return `"tempo up next run" fell back to "${b.done} of ${b.need} runs"`;
  return null;
}
/** The gate's number got closer (I2). */
function closer(a: BpsGate, b: BpsGate): boolean {
  const rank: Record<BpsGate['k'], number> = { bar: 0, runs: 1, level: 2, openNow: 3, nextSession: 3, earn: 3, tempoRuns: 0, tempoNext: 1, chalRun: 2 };
  if (a.k !== b.k) return rank[b.k] > rank[a.k];
  if (a.k === 'bar' && b.k === 'bar') return b.need < a.need || b.now > a.now || b.bar !== a.bar;
  if (a.k === 'level' && b.k === 'level') return b.now > a.now;
  if (a.k === 'runs' && b.k === 'runs') return b.done > a.done;
  if (a.k === 'tempoRuns' && b.k === 'tempoRuns') return b.done > a.done;
  if (a.k === 'tempoNext' && b.k === 'tempoNext') return b.bpm > a.bpm;
  if (a.k === 'earn' && b.k === 'earn') return b.done > a.done || b.bar !== a.bar || (b.bar !== null && (b.need < a.need || b.now > a.now));
  return false;
}
/** I5: the gate's numbers are the engine's thresholds. */
function checkGateMatches(plan: PlanState, g: BpsGate, bad: (m: string) => void): void {
  const st = cloneBps(plan.bps!);
  const eng = Bps.of(st, BPS_TUNED);
  const bpmOf = (u: number) => Math.round(st.target * Math.exp(u));
  if (g.k === 'bar') {
    if (g.now >= g.need && bpmOf(eng.L(g.bar) + 1e-9) >= bpmOf(eng.level())) bad(`"bar ${g.bar + 1} hits ♩${g.need} (now ${g.now})": already there`);
    if (g.now > g.need) bad(`"bar ${g.bar + 1} hits ♩${g.need} (now ${g.now})": now is past the need`);
    // the number is the engine's: the bar's estimate at exactly ♩need meets the opening condition, half a ♩ under does not
    const ref = eng.gateRef();
    const lags = (bpm: number) => {
      const p = cloneBps(st);
      p.sess.balRef = ref;
      const e = Bps.of(p, BPS_TUNED);
      e.est[e.c(g.bar)].mu = Math.log(bpm / p.target);
      return e.laggingBars(e.gateRef(), true).includes(g.bar);
    };
    if (!eng.laggingBars(ref, true).includes(g.bar)) bad(`"bar ${g.bar + 1} hits ♩${g.need}": the engine does not wait on it`);
    if (lags(g.need)) bad(`"bar ${g.bar + 1} hits ♩${g.need}": at ♩${g.need} the engine still waits on it`);
    if (!lags(g.need - 0.5)) bad(`"bar ${g.bar + 1} hits ♩${g.need}": the engine has it there at ♩${g.need - 0.5}`);
  }
  if (g.k === 'earn') {
    if (g.from !== 0 || g.to !== eng.openEnd) bad(`"More new bars today": the runs named are of bars ${g.from + 1}–${g.to + 1}, the open part is 1–${eng.openEnd + 1}`);
    // (the whole run's ladder, carried across openings: its clean whole runs since the last opening)
    const done = st.sess.ladder?.[WHOLE]?.earn ?? 0;
    if (Math.min(done, g.runs) !== g.done) bad(`"More new bars today": ${g.done} clean runs shown, the engine counts ${done}`);
    const short = eng.earnShort();
    if (g.bar === null && short.length) bad(`"More new bars today after runs": bars ${short.map((b) => b + 1).join(', ')} are still short`);
    if (g.bar !== null) {
      if (!short.includes(g.bar)) bad(`"More new bars today: bar ${g.bar + 1} at ♩${g.need}": the engine has it there`);
      if (g.now >= g.need) bad(`"More new bars today: bar ${g.bar + 1} at ♩${g.need} (now ${g.now})": now is past the need`);
      // the number is the engine's: the bar's estimate at exactly ♩need meets it, half a ♩ under does not
      const at = (bpm: number) => {
        const p = cloneBps(st);
        const e = Bps.of(p, BPS_TUNED);
        e.est[e.c(g.bar!)].mu = Math.log(bpm / p.target);
        return !e.earnShort().includes(g.bar!);
      };
      if (!at(g.need)) bad(`"More new bars today: bar ${g.bar + 1} at ♩${g.need}": at ♩${g.need} the engine still has it short`);
      if (at(g.need - 0.5)) bad(`"More new bars today: bar ${g.bar + 1} at ♩${g.need}": the engine has it there at ♩${g.need - 0.5}`);
    }
  }
  if (g.k === 'level' && g.now >= g.need) bad(`"bars hit ♩${g.need} (now ${g.now})": now is past the need`);
  if (g.k === 'tempoNext') {
    const lad = st.sess.ladder?.[WHOLE];
    if (lad && g.bpm <= lad.bpm && g.bpm < st.target) bad(`"Tempo up: the next run at ♩${g.bpm}" is not above the last run (♩${lad.bpm})`);
  }
}

// ------------------------------------------------------------------------------------------------ the sweep

const LIB = libraryFor('piano');
/** The sample: In May and the Minuet, then per level the first two pieces by id (≥ 12 pieces, every level). */
export function sample(): LibraryItem[] {
  const out: LibraryItem[] = [];
  for (const id of ['behr-in-may', 'minuet-g-anh114']) out.push(LIB.find((x) => x.id === id)!);
  for (let lv = 0; lv <= 8; lv++) {
    const xs = LIB.filter((x) => x.level === lv && !out.includes(x) && x.type !== 'etude').sort((a, b) => a.id.localeCompare(b.id));
    out.push(...xs.slice(0, lv <= 3 ? 2 : 1));
  }
  return out;
}

const PRINT = !!process.env.NOSTALL_PRINT;
const TRACE = process.env.NOSTALL_TRACE ?? '';
const SEEDS = Number(process.env.NOSTALL_SEEDS ?? 1);
const PROFILES: Profile[] = ['clean', 'mostly', 'ceiling', 'returning', 'beginner', 'struggling'];

SUITES.push(() =>
  (process.env.NOSTALL_LIB ? describe.skip : describe)('the piece coach never stalls (principle sweep)', async () => {
  const items = sample();
  const pieces = await Promise.all(items.map(async (it) => ({ it, p: await loadLibraryPiece(it) })));
  it('samples at least 12 pieces, every level, In May and the Minuet', () => {
    expect(items.length).toBeGreaterThanOrEqual(12);
    expect(new Set(items.map((x) => x.level)).size).toBe(9);
  });
  const all: Violation[] = [];
  const reach: { id: string; units: number; bound: number; at: number | null }[] = [];
  let earned = 0;
  let carried = 0;
  let needChecks = 0;
  let chalClean = 0;
  let chalMissed = 0;
  let copyTakes = 0;
  let copyOpens = 0;
  let ladderHolds = 0;
  const rescues = { visit: 0, run: 0, left: 0 };
  const noChal: string[] = [];
  // I27: per piece with ornament signs, the clean learner (who never plays an ornament): reached, and the step's takes
  const ornReach: { id: string; at: number | null; takes: number }[] = [];
  for (const { it: item, p } of pieces) {
    const target = libraryTarget(item, p);
    for (const prof of PROFILES) for (let k = 0; k < SEEDS; k++) {
      const r = runLearner(item.id, p, target, prof, 20261210 + item.id.length * 31 + PROFILES.indexOf(prof) + 7919 * k, { sessions: 5 });
      all.push(...r.violations);
      earned += r.earned;
      carried += r.carried;
      needChecks += r.needChecks;
      chalClean += r.chalClean;
      chalMissed += r.chalMissed;
      copyTakes += r.copyTakes;
      copyOpens += r.copyOpens;
      ladderHolds += r.ladderHolds;
      for (const k of ['visit', 'run', 'left'] as const) rescues[k] += r.rescues?.[k] ?? 0;
      if (prof === 'clean' && r.noChal.length) noChal.push(`${item.id}: sessions ${r.noChal.map((x) => x + 1).join(', ')} had learned material and no challenge`);
      if (PRINT) console.log(`${item.id} L${item.level} ${prof} seed ${20261210 + item.id.length * 31 + PROFILES.indexOf(prof) + 7919 * k}: takes ${r.takes}, opened ${r.opened}/${r.units}, top run ♩${r.topRun}/${target}, need checks ${r.needChecks}, violations ${r.violations.map((v) => v.inv).join(',')}`);
    }
    // I26's "left after 2 untimed misses" needs a struggling learner who fails both untimed passes at the floor — one seed of the
    // sweep reached it once, and the session-opening warm-up of a passage (2026-12-21) moved that trajectory: one more struggling
    // learner on a chorale (seed 20261210 + 7919, left twice) keeps the path exercised (every invariant is checked on it)
    if (item.id === 'bach-chorale-001' && SEEDS < 2) {
      const r = runLearner(item.id, p, target, 'struggling', 20261210 + item.id.length * 31 + PROFILES.indexOf('struggling') + 7919, { sessions: 5 });
      all.push(...r.violations);
      for (const k of ['visit', 'run', 'left'] as const) rescues[k] += r.rescues?.[k] ?? 0;
    }
    // I8 needs a bar that lags across sessions with no opening between: since the whole run's ladder carries across
    // openings (SPEC-PRACTICE-LOOP §3.5) laggards catch up sooner and the one-seed sweep rarely shows one, so one more
    // 'mostly' learner on the piece whose hard bar lags longest keeps I8 exercised (every invariant is checked on it)
    if (item.id === 'aria-warum-516' && SEEDS < 2) {
      // (P3: with the I2 floor lift and the run ladder carried, a lagging bar now catches up inside a 15–25-minute
      // session; short sessions keep one lagging across sessions — 4–6 minutes since the I25 fast track: a clean take at T
      // lifts the bars to its climb point, so 6–9 minutes now catch a laggard up too)
      // (since the broken bars are worked on right after the run, 2026-12-23, that learner's laggards catch up too: a struggling
      // one keeps one lagging across sessions)
      const r = runLearner(item.id, p, target, 'struggling', 20269579, { sessions: 6, minutes: [4, 6] });
      all.push(...r.violations);
      needChecks += r.needChecks;
      ladderHolds += r.ladderHolds;
    }
    const plan0 = adoptBalanced(initPlan(p, { target }, '2026-12-10'), p, 'x');
    const eng = Bps.of(plan0.bps!, BPS_TUNED);
    const U = plan0.bps!.units.filter((_, i) => !eng.isCopyUnit(i)).length;
    const bound = Math.ceil((U - 1) / BPS_TUNED.newMax) + 4;
    const r = runLearner(item.id, p, target, 'clean', 7 + item.id.length, { sessions: bound + 6, stopAtReach: true });
    reach.push({ id: item.id, units: U, bound, at: r.reachedAt });
    if (signsOf(p).length) ornReach.push({ id: item.id, at: r.reachedAt, takes: r.ornTakes ?? 0 });
    all.push(...r.violations.filter((v) => v.inv === 'I27'));
    earned += r.earned;
    if (PRINT) console.log(`I3 ${item.id}: bars ${p.bars.length} units ${U}, bound ${bound}, reached at ${r.reachedAt} (sessions ${r.sessions}, opened ${r.opened}/${r.units}, top run ♩${r.topRun}/${target}, takes ${r.takes})`);
  }
  if (PRINT) for (const v of all) console.log(`${v.inv} ${v.piece} ${v.profile} s${v.session} t${v.take}: ${v.msg}`);
  const of = (inv: string) => all.filter((v) => v.inv === inv).map((v) => `${v.piece} ${v.profile} session ${v.session + 1} take ${v.take}: ${v.msg}`);
  it('I1: a clean take never moves a goal away', () => expect(of('I1')).toEqual([]));
  // I27 (owner 2026-12-13, ornaments: two marks): a learner who never plays the ornaments still reaches "learned" — the
  // add-ornaments step offers itself on steady bars, is never evidence for their tempo, and is not asked again on the same
  // bars once the learner left the ornaments out
  it('I27: a learner who never plays ornaments still reaches the whole piece at the target; the step stays out of the way', () => {
    expect(of('I27')).toEqual([]);
    expect(ornReach.length).toBeGreaterThan(0);
    expect(ornReach.filter((r) => r.at === null).map((r) => `${r.id}: never reached`)).toEqual([]);
    if (PRINT) console.log(`I27: ${ornReach.map((r) => `${r.id} reached ${r.at}, step takes ${r.takes}`).join('; ')}`);
    expect(ornReach.some((r) => r.takes > 0)).toBe(true);
  });
  it('I2: something moves within K clean takes; never the same take at one tempo more than 4 times in a row', () => expect(of('I2')).toEqual([]));
  it('I3: a clean player reaches the whole piece at the target within ⌈(U−1)/2⌉ + 4 sessions', () =>
    expect(reach.filter((r) => r.at === null || r.at > r.bound).map((r) => `${r.id}: ${r.units} units, bound ${r.bound}, reached ${r.at ?? 'never'}`)).toEqual([]));
  it('I4: misses never raise the tempo; a run of misses lowers it or narrows it', () => expect(of('I4')).toEqual([]));
  it('I28: after a clean take the same part never comes back slower in the session, until a miss on its bars', () => expect(of('I28')).toEqual([]));
  it('I5: the condition line is the engine’s own condition and number', () => expect(of('I5')).toEqual([]));
  it('I14 (P6): the branch that decides each take is the first of §1.4 that applies (the sweep’s own predicates)', () => {
    expect(of('I14')).toEqual([]);
  });
  it('I15 (P5): "Practise these bars" — the next take is exactly the chosen bars, every time the driver chooses', () => expect(of('I15')).toEqual([]));
  it('I6: a part past the session’s 2 is earned (every open bar at the goal and 2 clean whole runs), and the sweep earns some', () => {
    expect(of('I6')).toEqual([]);
    if (PRINT) console.log(`earned parts in the sweep: ${earned}`);
    expect(earned).toBeGreaterThan(0);
  });
  it('I7: a session’s first run of a block is never above an earlier session’s missed run of it (the step-down is carried)', () => {
    expect(of('I7')).toEqual([]);
    if (PRINT) console.log(`first runs after a missed run the session before: ${carried}`);
    expect(carried).toBeGreaterThan(0);
  });
  it('I9: a missed challenge never lowers a later ask; a clean one never leaves a later ask under the one it rose from', () => {
    expect(of('I9')).toEqual([]);
    if (PRINT) console.log(`challenges: ${chalClean} clean, ${chalMissed} missed`);
    expect(chalClean).toBeGreaterThan(0);
    expect(chalMissed).toBeGreaterThan(0);
  });
  it('I10: a learner who always passes gets a challenge in every 15+ minute session with learned material', () => expect(noChal).toEqual([]));
  // I25 (owner 2026-12-10, "never hold back an advanced player"): an expert — every take clean up to 5 % over the target,
  // the piece's two hardest bars missed above that — in 25-minute sessions. The one-session bound: a piece of at most 32
  // written bars reaches its target in the first session. Why 32: the expert's 25 minutes go to a first pass of each new
  // part (~3 takes), then whole runs climbing from ~84 % of the target in galloping steps (4, 8, 16 %) — at ≤ 32 bars
  // (≤ 80 s at the target in the library) the opening and some 6–8 whole runs fit in 25 minutes; up to 64 bars it takes
  // two sessions; longer pieces (the L6–L8 suites, 108–150 bars, 1½–3½ minutes a run) are bounded by run time, not by a
  // gate: reached within 5 sessions. Every invariant of the sweep holds for the expert too.
  it('I25: an expert reaches the target in one session on a piece of ≤ 32 bars, two up to 64, five beyond, and nothing holds them back', () => {
    const rows: string[] = [];
    const bad: string[] = [];
    for (const { it: item, p } of pieces) {
      const target = libraryTarget(item, p);
      const r = runLearner(item.id, p, target, 'expert', 99 + item.id.length, { sessions: 8, stopAtReach: true, minutes: [25, 25] });
      const bars = p.bars.length;
      const bound = bars <= 32 ? 1 : bars <= 64 ? 2 : 5;
      rows.push(`${item.id} (${bars} bars): session ${r.reachedAt}, minute ${r.reachedMin ?? '-'}, bound ${bound}`);
      if (r.reachedAt === null || r.reachedAt > bound) bad.push(`${item.id}: ${bars} bars reached in session ${r.reachedAt} (bound ${bound})`);
      for (const v of r.violations) bad.push(`${item.id}: ${v.inv} ${v.msg}`);
    }
    if (PRINT) console.log(`I25 expert: ${rows.join(' · ')}`);
    expect(bad).toEqual([]);
  });
  it('I12: the run ladder survives an opening (the first whole run after it holds, never a step up; the earned count starts again)', () => {
    expect(of('I12')).toEqual([]);
    if (PRINT) console.log(`first whole runs after an opening checked: ${ladderHolds}`);
    expect(ladderHolds).toBeGreaterThan(0);
  });
  it('I13: identical material is never re-earned (copies open with their originals, never a visit or a new part of their own, one estimate, moved by every take over it)', () => {
    expect(of('I13')).toEqual([]);
    if (PRINT) console.log(`takes over copy material: ${copyTakes}; copy units opened for free: ${copyOpens}`);
    expect(copyTakes).toBeGreaterThan(0);
    expect(copyOpens).toBeGreaterThan(0);
  });
  it('I26: 2 misses in a row at the floor → an untimed pass next, never a silent drop; its 2 misses → left; no loop', () => {
    expect(of('I26')).toEqual([]);
    if (PRINT) console.log(`floor rescues: ${rescues.visit} visits, ${rescues.run} runs; left after 2 untimed misses: ${rescues.left}`);
    // (the beginner and the struggling learner reach the floor rule on visits and runs, and the struggling one fails it)
    expect(rescues.visit).toBeGreaterThan(0);
    expect(rescues.run).toBeGreaterThan(0);
    expect(rescues.left).toBeGreaterThan(0);
  });
  // 2026-12-14: the 'struggling' learner whose untimed passes never fail. Two real engine edges the 140-seed sweep of the
  // Minuet showed with it, both fixed in the shared engine (piece/bps.ts): I13 — a localized miss in a challenge run over
  // copy bars made a spot visit on the copy's own segment (seed 20483413); I8 — a bar the line named right after an opening,
  // whose need fell away with the first take's miss, left no kept need and the next session named it higher (seed 20974391).
  it('struggling-free on the Minuet: a spot after a missed challenge is on the original of a copy (I13), a need shown is a need kept (I8)', () => {
    const mi = pieces.find((x) => x.it.id === 'minuet-g-anh114')!;
    const target = libraryTarget(mi.it, mi.p);
    for (const seed of [20483413, 20974391]) {
      const r = runLearner(mi.it.id, mi.p, target, 'struggling-free', seed, { sessions: 5 });
      expect(r.violations.map((v) => `${v.inv} s${v.session + 1} t${v.take}: ${v.msg}`), `seed ${seed}`).toEqual([]);
    }
  });
  it('I8: a bar’s need on the new-bars line never rises from one session to the next', () => {
    expect(of('I8')).toEqual([]);
    if (PRINT) console.log(`'bar' lines after an earlier session's need for the same bar: ${needChecks}`);
    expect(needChecks).toBeGreaterThan(0);
  });
}));

// The owner's "In May" morning, 2026-12-10 (target ♩96, musical floor ♩77 = the 80 % cap): 4 of its 8 parts open, 2 of
// them opened that session, then 24 takes over bars 1–12, almost all clean, every one at ♩77 — the tempo never rose, and
// the new-bars line asked one bar for ♩105, over the piece's own target. The plan as that session stood, the 24 takes
// replayed through the coach as they were played, then the fixed engine schedules on.
SUITES.push(() =>
  (process.env.NOSTALL_LIB ? describe.skip : describe)('replay: the owner’s In May morning (24 takes at ♩77)', async () => {
  const item = LIB.find((x) => x.id === 'behr-in-may')!;
  const p = await loadLibraryPiece(item);
  const target = libraryTarget(item, p);
  const order = [['c0', 0, 3], ['c0', 0, 3], ['c0', 0, 3], ['j0-11', 0, 11], ['c1', 4, 7], ['c1', 4, 7], ['c1', 4, 7], ['j0-11', 0, 11], ['c2', 8, 11], ['c2', 8, 11], ['c2', 8, 11], ['j0-11', 0, 11]] as const;
  /** The morning's takes: bars, and the bar that broke (two misses in 24). */
  const LOG = Array.from({ length: 24 }, (_, i) => {
    const [chunk, from, to] = order[i % order.length];
    return { chunk, from, to, miss: i === 5 ? 6 : i === 17 ? 9 : undefined };
  });
  const notes = (b: number) => p.notes.filter((n) => n.bar === b).length;
  function morning(): { plan: PlanState; clock: number } {
    let plan = adoptBalanced(initPlan(p, { target }, '2026-12-09'), p, 'piece:lib:behr-in-may');
    let clock = Date.UTC(2026, 11, 10, 7, 0, 0);
    plan = startDay(plan, '2026-12-10', { now: new Date(clock) });
    // the session as it stood: parts 1–4 open (two of them opened this session), bars 1–12 at about ♩77
    const st = cloneBps(plan.bps!);
    st.opened = 4;
    st.sess.openedThisSession = 2;
    for (let b = 0; b <= 11; b++) st.est[b] = { ...st.est[b], mu: Math.log(77 / target), v: 0.05 ** 2, t: st.day };
    plan = { ...plan, bps: st, chunks: plan.chunks.map((c, i) => (i < 4 ? { ...c, status: 'open' as const } : c)) };
    for (const x of LOG) {
      const barNotes: Record<number, number> = {};
      const barErrors: Record<number, number> = {};
      let n = 0;
      for (let b = x.from; b <= x.to; b++) n += barNotes[b] = notes(b);
      const e = x.miss !== undefined ? notes(x.miss) : 0;
      if (x.miss !== undefined) barErrors[x.miss] = e;
      const run = x.chunk.startsWith('j');
      const task: Task = { chunk: x.chunk, kind: run ? 'join' : 'chunk', from: x.from, to: x.to, tempo: 77, bps: { seg: 'U0', why: 'weakest', zoom: run, ctx: run } };
      plan = recordRep(plan, task, { acc: 1 - e / n, timingOk: true, barErrors, barNotes, errorBar: x.miss ?? null }, new Date(clock)).state;
      clock += 25_000;
    }
    return { plan, clock };
  }
  it('after the replayed morning the condition line asks nothing over the piece’s target', () => {
    const g = balancedGate(morning().plan)!;
    // the session's share of new parts is used: one more is earned (owner 2026-12-10) — every open bar near the target and
    // 2 clean whole runs; never a number over the piece's target (it was "bar … at ♩105")
    expect(g.k).toBe('earn');
    if (g.k === 'earn') expect(g.need).toBeLessThanOrEqual(target);
  });
  it('the fixed engine raises the tempo: within K clean takes a passage is asked over ♩77', () => {
    let { plan, clock } = morning();
    const asked: number[] = [];
    for (let i = 0; i < K; i++) {
      const t = nextTask(plan)!;
      asked.push(t.tempo);
      const barNotes: Record<number, number> = {};
      for (let b = t.from; b <= t.to; b++) barNotes[b] = notes(b);
      plan = t.spot === 'free' ? recordSpotFree(plan, { acc: 1 }).state : recordRep(plan, t, { acc: 1, timingOk: true, barErrors: {}, barNotes }, new Date(clock)).state;
      clock += 25_000;
    }
    if (PRINT) console.log(`In May after the morning: ${asked.map((x) => `♩${x}`).join(' ')}`);
    expect(Math.max(...asked)).toBeGreaterThan(77);
  });
}));

// SPEC-PRACTICE-LOOP P1 (§5): Behr "In May" has no repeat sign, yet 20 of its 32 bars are literal copies (the owner's list
// of 2026-12-10). One material map (practice/material.ts canonOf) replaces the repeat-sign map for learning: the copies
// share their originals' evidence and open with them, so 5 openings do instead of 8. Old stored plans migrate on read
// (BpsState.canonV), pooling estimates conservatively.
SUITES.push(() =>
  (process.env.NOSTALL_LIB ? describe.skip : describe)('In May 2026-12-10: identical material (I13) and the plan migration', async () => {
  const item = LIB.find((x) => x.id === 'behr-in-may')!;
  const p = await loadLibraryPiece(item);
  const target = libraryTarget(item, p);
  const adopt = () => adoptBalanced(initPlan(p, { target }, '2026-12-10'), p, 'piece:lib:behr-in-may');
  it('the owner’s list: 20 of 32 bars are copies; units 8–11, 20–23 and 24–27 are copies; the spans 8–11, 7–8, 20–23, 19–20, 11–12 get no visit of their own', () => {
    const c = canonOf(p);
    const want: Record<number, number> = { 2: 0, 8: 0, 10: 0, 24: 0, 26: 0, 3: 1, 7: 1, 9: 1, 11: 1, 25: 1, 27: 1, 12: 4, 28: 4, 19: 15, 20: 16, 21: 17, 22: 18, 23: 15, 29: 13, 30: 14 };
    expect(c.map((_, b) => want[b] ?? b)).toEqual(c);
    expect(c.filter((x, b) => x !== b).length).toBe(20);
    const plan = adopt();
    expect(plan.bps!.canon).toEqual(c);
    const eng = Bps.of(plan.bps!, BPS_TUNED);
    expect(plan.bps!.units.map((_, i) => eng.isCopyUnit(i))).toEqual([false, false, true, false, false, true, true, false]);
    const span = (from: number, to: number) => eng.segs.find((sg) => sg.from === from && sg.to === to)!;
    for (const [a, z] of [[8, 11], [7, 8], [20, 23], [19, 20], [11, 12]]) expect(span(a, z).copy, `bars ${a}–${z}`).toBe(true);
    // a copy bar in a new neighbourhood keeps its seam: 23 → 24 (15 → 0) and 30 → 31 are real seams
    expect(span(23, 24).copy).toBeFalsy();
    expect(span(27, 28).copy).toBe(true);
  });
  it('5 openings instead of 8: a clean learner has every unit open within 2 sessions, never later than on the repeat-sign map', () => {
    const plan0 = adopt();
    const notes = (b: number) => p.notes.filter((n) => n.bar === b).length;
    const run = (canon: boolean) => {
      const st = cloneBps(plan0.bps!);
      if (!canon) delete st.canon;
      const eng = Bps.of(st, BPS_TUNED);
      const opens0 = st.stats.opens;
      const opens = () => st.stats.opens - opens0;
      for (let s = 0; s < 8; s++) {
        eng.startSession(st.day + (s ? 1 : 0), 20 * 60);
        let el = 0;
        while (el < 20 * 60) {
          const t = eng.next(20 * 60 - el);
          const barNotes: Record<number, number> = {};
          let beats = 0;
          for (let b = t.from; b <= t.to; b++) {
            barNotes[b] = notes(b);
            beats += p.bars[b].beats;
          }
          const dur = (beats * 60) / (t.bpm ?? 45) + 6;
          eng.record(t, { barErrors: {}, barNotes, acc: 1, clean: true, dur });
          el += dur;
        }
        eng.endSession();
        if (eng.opened === st.units.length) return { sessions: s + 1, opens: opens() };
      }
      return { sessions: Infinity, opens: opens() };
    };
    const now = run(true);
    const old = run(false);
    if (PRINT) console.log(`In May, a clean learner: every unit open after ${now.sessions} sessions (${now.opens} openings) — the repeat-sign map: ${old.sessions} sessions (${old.opens} openings)`);
    expect(now.opens).toBe(4);
    expect(old.opens).toBe(7);
    expect(now.sessions).toBeLessThanOrEqual(2);
    // (since the I25 fast track a clean learner opens every unit in one session on either map; the canon map needs fewer
    // openings for it and is never slower)
    expect(now.sessions).toBeLessThanOrEqual(old.sessions);
  });
  it('an old stored plan (repeat-sign map, 6 of 8 units open) migrates once: estimates pooled low, needs pooled low, copy segments re-pointed, history kept', () => {
    // the plan as stored on 2026-12-10 (before material identity): no map (In May has no repeat sign), every bar its own
    const base = adopt();
    const st = cloneBps(base.bps!);
    delete st.canon;
    delete st.canonV;
    st.opened = 6;
    const d = st.day;
    const tempo: Record<number, number> = { 16: 109, 20: 92 };
    for (let b = 0; b <= 23; b++) st.est[b] = { ...st.est[b], mu: Math.log((tempo[b] ?? 80 + (b % 7) * 3) / target), v: (0.03 + (b % 3) * 0.01) ** 2, t: d - (b % 2), S: 3 + (b % 4) };
    st.barNeed = { 16: 95, 20: 90, 5: 84 };
    st.carried = ['U5'];
    st.parkedTomorrow = ['U2'];
    st.segDays = { U0: [d - 1], U2: [d], U5: [d], J4: [d - 1] };
    st.segLastDay = { U0: d - 1, U2: d, U5: d, J4: d - 1 };
    st.runMiss = { '0-23': { bpm: 80, miss: 1, clean: 77 } };
    st.sess.queue = [{ from: 0, to: 23, bpm: 80, ctx: true, zoom: true, seg: 'U5', why: 'zoom' }];
    // the session's run ladders under bar ranges (the whole open part 0–23 and a section)
    st.sess.ladder = { '0-23': { bpm: 80, streak: 2, miss: 0 }, '8-15': { bpm: 82, streak: 1, miss: 0 } };
    const stored: PlanState = JSON.parse(JSON.stringify({ ...base, bps: st, chunks: base.chunks.map((c, i) => (i < 6 ? { ...c, status: 'open' } : c)) }));
    const old = stored.bps!;
    const plan = adoptBalanced(stored, p, 'piece:lib:behr-in-may');
    const m = plan.bps!;
    expect(m.canonV).toBe(2);
    expect(m.canon).toEqual(canonOf(p));
    const eng = Bps.of(m, BPS_TUNED);
    // estimates: per class the lowest μ, the widest spread, the latest day (bar 16 and its copy 20: min(109, 92) = 92)
    expect(Math.round(target * Math.exp(eng.E(16).mu))).toBe(92);
    expect(eng.E(20)).toBe(eng.E(16));
    for (let k = 0; k < 32; k++) {
      const cls = Array.from({ length: 32 }, (_, b) => b).filter((b) => m.canon![b] === k && old.est[b].t >= 0);
      if (!cls.length || m.canon![k] !== k) continue;
      expect(eng.E(k).mu).toBeCloseTo(Math.min(...cls.map((b) => old.est[b].mu)), 12);
      expect(eng.E(k).v).toBeCloseTo(Math.max(...cls.map((b) => old.est[b].v)), 12);
      expect(eng.E(k).t).toBe(Math.max(...cls.map((b) => old.est[b].t)));
    }
    // nothing is asked faster because of the load: no played bar's estimate rose (a locked copy reads its original's now)
    for (let b = 0; b < 32; b++) if (old.est[b].t >= 0) expect(eng.E(b).mu).toBeLessThanOrEqual(old.est[b].mu + 1e-12);
    // the kept needs: per class the lowest (bar 20's ♩90 is bar 16's now)
    expect(m.barNeed).toEqual({ 16: 90, 5: 84 });
    // copy segments named in the lists are their canonical segments (bars 20–23 = 16–18, 15: units 16–19 and 12–15)
    expect(m.carried).toEqual(['U4', 'U3']);
    expect(m.parkedTomorrow).toEqual(['U0']);
    expect(m.segDays.U0).toEqual([d - 1, d]);
    expect(m.segDays.U2).toBeUndefined();
    expect(m.segLastDay.U4).toBe(d);
    // the session's planned takes are planned again; the open part runs on through the copy unit 24–27
    expect(m.sess.queue).toEqual([]);
    expect(m.sess.visit).toBeNull();
    // the whole open part's ladder is the whole ladder W (SPEC-PRACTICE-LOOP §3.5), its clean runs the earned count; a
    // section keeps its range
    expect(m.sess.ladder).toEqual({ W: { bpm: 80, streak: 2, miss: 0, earn: 2, to: 23 }, '8-15': { bpm: 82, streak: 1, miss: 0 } });
    expect(m.opened).toBe(7);
    expect(plan.chunks.filter((c) => plan.order.includes(c.id)).sort((a, b) => a.from - b.from).map((c) => c.status !== 'locked')).toEqual([true, true, true, true, true, true, true, false]);
    // history is never rewritten
    expect(plan.log).toEqual(stored.log);
    expect(m.est[20]).toEqual(old.est[20]);
    expect(m.stats.opens).toBe(old.stats.opens);
    // idempotent: a second read changes nothing
    expect(canonMigrate(m, p)).toBe(m);
    expect(adoptBalanced(plan, p, 'piece:lib:behr-in-may')).toBe(plan);
    // and the plan runs: a take, its line
    const t = nextTask(plan)!;
    expect(t.tempo).toBeGreaterThan(0);
    expect(balancedGate(plan)).not.toBeNull();
  });
}));

// SPEC-PRACTICE-LOOP P2 (§3.5): the owner's In May day of 2026-12-10, replayed from the spec's §0 data through the scheduler
// (piece/bps.ts) — the logged spots and runs go in as played (all at the tempos logged; the 10:55 session's 12–15 visit
// with its two misses on bar 13). The parts open as they did that day: a logged take over bars not open yet opens the next
// parts first (each opening through the scheduler's own opening; the copies they bring open with them). Before each
// logged whole run the scheduler is asked what tempo it would ask for it. The repeat-sign map with a ladder per bar range
// (the engine of that day) against the one material map with the whole run's ladder carried across openings.
SUITES.push(() =>
  (process.env.NOSTALL_LIB ? describe.skip : describe)('In May 2026-12-10, replayed: the run ladder survives an opening (I12), copies open with their originals', async () => {
  const item = LIB.find((x) => x.id === 'behr-in-may')!;
  const p = await loadLibraryPiece(item);
  const target = libraryTarget(item, p);
  const notes = (b: number) => p.notes.filter((n) => n.bar === b).length;
  type Step = { from: number; to: number; bpm: number; run?: true; miss?: number };
  const spot = (from: number, to: number, ...bpm: number[]): Step[] => bpm.map((x) => ({ from, to, bpm: x }));
  const run = (to: number, bpm: number): Step => ({ from: 0, to, bpm, run: true });
  // 06:19–06:37: spots 3–4, 4–7, 0–3, 8–11, 7–8, all at ♩77; runs 0–7, 0–11, 0–11 at ♩77
  const S1: Step[] = [...spot(3, 4, 77, 77, 77), ...spot(4, 7, 77, 77, 77), run(7, 77), ...spot(0, 3, 77, 77, 77), ...spot(8, 11, 77, 77, 77), run(11, 77), ...spot(7, 8, 77, 77, 77), run(11, 77)];
  // 10:55–11:06: 0–3 78→82; run 0–15 ♩77; 20–23 77→82; 19–20 79→83; run 0–23 ♩77; 11–12 81→85; run 0–23 ♩77;
  // 12–15 77–80 with 2 misses on bar 13; 15–16 92→96; run 0–23 ♩80
  const S2: Step[] = [
    ...spot(0, 3, 78, 80, 82), run(15, 77), ...spot(20, 23, 77, 80, 82), ...spot(19, 20, 79, 81, 83), run(23, 77), ...spot(11, 12, 81, 83, 85), run(23, 77),
    { from: 12, to: 15, bpm: 77 }, { from: 12, to: 15, bpm: 80, miss: 13 }, { from: 12, to: 15, bpm: 78 }, { from: 12, to: 15, bpm: 80, miss: 13 }, { from: 12, to: 15, bpm: 80 },
    ...spot(15, 16, 92, 94, 96), run(23, 80),
  ];
  type Out = { asks: { at: string; ask: number; played: number; openEnd: number; lad?: RunLadder }[]; opens: number; opened: number[]; lad: string[] };
  function replay(material: boolean, cfg: Partial<BpsConfig>): Out {
    const plan = adoptBalanced(initPlan(p, { target }, '2026-12-09'), p, 'piece:lib:behr-in-may');
    const st = cloneBps(plan.bps!);
    if (!material) delete st.canon;
    const eng = Bps.of(st, { ...BPS_TUNED, ...cfg });
    const out: Out = { asks: [], opens: 0, opened: [], lad: [] };
    const opens0 = st.stats.opens;
    const day = st.day + 1;
    for (const [si, steps] of [S1, S2].entries()) {
      eng.startSession(day, 25 * 60);
      for (const x0 of steps) {
        // the parts the logged take plays open first, as they did that day
        while (x0.to > eng.openEnd) (eng as unknown as { openUnit(): void }).openUnit();
        // a logged whole run is the whole open part (on the material map it holds the copies opened with their originals:
        // 24–27 is 0–3 again, played as he plays 0–3)
        const x = x0.run ? { ...x0, to: eng.openEnd } : x0;
        const barNotes: Record<number, number> = {};
        let beats = 0;
        for (let b = x.from; b <= x.to; b++) {
          barNotes[b] = notes(b);
          beats += p.bars[b].beats;
        }
        const barErrors: Record<number, number> = x.miss !== undefined ? { [x.miss]: notes(x.miss) } : {};
        const n = Object.values(barNotes).reduce((a, z) => a + z, 0);
        const o = { barErrors, barNotes, acc: 1 - (barErrors[x.miss ?? -1] ?? 0) / n, clean: x.miss === undefined, dur: (beats * 60) / x.bpm + 6 };
        const t: BpsTake = { from: x.from, to: x.to, bpm: x.bpm, ctx: x.run || x.to - x.from + 1 > 4 ? true : false, zoom: !!x.run, seg: 'U0', why: x.run ? 'zoom' : 'weakest' };
        if (x.run) {
          // what the scheduler asks for this whole run now (its own ladder), then the run as played
          const ask = eng.runBpm(x.from, x.to);
          const lad = eng.st.sess.ladder?.[eng.ladKey(x.from, x.to)];
          out.asks.push({ at: `s${si + 1} 0–${x0.to}`, ask, played: x.bpm, openEnd: eng.openEnd, ...(lad ? { lad: { ...lad } } : {}) });
          eng.st.sess.queue.unshift(t);
        }
        eng.record(t, o);
        if (x.run) out.lad.push(JSON.stringify(eng.st.sess.ladder));
      }
      out.opened.push(eng.opened);
      // what the next whole run would be asked at after the session's last one
      out.asks.push({ at: `s${si + 1} next`, ask: eng.runBpm(0, eng.openEnd), played: 0, openEnd: eng.openEnd });
      eng.endSession();
    }
    out.opens = st.stats.opens - opens0;
    return out;
  }
  const before = replay(false, { wholeLadder: false });
  const after = replay(true, {});
  if (PRINT) {
    for (const [k, r] of [['before', before], ['after', after]] as const) console.log(`In May replay ${k}: openings ${r.opens}, units open after each session ${r.opened.join(', ')}; whole-run asks ${r.asks.map((a) => `${a.at}: ♩${a.ask} (played ♩${a.played})`).join(' · ')}`);
  }
  it('fewer openings: 4 openings open all 8 parts (the copies 8–11, 20–23 and 24–27 come with their originals); the repeat-sign map needed 5 for 6', () => {
    expect(before.opens).toBe(5);
    expect(before.opened).toEqual([3, 6]);
    expect(after.opens).toBe(4);
    expect(after.opened).toEqual([4, 8]);
  });
  it('the run ladder is no longer reset at an opening: the first whole run after it holds the last clean run, and the ladder steps up one run sooner', () => {
    const s2 = (r: Out) => r.asks.filter((a) => a.at.startsWith('s2 0'));
    // the 10:55 session: the whole run at ♩77, then bars 16–23 open (with them the copy 24–27), then 3 whole runs
    const [, b23] = s2(before);
    const [a15, a23] = s2(after);
    // the range ladder: the new whole has no ladder (it starts again); its ♩77 is only the musical floor
    expect(b23.lad).toBeUndefined();
    // the whole ladder: the run before the opening carried over it, held (streak 1: never a step up over the new bars),
    // the earned count started again
    expect(a23.lad).toMatchObject({ bpm: a15.played, streak: 1, earn: 0 });
    expect(a23.ask).toBeGreaterThanOrEqual(a15.played);
    // the asks of the 10:55 whole runs (all played clean): the range ladder needed 2 clean runs of the new whole before
    // ♩80; the carried ladder steps up after the first (SPEC-PRACTICE-LOOP §3.5: at most one run step an opening)
    expect(s2(before).map((a) => a.ask)).toEqual([77, 77, 77, 80]);
    // (and from there each clean run steps: the run ladder gallops once its streak holds — I25's fast track)
    expect(s2(after).map((a) => a.ask)).toEqual([77, 77, 80, 83]);
  });
}));

// SPEC-PRACTICE-LOOP §3.7 (owner 2026-12-10): the learner's own tempo through the screen's one entry point
// (pieceOwnTask → recordRep), learners who keep a choice of marks above / below the coach's ask:
//   O1  an own faster take never lowers any estimate (a miss is graded and costs nothing; a clean one is evidence);
//   O2  an own slower take never raises an estimate and never steps the run ladder (practice only) — a part may still
//       open after it: the opening reads the evidence before the take (an opening due by then is not the take's own);
//   O3  the own tempo never passes 120 % of the target;
//   O4  the choice holds take after take (every plain take after the session's measuring take is played at it) and
//       "Coach's tempo" (steps 0) gives back the coach's ask on every take;
//   O5  an expert who plays above the coach reaches the target no later than the same expert at the coach's tempo.
export function runOwn(piece: Piece, target: number, profile: Profile, seed: number, steps: number, o: { sessions: number; minutes?: number; stopAtReach?: boolean }): { bad: string[]; fast: number; slow: number; measured: number; reachedAt: number | null } {
  chalMemSet(null);
  const rng = mulberry32(seed);
  const nB = piece.bars.length;
  const notes = Array.from({ length: nB }, (_, b) => piece.notes.filter((x) => x.bar === b).length);
  const hard = [...notes.keys()].sort((a, b) => notes[b] - notes[a] || a - b);
  let plan = adoptBalanced(initPlan(piece, { target }, dayStr(0)), piece, 'piece:own');
  const c: Ctx = { piece, target, notes, beats: piece.bars.map((b) => b.beats), hard, rng, profile, ceiling: Math.round(0.85 * target), prevBest: 0, sessBest: 0, sessTakes: 0, session: 0 };
  const bad: string[] = [];
  const out = { bad, fast: 0, slow: 0, measured: 0, reachedAt: null as number | null };
  const top = Math.round(1.2 * target);
  let clock = Date.UTC(2026, 11, 10, 8, 0, 0);
  let topRun = 0;
  for (let si = 0; si < o.sessions; si++) {
    clock = Math.max(clock + 3 * 3600_000, Date.UTC(2026, 11, 10 + si, 8, 0, 0));
    plan = startDay(plan, dayStr(si), { now: new Date(clock) });
    if (!isBalanced(plan)) break;
    c.session = si;
    let secs = 0;
    let take = 0;
    while (secs < (o.minutes ?? 20) * 60 && isBalanced(plan)) {
      const t0 = nextTask(plan)!;
      const untimed = t0.spot === 'free';
      const where = `session ${si + 1} take ${take} bars ${t0.from + 1}-${t0.to + 1}`;
      // (O5: the expert knows their reach — at most `steps` marks up, never over the tempo they play clean)
      let st = steps;
      if (profile === 'expert' && steps > 0) while (st > 0 && ownMarks(t0.tempo, st) > 1.05 * target) st--;
      const own = pieceOwnTask(plan, t0, st);
      const t = own.task;
      const k = own.plan.kind;
      if (t.tempo > top + 1) bad.push(`O3 ${where}: own tempo ♩${t.tempo} over 120 % of ♩${target}`);
      if (steps === 0 && t.tempo !== t0.tempo) bad.push(`O4 ${where}: steps 0 played ♩${t.tempo}, the coach asked ♩${t0.tempo}`);
      const plain = !untimed && !t0.bps?.chal && t0.kind !== 'review';
      // (the coach already at the cap, or at the grid's floor: nothing further to choose)
      if (st !== 0 && plain && k === 'coach' && (steps > 0 ? t0.tempo < top - 8 : t0.tempo > 41)) bad.push(`O4 ${where}: the choice ${steps} was dropped on a plain take`);
      if (k === 'measure') out.measured++;
      if (k === 'measure' && t.tempo !== t0.tempo) bad.push(`O4 ${where}: a measuring take off the coach's tempo`);
      const est0 = plan.bps!.est.map((e) => e.mu);
      const opened0 = plan.bps!.opened;
      const lad0 = JSON.stringify(plan.bps!.sess.ladder ?? {});
      const res = play(c, t);
      const clean = repClean(res);
      let beatsN = 0;
      for (let b = t.from; b <= t.to; b++) beatsN += c.beats[b];
      const dur = (beatsN * 60) / (untimed ? 45 : t.tempo) + 8;
      const now = new Date(clock);
      clock += dur * 1000;
      secs += dur;
      take++;
      if (untimed) {
        plan = recordSpotFree(plan, { acc: res.acc }).state;
        continue;
      }
      plan = recordRep(plan, t, res, now).state;
      if (!isBalanced(plan)) break;
      const est1 = plan.bps!.est.map((e) => e.mu);
      const spotless = clean && !Object.keys(res.barErrors ?? {}).length;
      if (k === 'fast') {
        out.fast++;
        if (spotless || !clean) est1.forEach((m, b) => m < est0[b] - 1e-9 && bad.push(`O1 ${where}: an own faster take (♩${t.tempo} over ♩${t0.tempo}, ${clean ? 'clean' : 'missed'}) lowered bar ${b + 1}'s estimate`));
      }
      if (k === 'slow') {
        out.slow++;
        // (an opening re-pools the new part's priors: the estimates are compared on takes that opened nothing)
        if (plan.bps!.opened === opened0) est1.forEach((m, b) => m > est0[b] + 1e-9 && bad.push(`O2 ${where}: an own slower take raised bar ${b + 1}'s estimate`));
        if (JSON.stringify(plan.bps!.sess.ladder ?? {}) !== lad0) bad.push(`O2 ${where}: an own slower take moved the run ladder`);
      }
      if (t.bps?.zoom && t.from === 0 && clean && t.to === plan.bps!.units[plan.bps!.units.length - 1].to && plan.bps!.opened === plan.bps!.units.length) topRun = Math.max(topRun, t.tempo);
    }
    if (out.reachedAt === null && (plan.done || (plan.bps && plan.bps.opened === plan.bps.units.length && topRun >= target))) out.reachedAt = si + 1;
    if (o.stopAtReach && out.reachedAt !== null) break;
  }
  return out;
}

SUITES.push(() =>
  (process.env.NOSTALL_LIB ? describe.skip : describe)('own tempo in the piece coach (SPEC-PRACTICE-LOOP §3.7)', async () => {
  const items = sample().slice(0, 6);
  const pieces = await Promise.all(items.map(async (it) => ({ it, p: await loadLibraryPiece(it) })));
  const rows: { id: string; steps: number; prof: Profile; r: ReturnType<typeof runOwn> }[] = [];
  for (const { it: item, p } of pieces) {
    const target = libraryTarget(item, p);
    for (const prof of ['clean', 'mostly', 'ceiling'] as Profile[]) for (const steps of [2, -2, 0]) rows.push({ id: item.id, steps, prof, r: runOwn(p, target, prof, 4242 + item.id.length + steps, steps, { sessions: 4 }) });
  }
  const of = (inv: string) => rows.flatMap((x) => x.r.bad.filter((b) => b.startsWith(inv)).map((b) => `${x.id} ${x.prof} steps ${x.steps}: ${b}`)).slice(0, 10);
  it('O1: an own faster take never lowers any estimate (and the sweep plays some, clean and missed)', () => {
    expect(of('O1')).toEqual([]);
    expect(rows.filter((x) => x.steps > 0).reduce((n, x) => n + x.r.fast, 0)).toBeGreaterThan(20);
  });
  it('O2: an own slower take never raises an estimate, never steps the run ladder', () => {
    expect(of('O2')).toEqual([]);
    expect(rows.filter((x) => x.steps < 0).reduce((n, x) => n + x.r.slow, 0)).toBeGreaterThan(20);
  });
  it('O3: the own tempo never passes 120 % of the target', () => expect(of('O3')).toEqual([]));
  it('O4: the choice holds on every plain take; a measuring take and "Coach’s tempo" play the coach’s ask', () => {
    expect(of('O4')).toEqual([]);
    expect(rows.filter((x) => x.steps !== 0).every((x) => x.r.measured > 0)).toBe(true);
  });
  it('O5: an expert above the coach reaches the target no later than at the coach’s tempo', () => {
    const late: string[] = [];
    for (const { it: item, p } of pieces) {
      const target = libraryTarget(item, p);
      const base = runOwn(p, target, 'expert', 99, 0, { sessions: 8, minutes: 25, stopAtReach: true });
      const own = runOwn(p, target, 'expert', 99, 2, { sessions: 8, minutes: 25, stopAtReach: true });
      if (own.reachedAt === null || (base.reachedAt !== null && own.reachedAt > base.reachedAt)) late.push(`${item.id}: own ${own.reachedAt}, coach ${base.reachedAt}`);
      late.push(...own.bad.map((b) => `${item.id}: ${b}`));
    }
    expect(late).toEqual([]);
  });
}));
