// Browser PitchCapture: raw mic (no echo cancellation / AGC, which smear sung pitch) → YIN frames.

import type { PitchCapture, SingCaptureResult, SingOptions } from '../game/adapters';
import type { SungFrame } from '../engine/sing';
import { openCapture, stopStream } from './mic';
import { micFrame } from '../engine/micFrame';
import { isPulseFrame, notifyInput } from '../engine/inputCheck';
import { announceSegment, captureTapsOn, captureTapsWantAudio, makeSegment } from './captureTap';
import { blankedAt } from '../engine/clickBlank';

// SPEC-VOICE-2 §5 (`VocalTake.agc`): whether the browser honoured `autoGainControl: false` on the last capture opened
// here (read once, from the track's settings, when the capture opens). undefined = not reported (treated as unmeasured).
let LAST_AGC: boolean | undefined;
/** True when automatic gain control was on in the last sung capture (its takes never feed Expression, §3.2). */
export const lastCaptureAgc = (): boolean | undefined => LAST_AGC;

export class BrowserPitchCapture implements PitchCapture {
  async sing({ signal, maxMs = 4500, silenceMs = 4000, endSilenceMs, hopMs, onCapturing, onFrame, record, ignoreFirstMs = 0, chroma, minHz, fftSize, centroid, bands, blank, blankLatMs = 70 }: SingOptions): Promise<SingCaptureResult> {
    if (signal.aborted) return { kind: 'aborted' };
    const r = await openCapture({ echoCancellation: false, noiseSuppression: false, autoGainControl: false });
    if (!r.ok) return { kind: 'error', error: r.error };
    try {
      const agc = (r.stream.getAudioTracks()[0]?.getSettings?.() as { autoGainControl?: unknown } | undefined)?.autoGainControl;
      LAST_AGC = typeof agc === 'boolean' ? agc : undefined;
    } catch {
      LAST_AGC = undefined;
    }
    if (signal.aborted) {
      stopStream(r.stream);
      return { kind: 'aborted' };
    }
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(r.stream);
    const an = ctx.createAnalyser();
    // Voice / guitar: 2048 samples. Bass (BASS_AUDIT A1): 4096, so a 31–41 Hz period fits the YIN lag range.
    an.fftSize = fftSize === 4096 || fftSize === 8192 ? fftSize : 2048;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    // A second, long analyser for chroma: 8192 points ≈ 6 Hz bins, enough to part the low guitar notes.
    const anC = chroma || centroid ? ctx.createAnalyser() : null;
    if (anC) {
      anC.fftSize = 8192;
      anC.smoothingTimeConstant = 0;
      src.connect(anC);
    }
    const spec = anC ? new Float32Array(anC.frequencyBinCount) : null;
    // Drum bands (an acoustic kit): a short analyser with no smoothing, so each frame shows only the newest ~43 ms.
    const anB = bands ? ctx.createAnalyser() : null;
    if (anB) {
      anB.fftSize = 2048;
      anB.smoothingTimeConstant = 0;
      src.connect(anB);
    }
    const specB = anB ? new Float32Array(anB.frequencyBinCount) : null;
    const frames: SungFrame[] = [];
    const chunks: Blob[] = [];
    let rec: MediaRecorder | null = null;
    // My recordings: a tap (recKeep — a drill take, a game on screen) may ask for this capture's audio too.
    const tapped = captureTapsOn();
    if ((record || (tapped && captureTapsWantAudio())) && typeof MediaRecorder !== 'undefined') {
      try {
        // My recordings (SPEC-PHRASE-STUDIO §6.2): mono Opus / AAC at ~48 kbps, about 0.36 MB a minute.
        try {
          rec = new MediaRecorder(r.stream, { audioBitsPerSecond: 48_000 });
        } catch {
          rec = new MediaRecorder(r.stream);
        }
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        // Tapped: one-second slices, so the audio so far can be read while the capture still runs.
        if (tapped) rec.start(1000);
        else rec.start();
      } catch {
        rec = null;
      }
    }
    const t0 = performance.now();
    const seg = tapped ? makeSegment(t0, rec, chunks) : null;
    if (seg) seg.stream = r.stream;
    if (seg) announceSegment(seg);
    onCapturing?.();

    return new Promise<SingCaptureResult>((resolve) => {
      let firstVoiced = -1;
      let lastVoiced = -1;
      const finish = (res: SingCaptureResult) => {
        clearInterval(timer);
        signal.removeEventListener('abort', onAbort);
        const done = () => {
          stopStream(r.stream);
          void ctx.close();
          seg?.finish();
          resolve(res.kind === 'frames' && chunks.length && record ? { ...res, audio: new Blob(chunks, { type: chunks[0].type }) } : res);
        };
        if (rec && rec.state !== 'inactive') {
          rec.onstop = done;
          rec.stop();
        } else done();
      };
      const onAbort = () => finish({ kind: 'aborted' });
      signal.addEventListener('abort', onAbort, { once: true });
      const timer = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        const t = (performance.now() - t0) / 1000;
        const quiet = t * 1000 < ignoreFirstMs;
        if (anC && spec && !quiet) anC.getFloatFrequencyData(spec);
        if (anB && specB && !quiet) anB.getFloatFrequencyData(specB);
        // The features themselves are pure (micFrame.ts), so the recording corpus (tests/corpus) computes the same.
        let f: SungFrame = micFrame({
          t,
          quiet,
          buf,
          sampleRate: ctx.sampleRate,
          minHz,
          spec: anC && spec ? { db: spec, fftSize: anC.fftSize } : null,
          chroma,
          centroid,
          bands: anB && specB ? { db: specB, fftSize: anB.fftSize } : null,
        });
        // SPEC-SUNG-TIME §4.4: a frame whose analysis window holds one of the app's own clicks is no voice.
        if (blank?.length && blankedAt(t0 + t * 1000, blank, blankLatMs, (an.fftSize / ctx.sampleRate) * 1000)) f = { ...f, hz: null, confidence: 0, blanked: true };
        frames.push(f);
        seg?.frames.push(f);
        // The input check's watchdog: a clear signal reached the microphone.
        if (!quiet && !f.blanked && isPulseFrame(f)) notifyInput('mic');
        onFrame?.(f);
        const voiced = !!f.hz && f.confidence > 0.8;
        if (voiced) {
          if (firstVoiced < 0) firstVoiced = t;
          lastVoiced = t;
        }
        if (endSilenceMs !== undefined) {
          // Sequence: keep listening until the singer stops.
          if (firstVoiced >= 0 && (t - lastVoiced) * 1000 > endSilenceMs) return finish({ kind: 'frames', frames });
        } else {
          // Single note: ~1.6 s of singing, then a short pause (or 2.6 s total).
          if (firstVoiced >= 0 && lastVoiced - firstVoiced > 1.6 && t - lastVoiced > 0.25) return finish({ kind: 'frames', frames });
          if (firstVoiced >= 0 && t - firstVoiced > 2.6) return finish({ kind: 'frames', frames });
        }
        if (firstVoiced < 0 && t * 1000 > silenceMs) return finish({ kind: 'silence' });
        if (t * 1000 > maxMs) return finish(firstVoiced >= 0 ? { kind: 'frames', frames } : { kind: 'silence' });
      }, hopMs ?? 33);
    });
  }
}
