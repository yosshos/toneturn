// SPEC-PRACTICE-CAPTURE §2 / §3 / §7: the pure parts of the practice capture — the audio clock fitted to the page
// clock (anchors), the onset alignment of a take's microphone audio to its MIDI (the answer key), the session rules,
// the cap plan and the WAV header. No browser APIs, no network: unit-tested in tests/practiceCapture.test.ts.

import { fft } from '../engine/beatTrack';

/** One anchor: [context frame, ctx.getOutputTimestamp().contextTime (s), .performanceTime (ms)]. */
export type Anchor = [number, number, number];

/** A linear map from context frames to performance.now() ms, fitted on the anchors (least squares). */
export interface FrameMap {
  /** performance.now() ms of a context frame. */
  perfOf(frame: number): number;
  /** Audio clock against the page clock, parts per million (+ = the audio clock runs slow). */
  ppm: number;
  /** Largest residual of an anchor (ms): how noisy the timestamps were. */
  resid: number;
}

/** The audio clock (anchors' contextTime) → the page clock (performanceTime), drift included. */
export function mapFrames(anchors: readonly Anchor[], sr: number): FrameMap {
  const pts = anchors.filter((a) => Number.isFinite(a[1]) && Number.isFinite(a[2]) && a[2] > 0);
  let slope = 1;
  let icpt = 0;
  if (pts.length >= 2) {
    const n = pts.length;
    // centred sums (contextTime in ms), so large performance values keep their precision
    const mx = pts.reduce((s, a) => s + a[1] * 1000, 0) / n;
    const my = pts.reduce((s, a) => s + a[2], 0) / n;
    let sxx = 0;
    let sxy = 0;
    for (const a of pts) {
      const dx = a[1] * 1000 - mx;
      sxx += dx * dx;
      sxy += dx * (a[2] - my);
    }
    slope = sxx > 0 ? sxy / sxx : 1;
    // a span too short to see drift (or a broken clock): no drift
    if (!(slope > 0.99 && slope < 1.01)) slope = 1;
    icpt = my - slope * mx;
  } else if (pts.length === 1) icpt = pts[0][2] - pts[0][1] * 1000;
  const perfOfMs = (ms: number) => icpt + slope * ms;
  const resid = pts.reduce((m, a) => Math.max(m, Math.abs(perfOfMs(a[1] * 1000) - a[2])), 0);
  return { perfOf: (frame) => perfOfMs((frame / sr) * 1000), ppm: (slope - 1) * 1e6, resid };
}

/** Float samples → 16-bit PCM (clipped). */
export function toInt16(f: Float32Array): Int16Array {
  const out = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) {
    const v = f[i];
    out[i] = v >= 1 ? 32767 : v <= -1 ? -32768 : (v * 32767) | 0;
  }
  return out;
}

/** The 44-byte header of a mono 16-bit PCM WAV of `frames` samples. */
export function wavHeader(sr: number, frames: number): Uint8Array {
  const h = new Uint8Array(44);
  const v = new DataView(h.buffer);
  const data = frames * 2;
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + data, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, data, true);
  return h;
}

// ── onset alignment (§2 b) ──

export const ALIGN_FFT = 1024;
export const ALIGN_HOP = 128;
/** A take is aligned with at least this many note-ons and a correlation peak this far above the window's median. */
export const ALIGN_MIN_ON = 8;
export const ALIGN_MIN_RATIO = 1.5;
/** Search window around the prior (ms). */
export const ALIGN_LO = -100;
export const ALIGN_HI = 150;
/** Prior without a calibration: mic route minus MIDI route (ms). */
export const ALIGN_PRIOR_MS = 30;

/**
 * Positive spectral flux (log magnitude, Hann window, FFT 1024, hop 128) of a mono signal. Incremental: `push` takes
 * samples as they come (from the stored chunks), so a long take is worked through in idle slices.
 */
export class FluxEnvelope {
  readonly values: number[] = [];
  private buf = new Float64Array(ALIGN_FFT);
  private fill = 0;
  private prev: Float64Array | null = null;
  private re = new Float64Array(ALIGN_FFT);
  private im = new Float64Array(ALIGN_FFT);
  private win = Float64Array.from({ length: ALIGN_FFT }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (ALIGN_FFT - 1)));
  /** Frame (sample index) of the centre of value k: start + k·hop + fft/2. */
  push(x: ArrayLike<number>, scale = 1) {
    for (let i = 0; i < x.length; i++) {
      // a ring of the last 1024 samples
      this.buf[this.fill % ALIGN_FFT] = x[i] * scale;
      this.fill++;
      // a value each hop once the window is full: value k covers samples [k·hop, k·hop + fft)
      if (this.fill >= ALIGN_FFT && (this.fill - ALIGN_FFT) % ALIGN_HOP === 0) this.frame();
    }
  }
  private frame() {
    const { re, im, buf, win } = this;
    const o = this.fill % ALIGN_FFT;
    for (let k = 0; k < ALIGN_FFT; k++) {
      re[k] = buf[(o + k) % ALIGN_FFT] * win[k];
      im[k] = 0;
    }
    fft(re, im);
    const half = ALIGN_FFT / 2;
    const mag = new Float64Array(half);
    let flux = 0;
    for (let k = 1; k < half; k++) {
      mag[k] = Math.log1p(1000 * Math.hypot(re[k], im[k]));
      if (this.prev) {
        const d = mag[k] - this.prev[k];
        if (d > 0) flux += d;
      }
    }
    this.values.push(this.prev ? flux : 0);
    this.prev = mag;
  }
}

/**
 * The sample index flux value k stands for. Value k's window covers [k·hop, k·hop + fft); an onset shows in the log
 * flux as soon as it enters the window's Hann tail, so the peak comes when the onset is about 0.79 of the way in, not
 * at the centre (measured on synthetic piano tones at 16 / 44.1 / 48 kHz: the centre read 0.58 of a half-window early).
 */
export const FLUX_REF = 0.79;
export const fluxFrame = (k: number) => k * ALIGN_HOP + FLUX_REF * ALIGN_FFT;

export interface AlignResult {
  lagMs: number;
  peakRatio: number;
  nOn: number;
}

/**
 * The lag (ms) that best lines the audio's onset function up with the MIDI note-ons: audio time = MIDI time + lag.
 * `fluxAtPerf(perf)` reads the onset function at a performance time (0 outside the audio); the note-ons are a
 * velocity-weighted impulse train on a 1 ms grid; the lag is searched in [prior + lo, prior + hi].
 */
export function alignLag(fluxAtPerf: (perf: number) => number, ons: readonly { perf: number; vel: number }[], priorMs = ALIGN_PRIOR_MS, lo = ALIGN_LO, hi = ALIGN_HI): AlignResult & { aligned: boolean } {
  const nOn = ons.length;
  if (nOn === 0) return { lagMs: priorMs, peakRatio: 0, nOn, aligned: false };
  const scores: number[] = [];
  const grid = ons.map((o) => ({ t: Math.round(o.perf), w: Math.max(1, o.vel) / 127 }));
  for (let L = Math.round(priorMs + lo); L <= Math.round(priorMs + hi); L++) {
    let s = 0;
    for (const g of grid) s += g.w * fluxAtPerf(g.t + L);
    scores.push(s);
  }
  let bi = 0;
  for (let i = 1; i < scores.length; i++) if (scores[i] > scores[bi]) bi = i;
  // sub-millisecond: a parabola through the peak and its neighbours
  let frac = 0;
  if (bi > 0 && bi < scores.length - 1) {
    const [a, b, c] = [scores[bi - 1], scores[bi], scores[bi + 1]];
    const den = a - 2 * b + c;
    if (den < 0) frac = Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / den));
  }
  const sorted = [...scores].sort((x, y) => x - y);
  const med = sorted[Math.floor(sorted.length / 2)];
  const peakRatio = med > 0 ? scores[bi] / med : scores[bi] > 0 ? 99 : 0;
  const lagMs = Math.round((Math.round(priorMs + lo) + bi + frac) * 10) / 10;
  return { lagMs, peakRatio: Math.round(peakRatio * 100) / 100, nOn, aligned: nOn >= ALIGN_MIN_ON && peakRatio >= ALIGN_MIN_RATIO && bi > 0 && bi < scores.length - 1 };
}

/** A reader of a flux envelope at a performance time (linear between values; 0 outside the audio). */
export function fluxReader(values: readonly number[], perfOfFrame: (frame: number) => number): (perf: number) => number {
  if (!values.length) return () => 0;
  const p0 = perfOfFrame(fluxFrame(0));
  const stepMs = (perfOfFrame(fluxFrame(1000)) - p0) / 1000;
  const at = (perf: number) => {
    const x = (perf - p0) / stepMs;
    if (x < 0 || x > values.length - 1) return 0;
    const i = Math.floor(x);
    const f = x - i;
    return values[i] * (1 - f) + (values[i + 1] ?? values[i]) * f;
  };
  return at;
}

/** The session's lag: median of its aligned takes, their spread (MAD), aligned when ≥ 3 lie within ±5 ms of it. */
export function sessionAlign(lags: readonly number[]): { lagMs: number | null; mad: number | null; n: number; aligned: boolean } {
  if (!lags.length) return { lagMs: null, mad: null, n: 0, aligned: false };
  const med = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const m = med([...lags]);
  const mad = med(lags.map((l) => Math.abs(l - m)));
  const near = lags.filter((l) => Math.abs(l - m) <= 5).length;
  return { lagMs: Math.round(m * 10) / 10, mad: Math.round(mad * 10) / 10, n: lags.length, aligned: near >= 3 };
}

// ── sessions and the cap (§2 c, §3) ──

/** A pause longer than this between takes starts a new session (as My recordings, recordings.ts SESSION_GAP_MS). */
export const CAPTURE_SESSION_GAP_MS = 20 * 60_000;

export interface SessionKey {
  micId: string;
  midiDevice: string;
  sampleRate: number;
}

/** Whether a take at `now` opens a new session after `prev` (null = none yet): a 20-minute gap or another device. */
export function sessionOf(prev: (SessionKey & { lastAt: number }) | null, now: number, dev: SessionKey): 'same' | 'new' {
  if (!prev) return 'new';
  if (now - prev.lastAt > CAPTURE_SESSION_GAP_MS) return 'new';
  if (prev.micId !== dev.micId || prev.midiDevice !== dev.midiDevice || prev.sampleRate !== dev.sampleRate) return 'new';
  return 'same';
}

/** The cap: 2 GB. Before each take there must be room for half an hour. */
export const CAPTURE_CAP = 2e9;
export const CAPTURE_ROOM_MS = 30 * 60_000;
/** Below this much free device space the capture pauses (navigator.storage.estimate). */
export const CAPTURE_MIN_FREE = 500e6;

/** Whole sessions to delete, oldest first, so `need` bytes fit under `cap`; the open session is never touched. */
export function capPlan(sessions: readonly { id: string; startedAt: string; bytes: number }[], openId: string | null, cap: number, need: number): string[] {
  let used = sessions.reduce((a, s) => a + s.bytes, 0);
  const out: string[] = [];
  for (const s of [...sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    if (used + need <= cap) break;
    if (s.id === openId) continue;
    out.push(s.id);
    used -= s.bytes;
  }
  return out;
}

/** Bytes of half an hour of 16-bit mono at `sr`. */
export const roomBytes = (sr: number) => Math.round((CAPTURE_ROOM_MS / 1000) * sr * 2);
