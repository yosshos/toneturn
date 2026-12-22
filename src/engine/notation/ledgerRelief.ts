// Ledger lines on a wide screen (owner 2026-12-22, the piano audits: a four-octave scale hands together drew the left hand
// eight ledger lines up into the right hand's staff). A stretch that would stand on five ledger lines or more is written the
// way an edition writes it: in the other clef, or under an 8va / 8vb line. Pure; the notes keep their indexes, their sound
// and their order — only `clef` / `ott` (piece/score.ts) are added, which ScoreView already draws.
//
// A piece that brings its own clef changes or octave lines (a library score) is the edition's: left as it is.

import type { Piece, PieceNote } from '../piece/score';

type Hand = 'R' | 'L';
interface Way {
  clef: 'treble' | 'bass';
  ott: 0 | 12 | -12;
}
/** Each hand's own way first. */
const WAYS: Record<Hand, readonly Way[]> = {
  R: [{ clef: 'treble', ott: 0 }, { clef: 'treble', ott: 12 }, { clef: 'bass', ott: 0 }],
  L: [{ clef: 'bass', ott: 0 }, { clef: 'treble', ott: 0 }, { clef: 'bass', ott: -12 }, { clef: 'treble', ott: 12 }],
};
/** The diatonic step of a staff's bottom and top line (C4 = 28). */
const LINES: Record<Way['clef'], [number, number]> = { treble: [30, 38], bass: [18, 26] };
/** A semitone's letter within the octave (a black key counts as the letter under it). */
const LETTER = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const stepOf = (midi: number): number => (Math.floor(midi / 12) - 1) * 7 + LETTER[((midi % 12) + 12) % 12];

/** Ledger lines a note stands on in a clef. */
export function ledgersOf(midi: number, clef: Way['clef'], ott = 0): number {
  const s = stepOf(midi - ott);
  const [lo, hi] = LINES[clef];
  return s > hi ? Math.floor((s - hi) / 2) : s < lo ? Math.floor((lo - s) / 2) : 0;
}

/** The most ledger lines a running line may stand on before it changes its writing; one lone chord may stand on one more. */
export const LEDGER_MAX = 4;
/** It goes home where home needs this many or fewer. */
export const LEDGER_HOME = 2;

export function relieveLedgers(piece: Piece): Piece {
  if (piece.notes.some((n) => n.clef || n.ott)) return piece;
  const out: (Partial<PieceNote> | undefined)[] = new Array(piece.notes.length);
  let changed = false;
  for (const h of ['R', 'L'] as const) {
    // the hand's notes a beat at a time (a clef changes on a beat, never inside a beamed group)
    const beats = new Map<number, number[]>();
    piece.notes.forEach((n, i) => {
      if ((n.hand === 'L' ? 'L' : 'R') !== h) return;
      const b = piece.bars[n.bar];
      const k = (b?.start ?? 0) + Math.floor(n.start - (b?.start ?? 0) + 1e-6);
      beats.set(k, [...(beats.get(k) ?? []), i]);
    });
    const ways = WAYS[h];
    const need = (ids: readonly number[], w: Way) => Math.max(...ids.map((i) => ledgersOf(piece.notes[i].midi, w.clef, w.ott)));
    let now = ways[0];
    for (const k of [...beats.keys()].sort((a, b) => a - b)) {
      const ids = beats.get(k)!;
      const onsets = new Set(ids.map((i) => Math.round(piece.notes[i].start * 1e4))).size;
      const limit = onsets > 1 ? LEDGER_MAX : LEDGER_MAX + 1;
      const best = () => ways.reduce((a, w) => (need(ids, w) < need(ids, a) ? w : a), ways[0]);
      if (now !== ways[0] && need(ids, ways[0]) <= LEDGER_HOME) now = ways[0];
      else if (need(ids, now) > limit) now = best();
      if (now === ways[0]) continue;
      changed = true;
      for (const i of ids) out[i] = { ...(now.clef !== ways[0].clef ? { clef: now.clef } : {}), ...(now.ott ? { ott: now.ott } : {}) };
    }
  }
  return changed ? { ...piece, notes: piece.notes.map((n, i) => (out[i] ? { ...n, ...out[i] } : n)) } : piece;
}
