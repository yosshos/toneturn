// My charts (SPEC-0.48 §P2): type a chord chart, get a backing track in a style, any key and tempo. Pure.
// Chart text: bars split by "|", chords in a bar split the bar evenly, "%" repeats the previous bar, "/" (alone) repeats
// the previous chord inside a bar (e.g. "C / F /" = C for 2 beats, F for 2). Symbols: C, Cm, C7, Cmaj7 (CΔ), Cm7, Cm7b5
// (Cø), Cdim (C°), Cdim7 (C°7), Caug (C+), C6, Cm6, C9, Cmaj9, Cm9, C11, C13, C7b9, C7#9, C7#11, C7alt, Csus4, Csus2,
// C7sus4, Cadd9, C5, with an optional slash bass (C/E).

import type { NoteEvent } from './lesson';
import { comping, hashOf, walkingBass } from './band';
import { countInBeats, countInEvents } from './drills/timeline';
import { colourClose } from './voicing/build';

export interface ChartChordEv {
  /** Root pitch class 0–11. */
  root: number;
  /** Intervals above the root (semitones). */
  iv: number[];
  /** Bass pitch class (slash chord), else the root. */
  bass: number;
  /** The symbol as typed (normalised). */
  sym: string;
  beats: number;
  /** Bar index (0-based) and beat inside the bar where it starts. */
  bar: number;
  at: number;
}

export type ChartStyle = 'swing' | 'pop' | 'rock' | 'bossa' | 'ballad' | 'waltz';
export const CHART_STYLES: ChartStyle[] = ['swing', 'pop', 'rock', 'bossa', 'ballad', 'waltz'];
export const STYLE_NAME: Record<ChartStyle, { en: string; he: string }> = {
  swing: { en: 'Swing', he: 'סווינג' },
  pop: { en: 'Pop', he: 'פופ' },
  rock: { en: 'Rock', he: 'רוק' },
  bossa: { en: 'Bossa nova', he: 'בוסה נובה' },
  ballad: { en: 'Ballad', he: 'בלדה' },
  waltz: { en: 'Waltz (3/4)', he: 'ואלס (3/4)' },
};

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL: [RegExp, number[]][] = [
  [/^(maj13|Δ13)$/, [0, 4, 7, 11, 14, 21]],
  [/^(maj7#11|Δ7?#11|maj7♯11|maj9#11)$/, [0, 4, 7, 11, 18]],
  [/^(maj7#5|Δ7?#5|maj7\+5)$/, [0, 4, 8, 11]],
  [/^(13b9|13♭9)$/, [0, 4, 10, 13, 21]],
  [/^(7b13|7♭13)$/, [0, 4, 7, 10, 20]],
  // canon wave 4 (2026-12-07): the secondary dominants' default colours (owner; Naus, Advanced Harmonic Concepts p. 31):
  // V7/ii = 9 and ♭13, V7/iii / V7/vi / V7 into i = ♭9 and ♭13
  [/^(9b13|9♭13|7\(9,b13\))$/, [0, 4, 7, 10, 14, 20]],
  [/^(7b9b13|7♭9♭13|7\(b9,b13\))$/, [0, 4, 7, 10, 13, 20]],
  // owner 2026-12-08 (memory dominant-tensions-2026-12-08): the optional ♯9 on V7/iii and V7/vi; the backdoor ♭VII7's
  // Lydian dominant 9 ♯11 13
  [/^(7b9#9b13|7♭9♯9♭13)$/, [0, 4, 7, 10, 13, 15, 20]],
  [/^(13#11|13♯11)$/, [0, 4, 7, 10, 14, 18, 21]],
  [/^(7#5|7\+5?|aug7|\+7)$/, [0, 4, 8, 10]],
  [/^(7b9sus4?|7♭9sus4?)$/, [0, 5, 7, 10, 13]],
  [/^(9sus4?|13sus4?)$/, [0, 5, 7, 10, 14]],
  [/^(maj9|Δ9)$/, [0, 4, 7, 11, 14]],
  [/^(maj7|Δ7?|M7)$/, [0, 4, 7, 11]],
  [/^(m7b5|m7♭5|ø7?|-7b5)$/, [0, 3, 6, 10]],
  [/^(dim7|°7|o7)$/, [0, 3, 6, 9]],
  [/^(dim|°|o)$/, [0, 3, 6]],
  [/^(aug|\+)$/, [0, 4, 8]],
  [/^(m\(?maj7\)?|mΔ7?|mM7)$/, [0, 3, 7, 11]],
  [/^(m9|-9)$/, [0, 3, 7, 10, 14]],
  [/^(m11|-11)$/, [0, 3, 7, 10, 14, 17]],
  [/^(m7|-7|min7)$/, [0, 3, 7, 10]],
  [/^(m6|-6)$/, [0, 3, 7, 9]],
  [/^(m|-|min)$/, [0, 3, 7]],
  [/^(7sus4?|7sus)$/, [0, 5, 7, 10]],
  [/^sus4?$/, [0, 5, 7]],
  [/^sus2$/, [0, 2, 7]],
  [/^(7b9|7♭9)$/, [0, 4, 7, 10, 13]],
  [/^(7#9|7♯9)$/, [0, 4, 7, 10, 15]],
  [/^(7#11|7♯11)$/, [0, 4, 7, 10, 18]],
  [/^7alt$/, [0, 4, 10, 13, 15, 20]],
  [/^13$/, [0, 4, 7, 10, 14, 21]],
  [/^11$/, [0, 7, 10, 14, 17]],
  [/^9$/, [0, 4, 7, 10, 14]],
  [/^7$/, [0, 4, 7, 10]],
  [/^6\/?9$/, [0, 4, 7, 9, 14]],
  [/^6$/, [0, 4, 7, 9]],
  [/^add9$/, [0, 4, 7, 14]],
  [/^5$/, [0, 7]],
  [/^(maj|M)?$/, [0, 4, 7]],
];

const pcOf = (s: string): number | null => {
  const m = /^([A-Ga-g])([#♯b♭]?)$/.exec(s);
  if (!m) return null;
  const base = LETTER[m[1].toUpperCase()];
  const acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
  return (base + acc + 12) % 12;
};

/** Parse one chord symbol; null when it is not one. */
export function parseChord(sym: string): { root: number; iv: number[]; bass: number } | null {
  // a chord symbol reads the same every time (the quality table is tried in order: a chart is parsed again for each key
  // of each item): kept by symbol, each caller handed a fresh object as before
  let c = CHORDS.get(sym);
  if (c === undefined) CHORDS.set(sym, (c = readChord(sym)));
  return c && { root: c.root, iv: c.iv, bass: c.bass };
}
const CHORDS = new Map<string, { root: number; iv: number[]; bass: number } | null>();
function readChord(sym: string): { root: number; iv: number[]; bass: number } | null {
  const m = /^([A-G][#♯b♭]?)([^/]*)(?:\/([A-G][#♯b♭]?))?$/.exec(sym.trim());
  if (!m) return null;
  const root = pcOf(m[1]);
  if (root === null) return null;
  const q = QUAL.find(([re]) => re.test(m[2]));
  if (!q) return null;
  const bass = m[3] ? pcOf(m[3]) : root;
  if (bass === null) return null;
  return { root, iv: q[1], bass };
}

export interface ParsedChart {
  chords: ChartChordEv[];
  bars: number;
  /** Tokens that are not chords (shown to the user). */
  errors: string[];
}

/**
 * Bars `from`..`to` (inclusive, 0-based) of a chart as a chart of their own, re-based to bar 0 — the loop the chart
 * player plays (COURSE-FEEDBACK-UI slice 3). A bar with no chord of its own takes the chord sounding into it.
 */
export function sliceChart(p: ParsedChart, from: number, to: number, meter = 4): ParsedChart {
  const a = Math.max(0, Math.min(from, to, p.bars - 1));
  const b = Math.min(p.bars - 1, Math.max(from, to, a));
  const total = (b - a + 1) * meter;
  const inside = p.chords.filter((c) => c.bar >= a && c.bar <= b);
  const chords = inside.map((c) => ({ ...c, bar: c.bar - a }));
  if (!inside.some((c) => c.bar === a && c.at === 0)) {
    const before = [...p.chords].reverse().find((c) => c.bar < a);
    const firstAt = inside.length ? (inside[0].bar - a) * meter + inside[0].at : total;
    if (before) chords.unshift({ ...before, bar: 0, at: 0, beats: firstAt });
  }
  // A chord sounding past the loop's end stops at the end.
  return { chords: chords.map((c) => ({ ...c, beats: Math.max(0, Math.min(c.beats, total - (c.bar * meter + c.at))) })), bars: b - a + 1, errors: [] };
}

/** Parse a whole chart in a meter (beats per bar). */
export function parseChart(text: string, meter = 4): ParsedChart {
  const bars = text
    .replace(/\n/g, '|')
    .split('|')
    .map((b) => b.trim())
    .filter((b) => b.length);
  const chords: ChartChordEv[] = [];
  const errors: string[] = [];
  let prevBar: string[] | null = null;
  bars.forEach((raw, bar) => {
    let toks = raw.split(/\s+/).filter(Boolean);
    if (toks.length === 1 && toks[0] === '%' && prevBar) toks = prevBar;
    prevBar = toks;
    const each = meter / Math.max(1, toks.length);
    let last: ChartChordEv | null = chords.length ? chords[chords.length - 1] : null;
    toks.forEach((tok, k) => {
      if (tok === '/' || tok === '%') {
        if (last) {
          // extend the previous chord (merge when it is in this bar, else repeat it here)
          if (last.bar === bar) last.beats += each;
          else {
            last = { ...last, bar, at: k * each, beats: each };
            chords.push(last);
          }
        }
        return;
      }
      const c = parseChord(tok);
      if (!c) {
        errors.push(tok);
        return;
      }
      last = { ...c, sym: tok, beats: each, bar, at: k * each };
      chords.push(last);
    });
  });
  return { chords, bars: bars.length, errors };
}

/**
 * One bar's chart text from its chords and their lengths: the chords split the bar evenly, a "/" holds the chord before
 * it, so a 2 + 1 + 1 bar is "A / B C" and never "A B C" (which the parser reads as 1.33 beats each). Every writer that
 * turns parsed chords back into text uses this, so a bar's lengths survive a rewrite. A bar with no chord is "%".
 */
export function barChartText(cs: { sym: string; beats: number }[]): string {
  if (!cs.length) return '%';
  const total = cs.reduce((s, c) => s + c.beats, 0);
  for (let n = cs.length; n <= 16; n++) {
    const unit = total / n;
    const parts = cs.map((c) => c.beats / unit);
    if (parts.every((x) => Math.abs(x - Math.round(x)) < 1e-6 && Math.round(x) >= 1)) return cs.flatMap((c, k) => [c.sym, ...Array(Math.round(parts[k]) - 1).fill('/')]).join(' ');
  }
  return cs.map((c) => c.sym).join(' ');
}

/**
 * A chart's bars from chords one after another with their lengths (each in the bar it starts in; a bar with none is "%"), for the drills
 * that write their own chart: three chords on beats 1, 2 and 3 of a bar are "A B C /", never "A B C", which every reader takes as thirds
 * of the bar, off the notes.
 */
export function chartBars(cs: readonly { sym: string; beats: number }[], meter = 4): string[] {
  const bars: { sym: string; beats: number }[][] = [];
  let at = 0;
  for (const c of cs) {
    const b = Math.floor(at / meter + 1e-9);
    (bars[b] ??= []).push({ sym: c.sym, beats: Math.min(c.beats, (b + 1) * meter - at) });
    at += c.beats;
  }
  return Array.from({ length: Math.ceil(at / meter - 1e-9) }, (_, b) => barChartText(bars[b] ?? []));
}

/** The chord at a beat of the loop (null for an empty chart). */
export function chordAtBeat(p: ParsedChart, meter: number, beat: number): ChartChordEv | null {
  const total = p.bars * meter;
  if (!total || !p.chords.length) return null;
  const b = ((beat % total) + total) % total;
  let cur: ChartChordEv | null = null;
  for (const c of p.chords) if (c.bar * meter + c.at <= b + 1e-6) cur = c;
  return cur ?? p.chords[0];
}

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** Major keys written with sharps (G D A E B F#); the rest with flats (C has none). */
const SHARP_KEYS = new Set([7, 2, 9, 4, 11, 6]);
/** Transpose every chord symbol in a chart text by n semitones, spelled for the new key (taken from the first chord). */
export function transposeChart(text: string, n: number): string {
  const re = /(^|[\s|])([A-G][#♯b♭]?)([^\s|/]*)(?:\/([A-G][#♯b♭]?))?(?=$|[\s|])/g;
  const first = re.exec(text);
  re.lastIndex = 0;
  let names = FLATS;
  if (first) {
    const r0 = pcOf(first[2]);
    if (r0 !== null) {
      const minor = /^(m(?!aj)|-|min)/.test(first[3]);
      const home = (r0 + n + (minor ? 3 : 0) + 120) % 12;
      names = SHARP_KEYS.has(home) ? SHARPS : FLATS;
    }
  }
  return text.replace(re, (all, pre: string, r: string, q: string, b?: string) => {
    const rp = pcOf(r);
    if (rp === null) return all;
    const nb = b ? pcOf(b) : null;
    return `${pre}${names[(rp + n + 120) % 12]}${q}${nb !== null ? '/' + names[(nb + n + 120) % 12] : ''}`;
  });
}

// ---------------------------------------------------------------- backing tracks

const lowBass = (pc: number) => {
  const m = 36 + pc;
  return m < 40 ? m + 12 : m;
};

export interface Backing {
  events: NoteEvent[];
  length: number;
  /** Count-in beats before the chart starts (the one time engine's: whole bars, at least 4 beats, the same at every tempo; 0 with countIn: false). */
  startBeat: number;
}

/** A backing track for `loops` times through the chart. */
export function chartBacking(p: ParsedChart, style: ChartStyle, bpm: number, loops: number, meterIn = 4, o: { countIn?: boolean; drums?: boolean } = {}): Backing {
  const meter = style === 'waltz' ? 3 : meterIn;
  const beat = 60 / bpm;
  const ev: NoteEvent[] = [];
  // countIn: false — the caller counted in already, or the backing is a demo / a later section (each caller says why)
  const startBeat = o.countIn === false ? 0 : countInBeats(meter);
  const drums = o.drums !== false;
  ev.push(...countInEvents(startBeat, beat, meter));
  const total = p.bars * meter * loops;
  const swing = style === 'swing' ? 2 / 3 : 0.5;
  const N = (midi: number, b: number, dur: number, vel: number, perc?: NoteEvent['perc']) => ev.push({ midi, start: (startBeat + b) * beat, duration: Math.max(0.04, dur * beat), velocity: vel, ...(perc ? { perc } : {}) });
  /** A bass note (played on the upright bass samples). */
  const B = (midi: number, b: number, dur: number, vel: number) => ev.push({ midi, start: (startBeat + b) * beat, duration: Math.max(0.04, dur * beat), velocity: vel, inst: 'bass' });
  for (let b = 0; b < total; b++) {
    const c = chordAtBeat(p, meter, b);
    if (!c) continue;
    const pos = b % meter;
    const isNew = c.bar * meter + c.at === b % (p.bars * meter);
    const root = lowBass(c.bass);
    const v = colourClose(c);
    const fifth = lowBass((c.root + 7) % 12);
    switch (style) {
      case 'swing': {
        // the walking bass and the comping are played by the band (band.ts), added after this loop
        if (drums) {
          // A jazz drummer's time (0.55): the ride's "ding, ding-a, ding, ding-a", the hi-hat foot on 2 and 4, the bass
          // drum feathered under every beat, a snare comment now and then, a crash at the top of each chorus.
          const bar = Math.floor(b / meter);
          // slow swing (under 92 BPM) is played with brushes: the sweep on every beat, the tap on 2 and 4 and its swung pickup
          if (bpm < 92) {
            N(38, b, 0.05, 0.6, 'brush-sweep');
            if (pos % 2 === 1) N(38, b, 0.05, 0.5, 'brush-tap');
            if (pos % 2 === 0) N(38, b + swing, 0.04, 0.3, 'brush-tap');
          } else {
            N(51, b, 0.05, pos % 2 ? 0.6 : 0.5, 'ride');
            if (pos % 2 === 1) N(51, b + swing, 0.04, 0.38, 'ride');
          }
          if (pos % 2 === 1) N(44, b, 0.05, 0.5, 'hat-foot');
          N(36, b, 0.05, 0.16, 'kick');
          if (bpm >= 92 && pos === meter - 1 && bar % 2 === 1) N(38, b + swing, 0.05, bar % 4 === 3 ? 0.42 : 0.22, 'snare');
          if (bpm >= 92 && pos === 1 && bar % 4 === 2) N(38, b + swing, 0.05, 0.18, 'snare');
          if (pos === 0 && b % (p.bars * meter) === 0 && b > 0) N(49, b, 0.05, 0.55, 'crash');
        }
        break;
      }
      case 'pop':
      case 'rock': {
        const eighths = style === 'rock';
        B(pos % 2 === 0 || eighths ? root : fifth, b, eighths ? 0.45 : 0.9, 0.7);
        if (eighths) B(root, b + 0.5, 0.45, 0.6);
        if (style === 'pop') {
          for (const m of v) N(m, b, 0.45, isNew && pos === 0 ? 0.45 : 0.32);
          for (const m of v) N(m, b + 0.5, 0.4, 0.26);
        } else for (const m of [c.root, c.root + 7].map((x) => 52 + ((x - 52 + 120) % 12))) N(m, b, 0.9, 0.38);
        if (drums) {
          N(36, b, 0.1, pos % 2 === 0 ? 0.85 : 0.0001, pos % 2 === 0 ? 'kick' : undefined);
          if (pos % 2 === 1) N(38, b, 0.1, 0.75, 'snare');
          N(42, b, 0.05, 0.35, 'hat');
          N(42, b + 0.5, 0.05, 0.25, 'hat');
          if (pos === 0 && b % (p.bars * meter) === 0 && b > 0) N(49, b, 0.05, 0.5, 'crash');
        }
        break;
      }
      case 'bossa': {
        // Bass: root on 1, fifth on the "and" of 2 … (1, 2&→3); comping on the clave-like syncopation.
        if (pos === 0) B(root, b, 1.4, 0.7);
        if (pos === 1) B(fifth, b + 0.5, 0.45, 0.6);
        if (pos === 2) B(fifth, b, 1.4, 0.65);
        if (pos === 3) B(root, b + 0.5, 0.45, 0.6);
        if (drums) {
          // bossa: straight eighths on the hat, the "boom — ba-boom" bass drum, the cross-stick on the 3-2 clave
          N(42, b, 0.04, 0.3, 'hat');
          N(42, b + 0.5, 0.04, 0.2, 'hat');
          if (pos === 0 || pos === 2) N(36, b, 0.1, 0.42, 'kick');
          if (pos === 1 || pos === 3) N(36, b + 0.5, 0.1, 0.3, 'kick');
          const clave = Math.floor(b / meter) % 2 === 0 ? [0, 1.5, 3] : [1, 2];
          for (const h of clave.filter((x) => Math.floor(x) === pos)) N(37, b - pos + h, 0.05, 0.5, 'rim');
        }
        break;
      }
      case 'ballad': {
        if (pos === 0 || isNew) B(root, b, 1.9, 0.6);
        // ballad (0.56): brushes — a sweep through every beat, a tap on 2 and 4, the hi-hat foot with it
        if (drums) {
          N(38, b, 0.05, 0.6, 'brush-sweep');
          if (pos % 2 === 1) N(38, b, 0.05, 0.5, 'brush-tap');
          if (pos % 2 === 1) N(44, b, 0.05, 0.3, 'hat-foot');
        }
        break;
      }
      case 'waltz': {
        if (pos === 0) B(root, b, 0.9, 0.7);
        // jazz waltz: ride on every beat with a skip before 3, hi-hat foot on 2 and 3, a soft bass drum on 1
        if (drums) {
          N(51, b, 0.05, pos === 0 ? 0.55 : 0.42, 'ride');
          if (pos === 1) N(51, b + 2 / 3, 0.04, 0.32, 'ride');
          if (pos > 0) N(44, b, 0.05, 0.4, 'hat-foot');
          if (pos === 0) N(36, b, 0.05, 0.3, 'kick');
        }
        break;
      }
    }
  }
  // the band (0.56): a walking bass in swing, voice-led comping with a varied rhythm in swing, bossa, ballad and waltz
  if (style === 'swing' || style === 'bossa' || style === 'ballad' || style === 'waltz') {
    const seed = hashOf(p.chords.map((c) => c.sym).join(' ') + style);
    if (style === 'swing') for (const n of walkingBass(p, meter, total, seed)) B(n.midi, n.ghost ? n.beat : n.beat, n.ghost ? 0.25 : 0.92, n.ghost ? 0.35 : 0.66 + (n.beat % 2 ? 0.06 : 0));
    for (const h of comping(p, meter, total, style, seed)) {
      const at = style === 'swing' ? Math.floor(h.beat) + ((h.beat % 1) > 0.01 ? swing : 0) : h.beat;
      for (const m of h.notes) N(m, at, h.len, h.vel);
    }
    ev.sort((a, b) => a.start - b.start);
  }
  return { events: ev, length: (startBeat + total) * beat + 0.4, startBeat };
}

// ---------------------------------------------------------------- templates (progressions are free to use)

export interface ChartTemplate {
  id: string;
  title: { en: string; he: string };
  text: string;
  style: ChartStyle;
  bpm: number;
}
export const CHART_TEMPLATES: ChartTemplate[] = [
  { id: 'blues-f', title: { en: 'Blues in F', he: 'בלוז בפה' }, text: 'F7 | Bb7 | F7 | F7 | Bb7 | Bb7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7', style: 'swing', bpm: 120 },
  { id: 'jazz-blues', title: { en: 'Jazz blues in Bb', he: 'בלוז ג׳אז בסי במול' }, text: 'Bb7 | Eb7 | Bb7 | Fm7 Bb7 | Eb7 | Edim7 | Bb7 | G7 | Cm7 | F7 | Bb7 G7 | Cm7 F7', style: 'swing', bpm: 132 },
  { id: 'minor-blues', title: { en: 'Minor blues in C', he: 'בלוז מינורי בדו' }, text: 'Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7', style: 'swing', bpm: 120 },
  { id: 'rhythm-a', title: { en: 'Rhythm changes, A section', he: 'ריתם צ׳יינג׳ס, חלק A' }, text: 'Bb G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 | Fm7 Bb7 | Eb Edim7 | Dm7 G7 | Cm7 F7', style: 'swing', bpm: 160 },
  { id: 'two-five-cycle', title: { en: 'ii–V–I through the keys', he: 'ii–V–I בכל הסולמות' }, text: 'Dm7 | G7 | Cmaj7 | % | Cm7 | F7 | Bbmaj7 | % | Bbm7 | Eb7 | Abmaj7 | % | Abm7 | Db7 | Gbmaj7 | %', style: 'swing', bpm: 120 },
  { id: 'minor-two-five', title: { en: 'Minor ii–V–i', he: 'ii–V–i מינורי' }, text: 'Dm7b5 | G7b9 | Cm6 | % ', style: 'swing', bpm: 110 },
  { id: 'turnaround', title: { en: 'I–vi–ii–V', he: 'I–vi–ii–V' }, text: 'Cmaj7 Am7 | Dm7 G7 | Em7 A7 | Dm7 G7', style: 'swing', bpm: 140 },
  { id: 'pop-four', title: { en: 'Pop: I–V–vi–IV', he: 'פופ: I–V–vi–IV' }, text: 'C | G | Am | F', style: 'pop', bpm: 96 },
  { id: 'fifties', title: { en: "'50s: I–vi–IV–V", he: 'שנות ה־50: I–vi–IV–V' }, text: 'C | Am | F | G', style: 'pop', bpm: 84 },
  { id: 'andalusian', title: { en: 'Andalusian cadence', he: 'קדנצה אנדלוסית' }, text: 'Am | G | F | E', style: 'rock', bpm: 100 },
  { id: 'rock-mixo', title: { en: 'Rock: I–bVII–IV', he: 'רוק: I–bVII–IV' }, text: 'D | C | G | D', style: 'rock', bpm: 112 },
  { id: 'bossa', title: { en: 'Bossa vamp', he: 'ווּמפּ בוסה' }, text: 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7b9 | Dm7 | G7', style: 'bossa', bpm: 128 },
  { id: 'canon', title: { en: 'Canon progression', he: 'מהלך הקאנון' }, text: 'D | A | Bm | F#m | G | D | G | A', style: 'ballad', bpm: 72 },
  { id: 'waltz', title: { en: 'Waltz in G', he: 'ואלס בסול' }, text: 'G | D7 | D7 | G | G | C | D7 | G', style: 'waltz', bpm: 150 },
];

// ---------------------------------------------------------------- improvisation levels (owner 2026-11-08)
// Progressions to improvise over, from one chord to fast-moving, substituted and altered changes. Each level suggests
// rules (improvRules.ts) that fit what it trains; the player can change them. Progressions only — free to use.

export interface ImprovLevel {
  n: number;
  id: string;
  title: { en: string; he: string };
  /** What is new at this level. */
  focus: { en: string; he: string };
  text: string;
  style: ChartStyle;
  bpm: number;
  rules: { note: 'scale' | 'chord-tones' | 'guide-beats' | 'target-3' | null; interval: 'steps' | 'thirds' | null; rhythm: 'eighths' | 'quarters' | 'triplets' | null };
  /**
   * SPEC-IMPROV-FOLD Q7 (owner 2026-12-20): the chart's place on the ONE improvisation ladder (Level 0–8, the stage
   * ladder's levels), the level of its stage twin (owner 2026-12-21: the stage is the source of truth; Blues in F = 4a at
   * L4, ii–V–I = 3d at L3, minor ii–V–i = 5a at L5, tritone substitutes = 8e at L8, rhythm changes A = 5b at L5). It is
   * the block tier a chart's take counts at (SM §4.6 BLOCK_TIER, read from here); 14 is a tempo sub-band of 13. Levels 0, 2
   * and 6 have no chart of their own (a round or the studio at such a level takes the nearest chart BELOW it, never above;
   * improvEvidence.ts blockRoundItems). Chart 12 moved L6 -> L7 with its stage family 7u (2026-12-21). Spec §6.4 has the table.
   */
  level: number;
  /** The chart's home tonic as written (pitch class; `minor` = a minor home): an engine take's key is this tonic moved. */
  home: number;
  minor?: true;
}

export const IMPROV_LEVELS: ImprovLevel[] = [
  { n: 1, id: 'vamp-dorian', title: { en: 'One chord: D dorian vamp', he: 'אקורד אחד: ווּמפּ רה דורי' }, focus: { en: 'Stay in one scale; hear the color of the 6th', he: 'להישאר בסולם אחד; לשמוע את הצבע של ה־6' }, text: 'Dm7 | % | % | % | Dm7 | % | % | %', style: 'swing', bpm: 100, rules: { note: 'scale', interval: null, rhythm: 'quarters' }, level: 1, home: 0 },
  { n: 2, id: 'two-chords', title: { en: 'Two chords: Dm7 – G7', he: 'שני אקורדים: Dm7 – G7' }, focus: { en: 'Chord tones as the chord changes', he: 'צלילי אקורד כשהאקורד מתחלף' }, text: 'Dm7 | Dm7 | G7 | G7', style: 'bossa', bpm: 104, rules: { note: 'chord-tones', interval: null, rhythm: 'quarters' }, level: 1, home: 0 },
  { n: 3, id: 'blues', title: { en: 'Blues in F', he: 'בלוז בפה' }, focus: { en: 'Twelve bars, three chords, the 3rd moving', he: 'שתים־עשרה תיבות, שלושה אקורדים, הטרצה זזה' }, text: 'F7 | Bb7 | F7 | F7 | Bb7 | Bb7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7', style: 'swing', bpm: 112, rules: { note: 'target-3', interval: null, rhythm: null }, level: 4, home: 5 },
  { n: 4, id: 'two-five-one', title: { en: 'ii–V–I in C', he: 'ii–V–I בדו' }, focus: { en: 'Guide tones: 7 falls to 3', he: 'צלילים מנחים: 7 יורד ל־3' }, text: 'Dm7 | G7 | Cmaj7 | Cmaj7', style: 'swing', bpm: 116, rules: { note: 'guide-beats', interval: null, rhythm: 'eighths' }, level: 3, home: 0 },
  { n: 5, id: 'minor-two-five', title: { en: 'Minor ii–V–i', he: 'ii–V–i מינורי' }, focus: { en: 'Locrian, altered, melodic minor', he: 'לוקרי, אלטרד, מינור מלודי' }, text: 'Dm7b5 | G7alt | Cm6 | Cm6', style: 'swing', bpm: 116, rules: { note: 'scale', interval: null, rhythm: 'eighths' }, level: 5, home: 0, minor: true },
  { n: 6, id: 'turnaround', title: { en: 'I–vi–ii–V turnaround', he: 'טרנאראונד I–vi–ii–V' }, focus: { en: 'Two chords a bar', he: 'שני אקורדים בתיבה' }, text: 'Cmaj7 Am7 | Dm7 G7 | Cmaj7 Am7 | Dm7 G7', style: 'swing', bpm: 126, rules: { note: 'chord-tones', interval: null, rhythm: 'eighths' }, level: 3, home: 0 },
  { n: 7, id: 'tritone-subs', title: { en: 'Tritone substitutes', he: 'תחליפי טריטון' }, focus: { en: 'Db7 for G7: the line falls by half steps', he: 'Db7 במקום G7: הקו יורד בחצאי טונים' }, text: 'Dm7 | Db7 | Cmaj7 | A7 | Dm7 Ab7 | Gm7 Gb7 | Fmaj7 | E7 A7', style: 'swing', bpm: 126, rules: { note: 'guide-beats', interval: 'steps', rhythm: null }, level: 8, home: 0 },
  { n: 8, id: 'extensions', title: { en: 'Extensions and alterations', he: 'הרחבות ואלטרציות' }, focus: { en: '9, ♯11, 13, ♭9, ♯9: lydian, lydian dominant, altered', he: '9, ♯11, 13, ♭9, ♯9: לידי, לידי דומיננט, אלטרד' }, text: 'Cmaj9 | Cmaj7#11 | Bm7b5 | E7b9 | Am9 | D7#11 | Dm9 | G7alt', style: 'swing', bpm: 120, rules: { note: 'scale', interval: null, rhythm: 'eighths' }, level: 4, home: 0 },
  { n: 9, id: 'rhythm-changes', title: { en: 'Rhythm changes (A)', he: 'ריתם צ׳יינג׳ס (A)' }, focus: { en: 'Fast ii–Vs, two a bar', he: 'ii–V מהירים, שניים בתיבה' }, text: 'Bb G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 | Fm7 Bb7 | Eb Edim7 | Dm7 G7 | Cm7 F7', style: 'swing', bpm: 160, rules: { note: 'chord-tones', interval: null, rhythm: 'eighths' }, level: 5, home: 10 },
  { n: 10, id: 'backdoor', title: { en: 'Backdoor and borrowed chords', he: 'בקדור ואקורדים שאולים' }, focus: { en: 'iv7 – ♭VII7 – I, ♭VI, the minor plagal', he: 'iv7 – ♭VII7 – I, ♭VI, הפלגלי המינורי' }, text: 'Cmaj7 | Fm7 Bb7 | Cmaj7 | Abmaj7 | Fm6 | Bb7 | Cmaj7 | Dm7 G7', style: 'ballad', bpm: 76, rules: { note: 'scale', interval: null, rhythm: null }, level: 4, home: 0 },
  { n: 11, id: 'keys-cycle', title: { en: 'ii–V–Is down in whole steps', he: 'ii–V–I יורדים בטונים' }, focus: { en: 'A new key every two bars', he: 'סולם חדש כל שתי תיבות' }, text: 'Dm7 G7 | Cmaj7 | Cm7 F7 | Bbmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Gbmaj7', style: 'swing', bpm: 132, rules: { note: 'target-3', interval: null, rhythm: 'eighths' }, level: 5, home: 0 },
  { n: 12, id: 'altered-chain', title: { en: 'Secondary dominants chain', he: 'שרשרת דומיננטות משניות' }, focus: { en: '♭9 ♭13 toward a minor target, 9 13 toward a major one', he: '♭9 ♭13 לכיוון יעד מינורי, 9 13 לכיוון יעד מז׳ורי' }, text: 'E7b9b13 | A7b9b13 | D13 | G13 | Cmaj7 | A7b9b13 | Dm9 | G13', style: 'swing', bpm: 132, rules: { note: 'scale', interval: null, rhythm: 'eighths' }, level: 7, home: 0 },
  { n: 13, id: 'coltrane', title: { en: 'Coltrane changes', he: 'קולטריין צ׳יינג׳ס' }, focus: { en: 'Three keys a major third apart', he: 'שלושה סולמות במרחק טרצה גדולה' }, text: 'Cmaj7 Eb7 | Abmaj7 B7 | Emaj7 G7 | Cmaj7 | Dm7 G7 | Cmaj7 Eb7 | Abmaj7 B7 | Emaj7', style: 'swing', bpm: 120, rules: { note: 'chord-tones', interval: null, rhythm: null }, level: 8, home: 0 },
  { n: 14, id: 'coltrane-fast', title: { en: 'Coltrane changes at tempo', he: 'קולטריין צ׳יינג׳ס בטמפו' }, focus: { en: 'Keep the line going through the keys', he: 'להמשיך את הקו דרך הסולמות' }, text: 'Bmaj7 D7 | Gmaj7 Bb7 | Ebmaj7 | Am7 D7 | Gmaj7 Bb7 | Ebmaj7 F#7 | Bmaj7 | Fm7 Bb7', style: 'swing', bpm: 176, rules: { note: 'guide-beats', interval: null, rhythm: 'eighths' }, level: 8, home: 11 },
];
/** The ladder levels that have a chart of their own (the others, 0, 2 and 6, have no block round: promotion.ts roundKindOf). */
export const CHART_TIERS: ReadonlySet<number> = new Set(IMPROV_LEVELS.map((l) => l.level));
