// The take clock (SPEC-CHART-PLAYER §1.4): ONE clock for every timed take on a chart — the count-in and the click through
// piano.playTimeline (the drill take's own path: the count-in in wood, the click under the take), the band under it on
// the same t0, and the cursor read every frame from the moment beat 0 is heard (frameLead: computed for the frame it
// will be seen on). A screen gets `cursorSource` for ScoreView and awaits `run` for the zero it grades against.
// `play` is the same clock for a band that carries its own count-in (chartBacking / styledBacking count in through the one
// time engine): beat 0 is when the band's `zeroBeat` is heard. Screens own no timer: `useClockBeat` re-renders them.

import { useCallback, useEffect, useRef, useState } from 'react';
import { countInBeats } from '../engine/drills/timeline';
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
  /** No count-in (a pass that follows one already counted in): beat 0 is the timeline's start. */
  countIn?: boolean;
  /** Called the moment beat 0 is heard (perf ms): the screen's notes are timed from it while the take runs. */
  onZero?: (perf: number) => void;
}

export interface BandClockRun {
  bpm: number;
  /** The band's events (seconds; its own count-in first). */
  events: NoteEvent[];
  /** Seconds the band lasts. */
  length: number;
  /** The beat of the events that is the take's beat 0 (after the band's count-in). */
  zeroBeat: number;
  /** Quarter beats from beat 0 the cursor runs for. */
  beats: number;
  onZero?: (perf: number) => void;
}

/** The clock's beat as screen state, re-rendered at most once per `1/steps` beat (the one cursor reader for screens that
 *  show a now-cue of their own; ScoreView reads `cursorSource` through it too). Null when the clock is idle. */
export function useClockBeat(source: (() => number | null) | null | undefined, steps = 16): number | null {
  const [beat, setBeat] = useState<number | null>(null);
  useEffect(() => {
    if (!source) return;
    let id = 0;
    let shown = NaN;
    const tick = () => {
      const b = source();
      const q = b === null ? NaN : Math.floor(b * steps) / steps;
      if (!(q === shown || (Number.isNaN(q) && Number.isNaN(shown)))) {
        shown = q;
        setBeat(b === null ? null : q);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [source, steps]);
  return beat;
}

export function useTakeClock(): {
  /** Count-in beats left (shown as a count), or null. */
  counting: number | null;
  running: boolean;
  /** The take's quarter beat now (null before beat 0 and after the end): read by ScoreView every frame. */
  cursorSource: () => number | null;
  /** Run a take: resolves with the perf time beat 0 was heard (null when stopped). */
  run: (o: TakeClockRun) => Promise<number | null>;
  /** Play a band with its own count-in on the same clock: resolves with beat 0's perf time (null when stopped). */
  play: (o: BandClockRun) => Promise<number | null>;
  /** Beat 0 of the take running now (perf ms), or null. */
  zeroNow: () => number | null;
  /** The beat now from beat 0, negative through a band's own count-in (null when idle): a screen's count dots. */
  beatSource: () => number | null;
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
  const zeroNow = useCallback(() => zero.current, []);
  const beatSource = useCallback(() => {
    const z = zero.current;
    if (z === null) return null;
    const now = performance.now();
    const b = (now + lead.current(now) - z) / beatMs.current;
    return b > end.current ? null : b;
  }, []);
  const run = useCallback(async (o: TakeClockRun): Promise<number | null> => {
    stop();
    const ac = new AbortController();
    ctl.current = ac;
    const beatSec = 60 / Math.max(1, o.bpm);
    beatMs.current = beatSec * 1000;
    end.current = o.beats;
    zero.current = null;
    // the one time engine's count-in (whole bars, at least 4 beats, the same at every tempo)
    const ci = o.countIn === false ? 0 : countInBeats(o.meter);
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
        o.onZero?.(perf);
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
  const play = useCallback(async (o: BandClockRun): Promise<number | null> => {
    stop();
    const ac = new AbortController();
    ctl.current = ac;
    const beatSec = 60 / Math.max(1, o.bpm);
    beatMs.current = beatSec * 1000;
    end.current = o.beats;
    zero.current = null;
    setRunning(true);
    let z: number | null = null;
    try {
      await piano.unlock();
      await piano.play(o.events, o.length, ac.signal, (heard) => {
        zero.current = z = heard + o.zeroBeat * beatSec * 1000;
        o.onZero?.(z);
      });
    } catch {
      /* stopped */
    }
    zero.current = null;
    setRunning(false);
    if (ctl.current === ac) ctl.current = null;
    return ac.signal.aborted ? null : z;
  }, [stop]);
  return { counting, running, cursorSource, run, play, zeroNow, beatSource, stop };
}
