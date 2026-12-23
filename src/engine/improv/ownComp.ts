// The learner's own comping under an improvisation (owner 2026-12-22: Improvisation is the right hand's line over the band;
// left-hand roles count in Solo piano). Nothing asks for it, nothing marks it wrong: chords or a bass line under middle C
// are found and leave the take, so the line is judged exactly as if they were not there. What stays in the line: a left hand
// that doubles it (an octave, a 6th or a 10th below, in the same rhythm), and a line that itself goes under middle C. A
// hand rule's take is all line (the left hand alone, or both hands). Pure.

import type { PlayedNote } from '../drills/types';
import { HAND_CARDS } from './lhAccomp';
import type { StageGoal } from './stageMeasure';

/** Under this pitch a note may be comping (middle C, the split the comping hand always had). */
export const COMP_TOP = 60;
/** The share of the notes under it that must read as comping (a chord, or sounding under the line), and how many at least.
 *  (A third: a bass line goes on where the line rests; a single line never sounds under itself.) */
export const COMP_SHARE = 1 / 3;
export const COMP_MIN = 3;

export interface OwnComp {
  /** The take without the comping. */
  line: PlayedNote[];
  /** The comping. */
  comp: ReadonlySet<PlayedNote>;
  /** Another reading of the same take (its unshifted notes) without it. */
  rest: (played: readonly PlayedNote[]) => PlayedNote[];
}

/** Semitones between the hands when both play the line. */
const DOUBLED: ReadonlySet<number> = new Set([12, 24, 8, 9, 15, 16]);
/** A left hand's reach above its lowest note (a rootless voicing goes over middle C). */
const REACH = 14;

/** The comping of a take, or null when what is under middle C is the line itself (or nothing). */
export function ownComp(g: Pick<StageGoal, 'split' | 'constraints'>, bpm: number, played: readonly PlayedNote[], /** Given bars' notes (beats): what is written is never comping. */ written: readonly { beat: number; pitch: number }[] = []): OwnComp | null {
  if (g.split !== undefined || (g.constraints ?? []).some((c) => HAND_CARDS.has(c.card))) return null;
  const beat = 60000 / Math.max(1, bpm);
  const isWritten = (p: PlayedNote) => written.some((n) => n.pitch === p.pitch && Math.abs(n.beat * beat - p.on) <= 0.5 * beat);
  const low = played.filter((p) => p.pitch < COMP_TOP && !isWritten(p));
  const high = played.filter((p) => p.pitch >= COMP_TOP);
  if (low.length < COMP_MIN || !high.length) return null;
  const together = (p: PlayedNote, q: PlayedNote) => Math.abs(q.on - p.on) <= 0.1 * beat;
  // held under the line: a higher note of the line begins well inside it (a single line never does that to itself)
  const heldUnder = (p: PlayedNote) => high.some((q) => q.pitch > p.pitch && q.on >= p.on + 0.25 * beat && q.on <= (p.off ?? p.on) - 0.25 * beat);
  // the left hand doubling the line (an octave or two, a 6th, a 10th below, in its rhythm): the line itself
  const paired = (p: PlayedNote) => low.some((q) => q !== p && together(p, q));
  if (low.filter((p) => !paired(p) && high.some((q) => together(p, q) && DOUBLED.has(q.pitch - p.pitch))).length >= 0.8 * low.length) return null;
  const under = (p: PlayedNote) => high.some((q) => Math.min(p.off ?? p.on, q.off ?? q.on) - Math.max(p.on, q.on) >= 0.25 * beat);
  // (two low notes together with nothing over them are a chord only in a left hand's register: the right hand plays two-note
  // chords around middle C too)
  const chord = (p: PlayedNote) => low.some((q) => q !== p && together(p, q) && Math.min(p.pitch, q.pitch) < 55);
  const comps = new Set(low.filter((p) => under(p) || chord(p)));
  if (comps.size < COMP_MIN || comps.size / low.length < COMP_SHARE) return null;
  const out = new Set<PlayedNote>(low);
  // the chord's own notes from middle C up: inside it (not its top note), held under the line, or its top let go
  // with it while the line around it is well above
  const tops: PlayedNote[] = [];
  const alone = high.filter((p) => !low.some((q) => together(p, q)));
  for (const p of high) {
    const below = low.filter((q) => comps.has(q) && together(p, q));
    if (below.length < 2 || p.pitch - Math.min(...below.map((q) => q.pitch)) > REACH) continue;
    const top = !high.some((q) => q !== p && q.pitch > p.pitch && together(p, q));
    const before = alone.filter((q) => q.on < p.on).at(-1);
    const after = alone.find((q) => q.on > p.on);
    const lineAbove = (!!before || !!after) && [before, after].every((q) => !q || q.pitch >= p.pitch + 4);
    const released = below.every((q) => Math.abs((q.off ?? q.on) - (p.off ?? p.on)) <= 0.15 * beat);
    if (!top || heldUnder(p)) out.add(p);
    else if (lineAbove && released) tops.push(p);
  }
  // (one chord like that may hold a low note of the line; most of them, and it is how he voices them)
  const chords = new Set([...comps].filter((p) => [...comps].filter((q) => together(p, q)).length >= 2).map((p) => Math.round(p.on / (0.2 * beat))));
  if (tops.length * 2 >= chords.size) for (const p of tops) out.add(p);
  // (another reading of the take holds the same notes at other times: the n-th note of each pitch)
  const named = (xs: readonly PlayedNote[]) => {
    const seen = new Map<number, number>();
    return xs.map((p) => {
      const k = seen.get(p.pitch) ?? 0;
      seen.set(p.pitch, k + 1);
      return `${p.pitch}#${k}`;
    });
  };
  const names = named(played);
  const gone = new Set(names.filter((_, i) => out.has(played[i])));
  const rest = (xs: readonly PlayedNote[]) => {
    const ns = named(xs);
    return xs.filter((_, i) => !gone.has(ns[i]));
  };
  return { line: played.filter((p) => !out.has(p)), comp: out, rest };
}
