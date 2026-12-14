// Placement against the learner's own beat (SPEC-VARIATION-STEPS §10.2–§10.3; owner 2026-12-14: one implementation for
// every module). The learner's on-the-beat placement is read from a baseline take; a placement take is read against it.
// Both are read on the same raw beat positions with the same route delay, so a constant calibration error — a device or
// Bluetooth delay the calibration missed — and the learner's habitual rush or drag both cancel. Improvisation's time feel
// (improv/timeFeel.ts) and the Drills `place` axis (axisGrade.ts) both measure through this file. Pure.

/** §10 constants. [A] owner: the ±30 ms steadiness limit (Q3) and, 2026-12-14, the ONE window (PLACE_WINDOW_MS about
 *  PLACE_TARGET_MS, below) every module judges a placement by. The rest are guesses calibrated in shadow until the
 *  2027-01-08 review (§15 item 17). */
export const TF = {
  /** Steadiness limit for the baseline and the take (ms, SD): latency.ts STEADY.SD_MAX, owner Q3. */
  SD: 30,
  /** Coarse on-beat selection (beats either side of a whole beat). */
  COARSE: 0.25,
  /** Tight selection around the baseline's own median (ms): drops anticipations and 16ths. */
  TIGHT_MS: 45,
  /** On-beat notes a baseline needs. */
  MIN_BASE: 8,
  /** On-beat notes a take needs (fewer: unscored, never failed). */
  MIN_TAKE: 12,
  /** A baseline further than this share of a beat from the click is a beat offset, not a placement. */
  MAX_BEAT: 0.45,
  /** With GUARD_N or more valid baselines on the route, a new one further than this from their median is refused. */
  GUARD_MS: 40,
  GUARD_N: 3,
  /** Not offered above this tempo: the window is too narrow to aim at. */
  MAX_BPM: 220,
  /** How far from the baseline a note still counts as the take's placement (ms): past the farthest edge of the window
   *  (the target 40 + PLACE_WINDOW_MS 30 = 70) by a margin, so a stray note stays out. Not a window: nothing is judged by it. */
  REACH_MS: 105,
  /** A take this much faster or slower than the baseline needs a new baseline. */
  RETEMPO: 0.15,
  /** The baseline's length in bars. */
  BASE_BARS: 4,
  /** The information line's calibration age limit (days). */
  INFO_DAYS: 30,
} as const;

const beatMsOf = (bpm: number): number => 60000 / Math.max(1, bpm);
/** Time-feel rules are offered at this tempo. */
export const tfOffered = (bpm: number): boolean => bpm > 0 && bpm <= TF.MAX_BPM;

/**
 * The on-beat offsets (ms, + = late) of raw beat positions: the coarse selection, within ±0.25 beat of a whole beat moved
 * by `centerMs` — the baseline's centre is the route's stored delay (the raw onsets carry it; the selection still sits on
 * the calibrated click even when the calibration is off by a large share of a beat), a take's centre is its baseline b.
 */
export function onBeatOffsets(raws: readonly number[], bpm: number, centerMs = 0): number[] {
  const bm = beatMsOf(bpm);
  const c = centerMs / bm;
  return raws.filter((r) => Math.abs(r - c - Math.round(r - c)) <= TF.COARSE + 1e-9).map((r) => (r - Math.round(r - c)) * bm);
}
const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};
function stats(ds: readonly number[]): { m: number; s: number; n: number } {
  const n = ds.length;
  if (!n) return { m: 0, s: 0, n: 0 };
  const m = ds.reduce((a, d) => a + d, 0) / n;
  return { m, s: Math.sqrt(ds.reduce((a, d) => a + (d - m) ** 2, 0) / n), n };
}

/**
 * The baseline's coarse centre (ms): the placement that holds the most onsets within ±45 ms, searched within 0.3 beat of
 * the stored delay (a route mis-set by up to 0.3 beat — 150 ms at ♩120 — still finds the on-beat notes; ties: nearest the
 * stored delay). On-the-beat notes cluster; the off-beat 8ths sit at least a third of a beat away.
 */
function baseCentre(raws: readonly number[], bpm: number, storedMs: number): number {
  const bm = beatMsOf(bpm);
  let best = { c: storedMs, k: -1 };
  for (let c = storedMs - 0.3 * bm; c <= storedMs + 0.3 * bm + 1e-9; c += 5) {
    const k = raws.filter((r) => {
      const x = (r - c / bm - Math.round(r - c / bm)) * bm;
      return Math.abs(x) <= TF.TIGHT_MS;
    }).length;
    if (k > best.k || (k === best.k && Math.abs(c - storedMs) < Math.abs(best.c - storedMs))) best = { c, k };
  }
  return best.c;
}
export interface TfBaseline {
  /** Mean on-beat offset (ms, + = late), the stored delay added back. */
  b: number;
  /** Its SD (ms) and the on-beat notes kept. */
  sd: number;
  n: number;
  bpm: number;
  valid: boolean;
  /** Why not valid: the spread, too few on-beat notes, a beat offset, far from the learner's usual. */
  why?: 'spread' | 'few' | 'beat' | 'far';
}
/**
 * The baseline take's measure (§10.2): coarse selection, then the notes within ±45 ms of their own median; valid with
 * n ≥ 8, SD ≤ 30 ms, |b| ≤ 0.45 beat; with 3 or more valid baselines on the route (`prior`: their b), one further than
 * 40 ms from their median is refused (the gaming guard). `raws`: the line's raw beat positions with the delay added back;
 * `storedMs`: that stored delay (the coarse selection's centre only, never the measure).
 */
export function tfBaseline(raws: readonly number[], bpm: number, prior: readonly number[] = [], storedMs = 0): TfBaseline {
  const ds = onBeatOffsets(raws, bpm, baseCentre(raws, bpm, storedMs));
  const med = median(ds);
  const { m, s, n } = stats(ds.filter((d) => Math.abs(d - med) <= TF.TIGHT_MS));
  const r = (x: number) => Math.round(x * 10) / 10;
  const out: TfBaseline = { b: r(m), sd: r(s), n, bpm, valid: false };
  if (n < TF.MIN_BASE) return { ...out, why: 'few' };
  if (s > TF.SD + 1e-9) return { ...out, why: 'spread' };
  if (Math.abs(m) > TF.MAX_BEAT * beatMsOf(bpm)) return { ...out, why: 'beat' };
  if (prior.length >= TF.GUARD_N && Math.abs(m - median(prior)) > TF.GUARD_MS) return { ...out, why: 'far' };
  return { ...out, valid: true };
}

/** The line's own on-beat placement (ms, + = late): the tight-selection mean about the median, for grading a time-feel
 *  take with its placement removed (§10.5 guard 2). 0 under 4 on-beat notes. */
export function tfMean(raws: readonly number[], bpm: number): number {
  const ds = onBeatOffsets(raws, bpm);
  const med = median(ds);
  const { m, n } = stats(ds.filter((d) => Math.abs(d - med) <= TF.TIGHT_MS));
  return n >= 4 ? Math.round(m * 10) / 10 : 0;
}

export interface PlaceMeasure {
  /** Δ = the take's mean on-beat offset − the baseline's (ms, + = later than the learner's own beat). */
  delta: number;
  sd: number;
  n: number;
  /** Scored: n ≥ 12 on-beat notes and a tempo the axis is offered at (unscored is neutral, never a zero). */
  scored: boolean;
  steady: boolean;
}
/** A placement take against the baseline `b` (§10.3): the on-beat notes about b, the tight selection ±(H + 45) ms. */
export function placeMeasure(raws: readonly number[], bpm: number, b: number): PlaceMeasure {
  const ds = onBeatOffsets(raws, bpm, b).filter((d) => Math.abs(d - b) <= TF.REACH_MS);
  const { m, s, n } = stats(ds);
  const delta = Math.round((m - b) * 10) / 10;
  const sd = Math.round(s * 10) / 10;
  return { delta, sd, n, scored: n >= TF.MIN_TAKE && tfOffered(bpm), steady: s <= TF.SD + 1e-9 };
}

/** The ONE time-feel window (owner 2026-12-14, "time feel opens at L4 with ±30 ms"): the target offset (ms, + = behind) and
 *  its window ±30 ms about it. Drills `place`, improvisation's time-feel rule and a piece's feel variant all read these. */
export const PLACE_TARGET_MS: Readonly<Record<string, number>> = { behind: 40, ahead: -40, centre: 0 };
export const PLACE_WINDOW_MS = 30;
/** The aim, as magnitudes in ms: behind 10–70, ahead 10–70 (the direction is named by the line), centre ±30. */
export function placeAim(value: string): { lo: number; hi: number; centre: boolean } {
  const t = PLACE_TARGET_MS[value] ?? 0;
  return t === 0 ? { lo: 0, hi: PLACE_WINDOW_MS, centre: true } : { lo: Math.abs(t) - PLACE_WINDOW_MS, hi: Math.abs(t) + PLACE_WINDOW_MS, centre: false };
}
/** Kept: steady, and Δ within ±PLACE_WINDOW_MS of the value's target. */
export const placeKept = (t: PlaceMeasure, value: string): boolean =>
  t.scored && t.steady && Math.abs(t.delta - (PLACE_TARGET_MS[value] ?? 0)) <= PLACE_WINDOW_MS + 1e-9;

/** A drill take's raw beat positions: each played note's written beat moved by its onset deviation (the route's delay
 *  still in it, as the baseline's — so it cancels). */
export const placeRaws = (per: readonly { exp: { beat: number }; dev: number | null; played: unknown }[], bpm: number): number[] =>
  per.filter((r) => r.played && r.dev !== null).map((r) => r.exp.beat + (r.dev as number) / beatMsOf(bpm));
