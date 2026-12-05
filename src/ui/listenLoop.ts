// The microphone frame loop every sung / played-by-ear screen shares (listenLoop). Its own module (startup
// 2026-12-06) so screens on the first chunk do not pull the Flight game in with it; Flight.tsx re-exports it.
import type { SungFrame } from '../engine/sing';
import type { AccessError, PitchCapture } from '../game/adapters';
import { SIMULATED } from './services';

const hzOf = (m: number) => 440 * 2 ** ((m - 69) / 12);

/**
 * Keep listening (long capture windows) until aborted. In the simulator (?sim=1) frames follow `simTarget`.
 * Resolves with an error when the microphone cannot be opened.
 */
export async function listenLoop(cap: PitchCapture, signal: AbortSignal, onFrame: (f: SungFrame) => void, simTarget?: () => number | null, opts: { chroma?: boolean; minHz?: number; fftSize?: number; centroid?: boolean; bands?: boolean } = {}): Promise<AccessError | null> {
  if (SIMULATED) {
    let t = 0;
    await new Promise<void>((resolve) => {
      const id = setInterval(() => {
        if (signal.aborted) {
          clearInterval(id);
          return resolve();
        }
        const m = simTarget?.() ?? null;
        onFrame(m === null ? { t, hz: null, confidence: 0, rms: 0.001 } : { t, hz: hzOf(m + 0.05), confidence: 0.95, rms: 0.1 });
        t += 1 / 30;
      }, 33);
    });
    return null;
  }
  while (!signal.aborted) {
    const r = await cap.sing({ signal, maxMs: 120_000, silenceMs: 120_000, endSilenceMs: 120_000, hopMs: 25, onFrame, chroma: opts.chroma, minHz: opts.minHz, fftSize: opts.fftSize, centroid: opts.centroid, bands: opts.bands });
    if (r.kind === 'error') return r.error;
    if (r.kind === 'aborted') return null;
  }
  return null;
}
