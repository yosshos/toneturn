// The take clock (SPEC-CHART-PLAYER §1.4): one clock for a timed take — the count-in and the click through
// piano.playTimeline (the drill take's own path: the count-in in wood, the click under the take), the band under it on
// the same t0, and the cursor read every frame from the moment beat 0 is heard (frameLead: computed for the frame it
// will be seen on). A screen gets `cursorSource` for ScoreView and awaits `run` for the zero it grades against.

import { useCallback, useEffect, useRef, useState } from 'react';
import { countInAt } from '../engine/drills/timeline';
import { frameLead } from '../engine/playhead';
import type { NoteEvent } from '../engine/lesson';
import { piano } from './services';

export interface TakeClockRun {
  bpm: number;
  /** Quarter beats of the take (after the count-in). */
  beats: number;
  /** Beats a bar (the click's accent). */
  meter: number;
  /** The band, times in seconds from beat 0. */
  band?: NoteEvent[];
  /** An untimed pass: no click under the take (the count-in still sounds). */
  noClick?: boolean;
}

export function useTakeClock(): {
  /** Count-in beats left (shown as a count), or null. */
  counting: number | null;
  running: boolean;
  /** The take's quarter beat now (null before beat 0 and after the end): read by ScoreView every frame. */
  cursorSource: () => number | null;
  /** Run a take: resolves with the perf time beat 0 was heard (null when stopped). */
  run: (o: TakeClockRun) => Promise<number | null>;
  stop: () => void;
} {
  const [counting, setCounting] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const zero = useRef<number | null>(null);
  const end = useRef(0);
  const beatMs = useRef(500);
  const lead = useRef(frameLead());
  const ctl = useRef<AbortController | null>(null);
  const stop = useCallback(() => {
    ctl.current?.abort();
    ctl.current = null;
  }, []);
  useEffect(() => stop, [stop]);
  const cursorSource = useCallback(() => {
    const z = zero.current;
    if (z === null) return null;
    const now = performance.now();
    const b = (now + lead.current(now) - z) / beatMs.current;
    return b < 0 || b > end.current ? null : b;
  }, []);
  const run = useCallback(async (o: TakeClockRun): Promise<number | null> => {
    stop();
    const ac = new AbortController();
    ctl.current = ac;
    const beatSec = 60 / Math.max(1, o.bpm);
    beatMs.current = beatSec * 1000;
    end.current = o.beats;
    zero.current = null;
    // the one time engine's count-in (a bar, two when a beat is slower than 1 s)
    const ci = countInAt(o.bpm, o.meter);
    const clicks: { t: number; accent: boolean; count?: boolean; soft?: boolean; silent?: boolean }[] = [];
    for (let k = 0; k < ci; k++) clicks.push({ t: k * beatSec, accent: k % o.meter === 0, count: true });
    for (let k = 0; k < Math.ceil(o.beats - 1e-6); k++) clicks.push({ t: (ci + k) * beatSec, accent: k % o.meter === 0, soft: k % o.meter !== 0, ...(o.noClick ? { silent: true } : {}) });
    setRunning(true);
    setCounting(ci);
    let z: number | null = null;
    try {
      await piano.unlock();
      await piano.wakeOutput();
      const tl = piano.playTimeline({ clicks, wood: [], responseAt: ci * beatSec, responseEnd: (ci + o.beats) * beatSec + 0.3 }, ac.signal, (i) => setCounting(i < ci ? ci - i : null), (perf) => {
        zero.current = z = perf;
        setCounting(null);
      });
      // the band on the same t0 (play schedules 0.06 s after now, the timeline 0.12 s)
      if (o.band?.length) void piano.play(o.band.map((e) => ({ ...e, start: e.start + 0.06 + ci * beatSec })), 0.06 + (ci + o.beats) * beatSec + 0.3, ac.signal).catch(() => {});
      await tl;
    } catch {
      z = null;
    }
    zero.current = null;
    setCounting(null);
    setRunning(false);
    if (ctl.current === ac) ctl.current = null;
    return ac.signal.aborted ? null : z;
  }, [stop]);
  return { counting, running, cursorSource, run, stop };
}
