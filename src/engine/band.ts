// The band's players (0.56, owner 2026-11-09: "a walking bass and comping that sound like a band, not software").
// Pure and seeded: the same chart always gets the same performance, a different chart a different one.
//
// Walking bass, the way bass teachers describe it:
//   • beat 1 of a chord: its root (when the chord carries on from the bar before, sometimes its 3rd or 5th);
//   • the beat before a chord change: an approach to the next root — a half step below or above (most often), a scale
//     step, or its fifth (the "dominant approach");
//   • the beats between: a line that heads for that target — chord tones on the strong beat, scale tones between,
//     steps rather than leaps, inside the bass's sweet range (E1–C3), turning around at the edges;
//   • now and then a "skip" — a ghosted note a triplet before the beat.
// Comping (piano), the way pianists describe it:
//   • rootless voicings in two forms (3-5-7-9 and 7-9-3-5), always the form and inversion nearest the last one, so the
//     voices move by step (voice leading), kept between D3 and A4;
//   • rhythms from a vocabulary — Charleston, reverse Charleston, the "and of 4" push into the next bar, 2 and 4,
//     a held whole note, offbeats — chosen per bar, never the same one three bars running; two chords in a bar get
//     one hit each, sometimes anticipated.

import type { ChartChordEv, ParsedChart } from './charts';
import { chordAtBeat } from './charts';
import { MODE_STEPS } from './modes';
import { chordScales } from './voicing';
import { GROOVES } from './grooves';

/** A small seeded random generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hashOf = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

const LO = 28; // E1
const HI = 50; // D3
const pc = (m: number) => ((m % 12) + 12) % 12;
/** The pitch of pitch-class `p` nearest to `near`, kept inside the bass range. */
function nearest(p: number, near: number): number {
  let m = near + ((((p - near) % 12) + 18) % 12) - 6;
  while (m < LO) m += 12;
  while (m > HI) m -= 12;
  return m;
}

export interface BassNote {
  /** Beat (from the chart's start). */
  beat: number;
  midi: number;
  /** A ghosted skip note (shorter and softer). */
  ghost?: boolean;
}

/**
 * The scale steps (semitones above the root) the walker passes through on a chord. A 6th chord (6, m6, 6/9, m6/9) has
 * no 7th, so its scale loses the 7ths the mode would add (Gm6 walked Dorian used to play an F); a diminished 7th keeps
 * its four tones plus the 9th and 11th of the whole-half scale (its ♭13 and major 7th are not the chord's; the
 * diminished mode in MODE_STEPS is the half-whole, dominant one).
 */
export function walkScale(iv: number[]): number[] {
  const m = iv.map((x) => ((x % 12) + 12) % 12);
  const has = (x: number) => m.includes(x);
  const steps = MODE_STEPS[chordScales(iv)[0]];
  if (has(3) && has(6) && has(9) && !has(10)) return [0, 2, 3, 5, 6, 9, 12];
  if (has(9) && !has(10) && !has(11) && (has(3) || has(4))) return steps.filter((x) => x !== 10 && x !== 11);
  return steps;
}

/** A walking bass line for `total` beats of the chart (one note a beat, a few skips). */
export function walkingBass(p: ParsedChart, meter: number, total: number, seed: number): BassNote[] {
  const r = rng(seed);
  const out: BassNote[] = [];
  let prev = 40;
  let dir = 1;
  for (let b = 0; b < total; b++) {
    const c = chordAtBeat(p, meter, b);
    if (!c) continue;
    const startHere = (b % (p.bars * meter)) === c.bar * meter + Math.round(c.at);
    const next = chordAtBeat(p, meter, b + 1) ?? c;
    const changes = next !== c || (b + 1) % (p.bars * meter) === 0;
    const tones = c.iv.map((x) => pc(c.root + x));
    const scale = walkScale(c.iv).map((x) => pc(c.root + x));
    let m: number;
    if (startHere) {
      const carry = out.length > 0 && chordAtBeat(p, meter, b - 1) === c;
      const pick = carry && r() < 0.35 ? tones[r() < 0.5 ? 1 : Math.min(2, tones.length - 1)] : pc(c.bass);
      m = nearest(pick, prev);
    } else if (changes) {
      const target = nearest(pc(next.bass), prev);
      const x = r();
      const cand = x < 0.5 ? [target - 1, target + 1] : x < 0.8 ? [target + 2, target - 2] : [target + 7, target - 5];
      const ok = cand.filter((q) => q >= LO && q <= HI && q !== prev);
      // At the edge of the range both picks can be ruled out; then any other approach (half step, step, fifth) that
      // fits — `target + 1` alone got clamped back onto the target (the next root a beat early).
      const any = [target - 1, target + 1, target + 2, target - 2, target + 7, target - 5].filter((q) => q >= LO && q <= HI && q !== prev);
      m = ok.length ? ok.sort((a, b2) => Math.abs(a - prev) - Math.abs(b2 - prev))[r() < 0.75 ? 0 : ok.length - 1] : (any[0] ?? target + 1);
    } else {
      // head toward the next chord's root through chord tones (strong beats) or scale tones
      const target = nearest(pc(next.bass), prev);
      if (target > prev + 2) dir = 1;
      else if (target < prev - 2) dir = -1;
      if (prev >= HI - 3) dir = -1;
      if (prev <= LO + 3) dir = 1;
      const strong = (b % meter) % 2 === 0;
      const pool = strong ? tones : scale;
      const opts: number[] = [];
      for (let d = 1; d <= 5; d++) {
        const q = prev + dir * d;
        if (q >= LO && q <= HI && pool.includes(pc(q))) opts.push(q);
      }
      m = opts.length ? opts[Math.min(opts.length - 1, Math.floor(r() * 2))] : nearest(tones[1] ?? tones[0], prev + dir * 3);
    }
    if (m === prev && !startHere) m = m + (dir || 1) * (scale.includes(pc(m + 2 * dir)) ? 2 : 1);
    m = Math.max(LO, Math.min(HI, m));
    // a skip: a ghosted triplet before beats 2 or 4, on the note before
    if (out.length && (b % meter) % 2 === 1 && r() < 0.08) out.push({ beat: b - 1 / 3, midi: prev, ghost: true });
    out.push({ beat: b, midi: m });
    prev = m;
  }
  return out;
}

/** Rootless voicing candidates for a chord: both forms, in every octave placement inside D3–A4. */
export function rootless(c: ChartChordEv): number[][] {
  const iv = c.iv.map((x) => x % 12);
  const has = (x: number) => iv.includes(x);
  const third = has(4) ? 4 : has(3) ? 3 : has(5) ? 5 : 4;
  const seventh = has(10) ? 10 : has(11) ? 11 : has(9) ? 9 : null;
  const fifth = has(7) ? 7 : has(6) ? 6 : has(8) ? 8 : 7;
  const ninth = c.iv.find((x) => x === 13 || x === 15) !== undefined ? c.iv.find((x) => x === 13 || x === 15)! % 12 : c.iv.includes(14) || seventh !== null ? 2 : null;
  const thirteenth = c.iv.includes(21) ? 9 : null;
  const upper = thirteenth ?? fifth;
  const forms: number[][] = seventh === null ? [[third, fifth, 0], [0, third, fifth], [fifth, 0, third]] : [[third, upper, seventh, ninth ?? 0], [seventh, ninth ?? 0, third, upper]];
  const out: number[][] = [];
  for (const f of forms) {
    for (let base = 50; base <= 62; base++) {
      if (pc(base) !== pc(c.root + f[0])) continue;
      const v = [base];
      for (const x of f.slice(1)) {
        let m = v[v.length - 1] + 1;
        while (pc(m) !== pc(c.root + x)) m++;
        v.push(m);
      }
      if (v[v.length - 1] <= 70) out.push(v);
    }
  }
  return out.length ? out : [[60, 64, 67]];
}

/** The candidate nearest the previous voicing (least total movement, then the top voice nearest). */
export function voiceLead(cands: number[][], prev: number[] | null): number[] {
  if (!prev) return cands.sort((a, b) => Math.abs(a[0] - 55) - Math.abs(b[0] - 55))[0];
  const cost = (v: number[]) => {
    const a = [...v].sort((x, y) => x - y);
    const b = [...prev].sort((x, y) => x - y);
    let s = 0;
    for (let i = 0; i < Math.max(a.length, b.length); i++) s += Math.abs((a[Math.min(i, a.length - 1)] ?? 0) - (b[Math.min(i, b.length - 1)] ?? 0));
    return s + 0.5 * Math.abs(a[a.length - 1] - b[b.length - 1]);
  };
  return [...cands].sort((a, b) => cost(a) - cost(b))[0];
}

export interface CompHit {
  /** Beat from the chart's start (may be before a bar line: an anticipation). */
  beat: number;
  /** Length in beats. */
  len: number;
  notes: number[];
  vel: number;
}

/** Swing comping rhythms for one 4/4 bar: [beat, length] pairs, `sw` = the swung "and" (2/3 of a beat). */
const SWING_RHYTHMS = (sw: number): { w: number; hits: [number, number][] }[] => [
  { w: 3, hits: [[0, 0.8], [1 + sw, 1.2]] }, // Charleston
  { w: 2, hits: [[sw, 0.6], [2, 1]] }, // reverse Charleston
  { w: 2, hits: [[1, 0.5], [3, 0.5]] }, // 2 and 4
  { w: 2, hits: [[1 + sw, 0.6], [3 + sw, 1.2]] }, // offbeats, the last pushing into the next bar
  { w: 1, hits: [[0, 3.6]] }, // a held chord
  { w: 2, hits: [[0, 0.6], [2 + sw, 0.8]] },
  { w: 1, hits: [[3 + sw, 1.4]] }, // only the push
];

/** Comping for a whole chart in a style (swing, bossa, ballad, waltz, pop/rock use their own patterns). */
export function comping(p: ParsedChart, meter: number, total: number, style: 'swing' | 'bossa' | 'ballad' | 'waltz', seed: number, o: BandOpts = {}): CompHit[] {
  if (style === 'bossa') return bossaComping(p, meter, total, seed, o);
  const r = rng(seed ^ 0x5bd1e995);
  const out: CompHit[] = [];
  let prev: number[] | null = null;
  let lastPat = -1;
  let repeat = 0;
  const sw = 2 / 3;
  const voice = (c: ChartChordEv) => {
    const v = voiceLead(rootless(c), prev);
    prev = v;
    return v;
  };
  const bars = Math.ceil(total / meter);
  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * meter;
    const chords: { c: ChartChordEv; at: number }[] = [];
    for (let k = 0; k < meter; k++) {
      const c = chordAtBeat(p, meter, b0 + k);
      if (c && (!chords.length || chords[chords.length - 1].c !== c)) chords.push({ c, at: k });
    }
    if (!chords.length) continue;
    if (style === 'ballad') {
      for (const { c, at } of chords) out.push({ beat: b0 + at, len: chords.length > 1 ? 1.9 : meter - 0.1, notes: voice(c), vel: 0.3 + r() * 0.06 });
      continue;
    }
    if (style === 'waltz') {
      for (const { c, at } of chords) {
        const v = voice(c);
        for (const k of [1, 2]) if (k >= at && (chords.length === 1 || k < meter)) out.push({ beat: b0 + k, len: 0.6, notes: v, vel: 0.28 + r() * 0.05 });
      }
      continue;
    }
    // swing
    if (chords.length > 1) {
      // two chords: one hit each, the second sometimes anticipated
      const ant = r() < 0.35;
      out.push({ beat: b0 + chords[0].at, len: 1.4, notes: voice(chords[0].c), vel: 0.38 });
      out.push({ beat: b0 + chords[1].at - (ant ? 1 - sw : 0), len: 1.4, notes: voice(chords[1].c), vel: ant ? 0.42 : 0.36 });
      continue;
    }
    const pats = SWING_RHYTHMS(sw);
    let i: number;
    do {
      let x = r() * pats.reduce((s, q) => s + q.w, 0);
      i = 0;
      while (x > pats[i].w) x -= pats[i++].w;
    } while (i === lastPat && repeat >= 1);
    repeat = i === lastPat ? repeat + 1 : 0;
    lastPat = i;
    const c = chords[0].c;
    for (const [at, len] of pats[i].hits) {
      // a hit pushed into the next bar plays the next bar's chord
      const pushed = at + len > meter && at >= meter - 1;
      const cc = pushed ? chordAtBeat(p, meter, b0 + meter) ?? c : c;
      out.push({ beat: b0 + at, len, notes: voice(cc), vel: 0.34 + r() * 0.08 + (at % 1 ? 0.03 : 0) });
    }
  }
  return out.filter((h) => h.beat >= 0 && h.beat < total);
}

/** Close triads / 7ths in the middle register (G3 … about C5) for pop, rock, funk and Latin comping (no rootless forms). */
export function closeVoicings(c: ChartChordEv): number[][] {
  const iv = Array.from(new Set(c.iv.map((x) => x % 12))).filter((x) => x !== 0);
  const third = iv.find((x) => x === 3 || x === 4 || x === 5 || x === 2) ?? 4;
  const fifth = iv.find((x) => x === 6 || x === 7 || x === 8) ?? 7;
  const sev = iv.find((x) => x === 9 || x === 10 || x === 11);
  const tones = [0, third, fifth, ...(sev !== undefined ? [sev] : [])];
  const out: number[][] = [];
  // every inversion, its lowest note between G3 and F4
  for (let inv = 0; inv < tones.length; inv++) {
    const order = [...tones.slice(inv), ...tones.slice(0, inv)];
    for (let base = 55; base <= 65; base++) {
      if (pc(base) !== pc(c.root + order[0])) continue;
      const v = [base];
      for (const x of order.slice(1)) {
        let m = v[v.length - 1] + 1;
        while (pc(m) !== pc(c.root + x)) m++;
        v.push(m);
      }
      out.push(v);
    }
  }
  return out.length ? out : [[60, 64, 67]];
}

/** Comping styles of the harmony band under bass drills (BASS_VALIDATION §3: styles, riffs, pieces with a band). */
export type BandStyle =
  | 'swing' | 'bossa' | 'ballad' | 'waltz' | 'pop' | 'rock' | 'funk' | 'reggae' | 'latin' | 'shuffle' | 'hold'
  // SPEC-JAZZ-NEIGHBOURS §7.2: real Brazilian and Afro-Cuban styles in place of the one generic 'latin' ('latin' stays a
  // valid id: the clave-aware montuno, the same as 'mambo').
  | 'samba' | 'baiao' | 'chacha' | 'mambo' | 'bolero' | 'songo' | 'afro68'
  // SPEC-JAZZ-NEIGHBOURS §4, §5: soul-jazz, gospel 12/8, funk-jazz (STYLE-SOUL), trad and the second line
  // (STYLE-NEW-ORLEANS).
  | 'souljazz' | 'gospel68' | 'funkjazz' | 'trad' | 'secondline'
  // The soul-jazz boogaloo (STYLE-SOUL §2.2): straight 8ths, the Charleston comp; used only by the boogaloo groove's
  // content, hidden until its grid is verified (verifiedContent 'soul-boogaloo-grid').
  | 'boogaloo';
/** The Brazilian and Afro-Cuban styles (latinComping / brazilComping). */
export const LATIN_BAND_STYLES = ['samba', 'baiao', 'chacha', 'mambo', 'bolero', 'songo', 'afro68', 'latin'] as const;
type LatinBandStyle = (typeof LATIN_BAND_STYLES)[number];
const isLatinStyle = (s: BandStyle): s is LatinBandStyle => (LATIN_BAND_STYLES as readonly string[]).includes(s);
/** The soul and New Orleans styles (soulNolaComping). */
export const SOUL_NOLA_BAND_STYLES = ['souljazz', 'gospel68', 'funkjazz', 'trad', 'secondline'] as const;
type SoulNolaBandStyle = (typeof SOUL_NOLA_BAND_STYLES)[number];
const isSoulNolaStyle = (s: BandStyle): s is SoulNolaBandStyle => (SOUL_NOLA_BAND_STYLES as readonly string[]).includes(s);
type GrooveBandStyle = Exclude<BandStyle, 'swing' | 'bossa' | 'ballad' | 'waltz' | LatinBandStyle | SoulNolaBandStyle>;

const SW = 2 / 3;
/** [beat, length, velocity] rhythm cells for one 4/4 bar per groove style (other meters hold each chord). */
const CELLS: Record<GrooveBandStyle, [number, number, number][][]> = {
  pop: [
    [[0, 1.5, 0.36], [1.5, 1, 0.32], [2.5, 1.5, 0.34]],
    [[0, 2, 0.36], [2, 2, 0.32]],
    [[0, 0.5, 0.36], [1, 0.5, 0.3], [1.5, 1, 0.32], [3, 0.5, 0.3], [3.5, 0.5, 0.34]],
  ],
  rock: [
    [[0, 0.45, 0.4], [0.5, 0.45, 0.3], [1, 0.45, 0.34], [1.5, 0.45, 0.3], [2, 0.45, 0.38], [2.5, 0.45, 0.3], [3, 0.45, 0.34], [3.5, 0.45, 0.3]],
    [[0, 1.5, 0.4], [1.5, 2.5, 0.36]],
  ],
  funk: [
    [[0, 0.2, 0.38], [0.75, 0.2, 0.3], [1.5, 0.2, 0.34], [2.25, 0.2, 0.3], [3, 0.2, 0.32], [3.5, 0.2, 0.34]],
    [[0.5, 0.2, 0.34], [1, 0.2, 0.3], [1.75, 0.2, 0.32], [2.5, 0.2, 0.34], [3.25, 0.2, 0.3]],
  ],
  reggae: [
    [[1, 0.3, 0.34], [3, 0.3, 0.34]],
    [[0.5, 0.25, 0.3], [1.5, 0.25, 0.32], [2.5, 0.25, 0.3], [3.5, 0.25, 0.32]],
  ],
  shuffle: [
    [[1, 0.4, 0.34], [1 + SW, 0.3, 0.28], [3, 0.4, 0.34], [3 + SW, 0.3, 0.28]],
    [[0, 0.6, 0.34], [1, 0.4, 0.3], [2, 0.6, 0.32], [3, 0.4, 0.3]],
  ],
  // the Charleston (1 and the "and" of 2) in straight 8ths: the soul-jazz basic comp ([V] Purcell, STYLE-SOUL §2.3)
  boogaloo: [[[0, 0.5, 0.36], [1.5, 0.5, 0.34]]],
  hold: [[[0, 3.9, 0.3]]],
};

/**
 * The harmony band's comping for any style: the jazz styles go to `comping` (rootless voicings); the groove styles
 * (pop, rock, funk, reggae, Latin, shuffle, a held pad) use close voicings led by voice leading and one rhythm cell a
 * bar from the style's vocabulary. Every chord change gets a hit at its own beat. Pure and seeded.
 */
export function bandComping(p: ParsedChart, meter: number, total: number, style: BandStyle, seed: number, o: BandOpts = {}): CompHit[] {
  if (style === 'waltz' || ((style === 'swing' || style === 'bossa' || style === 'ballad') && meter === 4)) return comping(p, meter, total, style, seed, o);
  if (isLatinStyle(style)) {
    const hits = style === 'samba' || style === 'baiao' ? brazilComping(p, meter, total, style, seed, o) : latinComping(p, meter, total, style, seed, o);
    if (hits) return hits;
  }
  if (isSoulNolaStyle(style)) {
    const hits = soulNolaComping(p, meter, total, style, seed);
    if (hits) return hits;
  }
  const st: GrooveBandStyle = style === 'swing' || style === 'bossa' || style === 'ballad' || isLatinStyle(style) || isSoulNolaStyle(style) ? 'hold' : style;
  const r = rng(seed ^ 0x2545f491);
  const out: CompHit[] = [];
  let prev: number[] | null = null;
  const voice = (c: ChartChordEv) => {
    const v = voiceLead(closeVoicings(c), prev);
    prev = v;
    return v;
  };
  const bars = Math.ceil(total / meter - 1e-9);
  let last = -1;
  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * meter;
    const cells = meter === 4 ? CELLS[st] : [[[0, meter - 0.1, 0.3]] as [number, number, number][]];
    let i = Math.floor(r() * cells.length);
    if (i === last && cells.length > 1 && r() < 0.5) i = (i + 1) % cells.length;
    last = i;
    const hits: CompHit[] = [];
    for (const [at, len, vel] of cells[i]) {
      const c = chordAtBeat(p, meter, b0 + at);
      if (c) hits.push({ beat: b0 + at, len, notes: [], vel: vel + r() * 0.04 });
    }
    // a chord that starts inside the bar with no hit on its beat gets one there; held hits stop at the change
    for (let k = 1; k < meter; k++) {
      const ck = chordAtBeat(p, meter, b0 + k);
      if (!ck || ck === chordAtBeat(p, meter, b0 + k - 1)) continue;
      for (const h of hits) if (h.beat < b0 + k && h.beat + h.len > b0 + k) h.len = b0 + k - h.beat - 0.05;
      if (!hits.some((h) => Math.abs(h.beat - (b0 + k)) < 1e-6)) hits.push({ beat: b0 + k, len: 0.9, notes: [], vel: 0.32 });
    }
    hits.sort((a, b) => a.beat - b.beat);
    for (const h of hits) out.push({ ...h, notes: voice(chordAtBeat(p, meter, h.beat)!) });
  }
  return out.filter((h) => h.beat >= 0 && h.beat < total);
}

// ---------------------------------------------------------------- Brazilian and Afro-Cuban styles
// SPEC-JAZZ-NEIGHBOURS §7.2, written only from the verified patterns of docs/research/STYLE-BRAZIL.md and
// STYLE-AFROCUBAN.md ([V] / well-sourced [C]); the unverified figures ([?]) are left out and named where they would be.

/** Clave direction of a two-bar timeline: the bar with three strokes first (3-2) or second (2-3). */
export type ClaveDir = '32' | '23';
export interface BandOpts {
  /** The drill's clave (from its groove's two-bar rim lane); a style that needs one and has none takes its default. */
  clave?: ClaveDir;
  /** The band's bar 0 is the drill's bar `barOffset` (leading empty bars), so the two-bar cycle lines up with the drums. */
  barOffset?: number;
}

/**
 * The clave direction a drum groove plays: a two-bar Latin groove whose rim lane (the cross-stick clave) has three
 * strokes in its first bar is 3-2, three in its second 2-3 (son clave, the bossa clave). Other grooves: null.
 */
export function claveOfGroove(groove: string | undefined): ClaveDir | null {
  const g = groove ? GROOVES.find((x) => x.id === groove) : undefined;
  if (!g || g.bars !== 2 || !g.r) return null;
  const half = g.r.length / 2;
  const a = [...g.r.slice(0, half)].filter((c) => c === 'x').length;
  const b = [...g.r.slice(half)].filter((c) => c === 'x').length;
  return a === 3 && b === 2 ? '32' : a === 2 && b === 3 ? '23' : null;
}

/** The three-side of the clave at absolute bar `bar`. */
const threeSide = (bar: number, clave: ClaveDir) => (bar % 2 === 0) === (clave === '32');

/** Hits [beat, length] of one 4/4 bar. */
type Cell = [number, number][];
/**
 * The bossa comping figures (STYLE-BRAZIL §1(a), one bar = 8 steps of 8ths):
 *   F1  x.x..x..  1, 2, the "and" of 3, over the bass's 1 and 3 [V] (Wikipedia / Garcia; Gray);
 *   F2  x..x..x. | ..x..x..  the bossa-clave comp 3-2, [C] Munro over the [V] clave; 2-3 is its two bars swapped [V];
 *   F4  .x.x.x.x  all upbeats, as a variation [V] (JG lessons).
 * F3 (the syncopated two-bar batida) is [?] (STYLE-BRAZIL task B1) and is not played.
 */
const BOSSA_F1: Cell = [[0, 1], [1, 1.4], [2.5, 1.4]];
const BOSSA_F2: [Cell, Cell] = [[[0, 1], [1.5, 1], [3, 0.9]], [[1, 1], [2.5, 1.4]]];
const BOSSA_F4: Cell = [[0.5, 0.45], [1.5, 0.45], [2.5, 0.45], [3.5, 0.45]];

/**
 * Pick a figure per two-bar block from weighted choices, never the same one three blocks running ("vary, don't loop":
 * Faria & Korman, STYLE-BRAZIL §0.5 [V]).
 */
function figurePlan(n: number, weights: number[], r: () => number): number[] {
  const out: number[] = [];
  const sum = weights.reduce((a, b) => a + b, 0);
  for (let k = 0; k < n; k++) {
    let i = 0;
    for (let tries = 0; tries < 6; tries++) {
      let x = r() * sum;
      i = 0;
      while (i < weights.length - 1 && x > weights[i]) x -= weights[i++];
      if (!(weights.length > 1 && k >= 2 && out[k - 1] === i && out[k - 2] === i)) break;
    }
    out.push(i);
  }
  return out;
}

/**
 * Anticipated changes (STYLE-BRAZIL §1(a) F5 [V] Ward: the new chord on the "and" before the bar line): at most bar
 * lines where the chord changes, a hit on the downbeat moves `ant` earlier (or one is added there), and the hits that
 * fall `ant` before a chord's start sound that chord (the voicing pass). Pure.
 */
function anticipate(hits: CompHit[], p: ParsedChart, meter: number, total: number, ant: number, r: () => number, step = meter): void {
  for (let b0 = step; b0 < total; b0 += step) {
    const c = chordAtBeat(p, meter, b0);
    if (!c || c === chordAtBeat(p, meter, b0 - 1e-3) || r() > 0.8) continue;
    const at = hits.findIndex((h) => Math.abs(h.beat - b0) < 1e-6);
    if (!hits.some((h) => Math.abs(h.beat - (b0 - ant)) < 1e-6)) {
      if (at >= 0) hits[at].beat = b0 - ant;
      else hits.push({ beat: b0 - ant, len: 1, notes: [], vel: 0.34 });
    } else if (at >= 0) hits.splice(at, 1);
    for (const h of hits) if (h.beat < b0 - ant - 1e-6 && h.beat + h.len > b0 - ant) h.len = b0 - ant - h.beat - 0.05;
  }
  hits.sort((a, b) => a.beat - b.beat);
}

/**
 * The band's bossa (STYLE-BRAZIL §8: the comp was one fixed clave figure): F2 in the drums' clave direction (default
 * 3-2, the bossa groove), F1 and F4, chosen per two bars; the changes anticipated by an 8th; rootless voicings kept
 * low and soft (the "subdued and restrained" energy, Jovino [V]); straight 8ths (§0.2 [V]). Other meters hold the chord.
 */
function bossaComping(p: ParsedChart, meter: number, total: number, seed: number, o: BandOpts): CompHit[] {
  const r = rng(seed ^ 0x5bd1e995);
  const off = o.barOffset ?? 0;
  const clave = o.clave ?? '32';
  const bars = Math.ceil(total / meter - 1e-9);
  const hits: CompHit[] = [];
  if (meter !== 4) {
    for (let b0 = 0; b0 < total; b0 += p.bars * meter) for (const c of p.chords) hits.push({ beat: b0 + c.bar * meter + c.at, len: c.beats - 0.1, notes: [], vel: 0.3 });
  } else {
    const plan = figurePlan(Math.ceil((bars + off) / 2) + 1, [3, 2, 1], r);
    for (let bar = 0; bar < bars; bar++) {
      const a = bar + off;
      const fig = plan[Math.floor(a / 2)];
      const cell = fig === 0 ? BOSSA_F2[threeSide(a, clave) ? 0 : 1] : fig === 1 ? BOSSA_F1 : BOSSA_F4;
      for (const [at, len] of cell) hits.push({ beat: bar * 4 + at, len, notes: [], vel: 0.3 + r() * 0.05 });
    }
    // a chord that starts inside a bar with no hit near it gets one on its beat
    for (let b0 = 0; b0 < total; b0 += p.bars * 4)
      for (const c of p.chords) {
        const at = b0 + c.bar * 4 + c.at;
        if (c.at > 0 && at < total && !hits.some((h) => h.beat > at - 0.75 && h.beat <= at + 1e-6)) hits.push({ beat: at, len: 0.9, notes: [], vel: 0.32 });
      }
    hits.sort((a, b) => a.beat - b.beat);
    anticipate(hits, p, meter, total, 0.5, r);
  }
  let prev: number[] | null = null;
  const out: CompHit[] = [];
  for (const h of hits) {
    const c = chordAtBeat(p, meter, h.beat + (meter === 4 ? 0.5 : 0) + 1e-6);
    if (!c) continue;
    const v = voiceLead(rootless(c), prev);
    prev = v;
    out.push({ ...h, notes: v });
  }
  return out.filter((h) => h.beat >= 0 && h.beat < total);
}

/**
 * Samba and baião comping, written in 2/4 (a 4/4 bar of the chart = two 2/4 bars; STYLE-BRAZIL §0.1 [V]):
 *   samba: the tamborim layer over the surdo (§0.4 [V] Jovino) — F1 on the 16th grid (steps 0, 2, 5), or the
 *          bossa-clave comp at 16ths (Munro: samba is "nearly the same rhythm as the syncopated bossa pattern" [V]);
 *          the changes anticipated by a 16th (Jovino [V]);
 *   baião: the chords not syncopated (Munro [V]), in 8ths ([C], §3.2).
 * Meters other than 2 and 4: null (the caller holds the chord).
 */
function brazilComping(p: ParsedChart, meter: number, total: number, style: 'samba' | 'baiao', seed: number, o: BandOpts): CompHit[] | null {
  if (meter !== 4 && meter !== 2) return null;
  const r = rng(seed ^ 0x2c1b3c6d);
  const off = (o.barOffset ?? 0) * (meter / 2);
  const halves = Math.ceil(total / 2 - 1e-9);
  const hits: CompHit[] = [];
  const plan = figurePlan(Math.ceil((halves + off) / 2) + 1, [2, 1], r);
  for (let h = 0; h < halves; h++) {
    const a = h + off;
    let cell: Cell;
    if (style === 'baiao') cell = [[0, 0.4], [0.5, 0.4], [1, 0.4], [1.5, 0.4]];
    else if (plan[Math.floor(a / 2)] === 0) cell = [[0, 0.4], [0.5, 0.6], [1.25, 0.6]];
    else cell = a % 2 === 0 ? [[0, 0.6], [0.75, 0.6], [1.5, 0.4]] : [[0.5, 0.6], [1.25, 0.6]];
    for (const [at, len] of cell) hits.push({ beat: h * 2 + at, len, notes: [], vel: (style === 'samba' ? 0.34 : 0.3) + r() * 0.05 });
  }
  if (style === 'samba') anticipate(hits, p, meter, total, 0.25, r, 2);
  let prev: number[] | null = null;
  const out: CompHit[] = [];
  for (const h of hits) {
    const c = chordAtBeat(p, meter, h.beat + (style === 'samba' ? 0.25 : 0) + 1e-6);
    if (!c) continue;
    const v = voiceLead(style === 'samba' ? rootless(c) : closeVoicings(c), prev);
    prev = v;
    out.push({ ...h, notes: v });
  }
  return out.filter((h) => h.beat >= 0 && h.beat < total);
}

/**
 * The Afro-Cuban styles (STYLE-AFROCUBAN §2, §7). Chords are close voicings led by voice leading.
 *   mambo / latin: the guajeo's onbeat/offbeat motif, chosen per TWO-bar cycle by the clave (F5): the three-side bar all
 *     on the offbeats, the two-side bar on the beats (§2.1 [V] Peñalosa, Moore); the drill's clave, else 2-3 ("most salsa
 *     piano guajeos use the 2-3 form" [V]). Per cycle either ponchando block chords [V] or the broken figure — the line
 *     note in octaves against the inner chord tones [C] Mauleón; offbeat hits anticipate the next chord by an 8th [C].
 *   chacha: the montuno on the beats in every bar (STYLE-AFROCUBAN §2.5 [V]: Jorrín's "as little syncopation as
 *     possible", Wikipedia Cha-cha-chá; "more onbeats", Moore 2009: 15), ponchando or the broken figure per two-bar
 *     cycle, as k-montuno 13–16. No clave direction (§2.5 [?]); the piano's own "cha-cha-chá" cell is not sourced, so the
 *     band leaves it to the drums (the conga on 4 and its "and").
 *   songo: the right hand on the four beats ([V] Moore via Wikipedia); its left-hand cells are [?] and are left out.
 *   bolero: slow broken chords in 8ths (§2.6: "arpeggios, broken chords", Soundbrenner; Delfín's semi-arpeggios, Tapia
 *     Tovar 2007) — an even up-and-down arpeggio of the chord, as k-montuno 20; the bass on 1 and 3 (styleBand.ts).
 *   afro68: the bell is the referent (§6.1 [V]); the chord placement on the bell is [?], so the band only marks each
 *     dotted-quarter beat (a 4/4 chart bar = four dotted quarters; 6 or 12 eighth-beat bars every 3 eighths).
 * Meters other than 4 (and 2 / 6 / 12 for afro68): null.
 */
function latinComping(p: ParsedChart, meter: number, total: number, style: Exclude<LatinBandStyle, 'samba' | 'baiao'>, seed: number, o: BandOpts): CompHit[] | null {
  const r = rng(seed ^ 0x7f4a7c15);
  const off = o.barOffset ?? 0;
  const bars = Math.ceil(total / meter - 1e-9);
  const hits: (CompHit & { part?: 'oct' | 'in' | 'arp' })[] = [];
  if (style === 'afro68') {
    const step = meter === 4 || meter === 2 ? 1 : meter === 6 || meter === 12 ? 3 : 0;
    if (!step) return null;
    for (let b = 0; b < total; b += step) hits.push({ beat: b, len: step * 0.9, notes: [], vel: b % meter === 0 ? 0.34 : 0.28 });
  } else {
    if (meter !== 4) return null;
    const clave = o.clave ?? '23';
    const plan = figurePlan(Math.ceil((bars + off) / 2) + 1, [1, 2], r);
    for (let bar = 0; bar < bars; bar++) {
      const b0 = bar * 4;
      const a = bar + off;
      if (style === 'songo') {
        for (let k = 0; k < 4; k++) hits.push({ beat: b0 + k, len: 0.4, notes: [], vel: 0.32 + (k === 0 ? 0.03 : 0) });
      } else if (style === 'bolero') {
        for (let k = 0; k < 8; k++) hits.push({ beat: b0 + k / 2, len: 0.9, notes: [], vel: 0.26 + (k === 0 ? 0.04 : 0), part: 'arp' });
      } else {
        const offbeat = style !== 'chacha' && threeSide(a, clave);
        const broken = plan[Math.floor(a / 2)] === 1;
        for (let k = 0; k < 4; k++) hits.push({ beat: b0 + k + (offbeat ? 0.5 : 0), len: 0.42, notes: [], vel: 0.32 + r() * 0.04, ...(broken ? { part: k % 2 === 0 ? ('oct' as const) : ('in' as const) } : {}) });
      }
    }
  }
  let prev: number[] | null = null;
  let lastC: ChartChordEv | null = null;
  let arp = 0;
  const out: CompHit[] = [];
  for (const h of hits) {
    const offbeat = Math.abs(h.beat - Math.round(h.beat)) > 1e-6;
    const c = chordAtBeat(p, meter, h.beat + (offbeat && style !== 'bolero' ? 0.5 : 0) + 1e-6);
    if (!c) continue;
    if (c !== lastC || prev === null) {
      prev = voiceLead(closeVoicings(c), prev);
      arp = 0;
      lastC = c;
    }
    const v = [...prev].sort((x, y) => x - y);
    const top = v[v.length - 1];
    let notes = v;
    // the line note in octaves with one chord tone inside; then the inner tones under the held thumb ([C] Mauleón)
    const inner = v.slice(0, -1).filter((m) => m > top - 12);
    if (h.part === 'oct') notes = [top - 12, ...inner.slice(-1), top];
    else if (h.part === 'in') notes = [top - 12, ...inner];
    else if (h.part === 'arp') {
      const up = [...v, ...v.slice(1, -1).reverse()];
      notes = [up[arp++ % up.length]];
    }
    out.push({ beat: h.beat, len: h.len, notes: notes.length ? notes : v, vel: h.vel });
  }
  return out.filter((h) => h.beat >= 0 && h.beat < total);
}

// ---------------------------------------------------------------- soul-jazz, gospel, funk-jazz, New Orleans
// SPEC-JAZZ-NEIGHBOURS §4, §5, written only from docs/research/STYLE-SOUL.md and STYLE-NEW-ORLEANS.md ([V] / well-
// sourced [C]). The boogaloo is a groove style (CELLS), hidden with its grid (STYLE-SOUL §2.2).

/** Guide tones (3 and 7, either on top) of a chord, every placement between D3 and about A4 ([V] Purcell, STYLE-SOUL §2.3). */
export function guideTones(c: ChartChordEv): number[][] {
  const iv = c.iv.map((x) => x % 12);
  const has = (x: number) => iv.includes(x);
  const third = has(4) ? 4 : has(3) ? 3 : has(5) ? 5 : 4;
  const sev = has(10) ? 10 : has(11) ? 11 : has(9) ? 9 : 10;
  const out: number[][] = [];
  for (let base = 50; base <= 64; base++) {
    if (pc(base) === pc(c.root + third)) out.push([base, base + pc(sev - third)]);
    if (pc(base) === pc(c.root + sev)) out.push([base, base + pc(third - sev)]);
  }
  return out.filter((v) => v[1] > v[0]);
}

/** The chord's plain triad (root, 3rd, 5th) as a chord event: gospel right-hand triads (STYLE-SOUL §1.4). */
const triadOf = (c: ChartChordEv): ChartChordEv => {
  const iv = c.iv.map((x) => x % 12);
  const third = iv.includes(4) ? 4 : iv.includes(3) ? 3 : iv.includes(5) ? 5 : 4;
  const fifth = iv.includes(7) ? 7 : iv.includes(6) ? 6 : iv.includes(8) ? 8 : 7;
  return { ...c, iv: [0, third, fifth] };
};

/**
 * The soul and New Orleans band styles (4/4 only; other meters: null, the caller holds the chord):
 *   souljazz: the Charleston (beat 1 and the swung "and" of 2) in two-note 3–7 guide tones ([V] Purcell, Premier
 *     Guitar "Style Guide: Soul Jazz"); a second chord in the bar gets its own hit.
 *   gospel68: the 12/8 feel — a light triad on every triplet 8th, the beats accented ([C] PianoGroove "12/8 Grooves",
 *     Tim Richards "Gospel groove": "RH triads repeat the triplet pulse").
 *   funkjazz: extended voicings (9ths, rootless) on the downbeat of every beat, the "one" accented ([V] Wikipedia
 *     *Funk*: the one, extended chords; [C] the chord on each downbeat, funk handouts).
 *   trad: the oom-pah upper half — a chord on 2 and 4 in the middle register ([V] the stride/ragtime left hand: bass on
 *     1 and 3, chord on 2 and 4, AllMusic / NPR); the bass plays the 1 and 3.
 *   secondline: a brass band has no piano (STYLE-NEW-ORLEANS §4.2): nothing; the tuba bass and the drums carry it.
 */
function soulNolaComping(p: ParsedChart, meter: number, total: number, style: SoulNolaBandStyle, seed: number): CompHit[] | null {
  if (style === 'secondline') return [];
  if (meter !== 4) return null;
  const r = rng(seed ^ 0x1b873593);
  const bars = Math.ceil(total / meter - 1e-9);
  const hits: (CompHit & { c: ChartChordEv })[] = [];
  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4;
    const chords: { c: ChartChordEv; at: number }[] = [];
    for (let k = 0; k < 4; k++) {
      const c = chordAtBeat(p, meter, b0 + k);
      if (c && (!chords.length || chords[chords.length - 1].c !== c)) chords.push({ c, at: k });
    }
    if (!chords.length) continue;
    const at = (b: number) => chordAtBeat(p, meter, b0 + b)!;
    if (style === 'souljazz') {
      if (chords.length > 1) for (const x of chords) hits.push({ beat: b0 + x.at, len: 1.3, notes: [], vel: 0.36, c: x.c });
      else {
        hits.push({ beat: b0, len: 0.8, notes: [], vel: 0.36 + r() * 0.04, c: chords[0].c });
        hits.push({ beat: b0 + 1 + SW, len: 1.2, notes: [], vel: 0.33 + r() * 0.04, c: chords[0].c });
      }
    } else if (style === 'gospel68') {
      for (let k = 0; k < 12; k++) hits.push({ beat: b0 + k / 3, len: 0.3, notes: [], vel: k % 3 === 0 ? 0.32 : 0.22, c: at(k / 3) });
    } else if (style === 'funkjazz') {
      for (let k = 0; k < 4; k++) hits.push({ beat: b0 + k, len: 0.22, notes: [], vel: k === 0 ? 0.42 : 0.3, c: at(k) });
    } else {
      for (const k of [1, 3]) hits.push({ beat: b0 + k, len: 0.45, notes: [], vel: 0.3 + r() * 0.04, c: at(k) });
    }
  }
  let prev: number[] | null = null;
  const out: CompHit[] = [];
  for (const h of hits) {
    const cands = style === 'souljazz' ? guideTones(h.c) : style === 'gospel68' ? closeVoicings(triadOf(h.c)) : style === 'funkjazz' ? rootless(h.c) : closeVoicings(h.c);
    const v = voiceLead(cands.length ? cands : closeVoicings(h.c), prev);
    prev = v;
    out.push({ beat: h.beat, len: h.len, notes: v, vel: h.vel });
  }
  return out.filter((h) => h.beat >= 0 && h.beat < total);
}

/**
 * The funk-jazz bass under the band, one bar of 16ths on the chord ([C] STYLE-SOUL §3.2, the generic funk line
 * R . g R' . . g ♭7 . 5 . g R . g ♭3 — R' the octave, g a ghosted dead note; the 7th and 3rd are the chord's own), the
 * "one" accented ([V] Wikipedia *Funk*). 4/4 only.
 */
export function funkBass(p: ParsedChart, meter: number, total: number): (BassNote & { acc?: boolean })[] {
  if (meter !== 4) return [];
  const out: (BassNote & { acc?: boolean })[] = [];
  for (let b0 = 0; b0 < total; b0 += 4) {
    const c = chordAtBeat(p, meter, b0);
    if (!c) continue;
    const iv = c.iv.map((x) => x % 12);
    const third = iv.includes(3) ? 3 : 4;
    const sev = iv.includes(10) ? 10 : iv.includes(11) ? 11 : 10;
    const R = nearest(pc(c.bass), 36);
    const cell: [number, number | 'g'][] = [[0, 0], [2, 'g'], [3, 12], [6, 'g'], [7, sev], [9, 7], [11, 'g'], [12, 0], [14, 'g'], [15, third]];
    for (const [step, iv2] of cell) {
      const beat = b0 + step / 4;
      if (beat >= total) continue;
      if (iv2 === 'g') out.push({ beat, midi: R, ghost: true });
      else out.push({ beat, midi: R + iv2 > HI ? R + iv2 - 12 : R + iv2, ...(step === 0 ? { acc: true } : {}) });
    }
  }
  return out;
}

/** The 2-feel / tuba bass: the root on 1, the 5th on 3 ([V] the march pulse on 1 and 3, Doleac; [C] the tuba in 2, Schuller). */
export function twoFeelBass(p: ParsedChart, meter: number, total: number): BassNote[] {
  const out: BassNote[] = [];
  let prev = 36;
  for (let b = 0; b < total; b += meter / 2) {
    const c = chordAtBeat(p, meter, b);
    if (!c) continue;
    const fifth = c.iv.includes(7) ? 7 : c.iv.includes(6) ? 6 : c.iv.includes(8) ? 8 : 7;
    // a chord's first half note takes its bass, its second the 5th
    const pcx = b % meter === 0 || chordAtBeat(p, meter, b - meter / 2) !== c ? c.bass : pc(c.root + fifth);
    const m = nearest(pc(pcx), prev);
    out.push({ beat: b, midi: m });
    prev = m;
  }
  return out;
}

/**
 * The tumbao under the band (STYLE-AFROCUBAN §4.1): nothing on 1, the "&" of 2 (bombo) and beat 4 (ponche) held over
 * the bar line [V] (Peñalosa, Moore via Wikipedia); the note on 4 is the next bar's root (the anticipated bass, [C]
 * Manuel 1985); the "&" of 2 the chord's 5th (as the b-latin drills). 4/4 only; beats from the chart's start.
 */
export function tumbaoBass(p: ParsedChart, meter: number, total: number): BassNote[] {
  if (meter !== 4) return [];
  const out: BassNote[] = [];
  let prev = 40;
  for (let b0 = 0; b0 < total; b0 += 4) {
    const c = chordAtBeat(p, meter, b0);
    const nx = chordAtBeat(p, meter, b0 + 4) ?? c;
    if (!c || !nx) continue;
    const fifth = c.iv.includes(7) ? 7 : c.iv.includes(6) ? 6 : c.iv.includes(8) ? 8 : 7;
    const f = nearest(pc(c.root + fifth), prev);
    out.push({ beat: b0 + 1.5, midi: f });
    const rt = nearest(pc(nx.bass), f);
    if (b0 + 3 < total) out.push({ beat: b0 + 3, midi: rt });
    prev = rt;
  }
  return out;
}
