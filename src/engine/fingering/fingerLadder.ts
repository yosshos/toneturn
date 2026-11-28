// SPEC-FINGERING §5.3–§5.5, §6, §7.2, §9.2.3, §9.4 (F5): the fingering ladder as a pure engine. `fingerAfter` owns a
// whole fingering visit or block (its straight takes included): the pause rungs with drop-back one mark slower, the
// verification floor, the plan check, T_C / T_S, the straight ladder with distinct tempi and the recovery take, the
// pass-evidence attempts per planner grid, the budgets; plus the edge rules (daily limits, the no-answer rise) and the
// block composer. Tempi are notes per second; a mark is one Maelzel mark (≥ 2 ♩) in the take's note value. Pure.

import { MAELZEL, snapDown } from '../drills/stages';
import { above2, below2, bpmOf, isPlayed, npsMarkAbove, npsMarkBelow, npsOf, within2 } from './marks';
import type { Rung } from './structures';
import type { HandState } from './types';

const r3 = (x: number) => Math.round(x * 1e9) / 1e9;
/** The mark at or below a tempo (nps) in note value `per`. */
export const snapNps = (nps: number, per: number): number => r3(npsOf(snapDown(bpmOf(nps, per) + 1e-6), per));
const up = (nps: number, per: number) => (npsMarkAbove(nps, per) ?? nps);
const down = (nps: number, per: number) => npsMarkBelow(nps, per);
const FREE = 0; // free time (no click): the bottom of the P1 drop-back

// ───────────────────────────── tempi (§5.3) ─────────────────────────────

export interface TempoCtx {
  /** The item's notes per beat (marks are counted in this note value). */
  per: number;
  /** The comfort pulse (nps): `comfortOf`, never `enter`'s max with flow. */
  comfort: number;
  /** The hold's cap = E + 1 mark (nps); absent without a hold. */
  cap?: number;
  /** The item's session tempo (nps), else its last clean tempo. */
  session?: number;
  lastClean?: number;
  /** The fingering edge E (nps), or none (a manual start / pin without evidence). */
  edge?: number;
}

/** T_C = min(the session tempo, cap + 1 mark); without a session tempo the last clean tempo; without a hold no cap. */
export function tempoC(c: TempoCtx): number {
  const base = c.session ?? c.lastClean ?? c.comfort;
  const capUp = c.cap !== undefined ? up(c.cap, c.per) : Infinity;
  return snapNps(Math.min(base, capUp), c.per);
}
/** T_S = min(the session tempo − 1 mark, cap) (never above the cap). */
export function tempoS(c: TempoCtx): number {
  const base = c.session ?? c.lastClean ?? c.comfort;
  const s = down(snapNps(base, c.per), c.per) ?? snapNps(base, c.per);
  return snapNps(Math.max(Math.min(s, c.cap ?? Infinity), Math.min(c.comfort, c.cap ?? Infinity)), c.per);
}
/** Day 1 (§6.2): P0 two marks below E (floor the comfort pulse); without E, two marks below the day-1 reference. The
 *  closing ceiling is E, or the reference itself. */
export function day1Tempi(c: TempoCtx): { p0: number; ceiling: number; tc: number } {
  const ref = c.edge ?? snapNps(c.session ?? c.lastClean ?? c.comfort, c.per);
  const two = down(down(ref, c.per) ?? ref, c.per) ?? ref;
  const p0 = snapNps(Math.max(two, Math.min(c.comfort, ref)), c.per);
  return { p0, ceiling: snapNps(ref, c.per), tc: c.edge !== undefined ? tempoC(c) : snapNps(ref, c.per) };
}

/** §9.2.2 H10: the effective tempo of a fingering take (a straight take of the same notes in the same total time). C / B:
 *  written beats over written beats plus the added pauses; G: min(the burst tempo, T_S); A counts nothing (0). */
export function effectiveNps(o: { s: 'A' | 'B' | 'C' | 'G' | 'straight'; nps: number; beats?: number; pauseBeats?: number; ts?: number }): number {
  if (o.s === 'A') return 0;
  if (o.s === 'G') return Math.min(o.nps, o.ts ?? o.nps);
  if ((o.s === 'C' || o.s === 'B') && o.beats) return (o.nps * o.beats) / (o.beats + (o.pauseBeats ?? 0));
  return o.nps;
}

// ───────────────────────────── budgets (§6.2, §7.2) ─────────────────────────────

export const BUDGET = {
  visit: { takes: 7, ms: 150_000 },
  cap: { takes: 9, ms: 210_000 },
  block: { takes: 24, ms: 480_000 },
  attempts: { takes: 2, ms: 0 },
} as const;

// ───────────────────────────── the visit state ─────────────────────────────

export type Step = `A:${'R' | 'L'}` | `B:${'R' | 'L'}` | `C:${'R' | 'L' | 'RL'}` | `Cplan:${'R' | 'L' | 'RL'}` | 'G' | 'straight' | 'attempts';
/** One take the engine asks for. */
export interface FgTake {
  s: 'A' | 'B' | 'C' | 'G' | 'straight' | 'attempt';
  hand?: 'R' | 'L' | 'RL';
  rung?: Rung;
  nps: number;
  /** A plan-check take (P1 on entry). */
  plan?: boolean;
  /** The note value (notes per beat) the take is played in. */
  per: number;
  /** Set in the key session with `known: true` / `noCap` (R17-1): every take fingerAfter chooses. */
  known: true;
}
/** A take's result. */
export interface FgResult {
  verdict: 'clean' | 'almost' | 'not';
  /** C: the pause placement was verifiable (the floor holds) and verified. */
  verifiable?: boolean;
  placed?: boolean;
  /** Take length incl. count-in (ms). */
  ms: number;
}
export interface FgVisitState {
  id: string;
  cellKey: string;
  kind: 'block' | 'visit' | 'cap' | 'attempts';
  plan: Step[];
  step: number;
  /** (structure, rung, nps) played in this visit: the no-repeat rule. */
  played: [string, number, number][];
  /** Straight tempi played in the visit (nps), and the lowest. */
  straight: number[];
  lowStraight?: number;
  ceiling: number;
  attemptsLeft: number;
  attemptNps: number[];
  takes: number;
  budgetTakes: number;
  budgetMs: number;
  usedMs: number;
  tp2Asked: boolean;
  /** The take being played. */
  cur: FgTake | null;
  /** Within a step: consecutive "almost", failures at this rung, misses on the straight ladder, clean takes counted. */
  almost: number;
  fails: number;
  misses: number;
  cleanInStep: number;
  /** A recovery take is under way (its clean result ends the straight part). */
  recovery: boolean;
  /** The C rung the visit ended on (the cell remembers it, §5.3 across visits). */
  rungDone?: Rung;
  /** The visit's top straight take (touch point 2). */
  topNps?: number;
}
/** The context of one decision (what the planner knows). */
export interface FgCtx extends TempoCtx {
  /** Straight tempi already played today in the cell (all planners; the 2 ♩ rule). */
  playedToday: number[];
  /** The day's capped plain or recovery tempi (they block attempts). */
  blockingToday: number[];
  /** The C start rung (the remembered rung, or one longer after a failed visit). */
  startRung: Rung;
  /** The flagged hand (both = undefined) and whether the item is hands together. */
  hand?: 'R' | 'L';
  ht: boolean;
  /** Pass-evidence attempts allowed (Q8 (a)) and the item's target (nps, catalogue). */
  attempts?: { target: number; grid: AttemptGrid };
  /** An estimate of one take's length incl. count-in (ms) at a tempo. */
  takeMs: (nps: number) => number;
  /** Day-1 block tempi (the composer fills them). */
  day1?: { p0: number; ceiling: number; tc: number };
  /** On a microphone: no A or B; C hands separately only. */
  mic?: boolean;
}

// ───────────────────────────── attempts (§9.2.3) ─────────────────────────────

/** The planner's grid: the key session's Maelzel marks in note values `pers` (eighths and triplets for `canTrip`
 *  items, else the item's own), or the old coach / list runs' integer ♩. `itemPer` = the item's own notes per beat. */
export type AttemptGrid = { kind: 'marks'; pers: number[]; itemPer: number } | { kind: 'integer'; itemPer: number };

/** Attempt 1 = the highest tempo in [0.95, 1.0] × target (item ♩) not blocked by the day's capped plain or recovery
 *  takes (2 ♩ rule); attempt 2 = the highest such tempo also ≥ 2 ♩ below attempt 1 (in its own note value). None rather
 *  than sliding out of the band. Returns nps values. */
export function attemptTempi(targetNps: number, grid: AttemptGrid, blocking: number[]): number[] {
  const tBpm = bpmOf(targetNps, grid.itemPer);
  const lo = 0.95 * tBpm - 1e-9;
  type C = { nps: number; per: number; bpm: number };
  const cands: C[] = [];
  if (grid.kind === 'integer') {
    for (let b = Math.floor(tBpm + 1e-9); b >= Math.ceil(lo); b--) cands.push({ nps: npsOf(b, grid.itemPer), per: grid.itemPer, bpm: b });
  } else {
    for (const per of grid.pers)
      for (const m of MAELZEL) {
        const nps = npsOf(m, per);
        const item = bpmOf(nps, grid.itemPer);
        if (item >= lo && item <= tBpm + 1e-9) cands.push({ nps, per, bpm: m });
      }
  }
  const free = cands.filter((c) => !blocking.some((b) => within2(c.bpm, c.per, b))).sort((a, b) => b.nps - a.nps);
  const a1 = free[0];
  if (!a1) return [];
  const a2 = free.find((c) => c !== a1 && below2(c.bpm, c.per, a1.nps));
  return a2 ? [a1.nps, a2.nps] : [a1.nps];
}

// ───────────────────────────── the C rung ladder (§5.3) ─────────────────────────────

const shorter = (r: Rung): Rung => (r === 1 ? 2 : r === 2 ? 3 : 0);
const longer = (r: Rung): Rung => (r === 0 ? 3 : r === 3 ? 2 : 1);
/** The no-repeat key: structure and item (the hand), rung, tempo. The hand-alone P0 and the HT P0 are different items. */
const pair = (t: FgTake): [string, number, number] => [`${t.s}:${t.hand ?? ''}`, t.rung ?? -1, r3(t.nps)];
/** Straight tempi of one item (hand) played in the visit. */
const straightOf = (v: FgVisitState, hand: string | undefined): number[] => v.played.filter((p) => p[0] === `straight:${hand ?? ''}` || p[0] === `attempt:${hand ?? ''}`).map((p) => p[2]);
const playedPair = (v: FgVisitState, p: [string, number, number]) => v.played.some((x) => x[0] === p[0] && x[1] === p[1] && Math.abs(x[2] - p[2]) < 1e-6);

/** The next C take after a result (the table), or 'done' when the C sequence is finished. */
function nextC(v: FgVisitState, res: FgResult, c: FgCtx, ts: number, tc: number): FgTake | 'done' | 'end' {
  const t = v.cur!;
  const rung = t.rung ?? 1;
  if (res.verdict === 'almost' && v.almost < 1) return { ...t };
  const clean = res.verdict === 'clean';
  if (clean && rung === 0) return 'done';
  if (clean && res.verifiable !== false && res.placed !== false) {
    const nr = shorter(rung);
    if (nr !== 0) return { ...t, rung: nr, s: 'C', plan: undefined };
    // P0 at T_S (never above the cap), or the nearest unplayed straight tempo of this item below it; none = done
    const p0 = p0Tempo(v, c, Math.min(ts, c.cap ?? Infinity), t.hand);
    return p0 === null ? 'done' : { ...t, rung: 0, s: 'straight', nps: p0, plan: undefined };
  }
  if (rung === 0) {
    // P0 missed: the same rung one mark slower; a second failure one rung longer (P3) at that slower tempo
    const s0 = down(t.nps, c.per);
    if (s0 === undefined) return 'end';
    if (v.fails >= 1) return { ...t, s: 'C', rung: 3, nps: s0 };
    const p0 = p0Tempo(v, c, s0, t.hand);
    return p0 === null ? 'end' : { ...t, s: 'straight', rung: 0, nps: p0 };
  }
  if (clean && res.verifiable === false) {
    const slower = down(t.nps, c.per);
    if (slower === undefined) return 'end';
    // the floor not met at T_C − 2 marks: the visit uses G and B instead of C today
    const two = down(down(tc, c.per) ?? tc, c.per) ?? tc;
    if (slower < two - 1e-9) return 'end';
    return { ...t, nps: slower };
  }
  // not clean, or the placement wrong: the same rung one mark slower; a second failure one rung longer at that tempo
  const second = v.fails >= 1;
  if (rung === 1) {
    const s = down(t.nps, c.per);
    const floor = c.comfort;
    if (s === undefined || s < npsOf(40, c.per) - 1e-9) return t.nps === FREE ? 'end' : { ...t, nps: FREE };
    return { ...t, nps: s < floor - 1e-9 && t.nps > floor + 1e-9 ? snapNps(floor, c.per) : s };
  }
  const s = down(t.nps, c.per) ?? t.nps;
  return second ? { ...t, s: 'C', rung: longer(rung), nps: s } : { ...t, s: 'C', nps: s };
}

/** A P0 tempo at or below `want` not yet played straight by this item in the visit or today (2 ♩ rule), ≥ the comfort
 *  pulse; null when none qualifies. */
function p0Tempo(v: FgVisitState, c: FgCtx, want: number, hand: string | undefined): number | null {
  const seen = [...c.playedToday, ...straightOf(v, hand)];
  let x: number | undefined = snapNps(want, c.per);
  while (x !== undefined && x >= Math.min(c.comfort, want) - 1e-9) {
    if (!isPlayed(snapDown(bpmOf(x, c.per) + 1e-6), c.per, seen)) return r3(x);
    x = down(x, c.per);
  }
  return null;
}

/** No (structure, rung, tempo) twice: the nearest unplayed tempo within ±1 mark, faster first (never above T_C). */
function unrepeat(v: FgVisitState, t: FgTake, tc: number, per: number): FgTake | null {
  if (!playedPair(v, pair(t))) return t;
  const f = npsMarkAbove(t.nps, per);
  const s = npsMarkBelow(t.nps, per);
  for (const x of [f, s]) {
    if (x === undefined || (t.s === 'C' && x > tc + 1e-9)) continue;
    const cand = { ...t, nps: r3(x) };
    if (!playedPair(v, pair(cand))) return cand;
  }
  return null;
}

// ───────────────────────────── the straight ladder (§5.5) ─────────────────────────────

/** The recovery take after a miss: the highest mark ≥ 2 ♩ below the lowest straight tempo of the visit and not played
 *  today (2 ♩ rule), and ≥ the comfort pulse; null when none qualifies. */
export function recoveryNps(lowest: number, per: number, playedToday: number[], comfort: number): number | null {
  for (let i = MAELZEL.length - 1; i >= 0; i--) {
    const m = MAELZEL[i];
    const nps = npsOf(m, per);
    if (!below2(m, per, lowest)) continue;
    if (nps < comfort - 1e-9) return null;
    if (isPlayed(m, per, playedToday)) continue;
    return nps;
  }
  return null;
}

/** The next straight take of the visit after a result, or null (the straight part ends). */
function nextStraight(v: FgVisitState, res: FgResult, c: FgCtx): FgTake | null {
  const t = v.cur!;
  if (res.verdict === 'almost' && v.almost < 1) return { ...t };
  const clean = res.verdict === 'clean';
  if (clean) {
    if (v.recovery) return null; // a clean recovery ends the straight part (end-on-success)
    if (t.nps >= v.ceiling - 1e-9) return null; // the top take at the ceiling
    const n = up(t.nps, c.per);
    if (n > v.ceiling + 1e-9 || n <= t.nps) return null;
    return { ...t, nps: r3(n) };
  }
  // a miss (or a second "almost"): the recovery take, or the end
  if (v.misses >= 2) return null;
  const low = Math.min(v.lowStraight ?? t.nps, t.nps);
  const rec = recoveryNps(low, c.per, [...c.playedToday, ...straightOf(v, t.hand)], c.comfort);
  return rec === null ? null : { ...t, nps: r3(rec) };
}

// ───────────────────────────── fingerAfter (§9.8 item 9) ─────────────────────────────

/** The first take of a step, or null when the step cannot run (it is skipped). */
function firstOf(step: Step, v: FgVisitState, c: FgCtx): FgTake | null {
  const tc = c.day1?.tc ?? tempoC(c);
  const ts = c.day1?.p0 ?? tempoS(c);
  const base = { per: c.per, known: true as const };
  if (step.startsWith('A:')) {
    if (c.mic) return null;
    return { ...base, s: 'A', hand: step.slice(2) as 'R' | 'L', nps: r3(Math.min(npsOf(60, c.per), c.comfort)) };
  }
  if (step.startsWith('B:')) return c.mic ? null : { ...base, s: 'B', hand: step.slice(2) as 'R' | 'L', nps: tc };
  if (step.startsWith('Cplan:')) {
    const hands = step.slice(6) as 'R' | 'L' | 'RL';
    if (c.mic && hands === 'RL') return null;
    return { ...base, s: 'C', hand: hands, rung: 1, nps: tc, plan: true };
  }
  if (step.startsWith('C:')) {
    const hands = step.slice(2) as 'R' | 'L' | 'RL';
    if (c.mic && hands === 'RL') return null;
    const r = hands === 'RL' && v.kind === 'block' ? 2 : c.startRung;
    return r === 0 ? { ...base, s: 'straight', hand: hands, rung: 0, nps: ts } : { ...base, s: 'C', hand: hands, rung: r, nps: tc };
  }
  if (step === 'G') {
    // the first take at 1.10 × T_C (the lowest mark at or above it), never above 1.25 × T_C
    const m = MAELZEL.find((x) => x >= bpmOf(tc * 1.1, c.per) - 1e-6);
    return m === undefined ? null : { ...base, s: 'G', hand: c.hand, nps: r3(Math.min(npsOf(m, c.per), tc * 1.25)) };
  }
  if (step === 'straight') {
    // the block's closing: one mark above the block's last P0; a visit: from T_S
    const hand = c.ht ? 'RL' : c.hand;
    const lastP0 = [...v.played].reverse().find((p) => p[0] === `straight:${hand ?? ''}` && p[1] === 0)?.[2];
    let start = v.kind === 'block' && lastP0 !== undefined ? up(lastP0, c.per) : ts;
    const seen = [...c.playedToday, ...straightOf(v, hand)];
    while (isPlayed(snapDown(bpmOf(start, c.per) + 1e-6), c.per, seen)) {
      if (start >= v.ceiling - 1e-9) return null;
      start = up(start, c.per);
    }
    if (start > v.ceiling + 1e-9) return null;
    return { ...base, s: 'straight', hand, nps: r3(start) };
  }
  if (step === 'attempts') {
    const a = v.attemptNps[v.attemptNps.length - v.attemptsLeft];
    return a === undefined ? null : { ...base, s: 'attempt', hand: c.ht ? 'RL' : c.hand, nps: r3(a) };
  }
  return null;
}

/** Clean takes a step needs before it is done (§6.2, §7.2). */
function needed(step: Step, kind: FgVisitState['kind']): number {
  if (step.startsWith('A:')) return 1;
  if (step === 'G') return kind === 'block' ? 2 : 1;
  if (step.startsWith('B:')) return 1;
  return Infinity; // C, the straight ladder and the attempts end by their own rules
}

/** Advance to the next runnable step from `from` (inclusive). */
function advance(v: FgVisitState, c: FgCtx, from: number): { v: FgVisitState; next: FgTake | null } {
  for (let k = from; k < v.plan.length; k++) {
    const step = v.plan[k];
    // with attempts planned, the non-attempt steps stop once only the reserve is left
    if (step !== 'attempts' && reserveHit(v, c)) continue;
    const t = firstOf(step, v, c);
    const u = t && (t.s === 'straight' || t.s === 'attempt' ? t : unrepeat(v, t, c.day1?.tc ?? tempoC(c), c.per));
    if (u) return { v: { ...v, step: k, cur: u, almost: 0, fails: 0, misses: 0, cleanInStep: 0, recovery: false }, next: u };
  }
  return { v: { ...v, step: v.plan.length, cur: null }, next: null };
}

/** Only the attempts' reserved slots and time are left. */
function reserveHit(v: FgVisitState, c: FgCtx): boolean {
  if (!v.attemptsLeft) return v.takes >= v.budgetTakes || v.usedMs >= v.budgetMs;
  const reserveMs = v.attemptNps.slice(v.attemptNps.length - v.attemptsLeft).reduce((a, n) => a + c.takeMs(n), 0);
  return v.takes >= v.budgetTakes - v.attemptsLeft || v.budgetMs - v.usedMs < reserveMs;
}

/** Open a visit (§7.2) or a block (§6.2) or an attempts-only window (§9.2.3). */
export function openVisit(o: { id: string; cellKey: string; kind: FgVisitState['kind']; plan: Step[]; ceiling: number; ctx: FgCtx }): { state: FgVisitState; next: FgTake | null } {
  const b = BUDGET[o.kind];
  const att = o.ctx.attempts && o.plan.includes('attempts') ? attemptTempi(o.ctx.attempts.target, o.ctx.attempts.grid, o.ctx.blockingToday) : [];
  const attemptsMs = att.reduce((a, n) => a + o.ctx.takeMs(n), 0);
  const v0: FgVisitState = {
    id: o.id,
    cellKey: o.cellKey,
    kind: o.kind,
    plan: o.plan,
    step: 0,
    played: [],
    straight: [],
    ceiling: o.ceiling,
    attemptsLeft: att.length,
    attemptNps: att,
    takes: 0,
    budgetTakes: b.takes,
    budgetMs: o.kind === 'attempts' ? attemptsMs : b.ms,
    usedMs: 0,
    tp2Asked: false,
    cur: null,
    almost: 0,
    fails: 0,
    misses: 0,
    cleanInStep: 0,
    recovery: false,
  };
  const r = advance(v0, o.ctx, 0);
  return { state: r.v, next: r.next };
}

/** Advance the visit after one of its takes (fingering or straight). `end` = the visit is over. */
export function fingerAfter(v0: FgVisitState, res: FgResult, c: FgCtx): { state: FgVisitState; next: FgTake | null; end: boolean; top?: boolean } {
  const t = v0.cur;
  if (!t) return { state: v0, next: null, end: true };
  const clean = res.verdict === 'clean';
  const almostHold = res.verdict === 'almost' && v0.almost < 1;
  const asMiss = res.verdict === 'not' || (res.verdict === 'almost' && !almostHold);
  let v: FgVisitState = {
    ...v0,
    takes: v0.takes + 1,
    usedMs: v0.usedMs + res.ms,
    played: almostHold && playedPair(v0, pair(t)) ? v0.played : [...v0.played, pair(t)],
    almost: almostHold ? v0.almost + 1 : 0,
    cleanInStep: v0.cleanInStep + (clean ? 1 : 0),
  };
  if (t.s === 'straight' || t.s === 'attempt') {
    v.straight = [...v.straight, t.nps];
    v.lowStraight = Math.min(v.lowStraight ?? t.nps, t.nps);
  }
  if (t.s === 'C' || (t.s === 'straight' && t.rung === 0)) v.rungDone = clean && res.placed !== false ? (t.rung ?? 0) : v.rungDone;
  const step = v.plan[v.step];
  const tc = c.day1?.tc ?? tempoC(c);
  const ts = c.day1?.p0 ?? tempoS(c);
  const over = v.takes >= v.budgetTakes || v.usedMs >= v.budgetMs;
  let next: FgTake | 'done' | 'end' | null = null;
  let top = false;
  if (almostHold && step !== 'attempts') {
    // "almost" holds once at the same structure, rung and tempo (the only repeat; G4)
    next = { ...t };
  } else if (step === 'attempts') {
    v.attemptsLeft = Math.max(0, v.attemptsLeft - 1);
    if (clean) {
      top = !v.tp2Asked;
      v.attemptsLeft = 0;
      next = 'done';
    } else next = v.attemptsLeft > 0 ? firstOf('attempts', v, c) ?? 'done' : 'done';
  } else if (step === 'straight') {
    if (asMiss) v.misses += 1;
    const n = nextStraight({ ...v, cur: t }, res, c);
    if (clean && (!n || v.recovery)) top = !v.tp2Asked && !v.attemptsLeft;
    v.recovery = !clean && !almostHold && !!n;
    next = n ?? 'done';
  } else if (step.startsWith('C') && !(t.s === 'straight' && t.rung === 0 && clean)) {
    // the table reads the failures BEFORE this take (a second failure goes one rung longer)
    const n = nextC({ ...v, fails: v0.fails, cur: t }, res, c, ts, tc);
    if (asMiss || (res.verdict === 'clean' && res.placed === false && res.verifiable !== false)) v.fails = v0.fails + 1;
    else if (clean) v.fails = 0;
    // a rung change starts a fresh failure count
    if (n !== 'done' && n !== 'end' && n.rung !== t.rung) v.fails = 0;
    next = n;
  } else if (step.startsWith('C')) {
    next = 'done'; // clean at P0: the C sequence is done
  } else {
    // A, B, G: a clean take counts; G climbs one mark per clean take up to 1.25 × T_C; a miss goes one mark down
    if (v.cleanInStep >= needed(step, v.kind)) next = 'done';
    else if (step === 'G') {
      const n = clean ? up(t.nps, c.per) : (down(t.nps, c.per) ?? t.nps);
      next = clean && n > tc * 1.25 + 1e-9 ? 'done' : { ...t, nps: r3(n) };
    } else if (v.takes - v0.takes > 0 && v.fails >= 1) next = 'done'; // A / B: shown once, never a gate
    else {
      v.fails += asMiss ? 1 : 0;
      next = asMiss ? { ...t, nps: r3(down(t.nps, c.per) ?? t.nps) } : 'done';
    }
  }
  if (top) {
    v.tp2Asked = true;
    v.topNps = t.nps;
  }
  // with attempts reserved, a non-attempt step stops once only the reserve is left
  if (step !== 'attempts' && v.attemptsLeft && reserveHit(v, c) && next !== 'end') next = 'end';
  if (next === 'end' || over) {
    // the budget: the current take finished; with attempts reserved, they still run
    if (v.attemptsLeft && step !== 'attempts') {
      const k = v.plan.indexOf('attempts');
      if (k >= 0) {
        const r = advance({ ...v, takes: Math.min(v.takes, v.budgetTakes - v.attemptsLeft) }, c, k);
        return { state: { ...r.v, takes: v.takes }, next: r.next, end: !r.next, top };
      }
    }
    return { state: { ...v, cur: null, step: v.plan.length }, next: null, end: true, top };
  }
  if (next === 'done' || next === null) {
    const r = advance(v, c, v.step + 1);
    return { state: r.v, next: r.next, end: !r.next, top };
  }
  // the no-repeat rule for C / G takes (the straight ladder avoids repeats by construction)
  const u = next.s === 'straight' || next.s === 'attempt' || almostHold ? next : unrepeat(v, next, tc, c.per);
  if (!u) {
    const r = advance(v, c, v.step + 1);
    return { state: r.v, next: r.next, end: !r.next, top };
  }
  return { state: { ...v, cur: u }, next: u, end: false, top };
}

// ───────────────────────────── the block composer (§6.2) and the visit plan (§7.2) ─────────────────────────────

/** The day-1 block's steps: (cold check before, by the planner) → blocks A (the flagged hand first; both if unknown, RH
 *  first) → C on the flagged hand (P1 plan check → P2 → P3 → P0) → G at the named site → HT items: C P2 → P3 → P0 → the
 *  closing straight ladder up to E. On a microphone A is skipped and HT C too. */
export function blockPlan(o: { hand?: 'R' | 'L'; ht: boolean; mic?: boolean }): Step[] {
  const hands: ('R' | 'L')[] = o.hand ? [o.hand, ...(o.ht ? [o.hand === 'R' ? 'L' : 'R'] as ('R' | 'L')[] : [])] : ['R', 'L'];
  const flagged = o.hand ?? 'R';
  const plan: Step[] = [];
  if (!o.mic) for (const h of hands) plan.push(`A:${h}`);
  plan.push(`Cplan:${flagged}`);
  plan.push('G');
  if (o.ht && !o.mic) plan.push('C:RL');
  plan.push('straight');
  return plan;
}

/** A fingering visit's steps (§7.2): G on the flagged group's site, C from the remembered rung (the plan check when due;
 *  B on every third visit), the straight ladder, then the attempts when allowed. */
export function visitPlan(o: { hand?: 'R' | 'L'; ht: boolean; visitNo: number; planDue: boolean; attempts: boolean; mic?: boolean }): Step[] {
  const h = o.hand ?? 'R';
  const plan: Step[] = ['G'];
  if (o.planDue) plan.push(`Cplan:${h}`);
  else if (o.visitNo % 3 === 2 && !o.mic) plan.push(`B:${h}`);
  else plan.push(`C:${h}`);
  plan.push('straight');
  if (o.attempts) plan.push('attempts');
  return plan;
}

// ───────────────────────────── the edge (§9.4) ─────────────────────────────

/** An OK (or, on MIDI, a clean top take with no answer) at tempo t. The rise is toward t, ≤ 1 mark a day, ≤ 2 when the
 *  take passed the §11.3 check (never on a microphone); the day's total ≤ 2, and ≤ 1 unless a passing take supports it. */
export function edgeAfterOk(hs: HandState, o: { t: number; day: string; per: number; passedCheck: boolean; mic: boolean; report: boolean; now: string }): HandState {
  if (hs.edge === undefined || o.t <= hs.edge + 1e-9) return hs;
  const today = hs.edgeRaise?.day === o.day ? hs.edgeRaise : { day: o.day, marks: 0, midi: false };
  const midi = today.midi || (o.passedCheck && !o.mic);
  // without an answer only a take that passed the check raises (1 mark)
  if (!o.report && !(o.passedCheck && !o.mic)) return hs;
  // the no-answer rise is 1 mark that day at most
  if (!o.report && today.marks >= 1) return hs;
  const perTake = !o.report ? 1 : o.passedCheck && !o.mic ? 2 : 1;
  const dayCap = midi ? 2 : 1;
  const allow = Math.min(perTake, dayCap - today.marks);
  if (allow <= 0) return hs;
  let e = hs.edge;
  let k = 0;
  while (k < allow) {
    const n = npsMarkAbove(e, o.per);
    if (n === undefined || n > o.t + 1e-9) break;
    e = n;
    k++;
  }
  if (!k) return hs;
  return { ...hs, edge: r3(e), edgeSrc: o.report ? 'report' : 'play', edgeRaise: { day: o.day, marks: today.marks + k, midi }, upd: o.now };
}

/** "Slipped" at t: E = min(E, one mark below t), floor the comfort pulse; sets lastSlipAt; counts the day's slips. */
export function edgeAfterSlip(hs: HandState, o: { t: number; day: string; per: number; comfort: number; now: string }): HandState {
  const below = npsMarkBelow(o.t, o.per) ?? o.t;
  const e = Math.max(Math.min(hs.edge ?? Infinity, below), o.comfort);
  const st = hs.slipsToday?.day === o.day && Math.abs(hs.slipsToday.nps - o.t) < 1e-6 ? { ...hs.slipsToday, n: hs.slipsToday.n + 1 } : { day: o.day, nps: o.t, n: 1 };
  return { ...hs, edge: r3(e), edgeSrc: 'report', lastSlipAt: o.now, slipsToday: st, upd: o.now };
}

/** The cap = E + 1 mark (nps). */
export const capOf = (edge: number, per: number): number => r3(npsMarkAbove(edge, per) ?? edge);

/** "At least one mark above" helper for the straight ladder tests. */
export const markUpNps = up;
export { above2 };
