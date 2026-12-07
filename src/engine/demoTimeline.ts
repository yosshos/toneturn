// The preview ("Listen", the coach's demo) as one timeline, owner 2026-12-05 ("the demo looks odd and its moving squares
// are not in step with the sound"). Pure. The same notes go to the audio engine and to every visual that follows it: each
// note sounds from `start` for `duration` seconds after the preview's time 0, and a visual lights it for exactly that span.
// The visual's clock is the audio clock (PianoEngine.heardNow: the output timestamp), never a timer or a guess.

import type { Drill, DynamicsGoal, ExpNote } from './drills/types';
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

/** Share of a staccato note's written length it is held. */
export const DEMO_STACCATO = 0.45;
const EVEN_VEL: Partial<Record<DynamicsGoal, number>> = { 'even-pp': 0.3, 'even-p': 0.4, 'even-mf': 0.6, 'even-f': 0.82, 'even-ff': 0.92 };

/**
 * Owner 2026-12-06 (the variation layer): the demo plays the dynamics the take asks for — an even level, or the crescendo
 * out to the top note and the diminuendo back (the turning point as analyze.ts grades it: the highest onset), or the
 * reverse; accents stand out over the level. Without a dynamics goal: 0.6, accents 0.78 (as before).
 */
export function demoVelocity(d: Pick<Drill, 'notes' | 'goal' | 'spec'>): (n: ExpNote) => number {
  const g = d.goal.dynamics ?? d.spec.dynamics;
  const accent = (v: number) => (n: ExpNote) => (n.accent ? Math.min(1, Math.max(0.78, v + 0.18)) : v);
  const even = g ? EVEN_VEL[g] : undefined;
  if (even !== undefined) return accent(even);
  if (g === 'cresc' || g === 'dim-cresc') {
    const top = new Map<number, number>();
    for (const n of d.notes) top.set(n.beat, Math.max(top.get(n.beat) ?? -1, n.pitch));
    const onsets = [...top.keys()].sort((a, b) => a - b);
    let peak = 0;
    onsets.forEach((b, k) => top.get(b)! > top.get(onsets[peak])! && (peak = k));
    const last = onsets.length - 1;
    const share = (k: number) => (k <= peak ? (peak > 0 ? k / peak : 1) : last > peak ? (last - k) / (last - peak) : 0);
    const idx = new Map(onsets.map((b, k) => [b, k]));
    return (n) => {
      const s = share(idx.get(n.beat) ?? 0);
      return accent(g === 'cresc' ? 0.38 + 0.47 * s : 0.85 - 0.47 * s)(n);
    };
  }
  return (n) => (n.accent ? 0.78 : 0.6);
}

/** The preview of `d` at `bpm`: every written note at the time a take expects it (expTimeMs: swing, the tempo map). */
export function demoTimeline(d: Drill, bpm: number): DemoTimeline {
  const b = Math.max(DEMO_MIN_BPM, bpm);
  const at = (beat: number) => expTimeMs(d, beat, b) / 1000;
  const vel = demoVelocity(d);
  const hold = (d.goal.articulation ?? d.spec.articulation) === 'staccato' ? DEMO_STACCATO : DEMO_LEGATO;
  const notes: DemoNote[] = d.notes.map((n) => ({
    midi: n.pitch,
    start: at(n.beat),
    duration: Math.max(0.08, (at(n.beat + n.dur) - at(n.beat)) * hold),
    velocity: vel(n),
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
