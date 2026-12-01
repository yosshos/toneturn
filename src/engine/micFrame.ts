// One microphone analysis frame from the analysers' current buffers (pitchCapture.ts). Pure, so the same features
// can be computed offline from a recording (tests/corpus: the real-recording regression corpus).

import type { SungFrame } from './sing';
import { rms, spectralCentroid, yin } from './yin';
import { chromaFromSpectrum } from './chroma';
import { bandPowersFromDb } from './drumAcoustic';

export interface MicFrameInput {
  /** Seconds since capture start. */
  t: number;
  /** Inside the ignored lead-in (ignoreFirstMs): pitch and spectra are not read. */
  quiet: boolean;
  /** The pitch analyser's time-domain buffer (2048 / 4096 / 8192 samples). */
  buf: Float32Array;
  sampleRate: number;
  /** Lowest pitch searched by YIN (bass); default YIN's own. */
  minHz?: number;
  /** The long (8192-point) analyser's dB spectrum, when chroma or centroid is asked for. */
  spec?: { db: Float32Array; fftSize: number } | null;
  chroma?: boolean;
  centroid?: boolean;
  /** The short drum-band analyser's dB spectrum (an acoustic kit). */
  bands?: { db: Float32Array; fftSize: number } | null;
}

/** YIN pitch + loudness (on the newest 2048 samples) + the optional chroma / centroid / drum bands. */
export function micFrame(i: MicFrameInput): SungFrame {
  const { buf, sampleRate, quiet } = i;
  // Loudness (onsets) stays on the newest 2048 samples, so a longer pitch window does not smear the attack.
  const recent = buf.length > 2048 ? buf.subarray(buf.length - 2048) : buf;
  const y = yin(buf, sampleRate, { minRms: 0.008, ...(i.minHz ? { minHz: i.minHz } : {}) });
  const f: SungFrame = { t: i.t, hz: quiet ? null : y.hz, confidence: quiet ? 0 : y.confidence, rms: recent === buf ? y.rms : rms(recent) };
  if (i.spec && !quiet) {
    if (i.chroma) f.chroma = chromaFromSpectrum(i.spec.db, sampleRate, i.spec.fftSize);
    if (i.centroid) f.centroid = spectralCentroid(i.spec.db, sampleRate, i.spec.fftSize) ?? undefined;
  }
  if (i.bands && !quiet) f.bands = bandPowersFromDb(i.bands.db, sampleRate, i.bands.fftSize);
  return f;
}
