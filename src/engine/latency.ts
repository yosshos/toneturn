// Input latency calibration (owner, 2026-11-07): the player plays along with clicks on the input they use (screen
// tap, MIDI key, microphone); the median offset is that input's delay, removed from every timing judgement. Pure.

import { beatClicks, countInBeats, countInClicks, type TimelineClick } from './drills/timeline';

export type LatencySource = 'tap' | 'midi' | 'mic';

/** The play-along: the tempo, the measured clicks after the count-in, and the warm-up clicks among them that are not measured. */
export const CAL_BPM = 90;
export const CAL_CLICKS = 16;
export const CAL_WARMUP = 4;

export interface LatencyPlan {
  /** The count-in's clicks (the app's standard count-in: whole bars, the device setting) then the CAL_CLICKS clicks of the run. */
  clicks: TimelineClick[];
  /** Counted beats of count-in. */
  countIn: number;
  /** The warm-up clicks at the start of the run (not measured). Offsets are read from the RUN's first click: playTimeline resolves with the heard time of `responseAt`. */
  skip: number;
  /** Seconds from the first count-in click to the run's first click, and to the end of the run. */
  responseAt: number;
  responseEnd: number;
}

/**
 * Owner 2026-12-20: the calibration started its 16 clicks the moment the key was pressed, so the player did not know when
 * to come in. It counts in first like every timed take (the shared count-in, a woodblock; timeline.ts countInBeats), then
 * the 16 clicks of the run, of which the first CAL_WARMUP are warm-up. Pure.
 */
export function latencyPlan(bpm = CAL_BPM): LatencyPlan {
  const beat = 60 / bpm;
  const countIn = countInBeats(4);
  const run = beatClicks(CAL_CLICKS, countIn, beat, 4).map((c) => ({ t: c.t, accent: c.accent }));
  return { clicks: [...countInClicks(countIn, beat, 4), ...run], countIn, skip: CAL_WARMUP, responseAt: countIn * beat, responseEnd: (countIn + CAL_CLICKS + 0.5) * beat };
}

export interface LatencyResult {
  /** Median offset (ms, + = the input arrives late). */
  ms: number;
  /** Spread of the offsets (ms): a large spread means the take was not steady enough to trust. */
  sd: number;
  /** Onsets used. */
  n: number;
  /** Steady enough to save (n ≥ 6 and sd ≤ 35 ms). */
  ok: boolean;
}

/** Offsets of onsets from the nearest click after the first `skip` clicks (warm-up), within ±40 % of a beat. */
export function latencyFrom(firstMs: number, onsetsMs: number[], bpm: number, skip = 4): LatencyResult | null {
  const beat = 60000 / bpm;
  const offs: number[] = [];
  const used = new Set<number>();
  for (const t of onsetsMs) {
    const rel = t - firstMs;
    const k = Math.round(rel / beat);
    if (k < skip || used.has(k)) continue;
    const off = rel - k * beat;
    if (Math.abs(off) >= beat * 0.4) continue;
    used.add(k);
    offs.push(off);
  }
  if (offs.length < 4) return null;
  const sorted = [...offs].sort((a, b) => a - b);
  const med = sorted[Math.floor(sorted.length / 2)];
  // Spread around the median, ignoring the single worst onset (one stray hit should not fail the take).
  const devs = offs.map((o) => Math.abs(o - med)).sort((a, b) => a - b);
  const kept = devs.slice(0, Math.max(1, devs.length - 1));
  const sd = Math.sqrt(kept.reduce((a, d) => a + d * d, 0) / kept.length);
  return { ms: Math.round(med), sd: Math.round(sd), n: offs.length, ok: offs.length >= 6 && sd <= 35 };
}

/** MIDI input itself arrives within a few ms of the key (USB MIDI ≈ 1–5 ms). */
export const MIDI_IN_MS = 3;
/** A play-along median later than this is no human habit (people anticipate a click, they don't lag it by 60 ms). */
export const DEVICE_ONLY_ABOVE = 60;

export interface LatencySplit {
  /** The delay to remove from every timing judgement (ms). */
  deviceMs: number;
  /** The player's own steady early (−) / late (+) habit, reported and never removed; null when it can't be told apart. */
  biasMs: number | null;
}

/**
 * MEASUREMENT-AUDIT B6: the play-along median mixes the device's delay with the player's habit (typically 10–30 ms
 * ahead of a click). The take's clock already starts when the click is HEARD whenever the browser reports its audio
 * output time (piano.heardAt: getOutputTimestamp / outputLatency), and MIDI input arrives in a few ms — so on MIDI
 * with a reported output time the device part is MIDI_IN_MS and the rest is the player's habit: kept in the marks and
 * reported as a finding, not calibrated away. A median above DEVICE_ONLY_ABOVE is an unreported output delay
 * (Bluetooth): the device's. Without a reported output time, and for the microphone and screen taps (whose input delay
 * is real and unknown), the median stays the device's delay as before.
 */
export function splitLatency(medianMs: number, source: LatencySource, outputKnown: boolean): LatencySplit {
  if (source !== 'midi' || !outputKnown || medianMs > DEVICE_ONLY_ABOVE) return { deviceMs: medianMs, biasMs: null };
  return { deviceMs: MIDI_IN_MS, biasMs: Math.round(medianMs - MIDI_IN_MS) };
}

/**
 * Owner 2026-12-09: a take whose notes sit steadily more than DEVICE_ONLY_ABOVE behind the heard click is not a habit
 * (people anticipate a click) but an output delay the route's calibration does not cover — a new speaker or headphones.
 * The marks show it on every note as it is (never taken off); this only decides whether the take offers "Calibrate
 * timing" and names the offset, rounded to 10 ms. `devs`: the right notes' offsets (ms, + = late). Null when fewer than
 * 4, the median is within DEVICE_ONLY_ABOVE, or under three in four notes are late. Pure.
 */
export function outputLagMs(devs: readonly (number | null | undefined)[]): number | null {
  const ds = devs.filter((d): d is number => typeof d === 'number' && Number.isFinite(d)).sort((a, b) => a - b);
  if (ds.length < 4) return null;
  const med = ds[Math.floor(ds.length / 2)];
  if (med <= DEVICE_ONLY_ABOVE) return null;
  return ds.filter((d) => d > 0).length >= ds.length * 0.75 ? Math.round(med / 10) * 10 : null;
}

/** A habit worth naming: at least this far from the click (ms). */
export const HABIT_MS = 10;

/**
 * Owner session 2026-12-13 (G♭, Bluetooth into the ES920): every take sat a steady ~130 ms BEFORE the click — the stored
 * output delay was larger than the link's delay that day. A constant offset is the route, not rushing. ⚙ the gates.
 */
export const STEADY = {
  /** Smaller offsets are a player's habit (people anticipate a click by 10–30 ms): left as they are. */
  MIN_MS: 40,
  /** Beyond this share of a beat it is a beat offset (diagnose/rhythm.ts), not a delay. */
  MAX_BEAT: 0.45,
  /** The onsets' spread around the offset (ms): only a steady take. */
  SD_MAX: 30,
  /** The first quarter of the take sits within this of the offset (present from the first notes). */
  HEAD_MS: 35,
  /** The last quarter against the first: no trend (a growing offset is rushing / dragging, named as before). */
  TREND_MS: 40,
  /** At least this many onsets. */
  MIN_N: 6,
} as const;

export interface SteadyOffset {
  /** The take's constant offset (ms, − = before the click). */
  ms: number;
  /** The onsets' spread around it (ms). */
  sd: number;
}

/**
 * The ONE timing-input rule for every timed module (drills, the piece coach, licks, guitar — all through analyzeTake): a
 * take whose onsets sit at a steady offset from the click (low spread, there from the first notes, no trend) is judged
 * with that offset removed — a sound delay the calibration does not cover. `pts`: the onsets (a chord once) in written
 * order, `t` the written time (ms) and `d` the offset (ms, + = late). Null when the offset is small, noisy, grows over
 * the take, or is a whole beat. Pure.
 */
export function steadyOffset(pts: readonly { t: number; d: number }[], beatMs: number): SteadyOffset | null {
  const ps = pts.filter((p) => Number.isFinite(p.d)).sort((a, b) => a.t - b.t);
  if (ps.length < STEADY.MIN_N) return null;
  const ds = ps.map((p) => p.d);
  const sorted = [...ds].sort((a, b) => a - b);
  const med = sorted[Math.floor(sorted.length / 2)];
  if (Math.abs(med) < STEADY.MIN_MS || Math.abs(med) > STEADY.MAX_BEAT * beatMs) return null;
  const sd = Math.sqrt(ds.reduce((a, d) => a + (d - med) ** 2, 0) / ds.length);
  if (sd > STEADY.SD_MAX) return null;
  const q = Math.max(2, Math.floor(ps.length / 4));
  const avg = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
  const head = avg(ds.slice(0, q));
  const tail = avg(ds.slice(-q));
  if (Math.abs(head - med) > STEADY.HEAD_MS || Math.abs(tail - head) > STEADY.TREND_MS) return null;
  return { ms: Math.round(med), sd: Math.round(sd * 10) / 10 };
}

/** Where a take sits against the click as a whole (its middle onset), whatever its size and spread: what a route that was never calibrated
 *  adds to every note. Null under three onsets, or near half a beat (another beat's note, not a delay). */
export function ownOffset(pts: readonly { d: number }[], beatMs: number): SteadyOffset | null {
  const ds = pts.map((p) => p.d).filter(Number.isFinite).sort((a, b) => a - b);
  if (ds.length < 3) return null;
  const med = ds[ds.length >> 1];
  if (Math.abs(med) < 1 || Math.abs(med) > STEADY.MAX_BEAT * beatMs) return null;
  return { ms: Math.round(med), sd: Math.round(Math.sqrt(ds.reduce((a, d) => a + (d - med) ** 2, 0) / ds.length) * 10) / 10 };
}

/** ⚙ Adaptive calibration (owner 2026-12-13, decision b). */
export const NUDGE = {
  /** Two takes in a row agree within this (ms). */
  AGREE_MS: 25,
  /** Each take's spread at most this (ms). */
  SD_MAX: 25,
  /** One adjustment at most this (ms). */
  CAP_MS: 250,
} as const;

/** One take's steady offset as the adaptive calibration sees it (`clean`: no wrong note, missing note or hesitation). */
export interface SteadyTake {
  ms: number;
  sd: number;
  clean: boolean;
}

/**
 * Two takes in a row with the same steady offset (within NUDGE.AGREE_MS, both with a low spread, both with every note
 * right and no hesitation): the amount to ADD to the route's stored latency (− = the stored delay was too large), capped
 * at NUDGE.CAP_MS. Null otherwise — never from a take with wrong notes or stops. Pure.
 */
export function latencyNudge(prev: SteadyTake | null | undefined, cur: SteadyTake | null | undefined): number | null {
  if (!prev || !cur || !prev.clean || !cur.clean) return null;
  if (prev.sd > NUDGE.SD_MAX || cur.sd > NUDGE.SD_MAX) return null;
  if (Math.sign(prev.ms) !== Math.sign(cur.ms) || Math.abs(prev.ms - cur.ms) > NUDGE.AGREE_MS) return null;
  const ms = Math.round((prev.ms + cur.ms) / 2);
  return Math.max(-NUDGE.CAP_MS, Math.min(NUDGE.CAP_MS, ms));
}

/**
 * One step of the adaptive calibration for a route: the last take's record and this take → the record to keep and the
 * new stored latency (null: unchanged). After an adjustment the record is cleared (the next pair starts afresh), so two
 * agreeing takes move the calibration once. `latencyMs`: the route's stored latency now. Pure.
 */
export function adaptStep(prev: SteadyTake | null, m: Parameters<typeof steadyTakeOf>[0], latencyMs: number): { keep: SteadyTake | null; latencyMs: number | null } {
  const cur = steadyTakeOf(m);
  const n = latencyNudge(prev, cur);
  if (n === null) return { keep: cur, latencyMs: null };
  const to = Math.max(0, Math.round(latencyMs + n));
  return { keep: null, latencyMs: to === Math.round(latencyMs) ? null : to };
}

/** The take's steady offset as the adaptive calibration reads it (null: none, or a take with wrong notes / stops). */
export function steadyTakeOf(m: { steadyOffset?: SteadyOffset; wrong: number; missing: number; hesitations: number; latUncal?: boolean; unmeasured?: unknown[]; feelRule?: true }): SteadyTake | null {
  // (SPEC-VARIATION-STEPS §10.5 guard 3: a time-feel or baseline take is played off the beat on purpose: never a nudge)
  if (!m.steadyOffset || m.latUncal || m.feelRule) return null;
  return { ms: m.steadyOffset.ms, sd: m.steadyOffset.sd, clean: m.wrong === 0 && m.missing === 0 && m.hesitations === 0 };
}

/** The latency to subtract for an input (settings), with the built-in defaults when not calibrated. */
export function inputLatency(s: { tapLatencyMs?: number; midiLatencyMs?: number; micLatencyMs?: number }, source: LatencySource): number {
  if (source === 'tap') return s.tapLatencyMs ?? 0;
  if (source === 'midi') return s.midiLatencyMs ?? 0;
  return s.micLatencyMs ?? 70;
}
