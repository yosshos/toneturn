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
import { graceTargets } from './graces';
import { detectKeyChords } from '../encore/detect';
import { fifthsOf } from '../piece/fromChart';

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
/** Where the written eighths change feel (owner 2026-12-21): a text mark above the staff, "swing" / "straight 8ths". */
export interface FeelMark {
  /** Written beat (from the take's first beat) of the phrase's first note. */
  beat: number;
  feel: 'swing' | 'straight';
}
export interface QTake {
  /** Same order as the input; a grace's entry is its main note's (it is drawn on it, never on its own). */
  q: QOut[];
  /** Per note: the main note it ornaments (an input index), or -1 (improv/graces.ts). */
  graceOf: number[];
  feel: FeelMark[];
  /** The player's steady offset from the beat (beats; + = laid back), taken off before the grid is chosen. */
  offset: number;
  /** Whether any phrase was swung (written straight). */
  swung: boolean;
}

// The readable-quantising constants (owner 2026-12-21; display only, grading reads the raw times):
/** The lay-back is read only from at least this many notes near the beat, and only when it is at least this big. */
const LAYBACK_MIN_NOTES = 4;
const LAYBACK_MIN = 0.03;
/** A steady lay-back or push is at most a quarter beat early or late (more is another beat, not a feel). */
const LAYBACK_RANGE: [number, number] = [-0.15, 0.25];
/** Hysteresis: a beat keeps its neighbour's grid unless its own grid fits better by more than this (beats). Onsets of a
 *  steady player spread about ±0.03 beat; a gain under twice that is noise, and switching grids on noise writes rhythms the
 *  player did not mean (a triplet flickering into eighths). */
const GRID_SWITCH = 0.06;
/** Swing ratio (where the off-beat eighth falls in the beat): from 0.57 a phrase is swung, to 0.545 straight; between, the
 *  phrase keeps the feel before it (a loose swing at 0.58–0.6 still reads as swing). The midpoint of straight (0.5) and
 *  triplet swing (0.667) is 0.583. */
const SWING_ON = 0.57;
const SWING_OFF = 0.545;
/** A phrase ends at a rest of a beat or more, or after two bars; a feel mark needs a phrase of at least two beats. */
const PHRASE_REST = 1;
const PHRASE_BARS = 2;
const FEEL_SPAN = 2;
/** A rest shorter than an eighth after a note is legato, not a written rest: the note is held to the next onset. */
const REST_MIN = 0.5;

/** A grid of one beat: where the played onsets fall (fractions of the beat) and where they are written. */
interface Grid {
  id: 'e' | 't' | 's';
  at: number[];
  written: number[];
  cost: number;
}
/** The grids at a swing ratio `r` (0.5 straight): swung eighths fall late and are written on the "and". */
const gridsAt = (r: number): Grid[] => [
  { id: 'e', at: [0, r], written: [0, 0.5], cost: 0 },
  { id: 't', at: [0, 1 / 3, 2 / 3], written: [0, 1 / 3, 2 / 3], cost: 0.07 },
  { id: 's', at: [0, 0.25, r, Math.max(0.75, r + 0.16)], written: [0, 0.25, 0.5, 0.75], cost: 0.1 },
];
const frac = (x: number) => x - Math.floor(x);
const cdist = (a: number, b: number) => {
  const d = Math.abs(frac(a) - frac(b));
  return Math.min(d, 1 - d);
};
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/**
 * The player's steady lay-back (or push), in beats: the offset whose neighbourhood holds the most onsets, counting both the
 * beat (d) and its off-beat eighth (d + 0.48…0.72, straight to swung) so a laid-back swung "and" is never mistaken for an
 * early beat; refined to the median of the onsets near it. 0 when fewer than 4 notes sit there or it is under 0.03 beat.
 */
export function layBack(beats: readonly number[]): number {
  if (beats.length < LAYBACK_MIN_NOTES) return 0;
  let best = { d: 0, s: -Infinity };
  for (let d = LAYBACK_RANGE[0]; d <= LAYBACK_RANGE[1] + EPS; d += 0.01) {
    const on = beats.filter((b) => cdist(b, d) < 0.07).length;
    const off = beats.filter((b) => {
      const f = frac(b - d);
      return f >= 0.48 && f <= 0.72;
    }).length;
    const s = on + 0.5 * off - 2 * Math.abs(d);
    if (s > best.s + EPS) best = { d, s };
  }
  const near = beats.map((b) => b - Math.round(b - best.d)).filter((e) => Math.abs(e - best.d) < 0.08);
  if (near.length < LAYBACK_MIN_NOTES) return 0;
  const m = median(near);
  return Math.abs(m) < LAYBACK_MIN ? 0 : r6(m);
}

/** The phrases of a line (indexes in time order): a rest of a beat or more ends one, and so does a two-bar stretch. */
function phrasesOf(ns: readonly { beat: number; dur: number }[], meter: number): number[][] {
  const order = ns.map((_, i) => i).sort((a, b) => ns[a].beat - ns[b].beat);
  const out: number[][] = [];
  let cur: number[] = [];
  let end = -Infinity;
  for (const i of order) {
    const n = ns[i];
    if (cur.length && (n.beat - end >= PHRASE_REST - EPS || n.beat - ns[cur[0]].beat >= PHRASE_BARS * meter - EPS)) {
      out.push(cur);
      cur = [];
    }
    if (!cur.length) end = -Infinity;
    cur.push(i);
    end = Math.max(end, n.beat + n.dur);
  }
  if (cur.length) out.push(cur);
  return out;
}

/** A phrase's swing ratio: the median off-beat eighth of its beats that hold one or two onsets (eighths, not triplets or
 *  16ths); null under two such off-beats. */
function swingRatio(ns: readonly { beat: number }[], idx: readonly number[]): number | null {
  const by = new Map<number, number[]>();
  for (const i of idx) {
    const k = Math.floor(ns[i].beat + 0.12);
    by.set(k, [...(by.get(k) ?? []), ns[i].beat - k]);
  }
  const offs: number[] = [];
  for (const fs of by.values()) {
    const u = [...new Set(fs.map((f) => Math.round(f * 50)))];
    if (u.length > 2) continue;
    for (const f of fs) if (f >= 0.4 && f <= 0.8) offs.push(f);
  }
  return offs.length >= 2 ? median(offs) : null;
}

/**
 * The take's notes on a readable grid (owner 2026-12-20/21; display only):
 *   • graces (improv/graces.ts) come out of the line and ride on their main note;
 *   • the player's steady lay-back is taken off first, so behind-the-beat phrasing is written on the beat;
 *   • each phrase gets its own swing ratio (players go back and forth); all eighths are written straight, and a feel mark
 *     is printed where a stable phrase (two beats or more) changes the feel — the take starts in the band's feel (`swing`);
 *   • per hand and per beat, the grid (eighths, triplet eighths, 16ths) that places the beat's onsets with the least error —
 *     a collision (two onsets more than a 16th apart on one slot) costs a lot, a finer grid a little — kept from the
 *     neighbouring beat unless the gain is clear (GRID_SWITCH);
 *   • lengths run to the next onset of the hand, cut at the release (rounded to the grid); a rest under an eighth is legato.
 * Pure.
 */
export function quantiseTake(ns: readonly QIn[], o: { swing: boolean; bpm?: number; meter?: number; marks?: boolean }): QTake {
  const meter = o.meter || 4;
  const graceOf = graceTargets(ns, o.bpm ?? 120);
  const main = ns.map((_, i) => i).filter((i) => graceOf[i] < 0);
  const offset = layBack(main.map((i) => ns[i].beat));
  const at = (i: number) => Math.max(0, ns[i].beat - offset);
  const out: QOut[] = ns.map(() => ({ start: 0, dur: 0.5 }));
  // the feel by phrase: the line's hand (the right, or the only one)
  const lineHand: 'R' | 'L' = main.some((i) => ns[i].hand === 'R') ? 'R' : 'L';
  const lineIdx = main.filter((i) => ns[i].hand === lineHand);
  const shifted = ns.map((n, i) => ({ beat: at(i), dur: n.dur }));
  const phrases = phrasesOf(
    lineIdx.map((i) => shifted[i]),
    meter,
  ).map((p) => p.map((k) => lineIdx[k]));
  const base = o.swing ? 0.62 : 0.5;
  let ratio = base;
  let printed: 'swing' | 'straight' = o.swing ? 'swing' : 'straight';
  const feel: FeelMark[] = [];
  const spans: { from: number; to: number; r: number }[] = [];
  let swung = false;
  for (const p of phrases) {
    const r = swingRatio(shifted, p);
    const f = r === null ? null : r >= SWING_ON ? 'swing' : r <= SWING_OFF ? 'straight' : null;
    if (r !== null) ratio = Math.min(0.7, Math.max(0.5, f === 'straight' ? 0.5 : r));
    const from = shifted[p[0]].beat;
    const last = p[p.length - 1];
    const len = shifted[last].beat + ns[last].dur - from;
    if (f && f !== printed && len >= FEEL_SPAN - EPS && p.length >= 2) {
      printed = f;
      feel.push({ beat: p[0], feel: f });
    }
    if (ratio >= SWING_ON - EPS) swung = true;
    spans.push({ from: Math.floor(from + 0.12), to: Math.floor(shifted[last].beat + 0.12), r: ratio });
  }
  const ratioAt = (k: number) => {
    let r = base;
    for (const s of spans) if (s.from <= k) r = s.r;
    return r;
  };
  for (const hand of ['R', 'L'] as const) {
    const idx = main.filter((i) => ns[i].hand === hand);
    // a note a little early (up to an eighth of a beat) belongs to the beat it anticipates
    const byBeat = new Map<number, number[]>();
    for (const i of idx) {
      const k = Math.floor(at(i) + 0.12);
      byBeat.set(k, [...(byBeat.get(k) ?? []), i]);
    }
    const costOf = (k: number, g: Grid): { cost: number; slots: number[] } => {
      const xs = byBeat.get(k)!;
      let cost = g.cost;
      const slots = xs.map((i) => {
        const f = at(i) - k;
        // the beat's end (1.0) is the next beat's slot 0, never this beat's
        let s = 0;
        for (let j = 1; j < g.at.length; j++) if (Math.abs(f - g.at[j]) < Math.abs(f - g.at[s])) s = j;
        cost += Math.abs(f - g.at[s]);
        return s;
      });
      for (let a = 0; a < xs.length; a++) for (let b = a + 1; b < xs.length; b++) if (slots[a] === slots[b] && Math.abs(at(xs[a]) - at(xs[b])) > 0.12) cost += 0.6;
      return { cost, slots };
    };
    const beats = [...byBeat.keys()].sort((a, b) => a - b);
    const own = new Map<number, Grid['id']>();
    for (const k of beats) {
      let best: { g: Grid; cost: number } | null = null;
      for (const g of gridsAt(ratioAt(k))) {
        const c = costOf(k, g).cost;
        if (!best || c < best.cost - EPS) best = { g, cost: c };
      }
      own.set(k, best!.g.id);
    }
    // hysteresis: keep the neighbouring beat's grid (the one before, else the one after) unless the beat's own is clearly better
    const chosen = new Map<number, Grid['id']>();
    for (const k of beats) {
      const grids = gridsAt(ratioAt(k));
      const g0 = grids.find((g) => g.id === own.get(k))!;
      const c0 = costOf(k, g0).cost;
      const nb = chosen.get(k - 1) ?? own.get(k + 1);
      const gn = nb && nb !== g0.id ? grids.find((g) => g.id === nb)! : null;
      chosen.set(k, gn && costOf(k, gn).cost <= c0 + GRID_SWITCH ? gn.id : g0.id);
    }
    const unit = new Map<number, number>();
    for (const k of beats) {
      const g = gridsAt(ratioAt(k)).find((x) => x.id === chosen.get(k))!;
      const { slots } = costOf(k, g);
      byBeat.get(k)!.forEach((i, j) => {
        out[i] = { start: r6(k + g.written[slots[j]]), dur: 0.5, ...(g.id === 't' ? { trip: true as const } : {}) };
        unit.set(i, g.id === 't' ? 1 / 3 : g.id === 's' ? 0.25 : 0.5);
      });
    }
    // lengths: to the next onset of the hand, cut at the release rounded to the note's grid unit (a chord: one length); a
    // rest under an eighth is absorbed (legato is not written as staccato with rests)
    const starts = [...new Set(idx.map((i) => out[i].start))].sort((a, b) => a - b);
    const nextOf = (s: number) => starts.find((t) => t > s + EPS);
    for (const i of idx) {
      const s = out[i].start;
      const u = unit.get(i) ?? 0.5;
      const rel = Math.max(u, Math.round((at(i) + ns[i].dur - s) / u) * u);
      const nx = nextOf(s);
      out[i].dur = r6(nx === undefined ? rel : nx - s - rel < REST_MIN - EPS ? nx - s : Math.min(nx - s, rel));
    }
    // one onset, one length (the chord's longest that still ends by the next onset)
    for (const s of starts) {
      const grp = idx.filter((i) => Math.abs(out[i].start - s) < EPS);
      const d = Math.max(...grp.map((i) => out[i].dur));
      for (const i of grp) out[i].dur = d;
    }
  }
  // a grace is drawn on its main note
  ns.forEach((_, i) => graceOf[i] >= 0 && (out[i] = { ...out[graceOf[i]] }));
  // a mark sits at its phrase's first written note
  return { q: out, graceOf, feel: o.marks === false ? [] : feel.map((m) => ({ ...m, beat: out[m.beat].start })), offset, swung };
}

/** The notes alone (quantiseTake's `q`). */
export const quantiseLine = (ns: readonly QIn[], o: { swing: boolean; bpm?: number; meter?: number }): QOut[] => quantiseTake(ns, o).q;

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
  /** Some phrase was swung (all eighths are written straight). */
  swing: boolean;
  /** Where the feel changes (a text mark above the staff); none while playing. */
  feel: FeelMark[];
  /** Grace notes drawn on their main notes (never counted or coloured on their own). */
  graces: number;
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
export function transcriptOf(g: StageGoal, notes: readonly CapturedNote[], o: { meter: number; fifths: number; mode: TranscriptMode; colours?: boolean; title?: string; /** The take's tempo (a grace is under 70 ms). */ bpm?: number; /** During the take (no feel marks yet: they would come and go). */ live?: boolean }): Transcript {
  const meter = o.meter || 4;
  const total = g.chorusBeats * Math.max(1, g.choruses);
  const bars = Math.max(1, Math.ceil(total / meter - EPS));
  const kept = notes.map((n, i) => ({ n, i })).filter(({ n }) => n.beat >= -0.12 && n.beat < bars * meter - 0.12);
  const hands = kept.map(({ n }) => (n.hand === 'L' ? 'L' : 'R') as 'L' | 'R');
  const qt = quantiseTake(
    kept.map(({ n }, k) => ({ beat: Math.max(0, n.beat), dur: n.dur, midi: n.midi, hand: hands[k] })),
    { swing: g.feel === 'swing', bpm: o.bpm, meter, marks: o.mode !== 'live' && !o.live },
  );
  const q = qt.q;
  // the piece: notes in time order (the layout and the marks index them); a grace rides on its main note
  const order = kept
    .map((_, k) => k)
    .filter((k) => qt.graceOf[k] < 0)
    .sort((a, b) => q[a].start - q[b].start || kept[a].n.midi - kept[b].n.midi);
  const gracesOn = new Map<number, number[]>();
  kept.forEach((_, k) => qt.graceOf[k] >= 0 && gracesOn.set(qt.graceOf[k], [...(gracesOn.get(qt.graceOf[k]) ?? []), k]));
  const pnotes: PieceNote[] = [];
  const src: CapturedNote[] = [];
  const pieceOf = new Map<number, number>();
  for (const k of order) {
    const st = Math.min(q[k].start, bars * meter - 0.25);
    const du = Math.max(0.25 / 3, Math.min(q[k].dur, bars * meter - st));
    pieceOf.set(kept[k].i, pnotes.length);
    const gs = (gracesOn.get(k) ?? []).sort((a, b) => kept[a].n.beat - kept[b].n.beat);
    pnotes.push({ midi: kept[k].n.midi, start: r6(st), dur: r6(du), bar: Math.floor(st / meter + EPS), hand: hands[k], ...(gs.length ? { graces: gs.map((x) => ({ pitch: kept[x].n.midi, ...(gs.length === 1 ? { slash: true } : {}) })) } : {}) });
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
    swing: qt.swung,
    feel: qt.feel.filter((f) => f.beat < bars * meter - EPS),
    graces: qt.graceOf.filter((x) => x >= 0).length,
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
 * Play-along's key (owner 2026-12-21: the transcript spells by the chart's key, not C major): the key the chart's chords sound
 * in — Encore's key detector over their chord tones — preferring, of its two best, the one on the first chord's root (a chart
 * starts at home: a turnaround in C reads C, not G). As key-signature fifths and the home.
 */
export function chartKeyOf(chords: readonly { bar: number; at: number; beats: number; root: number; iv: number[] }[], meter: number): { key: number; minor: boolean; fifths: number } {
  if (!chords.length) return { key: 0, minor: false, fifths: 0 };
  const notes = chords.flatMap((c) => pcsAbove(c.root, c.iv).map((pc) => ({ midi: 60 + pc, beat: c.bar * meter + c.at, dur: c.beats })));
  const r = detectKeyChords(notes, meter);
  const c0 = chords[0];
  const minor0 = c0.iv.includes(3) && !c0.iv.includes(4);
  const home = r.second.tonic === mod12(c0.root) && r.second.minor === minor0 && r.best.tonic !== mod12(c0.root) ? r.second : r.best;
  const h = { key: home.tonic, minor: home.minor };
  return { ...h, fifths: fifthsOf(h) };
}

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
