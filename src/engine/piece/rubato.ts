// Rubato-aware timing for pieces marked `flexible` (RESEARCH-CLASSICAL-PIECES-2026-12-01 §3, owner 2026-12-01).
// A strict piece is judged against the click's grid (drills/analyze.ts). A flexible one (Romantic, Satie, Debussy …) is
// judged against the player's own smooth local tempo: the notes are followed through the score with a tempo estimate
// that moves with the player, then each onset is compared with a local fit of its neighbours. A ritardando at a cadence,
// a broadening into a phrase end and a gentle push forward are accepted; uneven notes (jitter) and stops before a hard
// spot (hesitations) are flagged. Pure.

export interface FlexNote {
  beat: number;
  pitch: number;
}
export interface FlexPlayed {
  pitch: number;
  /** ms from beat 0 of the take (after the count-in). */
  on: number;
}
export interface FlexOpts {
  /** Beats where a phrase / section starts (a breath before them is not a hesitation). */
  boundaries?: number[];
  /** The last beat of the passage (a broadening into the end is fine). */
  end?: number;
  /** Input latency to take off every onset (ms). */
  latencyMs?: number;
  /** SPEC-REPERTOIRE-READING §2.8: the closing bars of phrases ([from, to) in beats of the take). A ritardando into a
   *  phrase end, down to RIT_MAX slower than the take's reached tempo, is shaping, not unevenness. */
  phraseEnds?: [number, number][];
}
export interface FlexResult {
  /** Share of the written notes played (0..1); extra notes count against it. */
  acc: number;
  /** Index of the played note matched to each written note (null = missed). */
  match: (number | null)[];
  /** Onset groups matched: their beat, the time played (ms) and the local tempo there (bpm). */
  curve: { beat: number; t: number; bpm: number }[];
  /** RMS distance of the onsets from the local tempo curve, in beats. */
  jitter: number;
  /** The jitter tolerance used (beats). */
  jitterMax: number;
  /** Beats where the player stopped / waited, away from a phrase start or the end. */
  hesitations: number[];
  /** The mean tempo of the take (bpm, quarter beats). */
  meanBpm: number;
  /** §2.8 the reached tempo of a flexible take: the median local tempo (not the mean, not the slowest bar), so a
   *  ritardando or one held-back bar neither earns nor costs a tier. The tempo band is judged on it. */
  reachedBpm: number;
  tempoOk: boolean;
  /** Timing in tolerance for a flexible piece: smooth (jitter in tolerance), no hesitation, the tempo near the task's. */
  ok: boolean;
  /** The main reason when not ok. */
  why?: 'hesitation' | 'jitter' | 'slow' | 'fast';
}

// ⚙ defaults (pieces marked flexible)
/** RMS jitter allowed: 7 % of a beat, never less than 35 ms. */
export const FLEX_JITTER = 0.07;
const FLEX_JITTER_MS = 35;
/** A gap this much longer than the local tempo predicts (and ≥ 200 ms longer) is a hesitation. */
export const FLEX_HESITATE = 1.6;
const FLEX_HESITATE_MS = 200;
/** The take's mean tempo must sit in this band around the task tempo (a rit at the end is inside it). */
export const FLEX_TEMPO: [number, number] = [0.85, 1.2];
/** §2.8: a ritardando into a phrase end may slow down to this share below the reached tempo (−30 %). */
export const RIT_MAX = 0.3;
/** Half-width (beats) of the local fit. */
const W = 3;

/** Score following: written onset groups matched in order, with a tempo estimate that follows the player. */
export function flexAlign(exp: FlexNote[], played: FlexPlayed[], bpm: number, latencyMs = 0): { match: (number | null)[]; groups: { beat: number; t: number }[] } {
  const match: (number | null)[] = exp.map(() => null);
  const byOnset = new Map<number, number[]>();
  exp.forEach((n, i) => {
    const k = Math.round(n.beat * 48);
    byOnset.set(k, [...(byOnset.get(k) ?? []), i]);
  });
  const keys = [...byOnset.keys()].sort((a, b) => a - b);
  const on = played.map((p) => p.on - latencyMs);
  const used = new Set<number>();
  let spb = 60000 / bpm;
  let anchor: { beat: number; t: number } = { beat: 0, t: 0 };
  const groups: { beat: number; t: number }[] = [];
  for (const k of keys) {
    const idx = byOnset.get(k)!;
    const beat = exp[idx[0]].beat;
    const dist = Math.max(0, beat - anchor.beat);
    const T = anchor.t + dist * spb;
    const w = Math.max(120, 0.35 * spb) + 0.15 * dist * spb;
    const find = (lo: number, hi: number) => {
      const got: [number, number][] = [];
      for (const i of idx) {
        let best = -1;
        for (let j = 0; j < played.length; j++) {
          if (used.has(j) || played[j].pitch !== exp[i].pitch || on[j] < T - lo || on[j] > T + hi) continue;
          if (best < 0 || Math.abs(on[j] - T) < Math.abs(on[best] - T)) best = j;
        }
        if (best >= 0 && !got.some(([, j]) => j === best)) got.push([i, best]);
      }
      return got;
    };
    let got = find(w, w);
    // a late group (the player waited): look further on, but only take it when most of the chord is there
    if (!got.length) {
      const late = find(w, w + 1.5 * spb * Math.max(1, dist));
      if (late.length * 2 >= idx.length) got = late;
    }
    if (!got.length) continue;
    for (const [i, j] of got) {
      match[i] = j;
      used.add(j);
    }
    const ts = got.map(([, j]) => on[j]).sort((a, b) => a - b);
    const t = ts[Math.floor(ts.length / 2)];
    if (groups.length && beat > anchor.beat) {
      const inst = (t - anchor.t) / (beat - anchor.beat);
      const clamped = Math.max(0.5 * spb, Math.min(2 * spb, inst));
      spb += 0.3 * (clamped - spb);
    }
    anchor = { beat, t };
    groups.push({ beat, t });
  }
  return { match, groups };
}

/** Leave-one-out local linear fit of t on beat (tricube weights within ±W beats): the predicted time and ms per beat. */
function localFit(gs: { beat: number; t: number }[], i: number, seg: (b: number) => number = () => 0): { t: number; spb: number } | null {
  let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0;
  for (let j = 0; j < gs.length; j++) {
    if (j === i || seg(gs[j].beat) !== seg(gs[i].beat)) continue;
    const d = Math.abs(gs[j].beat - gs[i].beat) / W;
    if (d >= 1) continue;
    const w = (1 - d ** 3) ** 3;
    sw += w;
    sx += w * gs[j].beat;
    sy += w * gs[j].t;
    sxx += w * gs[j].beat ** 2;
    sxy += w * gs[j].beat * gs[j].t;
    n++;
  }
  if (n < 2 || sw <= 0) return null;
  const mx = sx / sw;
  const vx = sxx / sw - mx * mx;
  if (vx < 1e-6) return null;
  const slope = (sxy / sw - mx * (sy / sw)) / vx;
  if (slope <= 0) return null;
  return { t: sy / sw + slope * (gs[i].beat - mx), spb: slope };
}

/** Judge the timing of a flexible take from its matched onset groups. */
export function flexTiming(groups: { beat: number; t: number }[], bpm: number, opts: FlexOpts = {}): Omit<FlexResult, 'acc' | 'match'> {
  const spb0 = 60000 / bpm;
  const end = opts.end ?? (groups.length ? groups[groups.length - 1].beat : 0);
  const near = (b: number, xs: number[] | undefined) => (xs ?? []).some((x) => Math.abs(x - b) < 1e-3);
  if (groups.length < 4) return { curve: groups.map((g) => ({ ...g, bpm })), jitter: 0, jitterMax: FLEX_JITTER, hesitations: [], meanBpm: bpm, reachedBpm: bpm, tempoOk: true, ok: true };
  // hesitations: a gap much longer than the tempo of the gaps just before it predicts
  const hes: number[] = [];
  for (let i = 1; i < groups.length; i++) {
    const g = groups[i];
    const prev = groups[i - 1];
    const recent: number[] = [];
    for (let j = Math.max(1, i - 4); j < i; j++) recent.push((groups[j].t - groups[j - 1].t) / Math.max(1e-6, groups[j].beat - groups[j - 1].beat));
    const spb = recent.length ? [...recent].sort((a, b) => a - b)[Math.floor(recent.length / 2)] : spb0;
    const expIoi = (g.beat - prev.beat) * spb;
    const ioi = g.t - prev.t;
    const allowed = near(g.beat, opts.boundaries) || g.beat >= end - 2;
    if (!allowed && ioi > FLEX_HESITATE * expIoi && ioi - expIoi > FLEX_HESITATE_MS) hes.push(g.beat);
  }
  // jitter: distance from the local curve (a hesitation's own step is counted once, as the hesitation)
  // the fit never reaches across a phrase start: a breath there shifts the time, it is not unevenness
  const bounds = (opts.boundaries ?? []).filter((b) => b > groups[0].beat + 1e-3);
  const seg = (b: number) => bounds.filter((x) => x <= b + 1e-3).length;
  const curve: FlexResult['curve'] = [];
  const fits = groups.map((_, i) => localFit(groups, i, seg));
  for (let i = 0; i < groups.length; i++) curve.push({ beat: groups[i].beat, t: groups[i].t, bpm: Math.round(60000 / (fits[i]?.spb ?? spb0)) });
  // §2.8 the reached tempo: the median local tempo over the take
  const local = curve.filter((_, i) => fits[i]).map((c) => c.bpm).sort((a, b) => a - b);
  const reachedBpm = local.length ? local[Math.floor(local.length / 2)] : bpm;
  // a ritardando into a phrase end (its closing bar), no slower than RIT_MAX below the reached tempo: shaping, not jitter
  const inRit = (i: number) => (opts.phraseEnds ?? []).some(([a, b]) => groups[i].beat >= a - 1e-6 && groups[i].beat < b + 1e-6) && curve[i].bpm >= (1 - RIT_MAX) * reachedBpm - 1;
  let ss = 0;
  let n = 0;
  for (let i = 0; i < groups.length; i++) {
    const f = fits[i];
    if (!f) continue;
    const nearHes = hes.some((h) => Math.abs(h - groups[i].beat) <= W);
    if (nearHes || inRit(i)) continue;
    ss += ((groups[i].t - f.t) / f.spb) ** 2;
    n++;
  }
  const jitter = n ? Math.sqrt(ss / n) : 0;
  const first = groups[0];
  const last = groups[groups.length - 1];
  const meanBpm = last.beat > first.beat && last.t > first.t ? Math.round((60000 * (last.beat - first.beat)) / (last.t - first.t)) : bpm;
  const jitterMax = Math.max(FLEX_JITTER, FLEX_JITTER_MS / spb0);
  const slow = reachedBpm < FLEX_TEMPO[0] * bpm;
  const fast = reachedBpm > FLEX_TEMPO[1] * bpm;
  const tempoOk = !slow && !fast;
  const jitterOk = jitter <= jitterMax;
  const ok = tempoOk && jitterOk && hes.length === 0;
  const why: FlexResult['why'] = ok ? undefined : hes.length ? 'hesitation' : !jitterOk ? 'jitter' : slow ? 'slow' : 'fast';
  return { curve, jitter: Math.round(jitter * 1000) / 1000, jitterMax, hesitations: hes, meanBpm, reachedBpm, tempoOk, ok, ...(why ? { why } : {}) };
}

/** Follow and judge one flexible take: accuracy (order-following, not the grid), the tempo curve and the timing verdict. */
export function flexJudge(exp: FlexNote[], played: FlexPlayed[], bpm: number, opts: FlexOpts = {}): FlexResult {
  const { match, groups } = flexAlign(exp, played, bpm, opts.latencyMs ?? 0);
  const hit = match.filter((x) => x !== null).length;
  const used = new Set(match.filter((x): x is number => x !== null));
  const lastT = groups.length ? groups[groups.length - 1].t + 60000 / bpm : 0;
  const extra = played.filter((p, j) => !used.has(j) && p.on - (opts.latencyMs ?? 0) <= lastT).length;
  const acc = exp.length ? hit / (exp.length + extra) : 1;
  return { acc: Math.round(acc * 1000) / 1000, match, ...flexTiming(groups, bpm, opts) };
}
