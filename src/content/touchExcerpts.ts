// Passages for Touch · Balance (SPEC-PIANO-DEPTH B3.3, SPEC-LEVELS-BY-COMBINATION §4.3, Levels 5-7, classical track): the melody
// over a flowing accompaniment (L5), the melody on top of chords in one hand (L6), the same phrase with a written crescendo (L7).
// Every passage is the notes of a public-domain score already in the library (src/content/library), bar for bar: nothing here
// is composed. `notes` are copied from the library score by `extractTouchExcerpt`, and tests/touchExcerpts.test.ts re-reads
// every score and checks the copy note for note, the licence and the date (the pattern of content/earExcerpts.ts).
//
// The melody (`lead`) is read from the notes, never guessed by hand: the highest note sounding in the right hand at its onset
// (an inner voice that moves under a held top note is not melody). Time is in quarter beats from the first full bar (an
// anacrusis has negative time). The drill (generate.ts genBalancePiece) transposes the passage to the item's key.

import type { Piece, PieceNote } from '../engine/piece/score';

/** [onset, length, midi, hand, part]: part 1 = the melody, 0 = the accompaniment; `voice` 2 = the hand's lower voice. */
export type TouchNote = readonly [t: number, dur: number, midi: number, hand: 'R' | 'L', lead: 0 | 1, voice?: 2];

export interface TouchExcerpt {
  /** Stable id, never renumbered; the drill's `option` is the index in this list, so a new passage is appended. */
  id: string;
  /** The library record the notes are read from (content/classicalLibrary.ts). */
  lib: string;
  /** Performance-order bars of the score, `[from, to)`; the first may be an anacrusis. */
  bars: readonly [number, number];
  /** The passage ends here (beats): the last bar's anacrusis to the next phrase is left out. */
  until?: number;
  /** The Touch · Balance level it serves. */
  level: 5 | 6 | 7;
  /** The key as written: tonic pitch class and mode. */
  tonic: number;
  minor: boolean;
  /** The bar in quarter beats and the anacrusis before the first full bar (0 = none). */
  meter: number;
  pickup: number;
  /** Scale degrees written raised (semitones above the tonic), so a transposed copy keeps the score's spelling. */
  raised?: readonly number[];
  /** The composer's own dynamic at the start and his own hairpin over the melody (beats, from the score's marks). */
  dyn?: 'pp' | 'p';
  hair?: { kind: 'cresc' | 'dim'; from: number; to: number };
  name: { en: string; he: string };
  notes: readonly TouchNote[];
}

const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;

/** The passage read from the score: every note of both hands in the bars, the melody marked, time from the first full bar. Pure. */
export function extractTouchExcerpt(p: Piece, x: Pick<TouchExcerpt, 'bars' | 'pickup' | 'until'>): TouchNote[] {
  const [a, b] = x.bars;
  const t0 = x.pickup > 0 ? p.bars[a + 1].start : p.bars[a].start;
  const ns = p.notes.filter((n) => n.bar >= a && n.bar < b && (x.until === undefined || n.start - t0 < x.until - 1e-6)).sort((u, v) => u.start - v.start || u.midi - v.midi);
  const rh = ns.filter((n) => n.hand === 'R');
  const lead = (n: PieceNote): boolean => n.hand === 'R' && !rh.some((o) => o.midi > n.midi && o.start <= n.start + 1e-6 && o.start + o.dur > n.start + 1e-6);
  return ns.map((n) => {
    const row = [r4(n.start - t0), r4(n.dur), n.midi, n.hand as 'R' | 'L', lead(n) ? 1 : 0] as const;
    return n.voice === 2 ? ([...row, 2] as const) : row;
  });
}

type Def = Omit<TouchExcerpt, 'notes'>;

const DEFS: readonly Def[] = [
  { id: 'tx-k545', lib: 'mozart-545-i', bars: [0, 4], level: 5, tonic: 0, minor: false, meter: 4, pickup: 0,
    name: { en: 'Mozart, Sonata K. 545, opening', he: 'מוצרט, סונטה K. 545, הפתיחה' } },
  { id: 'tx-kuhlau201', lib: 'kuhlau-20-1-i', bars: [0, 4], level: 5, tonic: 0, minor: false, meter: 4, pickup: 0, dyn: 'p',
    name: { en: 'Kuhlau, Sonatina Op. 20 No. 1, opening', he: 'קולאו, סונטינה אופוס 20 מס׳ 1, הפתיחה' } },
  { id: 'tx-chopin2820-b', lib: 'chopin-28-20', bars: [4, 8], level: 6, tonic: 0, minor: true, meter: 4, pickup: 0, raised: [6, 9, 11], dyn: 'p',
    name: { en: 'Chopin, Prelude Op. 28 No. 20, second phrase', he: 'שופן, פרלוד אופוס 28 מס׳ 20, המשפט השני' } },
  { id: 'tx-d935', lib: 'schubert-d935-2', bars: [0, 9], level: 6, tonic: 8, minor: false, meter: 3, pickup: 1, until: 23, dyn: 'pp',
    name: { en: 'Schubert, Impromptu D. 935 No. 2, opening', he: 'שוברט, אמפרומפטו D. 935 מס׳ 2, הפתיחה' } },
  { id: 'tx-chopin2820-c', lib: 'chopin-28-20', bars: [8, 12], level: 7, tonic: 0, minor: true, meter: 4, pickup: 0, raised: [6, 9, 11], dyn: 'pp', hair: { kind: 'cresc', from: 10, to: 14.75 },
    name: { en: 'Chopin, Prelude Op. 28 No. 20, last phrase', he: 'שופן, פרלוד אופוס 28 מס׳ 20, המשפט האחרון' } },
];

/** The notes of every passage, copied from the library scores (tests/touchExcerpts.test.ts re-reads them). */
const NOTES: Readonly<Record<string, readonly TouchNote[]>> = {
  'tx-k545': [
    [0, 0.5, 60, 'L', 0], [0, 2, 72, 'R', 1], [0.5, 0.5, 67, 'L', 0], [1, 0.5, 64, 'L', 0], [1.5, 0.5, 67, 'L', 0], [2, 0.5, 60, 'L', 0],
    [2, 1, 76, 'R', 1], [2.5, 0.5, 67, 'L', 0], [3, 0.5, 64, 'L', 0], [3, 1, 79, 'R', 1], [3.5, 0.5, 67, 'L', 0], [4, 0.5, 62, 'L', 0],
    [4, 1.5, 71, 'R', 1], [4.5, 0.5, 67, 'L', 0], [5, 0.5, 65, 'L', 0], [5.5, 0.5, 67, 'L', 0], [5.5, 0.25, 72, 'R', 1], [5.75, 0.25, 74, 'R', 1],
    [6, 0.5, 60, 'L', 0], [6, 1, 72, 'R', 1], [6.5, 0.5, 67, 'L', 0], [7, 0.5, 64, 'L', 0], [7.5, 0.5, 67, 'L', 0], [8, 0.5, 60, 'L', 0],
    [8, 2, 81, 'R', 1], [8.5, 0.5, 69, 'L', 0], [9, 0.5, 65, 'L', 0], [9.5, 0.5, 69, 'L', 0], [10, 0.5, 60, 'L', 0], [10, 1, 79, 'R', 1],
    [10.5, 0.5, 67, 'L', 0], [11, 0.5, 64, 'L', 0], [11, 1, 84, 'R', 1], [11.5, 0.5, 67, 'L', 0], [12, 0.5, 59, 'L', 0], [12, 1, 79, 'R', 1],
    [12.5, 0.5, 67, 'L', 0], [13, 0.5, 62, 'L', 0], [13, 0.5, 77, 'R', 1], [13.5, 0.5, 67, 'L', 0], [13.5, 0.25, 76, 'R', 1], [13.75, 0.25, 77, 'R', 1],
    [14, 0.5, 60, 'L', 0], [14, 1, 76, 'R', 1], [14.5, 0.5, 67, 'L', 0], [15, 0.5, 64, 'L', 0], [15.5, 0.5, 67, 'L', 0],
  ],
  'tx-kuhlau201': [
    [0, 0.5, 60, 'L', 0], [0, 2, 72, 'R', 1], [0.5, 0.5, 67, 'L', 0], [1, 0.5, 64, 'L', 0], [1.5, 0.5, 67, 'L', 0], [2, 0.5, 60, 'L', 0],
    [2, 2, 76, 'R', 1], [2.5, 0.5, 67, 'L', 0], [3, 0.5, 64, 'L', 0], [3.5, 0.5, 67, 'L', 0], [4, 0.5, 60, 'L', 0], [4, 2.5, 79, 'R', 1],
    [4.5, 0.5, 67, 'L', 0], [5, 0.5, 64, 'L', 0], [5.5, 0.5, 67, 'L', 0], [6, 0.5, 60, 'L', 0], [6.5, 0.5, 67, 'L', 0], [6.5, 0.5, 79, 'R', 1],
    [7, 0.5, 64, 'L', 0], [7, 0.5, 79, 'R', 1], [7.5, 0.5, 67, 'L', 0], [7.5, 0.5, 79, 'R', 1], [8, 0.5, 60, 'L', 0], [8, 1, 79, 'R', 1],
    [8.5, 0.5, 67, 'L', 0], [9, 0.5, 64, 'L', 0], [9, 1, 84, 'R', 1], [9.5, 0.5, 67, 'L', 0], [10, 0.5, 60, 'L', 0], [10, 1.5, 88, 'R', 1],
    [10.5, 0.5, 67, 'L', 0], [11, 0.5, 64, 'L', 0], [11.5, 0.5, 67, 'L', 0], [11.5, 0.5, 84, 'R', 1], [12, 0.5, 62, 'L', 0], [12, 2, 84, 'R', 1],
    [12.5, 0.5, 67, 'L', 0], [13, 0.5, 65, 'L', 0], [13.5, 0.5, 67, 'L', 0], [14, 0.5, 62, 'L', 0], [14, 1, 83, 'R', 1], [14.5, 0.5, 67, 'L', 0],
    [15, 0.5, 65, 'L', 0], [15.5, 0.5, 67, 'L', 0], [15.5, 0.5, 83, 'R', 1],
  ],
  'tx-chopin2820-b': [
    [0, 1, 36, 'L', 0], [0, 1, 48, 'L', 0], [0, 1, 63, 'R', 0], [0, 1, 67, 'R', 0], [0, 1, 75, 'R', 1], [1, 1, 48, 'L', 0], [1, 1, 60, 'L', 0],
    [1, 1, 63, 'R', 0], [1, 1, 68, 'R', 0], [1, 1, 75, 'R', 1], [2, 1, 47, 'L', 0], [2, 1, 59, 'L', 0], [2, 1, 62, 'R', 0], [2, 0.75, 68, 'R', 0, 2],
    [2, 1, 74, 'R', 1], [2.75, 0.25, 66, 'R', 0, 2], [3, 1, 46, 'L', 0], [3, 1, 58, 'L', 0], [3, 1, 62, 'R', 0], [3, 1, 67, 'R', 0], [3, 1, 74, 'R', 1],
    [4, 1, 45, 'L', 0], [4, 1, 57, 'L', 0], [4, 1, 60, 'R', 0], [4, 1, 67, 'R', 0], [4, 1, 72, 'R', 1], [5, 1, 44, 'L', 0], [5, 1, 56, 'L', 0],
    [5, 1, 60, 'R', 0], [5, 1, 62, 'R', 0], [5, 1, 66, 'R', 0], [5, 1, 74, 'R', 1], [6, 1, 43, 'L', 0], [6, 1, 55, 'L', 0], [6, 0.75, 62, 'R', 0],
    [6, 0.75, 67, 'R', 0], [6, 0.75, 71, 'R', 1], [6.75, 0.25, 60, 'R', 0], [6.75, 0.25, 69, 'R', 1], [7, 1, 41, 'L', 0], [7, 1, 53, 'L', 0],
    [7, 1, 59, 'R', 0], [7, 1, 62, 'R', 0], [7, 1, 67, 'R', 1], [8, 1, 39, 'L', 0], [8, 1, 51, 'L', 0], [8, 1, 60, 'R', 0], [8, 1, 67, 'R', 0],
    [8, 1, 72, 'R', 1], [9, 1, 41, 'L', 0], [9, 1, 53, 'L', 0], [9, 1, 56, 'R', 0], [9, 1, 60, 'R', 0], [9, 1, 68, 'R', 1], [10, 1, 35, 'L', 0],
    [10, 1, 47, 'L', 0], [10, 1, 55, 'R', 0], [10, 1, 62, 'R', 0], [10, 0.75, 67, 'R', 1, 2], [10.75, 0.25, 65, 'R', 1, 2], [11, 1, 36, 'L', 0],
    [11, 1, 48, 'L', 0], [11, 1, 55, 'R', 0], [11, 1, 60, 'R', 0], [11, 1, 63, 'R', 1], [12, 1, 32, 'L', 0], [12, 1, 44, 'L', 0], [12, 1, 51, 'R', 0],
    [12, 1, 56, 'R', 0], [12, 1, 60, 'R', 0], [12, 1, 63, 'R', 1], [13, 1, 25, 'L', 0], [13, 1, 37, 'L', 0], [13, 1, 53, 'R', 0], [13, 1, 56, 'R', 0],
    [13, 1, 61, 'R', 0], [13, 1, 65, 'R', 1], [14, 1, 31, 'L', 0], [14, 1, 43, 'L', 0], [14, 1, 53, 'R', 0, 2], [14, 1, 55, 'R', 0, 2],
    [14, 1, 59, 'R', 0, 2], [14, 0.75, 63, 'R', 1], [14.75, 0.25, 62, 'R', 1], [15, 1, 24, 'L', 0], [15, 1, 36, 'L', 0], [15, 1, 51, 'R', 0],
    [15, 1, 55, 'R', 0], [15, 1, 60, 'R', 1],
  ],
  'tx-d935': [
    [-1, 1, 51, 'L', 0], [-1, 1, 63, 'R', 1], [0, 3, 44, 'L', 0, 2], [0, 1, 51, 'L', 0], [0, 1, 60, 'R', 0, 2], [0, 1, 63, 'R', 0, 2],
    [0, 1, 68, 'R', 1], [1, 2, 51, 'L', 0], [1, 2, 60, 'R', 0, 2], [1, 2, 63, 'R', 0, 2], [1, 1.5, 68, 'R', 1], [2.5, 0.5, 70, 'R', 1],
    [3, 3, 46, 'L', 0, 2], [3, 1, 51, 'L', 0], [3, 1, 61, 'R', 0, 2], [3, 1, 63, 'R', 0, 2], [3, 1, 68, 'R', 1], [4, 2, 51, 'L', 0],
    [4, 2, 61, 'R', 0, 2], [4, 2, 63, 'R', 0, 2], [4, 1.5, 67, 'R', 1], [5.5, 0.5, 70, 'R', 1], [6, 2, 48, 'L', 0, 2], [6, 1, 51, 'L', 0],
    [6, 1, 70, 'R', 1], [7, 1, 51, 'L', 0], [7, 1, 63, 'R', 0, 2], [7, 1, 68, 'R', 1], [8, 1, 43, 'L', 0, 2], [8, 1, 51, 'L', 0], [8, 1, 61, 'R', 0, 2],
    [8, 1, 63, 'R', 0, 2], [8, 1, 70, 'R', 1], [9, 2, 44, 'L', 0, 2], [9, 2, 51, 'L', 0], [9, 2, 60, 'R', 0, 2], [9, 2, 63, 'R', 0, 2],
    [9, 2, 72, 'R', 1], [11, 1, 51, 'L', 0], [11, 1, 63, 'R', 1], [12, 3, 44, 'L', 0, 2], [12, 1, 51, 'L', 0], [12, 1, 60, 'R', 0], [12, 1, 63, 'R', 0],
    [12, 1, 72, 'R', 1], [13, 2, 51, 'L', 0], [13, 1.5, 60, 'R', 0], [13, 1.5, 63, 'R', 0], [13, 1.5, 72, 'R', 1], [14.5, 0.5, 61, 'R', 0],
    [14.5, 0.5, 63, 'R', 0], [14.5, 0.5, 73, 'R', 1], [15, 3, 49, 'L', 0, 2], [15, 1, 51, 'L', 0], [15, 1, 60, 'R', 0], [15, 1, 63, 'R', 0],
    [15, 1, 72, 'R', 1], [16, 2, 51, 'L', 0], [16, 1.5, 58, 'R', 0], [16, 1.5, 63, 'R', 0], [16, 1.5, 70, 'R', 1], [17.5, 0.5, 60, 'R', 0],
    [17.5, 0.5, 63, 'R', 0], [17.5, 0.5, 72, 'R', 1], [18, 2, 48, 'L', 0, 2], [18, 1, 51, 'L', 0], [18, 1, 58, 'R', 0], [18, 1, 63, 'R', 0],
    [18, 1, 70, 'R', 1], [19, 1, 51, 'L', 0], [19, 1, 56, 'R', 0], [19, 1, 63, 'R', 0], [19, 1, 68, 'R', 1], [20, 1, 43, 'L', 0, 2],
    [20, 1, 51, 'L', 0], [20, 1, 63, 'R', 0, 2], [20, 1, 70, 'R', 0, 2], [20, 0.75, 75, 'R', 1], [20.75, 0.25, 73, 'R', 1], [21, 2, 44, 'L', 0, 2],
    [21, 2, 51, 'L', 0], [21, 2, 63, 'R', 0, 2], [21, 2, 68, 'R', 0, 2], [21, 2, 72, 'R', 1],
  ],
  'tx-chopin2820-c': [
    [0, 1, 36, 'L', 0], [0, 1, 48, 'L', 0], [0, 1, 63, 'R', 0], [0, 1, 67, 'R', 0], [0, 1, 75, 'R', 1], [1, 1, 48, 'L', 0], [1, 1, 60, 'L', 0],
    [1, 1, 63, 'R', 0], [1, 1, 68, 'R', 0], [1, 1, 75, 'R', 1], [2, 1, 47, 'L', 0], [2, 1, 59, 'L', 0], [2, 1, 62, 'R', 0], [2, 0.75, 68, 'R', 0, 2],
    [2, 1, 74, 'R', 1], [2.75, 0.25, 66, 'R', 0, 2], [3, 1, 46, 'L', 0], [3, 1, 58, 'L', 0], [3, 1, 62, 'R', 0], [3, 1, 67, 'R', 0], [3, 1, 74, 'R', 1],
    [4, 1, 45, 'L', 0], [4, 1, 57, 'L', 0], [4, 1, 60, 'R', 0], [4, 1, 67, 'R', 0], [4, 1, 72, 'R', 1], [5, 1, 44, 'L', 0], [5, 1, 56, 'L', 0],
    [5, 1, 60, 'R', 0], [5, 1, 62, 'R', 0], [5, 1, 66, 'R', 0], [5, 1, 74, 'R', 1], [6, 1, 43, 'L', 0], [6, 1, 55, 'L', 0], [6, 0.75, 62, 'R', 0],
    [6, 0.75, 67, 'R', 0], [6, 0.75, 71, 'R', 1], [6.75, 0.25, 60, 'R', 0], [6.75, 0.25, 69, 'R', 1], [7, 1, 41, 'L', 0], [7, 1, 53, 'L', 0],
    [7, 1, 59, 'R', 0], [7, 1, 62, 'R', 0], [7, 1, 67, 'R', 1], [8, 1, 39, 'L', 0], [8, 1, 51, 'L', 0], [8, 1, 60, 'R', 0], [8, 1, 67, 'R', 0],
    [8, 1, 72, 'R', 1], [9, 1, 41, 'L', 0], [9, 1, 53, 'L', 0], [9, 1, 56, 'R', 0], [9, 1, 60, 'R', 0], [9, 1, 68, 'R', 1], [10, 1, 35, 'L', 0],
    [10, 1, 47, 'L', 0], [10, 1, 55, 'R', 0], [10, 1, 62, 'R', 0], [10, 0.75, 67, 'R', 1, 2], [10.75, 0.25, 65, 'R', 1, 2], [11, 1, 36, 'L', 0],
    [11, 1, 48, 'L', 0], [11, 1, 55, 'R', 0], [11, 1, 60, 'R', 0], [11, 1, 63, 'R', 1], [12, 1, 32, 'L', 0], [12, 1, 44, 'L', 0], [12, 1, 51, 'R', 0],
    [12, 1, 56, 'R', 0], [12, 1, 60, 'R', 0], [12, 1, 63, 'R', 1], [13, 1, 25, 'L', 0], [13, 1, 37, 'L', 0], [13, 1, 53, 'R', 0], [13, 1, 56, 'R', 0],
    [13, 1, 61, 'R', 0], [13, 1, 65, 'R', 1], [14, 1, 31, 'L', 0], [14, 1, 43, 'L', 0], [14, 1, 53, 'R', 0, 2], [14, 1, 55, 'R', 0, 2],
    [14, 1, 59, 'R', 0, 2], [14, 0.75, 63, 'R', 1], [14.75, 0.25, 62, 'R', 1], [15, 1, 24, 'L', 0], [15, 1, 36, 'L', 0], [15, 1, 51, 'R', 0],
    [15, 1, 55, 'R', 0], [15, 1, 60, 'R', 1],
  ],
};

export const TOUCH_EXCERPTS: readonly TouchExcerpt[] = DEFS.map((d) => ({ ...d, notes: NOTES[d.id] ?? [] }));
/** The option (index) of each passage of a level, in list order. */
export const touchExcerptsOfLevel = (level: number): number[] => TOUCH_EXCERPTS.flatMap((x, i) => (x.level === level ? [i] : []));
