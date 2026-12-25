// Rubato-aware timing for pieces marked `flexible` (RESEARCH-CLASSICAL-PIECES-2026-12-01 §3, owner 2026-12-01).
// A strict piece is judged against the click's grid (drills/analyze.ts). A flexible one (Romantic, Satie, Debussy …) is
// judged against the player's own smooth local tempo: the notes are followed through the score with a tempo estimate
// that moves with the player, then each onset is compared with a local fit of its neighbours. A ritardando at a cadence,
// a broadening into a phrase end and a gentle push forward are accepted; uneven notes (jitter) and stops before a hard
// spot (hesitations) are flagged. Pure.

import type { ExpNote, Grace, NoteResult, TakeMetrics } from '../drills/types';
import { freeGraces } from '../drills/grace';
import type { TakeErrors } from '../verdict/count';
import { FAR_SDS, takeErrors, withErr } from '../verdict/take';

export interface FlexNote {
  beat: number;
  pitch: number;
  hand?: 'R' | 'L';
  /** Written grace notes before this note (drills/grace.ts): small, no time of their own; a key played for one is never an added key. */
  graces?: Grace[];
}
export interface FlexPlayed {
  pitch: number;
  /** ms from beat 0 of the take (after the count-in). */
  on: number;
  vel?: number;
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
  /** 1 - errors / written notes (docs/SPEC-TAKE-VERDICT.md §1: the one count, as every take). */
  acc: number;
  errors: TakeErrors;
  /** Each written note as found, and the free keys on the take's own beat axis: what accept.ts reads. */
  per: NoteResult[];
  keys: NonNullable<TakeMetrics['extras']>;
  /** Index of the played note matched to each written note (null = missed). */
  match: (number | null)[];
  /** The written grace notes (drills/grace.ts freeGraces, as every module): played / written, and the indexes of the notes whose graces were left out. A soft count, never an error. */
  graces: { ok: number; total: number; missed: number[] };
  /** Onset groups matched: their beat, the time played (ms) and the local tempo there (bpm). */
  curve: { beat: number; t: number; bpm: number }[];
  /** RMS distance of the onsets from the local tempo curve, in beats. */
  jitter: number;
  /** The jitter tolerance used (beats). */
  jitterMax: number;
  /** Beats where the player stopped / waited, away from a phrase start or the end. */
  hesitations: number[];
  /** Onsets at the wrong moment (beat -> ms off, + = late): one note late or early with the next back in place, an error of the
   *  count, not a stop and not unevenness. */
  late: Map<number, number>;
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
  const places = new Map<number, number[]>();
  for (const n of exp) places.set(n.pitch, [...(places.get(n.pitch) ?? []), n.beat]);
  /** The next few places the same pitch is written after a beat. */
  const laterOf = (pitch: number, beat: number): number[] => (places.get(pitch) ?? []).filter((b) => b > beat + 1e-6 && b < beat + 4);
  const used = new Set<number>();
  let spb = 60000 / bpm;
  let anchor: { beat: number; t: number } = { beat: 0, t: 0 };
  // an onset far off its place is not followed at once: when the next one is back where the tempo before it says, that one note
  // moved (an error of the count); when it is not, the player moved (a stop) and the follower goes with him
  let suspect: { beat: number; t: number } | null = null;
  const groups: { beat: number; t: number }[] = [];
  for (const k of keys) {
    const idx = byOnset.get(k)!;
    const beat = exp[idx[0]].beat;
    const from = (a: { beat: number; t: number }) => {
      const dist = Math.max(0, beat - a.beat);
      return { a, dist, T: a.t + dist * spb, w: Math.max(120, 0.35 * spb) + 0.15 * dist * spb };
    };
    const find = (p: ReturnType<typeof from>, hi: number) => {
      const got: [number, number][] = [];
      for (const i of idx) {
        let best = -1;
        for (let j = 0; j < played.length; j++) {
          if (used.has(j) || played[j].pitch !== exp[i].pitch || on[j] < p.T - p.w || on[j] > p.T + hi) continue;
          // the key of the same note written again further on (its own place is nearer) is never this note come late
          if (on[j] > p.T && laterOf(exp[i].pitch, beat).some((b) => Math.abs(p.a.t + (b - p.a.beat) * spb - on[j]) < on[j] - p.T)) continue;
          if (best < 0 || Math.abs(on[j] - p.T) < Math.abs(on[best] - p.T)) best = j;
        }
        if (best >= 0 && !got.some(([, j]) => j === best)) got.push([i, best]);
      }
      return got;
    };
    let at = from(anchor);
    let got = find(at, at.w);
    if (suspect) {
      const there = from(suspect);
      const g2 = find(there, there.w);
      if (g2.length > got.length) {
        got = g2;
        at = there;
      }
    }
    // a late group (the player waited): look further on, but only take it when most of the chord is there
    if (!got.length) {
      const late = find(at, at.w + 1.5 * spb * Math.max(1, at.dist));
      if (late.length * 2 >= idx.length) got = late;
    }
    if (!got.length) continue;
    for (const [i, j] of got) {
      match[i] = j;
      used.add(j);
    }
    const ts = got.map(([, j]) => on[j]).sort((a, b) => a - b);
    const t = ts[Math.floor(ts.length / 2)];
    groups.push({ beat, t });
    if (at.a !== suspect && groups.length > 1 && Math.abs(t - at.T) > Math.max(FLEX_HESITATE_MS, 0.35 * spb)) {
      suspect = { beat, t };
      continue;
    }
    if (groups.length > 1 && beat > at.a.beat) {
      const inst = (t - at.a.t) / (beat - at.a.beat);
      const clamped = Math.max(0.5 * spb, Math.min(2 * spb, inst));
      spb += 0.3 * (clamped - spb);
    }
    anchor = { beat, t };
    suspect = null;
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

type FlexTiming = Omit<FlexResult, 'acc' | 'match' | 'errors' | 'per' | 'keys' | 'graces'>;
/**
 * The onsets at the wrong moment: off the player's own tempo by more than FAR_SDS times the jitter tolerance (and
 * FLEX_HESITATE_MS), while the onsets on both sides fit each other: the note moved, the music did not (a stop moves
 * everything after it, and stays a stop).
 */
function strayOnsets(groups: { beat: number; t: number }[], spb0: number): Map<number, number> {
  const out = new Map<number, number>();
  const gap = (a: { beat: number; t: number }, b: { beat: number; t: number }) => (b.t - a.t) / Math.max(1e-6, b.beat - a.beat);
  const far = Math.max(FLEX_HESITATE_MS, FAR_SDS * Math.max(FLEX_JITTER * spb0, FLEX_JITTER_MS));
  for (let i = 1; i < groups.length - 1; i++) {
    const [a, g, b] = [groups[i - 1], groups[i], groups[i + 1]];
    if (out.has(a.beat)) continue;
    const around: number[] = [];
    for (let j = Math.max(1, i - 4); j <= Math.min(groups.length - 1, i + 5); j++) if (j !== i && j !== i + 1) around.push(gap(groups[j - 1], groups[j]));
    if (!around.length) continue;
    const spb = around.sort((x, y) => x - y)[Math.floor(around.length / 2)];
    const off = g.t - (a.t + (g.beat - a.beat) * spb);
    const over = b.t - a.t - (b.beat - a.beat) * spb;
    if (Math.abs(off) > far && Math.abs(over) <= far / 2) out.set(g.beat, off);
  }
  return out;
}

/** Judge the timing of a flexible take from its matched onset groups (without the onsets at the wrong moment: they are errors). */
export function flexTiming(all: { beat: number; t: number }[], bpm: number, opts: FlexOpts = {}): FlexTiming {
  const late = strayOnsets(all, 60000 / bpm);
  return { ...timingOf(all.filter((g) => !late.has(g.beat)), bpm, opts), late };
}
function timingOf(groups: { beat: number; t: number }[], bpm: number, opts: FlexOpts): Omit<FlexTiming, 'late'> {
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

/** ms → beat on the take's own tempo curve (linear between the matched onsets, extrapolated at the ends). */
function beatOnCurve(curve: readonly { beat: number; t: number }[], t: number): number {
  if (!curve.length) return 0;
  if (curve.length === 1) return curve[0].beat;
  let k = 1;
  while (k < curve.length - 1 && curve[k].t < t) k++;
  const a = curve[k - 1];
  const b = curve[k];
  return a.beat + ((t - a.t) / (b.t - a.t || 1)) * (b.beat - a.beat);
}

/** Follow and judge one flexible take: the errors (order-following, not the grid; the one count of every take), the tempo
 *  curve and the timing verdict. */
export function flexJudge(exp: FlexNote[], played: FlexPlayed[], bpm: number, opts: FlexOpts = {}): FlexResult {
  const lat = opts.latencyMs ?? 0;
  const { match, groups } = flexAlign(exp, played, bpm, lat);
  const timing = flexTiming(groups, bpm, opts);
  const used = new Set(match.filter((x): x is number => x !== null));
  const lastT = groups.length ? groups[groups.length - 1].t + 60000 / bpm : 0;
  const per0: NoteResult[] = exp.map((e, i) => {
    const p = match[i] === null ? null : played[match[i]!];
    return { exp: { dur: 0, hand: 'R', ...e } as ExpNote, played: p ? { pitch: p.pitch, on: p.on - lat, off: null, vel: p.vel ?? 64 } : null, dev: null, ok: !!p };
  });
  // written graces (drills/grace.ts, the one code): a free key just before its main note, of the grace's pitch, is the grace: not an added key
  const free = new Set(played.map((_, j) => j).filter((j) => !used.has(j)));
  const fg = freeGraces({ notes: exp as ExpNote[] }, played.map((p) => ({ ...p, off: null, vel: p.vel ?? 64 })), (i) => match[i], free);
  const keys = played.map((p, j) => ({ p, j })).filter(({ p, j }) => !used.has(j) && !fg.taken.has(j) && p.on - lat <= lastT).map(({ p }) => ({ pitch: p.pitch, on: p.on - lat, beat: beatOnCurve(timing.curve, p.on - lat), ...(p.vel !== undefined ? { vel: p.vel } : {}) }));
  const late = new Map(per0.flatMap((r, i) => (r.ok && timing.late.has(groupBeat(groups, r.exp.beat)) ? [[i, timing.late.get(groupBeat(groups, r.exp.beat))!] as const] : [])));
  const errors = takeErrors(per0, keys, { late });
  return { acc: Math.round(errors.share * 1000) / 1000, errors, per: withErr(per0, errors), keys: keys.filter((_, j) => !errors.brushes.includes(j)), match, graces: fg.graces, ...timing };
}
/** The onset group a written beat belongs to. */
const groupBeat = (groups: readonly { beat: number }[], beat: number): number => groups.find((g) => Math.abs(g.beat - beat) < 1 / 48)?.beat ?? NaN;
