// The marks a take leaves on the piece's score. Owner 2026-12-03:
// - "check the wrong-note marking again": a right note played early or late was painted the same pink as a wrong note;
// - "show the note I played, like Piano Marvel" and then "make it clear which note should have been played and which
//   one I played": a written note that was NOT played is an empty (hollow) head; the note played instead is a filled
//   red head beside it. Both are red (filled) only when both were played together (A written, A and A♭ played).
// Pure.
import type { NoteResult, TakeMetrics } from '../drills/types';
import { worstMark, type NoteMark } from '../noteMarks';
import type { Piece } from './score';

/**
 * One written note's mark: right = ok; the right pitch off the beat = early / late; nothing of it played (silence, or
 * another pitch in its place) = missed — drawn hollow; 'wrong' (filled red) is kept for a written note that was played
 * together with a wrong one (see scoreTake). `free`: an untimed pass (on the microphone, a slow click to follow): the right pitch is right.
 */
export function markOf(nr: NoteResult, free = false): NoteMark {
  if (nr.ok) return 'ok';
  if (nr.played && nr.played.pitch === nr.exp.pitch && nr.dev !== null) return free ? 'ok' : nr.dev < 0 ? 'early' : 'late';
  return 'missed';
}

const indexOf = (p: Piece, s0: number, pitch: number, beat: number) => p.notes.findIndex((n) => n.midi === pitch && Math.abs(n.start - (beat + s0)) < 1e-3);

/** A wrong key in the take: an extra (matched to nothing), at a beat of the take. */
export type Extra = Pick<NonNullable<TakeMetrics['extras']>[number], 'pitch' | 'beat'>;

/** What the score shows of a take (the marks and the played heads) as one string: two ticks with the same string draw the same. */
export function takeSig(t: { marks: ReadonlyMap<number, NoteMark>; played: ReadonlyMap<number, readonly number[]> }): string {
  let s = '';
  for (const [i, m] of t.marks) s += `${i}${m},`;
  s += '|';
  for (const [i, v] of t.played) s += `${i}:${v.join('.')},`;
  return s;
}

/**
 * The written notes' marks and the keys played instead of / beside them (Piece.notes index → played MIDI, sounding).
 * `from` is the take's first bar (its beats count from there). An extra goes to the written note sounding nearest to it
 * (within a quarter beat); a written note that was itself played then turns red too (both were played).
 */
export function scoreTake(p: Piece, from: number, perNote: readonly NoteResult[], extras: readonly Extra[] = [], free = false): { marks: Map<number, NoteMark>; played: Map<number, number[]> } {
  const marks = new Map<number, NoteMark>();
  const played = new Map<number, number[]>();
  const s0 = p.bars[from]?.start ?? 0;
  const add = (i: number, m: number) => played.set(i, [...(played.get(i) ?? []).filter((x) => x !== m), m]);
  for (const nr of perNote) {
    const idx = indexOf(p, s0, nr.exp.pitch, nr.exp.beat);
    if (idx < 0) continue;
    marks.set(idx, markOf(nr, free));
    if (!nr.ok && nr.played && nr.played.pitch !== nr.exp.pitch) add(idx, nr.played.pitch);
  }
  for (const x of extras) {
    let best = -1;
    let gap = 0.25;
    for (const [idx] of marks) {
      const d = Math.abs(p.notes[idx].start - (x.beat + s0));
      if (d < gap || (best >= 0 && d === gap && Math.abs(p.notes[idx].midi - x.pitch) < Math.abs(p.notes[best].midi - x.pitch))) {
        gap = d;
        best = idx;
      }
    }
    if (best < 0 || p.notes[best].midi === x.pitch) continue;
    add(best, x.pitch);
    const mk = marks.get(best);
    if (mk === 'ok' || mk === 'early' || mk === 'late') marks.set(best, 'wrong');
  }
  return { marks, played };
}

/** The marks only. */
export function scoreMarks(p: Piece, from: number, perNote: readonly NoteResult[]): Map<number, NoteMark> {
  return scoreTake(p, from, perNote).marks;
}

/**
 * Owner 2026-12-13 (Applicatio bar 4: A4 + C5 over a held F♯4): a drawn chord's heads each carry the Piece.notes
 * indexes of THEIR note, so each head is painted with its own mark (a wrong / missed note of a chord on its own head,
 * the right ones green), never the whole chord in one note's colour. `midis`: the drawn heads (sounding, in the order
 * VexFlow's keys were given); `refs`: the notes that start at this event. A head held on (tied) from before takes the
 * note it continues (`origin`), so a held note keeps its mark along its whole length — no head is left plain black.
 * Null when one head starts its own note (the whole note is painted as before), or the refs do not all fall on a head
 * (an ornament's written-out notes).
 */
export function headRefs(midis: readonly number[], refs: readonly number[], notes: readonly { midi: number }[], origin?: (midi: number) => number | undefined): number[][] | null {
  if (midis.length === 1 && refs.length) return null;
  const left = [...refs];
  const out = midis.map((m) => {
    const k = left.findIndex((r) => notes[r]?.midi === m);
    if (k >= 0) return left.splice(k, 1);
    const o = origin?.(m);
    return o === undefined ? [] : [o];
  });
  return left.length || !out.some((x) => x.length) ? null : out;
}

/** A painted head's (or note's) mark: the worst of its notes' marks. */
export function paintMark(refs: readonly number[], marks: ReadonlyMap<number, NoteMark> | undefined): NoteMark {
  return worstMark(refs.map((r) => marks?.get(r)));
}

/** The note a head tied on at `at` continues: the latest note of the hand at that pitch sounding through `at`. */
export function heldOrigin(notes: readonly { midi: number; hand: string; start: number; dur: number }[], hand: string, at: number, midi: number): number | undefined {
  let best: number | undefined;
  notes.forEach((n, i) => {
    if (n.hand === hand && n.midi === midi && n.start < at - 1e-6 && n.start + n.dur > at + 1e-6 && (best === undefined || n.start > notes[best].start)) best = i;
  });
  return best;
}
