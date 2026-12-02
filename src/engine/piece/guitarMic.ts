// A guitar piece by microphone, guided by the score (owner 2026-12-02, the guitar library). Pure.
//
// Polyphonic transcription of a guitar is hard, but in a piece we KNOW which notes should sound when. So for each
// written onset (every voice that starts there: a bass with its melody note is ONE attack on the guitar) we look for
// an attack near its time, then ask which of its written pitches sounded:
//   - the attack: the frame with the largest loudness rise near the written time (as pianoMic.ts); a slurred note
//     (hammer-on / pull-off: no new pluck) is found by its pitch arriving instead;
//   - one written pitch: the pitch read by YIN in the window after the attack (median of the confident frames). YIN's
//     octave slip on low strings is a detector error, not the player's, so the written note an octave off counts;
//     otherwise the chroma (when captured) can still show the written pitch class sounding;
//   - two or more written pitches: the chroma's pitch classes (the ring check), plus the YIN reading for one of them.
// What it never does: report a ringing open string or the previous bass note as a wrong note (strings ring on, so a
// foreign pitch class in the chroma is not evidence of a wrong fret). A wrong note is only reported for a single written
// pitch when YIN reads another pitch confidently and the chroma does not show the written one.
// Output: the played notes the shared take analysis expects (analyzeTake → the piece judge). Limits: pitch classes, not
// octaves, inside a two-voice onset; a very fast passage may merge attacks; tremolo and strummed chords are out of scope
// (the catalogue keeps them off the microphone list).

import type { Drill, PlayedNote } from '../drills/types';
import { expTimeMs } from '../drills/analyze';
import type { GFrame } from '../drills/guitarAnalyze';
import { meanChroma, ringCheck } from '../chroma';

const pcOf = (m: number) => ((Math.round(m) % 12) + 12) % 12;
const midiOf = (hz: number) => 69 + 12 * Math.log2(hz / 440);

/** ⚙ tuning: a confident YIN frame, the loudness rise of a pluck, the quietest pluck. */
export const GMIC = { conf: 0.8, rise: 0.004, floor: 0.01 } as const;

export interface OnsetGroup {
  /** Written time (ms from beat 0 at the take's tempo). */
  t: number;
  pitches: number[];
}

/** The written onsets of a drill: every voice starting at one time is one group (one attack on the guitar). */
export function onsetGroups(drill: Drill, bpm: number): OnsetGroup[] {
  const map = new Map<number, OnsetGroup>();
  for (const n of drill.notes) {
    const key = Math.round(n.beat * 48);
    const g = map.get(key) ?? { t: expTimeMs(drill, n.beat, bpm), pitches: [] };
    if (!g.pitches.includes(n.pitch)) g.pitches.push(n.pitch);
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => a.t - b.t);
}

/** The pluck nearest the written time inside [t − before, t + after]: the frame with the largest loudness rise. */
function pluckNear(frames: GFrame[], t: number, before: number, after: number, notBefore: number): number | null {
  let best: { t: number; rise: number; d: number } | null = null;
  for (let i = 2; i < frames.length; i++) {
    const f = frames[i];
    if (f.t < t - before || f.t > t + after || f.t <= notBefore) continue;
    const prev = Math.min(frames[i - 1].rms, frames[i - 2].rms);
    const rise = f.rms - prev;
    if (rise <= GMIC.rise || f.rms <= GMIC.floor) continue;
    // the bigger rise wins; between similar rises, the one nearer the written time
    const d = Math.abs(f.t - t);
    if (!best || rise > best.rise * 1.25 || (rise > best.rise * 0.8 && d < best.d)) best = { t: f.t, rise, d };
  }
  return best ? best.t : null;
}

/** A slurred note (no pluck): the first confident frame in the window whose pitch is one of the written ones, after a
 *  frame with another pitch. */
function pitchArrival(frames: GFrame[], t: number, before: number, after: number, pitches: number[], notBefore: number): number | null {
  let prev: number | null = null;
  for (const f of frames) {
    if (f.t > t + after) break;
    const m = f.hz && (f.conf ?? 0) > GMIC.conf ? Math.round(midiOf(f.hz)) : null;
    if (f.t >= t - before && f.t > notBefore && m !== null && pitches.includes(m) && prev !== null && prev !== m) return f.t;
    if (m !== null) prev = m;
  }
  return null;
}

/** The median YIN reading (midi, rounded) of the confident frames, or null. */
function yinMedian(win: GFrame[]): number | null {
  const hz = win.filter((f) => f.hz && (f.conf ?? 0) > GMIC.conf).map((f) => midiOf(f.hz!)).sort((a, b) => a - b);
  return hz.length ? Math.round(hz[Math.floor(hz.length / 2)]) : null;
}

/** The written pitch a reading stands for: the same note, or the same note an octave off (YIN's octave slip). */
const sameNote = (read: number, written: number) => read === written || (pcOf(read) === pcOf(written) && Math.abs(read - written) === 12);

/** Score-informed played notes of a guitar take: what the analysis compares with the written notes. */
export function guitarScoreNotes(drill: Drill, bpm: number, frames: GFrame[]): PlayedNote[] {
  const out: PlayedNote[] = [];
  const groups = onsetGroups(drill, bpm);
  const beatMs = 60000 / bpm;
  let lastOn = -Infinity;
  for (let gi = 0; gi < groups.length; gi++) {
    const g = groups[gi];
    const prevT = groups[gi - 1]?.t ?? g.t - 2 * beatMs;
    const nextT = groups[gi + 1]?.t ?? g.t + 2 * beatMs;
    // the search window never reaches half-way to a neighbouring onset (a near note is not this note)
    const before = Math.max(40, Math.min(180, beatMs * 0.4, (g.t - prevT) * 0.5));
    const after = Math.max(60, Math.min(280, (nextT - g.t) * 0.6));
    const on = pluckNear(frames, g.t, before, after, lastOn + 30) ?? pitchArrival(frames, g.t, before, after, g.pitches, lastOn + 30);
    if (on === null) continue; // nothing played → every note of the onset is missed
    lastOn = on;
    const end = Math.min(on + 280, on + Math.max(80, (nextT - g.t) * 0.85));
    const win = frames.filter((f) => f.t >= on + 25 && f.t <= end);
    const read = yinMedian(win);
    const chromas = win.filter((f) => f.chroma).map((f) => f.chroma!);
    const ring = chromas.length ? ringCheck(meanChroma(chromas), g.pitches.map(pcOf)) : null;
    const heard = (p: number) => (read !== null && sameNote(read, p)) || !!ring?.present.includes(pcOf(p));
    const note = (pitch: number): PlayedNote => ({ pitch, on, off: end, vel: 64 });
    if (g.pitches.length === 1) {
      const p = g.pitches[0];
      if (heard(p)) out.push(note(p));
      else if (read !== null) out.push(note(read)); // another pitch, read confidently: a wrong note
      continue;
    }
    // two voices (or a chord): each written pitch the chroma or the YIN reading shows
    for (const p of g.pitches) if (heard(p)) out.push(note(p));
  }
  return out.sort((a, b) => a.on - b.on || a.pitch - b.pitch);
}
