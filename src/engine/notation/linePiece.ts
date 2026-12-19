// One staff renderer (owner rule: one shared engine per concern). A short line of notes — a lesson's shown notes, a
// chord, a grand-staff chord, a transcribed phrase — as a Piece, so ScoreView draws it like any piece. Pure.

import type { PitchClass } from '../pitch';
import type { Piece, PieceNote } from '../piece/score';

export type LineClef = 'treble' | 'bass' | 'alto' | 'tenor';

export interface StaffLine {
  /** Sounding MIDI notes, in order (a chord: all of them). */
  notes: readonly number[];
  /** All notes sound together (a whole-note chord). */
  chord?: boolean;
  /** Lengths in quarter beats (default 1 each). */
  durs?: readonly number[];
  /** Where an item is a rest of durs[i] (its note is ignored). */
  rests?: readonly boolean[];
  /** Tied to the next item (same pitch): one written note, drawn split where a bar line or a value needs it. */
  ties?: readonly boolean[];
  keyPc?: PitchClass | null;
  /** Beats per bar: bar lines (absent: the whole line is one bar). */
  meter?: number;
  /** A grand staff: notes from middle C up in the treble (right hand), the rest in the bass (left hand). */
  grand?: boolean;
  /** Pitch classes written as sharps. */
  sharps?: readonly number[];
  /** The time signature when it is not `meter`/4 (6/8: three quarters a bar written [6, 8]). */
  sig?: readonly [number, number];
  /** The words shown where the staff cannot be drawn (a rhythm's names). */
  title?: string;
}

/** The major key a staff's key signature is written for (NoteStaff's keySpec: the tonic letter as a major key), in fifths. */
const FIFTHS: Record<string, number> = { Cb: -7, Gb: -6, Db: -5, Ab: -4, Eb: -3, Bb: -2, F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7 };
export function fifthsOfKey(k: PitchClass | null | undefined): number {
  if (!k) return 0;
  const spec = `${k.letter}${k.acc === -1 ? 'b' : k.acc === 1 ? '#' : ''}`;
  return FIFTHS[spec] ?? 0;
}

const r6 = (x: number) => Math.round(x * 1e6) / 1e6;

/** ScoreView's props for a line: the piece, the upper staff's clef (ScoreView `clef`), and per item of the line the
 *  Piece.notes index it is drawn as (null: a rest; a tied continuation: the note it continues) and its start in beats. */
export function lineScore(l: StaffLine & { clef?: LineClef }): { piece: Piece; clef: LineClef; grand: boolean; noteOf: (number | null)[]; starts: number[]; end: number } {
  const b = build(l);
  return { piece: b.piece, clef: l.grand ? 'treble' : (l.clef ?? 'treble'), grand: !!l.grand, noteOf: b.noteOf, starts: b.starts, end: b.end };
}

/** The line as a Piece (one hand, or two on a grand staff); bars of `meter` beats, the last one as long as what is left. */
export function linePiece(l: StaffLine): Piece {
  return build(l).piece;
}

function build(l: StaffLine): { piece: Piece; noteOf: (number | null)[]; starts: number[]; end: number } {
  const noteOf: (number | null)[] = [];
  const starts: number[] = [];
  const notes: PieceNote[] = [];
  let total: number;
  if (l.chord || l.grand) {
    total = 4;
    for (const m of [...l.notes].sort((a, b) => a - b)) {
      const hand = l.grand && m < 60 ? 'L' : 'R';
      notes.push({ midi: m, start: 0, dur: 4, bar: 0, hand });
    }
    l.notes.forEach(() => (noteOf.push(null), starts.push(0)));
  } else {
    let at = 0;
    let open: PieceNote | null = null;
    l.notes.forEach((m, i) => {
      const d = l.durs?.[i] ?? 1;
      starts.push(r6(at));
      if (l.rests?.[i]) {
        open = null;
        noteOf.push(null);
      } else if (open && open.midi === m) {
        // the note before is tied into this one: one written note
        open.dur = r6(open.dur + d);
        noteOf.push(notes.length - 1);
      } else {
        open = { midi: m, start: r6(at), dur: d, bar: 0, hand: 'R' };
        notes.push(open);
        noteOf.push(notes.length - 1);
      }
      if (!l.ties?.[i]) open = null;
      at = r6(at + d);
    });
    total = Math.max(at, 0.25);
  }
  const per = l.meter && l.meter > 0 ? l.meter : Math.max(1, Math.ceil(total - 1e-6));
  const count = Math.max(1, Math.ceil(total / per - 1e-6));
  const bars = Array.from({ length: count }, (_, k) => {
    const start = k * per;
    const beats = k === count - 1 ? Math.max(0.25, r6(Math.max(total, per * (count - 1) + 0.25) - start)) : per;
    return { number: String(k + 1), start, beats: l.meter ? beats : per, sig: (l.sig ? [l.sig[0], l.sig[1]] : [l.meter ?? per, 4]) as [number, number] };
  });
  for (const n of notes) n.bar = Math.max(0, Math.min(count - 1, Math.floor(n.start / per + 1e-6)));
  const piece: Piece = {
    title: l.title ?? '',
    source: 'midi',
    fifths: fifthsOfKey(l.keyPc),
    bars,
    notes,
    ...(l.sharps?.length ? { sharps: [...l.sharps] } : {}),
  };
  return { piece, noteOf, starts, end: total };
}
