// Vocal technique (spec addendum P): measurable singing — holds, straight tone, vibrato, range,
// messa di voce, glides, melodies, leaps and faster transitions. Pure and deterministic: every metric
// is a function of YIN frames, unit-tested on synthetic tracks.

import { barryLine } from './barry';
import { sungKeyFault, type KeyFault } from './verdict/keyNotes';
import { MODE_STEPS, type ModeId } from './modes';
import { hzToMidi, midiToHz } from './pitch';
import type { SungFrame } from './sing';
import { segmentNotes } from './memory';
import { itemOctave, octaveOffset } from './feedback';
import { keyedBase } from './voiceTop';
import { ANALYSIS_HALF_SEC, gradeSungWindows, noteWindows, type SungGrid } from './sungWindows';

// ------------------------------------------------------------------ voice range (P.0)

export interface VoiceRange {
  low: number; // MIDI, comfortable lowest
  high: number; // MIDI, comfortable highest
}

/** Conservative default before calibration (octave-folded scoring makes it fit most voices). */
export const DEFAULT_RANGE: VoiceRange = { low: 55, high: 67 };
/** Smallest accepted range (semitones): an octave, so every pitch class has a place in it. */
export const MIN_RANGE = 12;

const voiced = (f: SungFrame, minConf = 0.8) => !!f.hz && f.confidence >= minConf && f.hz > 55 && f.hz < 1400;

/**
 * Comfortable range from a guided glide (down and up on "ah"): the 8th / 92nd percentile of the
 * confident pitches, rounded inward. Null when the take is unreliable (too little voice or < a sixth).
 */
export function rangeFromGlide(frames: SungFrame[]): VoiceRange | null {
  const ms = frames.filter((f) => voiced(f, 0.85)).map((f) => hzToMidi(f.hz!)).sort((a, b) => a - b);
  if (ms.length < 30) return null;
  const q = (p: number) => ms[Math.min(ms.length - 1, Math.max(0, Math.round(p * (ms.length - 1))))];
  const low = Math.ceil(q(0.08));
  const high = Math.floor(q(0.92));
  if (high - low < MIN_RANGE) return null;
  return { low, high };
}

/** Shift notes by octaves so they sit inside the range (intervals never change). */
export function fitToRange(midis: number[], range: VoiceRange): number[] {
  if (!midis.length) return midis;
  const lo = Math.min(...midis);
  const hi = Math.max(...midis);
  const mid = (range.low + range.high) / 2;
  let shift = Math.round((mid - (lo + hi) / 2) / 12) * 12;
  // Prefer fully inside; otherwise keep the centre closest.
  for (const s of [shift, shift - 12, shift + 12]) {
    if (lo + s >= range.low && hi + s <= range.high) {
      shift = s;
      break;
    }
  }
  return midis.map((m) => m + shift);
}

/** n notes spread evenly over the range (low → high), whole semitones. */
export function spreadOverRange(range: VoiceRange, n: number, margin = 1): number[] {
  const lo = range.low + margin;
  const hi = Math.max(lo, range.high - margin);
  if (n === 1) return [Math.round((lo + hi) / 2)];
  return Array.from({ length: n }, (_, i) => Math.round(lo + ((hi - lo) * i) / (n - 1)));
}

// ------------------------------------------------------------------ tracks

export interface TrackPoint {
  t: number;
  c: number; // cents from the target, octave-folded into (−600, 600]
  rms: number;
}

/** Cents track against a target (octave-insensitive), confident frames only. */
export function centsTrack(frames: SungFrame[], targetMidi: number, minConf = 0.8): TrackPoint[] {
  const out: TrackPoint[] = [];
  const th = midiToHz(targetMidi);
  for (const f of frames) {
    if (!voiced(f, minConf)) continue;
    let c = 1200 * Math.log2(f.hz! / th);
    c = ((((c + 600) % 1200) + 1200) % 1200) - 600;
    out.push({ t: f.t, c, rms: f.rms });
  }
  return out;
}

/** The longest stretch of voice, allowing gaps up to `gapSec`. */
export function longestVoiced(track: TrackPoint[], gapSec = 0.12): TrackPoint[] {
  let best: TrackPoint[] = [];
  let cur: TrackPoint[] = [];
  for (const p of track) {
    if (cur.length && p.t - cur[cur.length - 1].t > gapSec) {
      if (cur.length > best.length) best = cur;
      cur = [];
    }
    cur.push(p);
  }
  return cur.length > best.length ? cur : best;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const std = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};

/** Centred moving average over `win` seconds. */
export function trend(track: TrackPoint[], win = 0.4): number[] {
  const out: number[] = [];
  let a = 0;
  let b = 0;
  let sum = 0;
  for (let i = 0; i < track.length; i++) {
    while (b < track.length && track[b].t <= track[i].t + win / 2) sum += track[b++].c;
    while (track[a].t < track[i].t - win / 2) sum -= track[a++].c;
    out.push(sum / (b - a));
  }
  return out;
}

/** Least-squares slope (units of y per second). */
function slope(ts: number[], ys: number[]): number {
  const mt = mean(ts);
  const my = mean(ys);
  let num = 0;
  let den = 0;
  for (let i = 0; i < ts.length; i++) {
    num += (ts[i] - mt) * (ys[i] - my);
    den += (ts[i] - mt) ** 2;
  }
  return den ? num / den : 0;
}

// ------------------------------------------------------------------ hold metrics (P.1)

export interface Vibrato {
  present: boolean;
  rate: number; // Hz
  extent: number; // ± cents (half peak-to-peak)
  regularity: number; // coefficient of variation (0 = perfectly even), max of period and extent CVs
  cycles: number;
  /** Vibrato jitter: mean cycle-to-cycle change of the period, relative (0.05 = 5 %). */
  jitter: number;
  /** Vibrato shimmer: mean cycle-to-cycle change of the extent, relative. */
  shimmer: number;
}

/** Vibrato from the detrended residual: cycles between upward zero crossings (with hysteresis). */
export function vibratoOf(track: TrackPoint[], residual: number[]): Vibrato {
  const none: Vibrato = { present: false, rate: 0, extent: 0, regularity: 0, cycles: 0, jitter: 0, shimmer: 0 };
  if (track.length < 10) return none;
  const hyst = 4;
  const ups: number[] = [];
  let state: 'lo' | 'hi' | null = null;
  for (let i = 0; i < residual.length; i++) {
    const r = residual[i];
    if (r > hyst && state !== 'hi') {
      if (state === 'lo') ups.push(i);
      state = 'hi';
    } else if (r < -hyst) state = 'lo';
  }
  if (ups.length < 4) return none;
  const periods: number[] = [];
  const extents: number[] = [];
  for (let k = 1; k < ups.length; k++) {
    const seg = residual.slice(ups[k - 1], ups[k]);
    periods.push(track[ups[k]].t - track[ups[k - 1]].t);
    extents.push((Math.max(...seg) - Math.min(...seg)) / 2);
  }
  const p = mean(periods);
  const e = mean(extents);
  const rate = p ? 1 / p : 0;
  const regularity = Math.max(std(periods) / (p || 1), std(extents) / (e || 1));
  const present = periods.length >= 3 && e >= 15 && rate >= 3.5 && rate <= 8.5;
  const c2c = (xs: number[], m: number) => (xs.length > 1 ? mean(xs.slice(1).map((x, i) => Math.abs(x - xs[i]))) / (m || 1) : 0);
  return { present, rate, extent: e, regularity, cycles: periods.length, jitter: c2c(periods, p), shimmer: c2c(extents, e) };
}

export interface HoldMetrics {
  unclear: boolean;
  voicedSec: number;
  settleMs: number | null; // from onset until the pitch stays within ±25 ¢ for 150 ms
  scoop: number; // signed cents at the onset (first 60 ms)
  intonation: number; // mean signed cents of the sustained part (vibrato centre)
  stability: number; // std of the residual (straight tone wobble)
  drift: number; // ¢/s of the slow trend
  vibrato: Vibrato;
  bestStretchSec: number; // longest stretch with the trend inside ±25 ¢
  loudnessRangeDb: number; // max − min of the smoothed level over the sustained part
  maxTrendDev: number; // largest |trend| over the sustained part
  /** Time (s, from onset) the vibrato starts / stops, when it does. */
  vibratoOnSec: number | null;
  vibratoOffSec: number | null;
  /** Every straight → vibrato / vibrato → straight change (s from the onset). */
  switches: { at: number; to: 'vib' | 'straight' }[];
  /** Vibrato in the first and second half of the sustained part (consistency under a swell). */
  halves: [Vibrato, Vibrato] | null;
}

const SETTLE_TOL = 25;
const SETTLE_HOLD = 0.15;

export function holdMetrics(frames: SungFrame[], targetMidi: number): HoldMetrics {
  const run = longestVoiced(centsTrack(frames, targetMidi));
  const voicedSec = run.length ? run[run.length - 1].t - run[0].t : 0;
  const empty: HoldMetrics = {
    unclear: true,
    voicedSec,
    settleMs: null,
    scoop: 0,
    intonation: 0,
    stability: 0,
    drift: 0,
    vibrato: { present: false, rate: 0, extent: 0, regularity: 0, cycles: 0, jitter: 0, shimmer: 0 },
    switches: [],
    halves: null,
    bestStretchSec: 0,
    loudnessRangeDb: 0,
    maxTrendDev: 0,
    vibratoOnSec: null,
    vibratoOffSec: null,
  };
  if (voicedSec < 0.6) return empty;
  const t0 = run[0].t;
  const tr = trend(run, 0.4);
  // Settle: first index from which |trend| ≤ tol holds for SETTLE_HOLD.
  let settleIdx = -1;
  for (let i = 0; i < run.length; i++) {
    let j = i;
    while (j < run.length && Math.abs(tr[j]) <= SETTLE_TOL) j++;
    if (j > i && run[j - 1].t - run[i].t >= SETTLE_HOLD) {
      settleIdx = i;
      break;
    }
    i = j;
  }
  const startOnset = run.filter((p) => p.t - t0 <= 0.06).map((p) => p.c);
  const scoop = mean(startOnset);
  const sustainFrom = settleIdx >= 0 ? settleIdx : Math.floor(run.length * 0.2);
  const body = run.slice(sustainFrom);
  const bodyTr = tr.slice(sustainFrom);
  const residual = body.map((p, i) => p.c - bodyTr[i]);
  const vib = vibratoOf(body, residual);
  const stability = std(residual);
  const intonation = mean(body.map((p) => p.c));
  const drift = slope(
    body.map((p) => p.t),
    bodyTr,
  );
  // Longest stretch with the trend in tune.
  let best = 0;
  let from = -1;
  for (let i = 0; i < run.length; i++) {
    if (Math.abs(tr[i]) <= SETTLE_TOL) {
      if (from < 0) from = i;
      best = Math.max(best, run[i].t - run[from].t);
    } else from = -1;
  }
  // Loudness range (dB of a 0.3 s moving RMS).
  const db = body.map((p) => 20 * Math.log10(Math.max(1e-4, p.rms)));
  const dbS = trend(
    body.map((p, i) => ({ t: p.t, c: db[i], rms: 0 })),
    0.3,
  );
  const loudnessRangeDb = dbS.length ? Math.max(...dbS) - Math.min(...dbS) : 0;
  const maxTrendDev = bodyTr.length ? Math.max(...bodyTr.map(Math.abs)) : 0;
  // Vibrato on / off: a sliding 0.45 s window of the residual's half peak-to-peak.
  let vibratoOnSec: number | null = null;
  let vibratoOffSec: number | null = null;
  const fullRes = run.map((p, i) => p.c - tr[i]);
  let wasOn = false;
  const switches: HoldMetrics['switches'] = [];
  let lastSwitch = -1;
  for (let i = 0; i < run.length; i++) {
    const w = fullRes.filter((_, k) => run[k].t >= run[i].t - 0.45 && run[k].t <= run[i].t);
    const on = w.length > 5 && (Math.max(...w) - Math.min(...w)) / 2 >= 15;
    const at = run[i].t - t0 - 0.2;
    if (on && !wasOn && vibratoOnSec === null && run[i].t - t0 > 0.45) vibratoOnSec = at;
    if (!on && wasOn && vibratoOnSec !== null && vibratoOffSec === null) vibratoOffSec = at;
    if (on !== wasOn && run[i].t - t0 > 0.45 && at - lastSwitch > 0.4) {
      switches.push({ at, to: on ? 'vib' : 'straight' });
      lastSwitch = at;
    }
    wasOn = on;
  }
  const half = Math.floor(body.length / 2);
  const halves: HoldMetrics['halves'] = body.length > 40 ? [vibratoOf(body.slice(0, half), residual.slice(0, half)), vibratoOf(body.slice(half), residual.slice(half))] : null;
  return {
    unclear: false,
    voicedSec,
    settleMs: settleIdx >= 0 ? Math.round((run[settleIdx].t - t0) * 1000) : null,
    scoop,
    intonation,
    stability,
    drift,
    vibrato: vib,
    bestStretchSec: best,
    loudnessRangeDb,
    maxTrendDev,
    vibratoOnSec,
    vibratoOffSec,
    switches,
    halves,
  };
}

/** Is there vibrato in this stretch of a take (≥ 2 cycles, ≥ 15 ¢)? Used per note in phrases. */
export function hasVibrato(frames: SungFrame[], targetMidi: number): boolean {
  const run = longestVoiced(centsTrack(frames, targetMidi));
  if (run.length < 15) return false;
  const tr = trend(run, 0.4);
  const res = run.map((p, i) => p.c - tr[i]);
  const v = vibratoOf(run, res);
  return v.cycles >= 2 && v.extent >= 15 && v.rate >= 3.5 && v.rate <= 8.5;
}

// ------------------------------------------------------------------ glide metrics

export interface GlideMetrics {
  unclear: boolean;
  /** Share of frame-to-frame moves that jump more than 70 ¢ (steps instead of a slide). */
  jumpiness: number;
  /** Share of moves in the main direction (1 = never turns back). */
  monotonic: number;
  /** Cents error of the landing (median of the last 0.3 s) against the end note. */
  landing: number;
}

export function glideMetrics(frames: SungFrame[], fromMidi: number, toMidi: number): GlideMetrics {
  const ms = frames.filter((f) => voiced(f)).map((f) => ({ t: f.t, m: hzToMidi(f.hz!) }));
  if (ms.length < 15) return { unclear: true, jumpiness: 1, monotonic: 0, landing: 0 };
  // Fold the octave so the start sits near fromMidi.
  const k = Math.round((fromMidi - ms[0].m) / 12) * 12;
  const m = ms.map((p) => ({ t: p.t, m: p.m + k }));
  const dir = Math.sign(toMidi - fromMidi) || 1;
  let jumps = 0;
  let along = 0;
  let moves = 0;
  for (let i = 1; i < m.length; i++) {
    const d = (m[i].m - m[i - 1].m) * 100;
    if (Math.abs(d) < 2) continue;
    moves++;
    if (Math.abs(d) > 70) jumps++;
    if (Math.sign(d) === dir) along++;
  }
  const tEnd = m[m.length - 1].t;
  const tail = m.filter((p) => p.t >= tEnd - 0.3).map((p) => p.m).sort((a, b) => a - b);
  const landing = (tail[tail.length >> 1] - toMidi) * 100;
  return { unclear: false, jumpiness: moves ? jumps / moves : 0, monotonic: moves ? along / moves : 1, landing };
}

// ------------------------------------------------------------------ melody metrics

export interface MelodyNote {
  target: number;
  cents: number | null; // signed, octave-folded; null = missed
  settleMs: number | null;
  overshoot: number; // cents beyond the target in the direction of travel, first 200 ms
  start: number | null;
  /** The right note name in the wrong octave (against the octave the rest of the item was sung in): not a hit. */
  octave?: boolean;
  /** With a grid (SPEC-SUNG-TIME §13.2): the onset against its written place (ms, + late / − early); null = not heard. */
  onsetMs?: number | null;
  /** SPEC-VOICE-2 §4.5.6: the sung pitch (fractional MIDI, the segment's or the window's median), for the signed octave. */
  sung?: number;
  /** The note counted as right (the hits of the take). */
  ok?: boolean;
}

/** A Voice-course take's grid on the frames' clock (SPEC-SUNG-TIME §12.3): beat 1 at `zero`, the written onsets. */
export type MelodyGrid = SungGrid & { frameShift?: number };

export interface MelodyMetrics {
  unclear: boolean;
  notes: MelodyNote[];
  hit: number; // share of notes inside the pass band (passCents: ±65 ¢ below 1300, ±60 ¢ from 1300)
  intonation: number; // mean |cents| of the hit notes
  transitionMs: number; // mean settle time from the start of each note (after the first)
  overshoot: number; // mean overshoot (cents)
  legato: number; // share of joins without a voice break (< 80 ms gap)
  timingMs: number | null; // mean |onset error| against an even grid (when a beat is given)
  octaveOff: number; // notes sung in the wrong octave (never hits)
}

const fold = (c: number) => ((((c + 600) % 1200) + 1200) % 1200) - 600;

/**
 * Owner 2026-11-13: "it stops me on an eighth of a tone — the most important part is timing". Up to the middle
 * of the course a melody is graded on the right notes and on landing with the pulse; intonation and smooth joins
 * are shown and taught, with gentler bands, and weigh less. Harder items keep the strict bands.
 */
export const LENIENT_BELOW = 1300;
/** Owner 2026-11-15: one pass band for every sung note — ±65 ¢ below 1300 (lenient), ±60 ¢ from 1300 up. */
export const PASS_CENTS = { lenient: 65, strict: 60 } as const;
/** The pass band (± cents) of a sung note in an item of this rating (no rating = the lenient middle, 1200). */
export function passCents(difficulty?: number): number {
  return (difficulty ?? 1200) < LENIENT_BELOW ? PASS_CENTS.lenient : PASS_CENTS.strict;
}

/** Settle time (first 80 ms run within 35 ¢) and overshoot (first 200 ms, in the direction of travel) of a segment. */
function settleOvershoot(frames: SungFrame[], seg: { start: number; end: number }, targets: number[], i: number): { settle: number | null; overshoot: number } {
  const inSeg = frames.filter((f) => voiced(f) && f.t >= seg.start && f.t <= seg.end).map((f) => ({ t: f.t, c: fold((hzToMidi(f.hz!) - targets[i]) * 100) }));
  let settle: number | null = null;
  for (let a = 0; a < inSeg.length; a++) {
    let b = a;
    while (b < inSeg.length && Math.abs(inSeg[b].c) <= 35) b++;
    if (b > a && inSeg[b - 1].t - inSeg[a].t >= 0.08) {
      settle = Math.round((inSeg[a].t - seg.start) * 1000);
      break;
    }
    a = b;
  }
  const dir = i > 0 ? Math.sign(targets[i] - targets[i - 1]) : 0;
  const early = inSeg.filter((p) => p.t - seg.start <= 0.2).map((p) => p.c * dir);
  return { settle, overshoot: dir && early.length ? Math.max(0, Math.max(...early)) : 0 };
}

/**
 * `grid` (SPEC-SUNG-TIME §12.3, §13.2, §16.3): which note was heard (hit), its cents and its onset come from the window
 * engine; legato, settling, overshoot stay measured on the segments. Timing is measured only where it already was
 * (a beat or written onsets given). Without a grid: exactly as before.
 */
export function melodyMetrics(frames: SungFrame[], targets: number[], beatSec?: number, onsets?: number[], hitCents: number = PASS_CENTS.strict, grid?: MelodyGrid | null): MelodyMetrics {
  const segs = segmentNotes(frames);
  const empty: MelodyMetrics = { unclear: true, notes: targets.map((t) => ({ target: t, cents: null, settleMs: null, overshoot: 0, start: null })), hit: 0, intonation: 0, transitionMs: 0, overshoot: 0, legato: 0, timingMs: null, octaveOff: 0 };
  if (!segs.length) return empty;
  // In-order alignment: each target takes the next segment within ±150 ¢ (pitch-class), skipping extras.
  const notes: MelodyNote[] = [];
  let j = 0;
  const matched: { i: number; seg: (typeof segs)[number] }[] = [];
  for (let i = 0; i < targets.length; i++) {
    let found = -1;
    for (let k = j; k < Math.min(segs.length, j + 3); k++) {
      const d = Math.abs(fold((segs[k].midi - targets[i]) * 100));
      if (d <= 150) {
        // Leave the segment to the next target when it is clearly that note (this one was skipped).
        const dn = i + 1 < targets.length ? Math.abs(fold((segs[k].midi - targets[i + 1]) * 100)) : Infinity;
        if (dn + 30 < d) break;
        found = k;
        break;
      }
    }
    if (found < 0) {
      notes.push({ target: targets[i], cents: null, settleMs: null, overshoot: 0, start: null });
      continue;
    }
    const seg = segs[found];
    j = found + 1;
    matched.push({ i, seg });
    const { settle, overshoot } = settleOvershoot(frames, seg, targets, i);
    notes.push({ target: targets[i], cents: fold((seg.midi - targets[i]) * 100), settleMs: settle, overshoot, start: seg.start, sung: seg.midi });
  }
  // Octave-aware: the whole item may sit an octave (or more) away from the written one — a low voice singing a
  // treble line — but every note must keep that octave. A note that jumps an octave against the rest is wrong.
  const shift = itemOctave(matched.map((m) => octaveOffset(m.seg.midi, targets[m.i])));
  let octaveOff = 0;
  for (const m of matched)
    if (octaveOffset(m.seg.midi, targets[m.i]) !== shift) {
      notes[m.i] = { ...notes[m.i], octave: true };
      octaveOff++;
    }
  const hits = notes.filter((n) => n.cents !== null && !n.octave && Math.abs(n.cents) <= hitCents);
  const later = notes.slice(1).filter((n) => n.settleMs !== null);
  let joins = 0;
  let smooth = 0;
  for (let k = 1; k < matched.length; k++) {
    if (matched[k].i !== matched[k - 1].i + 1) continue;
    joins++;
    if (matched[k].seg.start - matched[k - 1].seg.end < 0.08) smooth++;
  }
  if (grid) {
    // The window engine decides which notes were heard and when (strict octave, the Voice band); a shared segment
    // gives its settle and overshoot to the window it starts in only.
    const w = gradeSungWindows(frames, targets, grid, hitCents, { frameShift: grid.frameShift });
    if (w.unclear) return empty;
    const wins = noteWindows(grid, targets.length);
    const sh = grid.frameShift ?? ANALYSIS_HALF_SEC;
    const shaped: (MelodyNote & { measured: boolean })[] = targets.map((t, i) => {
      const wn = w.notes[i];
      if (wn.status === 'missed' || wn.cents === null) return { target: t, cents: null, settleMs: null, overshoot: 0, start: null, onsetMs: null, measured: false };
      const [a, b] = wins[i];
      const seg = segs.find((s) => s.start - sh >= a && s.start - sh < b);
      const so = seg ? settleOvershoot(frames, seg, targets, i) : null;
      return {
        target: t,
        cents: fold(wn.cents),
        settleMs: so ? so.settle : null,
        overshoot: so ? so.overshoot : 0,
        start: wn.onset,
        onsetMs: wn.onset === null ? null : Math.round((wn.onset - a) * 1000),
        ...(wn.midi !== null ? { sung: wn.midi } : {}),
        ...(wn.octave ? { octave: true } : {}),
        measured: !!so,
      };
    });
    const wHits = shaped.filter((_, i) => w.notes[i].status === 'ok');
    const heard = shaped.map((n, i) => ({ n, i })).filter((x) => x.n.start !== null);
    let wTiming: number | null = null;
    if ((onsets || beatSec) && heard.length >= 2) {
      const t0 = heard[0].n.start! - grid.onsets[heard[0].i];
      wTiming = Math.round(mean(heard.slice(1).map((x) => Math.abs(x.n.start! - (t0 + grid.onsets[x.i])) * 1000)));
    }
    return {
      unclear: false,
      notes: shaped.map(({ measured: _m, ...n }, i) => (w.notes[i].status === 'ok' ? { ...n, ok: true } : n)),
      hit: wHits.length / targets.length,
      intonation: mean(wHits.map((n) => Math.abs(n.cents!))),
      transitionMs: Math.round(mean(shaped.slice(1).filter((n) => n.settleMs !== null).map((n) => n.settleMs!))),
      overshoot: mean(shaped.slice(1).filter((n) => n.measured).map((n) => n.overshoot)),
      legato: joins ? smooth / joins : 0,
      timingMs: wTiming,
      octaveOff: shaped.filter((n) => n.octave).length,
    };
  }
  for (const n of hits) n.ok = true;
  let timingMs: number | null = null;
  if (onsets && matched.length >= 2) {
    // Written rhythm (sight-singing): every onset against the score, aligned on the first sung note.
    const t0 = matched[0].seg.start - onsets[matched[0].i];
    timingMs = Math.round(mean(matched.slice(1).map((m) => Math.abs(m.seg.start - (t0 + onsets[m.i])) * 1000)));
  } else if (beatSec && matched.length >= 2) {
    const t0 = matched[0].seg.start - matched[0].i * beatSec;
    timingMs = Math.round(mean(matched.slice(1).map((m) => Math.abs(m.seg.start - (t0 + m.i * beatSec)) * 1000)));
  }
  return {
    unclear: false,
    notes,
    hit: hits.length / targets.length,
    intonation: mean(hits.map((n) => Math.abs(n.cents!))),
    transitionMs: Math.round(mean(later.map((n) => n.settleMs!))),
    overshoot: mean(notes.slice(1).filter((n) => n.cents !== null).map((n) => n.overshoot)),
    legato: joins ? smooth / joins : 0,
    timingMs,
    octaveOff,
  };
}

// ------------------------------------------------------------------ bands and scores

/** Lower is better: [excellent, good, fair] thresholds → score 1 … 0 (piecewise linear). */
export function bandScore(value: number, [exc, good, fair]: [number, number, number]): number {
  const v = Math.abs(value);
  if (v <= exc) return 1;
  if (v <= good) return 1 - (0.2 * (v - exc)) / (good - exc);
  if (v <= fair) return 0.8 - (0.3 * (v - good)) / (fair - good);
  return Math.max(0, 0.5 - (0.5 * (v - fair)) / fair);
}

/** Higher is better (e.g. duration reached vs. goal). */
export const reachScore = (value: number, goal: number) => Math.max(0, Math.min(1, value / goal));

export const BANDS = {
  settleMs: [150, 300, 600] as [number, number, number],
  intonation: [10, 20, 35] as [number, number, number],
  stability: [6, 12, 20] as [number, number, number],
  drift: [3, 6, 10] as [number, number, number],
  vibratoRegularity: [0.1, 0.2, 0.35] as [number, number, number],
  vibratoCue: [0.3, 0.6, 1.0] as [number, number, number],
  landing: [15, 30, 50] as [number, number, number],
  transitionMs: [120, 220, 400] as [number, number, number],
  overshoot: [15, 35, 60] as [number, number, number],
  timingMs: [40, 60, 110] as [number, number, number],
  /** Cycle-to-cycle (research: trained operatic rate CV ≈ 10 %; jitter falls with training). */
  vibratoJitter: [0.05, 0.1, 0.18] as [number, number, number],
  vibratoShimmer: [0.1, 0.2, 0.35] as [number, number, number],
};

/** Width targets for the narrow / wide drills (± cents). */
export const WIDTH_BAND: Record<'narrow' | 'wide', [number, number]> = { narrow: [18, 35], wide: [55, 95] };

export type VibratoStyle = 'pop' | 'classical';
export const EXTENT_BAND: Record<VibratoStyle, [number, number]> = { pop: [20, 50], classical: [40, 100] };

/** Distance outside an ideal [lo, hi] band, scored with a fair margin. */
export function inBandScore(v: number, [lo, hi]: [number, number], margin: number): number {
  const d = v < lo ? lo - v : v > hi ? v - hi : 0;
  return bandScore(d, [0, margin / 2, margin]);
}

export type MetricKey =
  | 'settle'
  | 'intonation'
  | 'stability'
  | 'drift'
  | 'duration'
  | 'vibratoRate'
  | 'vibratoExtent'
  | 'vibratoRegularity'
  | 'vibratoCue'
  | 'straight'
  | 'dynamics'
  | 'smoothness'
  | 'landing'
  | 'hit'
  | 'transition'
  | 'overshoot'
  | 'legato'
  | 'timing'
  | 'scoop'
  | 'vibratoJitter'
  | 'vibratoShimmer'
  | 'vibratoPlacement'
  | 'vibratoConsistency'
  | 'references'
  | 'ornament'
  | 'ornamentSpeed'
  | 'curve'
  // VOICE_CURRICULUM families (voiceTime / voiceSongs / vocalMore)
  | 'onset'
  | 'spread'
  | 'coverage'
  | 'swing'
  | 'lateness'
  | 'entry'
  | 'reentry'
  | 'target'
  | 'phrases'
  | 'breath'
  | 'tuneDrift'
  | 'noteError'
  | 'chorus'
  | 'moved'
  | 'kept'
  | 'guide'
  | 'landingTones'
  | 'approach'
  | 'accent'
  | 'arc'
  | 'break'
  | 'shape'
  | 'steady'
  | 'tensions'
  // VOICE_CURRICULUM P2 (voiceP2.ts)
  | 'develop'
  | 'added'
  | 'follow'
  | 'falls'
  | 'motif'
  | 'lift'
  // AUDIT-7 #8: improvising inside a scale (the pentatonic)
  | 'inScale'
  // MEASUREMENT-AUDIT G15: the brightness change within one held note (soft information, never scored)
  | 'brightness';

export interface MetricScore {
  key: MetricKey;
  value: number; // raw value in its unit
  unit: '¢' | 'ms' | 's' | 'Hz' | '%' | 'dB' | '¢/s';
  score: number; // 0..1
  weight: number;
}

// ------------------------------------------------------------------ the ladder (P.2)

export type VocalKind = 'hold' | 'straight' | 'vibrato-delayed' | 'vibrato-onoff' | 'vibrato-steady' | 'range' | 'messa' | 'glide' | 'melody' | 'leap' | 'rhythmic' | 'staccato' | 'scale' | 'vibrato-rate' | 'vibrato-width' | 'vibrato-alternate' | 'vibrato-notes' | 'vibrato-register' | 'vibrato-messa' | 'harmony-hold' | 'harmony-line' | 'sight' | 'ornament' | 'dynamic' | TimedKind | MoreKind;

/** VOICE_CURRICULUM: kinds sung against a clock (clicks or the band) — run by the timed session (VoiceTimed.tsx). */
export type TimedKind = 'time' | 'song' | 'scat';
/** VOICE_CURRICULUM: further held / phrase kinds of the new families (graded in vocalMore.ts). */
export type MoreKind = 'breath-hold' | 'breath-phrase' | 'breath-plan' | 'fine-tune' | 'drift-phrase' | 'siren' | 'terraced-scale' | 'edge' | 'terraced' | 'accents' | 'arc' | 'vibrato-jazz' | 'vibrato-widen' | 'inflect' | 'micro';
export const TIMED_KINDS: VocalKind[] = ['time', 'song', 'scat'];

/** Time feel items (F7, scat L1): where the singer's "dah"s go against clicks. */
export interface TimeSpec {
  bpm: number;
  meter: number;
  /** Bars after the count-in. */
  bars: number;
  /** Target onsets, in beats from the first beat after the count-in. */
  hits: number[];
  feel: 'on' | 'entry' | 'anticipate' | 'swing' | 'behind' | 'back' | 'clock' | 'call';
  /** Clicks only on these beats of each bar (0-based); default every beat. */
  clickOn?: number[];
  /** Beats [from, to) without clicks (the inner clock). */
  silent?: [number, number];
  /** Back-phrasing: the written onsets (beats) and the beat of the target note to catch. */
  written?: number[];
  target?: number;
  /** Call and response: the app's call (beats) is played first, the singer copies it `answerAt` beats later. */
  call?: number[];
  answerAt?: number;
  /** SPEC-VOICE-2 §4.7.2: the call's written lengths (beats), so a tie sounds as one long note and a rest as silence. */
  callDurs?: number[];
  /** SPEC-VOICE-2 §4.6: spoken on "dah" (no pitch asked); the onset is the level's rise either way. */
  spoken?: boolean;
  /** SPEC-VOICE-2 §4.7.2 (2412): the one-bar call is drawn every session (`sessionEchoItem`), quarters and halves. */
  echoGen?: 1;
  /** What to sing, when the feel's own instruction is not enough (odd-meter scat syllables, 3 against 2). */
  say?: { en: string; he: string };
}
/** Band songs (F13, F14, F2 unaccompanied): a song of src/content/voiceSongs.ts or the songbook, phrase by phrase. */
export interface SongSpec {
  id: string;
  /** Phrase indices [from, to] (default: the whole song). */
  phrases?: [number, number];
  /** false = unaccompanied: only a count-in and the key. */
  band: boolean;
  /** Time graded (onsets of clear notes). */
  rhythm: boolean;
  /** Every phrase at or above this (the pass rule). */
  need: number;
  bpm?: number;
  /** Pitch tolerance (cents); default = the item's pass band (passCents: 65 below 1300, 60 from 1300). */
  tol?: number;
  /** Chorus at least 3 dB louder than the verse. */
  chorus?: boolean;
  /** Unaccompanied rules: drift and the median note error (cents). */
  drift?: { max: number; median: number };
  /** Laid back: the mean 40–120 ms late, spread ≤ 40 ms (8 or more onsets). */
  feel?: 'behind';
  /** Interpreted: keep the long notes, move at least 30 % of the onsets. */
  interpret?: boolean;
  /** One pass, no loops (the recital card). */
  recital?: boolean;
  /** Ballad / bossa: steady long notes (no wobble), and no vibrato when `straight`. */
  longNotes?: 'steady' | 'straight';
  /** VOICE_CURRICULUM P2. Sight-reading over the band (F9 L8 'band') or from a jazz lead sheet with chord symbols (F9 L9 'lead'): the staff instead of the note roll, no melody guide. */
  read?: 'band' | 'lead';
  /** F15 L3: embellish the head — keep the long notes, add neighbours and approaches (≥ 20 % more notes). */
  embellish?: boolean;
  /** AUDIT-DEPTH-3 C2: the head embellished as written (voiceSongs.ts embellishPlan) — chromatic approaches or enclosures into each bar. */
  written?: 'approach' | 'enclose';
  /** F15 L7: bebop syllable phrasing — swung eighths and the off-beats accented. */
  bop?: boolean;
  /** F14 L9: from this phrase on, the head is interpreted (the earlier phrases as written). */
  interpretFrom?: number;
  /** F14 L6: colla voce — no clock; the band follows the singer's notes (chords change when the bar's first note is sung). */
  rubato?: boolean;
  /** F14 L10: a fall-off at the end of every sung phrase (2 of 3 or more). */
  falls?: boolean;
  /** F13 L8: the singer's own recording (loaded on the device, its melody extracted). */
  mine?: boolean;
  /**
   * F14 L6 / L9 (P3): the phrases before this index are sung colla voce (the band follows the singer, its groove
   * stretched to the singer's pace); then the band counts one bar and the rest is sung in time — the singer must be
   * back on the bar (within one beat).
   */
  freeUntil?: number;
  /**
   * With `freeUntil`: a free section in the middle of the song (free – tempo – free – tempo). The phrases from `from`
   * up to `until` (exclusive; none = to the end) are colla voce again — the band holds the chord and follows — and at
   * `until` it counts one bar back into tempo, with the same one-beat re-entry check as the first return.
   */
  freeAgain?: { from: number; until?: number };
}
/** F10 L1 / L3 / L5 and F13 L1 (P3): ear items sung back — an echo, an interval from a given note, the bar not played. */
export interface EarSpec {
  mode: 'echo' | 'interval' | 'audiate';
  /** Audiation: the bars played first (semitones from the same base as `steps`) and their lengths (s); `steps` is the bar never played. */
  lead?: number[];
  leadSecs?: number[];
  /** F13 L1: the songbook song whose first phrase is echoed (its title on the screen). */
  song?: string;
}
/** Scat (F15): improvised or chosen notes over the band, graded on pitch, rhythm and landing — never the syllables. */
export interface ScatSpec {
  mode: 'guide' | 'landing' | 'approach' | 'tensions' | 'motif' | 'trade' | 'scale';
  /** AUDIT-7 #8 'scale': improvise only with these notes (semitones above the tonic, e.g. the major pentatonic 0 2 4 7 9). */
  scale?: number[];
  /** F15 L2 motif: the given cell [beat, semitones from the tonic, beats], played in the first two bars; the singer develops it after. */
  cell?: [number, number, number][];
  /** F15 L10 trading: bars per turn (2 or 4); the app takes the first turn. */
  turn?: number;
  chart: string;
  /** AUDIT-7 #8: pop and rock too (straight eighths: the timing grid has no swing). */
  style: 'swing' | 'bossa' | 'ballad' | 'pop' | 'rock';
  bpm: number;
  /** Times through the chart. */
  loops?: number;
}

export interface VocalItem {
  id: string;
  kind: VocalKind;
  level: number;
  /** Target notes as offsets from the range position (resolved by `resolveItem`). */
  seconds: number; // hold goal / capture length
  reference: 'during' | 'before'; // the reference keeps sounding, or only before the voice
  /** For melodies / leaps / rhythmic: semitone steps from the first note. */
  steps?: number[];
  /** Beats per minute and notes per beat for rhythmic items. */
  bpm?: number;
  perBeat?: number;
  /** Position inside the range, 0 = low … 1 = high (holds); a list for range items. */
  at?: number | number[];
  /** Cue for vibrato on / off (seconds from the voice onset). */
  cueOn?: number;
  cueOff?: number;
  /** Advanced vibrato: the target rate (Hz), the width (narrow / wide), the switch cues (s), the notes that carry vibrato. */
  vibRate?: number;
  vibWidth?: 'narrow' | 'wide';
  cues?: number[];
  vibNotes?: boolean[];
  noteSecs?: number[];
  /** Harmony singing: notes that keep sounding while the player sings (semitones from the sung note — or, for a line, from the line's base). */
  accompany?: number[];
  /** Harmony line: the melody the app plays (semitones from the same base as `steps`). */
  melody?: number[];
  /** Ornaments (spec V.2): which one, and the neighbour notes in semitones (upper ↑, lower ↓). */
  orn?: 'trill' | 'mordent' | 'lower-mordent' | 'turn' | 'grace';
  upper?: number;
  lower?: number;
  /** Dynamics (spec V.2): the loudness shape to follow on one held note. */
  curve?: 'cresc' | 'decresc' | 'swell';
  /** Sight-singing: the written length of each note, in beats (spec V.1). */
  durs?: number[];
  /** Sight-singing: the generator level (1–5) that writes this item a fresh melody every session. */
  sightGen?: number;
  /** SPEC-VOICE-2 §4.7.4: a harmony item on a line drawn every session (`harmonyLine`). */
  harmonyGen?: HarmonyGen;
  /** SPEC-VOICE-2 §4.5.6: the seed this session's copy was drawn with (`sessionEarItem`), written into its detail rows. */
  seed?: number;
  /** Agility (v-agility): a run, turn or melisma at a share of its full tempo (60 / 80 / 100 / 120 %). */
  run?: { pct: number; shape: 'run' | 'penta' | 'blues' | 'turn' | 'melisma' };
  /** Harmony line: a chord per sung note instead of a melody (semitones from the line's base). */
  chords?: number[][];
  /** Played once before the take (semitones from the sung note) — e.g. the whole diminished chord. */
  pre?: number[];
  /** Barry Harris instructions (spec T): what the sung note does to the diminished chord. */
  bh?: { mode: 'name' | 'degree' | 'free' | 'resolve' | 'six' | 'dim' | 'chromatic'; kind?: 'dom7' | 'm6' | 'maj6'; rootOffset?: number; degree?: number; dir?: 'up' | 'down'; dim?: number[] };
  /** Scales and modes: sing up in one scale and (optionally) down in another, from a named tonic. */
  scale?: ScaleSpec;
  /** VOICE_CURRICULUM families: a timed item, a band song, scat, or a further held / phrase item. */
  time?: TimeSpec;
  song?: SongSpec;
  scat?: ScatSpec;
  more?: MoreSpec;
  /** P3: an ear item (echo, interval from a given note, audiation) — a melody / leap graded as usual, played differently. */
  ear?: EarSpec;
  difficulty: number;
}

/** Options of the further kinds (vocalMore.ts). */
export interface MoreSpec {
  /** Breath plan: breathe after these notes (0-based) and nowhere else. */
  breathAfter?: number[];
  /** Only the final share of the hold is graded double (breath-hold). */
  finalShare?: number;
  /** Loudness: per-note targets (0 = soft … 2 = loud) for terraced / arc; accented notes for accents. */
  levels?: number[];
  accents?: boolean[];
  /** Chord tone / tension asked for (its name: "3", "7", "9", "♯11" …). */
  tone?: string;
  /** Inflection shape. */
  shape?: 'scoop' | 'fall' | 'bend' | 'ghost';
  /** Range edge: semitones above the top of the range. */
  above?: number;
  /** Repetitions of a figure at rising loudness (terraced scale). */
  reps?: number;
  /** A harmony hold sung with no vibrato at all (close harmony, F5 L7). */
  straight?: boolean;
  /** Sight-singing in this clef (F9 L6, low voices). */
  clef?: 'bass';
  /** STAGE C (voiceTop.ts): a key-relative item — each session sets `key` (the first note's pitch class), all 12 in turn. */
  key12?: boolean;
  key?: number;
  /** STAGE C one part from the score: the other parts the app plays during the take (semitones from the steps' base, beats). */
  parts?: { steps: number[]; durs: number[] }[];
}

export { MODE_STEPS, type ModeId } from './modes';

export interface ScaleSpec {
  /** Named tonic (letter name, e.g. "G", "Bb"); moved to the nearest tonic that fits when it cannot. */
  tonic: string;
  up: ModeId;
  down?: ModeId;
  /** Only the first n notes (a pentachord at the start), up and back. */
  notes?: number;
  /** What the player hears first: the whole figure (echo) or only the tonic (told). */
  hear: 'figure' | 'tonic';
}

/** Steps (from the tonic) of a scale figure: up in one scale, then down in the other. */
export function scaleSteps(sc: ScaleSpec): number[] {
  const up = MODE_STEPS[sc.up].slice(0, sc.notes ?? undefined);
  if (!sc.down) return up;
  const top = up[up.length - 1];
  const downScale = sc.notes ? MODE_STEPS[sc.down].slice(0, sc.notes) : MODE_STEPS[sc.down];
  // Down from the top note: the other scale's notes below it, in reverse.
  const below = downScale.filter((x) => x < top).reverse();
  return [...up, ...below];
}

export interface VocalLevel {
  level: number;
  kind: VocalKind[];
  items: VocalItem[];
  /** Score needed (0..1, mean of the items) to pass the level. */
  pass: number;
}

function L(level: number, pass: number, items: Omit<VocalItem, 'id' | 'level'>[]): VocalLevel {
  return { level, pass, kind: [...new Set(items.map((i) => i.kind))], items: items.map((it, i) => ({ ...it, id: `v${level}-${i + 1}`, level })) };
}

export const VOCAL_LEVELS: VocalLevel[] = [
  L(1, 0.6, [
    { kind: 'hold', seconds: 3, reference: 'during', at: 0.45, difficulty: 850 },
    { kind: 'hold', seconds: 5, reference: 'during', at: 0.55, difficulty: 900 },
    { kind: 'hold', seconds: 8, reference: 'during', at: 0.5, difficulty: 950 },
    { kind: 'hold', seconds: 5, reference: 'before', at: 0.4, difficulty: 1000 },
  ]),
  L(2, 0.62, [
    { kind: 'straight', seconds: 4, reference: 'before', at: 0.5, difficulty: 1000 },
    { kind: 'straight', seconds: 6, reference: 'before', at: 0.35, difficulty: 1050 },
    { kind: 'straight', seconds: 8, reference: 'before', at: 0.6, difficulty: 1100 },
    { kind: 'staccato', seconds: 4, reference: 'before', at: 0.5, steps: [0, 0, 0, 0], bpm: 80, perBeat: 1, difficulty: 1000 },
  ]),
  L(3, 0.6, [
    { kind: 'vibrato-delayed', seconds: 6, reference: 'before', at: 0.5, cueOn: 2, difficulty: 1100 },
    { kind: 'vibrato-steady', seconds: 6, reference: 'before', at: 0.45, difficulty: 1150 },
    { kind: 'vibrato-onoff', seconds: 8, reference: 'before', at: 0.55, cueOn: 2, cueOff: 5, difficulty: 1200 },
  ]),
  L(4, 0.6, [{ kind: 'range', seconds: 3, reference: 'before', at: [0, 0.25, 0.5, 0.75, 1], difficulty: 1150 }]),
  L(5, 0.6, [
    { kind: 'messa', seconds: 6, reference: 'before', at: 0.5, difficulty: 1200 },
    { kind: 'messa', seconds: 8, reference: 'before', at: 0.4, difficulty: 1250 },
  ]),
  L(6, 0.6, [
    { kind: 'glide', seconds: 3, reference: 'before', at: 0.3, steps: [0, 5], difficulty: 1050 },
    { kind: 'glide', seconds: 3, reference: 'before', at: 0.7, steps: [0, -7], difficulty: 1100 },
    { kind: 'glide', seconds: 4, reference: 'before', at: 0.2, steps: [0, 12], difficulty: 1200 },
  ]),
  L(7, 0.62, [
    { kind: 'melody', seconds: 5, reference: 'before', at: 0.3, steps: [0, 2, 4], difficulty: 1050 },
    { kind: 'melody', seconds: 6, reference: 'before', at: 0.3, steps: [0, 2, 4, 5, 4], difficulty: 1100 },
    { kind: 'melody', seconds: 7, reference: 'before', at: 0.4, steps: [0, -1, -3, -1, 0, 2], difficulty: 1150 },
  ]),
  L(8, 0.6, [
    { kind: 'leap', seconds: 5, reference: 'before', at: 0.3, steps: [0, 4, 0, 3], difficulty: 1150 },
    { kind: 'leap', seconds: 5, reference: 'before', at: 0.25, steps: [0, 7, 4, 0], difficulty: 1250 },
    { kind: 'leap', seconds: 6, reference: 'before', at: 0.2, steps: [0, 9, 7, 12], difficulty: 1350 },
  ]),
  L(9, 0.58, [
    { kind: 'rhythmic', seconds: 6, reference: 'before', at: 0.35, steps: [0, 2, 4, 2, 0], bpm: 80, perBeat: 1, difficulty: 1150 },
    { kind: 'rhythmic', seconds: 6, reference: 'before', at: 0.35, steps: [0, 2, 4, 5, 7, 5, 4, 2], bpm: 80, perBeat: 2, difficulty: 1250 },
    { kind: 'rhythmic', seconds: 6, reference: 'before', at: 0.4, steps: [0, 2, 4, 2, 4, 5, 4, 2, 0], bpm: 72, perBeat: 3, difficulty: 1350 },
    { kind: 'rhythmic', seconds: 6, reference: 'before', at: 0.4, steps: [0, 2, 4, 5, 7, 5, 4, 2, 0, 2, 4, 2], bpm: 66, perBeat: 4, difficulty: 1450 },
  ]),
];

const SC = (tonic: string, up: ModeId, down: ModeId | undefined, hear: ScaleSpec['hear'], difficulty: number, notes?: number): Omit<VocalItem, 'id' | 'level'> => ({
  kind: 'scale',
  seconds: 8,
  reference: 'before',
  scale: { tonic, up, down, hear, notes },
  difficulty,
});

/** Scales and modes (product owner, 2026-11-05): from Ionian up to mixed modes like up in Mixolydian, down in Superlocrian. */
export const MODE_LEVELS: VocalLevel[] = [
  L(1, 0.6, [SC('C', 'ionian', undefined, 'figure', 900, 5), SC('F', 'ionian', 'ionian', 'figure', 950, 5), SC('D', 'ionian', undefined, 'figure', 1000)]),
  L(2, 0.6, [SC('G', 'ionian', 'ionian', 'figure', 1000), SC('A', 'aeolian', undefined, 'figure', 1050), SC('C', 'major-pentatonic', 'major-pentatonic', 'tonic', 1050)]),
  L(3, 0.6, [SC('D', 'dorian', 'dorian', 'figure', 1100), SC('G', 'mixolydian', 'mixolydian', 'tonic', 1150), SC('A', 'minor-pentatonic', 'minor-pentatonic', 'tonic', 1100)]),
  L(4, 0.6, [SC('F', 'lydian', 'lydian', 'tonic', 1200), SC('E', 'phrygian', 'phrygian', 'tonic', 1250), SC('C', 'blues', undefined, 'tonic', 1200), SC('G', 'major-blues', 'major-blues', 'tonic', 1200)]),
  L(5, 0.58, [SC('A', 'harmonic-minor', 'harmonic-minor', 'tonic', 1250), SC('C', 'melodic-minor', 'melodic-minor', 'tonic', 1300), SC('B', 'locrian', 'locrian', 'tonic', 1350), SC('E', 'phrygian-dominant', 'phrygian-dominant', 'tonic', 1350)]),
  L(6, 0.56, [SC('F', 'lydian-dominant', undefined, 'tonic', 1350), SC('C', 'whole-tone', undefined, 'tonic', 1400), SC('G', 'altered', undefined, 'tonic', 1450), SC('D', 'diminished', undefined, 'tonic', 1450), SC('G', 'bebop-dominant', 'bebop-dominant', 'tonic', 1450), SC('E', 'double-harmonic', undefined, 'tonic', 1450)]),
  L(7, 0.56, [SC('C', 'ionian', 'aeolian', 'tonic', 1350), SC('D', 'dorian', 'mixolydian', 'tonic', 1400), SC('F', 'lydian', 'ionian', 'tonic', 1400)]),
  L(8, 0.54, [SC('G', 'mixolydian', 'altered', 'tonic', 1550), SC('Bb', 'lydian-dominant', 'altered', 'tonic', 1600), SC('A', 'harmonic-minor', 'phrygian', 'tonic', 1550), SC('E', 'diminished', 'whole-tone', 'tonic', 1650), SC('C', 'lydian-augmented', 'altered', 'tonic', 1650), SC('A', 'hungarian-minor', 'hungarian-minor', 'tonic', 1600)]),
].map((lv) => ({ ...lv, items: lv.items.map((it) => ({ ...it, id: it.id.replace(/^v/, 'm') })) }));

const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function tonicPc(name: string): number {
  const base = LETTER_PC[name[0]];
  const acc = name.slice(1) === 'b' ? -1 : name.slice(1) === '#' ? 1 : 0;
  return (((base + acc) % 12) + 12) % 12;
}
const PC_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Tonic MIDI for a scale item: the named tonic when the figure fits, else the nearest tonic that does. */
export function scaleTonic(sc: ScaleSpec, range: VoiceRange): { midi: number; name: string } | null {
  const steps = scaleSteps(sc);
  const lo = Math.min(...steps);
  const hi = Math.max(...steps);
  const minT = range.low - lo;
  const maxT = range.high - hi;
  if (minT > maxT) return null;
  const want = tonicPc(sc.tonic);
  const centre = (minT + maxT) / 2;
  let best: number | null = null;
  for (let m = minT; m <= maxT; m++) if (((m % 12) + 12) % 12 === want && (best === null || Math.abs(m - centre) < Math.abs(best - centre))) best = m;
  if (best !== null) return { midi: best, name: sc.tonic };
  // The named tonic has no place in this range: the closest tonic (by pitch class) that fits.
  let alt = minT;
  let dist = 99;
  for (let m = minT; m <= maxT; m++) {
    const d = Math.min((((m - want) % 12) + 12) % 12, (((want - m) % 12) + 12) % 12);
    if (d < dist) {
      dist = d;
      alt = m;
    }
  }
  return { midi: alt, name: PC_NAMES[((alt % 12) + 12) % 12] };
}

/** Advanced vibrato (levels 10–11): rate and width on demand, alternating, vibrato only on chosen notes,
 *  consistency across the range and through a swell. Exercise ideas from voice pedagogy (delayed vibrato,
 *  straight/vibrato alternation, vibrato on the closing note), measures from voice research (rate, extent,
 *  cycle-to-cycle jitter and shimmer). */
export const VIBRATO_LEVELS: VocalLevel[] = [
  L(10, 0.58, [
    { kind: 'vibrato-rate', seconds: 6, reference: 'before', at: 0.5, vibRate: 5, difficulty: 1250 },
    { kind: 'vibrato-rate', seconds: 6, reference: 'before', at: 0.5, vibRate: 6.3, difficulty: 1300 },
    { kind: 'vibrato-width', seconds: 6, reference: 'before', at: 0.45, vibWidth: 'narrow', difficulty: 1300 },
    { kind: 'vibrato-width', seconds: 6, reference: 'before', at: 0.55, vibWidth: 'wide', difficulty: 1300 },
    { kind: 'vibrato-alternate', seconds: 9, reference: 'before', at: 0.5, cues: [1.5, 3, 4.5, 6, 7.5], difficulty: 1350 },
  ]),
  L(11, 0.56, [
    { kind: 'vibrato-notes', seconds: 6, reference: 'before', at: 0.35, steps: [0, 2, 4, 5, 7], noteSecs: [0.6, 0.6, 0.6, 0.6, 2.4], vibNotes: [false, false, false, false, true], difficulty: 1300 },
    { kind: 'vibrato-notes', seconds: 8, reference: 'before', at: 0.3, steps: [0, 4, 7, 4, 0], noteSecs: [0.6, 0.6, 1.8, 0.6, 1.8], vibNotes: [false, false, true, false, true], difficulty: 1400 },
    { kind: 'vibrato-notes', seconds: 8, reference: 'before', at: 0.4, steps: [0, 2, 3, 5, 3, 2, 0], noteSecs: [1.6, 0.5, 0.5, 1.6, 0.5, 0.5, 1.6], vibNotes: [true, false, false, true, false, false, true], difficulty: 1450 },
    { kind: 'vibrato-register', seconds: 4, reference: 'before', at: [0.15, 0.5, 0.85], difficulty: 1400 },
    { kind: 'vibrato-messa', seconds: 7, reference: 'before', at: 0.5, difficulty: 1450 },
  ]),
];

/** Harmony singing (spec S.3): find the missing chord note over a sounding chord, then sing a line in thirds /
 *  sixths against a melody. Headphones are needed so the accompaniment stays out of the measurement. */
const H = (kind: 'harmony-hold' | 'harmony-line', extra: Partial<VocalItem>, difficulty: number): Omit<VocalItem, 'id' | 'level'> => ({
  kind,
  seconds: kind === 'harmony-hold' ? 4 : 6,
  reference: 'during',
  at: 0.45,
  difficulty,
  ...extra,
});
export const HARMONY_LEVELS: VocalLevel[] = [
  // Intervals over one held note: the app holds a note, the player sings the interval above (or below) it.
  L(1, 0.6, [H('harmony-hold', { accompany: [-7] }, 1050), H('harmony-hold', { accompany: [-4] }, 1100), H('harmony-hold', { accompany: [-3] }, 1100), H('harmony-hold', { accompany: [-9] }, 1150), H('harmony-hold', { accompany: [5], at: 0.35 }, 1150)]),
  L(2, 0.6, [H('harmony-hold', { accompany: [-4, 3] }, 1100), H('harmony-hold', { accompany: [-3, 4] }, 1150), H('harmony-hold', { accompany: [-4, 3], at: 0.6 }, 1150)]),
  L(3, 0.6, [H('harmony-hold', { accompany: [-7, -3] }, 1200), H('harmony-hold', { accompany: [4, 7], at: 0.3 }, 1250), H('harmony-hold', { accompany: [-10, -6, -3] }, 1300)]),
  // Melody 1-2-3-2-1 / harmony a third above: 3-4-5-4-3 (major key, base = the tonic).
  L(4, 0.58, [H('harmony-line', { melody: [0, 2, 4, 2, 0], steps: [4, 5, 7, 5, 4], bpm: 72, perBeat: 1 }, 1300), H('harmony-line', { melody: [0, 4, 7, 4, 0], steps: [4, 7, 11, 7, 4], bpm: 72, perBeat: 1 }, 1350)]),
  // A sixth below / a third below.
  L(5, 0.56, [H('harmony-line', { melody: [7, 9, 11, 12, 11, 9, 7], steps: [-1, 0, 2, 4, 2, 0, -1], bpm: 76, perBeat: 1 }, 1400), H('harmony-line', { melody: [4, 5, 7, 9, 7, 5, 4], steps: [0, 2, 4, 5, 4, 2, 0], bpm: 80, perBeat: 1 }, 1400)]),
].map((lv) => ({ ...lv, items: lv.items.map((it) => ({ ...it, id: it.id.replace(/^v/, 'h') })) }));

/** What the app plays during a harmony item (MIDI), in the same octave placement as the sung notes. */
export function itemAccompaniment(item: VocalItem, range: VoiceRange): number[] {
  const tg = itemTargets(item, range);
  if (item.kind === 'harmony-hold') return (item.accompany ?? []).map((s) => tg[0] + s);
  if (item.kind === 'harmony-line' && item.steps && item.melody) {
    const base = tg[0] - item.steps[0];
    return item.melody.map((s) => base + s);
  }
  return [];
}
/** The pitches the bleed gate treats as the app's own sound in a harmony take. A held line (2421, 2422) leaves the
 *  held note out: in 2422 reading B the other voice also sounds the 5th, and the singer's correct note would be
 *  dropped unless it were far louder than the speaker. The gate's floor (no louder than the leak = not a voice) still
 *  keeps the app's own note at leak level from passing for a silent singer. */
export function harmonyGatePitches(item: VocalItem, range: VoiceRange): number[] {
  const acc = itemAccompaniment(item, range);
  if (!isHoldGen(item.harmonyGen)) return acc;
  const held = itemTargets(item, range)[0];
  return acc.filter((m) => m !== held);
}

/** Barry Harris track (spec T): scales, the diminished chord changes, free choice, resolution, half-step
 *  lines and the harmonised 6th-diminished scale. */
const DIMR = [0, 3, 6, 9];
function dimMoveItem(i: number, dir: 'up' | 'down', mode: 'name' | 'degree', difficulty: number): Omit<VocalItem, 'id' | 'level'> {
  const moved = DIMR[i] + (dir === 'down' ? -1 : 1);
  return {
    kind: 'harmony-hold',
    seconds: 4,
    reference: 'during',
    at: 0.5,
    accompany: DIMR.filter((_, k) => k !== i).map((x) => x - moved),
    pre: DIMR.map((x) => x - moved),
    bh: { mode, kind: dir === 'down' ? 'dom7' : 'm6', rootOffset: dir === 'down' ? 0 : 5, degree: i + 1, dir },
    difficulty,
  };
}
const sixChordBelow = (n: number): number[] => {
  const pc = ((n % 12) + 12) % 12;
  const set = [0, 4, 7, 9].includes(pc) ? [0, 4, 7, 9] : [11, 2, 5, 8];
  return set.filter((x) => x !== pc).map((x) => {
    let m = x + 12 * Math.floor(n / 12);
    while (m >= n) m -= 12;
    return m - n;
  });
};
const SIXDIM = [0, 2, 4, 5, 7, 8, 9, 11, 12];
export const BARRY_LEVELS: VocalLevel[] = [
  L(1, 0.6, [
    { kind: 'scale', seconds: 9, reference: 'before', scale: { tonic: 'C', up: 'sixth-dim', hear: 'figure' }, difficulty: 1150 },
    { kind: 'scale', seconds: 12, reference: 'before', scale: { tonic: 'F', up: 'sixth-dim', down: 'sixth-dim', hear: 'figure' }, difficulty: 1200 },
    // Only the 6-chord notes (1 3 5 6), then only the diminished notes (7 2 4 ♭6) — spec T.1.
    { kind: 'melody', seconds: 8, reference: 'before', at: 0.25, steps: [0, 4, 7, 9, 12, 9, 7, 4, 0], bh: { mode: 'six' }, difficulty: 1150 },
    { kind: 'melody', seconds: 8, reference: 'before', at: 0.3, steps: [-1, 2, 5, 8, 11, 8, 5, 2, -1], bh: { mode: 'dim' }, difficulty: 1250 },
  ]),
  L(2, 0.58, [
    { kind: 'scale', seconds: 12, reference: 'before', scale: { tonic: 'G', up: 'sixth-dim', down: 'sixth-dim', hear: 'tonic' }, difficulty: 1300 },
    { kind: 'scale', seconds: 12, reference: 'before', scale: { tonic: 'C', up: 'minor-sixth-dim', down: 'minor-sixth-dim', hear: 'tonic' }, difficulty: 1350 },
    // The chromatic scale in sections, every half step even and in tune (spec T.3).
    { kind: 'rhythmic', seconds: 8, reference: 'before', at: 0.2, steps: [0, 1, 2, 3, 4, 5, 6], bpm: 80, perBeat: 2, bh: { mode: 'chromatic' }, difficulty: 1300 },
    { kind: 'rhythmic', seconds: 8, reference: 'before', at: 0.2, steps: [6, 7, 8, 9, 10, 11, 12], bpm: 80, perBeat: 2, bh: { mode: 'chromatic' }, difficulty: 1350 },
    { kind: 'rhythmic', seconds: 10, reference: 'before', at: 0.2, steps: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], bpm: 84, perBeat: 2, bh: { mode: 'chromatic' }, difficulty: 1400 },
  ]),
  L(3, 0.6, [dimMoveItem(3, 'down', 'name', 1300), dimMoveItem(0, 'down', 'name', 1300), dimMoveItem(2, 'down', 'name', 1350)]),
  L(4, 0.58, [dimMoveItem(2, 'up', 'name', 1350), dimMoveItem(1, 'up', 'degree', 1400), dimMoveItem(3, 'down', 'degree', 1400)]),
  L(5, 0.56, [
    { kind: 'harmony-hold', seconds: 4, reference: 'during', at: 0.5, accompany: DIMR.map((x) => x - 1), pre: DIMR.map((x) => x - 1), bh: { mode: 'free', dim: DIMR.map((x) => x - 1) }, difficulty: 1450 },
    { kind: 'harmony-hold', seconds: 4, reference: 'during', at: 0.4, accompany: [-5, -1, 2, 5], bh: { mode: 'resolve' }, difficulty: 1400 },
    { kind: 'harmony-hold', seconds: 4, reference: 'during', at: 0.5, accompany: DIMR.map((x) => x - 4), pre: DIMR.map((x) => x - 4), bh: { mode: 'free', dim: DIMR.map((x) => x - 4) }, difficulty: 1450 },
  ]),
  L(6, 0.56, [
    { kind: 'rhythmic', seconds: 7, reference: 'before', at: 0.2, steps: barryLine(1, 'one'), bpm: 90, perBeat: 2, difficulty: 1400 },
    { kind: 'rhythmic', seconds: 8, reference: 'before', at: 0.1, steps: barryLine(3, 'one'), bpm: 90, perBeat: 2, difficulty: 1450 },
    { kind: 'rhythmic', seconds: 8, reference: 'before', at: 0.1, steps: barryLine(3, 'three'), bpm: 84, perBeat: 2, difficulty: 1550 },
    { kind: 'rhythmic', seconds: 8, reference: 'before', at: 0.1, steps: barryLine(2, 'two'), bpm: 84, perBeat: 2, difficulty: 1500 },
  ]),
  L(7, 0.55, [
    { kind: 'harmony-line', seconds: 9, reference: 'during', at: 0.3, steps: SIXDIM, chords: SIXDIM.map((n) => sixChordBelow(n).map((x) => x + n)), bpm: 66, perBeat: 1, difficulty: 1500 },
    { kind: 'harmony-line', seconds: 9, reference: 'during', at: 0.35, steps: SIXDIM.slice().reverse(), chords: SIXDIM.slice().reverse().map((n) => sixChordBelow(n).map((x) => x + n)), bpm: 66, perBeat: 1, difficulty: 1550 },
  ]),
  // Barry Harris lines (BARRY-HARRIS-METHOD Part D; the notes are harrisLines.ts's, as steps above the tonic). D1: Barry's
  // chromatic scale — scale degrees on the beats, a skip back at each half step (up in major, down (verify), up in dominant).
  L(8, 0.56, [
    { kind: 'rhythmic', seconds: 9, reference: 'before', at: 0.2, steps: [0, 1, 2, 3, 4, 7, 5, 6, 7, 8, 9, 10, 11, 14, 12], bpm: 66, perBeat: 2, difficulty: 1300 },
    { kind: 'rhythmic', seconds: 9, reference: 'before', at: 0.25, steps: [12, 9, 11, 10, 9, 8, 7, 6, 5, 2, 4, 3, 2, 1, 0], bpm: 66, perBeat: 2, difficulty: 1350 },
    { kind: 'rhythmic', seconds: 9, reference: 'before', at: 0.2, steps: [0, 1, 2, 3, 4, 7, 5, 6, 7, 8, 9, 12, 10, 11, 12], bpm: 66, perBeat: 2, difficulty: 1400 },
  ]),
  // D5: the 5-4-3-2 phrases on the dominant (Workbook 1; notes per a workshop attendee — verify).
  L(9, 0.56, [
    { kind: 'rhythmic', seconds: 6, reference: 'before', at: 0.15, steps: [7, 11, 12, 17, 16], bpm: 76, perBeat: 2, difficulty: 1400 },
    { kind: 'rhythmic', seconds: 6, reference: 'before', at: 0.3, steps: [7, 5, 2, 3, 4], bpm: 76, perBeat: 2, difficulty: 1420 },
    { kind: 'rhythmic', seconds: 6, reference: 'before', at: 0.25, steps: [4, 7, 10, 14], bpm: 76, perBeat: 2, difficulty: 1450 },
    { kind: 'rhythmic', seconds: 6, reference: 'before', at: 0.2, steps: [14, 10, 11, 12], bpm: 76, perBeat: 2, difficulty: 1450 },
  ]),
  // D9: seven down to the 3rd — over Dø–G7 in C minor, B♭7 up from B♭ to A♭ and down, landing on B, then C.
  L(10, 0.55, [
    { kind: 'rhythmic', seconds: 7, reference: 'before', at: 0.35, steps: [8, 7, 5, 3, 2, 0, -1, 0], bpm: 72, perBeat: 2, difficulty: 1420 },
    { kind: 'rhythmic', seconds: 10, reference: 'before', at: 0.3, steps: [-2, 0, 2, 3, 5, 7, 8, 7, 5, 3, 2, 0, -1, 0], bpm: 72, perBeat: 2, difficulty: 1460 },
  ]),
].map((lv) => ({ ...lv, items: lv.items.map((it) => ({ ...it, id: it.id.replace(/^v/, 'bh') })) }));

/**
 * Sing → identify (spec T.2): the player chose a note a half step from one of the diminished notes. Which
 * chord did it make? Null when the sung note is not a half step from any of them.
 */
export function dimFreeResult(frames: SungFrame[], dimMidis: number[]): { kind: 'dom7' | 'm6'; root: number; cents: number } | null {
  const ms = frames.filter((f) => f.hz && f.confidence >= 0.8).map((f) => hzToMidi(f.hz!)).sort((a, b) => a - b);
  if (ms.length < 10) return null;
  const med = ms[ms.length >> 1];
  const pc = (((med % 12) + 12) % 12);
  for (const d of dimMidis) {
    const dpc = ((d % 12) + 12) % 12;
    for (const dir of [-1, 1] as const) {
      const t = (dpc + dir + 12) % 12;
      let c = (pc - t) * 100;
      c = ((((c + 600) % 1200) + 1200) % 1200) - 600;
      if (Math.abs(c) <= 50) return dir === -1 ? { kind: 'dom7', root: t, cents: c } : { kind: 'm6', root: (t + 5) % 12, cents: c };
    }
  }
  return null;
}

const MAJOR_KEY_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** The key signature a sight melody is written in (minor melodies: the relative major's signature). */
export function sightKeyName(item: VocalItem, firstTarget: number): string {
  const tonic = firstTarget - (item.steps?.[0] ?? 0);
  const minor = (item.steps ?? []).some((s) => ((s % 12) + 12) % 12 === 3);
  return MAJOR_KEY_NAMES[(((tonic + (minor ? 3 : 0)) % 12) + 12) % 12];
}

/** Sight-singing (spec V.1): pitch and the written rhythm. */
export function gradeSight(item: VocalItem, frames: SungFrame[], targets: number[], grid?: MelodyGrid | null): TakeGrade {
  const beat = 60 / (item.bpm ?? 72);
  const durs = item.durs ?? targets.map(() => 1);
  const onsets = durs.map((_, i) => durs.slice(0, i).reduce((a, b) => a + b, 0) * beat);
  const m = melodyMetrics(frames, targets, undefined, onsets, passCents(item.difficulty), grid);
  if (m.unclear) return { ...UNCLEAR, melody: m };
  const out: MetricScore[] = [M('hit', m.hit * 100, '%', m.hit, 3), M('intonation', m.intonation, '¢', bandScore(m.intonation, BANDS.intonation), 1.5)];
  if (m.timingMs !== null) out.push(M('timing', m.timingMs, 'ms', bandScore(m.timingMs, [60, 110, 200]), 2));
  const g = finish(out, { melody: m });
  return { ...g, score: Math.round(g.score * (0.4 + 0.6 * m.hit) * 1000) / 1000 };
}

/**
 * A seeded sight-singing melody per level: steps (from the tonic) and note lengths in beats. Every session draws a
 * fresh one (`sessionSightItem`), so there is nothing to memorize.
 *  (The tonic is played first; every line starts on a note of the tonic triad and ends on the tonic.)
 *  L1  6 notes, steps and do–mi–sol skips, inside do–la.
 *  L2  7 notes, steps and 3rds, up to the octave.
 *  L3  8 notes, leaps up to a 6th, ti below to the octave, eighths.
 *  L4–L5  the same in minor. Minor is melodic (raised 6 and 7 going up into the tonic, natural coming down), so a
 *  line never moves ♭6–♮7: the augmented 2nd is not taught at these levels. No tritone leaps at any level.
 */
export function sightMelody(seed: number, level: number): { steps: number[]; durs: number[] } {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pickOf = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
  const minor = level >= 4;
  const n = level === 1 ? 6 : level === 2 ? 7 : 8;
  const maxLeap = level <= 2 ? 2 : 5;
  const lo = level >= 3 ? -1 : 0;
  const hi = level === 1 ? 5 : 7;
  const starts = level >= 3 ? [0, 0, 2, 4, 7] : [0, 0, 2, 4];
  for (let tries = 0; tries < 200; tries++) {
    let d = pickOf(starts);
    const degs = [d];
    for (let i = 1; i < n - 1; i++) {
      let mag = rnd() < 0.6 ? 1 : 1 + Math.floor(rnd() * maxLeap);
      let dir = rnd() < 0.5 ? -1 : 1;
      if (d + dir * mag < lo || d + dir * mag > hi) dir = -dir;
      // L1 skips only inside the tonic triad (do–mi–sol).
      if (level === 1 && mag === 2 && (d % 2 !== 0 || d + dir * 2 > 4)) mag = 1;
      const next = d + dir * mag;
      if (next < lo || next > hi) break;
      degs.push((d = next));
    }
    if (degs.length !== n - 1) continue;
    // End on the tonic (or the octave), moving into it by step or 3rd, or from the dominant.
    const ends = [0, 7].filter((e) => e !== d && e <= hi && (Math.abs(e - d) <= 2 || d === 4));
    if (!ends.length) continue;
    degs.push(pickOf(ends));
    const steps = degs.map((x, i) => sightSemis(x, degs[i + 1], degs[i + 2], minor));
    if (!sightLineOk(degs, steps, minor)) continue;
    return { steps, durs: sightRhythm(n, level, rnd) };
  }
  const safe = [...[0, 1, 2, 1, 2, 1, 2, 1].slice(0, n - 1), 0];
  return { steps: safe.map((x, i) => sightSemis(x, safe[i + 1], safe[i + 2], minor)), durs: [...Array(n - 1).fill(1), 2] };
}

/** A scale degree's semitones (0 = tonic, 7 = octave, negatives below); minor is melodic stepping up into the tonic, natural elsewhere. */
function sightSemis(d: number, next: number | undefined, next2: number | undefined, minor: boolean): number {
  const idx = ((d % 7) + 7) % 7;
  const oct = 12 * Math.floor(d / 7);
  if (!minor) return oct + [0, 2, 4, 5, 7, 9, 11][idx];
  // The leading tone only where it steps up into the tonic; the subtonic everywhere else.
  const raised7 = (x: number, nx: number | undefined) => ((x % 7) + 7) % 7 === 6 && nx === x + 1;
  if (idx === 6) return oct + (raised7(d, next) ? 11 : 10);
  if (idx === 5) return oct + (next === d + 1 && raised7(next, next2) ? 9 : 8);
  return oct + [0, 2, 3, 5, 7][idx];
}

/** The sizes (semitones) a melodic interval of each degree span may have: major / minor / perfect only. */
const SIGHT_SIZES: number[][] = [[0], [1, 2], [3, 4], [5], [7], [8, 9], [10, 11], [12]];

/** Only major, minor and perfect intervals: no augmented 2nd, no tritone, no augmented 5th; a minor line shows its ♭3. */
export function sightLineOk(degs: number[], steps: number[], minor: boolean): boolean {
  for (let i = 1; i < steps.length; i++) {
    const s = Math.abs(steps[i] - steps[i - 1]);
    const span = Math.abs(degs[i] - degs[i - 1]);
    if (span === 0 || !SIGHT_SIZES[span]?.includes(s)) return false;
  }
  return !minor || steps.some((s) => ((s % 12) + 12) % 12 === 3);
}

/** Note lengths on the beat grid: an off-beat note is an eighth (so a dotted quarter takes one), the last is a half. */
function sightRhythm(n: number, level: number, rnd: () => number): number[] {
  const pool = level <= 2 ? [1, 2] : level === 3 ? [0.5, 0.5, 1, 1, 2] : [0.5, 1, 1, 1.5, 2];
  const durs: number[] = [];
  let pos = 0;
  for (let i = 0; i < n - 1; i++) {
    const off = pos % 1 !== 0;
    let x = off ? 0.5 : pool[Math.floor(rnd() * pool.length)];
    // The note before the last ends on a beat.
    if (i === n - 2 && (pos + x) % 1 !== 0) x = off ? 0.5 : 1;
    durs.push(x);
    pos += x;
  }
  durs.push(2);
  return durs;
}

const hashId = (id: string) => [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

/** A sight item with a fresh melody for this session: same id (for scheduling), level, tempo and difficulty. */
export function sessionSightItem(item: VocalItem, seed: number): VocalItem {
  if (item.kind !== 'sight' || !item.sightGen) return item;
  const m = sightMelody((seed ^ hashId(item.id)) >>> 0, item.sightGen);
  return { ...item, steps: m.steps, durs: m.durs };
}

// ---------------------------------------------------------------- SPEC-VOICE-2 §4.7.4 harmony on a generated line

/**
 * The harmony generators (`harmonyGen`), a fresh line every session (`sessionHarmonyItem`). The app plays `melody`; the
 * singer sings `steps` (both semitones from the tonic, scale degrees through `sightSemis`):
 *  1  hold — the singer holds the tonic while the other voice moves by step (above it, degrees 2–6, starting and ending
 *     on the tonic triad);
 *  2  by ear, a diatonic third above a line moving by step (major);
 *  3  by ear, a third or a sixth below (`below`) a line with steps and skips (major);
 *  4  by ear, a third above a line with leaps up to a fifth (minor).
 * The line starts on a note of the tonic triad and ends on the tonic (gen 2–4), like `sightMelody`; both lines keep only
 * major, minor and perfect melodic intervals (`sightLineOk`), and every vertical is a major or minor third or sixth
 * (V2-HARM-1). Nothing is written by hand: each line is drawn from these rules with the seed. `pre` = the tonic triad,
 * played before the count-in (semitones from the first sung note), so the key is heard before singing by ear.
 */
export interface HarmonyGen {
  gen: 1 | 2 | 3 | 4 | 5;
  /** gen 3: the harmony a third (3) or a sixth (6) below the line. */
  below?: 3 | 6;
  /** gen 5 (2422, owner 2026-12-04): the singer holds the 5th; the other voice moves between (A) the third, fifth and
   *  octave above the held note, or (B) the tonic triad's degrees 3, 5 and 8 of the key. */
  reading?: 'A' | 'B';
}
/** A generator whose sung part is one held note (2421 the tonic, 2422 the 5th): graded as a hold. */
export const isHoldGen = (g: HarmonyGen | undefined): boolean => g?.gen === 1 || g?.gen === 5;
export function harmonyLine(seed: number, g: HarmonyGen): { melody: number[]; steps: number[]; pre: number[] } {
  const out = (h: { melody: number[]; steps: number[] }) => ({ ...h, pre: [0, minor ? 3 : 4, 7].map((x) => x - h.steps[0]) });
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pickOf = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
  const minor = g.gen === 4;
  // Both voices strictly in the key: natural minor in gen 4 (no raised 6th / 7th, so no cross-relation between them).
  const NAT = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const semis = (degs: number[]) => degs.map((x) => 12 * Math.floor(x / 7) + NAT[((x % 7) + 7) % 7]);
  /** No run in one direction outlines a tritone (F–B, B–F) in the sung part. */
  const noTritoneRun = (xs: number[]) => {
    for (let i = 0; i < xs.length; i++)
      for (let j = i + 1; j < xs.length; j++) {
        const dir = Math.sign(xs[i + 1] - xs[i]);
        if (xs.slice(i, j + 1).some((x, k, a) => k > 0 && Math.sign(x - a[k - 1]) !== dir)) break;
        if (Math.abs(xs[j] - xs[i]) === 6) return false;
      }
    return true;
  };
  if (g.gen === 5) {
    // The 5th held (degree 4); the other voice leaps between three notes, never the same twice running, 9 notes, and
    // comes home on the last one: (A) B, D, G above a held G (degrees 6, 8, 11) ending on the octave; (B) E, G, C
    // (degrees 2, 4, 7) ending on the tonic.
    const set = g.reading === 'A' ? [6, 8, 11] : [2, 4, 7];
    const home = g.reading === 'A' ? 11 : 7;
    const degs: number[] = [pickOf(set.filter((x) => x !== home))];
    while (degs.length < 8) degs.push(pickOf(set.filter((x) => x !== degs[degs.length - 1] && (degs.length < 7 || x !== home))));
    degs.push(home);
    return out({ melody: semis(degs), steps: [7] });
  }
  if (g.gen === 1) {
    for (let tries = 0; tries < 200; tries++) {
      let d = pickOf([2, 4]);
      const degs = [d];
      // 9 notes (8 steps, so it can end on the triad again): the last lands on the first beat of bar 3
      while (degs.length < 9) {
        let dir = rnd() < 0.5 ? -1 : 1;
        if (d + dir < 1 || d + dir > 5) dir = -dir;
        degs.push((d += dir));
      }
      if (d !== 2 && d !== 4) continue;
      return out({ melody: semis(degs), steps: [0] });
    }
    return out({ melody: semis([2, 3, 4, 3, 2, 1, 2, 3, 4]), steps: [0] });
  }
  // 7 notes: an even number of steps could never end on the tonic by step from a triad note
  const n = 7;
  const maxLeap = g.gen === 2 ? 1 : g.gen === 3 ? 2 : 4;
  const off = g.gen === 3 ? -(g.below === 6 ? 5 : 2) : 2;
  // Inside a sixth (so the sung part fits a small range): above the tonic for a harmony above, up to the octave below it.
  const [lo, hi] = g.gen === 3 ? [2, 7] : [0, 5];
  for (let tries = 0; tries < 400; tries++) {
    let d = pickOf([0, 2, 4, 7].filter((x) => x >= lo && x <= hi));
    const degs = [d];
    for (let i = 1; i < n - 1; i++) {
      const mag = maxLeap === 1 || rnd() < 0.5 ? 1 : 2 + Math.floor(rnd() * (maxLeap - 1));
      let dir = rnd() < 0.5 ? -1 : 1;
      if (d + dir * mag < lo || d + dir * mag > hi) dir = -dir;
      if (d + dir * mag < lo || d + dir * mag > hi) break;
      degs.push((d += dir * mag));
    }
    if (degs.length !== n - 1) continue;
    // End on the tonic (or its octave), moving into it within the line's own motion (by step on a stepwise line). A
    // third below ends on a note of the tonic triad too: the line ends on its 3rd or 5th, the harmony on 1 or 3.
    const ends = (g.gen === 3 && g.below !== 6 ? [2, 4] : [0, 7]).filter((e) => e >= lo && e <= hi && e !== d && Math.abs(e - d) <= maxLeap);
    if (!ends.length) continue;
    degs.push(pickOf(ends));
    const melody = semis(degs);
    const hDegs = degs.map((x) => x + off);
    const steps = semis(hDegs);
    if (!sightLineOk(degs, melody, minor) || !sightLineOk(hDegs, steps, false)) continue;
    if (!steps.every((h, i) => HARMONY_VERTICALS.includes(Math.abs(h - melody[i])))) continue;
    if (!noTritoneRun(steps)) continue;
    return out({ melody, steps });
  }
  // A plain scale fragment (never reached in practice: the tests draw 500 seeds per generator).
  const degs = g.gen === 3 ? [5, 6, 5, 4, 5, 6, 7] : [2, 1, 0, 1, 2, 1, 0];
  const hDegs = degs.map((x) => x + off);
  return out({ melody: semis(degs), steps: semis(hDegs) });
}
/** V2-HARM-1: the only vertical intervals a generated harmony makes (minor / major third, minor / major sixth). */
export const HARMONY_VERTICALS: readonly number[] = [3, 4, 8, 9];

/** A harmony item with a fresh line for this session: same id, level, tempo and difficulty. */
export function sessionHarmonyItem(item: VocalItem, seed: number): VocalItem {
  if (!item.harmonyGen) return item;
  const h = harmonyLine((seed ^ hashId(item.id)) >>> 0, item.harmonyGen);
  return { ...item, ...h, seconds: Math.ceil((h.melody.length * 60) / (item.bpm ?? 72)) + 1 };
}

// ---------------------------------------------------------------- SPEC-VOICE-2 §4.7.2 (2412) one-bar spoken echo

/** Every rhythm of one 4/4 bar made of quarters and halves (owner 2026-12-04: no eighths before 2413), as note lengths. */
export const ONE_BAR_RHYTHMS: readonly (readonly number[])[] = (() => {
  const out: number[][] = [];
  const go = (acc: number[], left: number) => {
    if (!left) return void out.push(acc);
    for (const d of [1, 2]) if (d <= left) go([...acc, d], left - d);
  };
  go([], 4);
  return out;
})();
/** A one-bar echo item with this session's call: the rhythms in a seeded order, item k takes the k-th, so a session's
 *  items never repeat one (5 rhythms, 3+ items). Same id, tempo and difficulty. */
export function sessionEchoItem(item: VocalItem, seed: number): VocalItem {
  const ts = item.time;
  if (!ts?.echoGen) return item;
  const k = Math.max(0, Number(/-(\d+)$/.exec(item.id)?.[1] ?? 1) - 1);
  // the seed hashed first (a 32-bit finalizer): neighbouring seeds (Date.now() a session apart) draw unrelated orders
  let a = hash32(seed) || 1;
  const rnd = () => ((a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296);
  const order = ONE_BAR_RHYTHMS.map((r) => ({ r, w: rnd() })).sort((x, y) => x.w - y.w).map((x) => x.r);
  return { ...item, time: echoBar(ts, order[k % order.length]) };
}
/** A 32-bit integer hash (murmur3's finalizer): spreads neighbouring seeds over the whole range. */
export function hash32(x: number): number {
  let h = x >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
/** The call (onsets, lengths) of one bar of these note lengths, answered in the next bar. */
export function echoBar(ts: TimeSpec, durs: readonly number[]): TimeSpec {
  const call: number[] = [];
  let at = 0;
  for (const d of durs) {
    call.push(at);
    at += d;
  }
  return { ...ts, call, callDurs: [...durs], answerAt: ts.meter, hits: call.map((x) => x + ts.meter) };
}

const SIGHT = (level: number, seed: number, bpm: number, difficulty: number): Omit<VocalItem, 'id' | 'level'> => {
  const m = sightMelody(seed, level);
  return { kind: 'sight', seconds: 10, reference: 'before', at: 0.3, steps: m.steps, durs: m.durs, bpm, difficulty, sightGen: level };
};
export const SIGHT_LEVELS: VocalLevel[] = [
  L(1, 0.6, [SIGHT(1, 11, 72, 1050), SIGHT(1, 12, 72, 1050), SIGHT(1, 13, 72, 1100)]),
  L(2, 0.6, [SIGHT(2, 21, 72, 1150), SIGHT(2, 22, 72, 1150), SIGHT(2, 23, 76, 1200)]),
  L(3, 0.58, [SIGHT(3, 31, 76, 1250), SIGHT(3, 32, 76, 1250), SIGHT(3, 33, 80, 1300)]),
  L(4, 0.56, [SIGHT(4, 41, 72, 1350), SIGHT(4, 42, 76, 1350), SIGHT(4, 43, 80, 1400)]),
  L(5, 0.55, [SIGHT(5, 51, 80, 1450), SIGHT(5, 52, 84, 1500), SIGHT(5, 53, 88, 1550)]),
].map((lv) => ({ ...lv, items: lv.items.map((it) => ({ ...it, id: it.id.replace(/^v/, 'sr') })) }));

/** The notes of an ornament ending on the held main note: [offset in semitones, seconds]. */
export function ornamentNotes(item: VocalItem): [number, number][] {
  const up = item.upper ?? 2;
  const lo = -(item.lower ?? 1);
  const q = 0.12;
  const hold = Math.max(1.2, item.seconds - 1.2);
  switch (item.orn) {
    case 'trill':
      return [...Array.from({ length: 14 }, (_, i) => [i % 2 ? up : 0, q] as [number, number]), [0, hold]];
    case 'mordent':
      return [[0, q], [up, q], [0, hold]];
    case 'lower-mordent':
      return [[0, q], [lo, q], [0, hold]];
    case 'turn':
      return [[up, q], [0, q], [lo, q], [0, hold]];
    case 'grace':
    default:
      return [[up, 0.1], [0, hold]];
  }
}

interface Run {
  lv: number;
  dur: number;
  c: number[];
}
/** Quantise a take to the ornament's levels (main, upper, lower) and collapse it into runs (≥ 40 ms). */
function ornamentRuns(frames: SungFrame[], target: number, levels: number[]): Run[] {
  const vs = frames.filter((f) => f.hz && f.confidence >= 0.8);
  const runs: Run[] = [];
  let prevT = vs[0]?.t ?? 0;
  for (const f of vs) {
    const c = (hzToMidi(f.hz!) - target) * 100;
    const lv = levels.reduce((b, x) => (Math.abs(c - x * 100) < Math.abs(c - b * 100) ? x : b), levels[0]);
    const dt = Math.min(0.05, Math.max(0.01, f.t - prevT));
    prevT = f.t;
    const last = runs[runs.length - 1];
    if (last && last.lv === lv) {
      last.dur += dt;
      last.c.push(c - lv * 100);
    } else runs.push({ lv, dur: dt, c: [c - lv * 100] });
  }
  // Drop blips shorter than 40 ms (merge them into the neighbours).
  const out: Run[] = [];
  for (const r of runs) {
    const last = out[out.length - 1];
    if (r.dur < 0.04 && last) last.dur += r.dur;
    else if (last && last.lv === r.lv) {
      last.dur += r.dur;
      last.c.push(...r.c);
    } else out.push({ ...r, c: r.c.slice() });
  }
  return out;
}

/** Ornaments (spec V.2): the right shape (notes in order), quick ornament notes, in tune, then a steady main note. */
export function gradeOrnament(item: VocalItem, frames: SungFrame[], target: number): TakeGrade {
  const want = ornamentNotes(item);
  const levels = [...new Set(want.map(([x]) => x))];
  const runs = ornamentRuns(frames, target, levels);
  if (runs.length < 2 || runs.reduce((a, r) => a + r.dur, 0) < 0.8) return UNCLEAR;
  const tail = runs[runs.length - 1];
  const orn = runs.slice(0, -1);
  let shape: number;
  if (item.orn === 'trill') {
    // Alternations between the main and the upper note, then the main note.
    const alts = orn.filter((r) => r.lv === (item.upper ?? 2)).length;
    shape = Math.min(1, alts / 5) * (tail.lv === 0 ? 1 : 0.5);
  } else {
    const seq = want.map(([x]) => x);
    const got = runs.map((r) => r.lv);
    // Allow a sung start on the main note before an upper-note ornament (a common habit) to cost a little.
    const tryAt = (k: number) => seq.every((x, i) => got[k + i] === x) && got.length === k + seq.length;
    shape = tryAt(0) ? 1 : tryAt(1) ? 0.8 : 1 - Math.min(1, levenshtein(seq, got) / seq.length);
  }
  const ornDur = orn.length ? mean(orn.map((r) => r.dur)) * 1000 : 400;
  const ornC = orn.flatMap((r) => r.c);
  const tailC = tail.c;
  const tune = Math.abs(mean(tailC.length ? tailC : [0])) * 0.6 + Math.abs(mean(ornC.length ? ornC : [0])) * 0.4;
  const steady = Math.sqrt(mean(tailC.map((c) => (c - mean(tailC)) ** 2)));
  const g = finish(
    [
      M('ornament', shape * 100, '%', shape, 3),
      M('ornamentSpeed', ornDur, 'ms', bandScore(ornDur, [140, 220, 350]), 1.5),
      M('intonation', tune, '¢', bandScore(tune, [15, 25, 40]), 1.5),
      M('stability', steady, '¢', bandScore(steady, BANDS.stability), 1),
    ],
    {},
  );
  return { ...g, score: Math.round(g.score * (0.4 + 0.6 * shape) * 1000) / 1000 };
}

function levenshtein(a: number[], b: number[]): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** A held note's onset scoop (|cents| in its first 60 ms): good / fair / poor limits. */
export const SCOOP_BANDS: [number, number, number] = [25, 50, 90];

/**
 * MEASUREMENT-AUDIT B8: the swell of one held note — the level in 5 time bins (dB), the rise to the loudest bin and the
 * fall after it, where the peak sits (0..1 of the note) and how monotone each side is. Null when too little was heard.
 */
export function swellOf(frames: SungFrame[]): { rise: number; fall: number; peakAt: number; mono: number } | null {
  const vs = frames.filter((f) => f.hz && f.confidence >= 0.8 && f.rms > 0);
  if (vs.length < 30) return null;
  const t0 = vs[0].t;
  const span = vs[vs.length - 1].t - t0 || 1;
  const bins = Array.from({ length: 5 }, () => [] as number[]);
  for (const f of vs) bins[Math.min(4, Math.floor(((f.t - t0) / span) * 5))].push(20 * Math.log10(f.rms));
  const db = bins.map((b) => (b.length ? mean(b) : NaN));
  if (db.some((x) => Number.isNaN(x))) return null;
  const p = db.indexOf(Math.max(...db));
  let ok = 0;
  for (let k = 1; k < 5; k++) if (k <= p ? db[k] >= db[k - 1] - 1 : db[k] <= db[k - 1] + 1) ok++;
  return { rise: db[p] - db[0], fall: db[p] - db[4], peakAt: (p + 0.5) / 5, mono: ok / 4 };
}

/** Dynamics (spec V.2): follow a loudness shape on one held note while the pitch stays put. */
export function gradeDynamic(item: VocalItem, frames: SungFrame[], target: number): TakeGrade {
  const vs = frames.filter((f) => f.hz && f.confidence >= 0.8 && f.rms > 0);
  if (vs.length < 30) return UNCLEAR;
  const t0 = vs[0].t;
  const span = vs[vs.length - 1].t - t0 || 1;
  const bins = Array.from({ length: 5 }, () => [] as number[]);
  for (const f of vs) bins[Math.min(4, Math.floor(((f.t - t0) / span) * 5))].push(20 * Math.log10(f.rms));
  const db = bins.map((b) => (b.length ? mean(b) : NaN));
  if (db.some((x) => Number.isNaN(x))) return UNCLEAR;
  const shape = item.curve ?? 'cresc';
  let range: number;
  let mono: number;
  if (shape === 'swell') {
    range = Math.min(db[2] - db[0], db[2] - db[4]);
    mono = ((db[1] >= db[0] - 1 ? 1 : 0) + (db[2] >= db[1] - 1 ? 1 : 0) + (db[3] <= db[2] + 1 ? 1 : 0) + (db[4] <= db[3] + 1 ? 1 : 0)) / 4;
  } else {
    const sgn = shape === 'cresc' ? 1 : -1;
    range = sgn * (db[4] - db[0]);
    mono = db.slice(1).filter((x, i) => sgn * (x - db[i]) >= -1).length / 4;
  }
  const curve = reachScore(range, 8) * (0.5 + 0.5 * mono);
  const h = holdMetrics(frames, target);
  const g = finish(
    [
      M('curve', range, 'dB', curve, 3),
      M('intonation', h.unclear ? 99 : h.intonation, '¢', h.unclear ? 0 : bandScore(h.intonation, BANDS.intonation), 1),
      M('stability', h.unclear ? 99 : h.maxTrendDev, '¢', h.unclear ? 0 : bandScore(h.maxTrendDev, [15, 25, 40]), 2),
    ],
    { hold: h.unclear ? undefined : h },
  );
  return { ...g, score: Math.round(g.score * (0.4 + 0.6 * curve) * 1000) / 1000 };
}

/** A synthetic ornament take (simulator, tests). */
export function synthOrnament(item: VocalItem, target: number, o: { cents?: number; fps?: number } = {}): SungFrame[] {
  const { cents = 0, fps = 50 } = o;
  const out: SungFrame[] = [{ t: 0, hz: null, confidence: 0, rms: 0 }];
  let t = 0.3;
  for (const [x, d] of ornamentNotes(item))
    for (let k = 0; k < Math.round(d * fps); k++) {
      out.push({ t, hz: midiToHz(target + x + cents / 100), confidence: 0.95, rms: 0.08 });
      t += 1 / fps;
    }
  return out;
}

/** A synthetic dynamics take. */
export function synthDynamic(curve: 'cresc' | 'decresc' | 'swell', target: number, seconds = 5): SungFrame[] {
  const n = seconds * 50;
  return Array.from({ length: n }, (_, i) => {
    const x = i / (n - 1);
    const shape = curve === 'cresc' ? x : curve === 'decresc' ? 1 - x : Math.sin(Math.PI * x);
    return { t: 0.3 + i / 50, hz: midiToHz(target), confidence: 0.95, rms: 0.01 * Math.pow(10, (shape * 20) / 20) };
  });
}

const ORN = (orn: VocalItem['orn'], upper: number, lower: number, difficulty: number): Omit<VocalItem, 'id' | 'level'> => ({ kind: 'ornament', seconds: 3, reference: 'before', at: 0.45, orn, upper, lower, difficulty });
const DYN = (curve: VocalItem['curve'], seconds: number, difficulty: number): Omit<VocalItem, 'id' | 'level'> => ({ kind: 'dynamic', seconds, reference: 'before', at: 0.4, curve, difficulty });
/** Ornaments & dynamics (spec V.2). */
export const ORNAMENT_LEVELS: VocalLevel[] = [
  L(1, 0.58, [ORN('grace', 2, 1, 1150), ORN('grace', 1, 1, 1200), DYN('cresc', 5, 1150), DYN('decresc', 5, 1150)]),
  L(2, 0.56, [ORN('mordent', 2, 1, 1300), ORN('lower-mordent', 2, 1, 1300), ORN('mordent', 1, 1, 1350), DYN('swell', 6, 1300)]),
  L(3, 0.55, [ORN('turn', 2, 1, 1450), ORN('turn', 2, 2, 1450), ORN('turn', 1, 2, 1500)]),
  L(4, 0.55, [ORN('trill', 2, 1, 1550), ORN('trill', 1, 1, 1600), DYN('cresc', 7, 1450), DYN('decresc', 7, 1450)]),
].map((lv) => ({ ...lv, items: lv.items.map((it) => ({ ...it, id: it.id.replace(/^v/, 'or') })) }));

/** The whole ladder in order (levels 1–11; 12 = Riffs & runs). */
export const LADDER: VocalLevel[] = [...VOCAL_LEVELS, ...VIBRATO_LEVELS];

/** Level 12 continues in Riffs & runs (addendum K). */
export const VOCAL_TOP_LEVEL = 12;

/** A note at position p (0 = low … 1 = high) in the range. */
export const atRange = (range: VoiceRange, p: number, margin = 1) => Math.round(range.low + margin + (range.high - range.low - 2 * margin) * Math.max(0, Math.min(1, p)));

/** Target notes for an item in this voice. */
export function itemTargets(item: VocalItem, range: VoiceRange): number[] {
  if (item.kind === 'range' || item.kind === 'vibrato-register' || item.kind === 'siren') return (item.at as number[]).map((p) => atRange(range, p));
  // Range extension (F3 L5): just above the top of the range, on purpose.
  if (item.kind === 'edge') return [range.high + (item.more?.above ?? 1)];
  if (item.kind === 'scale' && item.scale) {
    const t = scaleTonic(item.scale, range) ?? { midi: atRange(range, 0), name: item.scale.tonic };
    return scaleSteps(item.scale).map((st) => t.midi + st);
  }
  let base = atRange(range, (item.at as number) ?? 0.5);
  if (!item.steps) return [base];
  // Keep the whole figure inside the range (never change the intervals).
  const lo = Math.min(...item.steps);
  const hi = Math.max(...item.steps);
  // STAGE C: a keyed item starts on its session's key, moved by octaves to fit (voiceTop.keyedBase).
  if (item.more?.key !== undefined) base = keyedBase(base, item.more.key - item.steps[0], lo, hi, range.low, range.high);
  else base = Math.max(range.low - lo, Math.min(range.high - hi, base));
  return item.steps.map((s) => base + s);
}

/** Whether every note of the item fits in this range. */
export function itemFits(item: VocalItem, range: VoiceRange): boolean {
  if (item.kind === 'edge') return true;
  return itemTargets(item, range).every((m) => m >= range.low && m <= range.high);
}

// ------------------------------------------------------------------ grading a take

export interface TakeGrade {
  unclear: boolean;
  /** Barry Harris free choice: the chord the sung note made of the diminished. */
  chordMade?: { kind: 'dom7' | 'm6'; root: number; cents: number };
  score: number; // 0..1 (weighted mean of the metric scores)
  metrics: MetricScore[];
  /** The metric with the lowest score (drives the tip). */
  weakest: MetricKey | null;
  hold?: HoldMetrics;
  melody?: MelodyMetrics;
  glide?: GlideMetrics;
  /** The key notes of a named scale (docs/SPEC-FOCUS-NOTES.md): a missed one keeps the take under its level's pass (underPass). */
  key?: KeyFault;
}
/** A take whose key notes were missed is never a pass: just under the level's own mark (as a song phrase that was not sung). */
export const underPass = (g: TakeGrade, pass: number): TakeGrade => (g.key?.faults ? { ...g, score: Math.min(g.score, Math.round((pass - 0.01) * 1000) / 1000) } : g);
/** The scales an item names, over its notes: up in one and down in another, or a blues run. */
export function sungScales(item: Pick<VocalItem, 'scale' | 'run' | 'steps'>, targets: readonly number[]): { from: number; to: number; root: number; mode: ModeId; tonic?: string }[] {
  if (item.scale) {
    const up = MODE_STEPS[item.scale.up].slice(0, item.scale.notes ?? undefined).length;
    const at = { root: ((targets[0] % 12) + 12) % 12, tonic: item.scale.tonic.replace('b', '♭').replace('#', '♯') };
    return [{ from: 0, to: up, mode: item.scale.up, ...at }, ...(item.scale.down ? [{ from: up, to: targets.length, mode: item.scale.down, ...at }] : [])];
  }
  if (item.run?.shape === 'blues') return [{ from: 0, to: targets.length, root: (((targets[0] - (item.steps?.[0] ?? 0)) % 12) + 12) % 12, mode: 'blues' }];
  return [];
}

export const M = (key: MetricKey, value: number, unit: MetricScore['unit'], score: number, weight: number): MetricScore => ({ key, value: Math.round(value * 10) / 10, unit, score, weight });

export function finish(metrics: MetricScore[], extra: Partial<TakeGrade>): TakeGrade {
  const w = metrics.reduce((a, m) => a + m.weight, 0) || 1;
  const score = metrics.reduce((a, m) => a + m.score * m.weight, 0) / w;
  const weakest = metrics.length ? metrics.reduce((a, m) => (m.score < a.score ? m : a)).key : null;
  return { unclear: false, score: Math.round(score * 1000) / 1000, metrics, weakest, ...extra };
}

export const UNCLEAR: TakeGrade = { unclear: true, score: 0, metrics: [], weakest: null };

/** Grade one hold-type take (hold, straight, vibrato, messa). On-demand rate / width gate the score. */
export function gradeHold(item: VocalItem, frames: SungFrame[], target: number, style: VibratoStyle = 'pop'): TakeGrade {
  const g = gradeHoldRaw(item, frames, target, style);
  if (g.unclear || (item.kind !== 'vibrato-rate' && item.kind !== 'vibrato-width')) return g;
  const key = item.kind === 'vibrato-rate' ? 'vibratoRate' : 'vibratoExtent';
  const k = g.metrics.find((m) => m.key === key)?.score ?? 0;
  return { ...g, score: Math.round(g.score * (0.4 + 0.6 * k) * 1000) / 1000 };
}

/**
 * MEASUREMENT-AUDIT G15: the brightness of one held note — the spectral centroid of its last third against its first
 * third, in % (+ brighter, − darker). Relative within the note only: the phone, its distance and the room move the
 * absolute value, so it is shown as soft information and never scored. Null without enough voiced centroid frames.
 * (Breathiness — HNR / CPP — is left out: a phone microphone's noise floor makes it unreliable.)
 */
export function brightnessChange(frames: SungFrame[]): number | null {
  const vs = frames.filter((f) => f.hz && f.confidence >= 0.8 && f.centroid !== undefined && f.centroid > 0);
  if (vs.length < 30) return null;
  const k = Math.floor(vs.length / 3);
  const md = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1];
  const a = md(vs.slice(0, k).map((f) => f.centroid!));
  const b = md(vs.slice(-k).map((f) => f.centroid!));
  return a > 0 ? Math.round((b / a - 1) * 100) : null;
}

function gradeHoldRaw(item: VocalItem, frames: SungFrame[], target: number, style: VibratoStyle = 'pop'): TakeGrade {
  const h = holdMetrics(frames, target);
  if (h.unclear) return { ...UNCLEAR, hold: h };
  // G15: weight 0 — shown beside the scored metrics, never part of the score
  const bright = brightnessChange(frames);
  const soft: MetricScore[] = bright === null ? [] : [M('brightness', bright, '%', 1, 0)];
  const base: MetricScore[] = [
    M('settle', h.settleMs ?? 1000, 'ms', bandScore(h.settleMs ?? 1000, BANDS.settleMs), 1),
    M('intonation', h.intonation, '¢', bandScore(h.intonation, BANDS.intonation), 2),
    M('duration', h.bestStretchSec, 's', reachScore(h.bestStretchSec, item.seconds * 0.9), 1.5),
  ];
  const vibScores = (w: number) => [
    M('vibratoRate', h.vibrato.rate, 'Hz', h.vibrato.present ? inBandScore(h.vibrato.rate, [5, 6.5], 1.5) : 0, w),
    M('vibratoExtent', h.vibrato.extent, '¢', h.vibrato.present ? inBandScore(h.vibrato.extent, EXTENT_BAND[style], 25) : 0, w),
    M('vibratoRegularity', h.vibrato.regularity * 100, '%', h.vibrato.present ? bandScore(h.vibrato.regularity, BANDS.vibratoRegularity) : 0, w),
  ];
  switch (item.kind) {
    // MEASUREMENT-AUDIT §3: the scoop into a held note (cents in its first 60 ms) is graded and shown, lightly weighted.
    case 'hold':
      return finish([...base, M('drift', h.drift, '¢/s', bandScore(h.drift, BANDS.drift), 1), M('scoop', Math.abs(h.scoop), '¢', bandScore(Math.abs(h.scoop), SCOOP_BANDS), 0.5), ...soft], { hold: h });
    case 'straight':
      return finish([...base, M('stability', h.stability, '¢', h.vibrato.present ? 0 : bandScore(h.stability, BANDS.stability), 2), M('drift', h.drift, '¢/s', bandScore(h.drift, BANDS.drift), 1), M('scoop', Math.abs(h.scoop), '¢', bandScore(Math.abs(h.scoop), SCOOP_BANDS), 0.5), ...soft], { hold: h });
    case 'vibrato-steady':
      return finish([...base, ...vibScores(1.5)], { hold: h });
    case 'vibrato-delayed': {
      const err = h.vibratoOnSec === null ? 9 : Math.abs(h.vibratoOnSec - (item.cueOn ?? 2));
      return finish([...base, ...vibScores(1), M('vibratoCue', err * 1000, 'ms', bandScore(err, BANDS.vibratoCue), 1.5)], { hold: h });
    }
    case 'vibrato-rate':
      return finish(
        [
          ...base.slice(1),
          M('vibratoRate', h.vibrato.rate, 'Hz', h.vibrato.present ? inBandScore(h.vibrato.rate, [(item.vibRate ?? 5.5) - 0.3, (item.vibRate ?? 5.5) + 0.3], 1) : 0, 3),
          M('vibratoJitter', h.vibrato.jitter * 100, '%', h.vibrato.present ? bandScore(h.vibrato.jitter, BANDS.vibratoJitter) : 0, 1.5),
        ],
        { hold: h },
      );
    case 'vibrato-width':
      return finish(
        [
          ...base.slice(1),
          M('vibratoExtent', h.vibrato.extent, '¢', h.vibrato.present ? inBandScore(h.vibrato.extent, WIDTH_BAND[item.vibWidth ?? 'narrow'], 20) : 0, 3),
          M('vibratoShimmer', h.vibrato.shimmer * 100, '%', h.vibrato.present ? bandScore(h.vibrato.shimmer, BANDS.vibratoShimmer) : 0, 1.5),
        ],
        { hold: h },
      );
    case 'vibrato-alternate': {
      // Each cue toggles (straight → vibrato → straight …): the nearest detected change of the right kind.
      const cues = item.cues ?? [];
      const errs = cues.map((c, k) => {
        const want = k % 2 === 0 ? 'vib' : 'straight';
        const near = h.switches.filter((sw) => sw.to === want).map((sw) => Math.abs(sw.at - c));
        return near.length ? Math.min(1.5, ...near) : 1.5;
      });
      const e = errs.length ? mean(errs) : 1.5;
      return finish([...base, M('vibratoCue', e * 1000, 'ms', bandScore(e, BANDS.vibratoCue), 3)], { hold: h });
    }
    case 'vibrato-messa': {
      const [a, b] = h.halves ?? [h.vibrato, h.vibrato];
      const both = a.present && b.present;
      const dRate = both ? Math.abs(a.rate - b.rate) / ((a.rate + b.rate) / 2) : 1;
      const dExt = both ? Math.abs(a.extent - b.extent) / ((a.extent + b.extent) / 2) : 1;
      const cons = Math.max(dRate, dExt);
      return finish(
        [
          ...base,
          M('dynamics', h.loudnessRangeDb, 'dB', reachScore(h.loudnessRangeDb, 6), 1.5),
          M('vibratoConsistency', cons * 100, '%', bandScore(cons, [0.1, 0.2, 0.35]), 2.5),
        ],
        { hold: h },
      );
    }
    case 'vibrato-onoff': {
      const eOn = h.vibratoOnSec === null ? 9 : Math.abs(h.vibratoOnSec - (item.cueOn ?? 2));
      const eOff = h.vibratoOffSec === null ? 9 : Math.abs(h.vibratoOffSec - (item.cueOff ?? 5));
      const e = (eOn + eOff) / 2;
      return finish([...base, ...vibScores(1), M('vibratoCue', e * 1000, 'ms', bandScore(e, BANDS.vibratoCue), 2)], { hold: h });
    }
    case 'messa': {
      // MEASUREMENT-AUDIT B8: messa di voce is soft → loud → soft — the rise AND the fall around a peak in the middle,
      // not just a loudness range (a plain crescendo passed before). The range counted is the smaller of the two sides.
      const sw = swellOf(frames);
      const rise = sw ? Math.min(sw.rise, sw.fall) : 0;
      return finish(
        [
          ...base,
          M('dynamics', rise, 'dB', sw && sw.peakAt >= 0.2 && sw.peakAt <= 0.8 ? reachScore(rise, 6) * (0.5 + 0.5 * sw.mono) : 0, 1.5),
          M('stability', h.maxTrendDev, '¢', bandScore(h.maxTrendDev, [15, 25, 40]), 2),
          ...soft,
        ],
        { hold: h },
      );
    }
    default:
      return finish(base, { hold: h });
  }
}

export function gradeGlide(frames: SungFrame[], from: number, to: number): TakeGrade {
  const g = glideMetrics(frames, from, to);
  if (g.unclear) return { ...UNCLEAR, glide: g };
  return finish(
    [
      M('smoothness', g.jumpiness * 100, '%', bandScore(g.jumpiness, [0.03, 0.1, 0.25]), 1.5),
      M('smoothness', (1 - g.monotonic) * 100, '%', bandScore(1 - g.monotonic, [0.1, 0.2, 0.35]), 1),
      M('landing', g.landing, '¢', bandScore(g.landing, BANDS.landing), 2),
    ],
    { glide: g },
  );
}

/** The gentler bands below LENIENT_BELOW (the pass band itself is passCents). */
const LENIENT = { intonation: [15, 30, 50] as [number, number, number], transitionMs: [150, 300, 550] as [number, number, number], timingMs: [60, 120, 220] as [number, number, number] };

/** The grid a melodic item is sung on (same as the take's pulse): seconds per note. */
export function melodyGrid(item: VocalItem): number {
  if (item.kind === 'scale') return 0.42;
  return item.bpm ? 60 / item.bpm / (item.perBeat ?? 1) : 0.55;
}

export function gradeMelody(item: VocalItem, frames: SungFrame[], targets: number[], grid?: MelodyGrid | null): TakeGrade {
  const lenient = (item.difficulty ?? 1200) < LENIENT_BELOW;
  // Every melody is sung on a pulse now (count-in, click, now-chip), so every melody is timed.
  const m = melodyMetrics(frames, targets, item.ear ? (item.kind === 'rhythmic' || item.kind === 'staccato' ? melodyGrid(item) : undefined) : melodyGrid(item), undefined, passCents(item.difficulty), grid);
  if (m.unclear) return { ...UNCLEAR, melody: m };
  const out: MetricScore[] = [M('hit', m.hit * 100, '%', m.hit, 2.5), M('intonation', m.intonation, '¢', bandScore(m.intonation, lenient ? LENIENT.intonation : BANDS.intonation), lenient ? 0.75 : 1.5)];
  if (item.kind === 'staccato') {
    const scoops = m.notes.filter((n) => n.settleMs !== null).map((n) => n.settleMs!);
    out.push(M('scoop', mean(scoops), 'ms', bandScore(mean(scoops), lenient ? [90, 180, 320] : [60, 120, 220]), lenient ? 1 : 2));
  } else {
    out.push(M('transition', m.transitionMs, 'ms', bandScore(m.transitionMs, lenient ? LENIENT.transitionMs : BANDS.transitionMs), lenient ? 0.75 : 1.5));
    if (item.kind === 'leap') out.push(M('overshoot', m.overshoot, '¢', bandScore(m.overshoot, BANDS.overshoot), lenient ? 0.5 : 1));
    if (item.kind === 'melody' || item.kind === 'scale') out.push(M('legato', m.legato * 100, '%', m.legato, lenient ? 0.5 : 1));
  }
  if (m.timingMs !== null) out.push(M('timing', m.timingMs, 'ms', bandScore(m.timingMs, lenient ? LENIENT.timingMs : BANDS.timingMs), lenient ? 2.5 : 2));
  const key = sungKeyFault(sungScales(item, targets), targets, m.notes.map((n) => !!n.ok));
  const g = finish(out, { melody: m, ...(key.of ? { key } : {}) });
  // Wrong notes dominate: how well you sing the wrong scale should not earn a pass.
  return { ...g, score: Math.round(g.score * (0.4 + 0.6 * m.hit) * 1000) / 1000 };
}

/** A phrase where only some notes carry vibrato: right notes + vibrato exactly where asked. */
export function gradeVibratoNotes(item: VocalItem, frames: SungFrame[], targets: number[]): TakeGrade {
  const m = melodyMetrics(frames, targets, undefined, undefined, passCents(item.difficulty));
  if (m.unclear) return { ...UNCLEAR, melody: m };
  const flags = item.vibNotes ?? [];
  let right = 0;
  let judged = 0;
  m.notes.forEach((n, i) => {
    if (n.start === null) return;
    const next = m.notes.slice(i + 1).find((x) => x.start !== null)?.start ?? Infinity;
    const seg = frames.filter((f) => f.t >= n.start! && f.t < next);
    judged++;
    if (hasVibrato(seg, n.target) === !!flags[i]) right++;
  });
  const placement = judged ? right / targets.length : 0;
  const g = finish(
    [
      M('hit', m.hit * 100, '%', m.hit, 2),
      M('intonation', m.intonation, '¢', bandScore(m.intonation, BANDS.intonation), 1),
      M('vibratoPlacement', placement * 100, '%', placement, 3),
    ],
    { melody: m },
  );
  return { ...g, score: Math.round(g.score * (0.4 + 0.6 * m.hit) * 1000) / 1000 };
}

/** Consistency of vibrato across several notes (rate and width spread): 1 = identical. */
export function vibratoConsistency(takes: { rate: number; extent: number }[]): number {
  if (takes.length < 2) return 1;
  const rs = takes.map((t) => t.rate);
  const es = takes.map((t) => t.extent);
  const spread = Math.max(std(rs) / (mean(rs) || 1), std(es) / (mean(es) || 1));
  return bandScore(spread, [0.08, 0.16, 0.3]);
}

/** Grade any item (range items are graded per note by the caller with `gradeHold`). `grid`: a timed take's grid on the
 *  frames' clock (SPEC-SUNG-TIME §12.3), used by the melodies and sight-singing; without it everything is as before. */
export function gradeTake(item: VocalItem, frames: SungFrame[], range: VoiceRange, style: VibratoStyle = 'pop', noteIndex = 0, grid?: MelodyGrid | null): TakeGrade {
  const targets = itemTargets(item, range);
  switch (item.kind) {
    case 'glide':
      return gradeGlide(frames, targets[0], targets[1]);
    case 'melody':
    case 'leap':
    case 'rhythmic':
    case 'staccato':
    case 'scale':
      return gradeMelody(item, frames, targets, grid);
    case 'range':
      return gradeHold({ ...item, kind: 'hold' }, frames, targets[noteIndex], style);
    case 'vibrato-register':
      return gradeHold({ ...item, kind: 'vibrato-steady' }, frames, targets[noteIndex], style);
    case 'vibrato-notes':
      return gradeVibratoNotes(item, frames, targets);
    case 'harmony-hold': {
      if (item.bh?.mode === 'free' && item.bh.dim) {
        // Free choice: any note a half step from the diminished counts; intonation against that note.
        const base = targets[0];
        const r = dimFreeResult(frames, item.bh.dim.map((x) => base + x));
        if (!r) return { ...UNCLEAR, unclear: false, score: 0, metrics: [M('hit', 0, '%', 0, 1)], weakest: 'hit' };
        const g = gradeHold({ ...item, kind: 'hold' }, frames, nearestMidi(frames), style); // intonation against the chosen semitone
        return { ...g, chordMade: r };
      }
      return gradeHold({ ...item, kind: item.more?.straight ? 'straight' : 'hold' }, frames, targets[0], style);
    }
    case 'harmony-line':
      // SPEC-VOICE-2 §4.7.4 (2421, 2422): the tonic / the 5th held for the whole line — graded as a hold (settle, intonation, steadiness,
      // held for the line's length)
      if (isHoldGen(item.harmonyGen)) {
        const g = gradeHold({ ...item, kind: 'hold', seconds: Math.max(2, item.seconds - 1.5) }, frames, targets[0], style);
        if (g.unclear) return g;
        // Stopping early is not holding under the line: the share held scales the score — counted once, so the
        // duration metric is shown with no weight of its own (review fix 8).
        const held = g.metrics.find((m) => m.key === 'duration')?.score ?? 0;
        const f = finish(g.metrics.map((m) => (m.key === 'duration' ? { ...m, weight: 0 } : m)), { hold: g.hold });
        return { ...g, ...f, score: Math.round(f.score * held * 1000) / 1000 };
      }
      return gradeMelody({ ...item, kind: 'rhythmic' }, frames, targets, grid);
    case 'sight':
      return gradeSight(item, frames, targets, grid);
    case 'ornament':
      return gradeOrnament(item, frames, targets[0]);
    case 'dynamic':
      return gradeDynamic(item, frames, targets[0]);
    default:
      return gradeHold(item, frames, targets[0], style);
  }
}

/** Rule-based tip key from the weakest metric (and its sign). */
export function tipFor(g: TakeGrade): string | null {
  if (g.unclear || !g.weakest) return null;
  const h = g.hold;
  switch (g.weakest) {
    case 'drift':
      return h && h.drift < 0 ? 'tipDriftFlat' : 'tipDriftSharp';
    case 'intonation':
      return (h?.intonation ?? 0) < 0 ? 'tipFlat' : 'tipSharp';
    case 'settle':
    case 'scoop':
      return 'tipSettle';
    case 'stability':
      return 'tipStability';
    case 'duration':
      return 'tipBreath';
    case 'vibratoRate':
      return (h?.vibrato.rate ?? 0) > 6.5 ? 'tipVibFast' : 'tipVibSlow';
    case 'vibratoExtent':
      return 'tipVibExtent';
    case 'vibratoRegularity':
      return 'tipVibEven';
    case 'vibratoCue':
      return 'tipVibCue';
    case 'dynamics':
      return 'tipDynamics';
    case 'smoothness':
      return 'tipGlide';
    case 'landing':
      return 'tipLanding';
    case 'hit':
      return 'tipHit';
    case 'transition':
      return 'tipTransition';
    case 'overshoot':
      return 'tipOvershoot';
    case 'legato':
      return 'tipLegato';
    case 'timing':
      return 'tipTiming';
    case 'vibratoJitter':
    case 'vibratoShimmer':
      return 'tipVibEven';
    case 'vibratoPlacement':
      return 'tipVibPlace';
    case 'vibratoConsistency':
      return 'tipVibConsistent';
    default:
      return null;
  }
}

/** Range evenness for the range map: per note score; evenness = 1 − spread of the scores. */
export function rangeEvenness(scores: number[]): number {
  if (scores.length < 2) return 1;
  return Math.max(0, 1 - (Math.max(...scores) - Math.min(...scores)));
}

// ------------------------------------------------------------------ synthetic tracks (tests, simulator)

export interface SynthOpts {
  seconds?: number;
  fps?: number;
  cents?: number; // static offset
  driftPerSec?: number;
  vibRate?: number;
  vibExtent?: number;
  vibFrom?: number; // seconds
  vibTo?: number;
  jitter?: number; // random wobble amplitude (cents), deterministic
  scoop?: number; // cents at the onset, decaying over 0.12 s
  rmsFrom?: number;
  rmsPeak?: number; // messa di voce: rms peaks in the middle
  seed?: number;
  /** Vibrato only inside these [from, to] windows (s). */
  vibWindows?: [number, number][];
}

/** A synthetic sung note around targetMidi (deterministic). */
export function synthHold(targetMidi: number, o: SynthOpts = {}): SungFrame[] {
  const { seconds = 4, fps = 50, cents = 0, driftPerSec = 0, vibRate = 0, vibExtent = 0, vibFrom = 0, vibTo = Infinity, jitter = 0, scoop = 0, rmsFrom = 0.08, rmsPeak, seed = 1, vibWindows } = o;
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const out: SungFrame[] = [];
  const n = Math.round(seconds * fps);
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    let c = cents + driftPerSec * t + jitter * rnd();
    const inWin = vibWindows ? vibWindows.some(([a, b]) => t >= a && t <= b) : t >= vibFrom && t <= vibTo;
    if (vibExtent && inWin) c += vibExtent * Math.sin(2 * Math.PI * vibRate * (t - vibFrom));
    if (scoop) c += scoop * Math.max(0, 1 - t / 0.12);
    const rms = rmsPeak ? rmsFrom + (rmsPeak - rmsFrom) * Math.sin((Math.PI * i) / n) : rmsFrom;
    out.push({ t: t + 0.3, hz: midiToHz(targetMidi + c / 100), confidence: 0.95, rms });
  }
  return [{ t: 0, hz: null, confidence: 0, rms: 0 }, ...out];
}

/** A synthetic melody: each target for `noteSec`, joined legato (or with gaps). */
export function synthMelody(targets: number[], noteSec = 0.5, o: { fps?: number; cents?: number; gap?: number; overshoot?: number; noteSecs?: number[] } = {}): SungFrame[] {
  const { fps = 50, cents = 0, gap = 0, overshoot = 0 } = o;
  const out: SungFrame[] = [];
  let t = 0.3;
  targets.forEach((m, i) => {
    const n = Math.round((o.noteSecs?.[i] ?? noteSec) * fps);
    const dir = i ? Math.sign(m - targets[i - 1]) : 0;
    for (let k = 0; k < n; k++) {
      const over = dir && overshoot ? overshoot * dir * Math.max(0, 1 - k / (0.1 * fps)) : 0;
      out.push({ t, hz: midiToHz(m + (cents + over) / 100), confidence: 0.95, rms: 0.08 });
      t += 1 / fps;
    }
    if (gap) {
      const g = Math.round(gap * fps);
      for (let k = 0; k < g; k++) {
        out.push({ t, hz: null, confidence: 0, rms: 0 });
        t += 1 / fps;
      }
    }
  });
  return out;
}

/** A synthetic glide (straight line in pitch, or steps when `steps` is set). */
export function synthGlide(from: number, to: number, seconds = 2, o: { fps?: number; steps?: boolean; landing?: number } = {}): SungFrame[] {
  const { fps = 50, steps = false, landing = 0 } = o;
  const out: SungFrame[] = [];
  const n = Math.round(seconds * fps);
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    let m = from + (to - from) * Math.min(1, p / 0.8);
    if (steps) m = Math.round(m);
    if (p >= 0.8) m = to + landing / 100;
    out.push({ t: 0.3 + i / fps, hz: midiToHz(m), confidence: 0.95, rms: 0.08 });
  }
  return out;
}

/** A synthetic phrase: each note for its own length; flagged notes carry vibrato after 0.25 s. */
export function synthVibratoPhrase(targets: number[], secs: number[], vib: boolean[], o: { fps?: number; rate?: number; extent?: number } = {}): SungFrame[] {
  const { fps = 50, rate = 5.6, extent = 32 } = o;
  const out: SungFrame[] = [];
  let t = 0.3;
  targets.forEach((m, i) => {
    const n = Math.round((secs[i] ?? 0.5) * fps);
    for (let k = 0; k < n; k++) {
      const local = k / fps;
      const c = vib[i] && local > 0.25 ? extent * Math.sin(2 * Math.PI * rate * (local - 0.25)) : 0;
      out.push({ t, hz: midiToHz(m + c / 100), confidence: 0.95, rms: 0.08 });
      t += 1 / fps;
    }
  });
  return out;
}

/**
 * Melodic memory and the reference (spec P.9): the first reference is part of the task; every further
 * request to hear it again costs 15 % of the melodic-memory score (never below 40 %). Pitch quality
 * (Vocal technique) is not affected.
 */
export const memoryFactor = (extraReferences: number) => Math.max(0.4, 1 - 0.15 * Math.max(0, extraReferences));

/** The nearest whole MIDI note of a take (its median pitch). */
function nearestMidi(frames: SungFrame[]): number {
  const ms = frames.filter((f) => f.hz && f.confidence >= 0.8).map((f) => hzToMidi(f.hz!)).sort((a, b) => a - b);
  return Math.round(ms[ms.length >> 1] ?? 60);
}
