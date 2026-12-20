// Classical melodies by ear (By ear · Melody by ear, classical track, Levels 4, 5, 7 and 8; docs/AUDIT-BY-EAR.md §4.4).
// Every excerpt is the notes of a public-domain score already in the library (src/content/library), bar for bar: nothing here is
// composed. `notes` are copied from the library score by `extractEarExcerpt`, and tests/earExcerpts.test.ts re-reads every
// score and checks the copy note for note, the licence and the date, so a wrong note or a score that leaves the library fails.
//
// The drill (generate.ts genKeysEar, kind 'echo-excerpt') plays the excerpt as the call and asks it back: the melody in the
// right hand (`ask: 'R'`), or the lower part of two parts in the left hand (`ask: 'L'`, the call plays both). Time is in
// quarter beats from the first full bar (an anacrusis has negative time). The excerpt is transposed to the item's key.

import type { Piece, PieceNote } from '../engine/piece/score';

export type ExcerptNote = readonly [t: number, dur: number, midi: number, hand: 'R' | 'L'];

export interface EarExcerpt {
  /** Stable id, never renumbered. */
  id: string;
  /** The library record the notes are read from (content/classicalLibrary.ts). */
  lib: string;
  /** Performance-order bars of the score, `[from, to)`; the first may be an anacrusis. */
  bars: readonly [number, number];
  /** Only the first n notes of the asked hand in the window (a phrase that ends inside its last bar). */
  take?: number;
  /** The hand that plays the answer: the melody (R) or the lower part (L, the call also plays the upper one). */
  ask: 'R' | 'L';
  /** App level of the By ear melody step that serves it (4, 5, 7 or 8). */
  level: 4 | 5 | 7 | 8;
  /** The key of the excerpt as written: tonic pitch class and mode. */
  tonic: number;
  minor: boolean;
  /** The bar in quarter beats and the anacrusis before the first full bar (0 = none). */
  meter: number;
  pickup: number;
  name: { en: string; he: string };
  /** Why it fits its level (AUDIT-BY-EAR §4.4 melodic row). */
  why: string;
  /** The notes, copied from the score (see `extractEarExcerpt`). */
  notes: readonly ExcerptNote[];
}

const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;

/**
 * The excerpt's notes read from the score: the asked hand's notes in the bars (first `take` of them), plus the other hand's
 * for a lower-part excerpt (the call plays both); time from the first full bar. Pure.
 */
export function extractEarExcerpt(p: Piece, x: Pick<EarExcerpt, 'bars' | 'take' | 'ask' | 'pickup'>): ExcerptNote[] {
  const [a, b] = x.bars;
  const len = (i: number): number => (p.bars[i + 1] ? p.bars[i + 1].start - p.bars[i].start : NaN);
  const t0 = p.bars[a].start + (x.pickup > 0 ? len(a) : 0);
  const inWindow = (n: PieceNote): boolean => n.bar >= a && n.bar < b;
  const byStart = (u: PieceNote, v: PieceNote): number => u.start - v.start || u.midi - v.midi;
  let own = p.notes.filter((n) => n.hand === x.ask && inWindow(n)).sort(byStart);
  if (x.take) own = own.slice(0, x.take);
  const other = x.ask === 'L' ? p.notes.filter((n) => n.hand === 'R' && inWindow(n)).sort(byStart) : [];
  return [...other, ...own].sort(byStart).map((n) => [r4(n.start - t0), r4(n.dur), n.midi, n.hand] as const);
}

type Def = Omit<EarExcerpt, 'notes'>;

const DEFS: readonly Def[] = [
  // ---- Level 4: 8-9 notes in 2-3 bars, a minor key, an anacrusis or a dotted rhythm (ABRSM G4, RCM L5 playback)
  { id: 'ee-anh120-a', lib: 'minuet-a-minor-anh120', bars: [0, 3], ask: 'R', level: 4, tonic: 9, minor: true, meter: 3, pickup: 1,
    name: { en: 'Minuet in A minor, first phrase', he: 'מינואט בלה מינור, המשפט הראשון' },
    why: 'eight notes over a one-beat anacrusis and two bars of 3/4, a dotted 8th-16th pair, A minor' },
  { id: 'ee-anh119-a', lib: 'polonaise-g-minor-anh119', bars: [0, 2], ask: 'R', level: 4, tonic: 7, minor: true, meter: 3, pickup: 0,
    name: { en: 'Polonaise in G minor, opening', he: 'פולונז בסול מינור, הפתיחה' },
    why: 'eight notes in two bars, a dotted-8th polonaise rhythm, G minor (two flats)' },
  { id: 'ee-anh121-a', lib: 'minuet-c-minor-anh121', bars: [0, 3], ask: 'R', level: 4, tonic: 0, minor: true, meter: 3, pickup: 0,
    name: { en: 'Minuet in C minor, opening', he: 'מינואט בדו מינור, הפתיחה' },
    why: 'nine notes in three bars, C minor (three flats), a rising sequence that reaches the minor sixth' },
  // ---- Level 5: 9-11 notes in 4-5 bars, chromatic neighbour and passing notes, a leap of a minor sixth (ABRSM G5, RCM L6)
  { id: 'ee-anh120-b', lib: 'minuet-a-minor-anh120', bars: [4, 8], ask: 'R', level: 5, tonic: 9, minor: true, meter: 3, pickup: 0,
    name: { en: 'Minuet in A minor, second phrase', he: 'מינואט בלה מינור, המשפט השני' },
    why: 'ten notes in four bars: a leap of a minor sixth up, then a chromatic neighbour note and a chromatic step down' },
  { id: 'ee-ricercar-a', lib: 'bach-ricercar-a-3', bars: [0, 5], take: 9, ask: 'R', level: 5, tonic: 0, minor: true, meter: 4, pickup: 0,
    name: { en: 'The royal theme (Musical Offering), opening', he: 'הנושא המלכותי (מנחה מוזיקלית), הפתיחה' },
    why: 'nine notes in five slow bars of 2/2: the arpeggio of the minor triad, a leap of a minor sixth and a chromatic descent' },
  { id: 'ee-schumann68-16', lib: 'schumann-68-16', bars: [0, 5], ask: 'R', level: 5, tonic: 4, minor: true, meter: 2, pickup: 0.5,
    name: { en: 'Schumann, First Loss, opening', he: 'שומאן, אובדן ראשון, הפתיחה' },
    why: 'eleven notes over an anacrusis and four bars of 2/4: E minor, a chromatic passing note (D sharp) and the turn back to the fifth' },
  // ---- Level 7: the lower of two parts, four bars (ABRSM G7 lower part, RCM L8): the call plays both, the left hand plays the bass
  { id: 'ee-anh515-bass', lib: 'aria-anh-515', bars: [0, 4], ask: 'L', level: 7, tonic: 2, minor: true, meter: 3, pickup: 0,
    name: { en: 'Aria (Anna Magdalena notebook): the bass line', he: 'ארייה (מחברת אנה מגדלנה): קו הבס' },
    why: 'the bass of a four-bar song phrase, twelve quarter notes with an octave drop and a descent to the dominant, over a melody' },
  { id: 'ee-anh113-bass', lib: 'minuet-f-anh113', bars: [0, 4], ask: 'L', level: 7, tonic: 5, minor: false, meter: 3, pickup: 0,
    name: { en: 'Minuet in F: the bass line', he: 'מינואט בפה מז׳ור: קו הבס' },
    why: 'sixteen notes in four bars of 3/4, quarters and 8ths, under a melody with 16ths and triplets' },
  { id: 'ee-anh116-bass', lib: 'minuet-g-anh116', bars: [4, 8], ask: 'L', level: 7, tonic: 7, minor: false, meter: 3, pickup: 0,
    name: { en: 'Minuet in G: the bass line of the second phrase', he: 'מינואט בסול מז׳ור: קו הבס של המשפט השני' },
    why: 'fifteen notes in four bars: a quarter-note walking bass, with F sharp (the leading tone) on the way to the dominant' },
  // ---- Level 8: eight bars of one line that leaves the home key for the dominant (ABRSM G8 modulation; chunked 2 + 2 + 4)
  { id: 'ee-anh114-b', lib: 'minuet-g-anh114', bars: [32, 40], ask: 'R', level: 8, tonic: 7, minor: false, meter: 3, pickup: 0,
    name: { en: 'Minuet in G, second part: to the dominant', he: 'מינואט בסול מז׳ור, החלק השני: אל הדומיננטה' },
    why: 'eight bars of 3/4, thirty-two notes; the line turns to D major (C sharp) and closes on D' },
  { id: 'ee-clementi361', lib: 'clementi-36-1-i', bars: [0, 8], ask: 'R', level: 8, tonic: 0, minor: false, meter: 4, pickup: 0,
    name: { en: 'Clementi sonatina, opening: to the dominant', he: 'סונטינה של קלמנטי, הפתיחה: אל הדומיננטה' },
    why: 'eight bars of 2/2, fifty notes; a falling sequence ends on F sharp and the last bar runs up a G scale: a turn to the dominant' },
  { id: 'ee-k7-minuet', lib: 'mozart-minuet-d-k7', bars: [0, 8], ask: 'R', level: 8, tonic: 2, minor: false, meter: 3, pickup: 0,
    name: { en: 'Mozart, Minuet in D: to the dominant', he: 'מוצרט, מינואט ברה מז׳ור: אל הדומיננטה' },
    why: 'eight bars of 3/4, thirty notes with large leaps; the second four bars turn to A major, the dominant (G sharp), and close on A' },
];

/** The notes of every excerpt, copied from the library scores (tests/earExcerpts.test.ts re-reads them). */
const NOTES: Readonly<Record<string, readonly ExcerptNote[]>> = {
  'ee-anh120-a': [[-1, 1, 64, 'R'], [0, 0.75, 69, 'R'], [0.75, 0.25, 71, 'R'], [1, 1, 72, 'R'], [2, 1, 71, 'R'], [3, 1, 72, 'R'], [4, 1, 69, 'R'], [5, 2, 76, 'R']],
  'ee-anh119-a': [[0, 0.75, 67, 'R'], [0.75, 0.25, 69, 'R'], [1, 1, 70, 'R'], [2, 1, 72, 'R'], [3, 0.5, 69, 'R'], [3.5, 0.25, 69, 'R'], [3.75, 0.25, 70, 'R'], [4, 2, 72, 'R']],
  'ee-anh121-a': [[0, 1, 72, 'R'], [1, 1, 72, 'R'], [2, 1, 74, 'R'], [3, 1, 75, 'R'], [4, 1, 75, 'R'], [5, 1, 77, 'R'], [6, 1, 79, 'R'], [7, 1, 79, 'R'], [8, 1, 80, 'R']],
  'ee-anh120-b': [[0, 1, 72, 'R'], [1, 1, 69, 'R'], [2, 2, 77, 'R'], [4, 1, 76, 'R'], [5, 1, 75, 'R'], [6, 1, 76, 'R'], [7, 1, 71, 'R'], [8, 2, 76, 'R'], [10, 1, 74, 'R'], [11, 1, 73, 'R']],
  'ee-ricercar-a': [[0, 2, 72, 'R'], [2, 2, 75, 'R'], [4, 2, 79, 'R'], [6, 2, 80, 'R'], [8, 2, 71, 'R'], [11, 1, 79, 'R'], [12, 2, 78, 'R'], [14, 2, 77, 'R'], [16, 2, 76, 'R']],
  'ee-schumann68-16': [[-0.5, 0.5, 79, 'R'], [0, 0.5, 78, 'R'], [0.5, 0.5, 76, 'R'], [1, 0.5, 75, 'R'], [1.5, 0.5, 76, 'R'], [2, 1.5, 71, 'R'], [3.5, 0.5, 76, 'R'], [4, 1.5, 72, 'R'], [5.5, 0.5, 76, 'R'], [6, 1.5, 71, 'R'], [7.5, 0.5, 71, 'R']],
  'ee-anh515-bass': [[0, 1, 50, 'L'], [0, 1, 62, 'R'], [1, 1, 62, 'R'], [1, 1, 62, 'L'], [2, 1, 60, 'L'], [2, 1, 62, 'R'], [3, 1, 58, 'L'], [3, 1.5, 67, 'R'], [4, 1, 52, 'L'], [4.5, 0.25, 69, 'R'], [4.75, 0.25, 70, 'R'], [5, 1, 53, 'L'], [5, 1, 69, 'R'], [6, 1, 55, 'L'], [6, 1, 67, 'R'], [7, 1, 57, 'L'], [7, 0.5, 65, 'R'], [7.5, 0.5, 64, 'R'], [8, 1, 45, 'L'], [8, 1, 69, 'R'], [9, 1, 50, 'L'], [9, 1, 65, 'R'], [10, 1, 45, 'L'], [10, 0.5, 64, 'R'], [10.5, 0.5, 65, 'R'], [11, 1, 41, 'L'], [11, 1, 62, 'R']],
  'ee-anh113-bass': [[0, 1, 53, 'L'], [0, 1, 72, 'R'], [1, 1, 57, 'L'], [1, 0.25, 74, 'R'], [1.25, 0.25, 76, 'R'], [1.5, 0.5, 77, 'R'], [2, 1, 55, 'L'], [2, 1, 76, 'R'], [3, 1, 57, 'L'], [3, 0.3333, 77, 'R'], [3.3333, 0.3333, 76, 'R'], [3.6667, 0.3333, 74, 'R'], [4, 0.5, 53, 'L'], [4, 2, 72, 'R'], [4.5, 0.5, 55, 'L'], [5, 0.5, 57, 'L'], [5.5, 0.5, 53, 'L'], [6, 1, 58, 'L'], [6, 0.3333, 74, 'R'], [6.3333, 0.3333, 75, 'R'], [6.6667, 0.3333, 74, 'R'], [7, 1, 60, 'L'], [7, 0.3333, 72, 'R'], [7.3333, 0.3333, 74, 'R'], [7.6667, 0.3333, 72, 'R'], [8, 1, 48, 'L'], [8, 0.3333, 70, 'R'], [8.3333, 0.3333, 72, 'R'], [8.6667, 0.3333, 70, 'R'], [9, 1, 53, 'L'], [9, 2, 69, 'R'], [10, 0.5, 48, 'L'], [10.5, 0.5, 50, 'L'], [11, 0.5, 52, 'L'], [11, 1, 67, 'R'], [11.5, 0.5, 48, 'L']],
  'ee-anh116-bass': [[0, 1, 48, 'L'], [0, 1, 76, 'R'], [1, 1, 55, 'L'], [1, 1, 76, 'R'], [2, 1, 48, 'L'], [2, 0.5, 76, 'R'], [2.5, 0.5, 79, 'R'], [3, 1, 47, 'L'], [3, 1, 74, 'R'], [4, 1, 55, 'L'], [4, 1, 74, 'R'], [5, 1, 47, 'L'], [5, 0.5, 74, 'R'], [5.5, 0.5, 79, 'R'], [6, 1, 45, 'L'], [6, 1, 72, 'R'], [7, 1, 54, 'L'], [7, 0.5, 74, 'R'], [7.5, 0.5, 72, 'R'], [8, 1, 55, 'L'], [8, 0.5, 71, 'R'], [8.5, 0.5, 72, 'R'], [9, 0.5, 50, 'L'], [9, 3, 69, 'R'], [9.5, 0.5, 52, 'L'], [10, 0.5, 54, 'L'], [10.5, 0.5, 50, 'L'], [11, 0.5, 52, 'L'], [11.5, 0.5, 54, 'L']],
  'ee-anh114-b': [[0, 1, 83, 'R'], [1, 0.5, 79, 'R'], [1.5, 0.5, 81, 'R'], [2, 0.5, 83, 'R'], [2.5, 0.5, 79, 'R'], [3, 1, 81, 'R'], [4, 0.5, 74, 'R'], [4.5, 0.5, 76, 'R'], [5, 0.5, 78, 'R'], [5.5, 0.5, 74, 'R'], [6, 1, 79, 'R'], [7, 0.5, 76, 'R'], [7.5, 0.5, 78, 'R'], [8, 0.5, 79, 'R'], [8.5, 0.5, 74, 'R'], [9, 1, 73, 'R'], [10, 0.5, 71, 'R'], [10.5, 0.5, 73, 'R'], [11, 1, 69, 'R'], [12, 0.5, 69, 'R'], [12.5, 0.5, 71, 'R'], [13, 0.5, 73, 'R'], [13.5, 0.5, 74, 'R'], [14, 0.5, 76, 'R'], [14.5, 0.5, 78, 'R'], [15, 1, 79, 'R'], [16, 1, 78, 'R'], [17, 1, 76, 'R'], [18, 1, 78, 'R'], [19, 1, 69, 'R'], [20, 1, 73, 'R'], [21, 3, 74, 'R']],
  'ee-clementi361': [[0, 1, 72, 'R'], [1, 0.5, 76, 'R'], [1.5, 0.5, 72, 'R'], [2, 1, 67, 'R'], [3, 1, 67, 'R'], [4, 1, 72, 'R'], [5, 0.5, 76, 'R'], [5.5, 0.5, 72, 'R'], [6, 1, 67, 'R'], [7, 1, 79, 'R'], [8, 0.5, 77, 'R'], [8.5, 0.5, 76, 'R'], [9, 0.5, 74, 'R'], [9.5, 0.5, 72, 'R'], [10, 0.5, 71, 'R'], [10.5, 0.5, 72, 'R'], [11, 0.5, 71, 'R'], [11.5, 0.5, 72, 'R'], [12, 0.5, 74, 'R'], [12.5, 0.5, 72, 'R'], [13, 0.5, 71, 'R'], [13.5, 0.5, 69, 'R'], [14, 1, 67, 'R'], [16, 1, 72, 'R'], [17, 0.5, 76, 'R'], [17.5, 0.5, 72, 'R'], [18, 1, 67, 'R'], [19, 1, 67, 'R'], [20, 1, 76, 'R'], [21, 0.5, 79, 'R'], [21.5, 0.5, 76, 'R'], [22, 1, 72, 'R'], [23, 0.5, 76, 'R'], [23.5, 0.5, 72, 'R'], [24, 0.5, 74, 'R'], [24.5, 0.5, 71, 'R'], [25, 0.5, 72, 'R'], [25.5, 0.5, 69, 'R'], [26, 0.5, 71, 'R'], [26.5, 0.5, 67, 'R'], [27, 0.5, 69, 'R'], [27.5, 0.5, 66, 'R'], [28, 0.5, 67, 'R'], [28.5, 0.5, 69, 'R'], [29, 0.5, 71, 'R'], [29.5, 0.5, 72, 'R'], [30, 0.5, 74, 'R'], [30.5, 0.5, 76, 'R'], [31, 0.5, 78, 'R'], [31.5, 0.5, 79, 'R']],
  'ee-k7-minuet': [[0, 2, 74, 'R'], [2, 0.5, 78, 'R'], [2.5, 0.5, 74, 'R'], [3, 2, 81, 'R'], [5, 0.5, 78, 'R'], [5.5, 0.5, 74, 'R'], [6, 0.5, 76, 'R'], [6.5, 0.5, 79, 'R'], [7, 0.5, 78, 'R'], [7.5, 0.5, 76, 'R'], [8, 0.5, 74, 'R'], [8.5, 0.5, 73, 'R'], [9, 3, 74, 'R'], [12, 2, 78, 'R'], [14, 0.5, 83, 'R'], [14.5, 0.5, 81, 'R'], [15, 0.5, 81, 'R'], [15.5, 0.5, 80, 'R'], [16, 0.5, 78, 'R'], [16.5, 0.5, 76, 'R'], [17, 1, 81, 'R'], [18, 2, 78, 'R'], [20, 0.5, 83, 'R'], [20.5, 0.5, 81, 'R'], [21, 0.5, 81, 'R'], [21.5, 0.5, 80, 'R'], [22, 0.5, 78, 'R'], [22.5, 0.5, 76, 'R'], [23, 0.5, 81, 'R'], [23.5, 0.5, 76, 'R']],
};

export const EAR_EXCERPTS: readonly EarExcerpt[] = DEFS.map((d) => ({ ...d, notes: NOTES[d.id] ?? [] }));
/** The excerpts of a By ear melody step, in option order. */
export const earExcerptsOfLevel = (level: number): readonly EarExcerpt[] => EAR_EXCERPTS.filter((x) => x.level === level);
/** Every excerpt def without notes (the generator test reads them from the library). */
export const EAR_EXCERPT_DEFS: readonly Def[] = DEFS;
