// One staff renderer, part 2 (owner rule: one shared engine per concern): a drill take's written notes as a Piece, so the
// drill take is drawn by ScoreView like any piece (staff part 4: TakeStaff draws every keyboard take this way; the parity
// test, tests/drillStaffParity.test.ts, holds it against what the old drill staff drew). Pure.
//
// Each graded note keeps one Piece.notes index (`noteOf`), so a result / live mark by drill note is a mark by piece note;
// the other hand of a one-hand step (otherHand.ts) follows as notes of `greyHand` (drawn grey, never graded).

import type { Drill, ExpNote, Hand } from '../drills/types';
import { alongOf, oneHandOf } from '../drills/otherHand';
import { leadMarks } from '../drills/leadMarks';
import type { Piece, PieceBar, PieceChord, PieceNote } from '../piece/score';
import { fifthsOfKey } from './linePiece';
import type { PitchClass } from '../pitch';
import { hasTimeline, staffLines } from '../drills/timeline';
import { chartChords } from '../chordSpots';

const OPP: Record<Hand, Hand> = { R: 'L', L: 'R' } as Record<Hand, Hand>;
const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
/** A bar's written signature ('5/8') as [beats, unit]. */
const sigOf = (t: string): [number, number] => {
  const [a, b] = t.split('/').map(Number);
  return [a || 4, b || 4];
};

/** A drill's key signature name ('C', 'Eb', 'F#') as the tonic the staff writes its signature for (the take's keyName). */
export function drillKeyPc(sig: string): PitchClass | null {
  return sig === 'C' ? null : { letter: sig[0] as PitchClass['letter'], acc: (sig.includes('b') ? -1 : sig.includes('#') ? 1 : 0) as PitchClass['acc'] };
}

/** Quarter beats per drill beat (an eighth-note meter counts eighths: DrillTake's qOf). */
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
    ...(n.hair && n.hairSeg !== undefined ? { hairSeg: n.hairSeg } : {}),
    ...(n.hair && n.hairText ? { hairText: n.hairText } : {}),
    ...(n.dynMark ? { dyn: n.dynMark } : {}),
    ...(n.sub ? { sub: n.sub } : {}),
    ...(n.uc ? { uc: true } : {}),
    ...(n.clef ? { clef: n.clef } : {}),
    ...(n.ott ? { ott: n.ott } : {}),
    ...(n.finger ? { finger: n.finger } : {}),
    ...(n.spell ? { spell: n.spell } : {}),
  };
}

/** The values a shortened note is written as (a dotted 8th or 16th is a rhythm of its own, never a note let go early). */
const LET_GO = [0.25, 0.5, 1, 1.5, 2, 3, 4];
/** A length on the written grid (32nds), or on a triplet's. */
const onGrid = (x: number): boolean => [8, 3, 6, 12].some((g) => Math.abs(x * g - Math.round(x * g)) < 1e-3);
/**
 * A drill may ask for a note a little shorter than it is written (a comping hit of 0.4 or 0.45 of a beat: an eighth, let go early), and
 * that length was engraved to the letter: an eighth rest, a dotted 16th and a 32nd rest (played review 2026-12-24). The page writes the
 * value it falls short of, by a fifth of it at most, where nothing of its hand starts before that value ends. What is asked and graded is
 * the drill's own length, untouched. In place.
 */
export function writtenLengths(notes: PieceNote[]): void {
  const starts = { R: [] as number[], L: [] as number[] };
  for (const n of notes) starts[n.hand].push(n.start);
  for (const n of notes) {
    if (onGrid(n.dur) || Math.abs(n.start * 4 - Math.round(n.start * 4)) > 1e-3) continue;
    const v = LET_GO.find((x) => x > n.dur);
    if (!v || n.dur < 0.8 * v - 1e-6) continue;
    if (!starts[n.hand].some((s) => s > n.start + 1e-6 && s < n.start + v - 1e-6)) n.dur = v;
  }
}

/**
 * A drill's last note often rings for a whole beat from wherever it falls: from the second triplet of a bar's last beat it ran a third of a
 * beat over the bar line, and the page wrote one more bar for it, a tied dotted 16th and rests (coordinator 2026-12-25). Where such a ring
 * ends off the written grid and nothing else sounds past that bar line, the page ends it at the line. The drill's own length is what is
 * graded. In place.
 */
export function endAtBarLine(notes: PieceNote[], barLines: readonly number[]): void {
  const last = Math.max(0, ...notes.map((n) => n.start + n.dur));
  const line = [...barLines].reverse().find((x) => x < last - 1e-6);
  if (line === undefined || last - line >= 1 || Math.abs((last - line) * 8 - Math.round((last - line) * 8)) < 1e-3) return;
  const over = notes.filter((n) => n.start + n.dur > line + 1e-6);
  if (over.some((n) => n.start > line - 1e-6 || n.start + n.dur < last - 1e-6)) return;
  for (const n of over) n.dur = r6(line - n.start);
}

/**
 * Coordinator 2026-12-21 (fingers-3 "held", a tune's melody over its held chord, k-sharm's block chord under a walking
 * line): a hand whose notes carry no staff voice but hold a note while others start is written in two voices, as the old
 * drill staff drew it — the held notes in one, the notes moving over or under them in the other (the upper line stems
 * up), never the held note cut and tied at every onset of the line. Only a note of a beat or more is held (a trill's or a
 * cross-rhythm's brief overlap stays one voice). In place.
 */
export function heldVoices(notes: PieceNote[]): void {
  for (const h of ['R', 'L'] as const) {
    const hs = notes.filter((n) => n.hand === h);
    if (hs.some((n) => n.voice)) continue; // the drill wrote its voices itself
    const end = (n: PieceNote) => n.start + n.dur;
    const partner = (a: PieceNote, b: PieceNote) => Math.abs(a.start - b.start) < 1e-6 && Math.abs(a.dur - b.dur) < 1e-6;
    const held = hs.filter((a) => a.dur >= 1 - 1e-6 && hs.some((b) => b !== a && !partner(a, b) && b.start > a.start + 1e-6 && b.start < end(a) - 1e-6));
    if (!held.length) continue;
    const H = new Set<PieceNote>();
    for (const a of held) for (const b of hs) if (partner(a, b)) H.add(b);
    const M = hs.filter((b) => !H.has(b) && [...H].some((a) => b.start < end(a) - 1e-6 && end(b) > a.start + 1e-6));
    if (!M.length) continue;
    const mean = (xs: PieceNote[]) => xs.reduce((s, n) => s + n.midi, 0) / xs.length;
    const lower = mean([...H]) < mean(M) ? [...H] : M;
    for (const n of lower) n.voice = 2;
  }
}

/**
 * The drill's written notes (and its other hand, grey) as a Piece: bars of the drill's meter, its key and signature.
 * `written`: semitones from the sound to the written note (a bass drill is written an octave above where it sounds: 12).
 */
export function drillPiece(d: Drill, written = 0): DrillPiece {
  const qk = drillQ(d);
  const asked = oneHandOf(d);
  const greyHand = asked ? OPP[asked] : null;
  const along = greyHand ? alongOf(d) : [];
  const up = (n: ExpNote): ExpNote => (written ? { ...n, pitch: n.pitch + written, ...(n.graces?.length ? { graces: n.graces.map((g) => ({ ...g, pitch: g.pitch + written })) } : {}) } : n);
  // a balance drill's leading notes are not accents: each staff gets its dynamic instead (leadMarks.ts)
  const lead = leadMarks(d);
  const asWritten = (n: ExpNote): ExpNote => (lead ? { ...n, accent: undefined, dynMark: lead.dyn[n.hand] ?? n.dynMark } : n);
  const notes: PieceNote[] = d.notes.map((n) => pieceNote(asWritten(up(n)), qk, n.hand));
  const noteOf = d.notes.map((_, i) => i);
  if (greyHand) for (const a of along) notes.push(pieceNote(up({ pitch: a.pitch, beat: a.beat, dur: a.dur ?? 1, hand: greyHand, ...(a.spell ? { spell: a.spell } : {}) }), qk, greyHand));
  const per = (d.meter || 4) * qk;
  if (!hasTimeline(d)) endAtBarLine(notes, Array.from({ length: 1 + Math.ceil(Math.max(0, ...notes.map((n) => n.start + n.dur)) / per) }, (_, k) => k * per));
  const end = Math.max(per, ...notes.map((n) => n.start + n.dur));
  const count = Math.max(1, Math.ceil(end / per - 1e-6));
  const sig: [number, number] = d.pulse === 8 ? [d.meter, 8] : [d.meter || 4, 4];
  // mixed meters / a tempo map: the timeline's bars (staffLines); else even bars of the meter
  const bars: PieceBar[] = hasTimeline(d)
    ? staffLines(d, Infinity)
        .flatMap((l) => l.bars)
        .map((b, k) => ({ number: String(k + 1), start: r6(b.from), beats: r6(b.len), sig: sigOf(b.cur) }))
    : Array.from({ length: count }, (_, k) => ({ number: String(k + 1), start: k * per, beats: per, sig }));
  const barAt = (q: number) => Math.max(0, bars.findIndex((b, k) => k === bars.length - 1 || q < b.start + b.beats - 1e-6));
  for (const n of notes) n.bar = barAt(n.start);
  writtenLengths(notes);
  heldVoices(notes);
  // a lead sheet's chords, each over the onset it names (chordSpots.chartChords: a bar's symbols share it evenly); a switch
  // drill's scale lane rides in the same row (SPEC-SCALE-SWITCHING §8.3)
  const row = d.chart?.length ? d.chart : d.lane;
  const chords: PieceChord[] = row?.length
    ? chartChords(row, (k) => bars[k]?.start ?? k * per, (k) => bars[k]?.beats ?? per)
        .filter((c) => c.bar < bars.length)
        .map((c) => ({ bar: c.bar, at: r6(c.q - bars[c.bar].start), dur: r6(c.end - c.q), sym: c.sym }))
    : [];
  const piece: Piece = {
    title: '',
    source: 'midi',
    fifths: fifthsOfKey(drillKeyPc(d.keySig)),
    bars,
    notes,
    ...(chords.length ? { chords } : {}),
    ...(d.ornaments?.length ? { ornaments: d.ornaments.map((o) => ({ ...o, pitch: o.pitch + written, beat: r6(o.beat * qk), dur: r6(o.dur * qk) })) } : {}),
    ...(d.sharps?.length ? { sharps: [...d.sharps] } : {}),
    ...(d.pedalMarks?.length ? { pedal: d.pedalMarks.map((p) => ({ start: r6(p.start * qk), end: r6(p.end * qk) })) } : {}),
  };
  return { piece, noteOf, greyHand };
}
