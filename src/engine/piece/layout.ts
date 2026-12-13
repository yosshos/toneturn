// Score layout (0.49, PLAN §2.1): a Piece as engraving-ready bars — per bar and hand, chords and rests in standard
// note values (whole … sixteenth, dotted), long notes split with ties, gaps filled with rests. Pure; the ScoreView
// draws it with VexFlow. Onsets are quantised to a 16th (triplets are rounded — later).

import type { Piece, PieceHand, PieceNote } from './score';
import type { OrnKind } from '../ornaments';
import type { Grace } from '../drills/types';

export interface LayoutEv {
  /** Onset inside the bar (quarter beats). */
  at: number;
  /** Written length (quarter beats): one standard value. */
  dur: number;
  /** MIDI notes (empty = a rest). */
  midis: number[];
  /** Indexes into Piece.notes of the notes that start here (for marks and following). */
  refs: number[];
  /** Tied to the next event of the same hand (a long note split by a value or the bar line). */
  tie: boolean;
  /** This event continues a tie (no new attack). */
  cont?: boolean;
  /** Only these heads are tied into the next event (a note held on in its voice while others move; `tie` is false). */
  tieHeads?: number[];
  /** Heads of this event held on, tied, from the event before (it has new attacks too, so it is not `cont`). */
  heldIn?: number[];
  /** An ornament sign over the head (Piece.ornaments): `refs` are its written-out notes. */
  orn?: OrnKind;
  /** Grace notes drawn small before the head (they are not in `refs`: never a graded note of their own). */
  graces?: Grace[];
  /** Under an arpeggio sign (MusicXML <arpeggiate>): a chord of two notes or more drawn with the wavy roll line. */
  arpeggiate?: boolean;
  /** Under an octave-shift line (PieceNote.ott): drawn `ott` semitones below the sounding `midis`, with the mark. */
  ott?: number;
}
export interface LayoutBar {
  index: number;
  number: string;
  beats: number;
  sig: [number, number];
  /** Each hand's only voice, or its voice 1 (stems up) when it has two. */
  hands: Record<PieceHand, LayoutEv[]>;
  /** A hand's voice 2 (stems down), when the hand has two voices. */
  hands2?: Partial<Record<PieceHand, LayoutEv[]>>;
}

const Q = 0.25;
const q = (x: number) => Math.round(x / Q) * Q;
/** Standard written values (quarter beats), longest first. */
export const VALUES = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.375, 0.25];
export const VF_DUR: Record<number, { d: string; dots: number }> = {
  4: { d: 'w', dots: 0 },
  3: { d: 'h', dots: 1 },
  2: { d: 'h', dots: 0 },
  1.5: { d: 'q', dots: 1 },
  1: { d: 'q', dots: 0 },
  0.75: { d: '8', dots: 1 },
  0.5: { d: '8', dots: 0 },
  0.375: { d: '16', dots: 1 },
  0.25: { d: '16', dots: 0 },
};

/** Split a length into standard values, aligned so that a value never crosses a beat it should not (simple rule:
 * greedy longest that fits and keeps the position on a grid of that value's own size when ≥ 1 beat). */
export function splitDur(at: number, len: number): number[] {
  const out: number[] = [];
  let pos = at;
  let left = q(len);
  let guard = 0;
  while (left > 1e-6 && guard++ < 64) {
    // values shorter than a beat do not cross the beat; longer ones start on a beat
    const fits = (x: number) => (x < 1 ? Math.floor(pos + 1e-6) === Math.floor(pos + x - 1e-6) : Math.abs(pos - Math.round(pos)) < 1e-6 && (x <= 2 || x === 3 || Math.abs(pos / 2 - Math.round(pos / 2)) < 1e-6 || x === 4 && pos === 0));
    const v = VALUES.find((x) => x <= left + 1e-6 && fits(x)) ?? Q;
    out.push(v);
    pos += v;
    left = q(left - v);
  }
  return out;
}

export function layoutPiece(p: Piece): LayoutBar[] {
  // Ornament signs: the notes inside a sign (same hand) are drawn as ONE head, the written note, with the sign; marks
  // and following still use every realisation note (refs).
  type VN = { n: PieceNote; i: number; refs: number[]; orn?: OrnKind };
  const hidden = new Set<number>();
  const extra: VN[] = [];
  for (const o of p.ornaments ?? []) {
    // a sign alone (`only`): its one written note; a written-out realisation: every note of the hand inside the sign
    const refs = p.notes.map((n, i) => ({ n, i })).filter(({ n }) => n.hand === o.hand && (o.only ? n.midi === o.pitch && Math.abs(n.start - o.beat) < 1e-6 : n.start >= o.beat - 1e-6 && n.start < o.beat + o.dur - 1e-6)).map(({ i }) => i);
    if (!refs.length) continue;
    for (const i of refs) hidden.add(i);
    const v = p.notes[refs[0]].voice;
    extra.push({ n: { midi: o.pitch, start: o.beat, dur: o.dur, bar: p.notes[refs[0]].bar, hand: o.hand, ...(v ? { voice: v } : {}) }, i: refs[0], refs, orn: o.kind });
  }
  const vnotes: VN[] = [...p.notes.map((n, i) => ({ n, i, refs: [i] })).filter(({ i }) => !hidden.has(i)), ...extra];
  // Two voices on a staff (0.99): a bar where a hand's voice 2 sounds is laid out as two voices, each filling the bar
  // with its own notes and rests (voice 1 = notes without a voice or voice 1). Owner 2026-12-03 (Minuet in G: one
  // voice-2 note in bar 1 drew a dotted-half rest in every bar of both staves): a bar where voice 2 is silent is one
  // voice, with no rests for the absent voice (as engraved).
  const sounds = (b: Piece['bars'][number], n: PieceNote) => n.start < b.start + b.beats - 1e-6 && n.start + n.dur > b.start + 1e-6;
  return p.bars.map((b, bi) => {
    const hands = { R: [] as LayoutEv[], L: [] as LayoutEv[] };
    const hands2: Partial<Record<PieceHand, LayoutEv[]>> = {};
    for (const h of ['R', 'L'] as PieceHand[]) {
      const two = vnotes.some(({ n }) => n.hand === h && n.voice === 2 && sounds(b, n));
      hands[h] = voiceEvs(b, vnotes.filter(({ n }) => n.hand === h && (!two || n.voice !== 2)));
      if (two) hands2[h] = voiceEvs(b, vnotes.filter(({ n }) => n.hand === h && n.voice === 2));
    }
    return { index: bi, number: b.number, beats: b.beats, sig: b.sig, hands, ...(hands2.R || hands2.L ? { hands2 } : {}) };
  });
}

/** One voice of one hand in one bar: chords by onset, standard values, ties over values and the bar line, rests. */
function voiceEvs(b: Piece['bars'][number], vn: { n: PieceNote; refs: number[]; orn?: OrnKind }[]): LayoutEv[] {
  // notes sounding in this bar: starting here, or held over from earlier bars
  const idx = vn.filter(({ n }) => n.start < b.start + b.beats - 1e-6 && n.start + n.dur > b.start + 1e-6);
  // onset groups (chords) by quantised start inside the bar; held-over notes start at 0 as a continuation
  const groups = new Map<number, { midis: number[]; refs: number[]; end: number; cont: boolean; orn?: OrnKind; graces?: Grace[]; arp?: boolean; ott?: number }>();
  for (const { n, refs, orn } of idx) {
    const held = n.start < b.start - 1e-6;
    const at = held ? 0 : Math.max(0, Math.min(b.beats - Q, q(n.start - b.start)));
    const end = Math.min(b.beats, q(n.start + n.dur - b.start));
    const g = groups.get(at) ?? { midis: [], refs: [], end: 0, cont: held };
    if (!g.midis.includes(n.midi)) g.midis.push(n.midi);
    if (!held) g.refs.push(...refs);
    if (orn && !held) g.orn = orn;
    if (n.graces?.length && !held) g.graces = [...(g.graces ?? []), ...n.graces];
    if (n.arpeggiate && !held) g.arp = true;
    // one chord, one drawing: a note under the line (a new attack before a held one) decides
    if (n.ott && (g.ott === undefined || !held)) g.ott = n.ott;
    g.end = Math.max(g.end, end);
    g.cont = g.cont && held;
    groups.set(at, g);
  }
  const starts = [...groups.keys()].sort((a, c) => a - c);
  let pos = 0;
  const evs: LayoutEv[] = [];
  const pushRest = (from: number, to: number) => {
    for (const v of splitDur(from, to - from)) {
      evs.push({ at: from, dur: v, midis: [], refs: [], tie: false });
      from += v;
    }
  };
  // the heads still held when the next onset comes (owner 2026-12-13, Applicatio bar 4: a third voice folded into voice
  // 2 — F♯ held a half under the alto's A, G held a dotted quarter under the D — was cut to an eighth at the next onset,
  // so the staff showed eighths where the score holds the notes, and a take played as drawn lost "long notes cut short").
  // A held head goes on in the next chord of its voice, tied, as an engraver writes one voice with overlapping notes.
  let carry: { midi: number; end: number }[] = [];
  const endOf = new Map<number, number>();
  for (const { n } of idx) {
    if (n.start < b.start - 1e-6) continue;
    const a = Math.max(0, Math.min(b.beats - Q, q(n.start - b.start)));
    const e = q(n.start + n.dur - b.start);
    endOf.set(a * 1000 + n.midi, Math.max(endOf.get(a * 1000 + n.midi) ?? 0, e));
  }
  starts.forEach((at, k) => {
    if (at < pos - 1e-6) return; // overlapping onset inside a held chord: drawn with the earlier one
    // held heads that end before this onset leave a gap (a rest) as before; a re-struck pitch is a new attack
    const g = groups.get(at)!;
    const held = carry.filter((c) => c.end > at + 1e-6 && !g.midis.includes(c.midi));
    if (at > pos + 1e-6) {
      pushRest(pos, at);
      held.length = 0;
    }
    const next = starts.slice(k + 1).find((s) => s > at + 1e-6) ?? b.beats;
    const heads = [...g.midis.map((m) => ({ midi: m, end: g.cont ? g.end : endOf.get(at * 1000 + m) ?? g.end })), ...held];
    const end = Math.max(at + Q, Math.min(Math.max(g.end, ...held.map((c) => c.end)), next));
    // the heads that sound past this event: tied into the next chord (this bar), or across the bar line
    const goesOn = heads.filter((c) => c.end > end + 1e-6);
    const crossesBar = end >= b.beats - 1e-6 && idx.some(({ n }) => g.midis.includes(n.midi) && n.start + n.dur > b.start + b.beats + 1e-6 && Math.abs(q(n.start - b.start) - at) < 1e-6);
    const midis = [...new Set(heads.map((c) => c.midi))].sort((x, y) => x - y);
    const outTie = crossesBar ? midis : goesOn.map((c) => c.midi);
    const allTie = outTie.length > 0 && midis.every((m) => outTie.includes(m));
    const parts = splitDur(at, end - at);
    let p0 = at;
    parts.forEach((v, j) => {
      const last = j === parts.length - 1;
      evs.push({
        at: p0,
        dur: v,
        midis,
        refs: j === 0 ? g.refs : [],
        tie: !last || allTie,
        ...(last && !allTie && outTie.length ? { tieHeads: [...outTie].sort((x, y) => x - y) } : {}),
        ...(j > 0 || g.cont ? { cont: true } : {}),
        ...(j === 0 && !g.cont && held.length ? { heldIn: held.map((c) => c.midi).sort((x, y) => x - y) } : {}),
        ...(j === 0 && g.orn ? { orn: g.orn } : {}),
        ...(j === 0 && g.graces ? { graces: g.graces } : {}),
        ...(j === 0 && g.arp && !g.cont && g.midis.length > 1 ? { arpeggiate: true } : {}),
        ...(g.ott ? { ott: g.ott } : {}),
      });
      p0 += v;
    });
    carry = goesOn.filter((c) => c.end > end + 1e-6 && end < b.beats - 1e-6);
    pos = end;
  });
  if (pos < b.beats - 1e-6) pushRest(pos, b.beats);
  return evs;
}
