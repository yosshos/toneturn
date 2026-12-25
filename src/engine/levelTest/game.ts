// The guessing game per unit (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §4): an explicit bracket over the unit's list of
// levels V, derived from the outcome of every probe asked (§4.1), searched both ways (§4.2): clean steps up by a jump
// that grows with the run of cleans while the top is open, a miss steps down by a jump that grows with the run of misses
// while the bottom is open, both ends bounded → the midpoint; stop inside one level, one confirmation when the deciding
// take was borderline. Indexes into V only: nothing here knows a level number, a course or a step. Pure.

import type { Outcome } from './types';

/** §4.2 item 7: own probes per unit (the confirmation on top). **guess**: the spec's 5 left some levels of a nine-level
 *  unit unreachable from L1 (sweep 7d: L6 needs L1 → L2 → L4 → L7 → L5 → L6, the §4.3 jump example's six takes), so 6. */
export const UNIT_TAKES_MAX = 6;
/** §4.1: a clean within this of the clean threshold is near-clean (marks the level for confirmation). **guess** */
export const NEAR_ACC = 0.03;

export interface GameEntry {
  /** Index into V. */
  i: number;
  o: Outcome;
  /** The confirmation take (§4.2 item 6). */
  confirm?: true;
  /** One more take before a failure that would lower the area is written (run.ts DENY_TAKES): outside the unit's budget. */
  deny?: true;
}

export interface UnitGame {
  /** len(V). */
  n: number;
  /** The first probe's index. */
  start: number;
  /** §2.2: the highest index with a probe candidate (prerequisites proven); n − 1 when uncapped. */
  cap: number;
  /** §4.4: a seeded start (a clean at the seed stops the unit in one take). */
  seeded: boolean;
  log: GameEntry[];
  /** The confirmation was asked or skipped (once per unit). */
  confirmDone: boolean;
  /** The confirmation was wanted but no realisation existed (§4.2 item 6: marked borderline in the log). */
  borderline?: true;
  /** SPEC-CONTENT-PREREQ B.2 (a unit confirming by tempo): a placement that rests on one clean take reached by a jump (the level
   *  below it never shown clean, above the start) is borderline too: one lucky take never places more than one level up. */
  confirmJump?: true;
  /** confirmJump units: a gap confirmation had no realisation (no more are asked). */
  belowDone?: true;
  /** Indices of V with no exercise of the track's core: the probe there is of a side style (UnitStep.sets 'side'). It never sets a
   *  level alone (owner 2026-12-25): a clean there counts only over a clean of the nearest core level below, and a miss there does
   *  not end the climb before the nearest core level above was asked. */
  side?: readonly number[];
  /** Indices of V with no exercise this player can be given (his setup, what it builds on, its size): never asked, so never clean and
   *  never missed (owner 2026-12-25). The search takes the nearest level that has one. */
  empty?: readonly number[];
}
const isEmpty = (g: Pick<UnitGame, 'empty'>, i: number): boolean => !!g.empty?.includes(i);
/** The indices strictly between two that can be asked. */
const openIn = (g: Pick<UnitGame, 'empty'>, low: number, high: number): number[] => Array.from({ length: Math.max(0, high - low - 1) }, (_, k) => low + 1 + k).filter((i) => !isEmpty(g, i));
/** The one nearest to i, the lower ones first (`open`: ascending, never empty). */
const nearest = (open: readonly number[], i: number): number => [...open].reverse().find((x) => x <= i) ?? open[0];
const isSide = (g: Pick<UnitGame, 'side'>, i: number): boolean => !!g.side?.includes(i);
/** The nearest core index below (above) i; −1 (n) when there is none. */
const coreBelow = (g: Pick<UnitGame, 'side' | 'empty'>, i: number): number => {
  let j = i - 1;
  while (j >= 0 && (isSide(g, j) || isEmpty(g, j))) j--;
  return j;
};
const coreAbove = (g: Pick<UnitGame, 'side' | 'n' | 'empty'>, i: number): number => {
  let j = i + 1;
  while (j < g.n && (isSide(g, j) || isEmpty(g, j))) j++;
  return j;
};
const latestOf = (log: readonly GameEntry[], i: number): Outcome | undefined => [...log].reverse().find((e) => e.i === i)?.o;

export const isClean = (o: Outcome): boolean => o === 'clean' || o === 'near';
/** The latest outcome at index i is clean. */
const isCleanAt = (log: readonly GameEntry[], i: number): boolean => {
  const e = [...log].reverse().find((x) => x.i === i);
  return !!e && isClean(e.o);
};

export function newGame(n: number, start: number, o: { cap?: number; seeded?: boolean; confirmJump?: boolean; side?: readonly number[]; empty?: readonly number[] } = {}): UnitGame {
  const cap = Math.max(0, Math.min(n - 1, o.cap ?? n - 1));
  return { n, start: Math.max(0, Math.min(cap, start)), cap, seeded: !!o.seeded, log: [], confirmDone: false, ...(o.confirmJump ? { confirmJump: true as const } : {}), ...(o.side?.length ? { side: o.side } : {}), ...(o.empty?.length ? { empty: o.empty } : {}) };
}

/** The top bound when nothing above was missed: just above the cap. */
const topOf = (g: Pick<UnitGame, 'n' | 'cap'>): number => Math.min(g.n, g.cap + 1);

/** §4.1: the bracket from the log. low = the highest index whose latest outcome is clean (−1 none); high = the lowest
 *  index above low whose latest outcome is almost or miss (the cap's top when none). A clean of a side style is void once the core
 *  level under it was missed, or where there is none. */
export function bracketOf(g: Pick<UnitGame, 'n' | 'cap' | 'side' | 'empty'>, log: readonly GameEntry[]): { low: number; high: number } {
  const latest = new Map<number, Outcome>();
  for (const e of log) latest.set(e.i, e.o);
  let low = -1;
  const void_ = (i: number): boolean => {
    if (!isSide(g, i)) return false;
    const b = coreBelow(g, i);
    const o = latest.get(b);
    return b < 0 || (o !== undefined && !isClean(o));
  };
  for (const [i, o] of latest) if (isClean(o) && i > low && !void_(i)) low = i;
  let high = topOf(g);
  for (const [i, o] of latest) if (!isClean(o) && i > low && i < high) high = i;
  return { low, high };
}

/** The jump: trailing cleans each of which left the top open (up), or trailing misses each of which left the bottom open (down). */
function runOf(g: UnitGame, up: boolean): number {
  let k = 0;
  for (let j = g.log.length - 1; j >= 0; j--) {
    const e = g.log[j];
    if (isClean(e.o) !== up) break;
    const b = bracketOf(g, g.log.slice(0, j + 1));
    if (up ? b.high !== topOf(g) : b.low !== -1) break;
    k++;
  }
  return Math.max(1, k);
}

export type Next =
  | { kind: 'probe'; i: number; confirm?: false; why: 'start' | 'up-room' | 'up' | 'down' | 'mid' }
  | { kind: 'confirm'; i: number; dir: 'up' | 'down' }
  | { kind: 'stop'; placed: number; seedStop?: true; capped?: true; budget?: true };

export const ownProbes = (g: UnitGame): number => g.log.filter((e) => !e.confirm && !e.deny).length;

/** §4.2: the next move of a unit. */
export function nextMove(g: UnitGame): Next {
  const top = topOf(g);
  const { low, high } = bracketOf(g, g.log);
  const open = openIn(g, low, high);
  if (!g.log.length) return open.length ? { kind: 'probe', i: nearest(open, g.start), why: 'start' } : { kind: 'stop', placed: -1 };
  const capped = (low === g.cap && g.cap < g.n - 1 && high === top) || undefined;
  // §4.4 seed rule: one clean at the seed stops the unit there (not one under a seed that has no exercise)
  if (g.seeded && g.log.length === 1 && low >= g.start && !isSide(g, low)) return { kind: 'stop', placed: low, seedStop: true, ...(capped ? { capped } : {}) };
  if (ownProbes(g) >= UNIT_TAKES_MAX && !g.log[g.log.length - 1].confirm && !g.log[g.log.length - 1].deny) {
    if (open.length) return { kind: 'stop', placed: sidePlaced(g, low), budget: true, ...(capped ? { capped } : {}) };
  }
  if (!open.length) {
    if (!g.confirmDone) {
      const latestAt = (i: number): Outcome | undefined => [...g.log].reverse().find((e) => e.i === i)?.o;
      if (high < top && latestAt(high) === 'almost') return { kind: 'confirm', i: high, dir: 'up' };
      if (low >= 0 && latestAt(low) === 'near') return { kind: 'confirm', i: low, dir: 'down' };
    }
    // confirmJump (SPEC-CONTENT-PREREQ B.2, tightened 2026-12-22 for the sloppy learner): a placement reached by a jump
    // confirms the levels it skipped — the lowest level between the start and the placement never shown clean, at most
    // GAP_CONFIRMS of them; a miss there places at the highest clean level under it (belowPlaced)
    if (g.confirmJump && !g.belowDone) {
      const gap = gapsOf(g, low)[0];
      if (gap !== undefined && !gapMissed(g, low) && gapAsked(g, low).length < GAP_CONFIRMS) return { kind: 'confirm', i: gap, dir: 'down' };
    }
    // a side style never sets a level alone: the core level under it is asked first, and after a miss on one the core level above
    if (low >= 0 && isSide(g, low) && latestOf(g.log, coreBelow(g, low)) === undefined) return { kind: 'probe', i: coreBelow(g, low), why: 'down' };
    if (low >= 0 && high < top && isSide(g, high)) {
      const up = coreAbove(g, high);
      if (up < top && latestOf(g.log, up) === undefined) return { kind: 'probe', i: up, why: 'up' };
    }
    return { kind: 'stop', placed: belowPlaced(g, low), ...(capped ? { capped } : {}) };
  }
  if (ownProbes(g) >= UNIT_TAKES_MAX) return { kind: 'stop', placed: sidePlaced(g, low), budget: true, ...(capped ? { capped } : {}) };
  const last = g.log[g.log.length - 1];
  if (isClean(last.o) && high === top && g.cap === g.n - 1) {
    const i = nearest(open, Math.min(top - 1, low + runOf(g, true)));
    return { kind: 'probe', i, why: 'up-room' };
  }
  if (!isClean(last.o) && low === -1) {
    const i = nearest(open, Math.max(0, high - runOf(g, false)));
    return { kind: 'probe', i, why: 'down' };
  }
  const i = nearest(open, Math.floor((low + high) / 2));
  return { kind: 'probe', i, why: i > (last?.i ?? -1) ? 'up' : 'down' };
}

/** The budget ended before the core level under a side style was asked: the highest clean core level under it. */
function sidePlaced(g: UnitGame, low: number): number {
  if (low < 0 || !isSide(g, low) || isCleanAt(g.log, coreBelow(g, low))) return low;
  let j = low;
  while (j >= 0 && (isSide(g, j) || !isCleanAt(g.log, j))) j--;
  return j;
}
/** confirmJump: at most this many skipped levels are confirmed under a placement. **guess** (2: the sloppy-learner sim) */
export const GAP_CONFIRMS = 2;
/** confirmJump: the levels between the start and `low` never shown clean and not yet asked as a gap confirmation, lowest first. */
function gapsOf(g: UnitGame, low: number): number[] {
  const out: number[] = [];
  for (let j = g.start + 1; j < low; j++) if (!isEmpty(g, j) && !isCleanAt(g.log, j) && !g.log.some((e) => e.confirm && e.i === j)) out.push(j);
  return out;
}
/** The gap confirmations asked under `low` (a confirmation below the placement). */
const gapAsked = (g: UnitGame, low: number): GameEntry[] => g.log.filter((e) => e.confirm && e.i < low);
/** A gap confirmation under `low` missed. */
const gapMissed = (g: UnitGame, low: number): boolean => gapAsked(g, low).some((e) => !isClean(e.o));
/** confirmJump: the placement after the gap confirmations. The lowest gap not shown clean decides: almost there costs the
 *  placement one level (the level is nearly in hand: a strong learner's off take, not a lucky jump); a miss places at the
 *  highest clean level under it (-1 none). */
function belowPlaced(g: UnitGame, low: number): number {
  if (!g.confirmJump) return low;
  const off = gapAsked(g, low).filter((e) => !isClean(e.o)).sort((a, b) => a.i - b.i)[0];
  if (!off) return low;
  if (off.o === 'almost') return low - 1;
  let j = off.i - 1;
  while (j >= 0 && !isCleanAt(g.log, j)) j--;
  return j;
}

/** Record a take's outcome at index i. */
export function recordOutcome(g: UnitGame, i: number, o: Outcome, confirm = false, deny = false): UnitGame {
  return { ...g, log: [...g.log, { i, o, ...(confirm ? { confirm: true as const } : {}), ...(deny ? { deny: true as const } : {}) }], confirmDone: g.confirmDone || confirm };
}

/** A level found to have no exercise for this player: out of the search, with no outcome. */
export const skipLevel = (g: UnitGame, i: number): UnitGame => ({ ...g, empty: [...(g.empty ?? []), i] });
/** A stop with nothing placed is a failure only when the first level itself was asked: "just starting", else not checked. */
export const firstAsked = (g: Pick<UnitGame, 'log'>): boolean => g.log.some((e) => e.i === 0);

/** §4.2 item 6: no other realisation exists → the confirmation is skipped and the unit marked borderline. */
export const skipConfirm = (g: UnitGame): UnitGame => ({ ...g, confirmDone: true, borderline: true, ...(g.confirmJump && g.confirmDone ? { belowDone: true as const } : {}) });
