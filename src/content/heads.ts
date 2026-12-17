// Heads: one uniform tune schema (docs/AUDIT-DEPTH-3.md §3; owner decisions 2026-11-14 and 2026-12-14).
//
// A STANDARD is a chord chart: form + changes + style (feel) + tempo (`licence.kind` is 'chart-only'); the app stores the
// changes of standard practice, which are not protected. It carries a melody only when it is verified US public domain
// (first published no later than pdCutoff(), src/engine/copyright.ts), from the period sheet, the freedjazz sheet agreeing
// (SPEC-STANDARDS-LIBRARY 14.8, owner 2026-12-15); no such head has been added yet.
// The melody field exists only for tunes that may carry one, and only with a source (tests/melodySources.test.ts):
//   · 'pd-worldwide' / 'pd-folk': public domain in the US, published 1930 or earlier, with the print or library file it
//     was checked against (a folk song, a spiritual, Foster, a traditional tune; src/content/folkHeads.ts builds the
//     folk ones from the songbook);
//   · a user's upload (never stored here).
// The melody drills (harmonise a melody, the tune ladder, solo piano, chord-melody, embellish, reharm) run on the tunes
// with a melody; the standards serve comping, the lines stages, improvisation and solo piano without a melody.
//
// Melody text: bars split by "|", notes split by spaces. A note is <letter><accidental?><octave>[:<beats>]
// (C4 = middle C, 1 beat by default), "r[:beats]" is a rest, "-[:beats]" holds the note before (a tie, also across a
// bar line). Every bar adds up to 4 beats (tests check it). Chords: the chart syntax of src/engine/charts.ts.

import { folkHead } from './folkHeads';
import { STANDARD_ENTRIES } from './standards';

export type HeadForm = 'AABA' | 'ABAC' | 'blues' | 'minor' | 'ballad' | 'song';

export type HeadLicence =
  | { kind: 'pd-worldwide'; composers: { name: string; died: number }[]; published: number; source: string }
  /** A folk song, spiritual or traditional tune of the songbook: public domain in the US, printed by `published` (<= 1930). */
  | { kind: 'pd-folk'; credit: string; published: number; source: string }
  /**
   * A standard that is verified US public domain (first published <= pdCutoff(), src/engine/copyright.ts): its melody is the period
   * sheet's, transcribed note for note, the freedjazz.org lead sheet agreeing (SPEC-STANDARDS-LIBRARY 14.8). The verification line
   * (notice, both sources, date) is on the standards record's `melody` link; `source` here names the sheet.
   */
  | { kind: 'pd-us'; composers: { name: string; died: number }[]; published: number; source: string }
  /** A standard: the changes only. Never a melody. */
  | {
      kind: 'chart-only';
      /** why there is no melody */
      basis: string;
      /** For a standard on the public-domain list: who wrote it and when it was published (the rights record; no melody is served). */
      pd?: { composers: { name: string; died: number }[]; published: number; source: string };
    };

export interface Head {
  id: string;
  title: { en: string; he: string };
  form: HeadForm;
  /** The form's sections in order (label, bars). */
  sections: { label: string; bars: number }[];
  /** The lead-sheet key (the tonic; a minor tune by its minor tonic). */
  home: { key: number; minor?: boolean };
  /** Chart tempo (♩). */
  bpm: number;
  feel: 'swing' | 'ballad';
  /** One chorus of changes, one entry per bar ("|" between bars). */
  chords: string;
  /** One chorus of melody. Only a tune with a source (licence.kind pd-*); a standard (chart-only) never has one. */
  melody?: string;
  licence: HeadLicence;
}

const A8 = (l: string) => ({ label: l, bars: 8 });

/** The chart of a standards record (its sections in `order`): a PD standard's head reads its chords from the record, never a second copy. */
const recordChart = (id: string): string => {
  const r = STANDARD_ENTRIES.find((e) => e.id === id);
  if (!r || !('sections' in r)) throw new Error(`no standards record ${id}`);
  const secs = new Map(r.sections.map((x) => [x.label, x.text]));
  return r.order.map((l) => secs.get(l) ?? '').join(' | ');
};

// ───────────────────────────── folk tunes with a melody (slots 0–4) ─────────────────────────────
// Built from the songbook (folkHeads.ts). Each takes the character of the app melody whose slot it holds (a swing 8-bar
// tune, a swing 16-bar tune, a longer swing tune, a minor tune, a ballad), so every stored item id keeps its kind of tune.
const FOLK_FIRST: Head[] = [
  folkHead({ id: 'yankee', published: 1800, source: 'songbook yankee (library); Yankee Doodle, 18th-century tune, in print by 1800', bpm: 108, form: 'song', sections: [A8('A')] }),
  folkHead({ id: 'jingle', published: 1857, source: 'songbook jingle (library); Pierpont, One Horse Open Sleigh, 1857', bpm: 116, form: 'song', sections: [A8('A'), A8('B')] }),
  folkHead({ id: 'deck-halls', published: 1800, source: 'songbook deck-halls (library); Welsh air Nos Galan, in print by 1800', bpm: 120, form: 'song', sections: [A8('A'), A8('B')] }),
  folkHead({ id: 'korobeiniki', title: { en: 'Korobeiniki', he: 'קורובייניקי' }, published: 1861, source: 'songbook korobeiniki (library); Russian folk song, 1861', bpm: 112, form: 'song', sections: [A8('A')] }),
  folkHead({ id: 'swing-low', published: 1900, source: 'songbook swing-low (library); spiritual, in print by 1900 (Fisk Jubilee Singers collections, 1870s)', bpm: 66, feel: 'ballad', form: 'song', sections: [A8('A'), A8('B')] }),
];

// ───────────────────────────── chord charts (no melody) ─────────────────────────────
// 2026-12-14 owner decision, amended 2026-12-15: a standard is form + changes + style + tempo, with a melody only when it is
// verified US public domain (14.8). The five heads the app wrote are chord charts of a standard form; the jazz-age standards
// of the public-domain list (1917–1929) carry their changes only until verified. Chords are not protected; a melody is
// never approximated or composed.

const CHART_BASIS = 'A standard: the changes of standard practice; a standard carries a melody only when it is verified US public domain (SPEC-STANDARDS-LIBRARY 14.8), from the period sheet, the freedjazz sheet agreeing; chords only otherwise';
const PD_SRC = 'docs/research/STANDARDS_LEGAL.md §2.1 (Tier 1A); changes only until its melody is verified per SPEC-STANDARDS-LIBRARY 14.8';
const chartOnly = (pd?: { composers: { name: string; died: number }[]; published: number; source: string }): HeadLicence => ({ kind: 'chart-only', basis: CHART_BASIS, ...(pd ? { pd } : {}) });

// AABA, 32 bars, F major, medium swing.
const CORNER_BENCH: Head = {
  id: 'corner-bench',
  title: { en: 'AABA chart in F', he: 'טופס AABA בפה' },
  form: 'AABA',
  sections: [A8('A'), A8('A'), A8('B'), A8('A')],
  home: { key: 5 },
  bpm: 132,
  feel: 'swing',
  chords: [
    'Fmaj7 | D7 | Gm7 | C7 | Am7 D7 | Gm7 C7 | Fmaj7 D7 | Gm7 C7',
    'Fmaj7 | D7 | Gm7 | C7 | Am7 D7 | Gm7 C7 | Fmaj7 | Cm7 F7',
    'Bbmaj7 | Bbm7 Eb7 | Am7 | D7 | Gm7 | C7 | Am7 D7 | Gm7 C7',
    'Fmaj7 | D7 | Gm7 | C7 | Am7 D7 | Gm7 C7 | Fmaj7 | Gm7 C7',
  ].join(' | '),
  licence: chartOnly(),
};

// ABAC, 32 bars, G major, medium swing.
const LONG_WAY: Head = {
  id: 'long-way-round',
  title: { en: 'ABAC chart in G', he: 'טופס ABAC בסול' },
  form: 'ABAC',
  sections: [A8('A'), A8('B'), A8('A'), A8('C')],
  home: { key: 7 },
  bpm: 144,
  feel: 'swing',
  chords: [
    'Gmaj7 | E7 | Am7 | D7 | Bm7 | E7 | Am7 | D7',
    'Gmaj7 | G7 | Cmaj7 | Cm7 F7 | Bm7 | E7 | A7 | Am7 D7',
    'Gmaj7 | E7 | Am7 | D7 | Bm7 | E7 | Am7 | D7',
    'Cmaj7 | C#dim7 | Bm7 | E7 | Am7 | D7 | Gmaj7 | Am7 D7',
  ].join(' | '),
  licence: chartOnly(),
};

// The jazz blues, 12 bars, F: quick change, ii–V into IV, a diminished passing chord, I–VI–ii–V turnaround
// (docs/RESEARCH-BLUES-FORMS-2026-12-14.md, row 3).
const BACK_PORCH: Head = {
  id: 'back-porch',
  title: { en: 'Jazz blues in F', he: 'בלוז ג׳אז בפה' },
  form: 'blues',
  sections: [{ label: 'Blues', bars: 12 }],
  home: { key: 5 },
  bpm: 126,
  feel: 'swing',
  chords: 'F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7',
  licence: chartOnly(),
};

// A minor tune form, 16 bars (A B), C minor.
const NIGHT_FERRY: Head = {
  id: 'night-ferry',
  title: { en: '16-bar minor chart in C', he: 'טופס מינורי של 16 תיבות בדו' },
  form: 'minor',
  sections: [A8('A'), A8('B')],
  home: { key: 0, minor: true },
  bpm: 120,
  feel: 'swing',
  chords: 'Cm7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Dm7b5 | G7 | Cm7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Dm7b5 G7 | Cm7 | Dm7b5 G7',
  licence: chartOnly(),
};

// A ballad form, 16 bars, E♭ major, two chords a bar.
const QUIET_HOURS: Head = {
  id: 'quiet-hours',
  title: { en: 'Ballad chart in E♭', he: 'טופס בלדה במי במול' },
  form: 'ballad',
  sections: [A8('A'), A8('B')],
  home: { key: 3 },
  bpm: 66,
  feel: 'ballad',
  chords: 'Ebmaj7 Cm7 | Fm7 Bb7 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 Eb7 | Abmaj7 Db7 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 Cm7 | Fm7 Bb7 | Bbm7 Eb7 | Abmaj7 Abm6 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 | Fm7 Bb7',
  licence: chartOnly(),
};

// ───────────────────────────── standards of the public-domain list: changes only ─────────────────────────────

const INDIANA: Head = {
  id: 'indiana',
  title: { en: 'Back Home Again in Indiana', he: 'Back Home Again in Indiana' },
  form: 'ABAC',
  sections: [A8('A'), A8('B'), A8('A'), A8('C')],
  home: { key: 5 },
  bpm: 160,
  feel: 'swing',
  chords: 'F6 | F6 | D7 | D7 | G7 | G7 | C7 | C7 | F6 | F6 | D7 | D7 | G7 | G7 | Gm7 | C7 | F6 | F6 | D7 | D7 | G7 | G7 | C7 | C7 | F6 | F6 | Bb6 | Bbm6 | F6 | D7 | Gm7 C7 | F6',
  licence: chartOnly({ composers: [{ name: 'James F. Hanley', died: 1942 }, { name: 'Ballard MacDonald', died: 1935 }], published: 1917, source: PD_SRC }),
};

const LOVE_ME_OR_LEAVE_ME: Head = {
  id: 'love-me-or-leave-me',
  title: { en: 'Love Me or Leave Me', he: 'Love Me or Leave Me' },
  form: 'AABA',
  sections: [A8('A'), A8('A'), A8('B'), A8('A')],
  home: { key: 2, minor: true },
  bpm: 140,
  feel: 'swing',
  chords: 'Dm | Dm(maj7) | Dm7 | Dm6 | Gm6 | A7 | Dm | A7 | Dm | Dm(maj7) | Dm7 | Dm6 | Gm6 | A7 | Dm | Dm | Fmaj7 | Dm7 | Gm7 | C7 | Fmaj7 | Dm7 | Gm7 | A7 | Dm | Dm(maj7) | Dm7 | Dm6 | Gm6 | A7 | Dm | Dm',
  licence: chartOnly({ composers: [{ name: 'Walter Donaldson', died: 1947 }, { name: 'Gus Kahn', died: 1941 }], published: 1928, source: PD_SRC }),
};

const MEAN_TO_ME: Head = {
  id: 'mean-to-me',
  title: { en: 'Mean to Me', he: 'Mean to Me' },
  form: 'AABA',
  sections: [A8('A'), A8('A'), A8('B'), A8('A')],
  home: { key: 5 },
  bpm: 120,
  feel: 'swing',
  chords: 'Fmaj7 Dm7 | Gm7 C7 | Fmaj7 Dm7 | Gm7 C7 | Fmaj7 F7 | Bbmaj7 Bbm6 | Am7 D7 | Gm7 C7 | Fmaj7 Dm7 | Gm7 C7 | Fmaj7 Dm7 | Gm7 C7 | Fmaj7 F7 | Bbmaj7 Bbm6 | Gm7 C7 | Fmaj7 | Cm7 | F7 | Bbmaj7 | Bbmaj7 | Dm7 | G7 | Gm7 | C7 | Fmaj7 Dm7 | Gm7 C7 | Fmaj7 Dm7 | Gm7 C7 | Fmaj7 F7 | Bbmaj7 Bbm6 | Gm7 C7 | Fmaj7',
  licence: chartOnly({ composers: [{ name: 'Fred E. Ahlert', died: 1953 }, { name: 'Roy Turk', died: 1934 }], published: 1929, source: PD_SRC }),
};

const MY_BLUE_HEAVEN: Head = {
  id: 'my-blue-heaven',
  title: { en: 'My Blue Heaven', he: 'My Blue Heaven' },
  form: 'AABA',
  sections: [A8('A'), A8('A'), A8('B'), A8('A')],
  home: { key: 3 },
  bpm: 132,
  feel: 'swing',
  chords: 'Eb6 | Eb6 | Eb6 | Bbm7 Eb7 | Abmaj7 | Abm6 | Eb6 | Fm7 Bb7 | Eb6 | Eb6 | Eb6 | Bbm7 Eb7 | Abmaj7 | Abm6 | Eb6 | Eb6 | Gm7 | C7 | Fm7 | Bb7 | Gm7 | C7 | Fm7 | Bb7 | Eb6 | Eb6 | Eb6 | Bbm7 Eb7 | Abmaj7 | Abm6 | Fm7 Bb7 | Eb6',
  licence: chartOnly({ composers: [{ name: 'Walter Donaldson', died: 1947 }, { name: 'George Whiting', died: 1943 }], published: 1927, source: PD_SRC }),
};

// ───────────────────────────── public domain worldwide, checked note for note (2026-11-16) ─────────────────────────────
// 19th-century songs; the composers died well over 70 years ago. Each melody was read bar by bar from a Mutopia Project
// LilyPond file whose licence line is "Public Domain" (\relative pitches resolved by hand; only the vocal line is used,
// nothing of the layout); the URL is in `source`. Our own engraving and our own jazz chart. One change for a looping
// chorus: the song's pickup is written at the end of the last bar (in place of the closing rest, or the last beat of
// the final note), the way the next verse comes in.

// Hard Times Come Again No More (Foster, 1854): verse 8 bars + refrain 8 bars, E♭ major; pickup E♭ F.
const HARD_TIMES: Head = {
  id: 'hard-times',
  title: { en: 'Hard Times Come Again No More', he: 'Hard Times Come Again No More' },
  form: 'song',
  sections: [A8('Verse'), A8('Refrain')],
  home: { key: 3 },
  bpm: 72,
  feel: 'ballad',
  chords: 'Eb6 | Fm7 Bb7 | Eb6 Bb7 | Eb6 Bb7 | Eb6 | Fm7 Bb7 | Eb6 Bb7 | Eb6 Bb7 | Eb6 | Abmaj7 Eb6 | Eb6 Cm7 | F7 Bb7 | Eb6 | Fm7 Bb7 | Eb6 Bb7 | Eb6',
  melody: [
    'G4 G4:0.5 G4:0.5 G4:0.5 Bb4 G4:0.5 | F4:0.5 Eb4:0.5 Eb4:0.5 F4:0.5 G4 C5:0.75 Bb4:0.25 | Bb4 G4 G4:0.5 Eb4:0.5 F4:0.75 F4:0.25 | Eb4:2 r Eb4:0.5 F4:0.5',
    'G4 G4:0.5 G4:0.5 G4:0.5 Bb4 G4:0.5 | F4:0.5 Eb4:0.5 Eb4:0.5 F4:0.5 G4 C5 | Bb4 G4 G4:0.5 Eb4:0.5 F4:0.75 F4:0.25 | Eb4:2 r G4:0.5 Ab4:0.5',
    'Bb4 r:0.5 Bb4:0.5 Bb4 A4:0.5 Bb4:0.5 | C5:2 Bb4 r | Eb5 Bb4 C5 Bb4 | G4:0.5 G4:0.5 F4:0.75 Eb4:0.25 F4 Eb4:0.5 F4:0.5',
    'G4 G4:0.5 G4:0.5 G4:0.5 Bb4 G4:0.5 | F4:0.75 Eb4:0.25 Eb4:0.5 F4:0.5 G4 C5 | Bb4 G4 G4:0.5 Eb4:0.5 F4:0.75 F4:0.25 | Eb4:3 Eb4:0.5 F4:0.5',
  ].join(' | '),
  licence: {
    kind: 'pd-worldwide',
    composers: [{ name: 'Stephen Collins Foster', died: 1864 }],
    published: 1854,
    source: 'https://www.mutopiaproject.org/ftp/FosterSC/hardtimes/hardtimes.ly — Public Domain licence line (Horace Waters edition); checked bar by bar 2026-11-16',
  },
};

// There's Music in the Air (Root, 1857): 16 bars, A♭ major; pickup E♭.
const MUSIC_IN_THE_AIR: Head = {
  id: 'music-in-the-air',
  title: { en: "There's Music in the Air", he: "There's Music in the Air" },
  form: 'song',
  sections: [A8('A'), A8('B')],
  home: { key: 8 },
  bpm: 112,
  feel: 'swing',
  chords: 'Ab6 | Dbmaj7 Ab6 | Bbm7 Eb7 | Ab6 | Ab6 | Dbmaj7 Ab6 | Bbm7 Eb7 | Ab6 | Dbmaj7 | Ab6 | Bbm7 Eb7 | Ab6 Ab7 | Dbmaj7 | Ab6 F7 | Bbm7 Eb7 | Ab6',
  melody: [
    'C5 C5 C5 C5 | Db5:2 C5:2 | Bb4:0.5 Bb4:0.5 Bb4:0.5 Bb4:0.5 C5 Bb4 | Ab4:3 Eb4',
    'C5 C5 C5 C5 | Db5:2 C5:2 | Bb4:0.5 Bb4:0.5 Bb4:0.5 Bb4:0.5 C5 Bb4 | Ab4:3 r',
    'F4 Ab4 Db5 F4 | Eb4 Ab4 C5:2 | C5 Bb4 G4 Eb4 | Bb4 Ab4 Eb4:2',
    'F4 Ab4 Db5 F4 | Eb4 Ab4 C5 C5:0.5 C5:0.5 | C5 Bb4 G4 Eb4 | Ab4:3 Eb4',
  ].join(' | '),
  licence: {
    kind: 'pd-worldwide',
    composers: [{ name: 'George Frederick Root', died: 1895 }],
    published: 1857,
    source: 'https://www.mutopiaproject.org/ftp/RootGF/musicinair/musicinair.ly — Public Domain licence line (Boston: Russell and Richardson, 1857); checked bar by bar 2026-11-16',
  },
};


// ───────────────────────────── US public-domain standards with a melody (SPEC-STANDARDS-LIBRARY 14.8) ─────────────────────────────
// First published 1930, so public domain in the US from 2026-01-01 (pdCutoff). The melody is the period sheet's refrain, pitch and
// rhythm as printed, the freedjazz.org lead sheet agreeing bar by bar; the verification line is on the standards record. Never composed.
// Two notes on the text: a tie is written as a hold ("-"), a triplet 8th-pair as 0.6666667 beats (three add to 2 beats within the
// bar test's tolerance), and the pickup that the sheet prints before the refrain is written at the end of the last bar, where the
// first ending prints it and where a looping chorus needs it.

const WITCL: Head = {
  id: 'what-is-this-thing-called-love',
  title: { en: 'What Is This Thing Called Love?', he: 'What Is This Thing Called Love?' },
  form: 'AABA',
  sections: [A8('A1'), A8('A2'), A8('B'), A8('A3')],
  home: { key: 0 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('what-is-this-thing-called-love'),
  melody: 'Bb4 G4 G4:2 | -:2 Bb4:2 | Ab4:4 | r:3 Ab4 | Ab4:0.5 G4 G4:0.5 -:2 | -:2 D#4:2 | E4:4 | r:3 Bb4 | Bb4 G4 G4:2 | -:1 Bb4 Bb4:1.5 A4:0.5 | Ab4:4 | r:3 Ab4 | Ab4:0.5 G4 G4:0.5 -:2 | -:1 Eb4 Eb4:0.5 Eb4:1.5 | C4:4 | r:3 Eb5 | Eb5 C5 C5:2 | -:1 Eb5 Eb5:0.6666667 F5:0.6666667 Eb5:0.6666667 | D5:4 | r:3 D5 | C5 Ab4 Ab4:2 | -:1 C5 C5:0.6666667 Bb4:0.6666667 Ab4:0.6666667 | G4:4 | r:1 Bb4 Bb4 Bb4 | Bb4 G4 G4:2 | -:1 Bb4 Bb4:0.5 C5 Bb4:0.5 | Ab4:4 | r:3 Ab4 | Ab4 G4 G4:2 | -:2 Eb5:2 | C5:4 | r:3 Bb4',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Cole Porter', died: 1964 }],
    published: 1930,
    source: 'archive.org what-is-this-thing-called-love-sheet-music-1929 (Harms, notice MCMXXX), refrain pp. 4-5; freedjazz.org lead sheet agreeing; checked bar by bar 2026-12-16',
  },
};

const I_GOT_RHYTHM: Head = {
  id: 'i-got-rhythm-1930',
  title: { en: 'I Got Rhythm', he: 'I Got Rhythm' },
  form: 'AABA',
  sections: [A8('A1'), A8('A2'), A8('B'), { label: 'A3', bars: 10 }],
  home: { key: 10 },
  bpm: 160,
  feel: 'swing',
  chords: recordChart('i-got-rhythm-1930'),
  melody: 'r:1 F4 -:0.5 G4:1.5 | Bb4:1.5 C5:0.5 -:2 | r:1 C5 -:0.5 Bb4:1.5 | G4:1.5 F4:0.5 -:2 | r:1 F4 -:0.5 G4:1.5 | Bb4:1.5 C5:0.5 -:0.5 Eb5 C5:0.5 | D5 D5 C5:0.5 D5:0.5 C5 | Bb4:3 r:1 | r:1 F4 -:0.5 G4:1.5 | Bb4:1.5 C5:0.5 -:2 | r:1 C5 -:0.5 Bb4:1.5 | G4:1.5 F4:0.5 -:2 | r:1 F4 -:0.5 G4:1.5 | Bb4:1.5 C5:0.5 -:0.5 Eb5 C5:0.5 | D5 D5 C5:0.5 D5:0.5 C5 | Bb4:4 | r:1 D5 -:0.5 D5:1.5 | D5:1.5 E5:0.5 -:2 | r:1 D5 -:0.5 D5:1.5 | D5:1.5 G4:0.5 -:2 | r:1 C5 -:0.5 C5:1.5 | C5:1.5 D5:0.5 -:2 | r:1 C5 -:0.5 C5:1.5 | C5:4 | r:1 F4 -:0.5 G4:1.5 | Bb4:1.5 C5:0.5 -:2 | r:1 C5 -:0.5 Bb4:1.5 | G4:1.5 F4:0.5 -:2 | r:1 F4 -:0.5 G4:1.5 | Bb4:1.5 C5:0.5 -:0.5 Eb5 C5:0.5 | D5 D5 C5:0.5 D5:0.5 Eb5 | F5:3 Eb5:0.5 B4:0.5 | D5 D5 C5:0.5 D5:0.5 C5 | Bb4:4',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'George Gershwin', died: 1937 }],
    published: 1930,
    source: 'archive.org i-got-rhythm-1930-sheet-music (New World Music Corp., notice MCMXXX), refrain pp. 4-5, 34 bars as printed; freedjazz.org lead sheet agreeing; checked bar by bar 2026-12-16',
  },
};


const DINAH: Head = {
  id: 'dinah',
  title: { en: 'Dinah', he: 'Dinah' },
  form: 'AABA',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A3', bars: 8 }],
  home: { key: 7 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('dinah'),
  melody: 'D4:2 G4:2 | - D4:0.5 E4:0.5 G4:0.5 A4:0.5 B4 | D5:0.5 B4:1.5 -:2 | - G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:0.5 B4:0.5 | D5:0.5 B4:1.5 -:2 | - A4:0.5 B4:0.5 D5:0.5 B4:0.5 A4 | G4:0.5 E4:1.5 -:2 | E4:0.5 D4:0.5 D4:0.5 D4:0.5 -:2 | D4:2 G4:2 | - D4:0.5 E4:0.5 G4:0.5 A4:0.5 B4 | D5:0.5 B4:1.5 -:2 | - G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:0.5 B4:0.5 | D5:0.5 B4:1.5 -:2 | - A4:0.5 B4:0.5 D5:0.5 B4:0.5 A4:0.5 B4:0.5 | G4:4 | - r r:2 | B4:0.5 G4 B4:0.5 -:2 | B4:0.5 G4 B4:0.5 -:2 | B4:0.5 G4 B4:0.5 -:2 | - B4 D5 C5 | B4:0.5 G4 B4:0.5 -:2 | B4:0.5 G4 G4:0.5 -:0.5 A4:0.5 B4 | A4:4 | -:3 r | D4:2 G4:2 | - D4:0.5 E4:0.5 G4:0.5 A4:0.5 B4 | D5:0.5 B4:1.5 -:2 | - G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:0.5 B4:0.5 | D5:0.5 B4:1.5 -:2 | - A4:0.5 B4:0.5 D5:0.5 B4:0.5 A4:0.5 B4:0.5 | G4:4 | - r r:2',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Harry Akst', died: 1963 }],
    published: 1925,
    source: 'freedjazz.org lead sheet dinah.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1925; checked 2026-12-17',
  },
};

const ROSE_ROOM: Head = {
  id: 'rose-room',
  title: { en: 'Rose Room', he: 'Rose Room' },
  form: 'ABAC',
  sections: [{ label: 'A1', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'C', bars: 8 }],
  home: { key: 8 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('rose-room'),
  melody: 'F4:2 C5:2 | r:0.5 Eb4:0.5 F4:0.5 F#4:0.5 G4:0.5 C5 G4:0.5 | Bb4:4 | Ab4:4 | Ab4:4 | r:0.5 Ab4:0.5 Bb4:0.5 B4:0.5 C5:0.5 F5 C5:0.5 | Eb5:4 | Db5:4 | Db5:4 | - Ab4:0.5 Bb4:0.5 Db5:0.5 Ab4 Bb4:0.5 | C5:4 | Eb4:4 | D4:2 D4:2 | - F4:0.5 G4:0.5 Ab4:0.5 Bb4:0.5 C5 | Bb4:4 | - Eb4 Eb4 E4 | F4:2 C5:2 | r:0.5 Eb4:0.5 F4:0.5 F#4:0.5 G4:0.5 C5 G4:0.5 | Bb4:4 | Ab4:4 | Ab4:4 | r:0.5 Ab4:0.5 Bb4:0.5 B4:0.5 C5:0.5 F5 C5:0.5 | Eb5:4 | Db5:4 | Db5:2 Db5:2 | - Ab4:0.5 Bb4:0.5 Db5:0.5 Ab4 Bb4:0.5 | C5:4 | Eb5 Eb4 Eb4 E4 | F4:2 C5:2 | r:0.5 Eb4:0.5 F4:0.5 F#4:0.5 G4:0.5 Eb5 C5:0.5 | Ab4:4 | - Eb4 Eb4 E4',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Art Hickman', died: 1930 }],
    published: 1917,
    source: 'freedjazz.org lead sheet rose-room.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1917; checked 2026-12-17',
  },
};

const SOFTLY_AS_IN_A_MORNING_SUNRISE: Head = {
  id: 'softly-as-in-a-morning-sunrise',
  title: { en: 'Softly, as in a Morning Sunrise', he: 'Softly, as in a Morning Sunrise' },
  form: 'AABA',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A3', bars: 8 }],
  home: { key: 7 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('softly-as-in-a-morning-sunrise'),
  melody: 'E5:2 B4:2 | r:0.5 A4:0.5 B4:0.5 A4:0.5 B4 A4 | E5:2 G4:2 | r:0.5 F#4:0.5 G4:0.5 F#4:0.5 G4 F#4 | B4:2 E4:2 | r:0.5 B4:0.5 C5:0.5 B4:0.5 G4 F#4 | E4:4 | B4:4 | E5:2 B4:2 | r:0.5 A4:0.5 B4:0.5 A4:0.5 B4 A4 | E5:2 G4:2 | r:0.5 F#4:0.5 G4:0.5 F#4:0.5 G4 F#4 | B4:2 E4:2 | r:0.5 B4:0.5 C5:0.5 B4:0.5 G4 F#4 | E4:4 | -:0.6666667 F#4:0.6666667 G4:0.6666667 A4:0.6666667 B4:0.6666667 C5:0.6666667 | D5:2 G4:2 | r:0.5 D5:0.5 E5:0.5 D5:0.5 E5 D5 | D5:2 G#4:2 | -:0.6666667 G#4:0.6666667 A4:0.6666667 B4:0.6666667 C5:0.6666667 D5:0.6666667 | E5:2 A4:2 | r:0.5 E5:0.5 F#5:0.5 E5:0.5 F#5 E5 | F#5:3 F#5 | A5 A5 G5 F#5 | E5:2 B4:2 | r:0.5 A4:0.5 B4:0.5 A4:0.5 B4 A4 | E5:2 G4:2 | r:0.5 F#4:0.5 G4:0.5 F#4:0.5 G4 F#4 | B4:2 E4:2 | r:0.5 B4:0.5 C5:0.5 B4:0.5 G5 F#5 | E5:4 | - r r:2',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Sigmund Romberg', died: 1951 }],
    published: 1928,
    source: 'freedjazz.org lead sheet softly-as-in-a-morning-sunrise.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1928; checked 2026-12-17',
  },
};

const THE_MAN_I_LOVE: Head = {
  id: 'the-man-i-love',
  title: { en: 'The Man I Love', he: 'The Man I Love' },
  form: 'AABA',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A3', bars: 8 }],
  home: { key: 3 },
  bpm: 66,
  feel: 'ballad',
  chords: recordChart('the-man-i-love'),
  melody: 'r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5 | r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5:2 | r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5 | r:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 C5:2 | r:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 Cb5 | r:0.5 G4:0.5 Ab4:0.5 G4:0.5 Bb4 Ab4 | G4:2 G4:2 | G4:4 | r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5 | r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5:2 | r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5 | r:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 C5:2 | r:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 Cb5 | r:0.5 G4:0.5 Ab4:0.5 G4:0.5 Bb4 G4 | Eb4:2 Eb4:2 | Eb4:2 - r | Eb4:0.5 F4:0.5 G4:0.5 F#4:0.5 G4 Eb5 | Eb5 D5 Bb4 B4 | D5 C5 G4 A4 | B4:4 | Eb4:0.5 F4:0.5 G4:0.5 F#4:0.5 G4 Eb5 | Eb5 D5 Bb4 B4 | D5 C5 Bb4 Ab4 | G4 F4 G4 Ab4 | r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5 | r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5:2 | r:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Db5 | r:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 C5:2 | r:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5 Cb5 | r:0.5 G4:0.5 Ab4:0.5 G4:0.5 Bb4 G4 | Eb4:2 Eb4:2 | Eb4:2 r:2',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'George Gershwin', died: 1937 }],
    published: 1924,
    source: 'freedjazz.org lead sheet the-man-i-love.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1924; checked 2026-12-17',
  },
};

const MORE_THAN_YOU_KNOW: Head = {
  id: 'more-than-you-know',
  title: { en: 'More Than You Know', he: 'More Than You Know' },
  form: 'AABA',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A3', bars: 8 }],
  home: { key: 0 },
  bpm: 66,
  feel: 'ballad',
  chords: recordChart('more-than-you-know'),
  melody: 'A4:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | A4:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | C5 A4 G4 E4 | D4:2 D4:0.6666667 D#4:0.6666667 E4:0.6666667 | E4:2 D4:0.6666667 D#4:0.6666667 E4:0.6666667 | E4:2 D4:0.6666667 D#4:0.6666667 E4:0.6666667 | G4:4 | - r G4:0.6666667 G#4:0.6666667 A4:0.6666667 | A4:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | A4:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | C5 A4 G4 E4 | D4:2 D4:0.6666667 D#4:0.6666667 E4:0.6666667 | G4:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | C5:2 D5:2 | C5:4 | - r B4:0.5 A4:0.5 G4:0.5 F#4:0.5 | A4 G4:0.5 F#4:0.5 E4 G4 | F#4:0.5 E4:0.5 D4:0.5 C4:0.5 E4 D4 | C4 B3:3 | - r D5:0.5 C5:0.5 B4:0.5 A4:0.5 | C5 B4:0.5 A4:0.5 G4 B4 | A4:0.5 G4:0.5 F#4:0.5 E4:0.5 G4 F#4 | E4 D4:2 r | r:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | A4:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | A4:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | C5 A4 G4 E4 | D4:2 D4:0.6666667 D#4:0.6666667 E4:0.6666667 | G4:2 G4:0.6666667 G#4:0.6666667 A4:0.6666667 | D5:2 E5:2 | C5:4 | - r G4:0.6666667 G#4:0.6666667 A4:0.6666667',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Vincent Youmans', died: 1946 }],
    published: 1929,
    source: 'freedjazz.org lead sheet more-than-you-know.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1929; checked 2026-12-17',
  },
};

const AFTER_YOUVE_GONE: Head = {
  id: 'after-youve-gone',
  title: { en: 'After You\'ve Gone', he: 'After You\'ve Gone' },
  form: 'song',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 4 }],
  home: { key: 0 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('after-youve-gone'),
  melody: 'A4:0.5 C5:0.5 D5:0.5 E5:0.5 -:2 | r:0.5 D5:0.5 E5:0.5 D5:0.5 E5:0.5 D5:1.5 | E4:0.5 G4:0.5 A4:0.5 B4:0.5 -:2 | r:0.5 A4:0.5 B4:0.5 A4:0.5 B4:0.5 A4:1.5 | A4:0.5 E5 E5:0.5 -:2 | A4:0.5 D5 D5:0.5 -:2 | r:0.5 G4:0.5 A4:0.5 G4:0.5 B4:0.5 G4:0.5 A4:0.5 G4:0.5 | C5:0.5 E4 G4:0.5 -:2 | A4:0.5 C5:0.5 D5:0.5 E5:0.5 -:2 | r:0.5 D5:0.5 E5:0.5 D5:0.5 E5:0.5 D5:1.5 | E4:0.5 G4:0.5 A4:0.5 B4:0.5 -:2 | r:0.5 A4:0.5 B4:0.5 A4:0.5 B4:0.5 A4:1.5 | F5:2 E5:2 | D5:0.5 G#4:0.5 A4:0.5 E5:0.5 - D5 | r:0.5 D#5:0.5 E5:0.5 C5:0.5 D5:0.5 C#5:0.5 D5:0.5 B4:0.5 | C5:0.5 D#4:0.5 E4:0.5 B4:0.5 - A4 | G4:0.5 A4:0.5 C5:0.5 E5:0.5 -:2 | r:0.5 F4:0.5 G4:0.5 B4:0.5 D5 E5 | E5:0.5 C5:0.5 -:2 E5 | C5:2 -:0.5 r:0.5 r',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Henry Creamer', died: 1930 }, { name: 'Turner Layton', died: 1978 }],
    published: 1918,
    source: 'freedjazz.org lead sheet after-youve-gone.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1918; checked 2026-12-17',
  },
};

const STAR_DUST: Head = {
  id: 'star-dust',
  title: { en: 'Star Dust', he: 'Star Dust' },
  form: 'ABAC',
  sections: [{ label: 'A1', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'C', bars: 8 }],
  home: { key: 0 },
  bpm: 66,
  feel: 'ballad',
  chords: recordChart('star-dust'),
  melody: 'D5 C5 A4 F4 | D4 F4 A4 E5 | E5:4 | D5:0.5 C5:0.5 Ab4:0.5 F4:0.5 D4:1.5 D5:0.5 | C5 G4 C5:2 | B4:0.5 E5:0.5 B4:0.5 G4:0.5 E4:2 | r:0.5 A4:0.5 C5:0.5 A4:0.5 F4:0.5 G4:0.5 E4:0.5 F4:0.5 | D4:2 -:0.5 E4 D4:0.5 | G4 G4 G4:2 | r:0.5 D4 E4:0.5 G4:0.5 D4:0.5 D#4:0.5 G4:0.5 | E4:2 A4:2 | -:3 E5 | E5:0.5 D5:0.5 C5:0.5 A4:0.5 E4 F#4 | B4:0.5 D4:0.5 Db4:0.5 C4:0.5 -:0.5 A4 D4:0.5 | G4 G4 A4:0.5 D5:0.5 D4:0.5 A4:0.5 | G4:3 C5 | D5 C5 A4 F4 | D4 F4 A4 E5 | E5:4 | D5:0.5 C5:0.5 Ab4:0.5 F4:0.5 D4:1.5 D5:0.5 | C5 G4 C5:2 | B4:0.5 E5:0.5 B4:0.5 G4:0.5 E4:2 | r:0.5 A4:0.5 C5:0.5 A4:0.5 F4:0.5 G4:0.5 E4:0.5 F4:0.5 | D4:2 -:0.5 E4 D4:0.5 | G4 Gb4 F4:2 | -:3 C4:0.5 D4:0.5 | E4 G4 C5 E5 | B4:3 C5 | D5:0.5 C5:0.5 A4:0.5 F4:0.5 A4:2 | -:0.5 G4:0.5 A4:0.5 F4:0.5 G4:0.5 E4:0.5 F4:0.5 D4:0.5 | C4:4 | r:2.5 B4:0.5 C5:0.5 C#5:0.5',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Hoagy Carmichael', died: 1981 }],
    published: 1929,
    source: 'freedjazz.org lead sheet stardust.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1929; checked 2026-12-17',
  },
};

const EMBRACEABLE_YOU: Head = {
  id: 'embraceable-you',
  title: { en: 'Embraceable You', he: 'Embraceable You' },
  form: 'ABAC',
  sections: [{ label: 'A1', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'C', bars: 8 }],
  home: { key: 7 },
  bpm: 66,
  feel: 'ballad',
  chords: recordChart('embraceable-you'),
  melody: 'r E4 F#4 G4 | r E4 F#4 G4 | A4:0.5 r:0.5 r:0.5 D4:0.5 D4 D4 | -:4 | r A4 B4 C5 | r A4 B4 C5 | D5:0.5 r:0.5 r:0.5 G4:0.5 G4 G4 | -:4 | B4 G4 A4 G4 | B4 G4 A4 G4 | B4:0.5 r:0.5 r:0.5 F#4:0.5 F#4 F#4 | -:4 | A4 F#4 G4 F#4 | G4 A4 B4 C#5 | D5:0.5 r:0.5 r:0.5 D4:0.5 D4 D4 | -:4 | r E4 F#4 G4 | r E4 F#4 G4 | A4:0.5 r:0.5 r:0.5 D4:0.5 D4 D4 | D4:4 | r A4 B4 C5 | r A4 B4 C5 | D5:0.5 r:0.5 r:0.5 G4:0.5 G4 G4 | G4:4 | r D5 C5 B4 | C5 B4 A4 B4 | r G4:0.5 G4:0.5 G4:0.5 G4:0.5 G4:0.5 G4:0.5 | G4:0.5 G4:0.5 B4:3 | r B4 C5 D5 | Eb5:0.5 r:0.5 r:0.5 G4:0.5 F#4:2 | G4:4 | r:4',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'George Gershwin', died: 1937 }],
    published: 1930,
    source: 'freedjazz.org lead sheet embraceable-you.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1930; checked 2026-12-17',
  },
};

const TEA_FOR_TWO: Head = {
  id: 'tea-for-two',
  title: { en: 'Tea for Two', he: 'Tea for Two' },
  form: 'ABAC',
  sections: [{ label: 'A1', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'C', bars: 8 }],
  home: { key: 8 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('tea-for-two'),
  melody: 'Ab4:1.5 F4:0.5 G4:1.5 F4:0.5 | Ab4:1.5 F4:0.5 G4:1.5 Eb4:0.5 | G4:1.5 Eb4:0.5 F4:1.5 Eb4:0.5 | G4:1.5 Eb4:0.5 F4:1.5 Eb4:0.5 | Ab4:1.5 F4:0.5 G4:1.5 F4:0.5 | Ab4:1.5 F4:0.5 G4:1.5 Eb4:0.5 | C5:4 | - r r:2 | C5 C5:0.5 A4:0.5 Bb4 Bb4:0.5 A4:0.5 | C5 C5:0.5 A4:0.5 B4 B4:0.5 G4:0.5 | B4 B4:0.5 G4:0.5 A4 A4:0.5 G4:0.5 | B4 B4:0.5 G4:0.5 A4 A4:0.5 G4:0.5 | C5 C5:0.5 A4:0.5 B4 B4:0.5 A4:0.5 | C5 C5:0.5 A4:0.5 B4 B4 | E5:4 | Eb5:2 r:2 | Ab4:1.5 F4:0.5 G4:1.5 F4:0.5 | Ab4:1.5 F4:0.5 G4:1.5 Eb4:0.5 | G4:1.5 Eb4:0.5 F4:1.5 Eb4:0.5 | G4:1.5 Eb4:0.5 F4:1.5 Eb4:0.5 | Ab4:1.5 F4:0.5 G4:1.5 F4:0.5 | Ab4:1.5 F4:0.5 G4:1.5 Eb4:0.5 | Eb5:4 | -:2 r:2 | F5:1.5 F5:0.5 Eb5:1.5 Eb5:0.5 | Db5:1.5 Db5:0.5 C5:1.5 C5:0.5 | Eb5:1.5 Eb5:0.5 Db5:1.5 Db5:0.5 | C5:1.5 C5:0.5 Bb4:1.5 Bb4:0.5 | Ab4:1.5 F4:0.5 G4:1.5 F4:0.5 | Ab4:1.5 F4:0.5 G4:1.5 C5:0.5 | Ab4:4 | -:2 - r',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Vincent Youmans', died: 1946 }],
    published: 1924,
    source: 'freedjazz.org lead sheet tea-for-two.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1924; checked 2026-12-17',
  },
};

const BLUE_SKIES: Head = {
  id: 'blue-skies',
  title: { en: 'Blue Skies', he: 'Blue Skies' },
  form: 'AABA',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A3', bars: 8 }],
  home: { key: 7 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('blue-skies'),
  melody: 'E4:2 B4:2 | -:2 A4:0.5 G4:0.5 A4 | B4:4 | -:2 A4:0.5 G4:0.5 A4 | B4:2 D4:2 | -:2 D4:0.5 E4 G4:0.5 | -:4 | -:4 | E4:2 B4:2 | -:2 A4:0.5 G4:0.5 A4 | B4:4 | -:2 A4:0.5 G4:0.5 A4 | B4:2 D4:2 | -:2 D4:0.5 E4 G4:0.5 | -:4 | -:4 | G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5:2 | Eb5:0.5 D5:0.5 C5 D5:2 | C5:0.5 B4:0.5 A4 B4:2 | A4:0.5 G4:0.5 F#4 G4:2 | G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5:2 | Eb5:0.5 D5:0.5 C5 D5:2 | C5:0.5 B4:0.5 A4 B4:2 | A4:0.5 G4:0.5 F#4 G4:2 | E4:2 B4:2 | -:2 A4:0.5 G4:0.5 A4 | B4:4 | -:2 A4:0.5 G4:0.5 A4 | B4:2 D4:2 | -:2 D4:0.5 E4 G4:0.5 | G4:4 | -:4',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Irving Berlin', died: 1989 }],
    published: 1927,
    source: 'freedjazz.org lead sheet blue-skies.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1927; checked 2026-12-17',
  },
};

const BUT_NOT_FOR_ME: Head = {
  id: 'but-not-for-me',
  title: { en: 'But Not for Me', he: 'But Not for Me' },
  form: 'ABAC',
  sections: [{ label: 'A1', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'C', bars: 8 }],
  home: { key: 3 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('but-not-for-me'),
  melody: 'G4:2 F4 Eb4 | -:0.5 r:0.5 F4 G4 F4 | G4:4 | r F4 G4 F4 | G4:2 F4 Eb4 | -:0.5 r:0.5 F4 G4 F4 | G4:4 | r G4 Ab4 Bb4 | B4:2 C5 Eb5 | r F4 G4 Ab4 | A4:2 Bb4 Eb5 | r Eb4 F4 G4 | G4:2 Ab4 Eb5 | r Eb5 C5 Ab4 | F4:4 | r F4 G4 F4 | G4:2 F4 Eb4 | -:0.5 r:0.5 F4 G4 F4 | G4:4 | r F4 G4 F4 | G4:2 F4 Eb4 | -:0.5 r:0.5 F4 G4 F4 | G4:4 | r G4 Ab4 Bb4 | B4:2 C5 Eb5 | r F4 G4 Ab4 | A4:2 Bb4 F5 | r Eb5 C5 Ab4 | G4:4 | F4:4 | Eb4:4 | r F4 G4 F4',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'George Gershwin', died: 1937 }],
    published: 1930,
    source: 'freedjazz.org lead sheet but-not-for-me.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1930; checked 2026-12-17',
  },
};

const LOVER_COME_BACK_TO_ME: Head = {
  id: 'lover-come-back-to-me',
  title: { en: 'Lover, Come Back to Me', he: 'Lover, Come Back to Me' },
  form: 'AABA',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A3', bars: 8 }],
  home: { key: 7 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('lover-come-back-to-me'),
  melody: 'r:0.5 G4:0.5 G4:0.5 A4:0.5 B4:2 | r:0.5 F#4:0.5 F#4:0.5 G4:0.5 A4:2 | r:0.5 G4:0.5 G4:0.5 A4:0.5 B4:2 | r:0.5 E4:0.5 E4:0.5 F#4:0.5 G4:2 | r:0.5 D4:0.5 D4:0.5 E4:0.5 G4:0.5 A4:0.5 B4:0.5 D5:0.5 | B4:2 A4:2 | D4:0.5 E4:0.5 G4 G4 G4 | G4:2 D5 r | r:0.5 G4:0.5 G4:0.5 A4:0.5 B4:2 | r:0.5 F#4:0.5 F#4:0.5 G4:0.5 A4:2 | r:0.5 G4:0.5 G4:0.5 A4:0.5 B4:2 | r:0.5 E4:0.5 E4:0.5 F#4:0.5 G4:2 | r:0.5 D4:0.5 D4:0.5 E4:0.5 G4:0.5 A4:0.5 B4:0.5 D5:0.5 | B4:2 A4:2 | D4:0.5 E4:0.5 G4 G4 G4 | G4:2 F#4:2 | E4:0.5 F#4:0.5 G4:0.5 A4:0.5 B4:0.5 E5:0.5 D#5:0.5 E5:0.5 | C5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:2 | B4:2 F#4:2 | G4:2 F#4:2 | E4:0.5 F#4:0.5 G4:0.5 A4:0.5 B4:0.5 E5:0.5 D#5:0.5 E5:0.5 | C5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:2 | B4:2 E4:0.5 F#4:0.5 G4:0.5 B4:0.5 | D5:2 A4:2 | r:0.5 G4:0.5 G4:0.5 A4:0.5 B4:2 | r:0.5 F#4:0.5 F#4:0.5 G4:0.5 A4:2 | r:0.5 G4:0.5 G4:0.5 A4:0.5 B4:2 | r:0.5 B4:0.5 B4:0.5 C5:0.5 D5:2 | r:0.5 C5:0.5 C5:0.5 D5:0.5 E5:0.5 G5:0.5 E5:0.5 C5:0.5 | B4:0.5 D5:0.5 B4:0.5 G4:0.5 A4 B4 | D4:0.5 E4:0.5 G4 G4 G4 | G4:2 r:2',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Sigmund Romberg', died: 1951 }],
    published: 1928,
    source: 'freedjazz.org lead sheet lover-come-back-to-me.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1928; checked 2026-12-17',
  },
};

const AVALON: Head = {
  id: 'avalon',
  title: { en: 'Avalon', he: 'Avalon' },
  form: 'song',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 8 }, { label: 'C', bars: 8 }],
  home: { key: 7 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('avalon'),
  melody: 'A4:2 B4:2 | C5:2 D5:2 | C5 B4 A4:2 | - r D4:2 | G4:4 | -:2 A4:2 | B4:4 | - r D4:2 | F#4:2 G4:2 | A4:2 G4:2 | F#4 E4 D4:2 | - r E4:2 | B4:4 | - r E4:2 | B4:4 | - r E4:2 | B4:2 C5:2 | D5:2 E5:2 | D5 C5 B4:2 | - r E4:2 | A4:4 | -:2 B4:2 | C5:4 | - r E4:2 | D4:2 G4:2 | B4:2 D5:2 | F#5 E5 F#5:2 | -:2 E5:2 | C5:4 | B4:4 | G4:4 | - r D4:2',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Al Jolson', died: 1950 }, { name: 'Buddy DeSylva', died: 1950 }, { name: 'Vincent Rose', died: 1966 }],
    published: 1920,
    source: 'freedjazz.org lead sheet avalon.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1920; checked 2026-12-17',
  },
};

const ARKANSAS_BLUES: Head = {
  id: 'arkansas-blues',
  title: { en: 'Arkansas Blues', he: 'Arkansas Blues' },
  form: 'blues',
  sections: [{ label: 'A', bars: 12 }],
  home: { key: 5 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('arkansas-blues'),
  melody: 'C5:4 | -:0.5 D5:0.5 Eb5:0.5 D5:0.5 C5 Bb4 | A4 F4 Ab4 Ab4 | G4:2 r:0.5 Ab4 F4:0.5 | G4 Ab4 G4:0.5 F4 D4:0.5 | Ab4 G4 F4:0.5 F4 F4:0.5 | -:4 | r:2 r:0.5 C5 A4:0.5 | C5 Bb4 A4 G4 | Ab4:0.5 G4:0.5 F4 D5 Ab4 | F4:1.5 F4:0.5 -:2 | -:4',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Anton Lada', died: 1944 }, { name: 'Spencer Williams', died: 1965 }],
    published: 1921,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 300 of the book (PDF page 306)), the A strain (12 bars); notes read from the vector score, never retyped; first US publication 1921; checked 2026-12-17',
  },
};

const ST_LOUIS_BLUES: Head = {
  id: 'st-louis-blues',
  title: { en: 'St. Louis Blues', he: 'St. Louis Blues' },
  form: 'blues',
  sections: [{ label: 'A', bars: 12 }],
  home: { key: 5 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('st-louis-blues'),
  melody: 'F4 Ab4:0.5 A4:0.5 F4 Ab4:0.5 A4:0.5 | F4 Ab4:0.5 A4:0.5 F4:0.5 Ab4:0.5 A4 | F4:4 | -:2 r Ab4:0.5 A4:0.5 | G4 F4:0.5 D4:0.5 F4 G4:0.5 Ab4:0.5 | G4 F4:0.5 D4:0.5 F4:0.5 Ab4:0.5 G4:0.5 F4:0.5 | -:4 | -:2 r Ab4:0.5 A4:0.5 | C5 Ab4:0.5 A4:0.5 C4:0.5 Ab4:0.5 A4:0.5 Bb3:0.5 | -:0.5 Ab4:0.5 A4:0.5 C4:0.5 -:0.5 Ab4:0.5 A4:0.5 F4:0.5 | -:4 | -:3 r',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'W. C. Handy', died: 1958 }],
    published: 1914,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 181 of the book (PDF page 187), strain D), the final 12-bar blues strain, D (the refrain "St. Louis Blues, just as blue as I can be"); notes read from the vector score, never retyped; first US publication 1914; checked 2026-12-17',
  },
};

const AUNT_HAGARS_BLUES: Head = {
  id: 'aunt-hagars-blues',
  title: { en: 'Aunt Hagar\'s Blues', he: 'Aunt Hagar\'s Blues' },
  form: 'blues',
  sections: [{ label: 'A', bars: 12 }],
  home: { key: 3 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('aunt-hagars-blues'),
  melody: 'Bb4:4 | Db5:0.5 C5:0.5 Bb4:0.5 F#4:0.5 G4:0.5 Eb4:1.5 | Bb4:4 | Db5:0.5 C5:0.5 Bb4:0.5 F#4:0.5 G4:0.5 F4:1.5 | r:0.5 Eb4:0.5 Eb4:0.5 F4:0.5 Gb4:0.5 F4:1.5 | r:0.5 Eb4:0.5 Eb4:0.5 F4:0.5 Gb4:0.5 F4:1.5 | r G4:0.5 F#4:0.5 G4:0.5 F#4:0.5 G4:0.5 F#4:0.5 | G4:0.5 Bb4:0.5 G4:0.5 E4:0.5 - r | Eb4:0.5 Eb4 Eb4:0.5 - r | r:0.5 D4:0.5 C4:0.5 D4:0.5 C4:0.5 D4:0.5 C4:0.5 Bb3:0.5 | Eb4:1.5 Bb3:0.5 C4:0.5 D4:0.5 C4:0.5 Bb3:0.5 | Eb4:3 r',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'W. C. Handy', died: 1958 }, { name: 'J. Tim Brymn', died: 1946 }],
    published: 1920,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 153 of the book (PDF page 159), strain D), strain D (12 bars, the refrain "Oh, taint no use you preachin""); notes read from the vector score, never retyped; first US publication 1920; checked 2026-12-17',
  },
};

const UNDER_THE_BAMBOO_TREE: Head = {
  id: 'under-the-bamboo-tree',
  title: { en: 'Under the Bamboo Tree', he: 'Under the Bamboo Tree' },
  form: 'song',
  sections: [{ label: 'A', bars: 8 }, { label: 'B', bars: 8 }],
  home: { key: 8 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('under-the-bamboo-tree'),
  melody: 'C5:0.5 Ab4 Eb4:0.5 F4 Ab4 | C5:0.5 Ab4 Eb4:0.5 F4 Ab4 | C5:0.5 Ab4 Eb4:0.5 F4 Ab4 | C5:4 | C5:0.5 Bb4 Eb4:0.5 Bb4:2 | C5:0.5 Bb4 Eb4:0.5 Bb4:2 | C5:0.5 Bb4 Eb4:0.5 Bb4 C5 | Ab4:0.5 F4:0.5 Eb4 - Eb4 | C5:0.5 Ab4 Eb4:0.5 F4 Ab4 | C5:0.5 Ab4 Eb4:0.5 F4 Ab4 | C5:0.5 Ab4 Eb4:0.5 F4 Ab4 | C5:4 | C5:0.5 Bb4 Eb4:0.5 Bb4:2 | C5:0.5 Bb4 Eb4:0.5 Bb4:2 | C5:0.5 Bb4 Eb4:0.5 Bb4 C5 | Ab4:3 r',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Bob Cole', died: 1911 }, { name: 'J. Rosamond Johnson', died: 1954 }, { name: 'James Weldon Johnson', died: 1938 }],
    published: 1902,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 223 of the book (PDF page 229), strain B (the refrain)), the refrain B (16 bars; the verse A is not used); notes read from the vector score, never retyped; first US publication 1902; checked 2026-12-17',
  },
};

const WHEN_THE_SAINTS: Head = {
  id: 'when-the-saints',
  title: { en: 'When the Saints Go Marching In', he: 'When the Saints Go Marching In' },
  form: 'song',
  sections: [{ label: 'A', bars: 16 }],
  home: { key: 5 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('when-the-saints'),
  melody: 'C5:4 | - F4 A4 Bb4 | C5:4 | - F4 A4 Bb4 | C5:2 A4:2 | F4:2 A4:2 | G4:4 | - A4 A4 G4 | F4:3 F4 | A4:2 C5 C5 | C5 Bb4:3 | - A4:2 Bb4 | C5:2 A4:2 | F4:2 G4:2 | F4:4 | - r r:2',
  licence: {
    kind: 'pd-folk',
    credit: 'Traditional',
    published: 1923,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 239 of the book (PDF page 245), strain B (the chorus)), the chorus B (16 bars; the verse A is not used); notes read from the vector score, never retyped; first US publication 1923; checked 2026-12-17',
  },
};

const DOWN_BY_THE_RIVERSIDE: Head = {
  id: 'down-by-the-riverside',
  title: { en: 'Down by the Riverside', he: 'Down by the Riverside' },
  form: 'song',
  sections: [{ label: 'A', bars: 16 }],
  home: { key: 5 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('down-by-the-riverside'),
  melody: 'Bb4:0.5 Bb4:1.5 Bb4 Bb4 | Bb4 F4 G4 G4:0.5 G4:0.5 | A4:0.5 A4 -:0.5 A4 G4 | F4:1.5 F4:0.5 E4 F4:0.5 F4:0.5 | G4 G4:2 G4 | F4:2 G4:1.5 A4:0.5 | -:4 | r:0.5 F4:0.5 - G4 A4:0.5 A4:0.5 | Bb4 Bb4 Bb4:0.5 Bb4 Bb4:0.5 | -:1.5 Bb4:0.5 F4 G4:0.5 G4:0.5 | A4 A4 A4 G4 | F4:1.5 F4:0.5 E4 F4 | G4:2 Bb4:2 | A4:2 G4:1.5 F4:0.5 | -:4 | -:2 r:2',
  licence: {
    kind: 'pd-folk',
    credit: 'Traditional',
    published: 1918,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 99 of the book (PDF page 105), strain B ("I ain\'t gonna study war no more")), the strain B (16 bars; the first strain A is not used); notes read from the vector score, never retyped; first US publication 1918; checked 2026-12-17',
  },
};

const OH_LADY_BE_GOOD: Head = {
  id: 'oh-lady-be-good',
  title: { en: 'Oh, Lady Be Good!', he: 'Oh, Lady Be Good!' },
  form: 'AABA',
  sections: [{ label: 'A1', bars: 8 }, { label: 'A2', bars: 8 }, { label: 'B', bars: 8 }, { label: 'A3', bars: 8 }],
  home: { key: 7 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('oh-lady-be-good'),
  melody: 'D5:2 C5 B4 | D5:2 D5:2 | D5:0.6666667 B4:0.6666667 G4:0.6666667 D4:2 | -:2 D5:2 | D5:0.6666667 C5:0.6666667 A4:0.6666667 D4:2 | -:2 B4:2 | G4:4 | -:3 r | D5:2 C5 B4 | D5:2 D5:2 | D5:0.6666667 B4:0.6666667 G4:0.6666667 D4:2 | -:2 D5:2 | D5:0.6666667 C5:0.6666667 A4:0.6666667 D4:2 | -:2 B4:2 | G4:4 | -:2 r:2 | E5:4 | r E5 E5 E5 | E5:2 D5:2 | -:2 r:2 | r B4 B4 B4 | B4 B4 B4 B4 | B4:2 A4:2 | r B4 C5 C#5 | D5:2 C5 B4 | D5:2 D5:2 | D5:0.6666667 B4:0.6666667 G4:0.6666667 D4:2 | -:2 E5:2 | D5:0.6666667 C5:0.6666667 A4:0.6666667 D4:2 | -:2 B4:2 | G4:4 | -:2 r:2',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'George Gershwin', died: 1937 }],
    published: 1924,
    source: 'freedjazz.org lead sheet oh-lady-be-good.mscz (typeset, free of US copyright restrictions per the site), notes read from the file; first US publication 1924; checked 2026-12-17',
  },
};

const CARELESS_LOVE: Head = {
  id: 'careless-love',
  title: { en: 'Careless Love', he: 'Careless Love' },
  form: 'song',
  sections: [{ label: 'A', bars: 16 }],
  home: { key: 5 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('careless-love'),
  melody: 'A4:3 F4 | E4 C4 E4 G4 | F4:4 | -:3 C4 | A4:3 Bb4 | C5 C5 D5 C5:0.5 G4:0.5 | -:4 | -:3 C4 | A4:3 Bb4 | C5:3 C#5 | D5 D5:2 Bb4 | F4:2 C5 Bb4 | A4:3 F4 | E4 C4 E4 G4 | F4:4 | -:3 r',
  licence: {
    kind: 'pd-folk',
    credit: 'Traditional',
    published: 1921,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 182 of the book (PDF page 188), strain A (the three strains A, B, C repeat the same notes and chords)), the strain A (16 bars); notes read from the vector score, never retyped; first US publication 1921; checked 2026-12-17',
  },
};

const I_SHALL_NOT_BE_MOVED: Head = {
  id: 'i-shall-not-be-moved',
  title: { en: 'I Shall Not Be Moved', he: 'I Shall Not Be Moved' },
  form: 'song',
  sections: [{ label: 'A', bars: 16 }],
  home: { key: 5 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('i-shall-not-be-moved'),
  melody: 'A4 A4 A4 A4 | Bb4:2 A4:2 | A4 G4 G4 F#4 | G4:4 | G4 G4 G4 G4 | A4:2 G4:2 | G4 F4 F4 E4 | F4 A4 A4 G4 | F4:3 F4 | G4 F4 F4 D4 | C4:4 | F4:4 | A4:3 F4 | A4:2 G4:2 | F4:4 | -:2 r:2',
  licence: {
    kind: 'pd-folk',
    credit: 'Traditional',
    published: 1929,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 308 of the book (PDF page 314), strain A), the strain A (16 bars; the chorus B repeats it); notes read from the vector score, never retyped; first US publication 1929; checked 2026-12-17',
  },
};

const OVER_IN_THE_GLORY_LAND: Head = {
  id: 'over-in-the-glory-land',
  title: { en: 'Over in the Glory Land', he: 'Over in the Glory Land' },
  form: 'song',
  sections: [{ label: 'A', bars: 16 }],
  home: { key: 10 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('over-in-the-glory-land'),
  melody: 'Bb4:2 Bb4:1.5 Bb4:0.5 | -:2 F4 G4 | Bb4:2 G4:2 | F4:4 | F4 G4 Bb4 C5 | D5:2 D5:2 | C5:4 | -:2 F4 G4 | Bb4:2 Bb4:1.5 Bb4:0.5 | -:2 G4 F4 | Bb4:2 G4:2 | F4:4 | F4 G4 Bb4 C5 | D5:2 C5:2 | Bb4:4 | r:0.5 F4:1.5 G4 Bb4',
  licence: {
    kind: 'pd-folk',
    credit: 'James W. Acuff and Emmett S. Dean',
    published: 1906,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 286 of the book (PDF page 292), strain A (its last bar holds the lead-in notes of the repeat)), the strain A (16 bars; the strain B is not used); notes read from the vector score, never retyped; first US publication 1906; checked 2026-12-17',
  },
};

const WHEN_RAGTIME_ROSIE: Head = {
  id: 'when-ragtime-rosie-ragged-the-rosary',
  title: { en: 'When Ragtime Rosie Ragged the Rosary', he: 'When Ragtime Rosie Ragged the Rosary' },
  form: 'song',
  sections: [{ label: 'A', bars: 12 }],
  home: { key: 10 },
  bpm: 120,
  feel: 'swing',
  chords: recordChart('when-ragtime-rosie-ragged-the-rosary'),
  melody: 'F4 F4 F4 G4 | Bb4 Bb4 Bb4 C5 | D5 D5 Bb4:0.5 G4 Bb4:0.5 | -:3 Bb4 | Bb4 Bb4 Bb4 G4 | Bb4 Bb4 Bb4 G4 | Bb4 Bb4 Bb4 G4 | F4:2 -:0.5 G4:0.5 G4 | F4 G4 A4 C5:0.5 F4:0.5 | -:0.5 F4:0.5 G4 A4:0.5 F4 Bb4:0.5 | -:2 -:0.5 F4:0.5 G4:0.5 F4:0.5 | Bb4:3 Bb4:0.5 G4:0.5',
  licence: {
    kind: 'pd-us',
    composers: [{ name: 'Lewis F. Muir', died: 1950 }, { name: 'Edgar Leslie', died: 1976 }],
    published: 1911,
    source: 'Creole Jazz Band fake book (archive.org creole_jazz, C treble, p. 126 of the book (PDF page 132), strain A (its last bar holds the lead-in notes of the repeat)), the strain A (12 bars; the verse and the strains B to D are not used); notes read from the vector score, never retyped; first US publication 1911; checked 2026-12-17',
  },
};

/**
 * Every head in the library. The order is the exercises' option order (an item option is HEADS index × 16 + a phrase):
 * a new head is appended, never inserted. Slots 0–4 once held the five app-written melodies; they now hold five folk
 * tunes (folkHeads.ts) so every stored item id of the melody drills stays valid, and the five charts follow the tunes.
 */
export const HEADS: Head[] = [
  ...FOLK_FIRST,
  INDIANA, LOVE_ME_OR_LEAVE_ME, MEAN_TO_ME, MY_BLUE_HEAVEN,
  HARD_TIMES, MUSIC_IN_THE_AIR,
  CORNER_BENCH, LONG_WAY, BACK_PORCH, NIGHT_FERRY, QUIET_HOURS,
  WITCL, I_GOT_RHYTHM,
  DINAH,
  ROSE_ROOM,
  SOFTLY_AS_IN_A_MORNING_SUNRISE,
  THE_MAN_I_LOVE,
  AFTER_YOUVE_GONE,
  STAR_DUST,
  EMBRACEABLE_YOU,
  BLUE_SKIES,
  LOVER_COME_BACK_TO_ME,
  AVALON,
  ARKANSAS_BLUES,
  ST_LOUIS_BLUES,
  AUNT_HAGARS_BLUES,
  UNDER_THE_BAMBOO_TREE,
  WHEN_THE_SAINTS,
  DOWN_BY_THE_RIVERSIDE,
  CARELESS_LOVE,
  OH_LADY_BE_GOOD,
  I_SHALL_NOT_BE_MOVED,
  OVER_IN_THE_GLORY_LAND,
  WHEN_RAGTIME_ROSIE,
  // appended after the Creole Jazz Band tunes (indices of every earlier head stay)
  MORE_THAN_YOU_KNOW,
  TEA_FOR_TWO,
  BUT_NOT_FOR_ME,
];

/** A standard is a chord chart: it never carries a melody. */
export const isStandard = (h: Head): boolean => h.licence.kind === 'chart-only';

/**
 * The tunes the melody exercises use: those with a melody (a source-tagged folk song or PD head). Their index in HEADS is
 * the option the head drills store.
 */
export const servedHeads = (): Head[] => HEADS.filter((h) => !!h.melody);

export const headById = (id: string): Head | undefined => HEADS.find((h) => h.id === id);
