// Offline replica of the browser microphone capture (src/speech/pitchCapture.ts) for recorded takes.
//
// What is the same code: the per-frame features (src/engine/micFrame.ts: YIN, RMS, chroma, centroid, drum bands).
// What is emulated here: the Web Audio AnalyserNode (getFloatTimeDomainData = the newest fftSize samples;
// getFloatFrequencyData = Blackman window, FFT, |X| / N, smoothing over calls, 20·log10) and the setInterval clock
// (one frame every hopMs, the analyser's buffer ending on a 128-sample render quantum). Device-side effects (OS
// input processing, the browser's resampling, timer jitter, output latency) are not modelled: the corpus time line
// is the file's own (latency 0).

import { micFrame } from '../../src/engine/micFrame';
import type { SungFrame } from '../../src/engine/sing';

/** The app's analysers run at the AudioContext rate; a recording at another rate is resampled to this first. */
export const CONTEXT_RATE = 48000;
export const isContextRate = (sr: number) => sr === 44100 || sr === 48000;

function fftInPlace(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    const wr = Math.cos(a);
    const wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k + len / 2;
        const vr = re[p] * cr - im[p] * ci;
        const vi = re[p] * ci + im[p] * cr;
        re[p] = re[i + k] - vr;
        im[p] = im[i + k] - vi;
        re[i + k] += vr;
        im[i + k] += vi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}

/** A Web Audio AnalyserNode over a recorded signal (spec: "AnalyserNode", FFT windowing and smoothing). */
export class OfflineAnalyser {
  private win: Float64Array;
  private prev: Float64Array;
  constructor(
    private x: Float32Array,
    readonly fftSize: number,
    readonly smoothingTimeConstant = 0.8,
  ) {
    const N = fftSize;
    this.win = new Float64Array(N);
    // Blackman, alpha 0.16: a0 0.42, a1 0.5, a2 0.08 (over N, not N − 1, as the Web Audio spec writes it).
    for (let i = 0; i < N; i++) this.win[i] = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / N) + 0.08 * Math.cos((4 * Math.PI * i) / N);
    this.prev = new Float64Array(N / 2);
  }
  /** getFloatTimeDomainData: the newest fftSize samples ending at sample `end` (zeros before the file starts). */
  timeDomain(end: number, out = new Float32Array(this.fftSize)): Float32Array {
    const s = end - this.fftSize;
    for (let i = 0; i < this.fftSize; i++) {
      const k = s + i;
      out[i] = k >= 0 && k < this.x.length ? this.x[k] : 0;
    }
    return out;
  }
  /** getFloatFrequencyData at sample `end` (dB, fftSize / 2 bins). */
  frequencyDb(end: number, out = new Float32Array(this.fftSize / 2)): Float32Array {
    const N = this.fftSize;
    const td = this.timeDomain(end);
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = td[i] * this.win[i];
    fftInPlace(re, im);
    const tau = this.smoothingTimeConstant;
    for (let k = 0; k < N / 2; k++) {
      const mag = Math.hypot(re[k], im[k]) / N;
      const v = tau * this.prev[k] + (1 - tau) * mag;
      this.prev[k] = Number.isFinite(v) ? v : 0;
      out[k] = 20 * Math.log10(this.prev[k]);
    }
    return out;
  }
}

export interface CaptureOpts {
  /** setInterval period (ms): 33 for the sing games (default), 25 for drill takes and strum listening. */
  hopMs?: number;
  /** Pitch analyser size: 2048 (voice / guitar, default), 4096 or 8192 (bass). */
  fftSize?: number;
  minHz?: number;
  chroma?: boolean;
  centroid?: boolean;
  bands?: boolean;
  ignoreFirstMs?: number;
}

/** The frames BrowserPitchCapture.sing() would hand to onFrame for this signal (t in seconds from the file start). */
export function captureFrames(x: Float32Array, sampleRate: number, o: CaptureOpts = {}): SungFrame[] {
  const hop = o.hopMs ?? 33;
  const fftSize = o.fftSize === 4096 || o.fftSize === 8192 ? o.fftSize : 2048;
  const an = new OfflineAnalyser(x, fftSize);
  // The long chroma / centroid analyser (8192, no smoothing) and the drum-band analyser (2048, no smoothing).
  const anC = o.chroma || o.centroid ? new OfflineAnalyser(x, 8192, 0) : null;
  const anB = o.bands ? new OfflineAnalyser(x, 2048, 0) : null;
  const buf = new Float32Array(fftSize);
  const spec = anC ? new Float32Array(4096) : null;
  const specB = anB ? new Float32Array(1024) : null;
  const frames: SungFrame[] = [];
  const total = x.length / sampleRate;
  for (let i = 1; ; i++) {
    const t = (i * hop) / 1000;
    if (t > total + 0.1) break;
    // The analyser's buffer advances one render quantum (128 samples) at a time.
    const end = Math.floor((t * sampleRate) / 128) * 128;
    an.timeDomain(end, buf);
    const quiet = t * 1000 < (o.ignoreFirstMs ?? 0);
    if (anC && spec && !quiet) anC.frequencyDb(end, spec);
    if (anB && specB && !quiet) anB.frequencyDb(end, specB);
    frames.push(
      micFrame({
        t,
        quiet,
        buf,
        sampleRate,
        minHz: o.minHz,
        spec: anC && spec ? { db: spec, fftSize: 8192 } : null,
        chroma: o.chroma,
        centroid: o.centroid,
        bands: anB && specB ? { db: specB, fftSize: 2048 } : null,
      }),
    );
  }
  return frames;
}
