// The reading tier of an excerpt and the tempo factor (docs/SPEC-REPERTOIRE-READING.md §3.3, §3.6; P5). Pure.
//
//   • `readingFeatures(drill, instrument)`: what a reader must manage in an excerpt, read from its written notes (a
//     generated reading item, a library window through piece/toDrill.ts `chunkDrill`, a piece's chunk).
//   • `readingTierOf(features)` / `readingTierOfDrill(drill, instrument)`: the §3.3 table (built on the ABRSM
//     sight-reading parameters, Level L ≈ the grade, Initial = 0) — the excerpt's tier is the MAX over its dimensions,
//     because the hardest feature is what a reader must manage. `dims` names each dimension's tier ("Why?").
//   • Per instrument (§3.6): piano = the reference (hand position, both hands, texture); guitar and bass = staff in
//     positions (1st → 2nd–5th → 7th and up) instead of the five-finger position, one staff (no hands dimension); voice =
//     range and leaps in steps instead of hand position; drums = rhythm notation, limbs per staff (1 → 2 → 4) instead of
//     keys, range and hands.
//   • `creditedReadingTier(tier, nps, timed, instrument)`: R = tier − κ · log2(nps_ref(tier) / nps_read), clipped to
//     [tier − 2, tier] (and never below 0); an untimed first contact R = tier − 2 (notes and continuity only). κ = 1:
//     each halving of the notes read per second below the tier's reference costs one tier. nps_ref per tier per
//     instrument: measure/readingRef.ts (generated; the median nps of the instrument's reading items of that tier at
//     their start tempo, refitted from the calibration accounts later, §7.3). κ and nps_ref are [J].
//   • `readingNps(drill, bpm)` / `readingNpb(drill)`: onsets read per second (both hands, a chord once per hand).

import type { Drill, ExpNote } from '../drills/types';
import { READING_NPS_REF } from './readingRef';
import { neckOf, profileOf } from '../registry/owner';

export type ReadInstrument = 'piano' | 'guitar' | 'bass' | 'drums' | 'voice';

/** The instrument a reading family reads on (READ_FAMILIES, drills/channel.ts; voice's v-sight is sung). */
export const READ_INST_OF_FAMILY: Readonly<Record<string, ReadInstrument>> = { 'k-read': 'piano', 'g-reading': 'guitar', 'b-read': 'bass', 'b-posread': 'bass', 'b-up-read': 'bass', 'd-read': 'drums', 'v-sight': 'voice', 'v-quick': 'voice' };

/** The §3.3 dimensions (one tier each; the excerpt's tier is their max). */
export type ReadDim = 'position' | 'rhythm' | 'metre' | 'keys' | 'hands' | 'texture' | 'length' | 'features';

export interface ReadingFeatures {
  instrument: ReadInstrument;
  /** Bars written (beats / meter). */
  bars: number;
  /** Per dimension, its tier (a dimension the instrument does not have is absent). */
  dims: Partial<Record<ReadDim, number>>;
}

/** §3.3 the length column: the most bars at each tier (4, 4–6, 6–8, up to 8, c. 8, 8–12, 12–16, 16–20, c. a page). */
export const LEN_BARS = [4, 6, 8, 8, 8, 12, 16, 20, 32] as const;
/** The tier a length alone asks for. */
export const lengthTier = (bars: number): number => {
  // a pickup or the closing beat of a count-in bar is not a bar more
  const b = Math.round(bars);
  for (let t = 0; t < LEN_BARS.length; t++) if (b <= LEN_BARS[t]) return t;
  return 8;
};

/** §3.3 the keys column by key signature (fifths, − = flats): majors C | G F | D | A B♭ E♭ | E A♭ | B D♭ (and beyond). */
function keyTier(fifths: number, minor: boolean): number {
  if (!minor) {
    const a = Math.abs(fifths);
    if (fifths === 0) return 0;
    if (a === 1) return 1;
    if (fifths === 2) return 2;
    if (fifths === 3 || fifths === -2 || fifths === -3) return 3;
    if (a === 4) return 5;
    return 8;
  }
  // minors by their signature: D (−1) | A (0) | E (1), G (−2) | B (2) | F♯ (3), C (−3) | C♯ (4), F (−4) | beyond
  switch (fifths) {
    case -1:
      return 0;
    case 0:
      return 1;
    case 1:
    case -2:
      return 2;
    case 2:
      return 3;
    case 3:
    case -3:
      return 5;
    case 4:
    case -4:
      return 6;
    default:
      return 8;
  }
}

const KEYSIG_FIFTHS: Record<string, number> = { Cb: -7, Gb: -6, Db: -5, Ab: -4, Eb: -3, Bb: -2, F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7 };
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

/** The drill's key: its signature's fifths, minor or not, and the tonic pitch class. */
function keyOf(d: Drill): { fifths: number; minor: boolean; tonic: number } {
  const fifths = KEYSIG_FIFTHS[d.keySig] ?? 0;
  const minor = !!(d.tonic?.minor ?? d.spec.minor);
  const majTonic = (((fifths * 7) % 12) + 12) % 12;
  return { fifths, minor, tonic: minor ? (majTonic + 9) % 12 : majTonic };
}

const EPS = 1e-3;
const frac = (x: number) => x - Math.floor(x + EPS);
const near = (x: number, y: number) => Math.abs(x - y) < 0.02;

/** A hand's onsets: notes grouped by onset (a chord once). */
function onsetsOf(ns: readonly ExpNote[]): { beat: number; notes: ExpNote[] }[] {
  const m = new Map<number, ExpNote[]>();
  for (const n of ns) {
    const k = Math.round(n.beat * 48);
    (m.get(k) ?? m.set(k, []).get(k)!).push(n);
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([k, notes]) => ({ beat: k / 48, notes }));
}

/** The staves a reader reads: piano by hand; one staff on the other instruments. */
function staves(d: Drill, inst: ReadInstrument): ExpNote[][] {
  const ns = d.notes;
  if (profileOf(inst).hands === 1) return [ns];
  const r = ns.filter((n) => n.hand !== 'L');
  const l = ns.filter((n) => n.hand === 'L');
  return [r, l].filter((x) => x.length);
}

/** §3.3 the rhythm column over one staff's onsets (quarter beats): 8th pairs 0 | lone 8ths, rests, dotted half 1 |
 *  whole, dotted quarter, ties 2 | 16ths 3 | syncopation 5 | triplets 6. */
function rhythmTier(line: ExpNote[], meter: number, pulse8: boolean): number {
  const on = onsetsOf(line);
  let t = 0;
  const q = pulse8 ? 0.5 : 1; // one drill beat in quarters
  for (let i = 0; i < on.length; i++) {
    const b = on[i].beat * q;
    const dur = Math.max(...on[i].notes.map((n) => n.dur)) * q;
    const f = frac(b);
    if (near(f, 1 / 3) || near(f, 2 / 3) || near(dur, 1 / 3) || near(dur, 2 / 3)) t = Math.max(t, 6);
    else if (near(f, 0.25) || near(f, 0.75) || dur < 0.5 - EPS) t = Math.max(t, 3);
    else if (near(f, 0.5)) {
      // an 8th off the beat: syncopated when it holds across the next beat; paired when the beat before held an 8th
      if (dur > 0.5 + EPS) t = Math.max(t, 5);
      else {
        const prev = on[i - 1];
        const paired = prev && near(prev.beat * q, b - 0.5) && near(Math.max(...prev.notes.map((n) => n.dur)) * q, 0.5);
        if (!paired) t = Math.max(t, 1);
      }
    }
    // the last note's length is no reading load (a final whole note at Initial grade) [J]
    const last = i === on.length - 1;
    if (!last && near(dur, 3)) t = Math.max(t, 1);
    if ((!last && near(dur, 4)) || near(dur, 1.5)) t = Math.max(t, 2);
    // a tie: the note crosses its barline
    const barQ = meter * q;
    const inBar = b - Math.floor(b / barQ + EPS) * barQ;
    if (!last && inBar + dur > barQ + EPS) t = Math.max(t, 2);
    // a rest inside the line
    const next = on[i + 1];
    if (next && next.beat * q > b + dur + 0.05) t = Math.max(t, 1);
  }
  return t;
}

/** §3.3 the metre column: 4/4 2/4 0 | 3/4 1 | 3/8 3 | 6/8 4 | 9/8 5/8 5/4 6 | 7/8 7/4 7 | 12/8 8; mixed metres 7. */
function metreTier(d: Drill): number {
  if (d.meters && d.meters.length > 1) return 7;
  if (d.tempoMap && d.tempoMap.length) return 7;
  if (d.pulse === 8 || d.groups) {
    const e = d.groups ? d.groups.reduce((a, b) => a + b, 0) : d.meter;
    return e === 3 ? 3 : e === 6 ? 4 : e === 9 || e === 5 ? 6 : e === 7 ? 7 : e === 12 ? 8 : 6;
  }
  const sig = d.sigText?.match(/^(\d+)\/(\d+)$/);
  if (sig && sig[2] === '8') {
    const n = Number(sig[1]);
    return n === 3 ? 3 : n === 6 ? 4 : n === 9 || n === 5 ? 6 : n === 7 ? 7 : n === 12 ? 8 : 6;
  }
  const m = d.meter;
  return m === 2 || m === 4 ? 0 : m === 3 ? 1 : m === 5 ? 6 : m === 7 ? 7 : m === 6 ? 4 : 6;
}

/** Piano §3.3 the range / position column per hand: within a five-finger span on the tonic or dominant 0 | any five-finger
 *  span 1 | outside a five-finger position 3. */
function handPositionTier(line: ExpNote[], tonic: number): number {
  const ps = line.map((n) => n.pitch);
  if (!ps.length) return 0;
  const lo = Math.min(...ps);
  const hi = Math.max(...ps);
  if (hi - lo > 7) return 3;
  const base = ((lo % 12) + 12) % 12;
  return base === tonic || base === (tonic + 7) % 12 ? 0 : 1;
}

/** Guitar and bass (§3.6): the position read in — 1st position (open strings and frets ≤ 4) 0 | 2nd–5th 3 | 7th and up 5. */
function fretPositionTier(line: ExpNote[]): number {
  let pos = 1;
  for (const n of line) {
    const p = n.pos ?? (n.fret !== undefined && n.fret > 4 ? n.fret - 3 : 1);
    pos = Math.max(pos, p);
  }
  return pos <= 1 ? 0 : pos <= 5 ? 3 : 5;
}

/** Voice (§3.6): range in steps and leaps instead of hand position — steps 0 | 3rds 1 | 4ths, 5ths 2 | 6ths 4 | the octave
 *  5 | 7ths, the tritone 6 | beyond the octave 8; a range over a 5th is at least 2, over the octave at least 5. */
function voiceRangeTier(line: ExpNote[]): number {
  const on = onsetsOf(line).map((o) => Math.max(...o.notes.map((n) => n.pitch)));
  let t = 0;
  for (let i = 1; i < on.length; i++) {
    const iv = Math.abs(on[i] - on[i - 1]);
    const x = iv <= 2 ? 0 : iv <= 4 ? 1 : iv === 6 ? 6 : iv <= 7 ? 2 : iv <= 9 ? 4 : iv <= 11 ? 6 : iv === 12 ? 5 : 8;
    t = Math.max(t, x);
  }
  const span = on.length ? Math.max(...on) - Math.min(...on) : 0;
  if (span > 12) t = Math.max(t, 5);
  else if (span > 7) t = Math.max(t, 2);
  return t;
}

/** Drums (§3.6): limbs read per staff, counted as the voices written (a snare line in sticking is one) — 1 0 | 2 2 |
 *  3 4 | 4 or more 5. */
function limbsTier(ns: readonly ExpNote[]): number {
  const limbs = new Set(ns.map((n) => n.voice ?? String(n.pitch)));
  const k = limbs.size;
  return k <= 1 ? 0 : k === 2 ? 2 : k === 3 ? 4 : 5;
}

/** Piano §3.3 the texture column: one line 0 | melody over held notes 2 | 2-note chords in a hand 3 | melody over a
 *  moving bass 4 | 4-part chords (≤ 2 notes a hand) 5 | 3-part chords in a hand 8. Guitar / bass: 2-note chords 3,
 *  3 or more 5 (a fretted chord is the instrument's norm, read as a shape). */
function textureTier(parts: ExpNote[][], inst: ReadInstrument, meter: number): number {
  let t = 0;
  const sizes = parts.map((l) => Math.max(0, ...onsetsOf(l).map((o) => new Set(o.notes.map((n) => n.pitch)).size)));
  if (neckOf(inst)) return sizes[0] >= 3 ? 5 : sizes[0] === 2 ? 3 : 0;
  if (sizes.some((s) => s >= 3)) return 8;
  if (sizes.some((s) => s === 2)) t = 3;
  if (parts.length >= 2) {
    // 4-part chords: both hands sound 2 notes at one onset
    const on = parts.map((l) => new Map(onsetsOf(l).map((o) => [Math.round(o.beat * 48), new Set(o.notes.map((n) => n.pitch)).size])));
    for (const [k, n] of on[0]) if (n >= 2 && (on[1].get(k) ?? 0) >= 2) t = Math.max(t, 5);
    // a moving lower part (≥ 2 onsets a bar on average) under the melody, else held notes
    const lower = onsetsOf(parts[1]).length;
    const bars = Math.max(1, Math.max(...parts.flat().map((n) => n.beat + n.dur)) / Math.max(1, meter));
    t = Math.max(t, lower / bars >= 2 ? 4 : 2);
  }
  return t;
}

/** §3.3 the features beyond the table's columns: chromatic notes 4 | pedal 6 | tempo changes 7 | ornaments, grace notes 8. */
function featureTier(d: Drill, inst: ReadInstrument, tonic: number, minor: boolean): number {
  let t = 0;
  if (profileOf(inst).range) {
    const scale = new Set(MAJOR.map((x) => (tonic + x + (minor ? 9 : 0)) % 12));
    if (minor) scale.add((tonic + 11) % 12); // the raised 7th of the minor key is diatonic for a reader
    if (d.notes.some((n) => !scale.has(((n.pitch % 12) + 12) % 12))) t = 4;
  }
  if (d.goal?.pedal) t = Math.max(t, 6);
  if (d.tempoMap?.length) t = Math.max(t, 7);
  if (d.ornaments?.length || d.notes.some((n) => !!n.graces)) t = Math.max(t, 8);
  return t;
}

/** The excerpt's §3.3 dimensions on this instrument. */
export function readingFeatures(d: Drill, inst: ReadInstrument): ReadingFeatures {
  const parts = staves(d, inst);
  const k = keyOf(d);
  const pulse8 = d.pulse === 8;
  const meter = Math.max(1, d.meter);
  const bars = d.beats / meter;
  const dims: ReadingFeatures['dims'] = {
    rhythm: Math.max(0, ...parts.map((l) => rhythmTier(l, meter, pulse8))),
    metre: metreTier(d),
    length: lengthTier(bars),
    features: featureTier(d, inst, k.tonic, k.minor),
  };
  const p = profileOf(inst);
  if (!p.range) dims.texture = limbsTier(parts.flat()); // a kit: limbs, no pitches
  else {
    dims.keys = keyTier(k.fifths, k.minor);
    if (p.hands === 2) {
      dims.position = Math.max(0, ...parts.map((l) => handPositionTier(l, k.tonic)));
      dims.hands = parts.length >= 2 ? 2 : 0;
      dims.texture = textureTier(parts, inst, meter);
    } else if (p.neck) {
      dims.position = fretPositionTier(parts[0] ?? []);
      dims.texture = textureTier(parts, inst, meter);
    } else dims.position = voiceRangeTier(parts[0] ?? []); // one line with no hand to place: its range
  }
  return { instrument: inst, bars, dims };
}

/** §3.3 the excerpt's tier: the max over its dimensions (0–8). */
export function readingTierOf(f: ReadingFeatures): number {
  return Math.max(0, Math.min(8, Math.max(0, ...Object.values(f.dims).map((x) => x ?? 0))));
}

export const readingTierOfDrill = (d: Drill, inst: ReadInstrument): number => readingTierOf(readingFeatures(d, inst));

/** The onsets per beat a reader reads: per staff, distinct onsets (a chord once), summed over the staves. */
export function readingNpb(d: Drill, inst: ReadInstrument = 'piano'): number {
  const on = staves(d, inst).reduce((s, l) => s + onsetsOf(l).length, 0);
  return d.beats > 0 ? on / d.beats : 0;
}

/** Onsets read per second at this tempo (♩, or ♪ on an eighth-pulse drill: its beats are eighths). */
export const readingNps = (d: Drill, bpm: number, inst: ReadInstrument = 'piano'): number => (readingNpb(d, inst) * bpm) / 60;

/** §3.3 κ: tiers lost per halving of the reading speed below the tier's reference [J]. */
export const KAPPA = 1;
/** §3.3 the clip: a slow reading costs at most this many tiers; an untimed first contact costs exactly this many. */
export const SLOW_MAX = 2;

/** nps_ref(tier) on this instrument (readingRef.ts; voice reads the piano's until it has its own). */
export function npsRef(tier: number, inst: ReadInstrument): number {
  const row = READING_NPS_REF[inst] ?? READING_NPS_REF.piano;
  return row[Math.max(0, Math.min(row.length - 1, Math.round(tier)))];
}

/**
 * §3.3 the credited reading tier R of a first-contact take: tier − κ · log2(nps_ref / nps_read), clipped to
 * [tier − 2, tier] and never below 0; untimed (wait mode, a free first pass) = tier − 2. Faster than the reference never
 * raises it above the excerpt's tier. R is real: the pass test counts an attempt at tier t when R ≥ t.
 */
export function creditedReadingTier(tier: number, nps: number | null, timed: boolean, inst: ReadInstrument = 'piano'): number {
  if (!timed || !(nps !== null && nps > 0)) return Math.max(0, tier - SLOW_MAX);
  const r = tier - KAPPA * Math.log2(npsRef(tier, inst) / nps);
  return Math.max(0, Math.max(tier - SLOW_MAX, Math.min(tier, Math.round(r * 100) / 100)));
}

/** What the take writer stores for a fresh reading attempt (ladder.ts `channels['page-sight']`): the excerpt's tier and
 *  its onsets per beat; the credited R follows from the take's tempo. */
export interface ReadFacts {
  tier: number;
  npb: number;
  timed: boolean;
  inst: ReadInstrument;
}

export function readFactsOf(d: Drill, inst: ReadInstrument): ReadFacts {
  return { tier: readingTierOfDrill(d, inst), npb: Math.round(readingNpb(d, inst) * 1000) / 1000, timed: !d.untimed, inst };
}
