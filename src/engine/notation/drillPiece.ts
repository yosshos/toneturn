// One staff renderer, part 2 (owner rule: one shared engine per concern): a drill take's written notes as a Piece, so the
// drill take can be drawn by ScoreView like any piece. The first step of moving DrillStaff off NoteStaff — the parity test
// (tests/drillStaffParity.test.ts) holds this against what DrillStaff draws today. Pure.
//
// Each graded note keeps one Piece.notes index (`noteOf`), so a result / live mark by drill note is a mark by piece note;
// the other hand of a one-hand step (otherHand.ts) follows as notes of `greyHand` (drawn grey, never graded).

import type { Drill, ExpNote, Hand } from '../drills/types';
import { alongOf, oneHandOf } from '../drills/otherHand';
import type { Piece, PieceNote } from '../piece/score';
import { fifthsOfKey } from './linePiece';
import type { PitchClass } from '../pitch';

const OPP: Record<Hand, Hand> = { R: 'L', L: 'R' } as Record<Hand, Hand>;
const r6 = (x: number) => Math.round(x * 1e6) / 1e6;

/** A drill's key signature name ('C', 'Eb', 'F#') as the tonic the staff writes its signature for (DrillStaff's keyName). */
export function drillKeyPc(sig: string): PitchClass | null {
  return sig === 'C' ? null : { letter: sig[0] as PitchClass['letter'], acc: (sig.includes('b') ? -1 : sig.includes('#') ? 1 : 0) as PitchClass['acc'] };
}

/** Quarter beats per drill beat (an eighth-note meter counts eighths: DrillStaff's qOf). */
export const drillQ = (d: Drill): number => (d.pulse === 8 ? 0.5 : 1);

export interface DrillPiece {
  piece: Piece;
  /** Piece.notes index of each drill.notes index (the graded notes, in order). */
  noteOf: number[];
  /** The hand drawn grey (the other hand of a one-hand step), or null. */
  greyHand: Hand | null;
}

function pieceNote(n: ExpNote, qk: number, hand: Hand): PieceNote {
  return {
    midi: n.pitch,
    start: r6(n.beat * qk),
    dur: r6(n.dur * qk),
    bar: 0,
    hand: hand === 'L' ? 'L' : 'R',
    ...(n.staffVoice ? { voice: n.staffVoice } : {}),
    ...(n.graces?.length ? { graces: n.graces } : {}),
    ...(n.arp ? { arpeggiate: true } : {}),
    ...(n.stac ? { staccato: true } : {}),
    ...(n.accent ? { accent: true } : {}),
    ...(n.ten ? { tenuto: true } : {}),
    ...(n.ferm ? { fermata: true } : {}),
    ...(n.slur !== undefined ? { slur: n.slur } : {}),
    ...(n.hair ? { hair: n.hair } : {}),
    ...(n.dynMark ? { dyn: n.dynMark } : {}),
    ...(n.sub ? { sub: n.sub } : {}),
    ...(n.uc ? { uc: true } : {}),
    ...(n.clef ? { clef: n.clef } : {}),
    ...(n.ott ? { ott: n.ott } : {}),
    ...(n.finger ? { finger: n.finger } : {}),
  };
}

/** The drill's written notes (and its other hand, grey) as a Piece: bars of the drill's meter, its key and signature. */
export function drillPiece(d: Drill): DrillPiece {
  const qk = drillQ(d);
  const asked = oneHandOf(d);
  const greyHand = asked ? OPP[asked] : null;
  const along = greyHand ? alongOf(d) : [];
  const notes: PieceNote[] = d.notes.map((n) => pieceNote(n, qk, n.hand));
  const noteOf = d.notes.map((_, i) => i);
  if (greyHand) for (const a of along) notes.push(pieceNote({ pitch: a.pitch, beat: a.beat, dur: a.dur ?? 1, hand: greyHand }, qk, greyHand));
  const per = (d.meter || 4) * qk;
  const end = Math.max(per, ...notes.map((n) => n.start + n.dur));
  const count = Math.max(1, Math.ceil(end / per - 1e-6));
  const sig: [number, number] = d.pulse === 8 ? [d.meter, 8] : [d.meter || 4, 4];
  for (const n of notes) n.bar = Math.max(0, Math.min(count - 1, Math.floor(n.start / per + 1e-6)));
  const piece: Piece = {
    title: '',
    source: 'midi',
    fifths: fifthsOfKey(drillKeyPc(d.keySig)),
    bars: Array.from({ length: count }, (_, k) => ({ number: String(k + 1), start: k * per, beats: per, sig })),
    notes,
    ...(d.ornaments?.length ? { ornaments: d.ornaments.map((o) => ({ ...o, beat: r6(o.beat * qk), dur: r6(o.dur * qk) })) } : {}),
    ...(d.sharps?.length ? { sharps: [...d.sharps] } : {}),
    ...(d.pedalMarks?.length ? { pedal: d.pedalMarks.map((p) => ({ start: r6(p.start * qk), end: r6(p.end * qk) })) } : {}),
  };
  return { piece, noteOf, greyHand };
}
