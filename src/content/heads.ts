// Heads: melodies with their chords, one chorus each (docs/AUDIT-DEPTH-3.md §3; owner legal rule 2026-11-14).
//
// A melody here is either
//   (a) public domain worldwide (docs/research/STANDARDS_LEGAL.md §2.1, Tier 1A): every composer and lyricist died in
//       1955 or earlier AND the song was published in 1930 or earlier; or
//   (b) a generated chord-tone pattern (not a tune); or (c) public domain in the US only ('pd-us', published <= 1930).
// Never the melody of any other standard (I Got Rhythm, Body and Soul, Honeysuckle Rose … are PD in the US only and
// are NOT allowed). Chord charts are not protected, so every head carries its changes.
//
// `verify: true` marks a public-domain entry whose transcription the owner still has to check against period sheet
// music (LoC, Levy, IMSLP; never a modern fake book). Such a head is never served in an exercise (servedHeads()). The
// PD entries below carry their chord charts only: I was not confident of the exact notes of any of these melodies, so,
// per the owner's rule, the exercises use original heads instead and the PD melodies wait for a checked transcription.
//
// Melody text: bars split by "|", notes split by spaces. A note is <letter><accidental?><octave>[:<beats>]
// (C4 = middle C, 1 beat by default), "r[:beats]" is a rest, "-[:beats]" holds the note before (a tie, also across a
// bar line). Every bar adds up to 4 beats (tests check it). Chords: the chart syntax of src/engine/charts.ts.

export type HeadForm = 'AABA' | 'ABAC' | 'blues' | 'minor' | 'ballad' | 'song';

export type HeadLicence =
  | { kind: 'pd-worldwide'; composers: { name: string; died: number }[]; published: number; source: string }
  | { kind: 'pattern'; note: string }
  /** Public domain in the US only (published 1930 or earlier; the composer may have died after 1955). */
  | { kind: 'pd-us'; composers: { name: string; died: number }[]; published: number; source: string };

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
  /** One chorus of melody (absent: a PD entry waiting for a checked transcription). */
  melody?: string;
  licence: HeadLicence;
  /** A PD transcription the owner still has to check: never served in an exercise. */
  verify?: boolean;
}

const A8 = (l: string) => ({ label: l, bars: 8 });

// ───────────────────────────── chord-tone patterns over the changes (no tune) ─────────────────────────────
// The five heads written for the app (2026-11-21) were removed 2026-12-14 (owner rule: no Claude-composed music). Their ids,
// positions, forms, keys and changes stay (ids are stored in drill options); the melody is the arpeggio of each bar's chords,
// quarter notes, up in even bars and down in odd ones (the rule of src/engine/songPattern.ts, pasted as notes). Not a tune.

// AABA, 32 bars, F major, medium swing.
const CORNER_BENCH: Head = {
  id: 'corner-bench',
  title: { en: 'Changes in F (AABA)', he: 'אקורדים בפה (AABA)' },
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
  melody: 'F4 A4 C5 E5 | C5 A4 Gb4 D4 | G4 Bb4 D5 F5 | Bb4 G4 E4 C4 | A4 C5 D4 Gb4 | F5 D5 Bb4 G4 | F4 A4 D4 Gb4 | F5 D5 Bb4 G4 | F4 A4 C5 E5 | C5 A4 Gb4 D4 | G4 Bb4 D5 F5 | Bb4 G4 E4 C4 | A4 C5 D4 Gb4 | F5 D5 Bb4 G4 | F4 A4 C5 E5 | Bb4 G4 Eb5 C5 | Bb4 D5 F5 A5 | Ab5 F5 Db5 Bb4 | A4 C5 E5 G5 | C5 A4 Gb4 D4 | G4 Bb4 D5 F5 | Bb4 G4 E4 C4 | A4 C5 D4 Gb4 | F5 D5 Bb4 G4 | F4 A4 C5 E5 | C5 A4 Gb4 D4 | G4 Bb4 D5 F5 | Bb4 G4 E4 C4 | A4 C5 D4 Gb4 | F5 D5 Bb4 G4 | F4 A4 C5 E5 | C4:4',
  licence: { kind: 'pattern', note: 'Generated chord-tone pattern over the changes (not a tune)' },
};

// ABAC, 32 bars, G major, medium swing.
const LONG_WAY: Head = {
  id: 'long-way-round',
  title: { en: 'Changes in G (ABAC)', he: 'אקורדים בסול (ABAC)' },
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
  melody: 'G3 B3 D4 F#4 | D4 B3 G#3 E3 | A3 C4 E4 G4 | C4 A3 F#3 D3 | B3 D4 F#4 A4 | D4 B3 G#3 E3 | A3 C4 E4 G4 | C4 A3 F#3 D3 | G3 B3 D4 F#4 | F4 D4 B3 G3 | C4 E4 G4 B4 | A#4 G4 D#4 C4 | B3 D4 F#4 A4 | D4 B3 G#3 E3 | A3 C#4 E4 G4 | G4 E4 C4 A3 | G3 B3 D4 F#4 | D4 B3 G#3 E3 | A3 C4 E4 G4 | C4 A3 F#3 D3 | B3 D4 F#4 A4 | D4 B3 G#3 E3 | A3 C4 E4 G4 | C4 A3 F#3 D3 | C4 E4 G4 B4 | A#4 G4 E4 C#4 | B3 D4 F#4 A4 | D4 B3 G#3 E3 | A3 C4 E4 G4 | C4 A3 F#3 D3 | G3 B3 D4 F#4 | D3:4',
  licence: { kind: 'pattern', note: 'Generated chord-tone pattern over the changes (not a tune)' },
};

// A 12-bar blues head in F: a riff, the riff up a 4th, an answer.
const BACK_PORCH: Head = {
  id: 'back-porch',
  title: { en: 'Blues Changes in F', he: 'אקורדי בלוז בפה' },
  form: 'blues',
  sections: [{ label: 'Blues', bars: 12 }],
  home: { key: 5 },
  bpm: 126,
  feel: 'swing',
  chords: 'F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7',
  melody: 'F4 A4 C5 Eb5 | Ab5 F5 D5 Bb4 | F4 A4 C5 Eb5 | Bb4 G4 Eb5 C5 | Bb4 D5 F5 Ab5 | Ab5 F5 D5 B4 | F4 A4 C5 Eb5 | C5 A4 Gb4 D4 | G4 Bb4 D5 F5 | Bb4 G4 E4 C4 | F4 A4 D4 Gb4 | C4:4',
  licence: { kind: 'pattern', note: 'Generated chord-tone pattern over the changes (not a tune)' },
};

// A minor tune, 16 bars (A B), C minor.
const NIGHT_FERRY: Head = {
  id: 'night-ferry',
  title: { en: 'Minor Changes in C', he: 'אקורדים בדו מינור' },
  form: 'minor',
  sections: [A8('A'), A8('B')],
  home: { key: 0, minor: true },
  bpm: 120,
  feel: 'swing',
  chords: 'Cm7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Dm7b5 | G7 | Cm7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Dm7b5 G7 | Cm7 | Dm7b5 G7',
  melody: 'C4 Eb4 G4 Bb4 | Bb4 G4 Eb4 C4 | F4 Ab4 C5 Eb5 | Ab4 F4 D4 Bb3 | Eb4 G4 Bb4 D5 | G4 Eb4 C4 Ab3 | D4 F4 Ab4 C5 | F4 D4 B3 G3 | C4 Eb4 G4 Bb4 | Bb4 G4 Eb4 C4 | F4 Ab4 C5 Eb5 | Ab4 F4 D4 Bb3 | Eb4 G4 Bb4 D5 | C5 Ab4 F4 D4 | C4 Eb4 G4 Bb4 | G3:4',
  licence: { kind: 'pattern', note: 'Generated chord-tone pattern over the changes (not a tune)' },
};

// A ballad, 16 bars, E♭ major, two chords a bar.
const QUIET_HOURS: Head = {
  id: 'quiet-hours',
  title: { en: 'Ballad in Eb', he: 'בלדה במי במול' },
  form: 'ballad',
  sections: [A8('A'), A8('B')],
  home: { key: 3 },
  bpm: 66,
  feel: 'ballad',
  chords: 'Ebmaj7 Cm7 | Fm7 Bb7 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 Eb7 | Abmaj7 Db7 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 Cm7 | Fm7 Bb7 | Bbm7 Eb7 | Abmaj7 Abm6 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 | Fm7 Bb7',
  melody: 'Eb4 G4 C4 Eb4 | Eb5 C5 Ab4 F4 | G4 Bb4 C4 E4 | Eb5 C5 Ab4 F4 | Eb4 G4 Eb4 G4 | G5 Eb5 B4 Ab4 | G4 Bb4 C4 E4 | Eb5 C5 Ab4 F4 | Eb4 G4 C4 Eb4 | Eb5 C5 Ab4 F4 | Bb3 Db4 Eb4 G4 | G5 Eb5 F5 Eb5 | G4 Bb4 C4 E4 | Eb5 C5 Ab4 F4 | Eb4 G4 Bb4 D5 | Bb3:4',
  licence: { kind: 'pattern', note: 'Generated chord-tone pattern over the changes (not a tune)' },
};

// ───────────────────────────── public domain worldwide (Tier 1A), to verify ─────────────────────────────

const PD_SRC = 'docs/research/STANDARDS_LEGAL.md §2.1 (Tier 1A); transcribe from period sheet music';

const INDIANA: Head = {
  id: 'indiana',
  title: { en: 'Back Home Again in Indiana', he: 'Back Home Again in Indiana' },
  form: 'ABAC',
  sections: [A8('A'), A8('B'), A8('A'), A8('C')],
  home: { key: 5 },
  bpm: 160,
  feel: 'swing',
  chords: 'F6 | F6 | D7 | D7 | G7 | G7 | C7 | C7 | F6 | F6 | D7 | D7 | G7 | G7 | Gm7 | C7 | F6 | F6 | D7 | D7 | G7 | G7 | C7 | C7 | F6 | F6 | Bb6 | Bbm6 | F6 | D7 | Gm7 C7 | F6',
  licence: { kind: 'pd-worldwide', composers: [{ name: 'James F. Hanley', died: 1942 }, { name: 'Ballard MacDonald', died: 1935 }], published: 1917, source: PD_SRC },
  verify: true,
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
  licence: { kind: 'pd-worldwide', composers: [{ name: 'Walter Donaldson', died: 1947 }, { name: 'Gus Kahn', died: 1941 }], published: 1928, source: PD_SRC },
  verify: true,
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
  licence: { kind: 'pd-worldwide', composers: [{ name: 'Fred E. Ahlert', died: 1953 }, { name: 'Roy Turk', died: 1934 }], published: 1929, source: PD_SRC },
  verify: true,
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
  licence: { kind: 'pd-worldwide', composers: [{ name: 'Walter Donaldson', died: 1947 }, { name: 'George Whiting', died: 1943 }], published: 1927, source: PD_SRC },
  verify: true,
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

/** Every head in the library, originals first (their order is the exercises' option order — never reorder). */
export const HEADS: Head[] = [CORNER_BENCH, LONG_WAY, BACK_PORCH, NIGHT_FERRY, QUIET_HOURS, INDIANA, LOVE_ME_OR_LEAVE_ME, MEAN_TO_ME, MY_BLUE_HEAVEN, HARD_TIMES, MUSIC_IN_THE_AIR];

/**
 * The heads the exercises use: a melody, and not waiting for the owner's check. Their index in this list is the option
 * the head drills store (servedHeads()[i]) — a new head is appended, never inserted.
 */
export const servedHeads = (): Head[] => HEADS.filter((h) => !!h.melody && !h.verify);

export const headById = (id: string): Head | undefined => HEADS.find((h) => h.id === id);
