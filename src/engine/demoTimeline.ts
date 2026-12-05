// The preview ("Listen", the coach's demo) as one timeline, owner 2026-12-05 ("the demo looks odd and its moving squares
// are not in step with the sound"). Pure. The same notes go to the audio engine and to every visual that follows it: each
// note sounds from `start` for `duration` seconds after the preview's time 0, and a visual lights it for exactly that span.
// The visual's clock is the audio clock (PianoEngine.heardNow: the output timestamp), never a timer or a guess.

import type { Drill } from './drills/types';
import type { NoteEvent } from './lesson';
import { expTimeMs } from './drills/analyze';
import { cursorBeatAt } from './playhead';
import { isGuitarDrill } from './drills/events';

export interface DemoNote {
  midi: number;
  /** Seconds after the preview's time 0 the note is heard. */
  start: number;
  /** Seconds it sounds (the key is held): 95 % of its written length, at least 80 ms. */
  duration: number;
  velocity: number;
  /** The written note: beat, length (beats), hand and finger. */
  beat: number;
  dur: number;
  hand: 'R' | 'L';
  finger?: number;
}

export interface DemoTimeline {
  bpm: number;
  notes: DemoNote[];
  /** Seconds from time 0 to the end of the last sound (and a short tail). */
  length: number;
}

/** The lowest tempo a preview plays at. */
export const DEMO_MIN_BPM = 30;
/** Share of a note's written length it is held (a hair of air between repeated keys). */
export const DEMO_LEGATO = 0.95;

/** The preview of `d` at `bpm`: every written note at the time a take expects it (expTimeMs: swing, the tempo map). */
export function demoTimeline(d: Drill, bpm: number): DemoTimeline {
  const b = Math.max(DEMO_MIN_BPM, bpm);
  const at = (beat: number) => expTimeMs(d, beat, b) / 1000;
  const notes: DemoNote[] = d.notes.map((n) => ({
    midi: n.pitch,
    start: at(n.beat),
    duration: Math.max(0.08, (at(n.beat + n.dur) - at(n.beat)) * DEMO_LEGATO),
    velocity: n.accent ? 0.78 : 0.6,
    beat: n.beat,
    dur: n.dur,
    hand: n.hand,
    ...(n.finger ? { finger: n.finger } : {}),
  }));
  const length = Math.max(at(d.beats), ...notes.map((n) => n.start + n.duration)) + 0.25;
  return { bpm: b, notes, length };
}

/** A piano drill's preview is played on the recorded grand (guitar and bass items keep their own sound, an item with its
 *  own sound — the tonewheel organ — keeps it). */
export const demoOnGrand = (d: Drill): boolean => !isGuitarDrill(d) && !d.sound;

/** The audio events of the timeline: exactly its notes (the unit test locks this). */
export function demoEvents(tl: DemoTimeline, grand: boolean): NoteEvent[] {
  return tl.notes.map((n) => ({ midi: n.midi, start: n.start, duration: n.duration, velocity: n.velocity, ...(grand ? { inst: 'grand' as const } : {}) }));
}

/** What the preview shows `pos` seconds after its time 0 is heard: the cursor's written beat, and the notes sounding. */
export interface DemoFrame {
  pos: number;
  beat: number;
  /** The notes sounding now, in time order (a key lit for exactly its note's duration). */
  sounding: DemoNote[];
}

export function demoFrame(d: Drill, tl: DemoTimeline, pos: number): DemoFrame {
  const sounding = tl.notes.filter((n) => pos >= n.start - 1e-9 && pos < n.start + n.duration - 1e-9);
  return { pos, beat: Math.max(0, cursorBeatAt(d, tl.bpm, pos * 1000)), sounding };
}

/** A short key for the sounding set (the screen updates only when it changes). */
export const soundingKey = (ns: readonly Pick<DemoNote, 'midi' | 'start'>[]): string => ns.map((n) => `${n.midi}@${n.start.toFixed(3)}`).join(',');
