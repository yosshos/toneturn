// The improvisation line written out (owner 2026-12-20/21, docs/mockups/improv-transcript.html): an improvisation take's
// notes (stageMeasure capturedNotes / classifyNotes) as a lead sheet — the take's chords over a staff (a grand staff when
// the left hand played), the line quantised to the take's grid, each note's colour the rule verdict it already has.
//
//   • Quantise: onsets to the eighth grid of each beat; swung eighths are written straight (the screen says "swing,
//     written straight"); three notes on the thirds of a beat are a real triplet; a beat too busy for eighths takes 16ths.
//     Lengths run to the next onset of the same hand, cut at the release (rounded to the grid). The shared layout
//     (piece/layout.ts) writes ties, rests and the triplet brackets.
//   • Colours (two only, owner 2026-12-20): 'in' by this take's rules (--fb-right), 'out' not (--fb-wrong, ringed). An open
//     take (Tools › Play-along, no rules): chord tones 'in', every other note 'ink' — never red. A live take: 'ink' until
//     the take ends (or the "Colours while playing" switch).
//   • The left hand: voicings (most of its onsets are 2+ notes) are graded per voicing — fits when every note is by the
//     rules, else the wrong notes are named; a left hand of single notes (a bass line) is graded note by note. Under a
//     right-hand line the left hand is accompaniment (SPEC-IMPROV-FOLD §14.3): never in the line's counts or red bars; its
//     own grade is improv/lhAccomp.ts (the credit line, `txCredit`).
//   • Why lines: for each red note, the bar, the note, the chord and what the rules wanted; that it is fine jazz in general
//     is the "Why?" detail only (`elsewhere`), never a colour.
// DISPLAY ONLY: no grade reads this (the frozen measure and pass rules are unchanged). Pure.

import type { Piece, PieceChord, PieceNote } from '../piece/score';
import type { PitchClass } from '../pitch';
import { spellIn } from '../aids';
import { pcsAbove } from '../chordPcs';
import { poolKindOf, type CapturedNote, type PoolKind, type StageGoal } from './stageMeasure';
import { scaleName } from './stageGen';
import type { LhAccomp } from './lhAccomp';

export type NoteColour = 'in' | 'out' | 'ink';
export type TranscriptMode = 'graded' | 'open' | 'live';

const EPS = 1e-6;
const mod12 = (n: number) => ((Math.round(n) % 12) + 12) % 12;
const r6 = (x: number) => Math.round(x * 1e6) / 1e6;

// ───────────────────────────── quantise ─────────────────────────────

/** One note to quantise: onset and length in beats, the hand. */
export interface QIn {
  beat: number;
  dur: number;
  midi: number;
  hand: 'L' | 'R';
}
export interface QOut {
  start: number;
  dur: number;
  /** Written in a triplet (the beat's thirds). */
  trip?: true;
}
/** A grid of one beat: where the played onsets fall (fractions of the beat) and where they are written. */
interface Grid {
  id: 'e' | 't' | 's';
  at: number[];
  written: number[];
  cost: number;
}
const gridsFor = (swing: boolean): Grid[] => [
  // swung eighths fall late (about 0.6–0.7 of the beat) and are written on the "and"
  { id: 'e', at: [0, swing ? 0.62 : 0.5], written: [0, 0.5], cost: 0 },
  { id: 't', at: [0, 1 / 3, 2 / 3], written: [0, 1 / 3, 2 / 3], cost: 0.07 },
  { id: 's', at: [0, 0.25, swing ? 0.6 : 0.5, 0.78], written: [0, 0.25, 0.5, 0.75], cost: 0.1 },
];

/**
 * The take's notes on its grid: per hand and per beat, the grid (eighths, triplet eighths, 16ths) that places the beat's
 * onsets with the least error — a collision (two onsets more than a 16th apart on one slot) costs a lot, a finer grid a
 * little. Same order as the input. Pure.
 */
export function quantiseLine(ns: readonly QIn[], o: { swing: boolean }): QOut[] {
  const out: QOut[] = ns.map(() => ({ start: 0, dur: 0.5 }));
  const grids = gridsFor(o.swing);
  for (const hand of ['R', 'L'] as const) {
    const idx = ns.map((n, i) => ({ n, i })).filter((x) => x.n.hand === hand);
    // a note a little early (up to an eighth of a beat) belongs to the beat it anticipates
    const byBeat = new Map<number, typeof idx>();
    for (const x of idx) {
      const k = Math.floor(x.n.beat + 0.12);
      byBeat.set(k, [...(byBeat.get(k) ?? []), x]);
    }
    const unit = new Map<number, number>();
    for (const [k, xs] of byBeat) {
      let best: { g: Grid; cost: number; slots: number[] } | null = null;
      for (const g of grids) {
        let cost = g.cost;
        const slots = xs.map((x) => {
          const f = x.n.beat - k;
          // the beat's end (1.0) is the next beat's slot 0, never this beat's
          let s = 0;
          for (let j = 1; j < g.at.length; j++) if (Math.abs(f - g.at[j]) < Math.abs(f - g.at[s])) s = j;
          cost += Math.abs(f - g.at[s]);
          return s;
        });
        for (let a = 0; a < xs.length; a++)
          for (let b = a + 1; b < xs.length; b++) if (slots[a] === slots[b] && Math.abs(xs[a].n.beat - xs[b].n.beat) > 0.12) cost += 0.6;
        if (!best || cost < best.cost - EPS) best = { g, cost, slots };
      }
      xs.forEach((x, j) => {
        out[x.i] = { start: r6(k + best!.g.written[best!.slots[j]]), dur: 0.5, ...(best!.g.id === 't' ? { trip: true as const } : {}) };
        unit.set(x.i, best!.g.id === 't' ? 1 / 3 : best!.g.id === 's' ? 0.25 : 0.5);
      });
    }
    // lengths: to the next onset of the hand, cut at the release rounded to the note's grid unit (a chord: one length)
    const starts = [...new Set(idx.map((x) => out[x.i].start))].sort((a, b) => a - b);
    const nextOf = (s: number) => starts.find((t) => t > s + EPS);
    for (const x of idx) {
      const s = out[x.i].start;
      const u = unit.get(x.i) ?? 0.5;
      const rel = Math.max(u, Math.round((x.n.beat + x.n.dur - s) / u) * u);
      const nx = nextOf(s);
      out[x.i].dur = r6(nx !== undefined ? Math.min(nx - s, rel) : rel);
    }
    // one onset, one length (the chord's longest that still ends by the next onset)
    for (const s of starts) {
      const grp = idx.filter((x) => Math.abs(out[x.i].start - s) < EPS);
      const d = Math.max(...grp.map((x) => out[x.i].dur));
      for (const x of grp) out[x.i].dur = d;
    }
  }
  return out;
}

// ───────────────────────────── the lead sheet ─────────────────────────────

export interface WhyLine {
  /** 1-based bar of the form. */
  bar: number;
  hand: 'R' | 'L';
  midi: number;
  sym: string;
  /** What the rules wanted: a chord tone, a 3rd or 7th, a note of the scale (named), or the chord's own altered note. */
  want: { kind: 'ct' } | { kind: '37' } | { kind: 'scale'; mode: string; root: number; near: number } | { kind: 'has'; pc: number };
  /** The "Why?" detail: fine jazz in general — an approach to a note, or a note of the chord's scale. */
  elsewhere?: { kind: 'approach'; to: number } | { kind: 'scale'; mode: string; root: number };
  /** The piece note it is (the drawn head). */
  ni: number;
}
export interface Voicing {
  /** 1-based bar. */
  bar: number;
  /** Beat in its bar (quarter beats). */
  at: number;
  /** Piece note indexes. */
  notes: number[];
  fits: boolean;
  /** The notes that are not by the rules (ringed). */
  bad: number[];
}
export interface Transcript {
  piece: Piece;
  /** Per Piece.notes index. */
  colour: NoteColour[];
  /** Resolved approaches: [the approach note, its target] (piece note indexes). */
  arcs: [number, number][];
  lh: 'none' | 'voicings' | 'line';
  voicings: Voicing[];
  meter: number;
  bars: number;
  /** 1-based bars holding a red note (the right hand, or a left hand graded note by note). */
  outBars: number[];
  /** 1-based bars holding a voicing that doesn't fit. */
  lhBadBars: number[];
  /** The right hand's notes (both hands' when the left hand plays a line). */
  counts: { in: number; out: number; ink: number; appr: number; notes: number };
  why: WhyLine[];
  swing: boolean;
  pool: PoolKind;
}

const FIFTHS = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
/** A key signature name ("Bb", "F#", "C") as fifths (−7…7); unknown: C. */
export const fifthsOfSig = (sig: string | undefined): number => {
  const k = (sig ?? 'C').replace(/m$/, '').replace('♭', 'b').replace('♯', '#');
  const i = FIFTHS.indexOf(k);
  return i < 0 ? 0 : i - 7;
};
const keyPcOf = (fifths: number): PitchClass => {
  const k = FIFTHS[Math.max(0, Math.min(14, fifths + 7))];
  return { letter: k[0] as PitchClass['letter'], acc: (k[1] === 'b' ? -1 : k[1] === '#' ? 1 : 0) as PitchClass['acc'] };
};
/** A note's name in the take's key ("F♯", "B♭"). */
export function noteName(midi: number, fifths: number): string {
  const s = spellIn(midi, keyPcOf(fifths));
  return `${s.letter}${s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : ''}`;
}
/** The scale's name over a chord ("D Dorian"); empty where the take shows no mode (a Barry Harris stage). */
export function scaleLabel(mode: string, root: number, fifths: number, lang: 'en' | 'he'): string {
  const n = mode ? scaleName(mode, lang) : '';
  return n ? `${noteName(60 + mod12(root), fifths)} ${n}` : '';
}

/**
 * The take as a lead sheet. `notes`: the take's captured notes (classified). `mode`: 'graded' (the rule verdict's two
 * colours), 'open' (chord tones green, the rest ink), 'live' (ink; `colours` = the switch: the graded colours while
 * playing). Bars past the form are dropped, as are notes before its first beat (the count-in).
 */
export function transcriptOf(g: StageGoal, notes: readonly CapturedNote[], o: { meter: number; fifths: number; mode: TranscriptMode; colours?: boolean; title?: string }): Transcript {
  const meter = o.meter || 4;
  const total = g.chorusBeats * Math.max(1, g.choruses);
  const bars = Math.max(1, Math.ceil(total / meter - EPS));
  const swing = g.feel === 'swing';
  const kept = notes.map((n, i) => ({ n, i })).filter(({ n }) => n.beat >= -0.12 && n.beat < bars * meter - 0.12);
  const hands = kept.map(({ n }) => (n.hand === 'L' ? 'L' : 'R') as 'L' | 'R');
  const q = quantiseLine(
    kept.map(({ n }, k) => ({ beat: Math.max(0, n.beat), dur: n.dur, midi: n.midi, hand: hands[k] })),
    { swing },
  );
  // the piece: notes in time order (the layout and the marks index them)
  const order = kept.map((_, k) => k).sort((a, b) => q[a].start - q[b].start || kept[a].n.midi - kept[b].n.midi);
  const pnotes: PieceNote[] = [];
  const src: CapturedNote[] = [];
  const pieceOf = new Map<number, number>();
  for (const k of order) {
    const st = Math.min(q[k].start, bars * meter - 0.25);
    const du = Math.max(0.25 / 3, Math.min(q[k].dur, bars * meter - st));
    pieceOf.set(kept[k].i, pnotes.length);
    pnotes.push({ midi: kept[k].n.midi, start: r6(st), dur: r6(du), bar: Math.floor(st / meter + EPS), hand: hands[k] });
    src.push(kept[k].n);
  }
  const chords: PieceChord[] = g.scales
    .filter((s) => s.at < bars * meter - EPS && s.sym)
    .map((s) => ({ bar: Math.floor(s.at / meter + EPS), at: r6(s.at - Math.floor(s.at / meter + EPS) * meter), dur: s.beats, sym: s.sym }));
  const piece: Piece = {
    title: o.title ?? '',
    bars: Array.from({ length: bars }, (_, b) => ({ number: String(b + 1), start: b * meter, beats: meter, sig: [meter, 4] as [number, number] })),
    notes: pnotes,
    fifths: o.fifths,
    source: 'midi',
    chords,
  };
  // the left hand: voicings or a line
  const lhIdx = pnotes.map((n, i) => (n.hand === 'L' ? i : -1)).filter((i) => i >= 0);
  const groups: number[][] = [];
  for (const i of lhIdx) {
    const last = groups[groups.length - 1];
    if (last && Math.abs(pnotes[last[0]].start - pnotes[i].start) < EPS) last.push(i);
    else groups.push([i]);
  }
  const lh: Transcript['lh'] = !lhIdx.length ? 'none' : groups.filter((x) => x.length >= 2).length * 2 >= groups.length ? 'voicings' : 'line';
  const graded = o.mode === 'graded' || (o.mode === 'live' && !!o.colours);
  const colour: NoteColour[] = src.map((n) => (o.mode === 'open' ? (n.ct ? 'in' : 'ink') : graded ? n.rule : 'ink'));
  const voicings: Voicing[] =
    lh === 'voicings'
      ? groups.map((grp) => {
          const bad = grp.filter((i) => src[i].rule === 'out');
          const s = pnotes[grp[0]].start;
          return { bar: Math.floor(s / meter + EPS) + 1, at: r6(s - Math.floor(s / meter + EPS) * meter), notes: grp, fits: !bad.length, bad };
        })
      : [];
  // the arcs: a resolved approach and its target (the next note of the hand)
  const arcs: [number, number][] = [];
  if (graded)
    src.forEach((n, i) => {
      if (!n.appr) return;
      const t = pnotes.findIndex((x, j) => j > i && x.hand === pnotes[i].hand && x.start > pnotes[i].start + EPS);
      if (t >= 0) arcs.push([i, t]);
    });
  // the line's notes: the right hand's; a left hand alone (its own line, no right hand) is the line itself
  const hasR = pnotes.some((n) => n.hand === 'R');
  const lineNotes = pnotes.map((_, i) => i).filter((i) => pnotes[i].hand === 'R' || (lh === 'line' && !hasR));
  const c = (k: NoteColour) => lineNotes.filter((i) => colour[i] === k).length;
  const pool = poolKindOf(g);
  const scaleAt = (b: number) => g.scales.find((s) => b >= s.at - EPS && b < s.at + s.beats - EPS) ?? null;
  const why: WhyLine[] = [];
  if (o.mode === 'graded')
    src.forEach((n, i) => {
      if (n.rule !== 'out') return;
      const sc = scaleAt(n.beat + 0.01);
      if (!sc) return;
      const hand = pnotes[i].hand === 'L' ? 'L' : 'R';
      const pc = mod12(n.midi);
      const near = (pcs: number[]) => pcs.find((x) => mod12(x - pc) === 1 || mod12(pc - x) === 1);
      const has = near(sc.cts);
      const want: WhyLine['want'] = hand === 'L' || pool === 'scale' ? (has !== undefined ? { kind: 'has', pc: has } : { kind: 'scale', mode: sc.mode, root: sc.root, near: near(sc.pcs) ?? sc.root }) : pool === '37' ? { kind: '37' } : { kind: 'ct' };
      const nxt = src.slice(i + 1).find((x) => (x.hand === 'L') === (hand === 'L') && x.beat > n.beat + 0.01);
      const elsewhere: WhyLine['elsewhere'] = !n.elsewhere ? undefined : nxt && Math.abs(nxt.midi - n.midi) === 1 && nxt.beat - n.beat <= 1.05 ? { kind: 'approach', to: nxt.midi } : { kind: 'scale', mode: sc.mode, root: sc.root };
      why.push({ bar: pnotes[i].bar + 1, hand, midi: n.midi, sym: sc.sym, want, ...(elsewhere ? { elsewhere } : {}), ni: i });
    });
  return {
    piece,
    colour,
    arcs,
    lh,
    voicings,
    meter,
    bars,
    outBars: [...new Set(lineNotes.filter((i) => colour[i] === 'out').map((i) => pnotes[i].bar + 1))].sort((a, b) => a - b),
    lhBadBars: [...new Set(voicings.filter((v) => !v.fits).map((v) => v.bar))].sort((a, b) => a - b),
    counts: { in: c('in'), out: c('out'), ink: c('ink'), appr: lineNotes.filter((i) => colour[i] === 'in' && !!src[i].appr).length, notes: lineNotes.length },
    why,
    swing,
    pool,
  };
}

/** SPEC-IMPROV-FOLD §14.4: what a take with both hands counted for — the left hand counted (`twoHand`: a harder
 *  improvisation take and a solo-piano take), or the free left hand's accompaniment grade when it did not. Null: one hand. */
export interface TxCredit {
  ok: boolean;
  acc?: LhAccomp;
}
export function txCredit(m: { twoHand?: true; lhAcc?: LhAccomp; parts?: Partial<Record<'bass' | 'chord', boolean>> }): TxCredit | null {
  if (m.twoHand) return { ok: true };
  if (m.lhAcc) return { ok: false, acc: m.lhAcc };
  if (m.parts && Object.keys(m.parts).length) return { ok: false };
  return null;
}

/**
 * Owner 2026-12-20: a take with both hands — a right-hand line over left-hand voicings — counts as a harder improvisation
 * take and as a solo-piano take (the screen's one line says so). A left hand of single notes is accompaniment graded
 * note by note; it is a two-hand take too.
 */
export const twoHandTake = (t: Pick<Transcript, 'lh' | 'counts' | 'piece'>): boolean => t.lh !== 'none' && t.piece.notes.some((n) => n.hand === 'R');

/** The bars a selection covers as beats of the take's clock (for Encore: from the first bar's first beat to the last bar's end). */
export const selectionBeats = (sel: [number, number], meter: number): { from: number; to: number } => ({ from: (Math.min(sel[0], sel[1]) - 1) * meter, to: Math.max(sel[0], sel[1]) * meter });

/**
 * Open play (Tools › Play-along, owner 2026-12-20): a chart's chords as the transcript's form — chord tones only (open
 * mode colours chord tones green and leaves every other note ink; there is no rule, so no red and no verdict). `chords`:
 * the parsed chart's chords (bar, beat in the bar, length, root, intervals, symbol), `loops` times through the form.
 */
export function openGoal(chords: readonly { bar: number; at: number; beats: number; root: number; iv: number[]; sym: string }[], bars: number, meter: number, loops: number, feel: StageGoal['feel']): StageGoal {
  const form = bars * meter;
  const scales: StageGoal['scales'] = [];
  for (let k = 0; k < Math.max(1, loops); k++)
    for (const c of chords) {
      const cts = pcsAbove(c.root, c.iv);
      scales.push({ at: r6(k * form + c.bar * meter + c.at), beats: c.beats, root: mod12(c.root), pcs: cts, cts, sym: c.sym, mode: '' });
    }
  return { code: 'open', level: 0, checks: [], feel, minPerBar: 0, windows: [[0, form * Math.max(1, loops)]], scales, chorusBeats: form, choruses: Math.max(1, loops) };
}
