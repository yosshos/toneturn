// Score layout (0.49, PLAN §2.1): a Piece as engraving-ready bars — per bar and hand, chords and rests in standard
// note values (whole … sixteenth, dotted), long notes split with ties, gaps filled with rests. Pure; the ScoreView
// draws it with VexFlow. Onsets are quantised to a 16th, except inside a tuplet: a span whose notes fall on thirds (or
// fifths, sevenths) of it is written as a real tuplet (3:2, 5:4, 5:3, 7:4 …) — `at` the real onset, `dur` the written value.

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
  /** Inside a tuplet: n written values in the time of m (3:2 a triplet, 5:4, 5:3, 7:4); `dur` is the written value, `at`
   *  the real onset; `id` = the span's start (in the bar), shared by the group's events (rests included). */
  tup?: { n: number; m: number; id: number };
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

// The written grid is the 32nd (coordinator 2026-12-21: an ornament's or a trill's 32nds, a dotted figure at four a beat
// and 16ths in an eighth-pulse bar were written on the 16th grid, a 32nd late or early). Tuplets are found first, on the
// 16th grid as before (Q16, tupletSpans); what they leave is written on the 32nd grid.
const Q = 0.125;
const Q16 = 0.25;
const q = (x: number) => Math.round(x / Q) * Q;
const q16 = (x: number) => Math.round(x / Q16) * Q16;
/** Standard written values (quarter beats), longest first. */
export const VALUES = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.375, 0.25, 0.1875, 0.125];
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
  0.1875: { d: '32', dots: 1 },
  0.125: { d: '32', dots: 0 },
};

/** Split a length into standard values, aligned so that a value never crosses a beat it should not (simple rule:
 * greedy longest that fits and keeps the position on a grid of that value's own size when ≥ 1 beat). */
/** A compound bar (6/8, 9/8, 12/8): its beat is a dotted quarter. */
export const compoundBar = (sig: readonly [number, number] | undefined): boolean => !!sig && sig[1] === 8 && sig[0] > 3 && sig[0] % 3 === 0;
export function splitDur(at: number, len: number, compound = false): number[] {
  const out: number[] = [];
  let pos = at;
  let left = q(len);
  let guard = 0;
  while (left > 1e-6 && guard++ < 64) {
    // values shorter than a beat do not cross the beat; longer ones start on a beat
    // a compound bar: nothing crosses a dotted-quarter beat; longer values are the dotted quarter and dotted half on their beats
    const on = (g: number) => Math.abs(pos / g - Math.round(pos / g)) < 1e-6;
    const fitsC = (x: number) => (x < 1.5 ? Math.floor(pos / 1.5 + 1e-6) === Math.floor((pos + x) / 1.5 - 1e-6) : (x === 1.5 && on(1.5)) || (x === 3 && on(3)));
    const fits = (x: number) => compound ? fitsC(x) : (x < 1 ? Math.floor(pos + 1e-6) === Math.floor(pos + x - 1e-6) : Math.abs(pos - Math.round(pos)) < 1e-6 && (x <= 2 || x === 3 || Math.abs(pos / 2 - Math.round(pos / 2)) < 1e-6 || x === 4 && pos === 0));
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

/** Tuplet kinds tried, smallest span first (quarter beats): triplets of 16ths, 8ths, quarters; quintuplets and septuplets
 *  of 16ths in a beat, of quarters over three or four beats (the cross-rhythms 5:3, 5:4, 7:4). */
const TUP_TRY: readonly { n: number; L: number }[] = [
  { n: 3, L: 0.5 },
  { n: 3, L: 1 },
  { n: 3, L: 2 },
  // half-note triplets over a 4/4 bar (a held note's triplet stage: three held notes to the bar under a line of 8th triplets)
  { n: 3, L: 4 },
  { n: 5, L: 1 },
  { n: 7, L: 1 },
  { n: 5, L: 3 },
  { n: 5, L: 4 },
  { n: 7, L: 4 },
];
/** The written value w and m for n notes in a span of L beats: m = L / w, a power-of-two value with m < n <= 2m. */
export function tupletValue(n: number, L: number): { m: number; w: number } | null {
  for (const w of [4, 2, 1, 0.5, 0.25, 0.125]) {
    const m = L / w;
    if (Math.abs(m - Math.round(m)) < 1e-9 && m < n && n <= 2 * m) return { m: Math.round(m), w };
  }
  return null;
}
type TupGroup = { midis: number[]; refs: number[]; end: number; orn?: OrnKind; graces?: Grace[]; arp?: boolean; ott?: number; /** the heads that ring on past the span (tied out of it) */ over?: number[]; /** a note held in from before the span, ending on one of its parts: a continuation */ held?: boolean };
/** `tails`: the notes starting in the span's last part that ring past it — the span writes them at the tuplet value, the rest of the ring is a tied note after it (voiceEvs). */
type TupSpan = { from: number; to: number; evs: LayoutEv[]; members: Set<number>; tails: { j: number; end: number }[]; /** members held in from before the span: their onset is written before it (voiceEvs) */ heldIn: Set<number> };
/**
 * The tuplet spans of one voice in one bar: wherever a note starts or ends off the 16th grid, the smallest span (aligned
 * in the bar, or starting on a beat) whose notes all start and end on its n-th parts, with nothing sounding into it, is
 * written as a tuplet — its notes and the rests between them in whole n-th parts, each a standard written value. Pure.
 */
function tupletSpans(b: Piece['bars'][number], idx: readonly { n: PieceNote; refs: number[]; orn?: OrnKind }[]): TupSpan[] {
  const off = (x: number) => Math.abs(x - q16(x)) > 1e-3;
  const rel = idx.map(({ n }) => ({ a: n.start - b.start, e: Math.min(b.beats, n.start + n.dur - b.start) }));
  const spans: TupSpan[] = [];
  const taken = (k: number) => spans.some((s) => s.members.has(k));
  // `more`: the second pass, only where no span of the first pass fits — a note that rings on past the span, or one held in
  const trySpan = (n: number, L: number, from: number, more: boolean): TupSpan | null => {
    const tv = tupletValue(n, L);
    const to = from + L;
    if (!tv || from < -1e-6 || to > b.beats + 1e-6) return null;
    const slot = L / n;
    const onSlot = (x: number) => Math.abs((x - from) / slot - Math.round((x - from) / slot)) < 1e-3;
    // a note let go a little before its part ends, and nothing struck in between, fills the part (a drill's quarter-note triplet whose first
    // note is an eighth long was no triplet: an eighth, a 32nd rest and a dotted 16th; coordinator 2026-12-25). Only where the tuplet shows by
    // itself, two notes or more struck off the 16th grid: a lone 32nd before a rest is a 32nd
    let filled = false;
    const letGo = (x: { a: number; e: number }): boolean => {
      const edge = from + Math.ceil((x.e - from) / slot - 1e-3) * slot;
      return edge - x.e <= 0.3 * slot && !rel.some((y) => y.a > x.a + 1e-3 && y.a < edge - 1e-3);
    };
    const inside: number[] = [];
    const tails: { j: number; end: number }[] = [];
    const heldIn = new Set<number>();
    for (let j = 0; j < rel.length; j++) {
      const x = rel[j];
      if (x.a >= from - 1e-6 && x.a < to - 1e-6) {
        // owner 2026-12-20 (hl-ta: "C major triad on every degree" fell back to 16ths from its last beat): a note that starts
        // in the span's last part and rings on past it is that part at the tuplet value; the ring is a tie after the span
        const rings = x.e > to + 1e-6;
        if (taken(j) || !onSlot(x.a) || (!rings && !onSlot(x.e) && !(more && letGo(x) && (filled = true))) || (rings && !more)) return null;
        if (rings) {
          // (staff part 4: a ring from any part, not only the last — a triplet-stage melody's dotted value, a quarter of
          // the triplet tied over the beat; nothing else of the voice starts under it, below)
          // a ring, not a note that simply ends where the next one starts: nothing of this voice begins before it ends
          if (rel.some((y, j2) => j2 !== j && y.a > x.a + 1e-3 && y.a < x.e + 1e-3)) return null;
          tails.push({ j, end: x.e });
        }
        inside.push(j);
      } else if (x.a < from - 1e-6 && x.e > from + 1e-6) {
        // a note sounding into the span: only one that ends on a part of it is written (a continuation, in the tuplet value)
        if (!more || taken(j) || !onSlot(x.e) || x.e > to - 1e-6) return null;
        heldIn.add(j);
        inside.push(j);
      }
    }
    if (filled && inside.filter((j) => !heldIn.has(j) && off(rel[j].a)).length < 2) return null;
    // (a span holds at least one note off the 16th grid: on-grid notes alone are never bracketed)
    if (!inside.some((j) => !heldIn.has(j) && (off(rel[j].a) || (off(rel[j].e) && !tails.some((t) => t.j === j))))) return null;
    // onset groups (chords) by slot; each item from its slot to the next onset (or its end: a rest fills the gap)
    const groups = new Map<number, TupGroup>();
    for (const j of inside) {
      const { n: pn, refs, orn } = idx[j];
      const k = heldIn.has(j) ? 0 : Math.round((rel[j].a - from) / slot);
      const g = groups.get(k) ?? { midis: [], refs: [], end: 0 };
      if (!g.midis.includes(pn.midi)) g.midis.push(pn.midi);
      if (heldIn.has(j)) g.held = true;
      else g.refs.push(...refs);
      if (tails.some((t) => t.j === j)) g.over = [...(g.over ?? []), pn.midi];
      if (orn) g.orn = orn;
      if (pn.graces?.length) g.graces = [...(g.graces ?? []), ...pn.graces];
      if (pn.arpeggiate) g.arp = true;
      if (pn.ott) g.ott = pn.ott;
      g.end = Math.max(g.end, Math.round((Math.min(rel[j].e, to) - from) / slot));
      groups.set(k, g);
    }
    const ks = [...groups.keys()].sort((x, y) => x - y);
    // every onset on an even part and every note two parts long: the same notes are a tuplet of the span twice as long
    // (a triplet of eighths with a rest, never a 16th triplet of quarters' halves)
    if (ks.every((k) => k % 2 === 0 && (groups.get(k)!.end - k) % 2 === 0)) return null;
    const evs: LayoutEv[] = [];
    const tup = { n, m: tv.m, id: Math.round(from * 1e6) / 1e6 };
    const item = (k0: number, k1: number, g?: TupGroup): boolean => {
      const dur = (k1 - k0) * tv.w;
      if (!VF_DUR[dur]) return false;
      const at = Math.round((from + k0 * slot) * 1e6) / 1e6;
      evs.push(
        g
          ? { at, dur, midis: [...g.midis].sort((x, y) => x - y), refs: g.refs, tie: !!g.over && g.over.length === g.midis.length, ...(g.over && g.over.length < g.midis.length ? { tieHeads: [...g.over].sort((x, y) => x - y) } : {}), tup, ...(g.held && !g.refs.length ? { cont: true as const } : {}), ...(g.orn ? { orn: g.orn } : {}), ...(g.graces ? { graces: g.graces } : {}), ...(g.arp && g.midis.length > 1 ? { arpeggiate: true } : {}), ...(g.ott ? { ott: g.ott } : {}) }
          : { at, dur, midis: [], refs: [], tie: false, tup },
      );
      return true;
    };
    let pos = 0;
    for (let i = 0; i < ks.length; i++) {
      const g = groups.get(ks[i])!;
      if (ks[i] > pos && !item(pos, ks[i])) return null;
      const end = Math.min(Math.max(g.end, ks[i] + 1), ks[i + 1] ?? n);
      if (!item(ks[i], end, g)) return null;
      pos = end;
    }
    if (pos < n && !item(pos, n)) return null;
    return { from, to, evs, members: new Set(inside), tails, heldIn };
  };
  rel.forEach((r, k) => {
    if (taken(k) || r.a < -1e-6 || !(off(r.a) || off(r.e))) return;
    for (const more of [false, true])
      for (const { n, L } of TUP_TRY) {
        // the span aligned in the bar, else one starting on a beat at or before the note (a 5:3 from beat 2)
        const froms = [Math.floor(r.a / L + 1e-6) * L];
        for (let f = Math.floor(r.a + 1e-6); f > r.a - L + 1e-6 && f >= 0; f--) if (!froms.some((x) => Math.abs(x - f) < 1e-6)) froms.push(f);
        for (const from of froms) {
          const sp = trySpan(n, L, from, more);
          if (sp) {
            spans.push(sp);
            return;
          }
        }
      }
  });
  // a lone swung pair (⅔ + ⅓ of a beat, no triplet beat beside it) is written as two 8ths, as swing is written; beside a
  // triplet beat it stays in the triplets (staff part 4: the drills' rule, now on the shared staff). `at` stays real.
  const swung = (s: TupSpan) =>
    s.evs.length === 2 && !s.tails.length && s.to - s.from === 1 && s.evs[0].tup?.n === 3 && s.evs[0].dur === 1 && s.evs[1].dur === 0.5 && s.evs.every((e) => e.refs.length && !e.cont);
  for (const s of spans)
    if (swung(s) && !spans.some((o) => o !== s && o.evs[0]?.tup?.n === 3 && (Math.abs(o.to - s.from) < 1e-6 || Math.abs(o.from - s.to) < 1e-6)))
      s.evs = s.evs.map(({ tup: _t, ...e }) => ({ ...e, dur: 0.5 }));
  return spans.sort((x, y) => x.from - y.from);
}

/** One voice of one hand in one bar: chords by onset, standard values, ties over values and the bar line, rests. */
function voiceEvs(b: Piece['bars'][number], vn: { n: PieceNote; refs: number[]; orn?: OrnKind }[]): LayoutEv[] {
  // notes sounding in this bar: starting here, or held over from earlier bars
  const idx0 = vn.filter(({ n }) => n.start < b.start + b.beats - 1e-6 && n.start + n.dur > b.start + 1e-6);
  // real tuplets: their notes are written by the span, the rest of the bar as before
  const spans = tupletSpans(b, idx0);
  // the ring of a note that started in a span's last part, past the span: a tied continuation after it, its end taken up to
  // the next beat when it falls off the 16th grid (a quarter, never a dotted 8th)
  const tails = spans.flatMap((sp) =>
    sp.tails.map(({ j }) => {
      const src = idx0[j].n;
      const end = src.start + src.dur - b.start;
      const to = Math.abs(end - q(end)) > 1e-3 ? Math.ceil(end - 1e-6) : end;
      return { n: { ...src, start: b.start + sp.to, dur: to - sp.to }, refs: [] as number[], tail: true as const };
    }),
  );
  // a note held into a span from before it (staff part 4: a triplet-stage melody's held note lost its onset, drawn as rests):
  // its onset is written here, up to the span, tied into the span's continuation
  const ownedBy = (k: number) => spans.some((s) => s.members.has(k) && !s.heldIn.has(k));
  const idx: { n: PieceNote; refs: number[]; orn?: OrnKind; tail?: true }[] = [...(spans.length ? idx0.filter((_, k) => !ownedBy(k)) : idx0), ...tails];
  // onset groups (chords) by quantised start inside the bar; held-over notes start at 0 as a continuation
  const groups = new Map<number, { midis: number[]; refs: number[]; end: number; cont: boolean; orn?: OrnKind; graces?: Grace[]; arp?: boolean; ott?: number }>();
  for (const { n, refs, orn, tail } of idx) {
    const held = tail || n.start < b.start - 1e-6;
    const at = tail ? q(n.start - b.start) : held ? 0 : Math.max(0, Math.min(b.beats - Q, q(n.start - b.start)));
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
  for (const sp of spans) groups.delete(sp.from);
  const spanAt = new Map(spans.map((sp) => [sp.from, sp] as const));
  const starts = [...groups.keys(), ...spanAt.keys()].sort((a, c) => a - c);
  let pos = 0;
  const evs: LayoutEv[] = [];
  const pushRest = (from: number, to: number) => {
    for (const v of splitDur(from, to - from, compoundBar(b.sig))) {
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
    const sp = spanAt.get(at);
    if (sp) {
      if (at > pos + 1e-6) pushRest(pos, at);
      evs.push(...sp.evs);
      carry = [];
      pos = sp.to;
      return;
    }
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
    const parts = splitDur(at, end - at, compoundBar(b.sig));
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
