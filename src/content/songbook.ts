// Songbook (owner 2026-11-07): public-domain songs to practice as real music — sing the phrases, play the melody,
// play the chords. Only melodies and harmonies that are free to use everywhere: traditional / folk tunes and
// composers who died long ago (see docs/research/MUSIC_SOURCES_LEGAL.md). No lyrics are stored (some lyrics or
// translations are still protected); titles only.
// Since 2026-11-21 it also holds our own jazz-idiom tunes (`own: true`, swung via `feel`): blues heads, a riff tune,
// ii–V–I lines and a ballad, the default material of the repertoire road. Israeli copyright is life + 70 years, so a
// 1920s standard that is public domain in the US is still not allowed here — only traditional tunes, composers who
// died 70+ years ago (Joplin, †1917, would qualify) and our originals.
//
// Notation (one bar per "|", tokens separated by spaces), in scale degrees of the song's key:
//   degree 1–7, then an optional accidental ("#" / "b"), then octave marks ("," = down, "'" = up), then a length:
//   w = 4 beats, h = 2, q = 1 (default), e = ½, s = ¼; a "." after the length makes it dotted (×1.5).
//   "r" + length = a rest. Beats are quarter notes. Every bar must add up to the meter (pickup bars start with rests).
// Chords: one entry per bar ("|"), several chords in a bar split the bar evenly. Roman numerals of the key:
//   I ii iii IV V vi vii° (upper = major, lower = minor), optional "7"; in minor songs i III iv v V VI VII.

import type { ChordParts } from '../engine/drills/chartCells';

export interface SongDef {
  id: string;
  title: { en: string; he: string };
  /** Who wrote it / where it comes from (public domain). */
  credit: string;
  /** Beats per bar (quarter-note beats; 6/8 = 3). */
  meter: number;
  /** Counted in dotted quarters: written in 6/8 (a 3/8 tune two bars to the bar). Absent: quarters. */
  compound?: true;
  minor?: boolean;
  /** Written key (tonic pitch class 0–11) — exercises transpose freely. */
  key: number;
  melody: string;
  chords: string;
  /** Bar indices (0-based) where a new phrase starts, after bar 0. */
  phrases: number[];
  /** 1 easy … 5 hard (range, leaps, rhythm). */
  level: number;
  /** Genre / style tag. */
  style: 'folk' | 'classical' | 'children' | 'holiday' | 'spiritual' | 'dance' | 'blues' | 'jazz';
  /**
   * How the eighths are played: 'swing' = swung (the "and" two thirds into the beat; song drills set spec.swing and
   * the band swings), 'ballad' = a slow jazz ballad. Absent: straight, as the folk and classical tunes are.
   */
  feel?: 'swing' | 'ballad';
  /** Our own melody, written for the app (no rights to clear anywhere). Absent: public domain. */
  own?: boolean;
  /** Why an app-written tune is allowed: the owner's decision of 2026-11-27 (the songbook's 7 originals). */
  source?: 'owner-allowed-2026-11-27';
  /** A generated chord-tone pattern (src/engine/songPattern.ts), not a tune: no author, no rights. */
  pattern?: boolean;
}

/**
 * Children's songs and nursery tunes (owner 2026-11-21): kept in the songbook for absolute beginners and the Practice
 * song list, but never the default material of the openers or of the repertoire road past its first two steps
 * (tests/swingMaterial.test.ts).
 */
export const CHILDREN_SONG_IDS = ['twinkle', 'mary', 'yonatan', 'jacques', 'london', 'old-macdonald', 'yankee', 'row', 'happy-birthday', 'jingle', 'hot-cross-buns', 'au-clair', 'alouette', 'we-wish', 'tannenbaum', 'clementine', 'brahms-lullaby'];

export interface SongNote {
  /** Semitones from the tonic (can be negative / above the octave); null = rest. */
  semi: number | null;
  /** Scale degree 1–7 (for display), null for a rest. */
  degree: number | null;
  beats: number;
  /** Beat position from the start of the song. */
  at: number;
  bar: number;
}

const MAJ = [0, 2, 4, 5, 7, 9, 11];
const MIN = [0, 2, 3, 5, 7, 8, 10];
const LEN: Record<string, number> = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };

/** Parse one token; throws with the token on a typo. */
export function parseToken(tok: string, minor = false): { semi: number | null; degree: number | null; beats: number } {
  const m = /^(r|[1-7])([#b]?)([,']*)([whqes])?(\.)?$/.exec(tok);
  if (!m) throw new Error(`bad token "${tok}"`);
  const beats = (LEN[m[4] ?? 'q'] ?? 1) * (m[5] ? 1.5 : 1);
  if (m[1] === 'r') return { semi: null, degree: null, beats };
  const d = Number(m[1]);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const oct = [...m[3]].reduce((a, c) => a + (c === "'" ? 12 : -12), 0);
  return { semi: (minor ? MIN : MAJ)[d - 1] + acc + oct, degree: d, beats };
}

/** All notes of a song, with their positions; checks that every bar fills the meter. */
export function songNotes(s: Pick<SongDef, 'melody' | 'meter' | 'minor' | 'id'>): SongNote[] {
  const out: SongNote[] = [];
  let at = 0;
  s.melody
    .split('|')
    .map((b) => b.trim())
    .forEach((bar, bi) => {
      let sum = 0;
      for (const tok of bar.split(/\s+/).filter(Boolean)) {
        const n = parseToken(tok, s.minor);
        out.push({ ...n, at, bar: bi });
        at += n.beats;
        sum += n.beats;
      }
      if (Math.abs(sum - s.meter) > 1e-6) throw new Error(`${s.id}: bar ${bi + 1} has ${sum} beats, meter ${s.meter}`);
    });
  return out;
}

/** The beats of rest before a song's pickup (0: it starts on the bar, or its first bar is the form's own). */
export const songRestIn = (s: SongDef): number => (s.own ? 0 : (songNotes(s).find((n) => n.semi !== null)?.at ?? 0));

/** Where the take starts in the song (beats): its pickup, on the beat it falls in. */
export function songStart(s: SongDef): number {
  const rest = songRestIn(s);
  return rest > 0 ? s.meter - Math.ceil(s.meter - rest - 1e-9) : 0;
}

export interface SongChord {
  /** Root in semitones from the tonic. */
  root: number;
  quality: 'maj' | 'min' | 'dim' | 'dom7' | 'min7' | 'maj7';
  at: number;
  beats: number;
  label: string;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Chords of a song (one or more per bar). */
export function songChords(s: Pick<SongDef, 'chords' | 'meter' | 'minor' | 'id'>): SongChord[] {
  const out: SongChord[] = [];
  s.chords.split('|').forEach((bar, bi) => {
    const cs = bar.trim().split(/\s+/).filter(Boolean);
    cs.forEach((c, i) => {
      const m = /^(b?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(°|o)?(7|maj7)?$/.exec(c);
      if (!m) throw new Error(`${s.id}: bad chord "${c}"`);
      const deg = ROMAN.indexOf(m[2].toUpperCase());
      const scale = s.minor ? MIN : MAJ;
      // In minor songs a major V (raised 7th) is written "V"; the scale degree root comes from natural minor.
      const root = (scale[deg] + (m[1] ? -1 : 0) + 12) % 12;
      const lower = m[2] === m[2].toLowerCase();
      const dim = !!m[3];
      const quality: SongChord['quality'] = dim ? 'dim' : m[4] === 'maj7' ? 'maj7' : m[4] === '7' ? (lower ? 'min7' : 'dom7') : lower ? 'min' : 'maj';
      const beats = s.meter / cs.length;
      out.push({ root, quality, at: bi * s.meter + i * beats, beats, label: c });
    });
  });
  return out;
}

/** A song chord's intervals by quality (the one table; the drills read it too). */
export const SONG_QUAL_IV: Record<SongChord['quality'], number[]> = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], dom7: [0, 4, 7, 10], min7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
export const chordTones = (c: SongChord) => SONG_QUAL_IV[c.quality].map((x) => c.root + x);

const SONG_FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SONG_SHARPS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const SONG_SUFFIX: Record<SongChord['quality'], string> = { maj: '', min: 'm', dim: 'dim', dom7: '7', min7: 'm7', maj7: 'maj7' };
/** A song chord in a key as label parts (chartCells chordLabel names it: "Am", "G7", "F#dim"; ASCII accidentals). */
export const songChordParts = (c: SongChord, tonic: number, flats = false): ChordParts => ({ root: tonic + c.root, suffix: SONG_SUFFIX[c.quality], names: flats ? SONG_FLATS : SONG_SHARPS });

/** Phrases as note lists (for sing-back / play-back items). */
export function songPhrases(s: SongDef): SongNote[][] {
  const notes = songNotes(s);
  const starts = [0, ...s.phrases];
  return starts.map((b, i) => notes.filter((n) => n.bar >= b && n.bar < (starts[i + 1] ?? Infinity)));
}

/** Lowest and highest semitone of the melody. */
export function songRange(s: SongDef): [number, number] {
  const ss = songNotes(s)
    .map((n) => n.semi)
    .filter((x): x is number => x !== null);
  return [Math.min(...ss), Math.max(...ss)];
}

// ---------------------------------------------------------------- the songs (public domain)

export const SONGBOOK: SongDef[] = [
  {
    id: 'twinkle',
    title: { en: 'Twinkle, Twinkle, Little Star', he: 'כוכב קטן' },
    credit: 'French folk tune (18th c.)',
    meter: 4,
    key: 0,
    melody: '1 1 5 5 | 6 6 5h | 4 4 3 3 | 2 2 1h | 5 5 4 4 | 3 3 2h | 5 5 4 4 | 3 3 2h | 1 1 5 5 | 6 6 5h | 4 4 3 3 | 2 2 1h',
    chords: 'I | IV I | IV I | V I | I IV | I V | I IV | I V | I | IV I | IV I | V I',
    phrases: [4, 8],
    level: 1,
    style: 'children',
  },
  {
    id: 'mary',
    title: { en: 'Mary Had a Little Lamb', he: 'למרי היה כבש קטן' },
    credit: 'Lowell Mason (1830s)',
    meter: 4,
    key: 0,
    melody: '3q. 2e 1 2 | 3 3 3h | 2 2 2h | 3 5 5h | 3q. 2e 1 2 | 3 3 3 3 | 2 2 3 2 | 1w',
    chords: 'I | I | V | I | I | I | V | I',
    phrases: [4],
    level: 1,
    style: 'children',
  },
  {
    id: 'yonatan',
    title: { en: 'Hänschen klein (Yonatan HaKatan)', he: 'יונתן הקטן (המנגינה)' },
    credit: 'German folk tune',
    meter: 4,
    key: 0,
    melody: '5 3 3h | 4 2 2h | 1 2 3 4 | 5 5 5h | 5 3 3h | 4 2 2h | 1 3 5 5 | 1w',
    chords: 'I | V | I | I | I | V | I V | I',
    phrases: [4],
    level: 1,
    style: 'children',
  },
  {
    id: 'jacques',
    title: { en: 'Frère Jacques', he: 'האח יעקב' },
    credit: 'French traditional',
    meter: 4,
    key: 0,
    melody: "1 2 3 1 | 1 2 3 1 | 3 4 5h | 3 4 5h | 5e 6e 5e 4e 3 1 | 5e 6e 5e 4e 3 1 | 1 5, 1h | 1 5, 1h",
    chords: 'I | I | I | I | I | I | I V I | I V I',
    phrases: [2, 4, 6],
    level: 1,
    style: 'folk',
  },
  {
    id: 'london',
    title: { en: 'London Bridge', he: 'גשר לונדון' },
    credit: 'English traditional',
    meter: 4,
    key: 0,
    melody: '5q. 6e 5 4 | 3 4 5h | 2 3 4h | 3 4 5h | 5q. 6e 5 4 | 3 4 5h | 2h 5h | 3 1h.',
    chords: 'I | I | V | I | I | I | V | I',
    phrases: [4],
    level: 1,
    style: 'children',
  },
  {
    id: 'ode',
    title: { en: 'Ode to Joy', he: 'האודה לשמחה' },
    credit: 'Ludwig van Beethoven (1824)',
    meter: 4,
    key: 0,
    melody: '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3q. 2e 2h | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2q. 1e 1h',
    chords: 'I | V | I | I V | I | V | I | V I',
    phrases: [4],
    level: 2,
    style: 'classical',
  },
  {
    id: 'old-macdonald',
    title: { en: 'Old MacDonald', he: 'לדוד משה הייתה חווה (המנגינה)' },
    credit: 'Traditional',
    meter: 4,
    key: 0,
    melody: '1 1 1 5, | 6, 6, 5,h | 3 3 2 2 | 1h. 5, | 1 1 1 5, | 6, 6, 5,h | 3 3 2 2 | 1w',
    chords: 'I | IV I | I V | I | I | IV I | I V | I',
    phrases: [4],
    level: 2,
    style: 'children',
  },
  {
    id: 'yankee',
    title: { en: 'Yankee Doodle', he: 'יאנקי דודל' },
    credit: 'Traditional (18th c.)',
    meter: 4,
    key: 0,
    melody: '1 1 2 3 | 1 3 2 5, | 1 1 2 3 | 1h 7,h | 1 1 2 3 | 4 3 2 1 | 7, 5, 6, 7, | 1h 1h',
    chords: 'I | I V | I | I V | I | IV | V | I',
    phrases: [4],
    level: 2,
    style: 'folk',
  },
  {
    id: 'row',
    title: { en: 'Row, Row, Row Your Boat', he: 'חתירה בסירה' },
    credit: 'Traditional (1852)',
    meter: 3,
    compound: true,
    key: 0,
    melody: "1q. 1q. | 1q 2e 3q. | 3q 2e 3q 4e | 5h. | 1'e 1'e 1'e 5e 5e 5e | 3e 3e 3e 1e 1e 1e | 5q 4e 3q 2e | 1h.",
    chords: 'I | I | I | I | I | I | V | I',
    phrases: [4, 6],
    level: 2,
    style: 'children',
  },
  {
    id: 'happy-birthday',
    title: { en: 'Happy Birthday', he: 'יום הולדת שמח (המנגינה)' },
    credit: 'Mildred & Patty Hill (1893), public domain',
    meter: 3,
    key: 0,
    melody: "rh 5,e. 5,s | 6, 5, 1 | 7,h 5,e. 5,s | 6, 5, 2 | 1h 5,e. 5,s | 5 3 1 | 7, 6, 4e. 4s | 3 1 2 | 1h.",
    chords: 'V | I | V | V | I | I | IV | I V | I',
    phrases: [3, 5, 7],
    level: 3,
    style: 'holiday',
  },
  {
    id: 'jingle',
    title: { en: 'Jingle Bells (chorus)', he: "ג'ינגל בלס (פזמון)" },
    credit: 'James Lord Pierpont (1857)',
    meter: 4,
    key: 0,
    melody: '3 3 3h | 3 3 3h | 3 5 1q. 2e | 3w | 4 4 4q. 4e | 4 3 3 3e 3e | 3 2 2 3 | 2h 5h | 3 3 3h | 3 3 3h | 3 5 1q. 2e | 3w | 4 4 4 4 | 4 3 3 3e 3e | 5 5 4 2 | 1w',
    chords: 'I | I | I | I | IV | I | II7 | V | I | I | I | I | IV | I | V | I',
    phrases: [4, 8, 12],
    level: 3,
    style: 'holiday',
  },
  {
    id: 'auld',
    title: { en: 'Auld Lang Syne', he: 'אולד לאנג סיין' },
    credit: 'Scottish traditional',
    meter: 4,
    key: 0,
    melody: "rh. 5, | 1q. 1e 1 3 | 2q. 1e 2 3 | 1q. 1e 3 5 | 6h. 6 | 5q. 3e 3 1 | 2q. 1e 2 3e 2e | 1q. 6,e 6, 5, | 1h. r",
    chords: 'V | I | V | I | IV | I | V | IV V | I',
    phrases: [5],
    level: 3,
    style: 'folk',
  },
  {
    id: 'amazing',
    title: { en: 'Amazing Grace (first half)', he: 'אמייזינג גרייס (חציה הראשון)' },
    credit: 'Traditional American melody (1835)',
    meter: 3,
    key: 0,
    melody: 'rh 5, | 1h 3e 1e | 3h 2 | 1h 6, | 5,h 5, | 1h 3e 1e | 3h 2 | 5h. | 5h.',
    chords: 'V | I | I | IV | I | I | I | V | V',
    phrases: [5],
    level: 3,
    style: 'spiritual',
  },
  {
    id: 'minuet-g',
    title: { en: 'Minuet in G', he: 'מנואט בסול מז׳ור' },
    credit: 'Christian Petzold (Notebook for Anna Magdalena Bach, 1725)',
    meter: 3,
    key: 7,
    melody: "5 1e 2e 3e 4e | 5 1 1 | 6 4e 5e 6e 7e | 1' 1 1 | 4 5e 4e 3e 2e | 3 4e 3e 2e 1e | 7, 1e 2e 3e 1e | 2h. | 5 1e 2e 3e 4e | 5 1 1 | 6 4e 5e 6e 7e | 1' 1 1 | 4 5e 4e 3e 2e | 3 4e 3e 2e 1e | 2 3e 2e 1e 7,e | 1h.",
    chords: 'I | I | IV | I | IV | I | V | V | I | I | IV | I | IV | I | V | I',
    phrases: [4, 8, 12],
    level: 4,
    style: 'classical',
  },
  {
    id: 'greensleeves',
    title: { en: 'Greensleeves', he: 'גרינסליבס' },
    credit: 'English traditional (16th c.)',
    meter: 3,
    minor: true,
    key: 9,
    melody: 'rh 1 | 3h 4 | 5q. 6e 5 | 4h 2 | 7,q. 1e 2 | 3h 1 | 1q. 7#,e 1 | 2h 7#, | 5,h 1 | 3h 4 | 5q. 6e 5 | 4h 2 | 7,q. 1e 2 | 3q. 2e 1 | 7#,q. 6#,e 7#, | 1h.',
    chords: 'i | III | VII | v | VI | III | i | V | i | III | VII | v | VI | i V | V | i',
    phrases: [8],
    level: 4,
    style: 'folk',
  },
  {
    id: 'canon-d',
    title: { en: 'Canon in D (the progression)', he: 'הקאנון ברה מז׳ור (מהלך האקורדים)' },
    credit: 'Johann Pachelbel (c. 1700)',
    meter: 4,
    key: 2,
    melody: "3'h 2'h | 1'h 7h | 6h 5h | 6h 7h | 3'h 2'h | 1'h 7h | 6h 5h | 6h 7h",
    chords: 'I V | vi iii | IV I | IV V | I V | vi iii | IV I | IV V',
    phrases: [4],
    level: 3,
    style: 'classical',
  },

  // ---- added 2026-11-08 (0.48): more children's, folk, spiritual, holiday, classical and dance tunes.
  // Every melody below is public domain (traditional, or the composer died more than 70 years ago and it was
  // published before 1931). Rhythms follow common public-domain editions; repeats are written out once.
  {
    id: 'hot-cross-buns',
    title: { en: 'Hot Cross Buns', he: 'לחמניות הצלב החמות' },
    credit: 'English traditional',
    meter: 4,
    key: 0,
    melody: '3 2 1h | 3 2 1h | 1e 1e 1e 1e 2e 2e 2e 2e | 3 2 1h',
    chords: 'I | I | I V | I',
    phrases: [2],
    level: 1,
    style: 'children',
  },
  {
    id: 'au-clair',
    title: { en: 'Au clair de la lune', he: 'או קלר דה לה לון' },
    credit: 'French traditional (18th c.)',
    meter: 4,
    key: 0,
    melody: '1 1 1 2 | 3h 2h | 1 3 2 2 | 1w | 1 1 1 2 | 3h 2h | 1 3 2 2 | 1w | 2 2 2 2 | 6,h 6,h | 2 1 7, 6, | 5,w | 1 1 1 2 | 3h 2h | 1 3 2 2 | 1w',
    chords: 'I | I V | I V | I | I | I V | I V | I | V | ii | II7 | V | I | I V | I V | I',
    phrases: [4, 8, 12],
    level: 1,
    style: 'children',
  },
  {
    id: 'alouette',
    title: { en: 'Alouette (refrain)', he: 'אלואט (הפזמון)' },
    credit: 'French-Canadian traditional',
    meter: 4,
    key: 0,
    melody: '1q. 2e 3 3 | 2e 1e 2e 3e 1 5, | 1q. 2e 3 3 | 2e 1e 2e 3e 1h',
    chords: 'I | V7 I | I | V7 I',
    phrases: [2],
    level: 2,
    style: 'folk',
  },
  {
    id: 'saints',
    title: { en: 'When the Saints Go Marching In', he: 'כשהקדושים צועדים (When the Saints)' },
    credit: 'African-American spiritual (traditional)',
    meter: 4,
    key: 0,
    melody: 'r 1 3 4 | 5w | r 1 3 4 | 5w | r 1 3 4 | 5h 3h | 1h 3h | 2w | r 3 3 2 | 1w | 3h 5h | 5 4h. | rh 3 4 | 5h 3h | 1h 2h | 1w',
    chords: 'I | I | I | I | I | I | I | V | I | I | I7 | IV | I | I | V7 | I',
    phrases: [4, 8, 12],
    level: 2,
    style: 'spiritual',
    // Played with a swing feel (the New Orleans way); the melody is the traditional one.
    feel: 'swing',
  },
  {
    id: 'michael-row',
    title: { en: 'Michael, Row the Boat Ashore', he: 'מייקל, חתור לחוף' },
    credit: 'African-American spiritual (Sea Islands, 1860s)',
    meter: 4,
    key: 2,
    melody: 'rh 1 3 | 5q. 3e 5e 6q. | 5h 3 5 | 6w | 5h 3 5 | 5q. 3e 4e 3q. | 2h 1 2 | 3h. 2 | 1h rh',
    chords: 'I | I | I | IV | I | I | V7 | I | I',
    phrases: [4],
    level: 2,
    style: 'spiritual',
  },
  {
    id: 'swing-low',
    title: { en: 'Swing Low, Sweet Chariot', he: 'סווינג לואו, סוויט צ׳ריוט' },
    credit: 'African-American spiritual (traditional)',
    meter: 4,
    key: 2,
    melody:
      '3 1h 3 | 1q. 1e 6,e 5,q. | 1e 1e 1e 1e 3e 3e 5 | 5w | 6e 5e 3h 5 | 1q. 1e 6,e 5,q. | 1e 1e 1e 1e 3e 3e 2 | 1h. 3 | 5 1e 5,e 1 1e 1e | 1e 1e 1 6,e 5,q. | 1e 1e 1e 1e 3e 3e 5 | 5h. 5 | 6e 5e 3 3 1 | 1e 1e 1e 1e 6,e 5,q. | 1e 1e 1e 1e 3e 3e 2 | 1w',
    chords: 'I | IV I | I | V7 | I | IV I | I V7 | I | I | IV V7 | I | V7 | I | IV I | I V7 | I',
    phrases: [4, 8, 12],
    level: 3,
    style: 'spiritual',
  },
  {
    id: 'clementine',
    title: { en: 'Oh My Darling, Clementine', he: 'קלמנטיין' },
    credit: 'American folk song (1884)',
    meter: 3,
    key: 2,
    melody: 'rh 1e. 1s | 1 5, 3e. 3s | 3 1 1e. 3s | 5q. 5e 4e 3e | 2h 2e. 3s | 4 4 3e. 2s | 3 1 1e. 3s | 2 5, 7,e 2e | 1h r',
    chords: 'I | I | I | I | V7 | V7 | I | V7 | I',
    phrases: [4],
    level: 2,
    style: 'folk',
  },
  {
    id: 'good-king',
    title: { en: 'Good King Wenceslas', he: 'המלך הטוב ואצלב' },
    credit: 'Piae Cantiones (1582), “Tempus adest floridum”',
    meter: 4,
    key: 0,
    melody: '1 1 1 2 | 1 1 5,h | 6, 5, 6, 7, | 1h 1h | 1 1 1 2 | 1 1 5,h | 6, 5, 6, 7, | 1h 1h | 5 4 3 2 | 3 2 1h | 6, 5, 6, 7, | 1h 1h | 5, 5, 6, 7, | 1 1 2h | 5 4 3 2 | 1h 4h | 1w',
    chords: 'I | I | IV V | I | I | I | IV V | I | V7 I | I | IV V | I | V | I V | V7 I | I IV | I',
    phrases: [4, 8, 12],
    level: 2,
    style: 'holiday',
  },
  {
    id: 'new-world',
    title: { en: 'Largo theme (New World Symphony)', he: 'נושא הלרגו (הסימפוניה „מן העולם החדש”)' },
    credit: 'Antonín Dvořák (1893)',
    meter: 4,
    key: 2,
    melody: '3q. 5e 5h | 3q. 2e 1h | 2q. 3e 5q. 3e | 2w | 3q. 5e 5h | 3q. 2e 1h | 2 3 2q. 1e | 1w',
    chords: 'I | I | V | V | I | I | V7 | I',
    phrases: [4],
    level: 2,
    style: 'classical',
  },
  {
    id: 'silent-night',
    title: { en: 'Silent Night', he: 'ליל שקט' },
    credit: 'Franz Xaver Gruber (1818)',
    meter: 3,
    key: 0,
    melody:
      "5q. 6e 5 | 3h. | 5q. 6e 5 | 3h. | 2'h 2' | 7h. | 1'h 1' | 5h. | 6h 6 | 1'q. 7e 6 | 5q. 6e 5 | 3h. | 6h 6 | 1'q. 7e 6 | 5q. 6e 5 | 3h. | 2'h 2' | 4'q. 2'e 7 | 1'h. | 3'h. | 1' 5 3 | 5q. 4e 2 | 1h.",
    chords: 'I | I | I | I | V7 | V7 | I | I | IV | IV | I | I | IV | IV | I | I | V7 | V7 | I | I | I | V7 | I',
    phrases: [4, 8, 12, 16, 20],
    level: 3,
    style: 'holiday',
  },
  {
    id: 'deck-halls',
    title: { en: 'Deck the Halls', he: 'דק דה הולז' },
    credit: 'Welsh traditional (Nos Galan)',
    meter: 4,
    key: 0,
    melody:
      "5q. 4e 3 2 | 1 2 3 1 | 2e 3e 4e 2e 3q. 2e | 1 7, 1h | 5q. 4e 3 2 | 1 2 3 1 | 2e 3e 4e 2e 3q. 2e | 1 7, 1h | 2q. 3e 4 2 | 3q. 4e 5 2 | 3e 4e 5 6e 7e 1' | 7 6 5h | 5q. 4e 3 2 | 1 2 3 1 | 6e 6e 6e 6e 5q. 4e | 3 2 1h",
    chords: 'I | I | V7 I | V I | I | I | V7 I | V I | V | I V | I II7 | V | I | I | IV V7 | I',
    phrases: [4, 8, 12],
    level: 3,
    style: 'holiday',
  },
  {
    id: 'we-wish',
    title: { en: 'We Wish You a Merry Christmas (verse)', he: 'וי ויש יו א מרי כריסמס (הבית)' },
    credit: 'English traditional',
    meter: 3,
    key: 0,
    melody: 'rh 5, | 1 1e 2e 1e 7,e | 6, 6, 6, | 2 2e 3e 2e 1e | 7, 5, 5, | 3 3e 4e 3e 2e | 1 6, 5,e 5,e | 6, 2 7, | 1h r',
    chords: 'V | I | IV | II7 | V | III7 | vi | IV V | I',
    phrases: [3, 5],
    level: 3,
    style: 'holiday',
  },
  {
    id: 'tannenbaum',
    title: { en: 'O Christmas Tree (O Tannenbaum)', he: 'או טננבאום' },
    credit: 'German folk song (Ernst Anschütz, 1824)',
    meter: 3,
    key: 7,
    melody:
      'rh 5, | 1e. 1s 1 2 | 3e. 3s 3q. 3e | 2e 3e 4 7, | 2 1 5, | 1e. 1s 1 2 | 3e. 3s 3q. 3e | 2e 3e 4 7, | 2 1 5 | 5e 3e 6q. 5e | 5e 4e 4q. 4e | 4e 2e 5q. 4e | 4e 3e 3 5, | 1e. 1s 1 2 | 3e. 3s 3q. 3e | 2e 3e 4 7, | 2 1 r',
    chords: 'V | I | I | V7 | I | I | I | V7 | I | I | ii | V7 | I | I | I | V7 | I',
    phrases: [5, 9, 13],
    level: 3,
    style: 'holiday',
  },
  {
    id: 'brahms-lullaby',
    title: { en: 'Brahms’ Lullaby (Wiegenlied)', he: 'שיר הערש של ברהמס' },
    credit: 'Johannes Brahms (1868)',
    meter: 3,
    key: 2,
    melody: "rh 3e 3e | 5q. 3e 3 | 5 r 3e 5e | 1' 7q. 6e | 6 5 2e 3e | 4 2 2e 3e | 4 r 2e 4e | 7e 6e 5 7 | 1' r 1e 1e | 1'h 6e 4e | 5h 3e 1e | 4 5 6 | 5h 1e 1e | 1'h 6e 4e | 5h 3e 1e | 4 3 2 | 1h r",
    chords: 'I | I | I | I | V7 | V7 | V7 | V7 | I | IV | I | IV | I | IV | I | V7 | I',
    phrases: [4, 8, 12],
    level: 3,
    style: 'classical',
  },
  {
    id: 'nachtmusik',
    title: { en: 'Eine kleine Nachtmusik (opening)', he: 'מוזיקת לילה זעירה (הפתיחה)' },
    credit: 'Wolfgang Amadeus Mozart (1787), Serenade K. 525',
    meter: 4,
    key: 7,
    melody: '1 re 5,e 1 re 5,e | 1e 5,e 1e 3e 5 r | 4 re 2e 4 re 2e | 4e 2e 7,e 2e 5, r',
    chords: 'I | I | V7 | V7',
    phrases: [2],
    level: 3,
    style: 'classical',
  },
  {
    id: 'korobeiniki',
    title: { en: 'Korobeiniki (the Tetris tune)', he: 'קורובייניקי (מנגינת טטריס)' },
    credit: 'Russian folk song (1861)',
    meter: 4,
    minor: true,
    key: 9,
    melody: "5 2e 3e 4 3e 2e | 1 1e 3e 5 4e 3e | 2q. 3e 4 5 | 3 1 1h | re 4 6e 1' 7e 6e | 5q. 3e 5 4e 3e | 2 2e 3e 4 5 | 3 1 1h",
    chords: 'V | i | V | i | iv | i | V | i',
    phrases: [4],
    level: 3,
    style: 'folk',
  },
  {
    id: 'hevenu',
    title: { en: 'Hevenu Shalom Aleichem', he: 'הבאנו שלום עליכם' },
    credit: 'Jewish traditional',
    meter: 2,
    minor: true,
    key: 2,
    melody: "re 5,e 1e 3e | 5h | 3q. 2e | 2e 1q. | re 1e 3e 5e | 1'h | 6q. 5e | 5e 4q. | re 4e 5e 6e | 5q. 2e | 5q. 4e | 4e 3q. | re 2e 3e 4e | 5 5 | 5 5 | 5e. 4s 3e 2e | 1h",
    chords: 'i | i | V7 | i | i | iv | iv | iv | iv | V7 | V7 | i | i | V7 | V7 | V7 | i',
    phrases: [5, 9, 13],
    level: 3,
    style: 'folk',
  },
  {
    id: 'cucaracha',
    title: { en: 'La Cucaracha', he: 'לה קוקרצ׳ה' },
    credit: 'Mexican traditional',
    meter: 4,
    key: 2,
    melody:
      're 5,q 5,e 1e 1e 3e 3e | 5q. 3q. r | re 5 6e 5e 4e 3e 5e | 4q. 2q. r | re 5,q 5,e 7,e 7,e 2e 2e | 4q. 2q. r | re 5 6e 5e 4e 3e 2e | 1h re 5,e 5,e 5,e | 1q. 3e re 5,e 5,e 5,e | 1q. 3q. r | re 1q 1e 7,e 7,e 6,e 6,e | 5,h re 5,e 5,e 5,e | 7,q. 2e re 5,e 5,e 5,e | 7,q. 2q. r | re 5 6e 5e 4e 3e 2e | 1h rh',
    chords: 'I | I | I | V7 | V7 | V7 | V7 | I | I | I | I | V | V7 | V7 | V7 | I',
    phrases: [4, 8, 12],
    level: 3,
    style: 'dance',
  },
  {
    id: 'simple-gifts',
    title: { en: 'Simple Gifts', he: 'סימפל גיפטס' },
    credit: 'Joseph Brackett, Shaker song (1848)',
    meter: 4,
    key: 2,
    melody:
      'rh. 5,e 5,e | 1 1e 2e 3e 1e 3e 4e | 5 5e 4e 3 2e 1e | 2 2 2 1 | 2e 3e 2e 7,e 5, 5,e 5,e | 1 1e 2e 3e 1e 3e 4e | 5 5e 4e 3 2e 1e | 2 2 3 3e 2e | 1 1 1h | 5h 3q. 2e | 3e 4e 3e 2e 1 1e 2e | 3 3e 4e 5 4e 3e | 2 5, 5, 5, | 1 1e 2e 3e 1e 3e 4e | 5 5e 4e 3 2e 1e | 2 2 3 3e 2e | 1 1 1h',
    chords: 'I | I | I | V | V | I | I | V I | I | I | I | I | V | I | I | V I | I',
    phrases: [5, 9, 13],
    level: 3,
    style: 'folk',
  },
  {
    id: 'oh-susanna',
    title: { en: 'Oh! Susanna', he: 'או סוזנה' },
    credit: 'Stephen Foster (1848)',
    meter: 2,
    key: 2,
    melody:
      'rq. 1s 2s | 3e 5e 5e. 6s | 5e 3e 1e. 2s | 3e 3e 2e 1e | 2q. 1s 2s | 3e 5e 5e. 6s | 5e 3e 1e. 2s | 3e 3e 2e 2e | 1 r | 4 4 | 6e 6 6e | 5e 5e 3e 1e | 2q. 1s 2s | 3e 5e 5e. 6s | 5e 3e 1e. 2s | 3e 3e 2e 2e | 1h',
    chords: 'I | I | I | I | V | I | I | I V7 | I | IV | IV | I | V7 | I | I | I V7 | I',
    phrases: [5, 9, 13],
    level: 3,
    style: 'folk',
  },
  {
    id: 'joy-world',
    title: { en: 'Joy to the World', he: 'ג׳וי טו דה וורלד' },
    credit: 'Lowell Mason (1839), after Handel',
    meter: 2,
    key: 2,
    melody:
      "1' 7e. 6s | 5q. 4e | 3 2 | 1q. 5e | 6q. 6e | 7q. 7e | 1'q. 1'e | 1'e 7e 6e 5e | 5e. 4s 3e 1'e | 1'e 7e 6e 5e | 5e. 4s 3e 3e | 3e 3e 3e 3s 4s | 5q. 4s 3s | 2e 2e 2e 2s 3s | 4q. 3s 2s | 1e 1' 6e | 5e. 4s 3e 4e | 3 2 | 1h",
    chords: 'I | I | V | I | IV | V | I | I | I | I | I | I | I | V | V7 | I | I | V | I',
    phrases: [4, 7, 11, 15],
    level: 4,
    style: 'holiday',
  },
  {
    id: 'mountain-king',
    title: { en: 'In the Hall of the Mountain King (opening)', he: 'בהיכל מלך ההרים (הפתיחה)' },
    credit: 'Edvard Grieg (1875), Peer Gynt',
    meter: 4,
    minor: true,
    key: 11,
    melody: "1e 2e 3e 4e 5e 3e 5 | 4#e 2e 4# 4e 2be 4 | 1e 2e 3e 4e 5e 3e 5e 1'e | 7e 5e 3e 5e 7h",
    chords: 'i | II bII | i | III',
    phrases: [2],
    level: 4,
    style: 'classical',
  },
  {
    id: 'fur-elise',
    title: { en: 'Für Elise (opening)', he: 'לאליזה (הפתיחה)' },
    credit: 'Ludwig van Beethoven (1810)',
    meter: 1.5,
    compound: true,
    minor: true,
    key: 9,
    melody: 'r 5s 4#s | 5s 4#s 5s 2s 4s 3s | 1e rs 3,s 5,s 1s | 2e rs 5,s 7#,s 2s | 3e rs 5,s 5s 4#s | 5s 4#s 5s 2s 4s 3s | 1e rs 3,s 5,s 1s | 2e rs 5,s 3s 2s | 1e r',
    chords: 'i | V | i | V | i | V | i | V | i',
    phrases: [5],
    level: 5,
    style: 'classical',
  },
  {
    id: 'washerwoman',
    title: { en: 'The Irish Washerwoman (first part)', he: 'הכובסת האירית (החלק הראשון)' },
    credit: 'Irish traditional jig',
    meter: 3,
    compound: true,
    key: 7,
    melody: 'rh 5e 4e | 3e 1e 1e 5,e 1e 1e | 3e 1e 3e 5e 4e 3e | 4e 2e 2e 6,e 2e 2e | 4e 2e 4e 6e 5e 4e | 3e 1e 1e 5,e 1e 1e | 3e 1e 3e 5e 4e 3e | 4e 3e 4e 2e 5e 4e | 3e 1e 1e 1q.',
    chords: 'I | I | I | V7 | V7 | I | I | IV V7 | I',
    phrases: [5],
    level: 5,
    style: 'dance',
  },
  // ---- added 2026-11-21: jazz-idiom originals (owner: "make them swing"). Written for The 7th Sense; every melody
  // below is our own and quotes no existing head — only the shared vocabulary of the style (blue notes, riffs over
  // I7–IV7, guide tones through ii–V–I). The first two are the easy versions: narrow range, mostly steps and thirds,
  // a clear quarter-note rhythm with a few swung eighths.
  {
    id: 'low-road-blues',
    title: { en: 'Low Road Blues', he: 'בלוז הדרך הנמוכה' },
    credit: 'Original, written for The 7th Sense (2026)',
    meter: 4,
    key: 0,
    // 12-bar blues, beginner: one riff on I7, the same rhythm on IV7 and V7; range C–A (a sixth).
    melody: '1 3e 5e 6 5 | 3h 1h | 1 3e 5e 6 5 | 3h. r | 4 6e 4e 6 4 | 6h 4h | 1 3e 5e 6 5 | 3h. r | 2 4e 5e 4 2 | 6h 4h | 3 2 1h | 1h rh',
    chords: 'I7 | I7 | I7 | I7 | IV7 | IV7 | I7 | I7 | V7 | IV7 | I7 | I7 V7',
    phrases: [4, 8],
    level: 1,
    style: 'blues',
    feel: 'swing',
    own: true,
    source: 'owner-allowed-2026-11-27',
  },
  {
    id: 'homeward',
    title: { en: 'Homeward', he: 'בדרך הביתה' },
    credit: 'Original, written for The 7th Sense (2026)',
    meter: 4,
    key: 5,
    // ii–V–I twice, beginner: chord tones on the strong beats, steps between them, home on the 3rd and the root; range B–A.
    melody: '4 3e 2e 1 2 | 4h 2h | 3 2e 1e 3 5 | 3h. r | 6 5e 4e 2 4 | 5 4 2 7, | 1h 3h | 1w',
    chords: 'ii7 | V7 | Imaj7 | Imaj7 | ii7 | V7 | Imaj7 | Imaj7',
    phrases: [4],
    level: 1,
    style: 'jazz',
    feel: 'swing',
    own: true,
    source: 'owner-allowed-2026-11-27',
  },
  {
    id: 'last-light',
    title: { en: 'Last Light', he: 'אור אחרון' },
    credit: 'Original, written for The 7th Sense (2026)',
    meter: 4,
    key: 3,
    // A ballad phrase, 8 bars: I–vi–ii–V, then iii–VI7–ii–V–I; long notes, every one a chord tone or a passing step.
    melody: '5h 3q. 2e | 1h 5,h | 6, 1 4 3 | 4w | 3h 5 3 | 1#h 6,h | 2 4 5 4 | 3w',
    chords: 'Imaj7 | vi7 | ii7 | V7 | iii7 | VI7 | ii7 V7 | Imaj7',
    phrases: [4],
    level: 2,
    style: 'jazz',
    feel: 'ballad',
    own: true,
    source: 'owner-allowed-2026-11-27',
  },
  {
    id: 'shade-tree',
    title: { en: 'Shade Tree Blues', he: 'בלוז בצל העץ' },
    credit: 'Original, written for The 7th Sense (2026)',
    meter: 4,
    key: 5,
    // 12-bar jazz blues head (quick change to IV7 in bar 2): a riff with the blue third (♭3 → 3), the riff up a 4th on
    // IV7, then a ii–V answer and a I–VI7–ii–V turnaround.
    melody: "re 5,e 7b,e 1e 3be 3e 1e 5,e | 1h rh | re 5,e 7b,e 1e 3be 3e 5e 7be | 1'h rh | re 1e 3be 4e 6be 6e 4e 1e | 4h rh | re 5,e 7b,e 1e 3be 3e 1e 5,e | 6,h rh | re 2e 4e 5e 6 4 | 5,q. 7,e 2 4 | 3 1 6, 5, | 2 4 7, 5,",
    chords: 'I7 | IV7 | I7 | I7 | IV7 | IV7 | I7 | VI7 | ii7 | V7 | I7 VI7 | ii7 V7',
    phrases: [4, 8],
    level: 3,
    style: 'blues',
    feel: 'swing',
    own: true,
    source: 'owner-allowed-2026-11-27',
  },
  {
    id: 'cellar-steps',
    title: { en: 'Cellar Steps', he: 'מדרגות למרתף' },
    credit: 'Original, written for The 7th Sense (2026)',
    meter: 4,
    minor: true,
    key: 0,
    // 12-bar minor blues head: a rising i7 arpeggio riff, the riff up a 4th on iv7, VI7–V7 and home.
    melody: "re 1e 3e 5e 7 5 | 6e 5e 3 1h | re 1e 3e 5e 7 1' | 7h. r | re 4e 6e 1'e 3' 1' | 2'e 1'e 6 4h | re 1e 3e 5e 7 5 | 3h rh | 6h 1' 6 | 5 4 2 7#, | 1 3e 5e 1'e 7e 5 | 1h. r",
    chords: 'i7 | i7 | i7 | i7 | iv7 | iv7 | i7 | i7 | VI7 | V7 | i7 | i7',
    phrases: [4, 8],
    level: 3,
    style: 'blues',
    feel: 'swing',
    own: true,
    source: 'owner-allowed-2026-11-27',
  },
  {
    id: 'rooftop-riff',
    title: { en: 'Rooftop Riff', he: 'ריף על הגג' },
    credit: 'Original, written for The 7th Sense (2026)',
    meter: 4,
    key: 7,
    // A riff tune, AABA in 16 bars: a two-bar riff over I–vi–ii–V, a bridge of secondary dominants III7–VI7–II7–V7
    // (each bar outlines its chord), and the riff home over iii7–VI7–ii7–V7–I.
    melody:
      "3e 5e re 3e 5 6e 5e | 1e 2e re 1e 6,h | 3e 5e re 3e 5 6e 5e | 2e 1e re 2e 5,h | 3e 5e re 3e 5 6e 5e | 1e 2e re 1e 6,h | 3e 5e re 3e 5 6e 5e | 2e 1e re 2e 5,h | 5#e 7e re 5#e 7h | 5e 3e re 5e 1#h | 1e 2e re 1e 4#h | 4e 2e re 4e 7,h | 3e 5e re 3e 5 6e 5e | 3e 5e re 3e 5 6e 5e | 1e 2e re 1e 6,h | 1h. r",
    chords: 'Imaj7 vi7 | ii7 V7 | Imaj7 vi7 | ii7 V7 | Imaj7 vi7 | ii7 V7 | Imaj7 vi7 | ii7 V7 | III7 | VI7 | II7 | V7 | Imaj7 vi7 | iii7 VI7 | ii7 V7 | Imaj7',
    phrases: [4, 8, 12],
    level: 3,
    style: 'jazz',
    feel: 'swing',
    own: true,
    source: 'owner-allowed-2026-11-27',
  },
  {
    id: 'ninth-street',
    title: { en: 'Ninth Street Walk', he: 'הליכה ברחוב התשיעי' },
    credit: 'Original, written for The 7th Sense (2026)',
    meter: 4,
    key: 10,
    // A ii–V–I line, twice: eighth-note lines through ii7 and V7 whose last note, the 7th of V7, resolves down a half
    // step to the 3rd of Imaj7 on the downbeat.
    melody: "2 4e 6e 1'e 7e 6e 5e | 2e 7,e 5,e 7,e 2e 5e 4 | 3q. 5e 7 5 | 3h rh | 1' 6e 4e 2e 1e 7,e 2e | 5,e 7,e 2e 4e 6 4 | 3e 5e 7e 2'e 1' 5 | 3h. r",
    chords: 'ii7 | V7 | Imaj7 | Imaj7 | ii7 | V7 | Imaj7 | Imaj7',
    phrases: [4],
    level: 4,
    style: 'jazz',
    feel: 'swing',
    own: true,
    source: 'owner-allowed-2026-11-27',
  },
];

export const songbookById = (id: string) => SONGBOOK.find((s) => s.id === id);
