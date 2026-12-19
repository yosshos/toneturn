// SPEC-FINGERING §3.3 (T2), §5.4 (G), §5.5, §9.2 (the cap), owner board 0.182: the in-run tempo stop where a fingering
// breaks, and the short "train this fingering" run.
//
// - The stop: a straight MIDI take of an in-scope piano scale whose largest timing residual falls on a crossing note
//   (the §3.3 break test, `xs` brk) AND that makes T2 fire on the cell's evidence (2 break takes of one group within 7
//   days in one 1.25x band) stops the item's ladder rising for the rest of the run, at the cap = the T2 edge + 1 mark
//   (§1.4). Only measured timing at a crossing is named ("it caught at F#"), never a finger: MIDI cannot see fingers.
// - The run: the broken spot isolated (G, the crossing cell: 2 notes before to 2 after, 4 bursts), the fingering shown,
//   first in free time (rubato first), then timed from a slow mark up one mark per clean take to the stop tempo
//   (count-in, click and the now-cue come from the take player). A miss steps one unplayed mark down; "almost" holds
//   once; no timed tempo is played twice; at most 7 takes (the §7.2 visit budget). Fingering takes never touch the
//   item's record: the host keeps them off applyTake / onTake (§9.8).
// Pure.

import type { TakeTrace } from '../drills/tendency';
import type { Drill } from '../drills/types';
import { addTrace, evidenceEligible, type EvidenceStore } from './evidence';
import { t2 } from './fingerFlags';
import { cellGroups } from './shadowRun';
import { bpmOf, markAboveBy2, markBelow } from './marks';
import { BUDGET, capOf } from './fingerLadder';
import { crossingCell, crossings, handLine } from './structures';
import { isBoundaryGroup } from './xs';

const pcOf = (p: number) => ((p % 12) + 12) % 12;

/** One take's break (§3.3): the hand and non-boundary group whose crossing note holds the hand's largest residual. */
export interface TakeBreak {
  hand: 'R' | 'L';
  group: string;
  sitePc: number | null;
  /** The way down (LH thumb-under going down, RH 3/4 over coming down). */
  down: boolean;
}

/** The take's break, or null. Only a straight, full-click MIDI evidence take can break (§3.1); boundary groups never. */
export function takeBreak(t: TakeTrace): TakeBreak | null {
  if (t.kind === 'fingering' || !evidenceEligible(t)) return null;
  let best: (TakeBreak & { abs: number }) | null = null;
  for (const h of ['R', 'L'] as const) {
    const xh = t.xs?.[h];
    if (!xh) continue;
    for (const [g, v] of Object.entries(xh.g)) {
      if (isBoundaryGroup(g) || v[2] !== 1) continue;
      if (!best || v[3] > best.abs) best = { hand: h, group: g, sitePc: v[4][0]?.[0] ?? null, down: g[2] === 'd', abs: v[3] };
    }
  }
  if (!best) return null;
  const { abs: _a, ...b } = best;
  return b;
}

/** The run's stop for one item. */
export interface FingerStop extends TakeBreak {
  itemId: string;
  cell: string;
  /** The item ♩ the ladder stops at: the cap = the T2 edge + 1 mark, never above the breaking take's ♩. */
  stopBpm: number;
  /** The item's notes per beat. */
  per: number;
}

/**
 * §3.3 + §9.2: does this take stop the ladder? The take must itself be a break take, and T2 must fire on the cell's
 * evidence with this take added (`store` = the device store BEFORE this take). `takeBpm` = the item ♩ just played.
 */
export function breakStop(o: { trace: TakeTrace; store: EvidenceStore | null; per: number; takeBpm: number }): FingerStop | null {
  const t = o.trace;
  const b = takeBreak(t);
  if (!b || !t.cell || !t.fs) return null;
  const store = addTrace(o.store ?? {}, t);
  const rows = cellGroups(store, t.cell, t.fs, t.at)[b.group];
  if (!rows) return null;
  const fire = t2(rows, o.per);
  if (!fire) return null;
  // the newest break of the pair is this take (T2 reads the newest pair first): a stale pair alone never stops today
  if (fire.at !== t.at) return null;
  const cap = bpmOf(capOf(fire.edge, o.per), o.per);
  const stopBpm = Math.max(1, Math.min(Math.round(cap), Math.round(o.takeBpm)));
  return { ...b, itemId: t.id, cell: t.cell, stopBpm, per: o.per };
}

/** The ladder's next ♩ for an item, with the run's stops: never above its stop. Other items are untouched. */
export function clampToStop(itemId: string, nextBpm: number, stops: Readonly<Record<string, FingerStop>>): number {
  const s = stops[itemId];
  return s ? Math.min(nextBpm, s.stopBpm) : nextBpm;
}
/** A raise the stop swallows: the ladder wanted to go above the stop. */
export const heldByStop = (itemId: string, nextBpm: number, stops: Readonly<Record<string, FingerStop>>): boolean => !!stops[itemId] && nextBpm > stops[itemId].stopBpm;

// ───────────────────────────── the train run ─────────────────────────────

/** The crossing cell of the broken spot (G, §5.4), with the expected fingering on every note (shown on the score).
 *  The crossing picked: the first of the hand's line at the named pitch class in the break's direction (else the first
 *  in that direction). Null when the line has no such crossing. */
export function trainDrill(d: Drill, stop: Pick<FingerStop, 'hand' | 'sitePc' | 'down'>, own?: number[] | null): Drill | null {
  const line = handLine(d, stop.hand, own);
  const ks = crossings(line).filter((k) => line[k].n.pitch < line[k - 1].n.pitch === stop.down);
  const k = ks.find((x) => stop.sitePc !== null && pcOf(line[x].n.pitch) === stop.sitePc) ?? ks[0];
  if (k === undefined) return null;
  const c = crossingCell(d, stop.hand, k, own);
  if (!c) return null;
  const n = c.cell.length;
  const notes = c.drill.notes.map((x, j) => {
    const f = c.cell[j % n].finger;
    const { finger: _f, ...rest } = x;
    return f ? { ...rest, finger: f } : rest;
  });
  return { ...c.drill, notes, spec: { ...d.spec, hands: stop.hand }, modes: undefined };
}

export interface TrainState {
  stop: FingerStop;
  step: 'free' | 'timed' | 'end';
  /** The timed take's ♩ (item note value). */
  bpm: number;
  /** Timed ♩ played in the run (the no-repeat rule). */
  played: number[];
  takes: number;
  freeMiss: number;
  almost: number;
  misses: number;
  /** Why the run ended. */
  end?: 'top' | 'budget' | 'stuck';
}

/** The run's take budget (the §7.2 cap-visit budget: the free take, 4 rising marks to the stop, room for 2 misses). */
export const TRAIN_TAKES = BUDGET.cap.takes;
/** How many marks below the stop the timed ladder starts. */
export const TRAIN_START_MARKS = 4;
const FLOOR_BPM = 40;

/** The first timed ♩: slow, 4 marks below the stop on the Maelzel grid (floor ♩40), always below the stop, so at or
 *  below the item's own tempo. Owner rule (rubato first, slow) overrides §5.4, which starts G at 1.10 × T_C. */
export function trainStartBpm(stopBpm: number): number {
  let s = stopBpm;
  for (let k = 0; k < TRAIN_START_MARKS; k++) s = markBelow(s) ?? s;
  return Math.max(Math.min(FLOOR_BPM, stopBpm), s === stopBpm ? Math.max(FLOOR_BPM, stopBpm - 2) : s);
}
/** Where the item resumes after the run: one mark below the stop (T_S, §5.3), never above it. */
export const resumeBpm = (stopBpm: number): number => Math.max(FLOOR_BPM, Math.min(stopBpm, markBelow(stopBpm) ?? stopBpm));

export function startTrain(stop: FingerStop): TrainState {
  return { stop, step: 'free', bpm: trainStartBpm(stop.stopBpm), played: [], takes: 0, freeMiss: 0, almost: 0, misses: 0 };
}

/** Is ♩ x within 2 ♩ of a played ♩ (the R15-2 rule, in the item's own note value)? */
const isPlayedBpm = (x: number, played: number[]) => played.some((p) => Math.abs(p - x) < 2 - 1e-9);

/** The next take after a result: the state and what to play ('free', a timed ♩, or nothing: the run ends). */
export function trainNext(s0: TrainState, verdict: 'clean' | 'almost' | 'not'): { state: TrainState; next: { kind: 'free' } | { kind: 'timed'; bpm: number } | null } {
  const s: TrainState = { ...s0, takes: s0.takes + 1, played: s0.played };
  const end = (why: NonNullable<TrainState['end']>) => ({ state: { ...s, step: 'end' as const, end: why }, next: null });
  if (s0.step === 'free') {
    if (verdict === 'clean') {
      if (s.takes >= TRAIN_TAKES) return end('budget');
      return { state: { ...s, step: 'timed' }, next: { kind: 'timed', bpm: s.bpm } };
    }
    s.freeMiss = s0.freeMiss + 1;
    if (s.freeMiss >= 2 || s.takes >= TRAIN_TAKES) return end('stuck');
    return { state: s, next: { kind: 'free' } };
  }
  if (s0.step !== 'timed') return end(s0.end ?? 'top');
  const t = s0.bpm;
  const almostHold = verdict === 'almost' && s0.almost < 1;
  if (!almostHold) s.played = [...s0.played, t];
  s.almost = almostHold ? s0.almost + 1 : 0;
  if (verdict === 'clean') {
    if (t >= s.stop.stopBpm) return end('top');
    if (s.takes >= TRAIN_TAKES) return end('budget');
    // one mark faster, never above the stop, never a played ♩
    let n = markAboveBy2(t);
    while (n !== undefined && n < s.stop.stopBpm && isPlayedBpm(n, s.played)) n = markAboveBy2(n);
    const nb = n === undefined ? s.stop.stopBpm : Math.min(n, s.stop.stopBpm);
    if (nb <= t || isPlayedBpm(nb, s.played)) return end('top');
    return { state: { ...s, bpm: nb }, next: { kind: 'timed', bpm: nb } };
  }
  if (s.takes >= TRAIN_TAKES) return end('budget');
  if (almostHold) return { state: s, next: { kind: 'timed', bpm: t } };
  // a miss (or a second "almost"): stop-and-go one unplayed mark down, floor ♩40; a second miss ends the run
  s.misses = s0.misses + 1;
  if (s.misses >= 2) return end('stuck');
  let d = markBelow(t);
  while (d !== undefined && isPlayedBpm(d, s.played)) d = markBelow(d);
  if (d === undefined || d < FLOOR_BPM) return end('stuck');
  return { state: { ...s, bpm: d }, next: { kind: 'timed', bpm: d } };
}

// ───────────────────────────── live or shadow (§16.2) ─────────────────────────────

/** The spec keeps break flags in shadow until the precision check with the owner passes (§16.2): while false, the stop,
 *  its line and the train run are never shown; what WOULD have stopped is only logged. A dev override can turn it on. */
export const FINGER_TRAIN_LIVE = false;

/** A stop that would have fired, logged in shadow mode (on the device and on the take's trace). */
export interface StopShadow {
  at: string;
  item: string;
  cell: string;
  hand: 'R' | 'L';
  group: string;
  sitePc: number | null;
  stopBpm: number;
}

/** Live only with the constant (or the dev override) AND "Suggest fingering work" on; otherwise a shadow row only. */
export function stopDecision(stop: FingerStop | null, o: { live: boolean; dev?: boolean; offer: boolean; at: string }): { live: FingerStop | null; shadow: StopShadow | null } {
  if (!stop) return { live: null, shadow: null };
  if ((o.live || !!o.dev) && o.offer) return { live: stop, shadow: null };
  return { live: null, shadow: { at: o.at, item: stop.itemId, cell: stop.cell, hand: stop.hand, group: stop.group, sitePc: stop.sitePc, stopBpm: stop.stopBpm } };
}
