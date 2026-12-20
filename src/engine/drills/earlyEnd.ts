// When a MIDI take may end before its full window (owner 2026-11-27: "a silence before the feedback"). Pure.
//
// The take ends once the LAST written notes have been played and every key is up. The first version read "a key up on a
// note within half a beat of the last written onset", which is true of the notes BEFORE the last one too: a slow take
// (♩ = 30: a 16th is half a second) lifts each key, so the release of the second-to-last 16th armed the 150 ms end, and
// the take stopped before the last note of the passage was played (owner 2026-12-20, Czerny Op. 599 No. 89, bars 1–8 then
// back to 1–8: "the last note of bar 8 is not captured", "3 wrong notes"). The end is now decided on what was PLAYED: every
// written note of the tail (its last half beat) has a played note of its pitch within the matching tolerance. One rule for
// drills, pieces, licks and reading, the take engine's.

import { expTimeMs, isImprovised } from './analyze';
import type { Drill, PlayedNote } from './types';

const EPS = 1e-6;
const mod12 = (n: number): number => ((n % 12) + 12) % 12;

/** A take of this item may end early at all: written pitches are the answer (no improvised bars, landings or chord-tone sets of free choice). */
export const earlyEndOk = (drill: Drill): boolean => drill.notes.length > 0 && !isImprovised(drill) && !drill.notes.some((n) => n.land);

/**
 * True once the written tail of the drill — every note whose onset lies in the last half beat — has been played. A played
 * note answers the written note of its pitch NEAREST to it in time (any octave for a chord-set voicing, as the grader
 * matches it), within half a beat; so a note played earlier in a passage that repeats a pitch (G, D, B, D, G) never stands
 * in for the last one. A passage whose last notes are still to come is never "reached", however long the keys were up
 * between the notes before them.
 */
export function tailPlayed(drill: Drill, bpm: number, played: readonly Pick<PlayedNote, 'pitch' | 'on'>[]): boolean {
  if (!drill.notes.length) return false;
  const beatMs = 60000 / bpm;
  const sets = new Set((drill.goal.chordSets ?? []).map((c) => c.chordId));
  const loose = (e: Drill['notes'][number]) => e.chordId !== undefined && sets.has(e.chordId);
  const written = drill.notes.map((e) => ({ e, t: expTimeMs(drill, e.beat, bpm) }));
  const lastT = written.reduce((m, w) => Math.max(m, w.t), -Infinity);
  const tail = new Set(written.filter((w) => w.t >= lastT - beatMs / 2 - EPS).map((w) => w));
  const answered = new Set<(typeof written)[number]>();
  for (const q of played) {
    let near: (typeof written)[number] | null = null;
    for (const w of written) {
      if (loose(w.e) ? mod12(q.pitch) !== mod12(w.e.pitch) : q.pitch !== w.e.pitch) continue;
      if (!near || Math.abs(q.on - w.t) < Math.abs(q.on - near.t)) near = w;
    }
    if (near && tail.has(near) && Math.abs(q.on - near.t) <= beatMs / 2 + EPS) answered.add(near);
  }
  return answered.size === tail.size;
}
