// Hear it first (owner 2026-11-21: "there is no point reading an exercise without hearing it"): the written item played
// by the app at a tempo, the score cursor running with it. A Listen button beside Play on every reading take; the
// practice coach plays a new step once by itself before asking for it.
import { useEffect, useRef, useState } from 'react';
import type { Drill } from '../engine/drills/types';
import { isDrumDrill } from '../engine/drills/events';
import { piano } from './services';
import { Icon } from './icons';
import { Button } from './kit';
import { demoEvents, demoFrame, demoPulse, demoOnGrand, demoTimeline, soundingKey, type DemoNote } from '../engine/demoTimeline';
import { demoProgress, demoSounding } from './demoStore';
import { frameLead } from '../engine/playhead';

/** Items with written pitches to hear (not drums, singing, untimed note finding, or empty). */
export const hearable = (d: Drill): boolean => d.notes.length > 0 && !isDrumDrill(d) && !d.sung && !d.untimed && !d.listen;

/** The notes sounding in a preview (null when none is playing): a key lit for exactly its note's duration. */
export type Sounding = readonly DemoNote[] | null;

/** DEV (scratchpad demo-sync): each preview's audio schedule and the frames drawn against it, with the context latencies. */
type SyncLog = { bpm: number; ctxT0: number; grand: boolean; latency: { output: number | null; base: number | null }; notes: { midi: number; start: number; duration: number }[]; frames: { perf: number; heard: number; pos: number; beat: number; sounding: string }[] };

/**
 * Play the item at `bpm`; `onBeat` gets the running written beat (fractional) and -1 at the end; `onSounding` the notes
 * sounding (null at the end). Rejects when aborted.
 * Owner 2026-11-22: the notes sound where a take expects them (expTimeMs: swung 8ths at 2/3 of the beat, the tempo map).
 * Owner 2026-12-05 ("the demo's squares are not in step with the sound; the sound is weird"): the audio and every visual
 * read one timeline (demoTimeline), and each frame reads the audio clock itself - the context time being heard now
 * (PianoEngine.heardNow: the output timestamp, else currentTime less the output latency) minus the preview's time 0 -
 * never a timer or one estimate taken at the start. A piano item plays on the recorded grand: the preview waits (a few
 * seconds at most) for its first layer rather than play the synthesised stand-in.
 */
export async function playDrill(d: Drill, bpm: number, signal: AbortSignal, onBeat?: (b: number) => void, onSounding?: (s: Sounding) => void): Promise<void> {
  await piano.unlock();
  // this preview's own hold on the grand's layers (released by this call alone, even when another preview has started)
  const release = piano.previewHold();
  // (Stop works during the wait for the grand: previewReady gives up on the abort)
  const grand = demoOnGrand(d) && (await piano.previewReady(4000, signal));
  if (signal.aborted) {
    release();
    throw new DOMException('aborted', 'AbortError');
  }
  const tl = demoTimeline(d, bpm);
  let t0: number | null = null;
  let raf = 0;
  // null: the first frame publishes the preview (even before its first note), so the score knows a preview runs
  let lastKey: string | null = null;
  const log: SyncLog | null = import.meta.env.DEV && typeof window !== 'undefined' ? { bpm: tl.bpm, ctxT0: 0, grand, latency: piano.latencies, notes: tl.notes.map((n) => ({ midi: n.midi, start: n.start, duration: n.duration })), frames: [] } : null;
  // what a frame computes is on screen one frame later (React commits after it): the frame shows the audio heard then
  const lead = frameLead();
  const tick = () => {
    const perf = performance.now();
    const ahead = lead(perf);
    const heard = piano.heardNow(perf + ahead);
    if (t0 !== null && heard !== null) {
      const f = demoFrame(d, tl, heard - t0);
      if (f.pos >= 0) onBeat?.(f.beat);
      // the progress line (SPEC-PLAYBACK-VISUAL §2.4): the same timeline's share, ending with the sound
      demoProgress.set({ itemId: d.itemId, share: Math.max(0, Math.min(1, f.pos / tl.length)) });
      const k = soundingKey(f.sounding);
      if (k !== lastKey) {
        lastKey = k;
        // the keyboard strip reads the store itself (its own small commit, the next frame)
        demoSounding.set({ itemId: d.itemId, notes: f.sounding });
        onSounding?.(f.sounding);
      }
      log?.frames.push({ perf, heard, pos: f.pos, beat: f.beat, sounding: k });
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  try {
    await piano.play([...demoEvents(tl, grand), ...demoPulse(d, tl)], tl.length, signal, (_heard, ctxT0) => {
      t0 = ctxT0;
      if (log) log.ctxT0 = ctxT0;
    });
  } finally {
    cancelAnimationFrame(raf);
    onBeat?.(-1);
    if (demoSounding.get()?.itemId === d.itemId) demoSounding.set(null);
    if (demoProgress.get()?.itemId === d.itemId) demoProgress.set(null);
    release();
    onSounding?.(null);
    if (log) ((window as unknown as { __demoSync?: SyncLog[] }).__demoSync ??= []).push(log);
  }
}

/** The Listen button (a toggle: a second tap stops it). */
export function HearButton({ drill, bpm, lang, onBeat, first, onPlay }: { drill: Drill; bpm: number; lang: 'he' | 'en'; onBeat?: (b: number) => void; /** "Listen first" (a new piece's meet page, SPEC-REPERTOIRE-READING §3.1). */ first?: boolean; /** Called when playing starts. */ onPlay?: () => void }) {
  const [on, setOn] = useState(false);
  const ac = useRef<AbortController | null>(null);
  useEffect(() => () => ac.current?.abort(), []);
  if (!hearable(drill)) return null;
  const toggle = () => {
    if (on) return ac.current?.abort();
    const a = new AbortController();
    ac.current = a;
    setOn(true);
    onPlay?.();
    // DEV only (scratchpad demo-sync checks at ♩50 / ♩160): a tempo set on the window
    const devBpm = import.meta.env.DEV ? (window as unknown as { __demoBpm?: number }).__demoBpm : undefined;
    void playDrill(drill, devBpm || bpm, a.signal, onBeat)
      .catch(() => {})
      .finally(() => {
        if (ac.current === a) ac.current = null;
        setOn(false);
      });
  };
  const label = lang === 'he' ? (on ? 'לעצור' : first ? 'להקשיב קודם' : 'להקשיב') : on ? 'Stop' : first ? 'Listen first' : 'Listen';
  return (
    <Button size="md" variant="ghost" className="hear-btn" icon={<Icon k={on ? 'stop' : 'speaker'} size={18} />} onClick={toggle} aria-pressed={on} data-hear={on ? 'on' : 'off'}>
      {label}
    </Button>
  );
}

/**
 * "Listen to bar N" after a missed take (2026-12-10): the bar as written, then what the learner played in it, at the
 * take's tempo - one button (a second tap stops). `mine` is built from the last take's notes, kept in memory only.
 */
export function BarCompareButton({ written, mine, bpm, label, lang }: { written: Drill; mine: Drill; bpm: number; label: string; lang: 'he' | 'en' }) {
  const [on, setOn] = useState(false);
  const ac = useRef<AbortController | null>(null);
  useEffect(() => () => ac.current?.abort(), []);
  const toggle = () => {
    if (on) return ac.current?.abort();
    const a = new AbortController();
    ac.current = a;
    setOn(true);
    void (async () => {
      try {
        await playDrill(written, bpm, a.signal);
        if (!a.signal.aborted && mine.notes.length) await playDrill(mine, bpm, a.signal);
      } catch {
        /* stopped */
      } finally {
        if (ac.current === a) ac.current = null;
        setOn(false);
      }
    })();
  };
  return (
    <Button size="sm" variant="ghost" className="bar-compare" icon={<Icon k={on ? 'stop' : 'speaker'} size={16} />} onClick={toggle} aria-pressed={on} data-bar-compare={on ? 'on' : 'off'}>
      {on ? (lang === 'he' ? 'לעצור' : 'Stop') : label}
    </Button>
  );
}
