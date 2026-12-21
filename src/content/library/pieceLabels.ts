// The verified-label table (docs/SPEC-REPERTOIRE-READING.md §2.3 calibration set, §2.10, owner Q6). A library record's
// `level` is a hint until a row here checks it against a Henle level or a board syllabus listing (ABRSM / Trinity / RCM,
// with the listing year), or the owner gives it with a reason. Only rows here enter the piece-model fit
// (tests/pieceDifficulty.test.ts); hint records are its hold-out. A verified label counts fully; a hint is discounted by
// δ = 0.5 (piece/repState.ts DELTA).
//
// Research pass 2026-12-10 (Q6). Sources, each read in full (no row is from memory):
//   ABRSM   Piano Practical Grades syllabus 2025 & 2026 (qualification specification, valid 2025-01-01 – 2026-12-31).
//           abrsm.org refuses automated fetches (403); the PDF read is ABRSM's own specification as hosted by a dealer.
//   Trinity Piano repertoire list, face-to-face and digital graded exams from 2023 (online edition, August 2026 update).
//   RCM     The Royal Conservatory, Piano Syllabus, 2022 Edition (Preparatory A – Level 10, ARCT, LRCM).
//   Henle   the per-work difficulty level 1–9 on the G. Henle Verlag edition pages (henle.de, read 2026-12-10).
// Rules kept: a label only when the source lists THIS piece as one selection (a movement listed alone, or the whole piece);
// a selection of several movements ("Allemande and Gigue", "Prelude and Fugue", "Theme and Vars 1–6") or a Henle level
// of a whole sonata / suite / partita does NOT label a single movement, and an excerpt record (the opening bars) is not
// the listed piece; both stay hints. Where two sources disagree the row keeps the board listing and records the other
// in `conflict`; between boards ABRSM (the scale the app levels follow) is preferred, then Trinity, then RCM.
//
// Board grade → app level: the app's level IS the board grade (levelPlacement.ts: "RSL / ABRSM / Trinity grade (0 =
// Debut / Initial … 8)"; piece/pieceDifficulty.ts levelOfD = (D − 700) / 90 with G(grade) = 700 + 90·grade). So ABRSM /
// Trinity Grade N → Level N, Initial → 0. RCM levels are a different scale: RCM_TO_LEVEL is read off the pieces listed by
// RCM AND by ABRSM / Trinity (RCM_OVERLAP); Henle levels likewise through HENLE_OVERLAP. Neither conversion is assumed
// (the secondary source's "Henle 1–6 ≈ UK grades 1–8" is not used: the overlap says otherwise).

import type { LevelSource } from '../../engine/library/schema';

export interface VerifiedLabel extends LevelSource {
  /** The app level 0–8 the source gives (a Henle level converted through HENLE_TO_LEVEL, an RCM level through RCM_TO_LEVEL). */
  level: number;
  /** Henle only: the publisher's own level 1–9. */
  henle?: number;
  /** The level exactly as the source gives it ("Grade 5 A4", "Level 8", "4 medium"). */
  given: string;
  /** Where the row can be checked. */
  url: string;
  /** A second source that gives another level (recorded, not used). */
  conflict?: string;
}

const CHECKED = '2026-12-10';
export const ABRSM_URL = 'https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf';
export const TRINITY_URL = 'https://www.trinitycollege.com/resource?id=10125';
export const RCM_URL = 'https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf';
const henleUrl = (slug: string, hn: number) => `https://www.henle.de/${slug}/HN-${hn}`;

/** RCM level → app level, read off RCM_OVERLAP (the median ABRSM / Trinity grade of the pieces both list). L5 rests on one
 *  piece; ARCT (the diploma above Level 10) sits at the top of the app's 0–8 scale, as Level 10 already does. */
export const RCM_TO_LEVEL: Readonly<Record<string, number>> = { L1: 1, L2: 1, L3: 2, L4: 3, L5: 5, L6: 5, L7: 5, L8: 6, L9: 7, L10: 8, ARCT: 8 };

/** The pieces RCM 2022 and ABRSM 2025–26 / Trinity (from 2023) both list as one selection: [piece, RCM level, board grade]. */
export const RCM_OVERLAP: readonly (readonly [string, string, string])[] = [
  ['Bach (attr.), Chorale BWV 514', 'L1', 'ABRSM G1 A5'],
  ['Türk, Arioso in F (12 Handstücke no. 1)', 'L1', 'ABRSM G1 A15'],
  ['Purcell, Minuet in A minor Z 649', 'L2', 'ABRSM G1 A13'],
  ['Köhler, Melody/Etude in F op. 190 no. 27', 'L2', 'ABRSM G1 A2'],
  ['Petzold, Minuet in G minor BWV Anh. 115', 'L3', 'Trinity G2'],
  ['Mozart, Minuet in D K 7', 'L3', 'ABRSM G2 A11'],
  ['Bartók, Sorrow (For Children II no. 7)', 'L3', 'ABRSM G2 B4'],
  ['Schumann, The Wild Horseman op. 68 no. 8', 'L4', 'ABRSM G3 B'],
  ['Tchaikovsky, Italian Song op. 39 no. 15', 'L4', 'ABRSM G3 B14'],
  ['Tchaikovsky, Sweet Reverie op. 39 no. 21', 'L5', 'Trinity G5'],
  ['Schumann, Von fremden Ländern op. 15 no. 1', 'L6', 'ABRSM G5 B14'],
  ['Bach, Invention 4 BWV 775', 'L7', 'Trinity G5'],
  ['Bach, Invention 8 BWV 779', 'L7', 'ABRSM G5 A4'],
  ['Clementi, Sonatina op. 36 no. 3, 1st movt', 'L7', 'ABRSM G5 A2'],
  ['Kuhlau, Sonatina op. 55 no. 3, 1st movt', 'L7', 'ABRSM G5 A13; Trinity G5'],
  ['Scarlatti, Sonata in A K 208', 'L7', 'ABRSM G6 A14'],
  ['Bach, Invention 6 BWV 777', 'L8', 'ABRSM G6 A5; Trinity G6'],
  ['Bach, Invention 14 BWV 785', 'L8', 'ABRSM G6 A1'],
  ['Bach, Invention 12 BWV 783', 'L8', 'Trinity G7'],
  ['Schubert, Moment musical in F minor D 780 no. 3', 'L9', 'ABRSM G6 A15'],
  ['Liszt, Consolation no. 5', 'L9', 'ABRSM G7 B9'],
  ['Mendelssohn, Song without Words op. 19 no. 1', 'L9', 'ABRSM G7 B11'],
  ['Schubert, Impromptu in A♭ D 935 no. 2', 'L9', 'ABRSM G8 B12'],
  ['Liszt, Consolation no. 2', 'L9', 'ABRSM G8 B3'],
  ['Debussy, Clair de lune', 'L10', 'Trinity G8'],
  ['Bach, Prelude and Fugue in G BWV 884', 'L10', 'ABRSM G8 A4'],
];

/** Henle level → app level: the median app level (board listing) of the pieces Henle rates as the same unit (HENLE_OVERLAP).
 *  Henle 6 rests on three pieces (one an ARCT row at the scale's top); 7–9 only on ARCT rows, so they sit at the top. */
export const HENLE_TO_LEVEL: Readonly<Record<number, number>> = { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7, 6: 8, 7: 8, 8: 8, 9: 8 };

/** The pieces Henle rates AND a board lists as one selection: [piece, Henle level, app level from the board, board row].
 *  Rows marked * are not in the library (read from the same pages; they widen the overlap). */
export const HENLE_OVERLAP: readonly (readonly [string, number, number, string])[] = [
  ['Mozart, Minuet in F K 2', 1, 1, 'RCM L1'],
  ['Bach (attr.), Aria BWV 515', 1, 1, 'RCM L2'],
  ['Petzold, Minuet in G BWV Anh. 114', 1, 2, 'RCM L3'],
  ['Petzold, Minuet in G minor BWV Anh. 115', 1, 2, 'Trinity G2; RCM L3'],
  ['Musette in D BWV Anh. 126', 1, 2, 'RCM L3'],
  ['Burgmüller, Arabesque op. 100 no. 2', 1, 2, 'RCM L3'],
  ['* Mozart, Minuet in D K 7', 1, 2, 'ABRSM G2 A11'],
  ['Bach, WTC I Prelude in C BWV 846', 1, 5, 'Trinity G5'],
  ['Polonaise in G minor BWV Anh. 119', 2, 2, 'RCM L3'],
  ['Minuet in F BWV Anh. 113', 2, 3, 'RCM L4'],
  ['Minuet in G BWV Anh. 116', 2, 3, 'RCM L4'],
  ['Minuet in A minor BWV Anh. 120', 2, 3, 'RCM L4'],
  ['Minuet in C minor BWV Anh. 121', 2, 3, 'RCM L4'],
  ['Polonaise in D minor BWV Anh. 128', 2, 3, 'RCM L4'],
  ['Burgmüller, Ballade op. 100 no. 15', 2, 3, 'RCM L4'],
  ['Bach, Little Prelude in C BWV 939', 2, 5, 'RCM L5'],
  ['March in E♭ BWV Anh. 127', 3, 5, 'RCM L6'],
  ['Bach, Little Prelude in D minor BWV 926', 3, 5, 'RCM L6'],
  ['Beethoven, Für Elise WoO 59', 3, 5, 'RCM L7'],
  ['Bach, Invention 1 BWV 772', 3, 5, 'RCM L7'],
  ['Bach, Invention 4 BWV 775', 3, 5, 'Trinity G5; RCM L7'],
  ['Bach, Invention 6 BWV 777', 3, 6, 'ABRSM G6 A5; Trinity G6; RCM L8'],
  ['Bach, Little Prelude in D BWV 925', 3, 6, 'RCM L8'],
  ['* Chopin, Waltz in A minor KK IVb/11', 3, 6, 'ABRSM G6 B7'],
  ['Bach, Invention 8 BWV 779', 4, 5, 'ABRSM G5 A4; RCM L7'],
  ['Schumann, Von fremden Ländern op. 15 no. 1', 4, 5, 'ABRSM G5 B14; RCM L6'],
  ['Chopin, Prelude in E minor op. 28 no. 4', 4, 5, 'RCM L7'],
  ['* Beethoven, Bagatelle in G minor op. 119 no. 1', 4, 5, 'ABRSM G5 A5'],
  ['Bach, Inventions 2, 3, 5, 7, 9, 10, 11, 13, 15 (each)', 4, 6, 'RCM L8'],
  ['Bach, Invention 14 BWV 785', 4, 6, 'ABRSM G6 A1; RCM L8'],
  ['Bach, Little Prelude in F BWV 928', 4, 6, 'RCM L8'],
  ['Schumann, Wichtige Begebenheit op. 15 no. 6', 4, 6, 'RCM L8'],
  ['Chopin, Waltz in B minor op. 69 no. 2', 4, 6, 'RCM L8'],
  ['Mendelssohn, Venetian Gondola Song op. 19 no. 6', 4, 6, 'RCM L8'],
  ['Liszt, Consolation no. 1', 4, 6, 'RCM L8'],
  ['Bach, Invention 12 BWV 783', 4, 7, 'Trinity G7; RCM L8'],
  ['Debussy, Arabesque no. 1 (Henle rates the pair)', 4, 8, 'RCM L10'],
  ['Joplin, Maple Leaf Rag', 4, 8, 'ABRSM G8 C2'],
  ['Mendelssohn, Venetian Gondola Song op. 30 no. 6', 5, 5, 'RCM L7'],
  ['Bach, Duetto in A minor BWV 805', 5, 6, 'RCM L8'],
  ['* Schumann, Einsame Blumen op. 82 no. 3', 5, 6, 'ABRSM G6 B15'],
  ['Schubert, Moment musical in F minor D 780 no. 3', 5, 6, 'ABRSM G6 A15; RCM L9'],
  ['Chopin, Prelude in D♭ op. 28 no. 15', 5, 7, 'RCM L9'],
  ['Liszt, Consolation no. 4', 5, 7, 'RCM L9'],
  ['* Liszt, Consolation no. 5', 5, 7, 'ABRSM G7 B9; RCM L9'],
  ['* Mendelssohn, Song without Words op. 19 no. 1', 5, 7, 'ABRSM G7 B11; RCM L9'],
  ['* Schumann, Kind im Einschlummern op. 15 no. 12', 5, 7, 'ABRSM G7 B15'],
  ['Schubert, Impromptu in A♭ D 935 no. 2', 5, 8, 'ABRSM G8 B12; RCM L9'],
  ['Tchaikovsky, January (The Seasons)', 5, 8, 'ABRSM G8 B15'],
  ['Debussy, Clair de lune', 5, 8, 'Trinity G8; RCM L10'],
  ['Liszt, Consolation no. 3', 5, 8, 'RCM L10'],
  ['* Liszt, Consolation no. 2', 5, 8, 'ABRSM G8 B3; RCM L9'],
  ['* Bach, Prelude and Fugue in G BWV 884 (Henle 5 each)', 5, 8, 'ABRSM G8 A4; RCM L10'],
  ['Mozart, Gigue in G K 574', 6, 7, 'ABRSM G7 A11'],
  ['Schubert, Impromptu in G♭ D 899 no. 3', 6, 8, 'RCM L10'],
  ['Brahms, Intermezzo in A op. 118 no. 2', 6, 8, 'RCM ARCT'],
  ['Bach, Toccata in F♯ minor BWV 910', 7, 8, 'RCM ARCT'],
  ['Chopin, Fantaisie-Impromptu op. 66', 7, 8, 'RCM ARCT'],
  ['Chopin, Études op. 10 nos. 2, 12 (any one of op. 10)', 8, 8, 'RCM ARCT'],
  ['Chopin, Étude op. 10 no. 1 (any one of op. 10)', 9, 8, 'RCM ARCT'],
];

type Row = VerifiedLabel;
const abrsm = (grade: number, item: string, conflict?: string): Row => ({
  kind: 'abrsm', ref: `ABRSM Piano 2025 & 2026 Grade ${grade} ${item}`, checked: CHECKED, level: grade, given: `Grade ${grade} ${item}`, url: ABRSM_URL, ...(conflict ? { conflict } : {}),
});
const trinity = (grade: number, what: string, conflict?: string): Row => ({
  kind: 'trinity', ref: `Trinity Piano repertoire list from 2023 (Aug 2026) Grade ${grade}: ${what}`, checked: CHECKED, level: grade, given: `Grade ${grade}`, url: TRINITY_URL, ...(conflict ? { conflict } : {}),
});
const rcm = (lv: keyof typeof RCM_TO_LEVEL & string, what: string, conflict?: string): Row => ({
  kind: 'rcm', ref: `RCM Piano Syllabus 2022 Edition ${lv === 'ARCT' ? 'ARCT Performer' : `Level ${lv.slice(1)}`}: ${what}`, checked: CHECKED, level: RCM_TO_LEVEL[lv], given: lv === 'ARCT' ? 'ARCT' : `Level ${lv.slice(1)}`, url: RCM_URL, ...(conflict ? { conflict } : {}),
});
const henle = (h: number, word: string, hn: number, slug: string, what: string): Row => ({
  kind: 'henle', ref: `Henle HN ${hn} level ${h}: ${what}`, checked: CHECKED, level: HENLE_TO_LEVEL[h], henle: h, given: `${h} ${word}`, url: henleUrl(slug, hn),
});
/** A row read in a later pass (its own date). */
const again = (r: Row): Row => ({ ...r, checked: '2026-12-13' });
const H_AMB = [349, 'Notebook-for-Anna-Magdalena-Bach'] as const;
const H_LP = [106, 'Little-Preludes-and-Fughettas'] as const;
const H_WTC1 = [14, 'The-Well-Tempered-Clavier-Part-I-BWV-846-869'] as const;
const H_WTC2 = [16, 'The-Well-Tempered-Clavier-Part-II-BWV-870-893'] as const;
const H_BURG = [1726, '25-Etudes-op.-100'] as const;
const H_KS = [44, 'Scenes-from-Childhood-op.-15'] as const;
const H_INV = [1589, 'Inventions-and-Sinfonias'] as const;
const hAmb = (h: number, w: string, what: string) => henle(h, w, H_AMB[0], H_AMB[1], what);
const hBurg = (h: number, w: string, what: string) => henle(h, w, H_BURG[0], H_BURG[1], what);
const hWtc1 = (h: number, w: string, what: string) => henle(h, w, H_WTC1[0], H_WTC1[1], what);
const hKs = (h: number, w: string, what: string) => henle(h, w, H_KS[0], H_KS[1], what);
const hInv = (n: number, h: number, w: string) => `Henle HN ${H_INV[0]} level ${h} ${w} (Invention ${n})`;

/** Library id → its checked label. */
export const VERIFIED_LABELS: Readonly<Record<string, VerifiedLabel>> = {
  // Notebook for Anna Magdalena Bach (1725) and the 1722/25 pieces round it
  'minuet-g-anh114': rcm('L3', 'Petzold, Minuet in G Major, BWV Anh. 114', 'Henle HN 349 level 1'),
  'minuet-g-minor-anh115': trinity(2, 'Petzold, Minuet in G minor', 'RCM 2022 Level 3 (→ 2, agrees); Henle HN 349 level 1'),
  'musette-d-anh126': rcm('L3', 'Musette in D Major, BWV Anh. 126', 'Henle HN 349 level 1'),
  'polonaise-g-minor-anh119': rcm('L3', 'Polonaise in G Minor, BWV Anh. 119', 'Henle HN 349 level 2'),
  'minuet-f-anh113': rcm('L4', 'Minuet in F Major, BWV Anh. 113', 'Henle HN 349 level 2'),
  'minuet-g-anh116': rcm('L4', 'Minuet in G Major, BWV Anh. 116', 'Henle HN 349 level 2'),
  'minuet-a-minor-anh120': rcm('L4', 'Minuet in A Minor, BWV Anh. 120', 'Henle HN 349 level 2'),
  'minuet-c-minor-anh121': rcm('L4', 'Minuet in C Minor, BWV Anh. 121', 'Henle HN 349 level 2'),
  'polonaise-d-minor-anh128': rcm('L4', 'Polonaise in D Minor, BWV Anh. 128', 'Henle HN 349 level 2'),
  'march-e-flat-anh127': rcm('L6', 'March in E flat Major, BWV Anh. 127', 'Henle HN 349 level 3'),
  'aria-anh-515': rcm('L2', 'Aria in D Minor, BWV 515', 'Henle HN 349 level 1'),
  'polonaise-f-anh117b': hAmb(2, 'easy', 'Polonaise BWV Anh. 117b'),
  'minuet-b-flat-anh118': hAmb(2, 'easy', 'Menuet BWV Anh. 118'),
  'aria-warum-516': hAmb(3, 'easy', 'Aria: Warum betrübst du dich BWV 516'),
  'bach-gib-dich-zufrieden-510': hAmb(2, 'easy', 'Choral: Gib dich zufrieden und sei stille BWV 510'),
  'bach-gib-dich-zufrieden-512': hAmb(3, 'easy', 'Choral: Gib dich zufrieden und sei stille BWV 512'),
  'bach-chorale-prelude-691': hAmb(3, 'easy', 'Choral: Wer nur den lieben Gott läßt walten BWV 691'),
  // Mozart, Handel (RCM's earliest levels)
  'mozart-minuet-f-k2': rcm('L1', 'Mozart, Minuet in F Major, K 2', 'Henle HN 1236 level 1'),
  'handel-impertinence': rcm('L2', 'Handel, Impertinence, HWV 494'),
  'mozart-gigue-k574': abrsm(7, 'A11 (Gigue in G, K. 574)', 'Henle HN 22 level 6 (→ 8)'),
  'mozart-545-i': rcm('L8', 'Mozart, Sonata in C Major, K 545, 1st movement', 'Henle HN 164 level 5 for the whole sonata'),
  // Little Preludes
  'bach-little-prelude-bwv924': henle(2, 'easy', H_LP[0], H_LP[1], 'Little Prelude BWV 924'),
  'bach-little-prelude-bwv939': rcm('L5', 'Little Prelude in C Major, BWV 939', 'Henle HN 106 level 2 (→ 3)'),
  'bach-little-prelude-d-minor': rcm('L6', 'Little Prelude in D Minor, BWV 926', 'Henle HN 106 level 3'),
  'bach-little-prelude-bwv925': rcm('L8', 'Little Prelude in D Major, BWV 925', 'Henle HN 106 level 3 (→ 5)'),
  'bach-little-prelude-f': rcm('L8', 'Little Prelude in F Major, BWV 928', 'Henle HN 106 level 4'),
  'bach-prelude-fugue-895-prelude': henle(4, 'medium', H_LP[0], H_LP[1], 'Prelude a minor BWV 895'),
  'bach-prelude-fugue-895-fugue': henle(5, 'medium', H_LP[0], H_LP[1], 'Fugue a minor BWV 895'),
  // Two-part Inventions
  'bach-invention-01': rcm('L7', 'Invention No. 1 in C Major, BWV 772', hInv(1, 3, 'easy')),
  'bach-invention-02': rcm('L8', 'Invention No. 2 in C Minor, BWV 773', hInv(2, 4, 'medium')),
  'bach-invention-03': rcm('L8', 'Invention No. 3 in D Major, BWV 774', hInv(3, 4, 'medium')),
  'bach-invention-04': trinity(5, '2-Part Invention no. 4 in D minor, BWV 775', `RCM 2022 Level 7 (→ 5, agrees); ${hInv(4, 3, 'easy')}`),
  'bach-invention-05': rcm('L8', 'Invention No. 5 in E flat Major, BWV 776', hInv(5, 4, 'medium')),
  'bach-invention-06': abrsm(6, 'A5 (Invention No. 6 in E, BWV 777)', `Trinity Grade 6 (agrees); RCM 2022 Level 8 (→ 6, agrees); ${hInv(6, 3, 'easy')} → 5`),
  'bach-invention-07': rcm('L8', 'Invention No. 7 in E Minor, BWV 778', hInv(7, 4, 'medium')),
  'bach-invention-08': abrsm(5, 'A4 (Invention No. 8 in F, BWV 779)', `RCM 2022 Level 7 (→ 5, agrees); ${hInv(8, 4, 'medium')} → 6`),
  'bach-invention-09': rcm('L8', 'Invention No. 9 in F Minor, BWV 780', hInv(9, 4, 'medium')),
  'bach-invention-10': rcm('L8', 'Invention No. 10 in G Major, BWV 781', hInv(10, 4, 'medium')),
  'bach-invention-11': rcm('L8', 'Invention No. 11 in G Minor, BWV 782', hInv(11, 4, 'medium')),
  'bach-invention-12': trinity(7, 'Invention no. 12 in A, BWV 783', `RCM 2022 Level 8 (→ 6); ${hInv(12, 4, 'medium')} → 6`),
  'bach-invention-13': rcm('L8', 'Invention No. 13 in A Minor, BWV 784', hInv(13, 4, 'medium')),
  'bach-invention-14': abrsm(6, 'A1 (Invention No. 14 in B flat, BWV 785)', `RCM 2022 Level 8 (→ 6, agrees); ${hInv(14, 4, 'medium')}`),
  'bach-invention-15': rcm('L8', 'Invention No. 15 in B Minor, BWV 786', hInv(15, 4, 'medium')),
  'bach-duetto-4': rcm('L8', 'Duetto in A Minor, BWV 805', 'Henle HN 161 level 5 (→ 7)'),
  // Well-Tempered Clavier (Henle rates each prelude and each fugue)
  'wtc1-prelude-c': trinity(5, 'Prelude in C, BWV 846', 'Henle HN 14 level 1 (→ 2)'),
  'wtc1-prelude-c-minor': hWtc1(6, 'medium', 'Prelude c minor BWV 847'),
  'wtc1-prelude-03': hWtc1(6, 'medium', 'Prelude C sharp major BWV 848'),
  'wtc1-prelude-05': hWtc1(6, 'medium', 'Prelude D major BWV 850'),
  'wtc1-prelude-06': hWtc1(4, 'medium', 'Prelude d minor BWV 851'),
  'wtc1-prelude-08': hWtc1(4, 'medium', 'Prelude e flat minor BWV 853'),
  'wtc1-prelude-09': hWtc1(4, 'medium', 'Prelude E major BWV 854'),
  'wtc1-prelude-10': hWtc1(5, 'medium', 'Prelude e minor BWV 855'),
  'wtc1-prelude-11': hWtc1(5, 'medium', 'Prelude F major BWV 856'),
  'wtc1-prelude-16': hWtc1(5, 'medium', 'Prelude g minor BWV 861'),
  'wtc1-prelude-20': hWtc1(6, 'medium', 'Prelude a minor BWV 865'),
  'wtc1-fugue-03': hWtc1(6, 'medium', 'Fugue C sharp major BWV 848'),
  'wtc1-fugue-04': hWtc1(6, 'medium', 'Fugue c sharp minor BWV 849'),
  'wtc1-fugue-06': hWtc1(5, 'medium', 'Fugue d minor BWV 851'),
  'wtc1-fugue-10': hWtc1(4, 'medium', 'Fugue e minor BWV 855'),
  'wtc1-fugue-16': hWtc1(6, 'medium', 'Fugue g minor BWV 861'),
  'wtc1-fugue-20': hWtc1(7, 'difficult', 'Fugue a minor BWV 865'),
  'wtc1-fugue-24': hWtc1(7, 'difficult', 'Fugue b minor BWV 869'),
  'wtc2-prelude-02': henle(5, 'medium', H_WTC2[0], H_WTC2[1], 'Prelude c minor BWV 871'),
  'wtc2-prelude-06': henle(5, 'medium', H_WTC2[0], H_WTC2[1], 'Prelude d minor BWV 875'),
  // Bach, large works (one selection each)
  'bach-partita-2': rcm('ARCT', 'Partita No. 2 in C Minor, BWV 826: Sinfonia', 'Henle HN 1652 level 7 for the whole partita'),
  'bach-toccata-910': rcm('ARCT', 'Toccata in F sharp Minor, BWV 910', 'Henle HN 126 level 7 (→ 8, agrees)'),
  // Burgmüller, 25 Études op. 100 (Henle rates each)
  'burgmuller-100-01': hBurg(1, 'easy', '1. Nonchalance'),
  'burgmuller-100-02': rcm('L3', 'Burgmüller, Arabesque, op. 100, no. 2', 'Henle HN 1726 level 1 (→ 2, agrees)'),
  'burgmuller-100-03': hBurg(1, 'easy', '3. Pastoral'),
  'burgmuller-100-04': hBurg(2, 'easy', '4. The Little Gathering'),
  'burgmuller-100-05': hBurg(1, 'easy', '5. Innocence'),
  'burgmuller-100-06': hBurg(2, 'easy', '6. Making Progress'),
  'burgmuller-100-07': hBurg(2, 'easy', '7. The Clear Stream'),
  'burgmuller-100-08': hBurg(2, 'easy', '8. The Graceful One'),
  'burgmuller-100-09': hBurg(2, 'easy', '9. The Hunt'),
  'burgmuller-100-10': hBurg(2, 'easy', '10. A Tender Flower'),
  'burgmuller-100-11': hBurg(2, 'easy', '11. The Wagtail'),
  'burgmuller-100-12': hBurg(2, 'easy', '12. The Farewell'),
  'burgmuller-100-13': hBurg(2, 'easy', '13. Consolation'),
  'burgmuller-100-14': hBurg(2, 'easy', '14. Styrian Dance'),
  // 2026-12-13: ABRSM 2025–26 lists it at Grade 4 (A7); ABRSM is preferred over RCM (header rule), so 3 → 4
  'burgmuller-100-15': again(abrsm(4, 'A7 (Ballade, Op. 100 No. 15)', 'RCM 2022 Level 4 (→ 3); Henle HN 1726 level 2 (→ 3)')),
  'burgmuller-100-16': hBurg(1, 'easy', '16. Soft Complaint'),
  'burgmuller-100-17': hBurg(2, 'easy', '17. Chatterbox'),
  'burgmuller-100-18': hBurg(2, 'easy', '18. Anxiety'),
  // No. 20 (IMSLP #935040, vector reading, 2026-12-21): ABRSM 2025–26 Grade 5, List A item 1 (Henle's level for it was not checked)
  'burgmuller-100-20': abrsm(5, 'A1 (La tarantelle, No. 20 from 25 études faciles et progressives, Op. 100)'),
  // Nos. 21 and 23 (IMSLP #935040, vector reading). 21: RCM 2022 Level 5 list; Henle gives 2 (→ 3), RCM is the only exam-board listing
  'burgmuller-100-21': rcm('L5', 'Burgmüller, Harmony of the Angels, op. 100, no. 21', 'Henle HN 1726 level 2 (→ 3)'),
  'burgmuller-100-23': hBurg(3, 'easy', '23. The Homecoming'),
  // Classical sonatinas and sonatas (RCM lists single movements)
  'clementi-36-1-i': rcm('L3', 'Clementi, Sonatina op. 36 no. 1, 1st movement', 'Henle HN 848 level 3 for the whole sonatina'),
  'clementi-36-1-ii': rcm('L3', 'Clementi, Sonatina op. 36 no. 1, 2nd movement', 'Henle HN 848 level 3 for the whole sonatina'),
  'clementi-36-1-iii': rcm('L3', 'Clementi, Sonatina op. 36 no. 1, 3rd movement', 'Henle HN 848 level 3 for the whole sonatina'),
  'kuhlau-20-1-i': rcm('L6', 'Kuhlau, Sonatina in C Major, op. 20, no. 1, 1st movement'),
  'beethoven-49-1-i': rcm('L8', 'Beethoven, Sonata in G Minor, op. 49, no. 1, 1st movement', 'Henle HN 56 level 3 for the whole sonata'),
  'beethoven-49-1-ii': rcm('L8', 'Beethoven, Sonata in G Minor, op. 49, no. 1, 2nd movement', 'Henle HN 56 level 3 for the whole sonata'),
  // RCM 2022 prints "Sonata in G Minor, op. 49, no. 2" (sic: op. 49 no. 2 is in G major); the movements are listed under it
  'beethoven-49-2-i': rcm('L8', 'Beethoven, Sonata op. 49, no. 2, 1st movement', 'Henle HN 56 level 3 for the whole sonata'),
  'beethoven-49-2-ii': rcm('L8', 'Beethoven, Sonata op. 49, no. 2, 2nd movement', 'Henle HN 56 level 3 for the whole sonata'),
  'beethoven-79-i': rcm('L9', 'Beethoven, Sonata in G Major, op. 79, 1st movement', 'Henle HN 59 level 6 for the whole sonata'),
  'beethoven-13-ii': abrsm(8, 'B6 (Adagio cantabile, 2nd movt from Sonata in C minor "Pathétique", Op.13)', 'Henle HN 32 level 7 for the whole sonata'),
  'fur-elise-full': rcm('L7', 'Beethoven, Für Elise, WoO 59', 'Henle HN 1347 level 3 (→ 5, agrees)'),
  'beethoven-woo82': henle(4, 'medium', 135, 'Easy-Piano-Pieces-Classical-and-Romantic-Period-Volume-II', 'Beethoven, Minuet E flat major WoO 82'),
  // Tchaikovsky
  'tchaikovsky-39-01': rcm('L3', 'Tchaikovsky, Album for the Young, op. 39: Morning Prayer (no. 1)'),
  'tchaikovsky-39-16': rcm('L4', 'Tchaikovsky, Album for the Young, op. 39: Old French Song (no. 16)'),
  'tchaikovsky-37a-01': abrsm(8, 'B15 (Janvier "Au coin du feu", No.1 from The Seasons)', 'Henle HN 616 level 5 (→ 7)'),
  // Schumann, Kinderszenen op. 15 (Henle rates each)
  'schumann-15-01': abrsm(5, 'B14 (Von fremden Ländern und Menschen, No.1 from Kinderscenen, Op.15)', 'RCM 2022 Level 6 (→ 5, agrees); Henle HN 44 level 4 (→ 6)'),
  'schumann-15-02': hKs(4, 'medium', 'Curiose Geschichte op. 15,2'),
  'schumann-15-03': hKs(5, 'medium', 'Hasche-Mann op. 15,3'),
  'schumann-15-04': hKs(4, 'medium', 'Bittendes Kind op. 15,4'),
  'schumann-15-05': hKs(5, 'medium', 'Glückes genug op. 15,5'),
  'schumann-15-06': rcm('L8', 'Schumann, Kinderszenen, op. 15: Wichtige Begebenheit (no. 6)', 'Henle HN 44 level 4 (→ 6, agrees)'),
  'schumann-15-07': hKs(5, 'medium', 'Träumerei op. 15,7'),
  // Chopin
  'chopin-28-04': rcm('L7', 'Chopin, Prelude in E Minor, op. 28, no. 4', 'Henle HN 882 level 4 (→ 6)'),
  'chopin-28-07': henle(4, 'medium', 882, 'Preludes', 'Chopin, Prelude A major op. 28,7'),
  'chopin-28-15': rcm('L9', 'Chopin, Prelude in D flat Major, op. 28, no. 15', 'Henle HN 882 level 5 (→ 7, agrees)'),
  'chopin-28-20': henle(4, 'medium', 882, 'Preludes', 'Chopin, Prelude c minor op. 28,20'),
  'chopin-69-2': rcm('L8', 'Chopin, Waltz in B Minor, op. posth. 69, no. 2', 'Henle HN 131 level 4 (→ 6, agrees)'),
  'chopin-mazurka-33-1': henle(5, 'medium', 264, 'Mazurkas', 'Chopin, Mazurka g sharp minor op. 33,1'),
  'chopin-66': rcm('ARCT', 'Chopin, Fantaisie-Impromptu in C sharp Minor, op. 66', 'Henle HN 1320 level 7 (→ 8, agrees)'),
  'chopin-10-01': rcm('ARCT', 'Chopin, Études, op. 10: any one', 'Henle HN 124 level 9 (→ 8, agrees)'),
  'chopin-10-02': rcm('ARCT', 'Chopin, Études, op. 10: any one', 'Henle HN 124 level 8 (→ 8, agrees)'),
  'chopin-10-09': rcm('ARCT', 'Chopin, Études, op. 10: any one', 'Henle HN 124 level 6 (→ 8, agrees)'),
  'chopin-10-12': rcm('ARCT', 'Chopin, Études, op. 10: any one', 'Henle HN 124 level 8 (→ 8, agrees)'),
  'chopin-25-01': rcm('ARCT', 'Chopin, Études, op. 25: any one (except no. 2)', 'Henle HN 124 level 6 (→ 8, agrees)'),
  // RCM's ARCT op. 25 selection excludes no. 2, so this one rests on Henle alone
  'chopin-25-02': henle(7, 'difficult', 124, 'Etudes', 'Chopin, Etude f minor op. 25,2'),
  // Mendelssohn, Schubert, Liszt, Brahms
  'mendelssohn-19-6': rcm('L8', 'Mendelssohn, Song without Words, op. 19b, no. 6', 'Henle HN 327 level 4 (→ 6, agrees)'),
  'mendelssohn-30-6': rcm('L7', 'Mendelssohn, Songs without Words, op. 30: Venetian Boat Song (no. 6)', 'Henle HN 327 level 5 (→ 7)'),
  'schubert-d780-3': abrsm(6, 'A15 (Moment musical in F minor, No. 3 from Moments musicaux, D. 780)', 'RCM 2022 Level 9 (→ 7); Henle HN 4 level 5 (→ 7)'),
  'schubert-d899-3': rcm('L10', 'Schubert, Impromptu in G flat Major, op. 90, D 899, no. 3', 'Henle HN 4 level 6 (→ 8, agrees)'),
  'schubert-d935-2': abrsm(8, 'B12 (Impromptu in A flat, No. 2 from Four Impromptus, Op.142, D. 935)', 'RCM 2022 Level 9 (→ 7); Henle HN 4 level 5 (→ 7)'),
  'liszt-consolation-1': rcm('L8', 'Liszt, Consolations, S 172: Consolation No. 1', 'Henle HN 465 level 4 (→ 6, agrees)'),
  'liszt-consolation-4': rcm('L9', 'Liszt, Consolations, S 172: Consolation No. 4', 'Henle HN 465 level 5 (→ 7, agrees)'),
  'liszt-consolation-3': rcm('L10', 'Liszt, Consolations, S 172: Consolation No. 3', 'Henle HN 465 level 5 (→ 7)'),
  'brahms-118-2': rcm('ARCT', 'Brahms, Intermezzo in A Major, op. 118, no. 2', 'Henle HN 1377 level 6 (→ 8, agrees)'),
  // Debussy, Joplin, Grieg, Scriabin, Bartók
  'debussy-arabesque-1': rcm('L10', 'Debussy, Deux arabesques: Arabesque No. 1', 'Henle HN 380 level 4 for the pair (→ 6)'),
  'debussy-clair-de-lune': trinity(8, 'Debussy, Clair de lune (3rd movt from Suite bergamasque)', 'RCM 2022 Level 10 (→ 8, agrees); Henle HN 391 level 5 (→ 7)'),
  'joplin-maple-leaf': abrsm(8, 'C2 (Maple Leaf Rag)', 'Henle HN 1728 level 4 (→ 6)'),
  'joplin-entertainer': henle(4, 'medium', 1727, 'The-Entertainer', 'Joplin, The Entertainer'),
  'grieg-54-3': henle(6, 'medium', 681, 'Lyric-Pieces-Volume-V-op.-54', 'Grieg, March of the Dwarfs op. 54,3'),
  'scriabin-2-1': henle(4, 'medium', 1594, 'Etude-c-sharp-minor-op.-2-no.-1', 'Scriabin, Etude c-sharp minor op. 2 no. 1'),
  'bartok-romanian-dance-2': henle(2, 'easy', 1402, 'Romanian-Folk-Dances', 'Bartók, Sash Dance BB 68,2'),
  // Research pass 2026-12-13 (REPERTOIRE-GAPS-2026-12-13 §1): ABRSM 2025–26 rows for library pieces that were hints,
  // read off the same specification (ABRSM_URL), each row matched to the library record's own work and number
  'beyer-101-39': again({ ...abrsm(0, 'B1 (Melody in G, No. 39 from École préliminaire, Op. 101)'), ref: 'ABRSM Piano 2025 & 2026 Initial Grade B1 (Melody in G, No. 39 from École préliminaire, Op. 101)', given: 'Initial Grade B1' }),
  'kohler-190-27': again(abrsm(1, 'A2 (Melody in F, Op. 190 No. 27)', 'RCM 2022 Level 2 (→ 1, agrees)')),
  'gurlitt-117-15': again(abrsm(1, 'A7 (The Chase/The Hunt, No. 15 from First Lessons, Op. 117)')),
  'schumann-68-08': again(abrsm(3, 'A14 (Wilder Reiter, No. 8 from Album für die Jugend, Op. 68)', 'RCM 2022 Level 4 (→ 3, agrees)')),
  'heller-47-15': again(abrsm(5, 'B8 (Study in E minor, Op. 47 No. 15)')),
  'czerny-139-51': rcm('L6', 'Czerny, Etude in A flat Major, op. 139, no. 51'),
  // Research pass 2026-12-13, PDMX fill (REPERTOIRE-GAPS-2026-12-13 §5c): ABRSM 2025–26 rows, each matched to the record's own work
  'beethoven-sonatina-g-anh5-1-i': again(abrsm(2, 'A2 (attrib. Beethoven, Moderato, 1st movt from Sonatina in G, Anh. 5 No. 1)')),
  'beethoven-sonatina-f-anh5-2-i': again(abrsm(4, 'A5 (Beethoven, Allegro assai, 1st movt from Sonatina in F, Anh. 5 No. 2)')),
  'mendelssohn-19-1': again(abrsm(7, 'B11 (Mendelssohn, Song without Words, Op. 19 No. 1)')),
  'bach-french-suite-3-gigue': again(abrsm(7, 'A5 (J. S. Bach, Gigue, 7th movt from French Suite No. 3 in B minor, BWV 814)')),
  'mozart-331-iii-alla-turca': again(abrsm(8, 'A1 (Mozart, Alla Turca, 3rd movt from Sonata in A, K. 331)')),
  // Research pass 2026-12-19, PDMX fill for Levels 1-2 (scripts/pdmx/rows.py, scripts/mutopia/manifest_round12.py): each row read off the board's own list, matched to the record's own work and number
  'beethoven-107-3-ukrainian-folk-song': { ...trinity(1, 'item 4 (Beethoven, Russian Folk Song, no. 3 from 10 National Airs with Variations, op. 107)', 'RCM 2022 Level 1 (Ukrainian Folk Song, op. 107, no. 3 [theme]) → 1, agrees'), checked: '2026-12-19' },
  'mozart-minuet-d-k7': { ...abrsm(2, 'A11 (Mozart, Minuet in D, K. 7)', 'RCM 2022 Level 3 (Minuet in D Major, K 7) → 2, agrees'), checked: '2026-12-19' },
  'handel-gavotte-g-hwv491': { ...rcm('L3', 'Handel, Gavotte in G Major, HWV 491'), checked: '2026-12-19' },
  // Research pass 2026-12-13, label conflicts (REPERTOIRE-GAPS-2026-12-13 §8): the checked board listing replaces an unchecked hint
  'clementi-36-2-i': again(trinity(4, 'Clementi, Allegretto (1st movt from Sonatina in G, op. 36 no. 2)')),
  'bach-little-prelude-bwv934': again(rcm('L6', 'Bach, Little Prelude in C Minor, BWV 934')),
  'bach-little-prelude-bwv941': again(rcm('L6', 'Bach, Little Prelude in E Minor, BWV 941')),
  'bach-little-prelude-bwv927': again(rcm('L7', 'Bach, Little Prelude in F Major, BWV 927')),
  'bach-little-prelude-bwv933': again(rcm('L7', 'Bach, Little Prelude in C Major, BWV 933')),
  'bach-little-prelude-bwv935': again(rcm('L7', 'Bach, Little Prelude in D Minor, BWV 935')),
  'bach-little-prelude-bwv942': again(rcm('L7', 'Bach, Little Prelude in A Minor, BWV 942')),
};

/** A library item's label: the checked one when it exists, else the record's hint level. */
export function labelOf(item: { id: string; level: number; levelSource?: LevelSource }): { level: number; verified: boolean; source: LevelSource['kind'] } {
  const v = VERIFIED_LABELS[item.id];
  if (v) return { level: v.level, verified: v.kind !== 'hint', source: v.kind };
  if (item.levelSource && item.levelSource.kind !== 'hint') return { level: item.level, verified: true, source: item.levelSource.kind };
  return { level: item.level, verified: false, source: 'hint' };
}
