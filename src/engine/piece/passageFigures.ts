// SPEC-REPERTOIRE-READING §2.9 (a): technique inside a piece, per passage. One deterministic detector (no AI) reads a
// piece's notes per hand and per bar span and marks each technical figure it finds with the library's closed technique
// tag, the drill family that trains it (schema.ts TAG_FAMILY), its local key, its speed at the target tempo and the drill
// tier it matches ("for each piece, which level of each skill it contains", owner 2026-12-09). Pure.
//
// The detection rules are the spec's table [J]: thresholds are judgement, the figure NAMES are the standard ones
// (scale, arpeggio, broken chord, Alberti bass, octaves, double thirds / sixths, trill, ornament, repeated notes, leap,
// hand crossing, voicing, hand independence, cross-rhythm, two voices in one hand).
//   scales          ≥ 6 consecutive single notes in one hand, each step 1–2 semitones, one direction, equal values
//   arpeggios       ≥ 4 consecutive notes of one chord (triad or 7th), steps ≥ a minor 3rd, one direction, span > an octave
//   broken-chords   chord tones as above within an octave, the shape repeated (≥ 6 notes), not an Alberti figure
//   alberti         left hand low–high–middle–high over one triad, equal values, ≥ 2 beats
//   octaves         one hand plays two notes exactly an octave apart (top − bottom = 12), ≥ 3 onsets in a row
//   double-notes    one hand plays two notes a 3rd (3–4) or a 6th (8–9) apart, ≥ 3 onsets in a row
//   trills          a written trill (Piece.ornaments), or two neighbouring notes alternating ≥ 4 times at ≥ 6 notes / s
//   ornaments       a written mordent, prall or turn
//   repeated-notes  the same pitch ≥ 3 times in a row in one hand at ≥ 4 notes / s
//   leaps           ≥ 2 skips of ≥ 9 semitones within one hand, each within a beat, in a 2-bar span
//   hand-crossing   the left hand above the right hand's lowest sounding note, or the reverse (two-staff scores only)
//   voicing         ≥ 3 chords in one hand whose top note is longer than the rest (melody and accompaniment in one hand)
//   polyphony-hand  a held note in one hand while ≥ 2 other notes of that hand start (two voices in one hand)
//   independence    a 2-bar span where both hands move (≥ 2 onsets a bar each), ≥ 50 % of the onset times in one hand
//                   only, and contrary or oblique motion at ≥ 50 % of the shared onsets
//   cross-rhythm    ≥ 2 beats where one hand plays triplets and the other halves (3:2), or 3 against 4
//   five-finger     (the library's tag, beyond the spec's table) ≥ 8 single notes in one hand position: equal values,
//                   steps ≤ a major 3rd, any 8 in a row within a 6th, ≥ 4 different notes (Hanon-style patterns,
//                   five-finger melodies); a rate tag on the fingers family
//
// Each figure: { from, to (piece bar indexes, performance order), hand, tag, family, nps (at the target), key (local
// tonic pitch class), minor, tier, conf }. Repeats played again give the same written bars once (the first copy). Spans
// of one tag and hand merge when ≤ 1 bar apart, up to 8 bars.
//
// The tier (§2.9 b): rate tags (scales, arpeggios, broken chords, Alberti, repeated notes, trills) on the drills' own
// tables — the highest t whose `rungTargetNps(t, inst, factor)` ≤ the figure's nps (arpeggios with the arpeggio factor;
// broken chords stay in one hand position, no thumb passing, so at the scale speeds [J]); shape tags (the rest) at the
// passage's pieceDifficulty window level at the target.

import type { Piece, PieceNote } from './score';
import type { FamilyId } from '../drills/types';
import { TAG_FAMILY, type TechniqueTag } from '../library/schema';
import { rungTargetNps } from '../drills/stages';
import { ARPEGGIO_FACTOR, type TierInst } from '../drills/tierBounds';
import { levelOfD, pieceD, windowsOf } from './pieceDifficulty';

/** The tags the detector can find (a subset of TECHNIQUE_TAGS, the spec's table). */
export const FIGURE_TAGS = ['scales', 'arpeggios', 'broken-chords', 'alberti', 'octaves', 'double-notes', 'trills', 'ornaments', 'repeated-notes', 'leaps', 'hand-crossing', 'voicing', 'polyphony-hand', 'independence', 'cross-rhythm', 'five-finger'] as const satisfies readonly TechniqueTag[];
export type FigureTag = (typeof FIGURE_TAGS)[number];
/** Rate tags: tiered by their speed on the drills' tables; the rest are shape tags (tiered by the window level). */
export const RATE_TAGS: ReadonlySet<FigureTag> = new Set<FigureTag>(['scales', 'arpeggios', 'broken-chords', 'alberti', 'repeated-notes', 'trills', 'five-finger']);

export interface Figure {
  from: number;
  to: number;
  hand: 'R' | 'L' | 'RL';
  tag: FigureTag;
  family: FamilyId;
  /** Notes a second in the figure's hand at the target tempo (2 decimals). */
  nps: number;
  /** The local tonic (pitch class) and mode (Krumhansl–Kessler key profiles over the span ± 1 bar). */
  key: number;
  minor: boolean;
  /** The drill tier (0–8) the figure matches at the target tempo. */
  tier: number;
  /** 0..1: how clearly the rule held (instances found over the span). */
  conf: number;
}

/** Guitar pieces: only the figures with a guitar drill family (the rest need fingering the notes cannot show). */
const GUITAR_FAMILY: Partial<Record<FigureTag, FamilyId>> = { scales: 'g-scales' as FamilyId, arpeggios: 'g-arps' as FamilyId, 'broken-chords': 'g-arps' as FamilyId };

// ---------------------------------------------------------------- helpers

const EPS = 1e-6;
const mod12 = (x: number) => ((x % 12) + 12) % 12;
interface On {
  t: number;
  ms: number[];
  /** The shortest written value at the onset. */
  dur: number;
  bar: number;
  notes: PieceNote[];
}
function onsets(ns: readonly PieceNote[]): On[] {
  const m = new Map<number, On>();
  for (const n of ns) {
    const k = Math.round(n.start * 1000);
    const o = m.get(k) ?? { t: n.start, ms: [], dur: Infinity, bar: n.bar, notes: [] };
    o.ms.push(n.midi);
    o.notes.push(n);
    o.dur = Math.min(o.dur, n.dur);
    m.set(k, o);
  }
  return [...m.values()].map((o) => ({ ...o, ms: [...o.ms].sort((a, b) => a - b) })).sort((a, b) => a.t - b.t);
}
const near = (a: number, b: number, tol = 0.02) => Math.abs(a - b) <= tol;
/** Equal inter-onset intervals along a run (within 2 % of a beat). */
const equalIoi = (os: readonly On[], i: number, j: number) => {
  const d0 = os[i + 1].t - os[i].t;
  for (let k = i + 1; k < j; k++) if (!near(os[k + 1].t - os[k].t, d0)) return false;
  return d0 > EPS;
};

/** Chord templates (intervals above the root): major, minor, diminished, augmented triads; dominant, major, minor,
 *  half-diminished and diminished 7ths. */
const CHORDS: number[][] = [
  [0, 4, 7],
  [0, 3, 7],
  [0, 3, 6],
  [0, 4, 8],
  [0, 4, 7, 10],
  [0, 4, 7, 11],
  [0, 3, 7, 10],
  [0, 3, 6, 10],
  [0, 3, 6, 9],
];
/** The pitch classes fit inside one chord (some root). */
function inChord(pcs: ReadonlySet<number>): boolean {
  if (pcs.size < 2 || pcs.size > 4) return false;
  for (let r = 0; r < 12; r++) for (const c of CHORDS) if ([...pcs].every((p) => c.includes(mod12(p - r)))) return true;
  return false;
}
/** A triad (exactly three pitch classes of a major / minor / diminished / augmented triad). */
function isTriad(pcs: ReadonlySet<number>): boolean {
  if (pcs.size !== 3) return false;
  for (let r = 0; r < 12; r++) for (const c of CHORDS.slice(0, 4)) if ([...pcs].every((p) => c.includes(mod12(p - r)))) return true;
  return false;
}

// Krumhansl & Kessler (1982) key profiles.
const KK_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KK_MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function corr(a: number[], b: number[]): number {
  const ma = a.reduce((s, x) => s + x, 0) / a.length;
  const mb = b.reduce((s, x) => s + x, 0) / b.length;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}
/** The local key of some notes (duration-weighted pitch-class profile); ties: the key signature's major, then lower pc. */
export function localKey(ns: readonly Pick<PieceNote, 'midi' | 'dur'>[], fifths = 0): { key: number; minor: boolean } {
  const prof = new Array(12).fill(0);
  for (const n of ns) prof[mod12(n.midi)] += Math.max(0.125, n.dur);
  if (!prof.some((x) => x > 0)) return { key: mod12(fifths * 7), minor: false };
  let best = { key: mod12(fifths * 7), minor: false, r: -Infinity };
  const sig = mod12(fifths * 7);
  for (const minor of [false, true])
    for (let k = 0; k < 12; k++) {
      const p = minor ? KK_MINOR : KK_MAJOR;
      const rot = prof.map((_, i) => prof[mod12(i + k)]);
      const r = corr(rot, p) + (!minor && k === sig ? 1e-9 : 0);
      if (r > best.r + 1e-12) best = { key: k, minor, r };
    }
  return { key: best.key, minor: best.minor };
}

// ---------------------------------------------------------------- the raw hits

interface Hit {
  tag: FigureTag;
  hand: 'R' | 'L' | 'RL';
  from: number;
  to: number;
  /** Onset times (beats) of the notes that make the figure (its speed). */
  ts: number[];
}

function handHits(os: readonly On[], hand: 'R' | 'L'): Hit[] {
  const out: Hit[] = [];
  const single = (o: On) => o.ms.length === 1;
  const hit = (tag: FigureTag, i: number, j: number) => out.push({ tag, hand, from: os[i].bar, to: os[j].bar, ts: os.slice(i, j + 1).map((o) => o.t) });
  // scales: maximal runs of single notes, steps 1–2 one direction, equal values
  const inScale = new Set<number>();
  for (let i = 0; i < os.length; ) {
    let j = i;
    while (j + 1 < os.length && single(os[j]) && single(os[j + 1])) {
      const d = os[j + 1].ms[0] - os[j].ms[0];
      const d0 = os[i + 1] && single(os[i + 1]) ? Math.sign(os[i + 1].ms[0] - os[i].ms[0]) : 0;
      if (Math.abs(d) < 1 || Math.abs(d) > 2 || Math.sign(d) !== d0 || !near(os[j + 1].t - os[j].t, os[i + 1].t - os[i].t)) break;
      j++;
    }
    if (j - i + 1 >= 6) {
      hit('scales', i, j);
      for (let k = i; k <= j; k++) inScale.add(k);
      i = j;
    } else i++;
  }
  // five-finger (one hand position): ≥ 8 single notes in equal values, steps ≤ a major 3rd, every 8 in a row within a
  // 6th (no thumb passing), ≥ 4 different notes (a broken chord is not a position pattern) — melodies in one position
  // and Hanon-style patterns
  for (let i = 0; i < os.length; ) {
    let j = i;
    while (j + 1 < os.length && single(os[j]) && single(os[j + 1]) && !inScale.has(j) && !inScale.has(j + 1) && Math.abs(os[j + 1].ms[0] - os[j].ms[0]) <= 4 && near(os[j + 1].t - os[j].t, os[i + 1].t - os[i].t)) {
      const w = os.slice(Math.max(i, j - 6), j + 2).map((o) => o.ms[0]);
      if (Math.max(...w) - Math.min(...w) > 9) break;
      j++;
    }
    if (j - i + 1 >= 8 && new Set(os.slice(i, j + 1).map((o) => o.ms[0])).size >= 4) {
      hit('five-finger', i, j);
      i = j + 1;
    } else i++;
  }
  // alberti (left hand): groups low–high–middle–high over one triad, equal values, ≥ 2 beats
  const alb = new Set<number>();
  if (hand === 'L')
    for (let i = 0; i + 3 < os.length; ) {
      let j = i;
      const ok = (k: number) => {
        if (k + 3 >= os.length) return false;
        const g = os.slice(k, k + 4);
        if (!g.every(single)) return false;
        const [a, b, c, d] = g.map((o) => o.ms[0]);
        return a < c && c < b && b === d && isTriad(new Set([a, b, c].map(mod12))) && equalIoi(os, k, k + 3);
      };
      while (ok(j) && (j === i || near(os[j].t - os[j - 1].t, os[i + 1].t - os[i].t))) j += 4;
      if (j > i && os[j - 1].t + (os[i + 1].t - os[i].t) - os[i].t >= 2 - EPS) {
        hit('alberti', i, j - 1);
        for (let k = i; k < j; k++) alb.add(k);
        i = j;
      } else i = j > i ? j : i + 1;
    }
  // arpeggios / broken chords: runs of single notes, steps ≥ 3, the run's pitch classes inside one chord, equal values
  for (let i = 0; i < os.length; ) {
    if (alb.has(i) || !single(os[i])) {
      i++;
      continue;
    }
    let j = i;
    const pcs = new Set([mod12(os[i].ms[0])]);
    while (j + 1 < os.length && single(os[j + 1]) && !alb.has(j + 1)) {
      const d = Math.abs(os[j + 1].ms[0] - os[j].ms[0]);
      if (d < 3 || d > 12 || !near(os[j + 1].t - os[j].t, os[i + 1].t - os[i].t)) break;
      const next = new Set([...pcs, mod12(os[j + 1].ms[0])]);
      if (!inChord(next)) break;
      for (const p of next) pcs.add(p);
      j++;
    }
    const n = j - i + 1;
    if (n >= 4 && pcs.size >= 3) {
      const ms = os.slice(i, j + 1).map((o) => o.ms[0]);
      const span = Math.max(...ms) - Math.min(...ms);
      const dirs = ms.slice(1).map((m, k) => Math.sign(m - ms[k]));
      const oneWay = dirs.every((x) => x === dirs[0]);
      if (span > 12 && oneWay) hit('arpeggios', i, j);
      else if (span <= 12 && n >= 6) hit('broken-chords', i, j);
      i = j + 1;
    } else i++;
  }
  // octaves / double notes: ≥ 3 onsets in a row
  const twoNote = (o: On, f: (iv: number) => boolean) => o.ms.length >= 2 && f(o.ms[o.ms.length - 1] - o.ms[0]) && (o.ms.length === 2 || o.ms[o.ms.length - 1] - o.ms[0] === 12);
  for (const [tag, f] of [
    ['octaves', (iv: number) => iv === 12],
    ['double-notes', (iv: number) => iv === 3 || iv === 4 || iv === 8 || iv === 9],
  ] as const) {
    for (let i = 0; i < os.length; ) {
      let j = i;
      while (j < os.length && twoNote(os[j], f) && (tag === 'octaves' || os[j].ms.length === 2)) j++;
      if (j - i >= 3) {
        hit(tag, i, j - 1);
        i = j;
      } else i = Math.max(i + 1, j);
    }
  }
  // repeated notes: the same pitch ≥ 3 times in a row (single or top note), ≥ 4 notes / s checked at the speed step
  for (let i = 0; i < os.length; ) {
    let j = i;
    while (j + 1 < os.length && single(os[j]) && single(os[j + 1]) && os[j + 1].ms[0] === os[i].ms[0] && os[j + 1].t - os[j].t <= 0.5 + EPS) j++;
    if (j - i + 1 >= 3) {
      out.push({ tag: 'repeated-notes', hand, from: os[i].bar, to: os[j].bar, ts: os.slice(i, j + 1).map((o) => o.t) });
      i = j + 1;
    } else i++;
  }
  // trills by alternation: two neighbouring notes (1–2 semitones) alternating ≥ 4 times (5 notes)
  for (let i = 0; i + 4 < os.length; ) {
    let j = i;
    while (j + 1 < os.length && single(os[j]) && single(os[j + 1]) && Math.abs(os[j + 1].ms[0] - os[j].ms[0]) >= 1 && Math.abs(os[j + 1].ms[0] - os[j].ms[0]) <= 2 && (j === i || os[j + 1].ms[0] === os[j - 1].ms[0]) && os[j + 1].t - os[j].t <= 0.25 + EPS) j++;
    if (j - i >= 4) {
      out.push({ tag: 'trills', hand, from: os[i].bar, to: os[j].bar, ts: os.slice(i, j + 1).map((o) => o.t) });
      i = j + 1;
    } else i++;
  }
  // leaps: skips ≥ 9 semitones within a beat (spans need ≥ 2, checked when merging)
  for (let i = 0; i + 1 < os.length; i++) {
    const a = os[i].ms[os[i].ms.length - 1];
    const b = os[i + 1].ms[os[i + 1].ms.length - 1];
    const a0 = os[i].ms[0];
    const b0 = os[i + 1].ms[0];
    if ((Math.abs(b - a) >= 9 || Math.abs(b0 - a0) >= 9) && os[i + 1].t - os[i].t <= 1 + EPS && os[i + 1].t - os[i].t > EPS) out.push({ tag: 'leaps', hand, from: os[i].bar, to: os[i + 1].bar, ts: [os[i].t, os[i + 1].t] });
  }
  // voicing: chords whose top note is longer than every other note of the chord
  for (const o of os) {
    if (o.notes.length < 2) continue;
    const top = o.notes.reduce((a, b) => (b.midi > a.midi ? b : a));
    if (o.notes.every((x) => x === top || x.dur < top.dur - EPS)) out.push({ tag: 'voicing', hand, from: o.bar, to: o.bar, ts: [o.t] });
  }
  // two voices in one hand: a held note while ≥ 2 other notes of the hand start
  for (let i = 0; i < os.length; i++) {
    for (const n of os[i].notes) {
      const end = n.start + n.dur;
      const inside: On[] = [];
      for (let k = i + 1; k < os.length && os[k].t < end - EPS; k++) if (os[k].t > n.start + EPS) inside.push(os[k]);
      if (inside.length >= 2) {
        out.push({ tag: 'polyphony-hand', hand, from: os[i].bar, to: inside[inside.length - 1].bar, ts: [os[i].t, ...inside.map((o) => o.t)] });
        break;
      }
    }
  }
  return out;
}

function bothHits(p: Pick<Piece, 'notes' | 'bars' | 'oneStaff'>, R: readonly On[], L: readonly On[]): Hit[] {
  const out: Hit[] = [];
  const nb = p.bars.length;
  // hand crossing (two-staff scores): a left-hand note above the right hand's lowest sounding note, or the reverse
  if (!p.oneStaff) {
    // the other hand's notes by bar (a note sounding at n.start began in its bar or up to 2 bars before)
    const byBar = { R: new Map<number, PieceNote[]>(), L: new Map<number, PieceNote[]>() };
    for (const n of p.notes) (byBar[n.hand].get(n.bar) ?? byBar[n.hand].set(n.bar, []).get(n.bar)!).push(n);
    const soundingAt = (h: 'R' | 'L', n: PieceNote) => [n.bar - 2, n.bar - 1, n.bar].flatMap((b) => byBar[h].get(b) ?? []).filter((x) => x.start <= n.start + EPS && x.start + x.dur > n.start + EPS);
    for (const n of p.notes) {
      const other = soundingAt(n.hand === 'L' ? 'R' : 'L', n);
      if (!other.length) continue;
      if (n.hand === 'L' ? n.midi > Math.min(...other.map((r) => r.midi)) : n.midi < Math.max(...other.map((l) => l.midi))) out.push({ tag: 'hand-crossing', hand: 'RL', from: n.bar, to: n.bar, ts: [n.start] });
    }
  }
  // independence and cross-rhythm per 2-bar span
  for (let a = 0; a < nb; a += 2) {
    const b = Math.min(nb - 1, a + 1);
    const r = R.filter((o) => o.bar >= a && o.bar <= b);
    const l = L.filter((o) => o.bar >= a && o.bar <= b);
    const bars = b - a + 1;
    if (r.length >= 2 * bars && l.length >= 2 * bars) {
      const keys = new Map<number, Set<'R' | 'L'>>();
      for (const [h, xs] of [['R', r], ['L', l]] as const) for (const o of xs) keys.set(Math.round(o.t * 1000), (keys.get(Math.round(o.t * 1000)) ?? new Set()).add(h));
      const times = [...keys.keys()].sort((x, y) => x - y);
      const one = times.filter((k) => keys.get(k)!.size === 1).length / times.length;
      let moves = 0;
      let indep = 0;
      let pr: number | null = null;
      let pl: number | null = null;
      for (const k of times) {
        if (keys.get(k)!.size < 2) continue;
        const top = Math.max(...r.find((o) => Math.round(o.t * 1000) === k)!.ms);
        const low = Math.min(...l.find((o) => Math.round(o.t * 1000) === k)!.ms);
        if (pr !== null && pl !== null && (top !== pr || low !== pl)) {
          moves++;
          if (Math.sign(top - pr) !== Math.sign(low - pl)) indep++;
        }
        pr = top;
        pl = low;
      }
      if (one >= 0.5 && (moves === 0 || indep / moves >= 0.5)) out.push({ tag: 'independence', hand: 'RL', from: a, to: b, ts: [...r, ...l].map((o) => o.t) });
    }
    // cross-rhythm: beats where one hand has triplet onsets and the other halves (3:2), or quarters of a beat (4:3)
    const frac = (o: On) => o.t - Math.floor(o.t + EPS);
    const beatSet = (xs: On[], f: (x: number) => boolean) => new Set(xs.filter((o) => f(frac(o))).map((o) => Math.floor(o.t + EPS)));
    const third = (x: number) => near(x, 1 / 3) || near(x, 2 / 3);
    const half = (x: number) => near(x, 0.5);
    const quarter = (x: number) => near(x, 0.25) || near(x, 0.75);
    const rT = beatSet(r, third);
    const lT = beatSet(l, third);
    const n32 = [...rT].filter((x) => beatSet(l, half).has(x) || beatSet(l, quarter).has(x)).length + [...lT].filter((x) => beatSet(r, half).has(x) || beatSet(r, quarter).has(x)).length;
    if (n32 >= 2) out.push({ tag: 'cross-rhythm', hand: 'RL', from: a, to: b, ts: [...r, ...l].filter((o) => third(frac(o))).map((o) => o.t) });
  }
  return out;
}

// ---------------------------------------------------------------- spans

const MAX_SPAN = 8;
/** Minimum instances of a tag inside one span (a lone leap or a lone voiced chord is not a figure). */
const MIN_COUNT: Partial<Record<FigureTag, number>> = { leaps: 2, voicing: 3, 'hand-crossing': 2 };

interface Span {
  tag: FigureTag;
  hand: 'R' | 'L' | 'RL';
  from: number;
  to: number;
  ts: number[];
  n: number;
}
function merge(hits: Hit[]): Span[] {
  const out: Span[] = [];
  const by = new Map<string, Hit[]>();
  for (const h of hits) (by.get(`${h.tag}|${h.hand}`) ?? by.set(`${h.tag}|${h.hand}`, []).get(`${h.tag}|${h.hand}`)!).push(h);
  for (const hs of by.values()) {
    hs.sort((a, b) => a.from - b.from || a.to - b.to);
    let cur: Span | null = null;
    for (const h of hs) {
      if (cur && h.from <= cur.to + 1 && Math.max(cur.to, h.to) - cur.from + 1 <= MAX_SPAN) {
        cur.to = Math.max(cur.to, h.to);
        cur.ts.push(...h.ts);
        cur.n++;
      } else {
        if (cur) out.push(cur);
        cur = { tag: h.tag, hand: h.hand, from: h.from, to: Math.min(h.to, h.from + MAX_SPAN - 1), ts: [...h.ts], n: 1 };
      }
    }
    if (cur) out.push(cur);
  }
  return out.filter((s) => s.n >= (MIN_COUNT[s.tag] ?? 1));
}

/** The figure's speed: the median inter-onset gap of its notes (beats) → notes a second at the target. */
function npsOf(ts: number[], target: number): number {
  const s = [...new Set(ts.map((t) => Math.round(t * 1000)))].sort((a, b) => a - b).map((x) => x / 1000);
  const gaps = s.slice(1).map((x, i) => x - s[i]).filter((g) => g > EPS && g <= 2 + EPS);
  if (!gaps.length) return 0;
  gaps.sort((a, b) => a - b);
  const g = gaps[Math.floor(gaps.length / 2)];
  return Math.round(((target / 60) / g) * 100) / 100;
}

/** The highest tier whose drill target (notes a second) the speed reaches; 0 below the T0 target. */
export function rateTier(nps: number, inst: TierInst, factor = 1): number {
  let t = 0;
  for (let k = 0; k <= 8; k++) if (rungTargetNps(k, inst, factor) <= nps + 1e-9) t = k;
  return t;
}

const clampTier = (x: number) => Math.max(0, Math.min(8, Math.round(x)));

export interface FigureOpts {
  /** The target tempo (quarter bpm); default the piece's marking, else 100. */
  target?: number;
  instrument?: 'piano' | 'guitar';
}

/** §2.9 (a) the technique figures of a piece, per passage (see the file head). Sorted by bar, then tag. */
export function passageFigures(p: Piece, o: FigureOpts = {}): Figure[] {
  const target = o.target ?? p.tempo ?? 100;
  const inst: TierInst = o.instrument === 'guitar' ? 'guitar' : 'piano';
  if (!p.notes.length || !p.bars.length) return [];
  const R = onsets(p.notes.filter((n) => n.hand === 'R'));
  const L = onsets(p.notes.filter((n) => n.hand === 'L'));
  const hits: Hit[] = [...handHits(R, 'R'), ...handHits(L, 'L'), ...bothHits(p, R, L)];
  // written ornaments: trills, and the short ones (mordent, prall, turn)
  for (const orn of p.ornaments ?? []) {
    const bar = p.bars.findIndex((b) => orn.beat >= b.start - EPS && orn.beat < b.start + b.beats - EPS);
    if (bar < 0) continue;
    const ts = p.notes.filter((n) => n.hand === orn.hand && n.start >= orn.beat - EPS && n.start < orn.beat + orn.dur - EPS).map((n) => n.start);
    hits.push({ tag: orn.kind === 'trill' ? 'trills' : 'ornaments', hand: orn.hand, from: bar, to: bar, ts: ts.length >= 2 ? ts : [orn.beat] });
  }
  // the first played copy of each written bar (repeats unrolled play the same bars again)
  const firstCopy = new Map<number, number>();
  p.bars.forEach((b, i) => {
    const w = b.w ?? i;
    if (!firstCopy.has(w)) firstCopy.set(w, i);
  });
  const isFirst = (i: number) => firstCopy.get(p.bars[i]?.w ?? i) === i;
  const spans = merge(hits.filter((h) => isFirst(h.from)));
  const out: Figure[] = [];
  for (const s of spans) {
    const fam = inst === 'guitar' ? GUITAR_FAMILY[s.tag] : TAG_FAMILY[s.tag];
    if (!fam) continue;
    const nps = npsOf(s.ts, target);
    // the spec's speed floors: trills by alternation ≥ 6 n/s, repeated notes ≥ 4 n/s (written trills always count)
    if (s.tag === 'repeated-notes' && nps < 4) continue;
    if (s.tag === 'trills' && nps < 6 && !(p.ornaments ?? []).some((x) => x.kind === 'trill' && p.bars[s.from] && x.beat >= p.bars[s.from].start - EPS && x.beat < p.bars[s.to].start + p.bars[s.to].beats)) continue;
    const ctx = p.notes.filter((n) => n.bar >= s.from - 1 && n.bar <= s.to + 1);
    const k = localKey(ctx, p.fifths);
    let tier: number;
    if (RATE_TAGS.has(s.tag)) tier = rateTier(nps, inst, s.tag === 'arpeggios' ? ARPEGGIO_FACTOR[inst] : 1);
    else {
      const d = pieceD(windowsOf(p, target, s.from, s.to), 1);
      tier = clampTier(levelOfD(d ?? 700));
    }
    const bars = s.to - s.from + 1;
    out.push({ from: s.from, to: s.to, hand: s.hand, tag: s.tag, family: fam, nps, key: k.key, minor: k.minor, tier, conf: Math.round(Math.min(1, s.n / bars) * 100) / 100 });
  }
  return out.sort((a, b) => a.from - b.from || a.to - b.to || (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0) || (a.hand < b.hand ? -1 : a.hand > b.hand ? 1 : 0));
}
