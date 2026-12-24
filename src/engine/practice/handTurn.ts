// The learning balance between the hands (owner 2026-12-24, docs/SPEC-HAND-LOAD.md; SPEC-HAND-BALANCE §4.1): ONE rule for
// every module that asks takes — the list runs (the workout's blocks, one exercise's climb, licks), By topic, the key
// session and a piece's hands-separate passes all read this file and keep no hand order of their own.
//
// The rule, in one visit of an exercise:
//  1. The working hand's turn ends when it reached its target, when it met its limit for today (both are the coach's own
//     notions: the target with its stretch, the plateau / "best for now"), or when it used its share of the time. Then the
//     other hand's form of the SAME exercise goes on, at that hand's own tempo (where it left, or its own start: its free
//     first take, its warm-up, its measuring take).
//  2. The share is TIME, never a count of takes: three slow takes and twelve fast ones are not the same work. A hand that
//     climbs clean without end meets neither target nor limit, so its share is what gives the other hand its turn.
//  3. The weaker hand's turn is longer, up to WEAK_HAND_SHARE to 1. Which hand opens: the one with less practice time.
//  4. An exercise of one hand by nature (a lick, a trill, a left-hand comp) has no other form: after the same condition
//     another exercise goes next, never a forced one (`exerciseOver`).
// Nothing here changes a pass rule, a level, an id, a target or a tempo step. Pure.

export type OneHand = 'R' | 'L';
export type Hands = OneHand | 'RL';
export const OTHER: Record<OneHand, OneHand> = { R: 'L', L: 'R' };

/**
 * One hand's turn, at most, while the other hand's form waits (ms of practice time). GUESS. Taken from two figures the app
 * already stands on, not tuned on the logs (before 0.265 paused takes were not kept, so they lean to clean takes): the time a
 * short visit of the key session is given (keyCoach SHORT_VISIT_MS, 2 min) and the rest the hand-load spec asks for
 * recovery (SPEC-HAND-LOAD REST_MIN_S, 120 s: while one hand works its turn the other has had that rest).
 */
export const HAND_TURN_MS = 2 * 60_000;
/** The weaker hand's time against the stronger's, at most. Owner 2026-12-21 (Chang §II.20's first step, 2:1). */
export const WEAK_HAND_SHARE = 2;
/** A hand is the weaker one from this gap on (1 − its tempo reached ÷ the other's), and gets the whole WEAK_HAND_SHARE from
 *  the second. GUESSES, SPEC-HAND-BALANCE §3.4 GAP_ON / GAP_FULL. */
export const HAND_GAP_ON = 0.1;
export const HAND_GAP_FULL = 0.3;
/** Practice time one take may count past its own music (count-in, the result line). GUESS. Longer is a pause or a talk with
 *  the screen: no hand worked then. */
export const TAKE_IDLE_MS = 15_000;
/** A hand that met its limit is tried again after the other hand's turn, this many times a session (it has rested a whole turn, and a
 *  limit met tired is not the hand's own); then the limit stands for today. GUESS. With no other exercise to go to it keeps
 *  coming back in its turn: the block is never left to one hand. */
export const LIMIT_BACK = 1;
/** Two hands' times this close are even (ms): about one take. GUESS. */
export const EVEN_MS = 10_000;

/** Where a hand's form of an exercise was left in this session, for its next turn (the coach's own fields, kept as they were). */
export interface HandPlace {
  at?: number;
  peak?: number;
  stall?: number;
  up?: number;
  /** The key session's pulse. */
  nps?: number;
  per?: number;
}
/** The run's memory of the hands (CoachState.hand; saved with the run). */
export interface HandState {
  /** The session clock (ms since its start, pauses out) at the last take's end. */
  clock: number;
  /** Practice time per exercise this session: each hand's (hands together counts for both), and all of it. */
  ex: Record<string, { R: number; L: number; all: number }>;
  /** The hand working alone without a break, and for how long (null after hands together). */
  run: { h: OneHand; ms: number; /** …its last take alone. */ last?: number } | null;
  /** Items done for today: their target and stretch, or their limit. */
  fin: string[];
  /** …of them the ones that met their limit, and how often: such a hand comes back once after the other hand's turn (LIMIT_BACK). */
  lim: Record<string, number>;
  /** Items a turn left before they were done: owed another turn before the exercise is. */
  open: string[];
  place: Record<string, HandPlace>;
}
export const handStart = (): HandState => ({ clock: 0, ex: {}, run: null, fin: [], lim: {}, open: [], place: {} });

/** A take's practice time joins the memory. `elapsed`: the session clock now; `musicMs`: the length of what was played. */
export function noteHandTake(s0: HandState | undefined, o: { ex: string; hands: Hands; elapsed: number; musicMs: number }): HandState {
  const s = s0 ?? handStart();
  const ms = Math.max(0, Math.min(o.elapsed - s.clock, o.musicMs + TAKE_IDLE_MS));
  const was = s.ex[o.ex] ?? { R: 0, L: 0, all: 0 };
  const now = { R: was.R + (o.hands === 'L' ? 0 : ms), L: was.L + (o.hands === 'R' ? 0 : ms), all: was.all + ms };
  return {
    ...s,
    clock: Math.max(s.clock, o.elapsed),
    ex: { ...s.ex, [o.ex]: now },
    run: o.hands === 'RL' ? null : { h: o.hands, ms: ms + (s.run?.h === o.hands ? s.run.ms : 0), last: ms },
  };
}

/** The hands' shares from the tempo each reached on this exercise: 1 : 1, or the weaker one up to WEAK_HAND_SHARE. A hand never
 *  clean has no measured gap (it is not "weak", it is new): 1 : 1. */
export function handShares(reach: { R: number; L: number }): { R: number; L: number } {
  const { R, L } = reach;
  if (!(R > 0) || !(L > 0) || R === L) return { R: 1, L: 1 };
  const gap = 1 - Math.min(R, L) / Math.max(R, L);
  if (gap < HAND_GAP_ON - 1e-9) return { R: 1, L: 1 };
  const w = 1 + (WEAK_HAND_SHARE - 1) * Math.min(1, gap / HAND_GAP_FULL);
  return R < L ? { R: w, L: 1 } : { R: 1, L: w };
}

/**
 * Has hand `h` used its turn on exercise `ex` while the other hand's form waits? Either its turn's length (the stronger hand's
 * is the shorter one, by the shares), or its fair part of the time this exercise has, so a short block leaves the other hand
 * its turn too. `left`: the ms the exercise still has; Infinity = not known. `ok`: the take was clean. A turn does not end on a first
 * miss: the hand plays it again, once; then it ends whatever that take was (until 2026-12-24 a hand that was never clean kept a short
 * block to itself: eight right-hand takes in three minutes, none of the left).
 */
export function turnOver(s: HandState | undefined, o: { ex: string; h: OneHand; shares: { R: number; L: number }; left: number; ok?: boolean }): boolean {
  if (!s?.run || s.run.h !== o.h || s.run.ms <= 0) return false;
  const w = o.shares;
  const turn = (HAND_TURN_MS * w[o.h]) / Math.max(w.R, w.L);
  const t = s.ex[o.ex] ?? { R: 0, L: 0 };
  const all = t.R + t.L + Math.max(0, o.left);
  const fair = (h: OneHand) => (all * w[h]) / (w.R + w.L);
  const waits = Number.isFinite(o.left) && t[OTHER[o.h]] < fair(OTHER[o.h]) - EVEN_MS;
  /** Was the turn over `back` ms ago? */
  const over = (back: number) => s.run!.ms - back >= turn || (waits && t[o.h] - back >= fair(o.h));
  // (over before the take that missed: that take was the one more)
  return over(o.ok === false ? (s.run.last ?? 0) : 0);
}

/** An exercise with no other form to go to (one hand by nature, or the other hand is done): its time is up once `waiting`
 *  other exercises are there and it had its fair part of the block, never under one turn. */
export function exerciseOver(s: HandState | undefined, o: { ex: string; left: number; waiting: number }): boolean {
  const had = s?.ex[o.ex]?.all ?? 0;
  return o.waiting > 0 && had >= Math.max(HAND_TURN_MS, (had + Math.max(0, o.left)) / (o.waiting + 1));
}

/** The other hand has had its share next to `h` on this exercise (its extra form may end: eachHand.ts). */
export function handServed(s: HandState | undefined, ex: string, h: OneHand, shares: { R: number; L: number }): boolean {
  const t = s?.ex[ex] ?? { R: 0, L: 0 };
  return t[h] / shares[h] >= t[OTHER[h]] / shares[OTHER[h]] - EVEN_MS;
}

/**
 * The hand an exercise opens on, out of the forms still open (`dflt`: the ladder's own first). In order: never the hand whose turn
 * is just used up; never one that already had WEAK_HAND_SHARE times the other's time here this session; the one with less practice
 * time on it over all its sessions (`past`, ms, weighed by the shares: the weaker or less practised hand gets at least as much);
 * the one with less of it this session; the one that has not just been working alone; the ladder's own order.
 */
export function openingHand(s: HandState | undefined, o: { ex: string; shares: { R: number; L: number }; past?: { R: number; L: number }; dflt: OneHand }): OneHand {
  const w = o.shares;
  if (s?.run && s.run.ms >= (HAND_TURN_MS * w[s.run.h]) / Math.max(w.R, w.L)) return OTHER[s.run.h];
  const t = s?.ex[o.ex] ?? { R: 0, L: 0 };
  for (const h of ['R', 'L'] as const) if (t[h] > WEAK_HAND_SHARE * t[OTHER[h]] + HAND_TURN_MS / 2) return OTHER[h];
  const less = (x: { R: number; L: number } | undefined): OneHand | null => {
    const d = x ? x.R / w.R - x.L / w.L : 0;
    return Math.abs(d) <= EVEN_MS ? null : d > 0 ? 'L' : 'R';
  };
  return less(o.past) ?? less(t) ?? (s?.run && s.run.ms > EVEN_MS ? OTHER[s.run.h] : o.dflt);
}
