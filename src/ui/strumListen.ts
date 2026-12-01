// Strums from the microphone (GUITAR_DEEPENING §6): one open capture with chroma frames; each strum (a jump in loudness)
// is handed over as ~0.5 s of frames from just before its onset, for the chord finder / a strum question to judge.
// The microphone stays open only while the caller's signal is live; nothing is recorded.

import { useEffect, useRef } from 'react';
import { BrowserPitchCapture } from '../speech/pitchCapture';
import { strumSplitter, type StrumFrame } from '../engine/chordFinder';
import type { AccessError } from '../game/adapters';

/** Listen until `signal` aborts; `onStrum` gets each strum's frames (t in ms). Resolves with an access error, if any. */
export async function listenStrums(signal: AbortSignal, onStrum: (frames: StrumFrame[]) => void, onLevel?: (rms: number) => void): Promise<AccessError | null> {
  const cap = new BrowserPitchCapture();
  // The onset / window logic is pure (chordFinder.strumSplitter), so recorded takes are split the same way (tests/corpus).
  const push = strumSplitter(onStrum);
  while (!signal.aborted) {
    const res = await cap.sing({
      signal,
      chroma: true,
      maxMs: 60_000,
      silenceMs: 60_000,
      // Sequence mode with a long tail: a held chord never ends the capture.
      endSilenceMs: 60_000,
      hopMs: 25,
      onFrame: (f) => {
        onLevel?.(f.rms);
        push({ t: f.t * 1000, hz: f.hz, conf: f.confidence, rms: f.rms, chroma: f.chroma });
      },
    });
    if (res.kind === 'error') return res.error;
    if (res.kind === 'aborted') break;
  }
  return null;
}

/** Hook: listen while `on`; the latest `onStrum` is always called (no restart when it changes). */
export function useStrums(on: boolean, onStrum: (frames: StrumFrame[]) => void, onError?: (e: AccessError) => void, onLevel?: (rms: number) => void): void {
  const cb = useRef(onStrum);
  cb.current = onStrum;
  const lv = useRef(onLevel);
  lv.current = onLevel;
  const er = useRef(onError);
  er.current = onError;
  useEffect(() => {
    if (!on) return;
    const ac = new AbortController();
    void listenStrums(ac.signal, (f) => cb.current(f), (r) => lv.current?.(r)).then((e) => e && er.current?.(e));
    return () => ac.abort();
  }, [on]);
}
