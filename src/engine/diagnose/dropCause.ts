// Why a take fell: the load on the hand, the theory, the reading, technique at speed, an accident, or unclear (docs/SPEC-HAND-LOAD.md
// §3; owner 2026-12-24). SILENT: logged beside the take, no coach reads it and no screen says it. "Unclear" is a real answer: it is
// given whenever the evidence is thin or two causes are close, never rounded to the likeliest.
// The thresholds are the spec's guesses (§3.2, §3.3). A stop (Pause) is evidence of effort only, never of a cause. Pure.

export type DropCause = 'load' | 'theory' | 'reading' | 'technique' | 'accident' | 'unclear';

/** The least score, and the least lead over the next cause. */
export const CAUSE_MIN = 0.6;
export const CAUSE_MARGIN = 0.25;
/** A rest long enough to test recovery (s), or the other hand's work in its place; and how much better the return must be. */
export const REST_MIN_S = 120;
export const OTHER_WORK_S = 60;
export const RECOVERY_GAIN = 0.5;
/** Fewer earlier takes of the figure than this: new material. */
export const NEW_TAKES = 2;
/** Load at the start of a take: high, the most an accident is called at, and a fresh hand. */
export const LOAD_HIGH = 0.8;
export const LOAD_ACCIDENT = 0.6;
export const LOAD_FRESH = 0.3;
/** Tempo against the hand's best: at the edge, and well inside. */
export const EDGE = 0.9;
export const INSIDE = 0.7;
/** The growth of the error share over the visit that counts as a slope. */
const SLOPE_RISE = 0.05;
const SAME_TEMPO = 0.05;

/** One take as the cause reads it (kept on the device for the session's look-back; no person in it). */
export interface CauseTake {
  id: string;
  /** When (s). */
  at: number;
  /** The hand working (hands together: the hand with more of the errors is the caller's to give). */
  h: 'R' | 'L' | 'RL';
  ok: boolean;
  almost?: boolean;
  /** Stopped before its end: effort only. */
  stop?: true;
  /** Strokes a second, and against the hand's best in the figure. */
  nps: number;
  ratio: number;
  /** Error share; of the first and of the second half. */
  err: number;
  e1: number;
  e2: number;
  /** Which written notes (their index) went wrong, how many the take has, and the scale degrees of them. */
  pos: number[];
  n: number;
  deg: number[];
  /** Load of the working hand at the start. */
  load: number;
  /** Evenness (IOI spread) and mean velocity, when measured. */
  cv: number | null;
  vel: number | null;
  /** Earlier takes of the figure by this learner. */
  known: number;
  /** A reading item; its tier over the learner's; stops before notes not met yet; every note right but with stops. */
  read?: { over: boolean; pause: boolean; timing: boolean };
}

export interface CauseCall {
  k: DropCause;
  /** The top score and its lead (2 decimals). */
  s: number;
  m: number;
  /** The material had been clean or nearly so before: a drop, not a first meeting. */
  drop: boolean;
  /** Which cause led, also when the answer is unclear (for the report only). */
  top: Exclude<DropCause, 'unclear'> | null;
}

const share = (xs: { w: number; on: boolean | null }[]): number => {
  const t = xs.filter((x) => x.on !== null);
  const all = t.reduce((a, x) => a + x.w, 0);
  return all > 0 ? t.reduce((a, x) => a + (x.on ? x.w : 0), 0) / all : 0;
};
const jaccard = (a: readonly number[], b: readonly number[]): number => {
  const A = new Set(a);
  const B = new Set(b);
  const both = [...A].filter((x) => B.has(x)).length;
  const any = new Set([...a, ...b]).size;
  return any ? both / any : 0;
};
const sameTempo = (a: number, b: number): boolean => a > 0 && b > 0 && Math.abs(a - b) / b <= SAME_TEMPO;
/** The error share rises with the load at the start of the takes (least squares; at least 3 takes with loads that differ). */
function rises(ts: readonly CauseTake[]): boolean | null {
  if (ts.length < 3) return null;
  const mx = ts.reduce((a, t) => a + t.load, 0) / ts.length;
  const my = ts.reduce((a, t) => a + t.err, 0) / ts.length;
  const sxx = ts.reduce((a, t) => a + (t.load - mx) ** 2, 0);
  const span = Math.max(...ts.map((t) => t.load)) - Math.min(...ts.map((t) => t.load));
  if (span < 0.05 || sxx <= 0) return null;
  const slope = ts.reduce((a, t) => a + (t.load - mx) * (t.err - my), 0) / sxx;
  return slope * span >= SLOPE_RISE;
}

/** The cause of a take that was not clean, from it and the session's takes before it (`past`, oldest first). Null: a clean take, or a
 *  stopped one. */
export function dropCause(t: CauseTake, past: readonly CauseTake[]): CauseCall | null {
  if (t.ok || t.stop) return null;
  const full = past.filter((x) => !x.stop);
  const same = full.filter((x) => x.id === t.id);
  const hand = [...full.filter((x) => x.h === t.h && x.id === t.id), t];
  const last = same[same.length - 1];
  const drop = same.some((x) => x.ok || x.almost) || t.known >= NEW_TAKES;
  // F1c: in this session, a miss, then a rest (or the other hand at work), then the same tempo at least half better
  let recovery: boolean | null = null;
  for (let i = 1; i < same.length; i++) {
    const [a, b] = [same[i - 1], same[i]];
    if (a.ok || !sameTempo(b.nps, a.nps)) continue;
    const between = past.filter((x) => x.at > a.at && x.at < b.at && x.h !== a.h && x.h !== 'RL');
    if (b.at - a.at >= REST_MIN_S || (between.length > 0 && b.at - a.at >= OTHER_WORK_S)) recovery = b.err <= a.err * (1 - RECOVERY_GAIN);
  }
  const prevHand = hand[hand.length - 2];
  const signature = t.cv !== null && t.vel !== null && prevHand && prevHand.cv !== null && prevHand.vel !== null ? t.cv > prevHand.cv * 1.1 && t.vel > prevHand.vel * 1.03 : null;
  const fresh = t.known < NEW_TAKES;
  const missed = same.filter((x) => x.err > 0);
  const sameNote = same.length && missed.length ? (same[0].err > 0 && t.deg.some((d) => missed.some((x) => x.deg.includes(d)))) : null;
  const prevErr = missed[missed.length - 1];
  const placed = prevErr && prevErr.n === t.n ? jaccard(prevErr.pos, t.pos) >= 0.5 : null;
  const cleanInside = same.some((x) => x.ok && x.ratio <= INSIDE * (t.ratio / EDGE));
  const missInside = same.some((x) => !x.ok && x.ratio <= INSIDE);
  const gated = t.ratio >= EDGE ? (cleanInside || !missInside) : false;
  const score: Record<Exclude<DropCause, 'unclear'>, number> = {
    // (a claim of growth: three takes of the hand on the material at least; never a first meeting, nor a place that breaks fresh)
    load: hand.length < 3 || fresh || (placed && t.load < LOAD_FRESH) ? 0 : share([{ w: 1, on: rises(hand) }, { w: 1, on: recovery }, { w: 1, on: signature }, { w: 0.5, on: t.e2 > t.e1 + 1e-9 }, { w: 0.5, on: t.load >= LOAD_HIGH }]),
    theory: recovery ? 0 : share([{ w: 1, on: fresh }, { w: 1, on: sameNote ?? false }, { w: 0.5, on: t.ratio < INSIDE }]),
    reading: !t.read ? 0 : share([{ w: 1, on: t.read.pause }, { w: 1, on: t.read.over }, { w: 0.5, on: t.read.timing }]),
    technique: fresh ? 0 : share([{ w: 1, on: placed ?? false }, { w: 1, on: gated }, { w: 0.5, on: t.load < LOAD_FRESH }]),
    accident: last?.ok && t.pos.length <= 1 && t.load < LOAD_ACCIDENT && !missed.length ? 1 : 0,
  };
  const order = (Object.entries(score) as [Exclude<DropCause, 'unclear'>, number][]).sort((a, b) => b[1] - a[1]);
  const [top, next] = order;
  const m = top[1] - next[1];
  const sure = top[1] >= CAUSE_MIN - 1e-9 && m >= CAUSE_MARGIN - 1e-9;
  const r2 = (x: number) => Math.round(x * 100) / 100;
  return { k: sure ? top[0] : 'unclear', s: r2(top[1]), m: r2(m), drop, top: top[1] > 0 ? top[0] : null };
}
