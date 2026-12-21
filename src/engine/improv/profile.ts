// SPEC-IMPROV-FOLD §14.5 (owner 2026-12-20): the playing-profile seed — per improvisation take, four numbers about the line
// the learner played, stored in the take log (the device stage log and the take's server detail `ss.pf`). No screen reads
// them yet; they are the data a later "how you play" profile is built from. Pure; never moves a verdict.
//   ct     chord tones on the strong beats / strong-beat notes (the stage measure's own count), null without strong beats;
//   range  lowest to highest note of the line (semitones);
//   rhy    rhythmic variety: the distinct gaps between the line's onsets, on a 1/12-beat grid (a line of even eighths = 1);
//   motif  motif repeats: the share of the line's 4-note interval shapes (transposition-free) heard again later in the take;
//   orn    ornament use (owner 2026-12-21): the share of the line's notes with a grace note (improv/graces.ts) — a stat only.

import type { CapturedNote, StageMeasure } from './stageMeasure';
import { graceTargets } from './graces';

export interface PlayingProfile {
  ct: number | null;
  range: number;
  rhy: number;
  motif: number | null;
  /** Graced notes / line notes (absent without a tempo). */
  orn?: number;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/** The line's notes: the right hand's (or every note when no hand was read), one per onset (the top note). */
function lineOf(notes: readonly CapturedNote[]): { beat: number; midi: number }[] {
  const rh = notes.filter((n) => n.hand === 'R' && !n.elsewhere);
  const src = rh.length ? rh : notes.filter((n) => !n.elsewhere && n.hand !== 'L');
  const by = new Map<number, { beat: number; midi: number }>();
  for (const n of src) {
    const k = Math.round(n.beat * 24);
    const was = by.get(k);
    if (!was || n.midi > was.midi) by.set(k, { beat: n.beat, midi: n.midi });
  }
  return [...by.values()].sort((a, b) => a.beat - b.beat);
}

/** The take's playing profile; null under 4 line notes. */
export function playingProfile(m: Pick<StageMeasure, 'strong'>, notes: readonly CapturedNote[], bpm?: number): PlayingProfile | null {
  // the graces ride on their notes: the line is read without them (a crushed note is not a step of the line)
  const rh = notes.filter((n) => n.hand !== 'L');
  const gr = bpm ? graceTargets(rh, bpm) : rh.map(() => -1);
  const graced = new Set(gr.filter((j) => j >= 0)).size;
  const line = lineOf(rh.filter((_, i) => gr[i] < 0));
  if (line.length < 4) return null;
  const ps = line.map((n) => n.midi);
  const iois = new Set<number>();
  for (let i = 1; i < line.length; i++) {
    const d = Math.round((line[i].beat - line[i - 1].beat) * 12);
    if (d > 0 && d <= 48) iois.add(d);
  }
  const shapes = ps.slice(3).map((_, i) => `${ps[i + 1] - ps[i]},${ps[i + 2] - ps[i + 1]},${ps[i + 3] - ps[i + 2]}`);
  const back = shapes.filter((s, i) => shapes.indexOf(s, i + 4) >= 0).length;
  return {
    ct: m.strong.of ? r2(m.strong.ok / m.strong.of) : null,
    range: Math.max(...ps) - Math.min(...ps),
    rhy: iois.size,
    motif: shapes.length >= 4 ? r2(back / shapes.length) : null,
    ...(bpm ? { orn: r2(graced / line.length) } : {}),
  };
}
