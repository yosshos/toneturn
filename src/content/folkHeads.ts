// Melody-with-chords tunes: the public-domain folk songs, spirituals and Foster songs of the songbook (src/content/songbook.ts),
// re-spelled as Heads so the melody drills (harmonise a melody, the tune ladder, solo piano, chord-melody, embellish,
// reharm) run on them. Standards never carry a melody (owner 2026-12-14, memory standards-chords-only): every melody the
// app serves is one of these, or a PD head checked note for note, or a user's upload.
//
// Nothing here is written by the app: the notes are the songbook's (themselves checked against the public-domain print
// named in `credit`), converted mechanically to note names in the written key; a 4/4 tune keeps its bars, a 2/2 tune (two
// beats a bar) joins its bars in pairs. The chords are the songbook's roman numerals, coloured the jazz way (I as a 6th,
// IV as a maj7, V as a 7th, the minors as m7): chord progressions are not protected.
import { SONGBOOK, songChords, songNotes, type SongDef } from './songbook';
import type { Head } from './heads';

const FLAT_KEYS = new Set([1, 3, 5, 8, 10]);
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Tonic pitch-class → the key's spelling (flats for F, B♭, E♭, A♭, D♭ and their relative minors). */
const flatsFor = (s: SongDef): boolean => FLAT_KEYS.has(s.minor ? (s.key + 3) % 12 : s.key);

const noteName = (midi: number, flats: boolean): string => {
  const pc = ((midi % 12) + 12) % 12;
  return `${(flats ? FLAT_NAMES : SHARP_NAMES)[pc]}${Math.floor(midi / 12) - 1}`;
};
const beatsText = (b: number): string => (b === 1 ? '' : `:${b}`);

const QUALITY_SUFFIX = { maj: 'maj7', min: 'm7', dim: 'dim7', dom7: '7', min7: 'm7', maj7: 'maj7' } as const;

/** Chart text of one song: one entry per four-beat bar. */
function chartOf(s: SongDef, flats: boolean, join: number): string {
  const names = flats ? FLAT_NAMES : SHARP_NAMES;
  const bars: string[][] = [];
  for (const c of songChords(s)) {
    const bar = Math.floor(Math.round(c.at * 1e6) / 1e6 / (s.meter * join));
    (bars[bar] ??= []).push(
      `${names[(s.key + c.root) % 12]}${
        c.quality === 'maj' ? (c.root === 0 ? '6' : c.root === 7 ? '7' : 'maj7') : QUALITY_SUFFIX[c.quality]
      }`,
    );
  }
  // two songbook bars joined into one four-beat bar share it: drop the repeats
  return bars.map((b) => b.filter((x, i) => x !== b[i - 1]).join(' ')).join(' | ');
}

/** Melody text of one song in the written key, the tonic in the octave that keeps the tune around the middle of the keyboard. */
function melodyOf(s: SongDef, flats: boolean, join: number): string {
  const notes = songNotes(s);
  const semis = notes.filter((n) => n.semi !== null).map((n) => n.semi as number);
  const mid = (Math.min(...semis) + Math.max(...semis)) / 2;
  let tonic = 60 + s.key;
  while (tonic + mid > 73) tonic -= 12;
  while (tonic + mid < 61) tonic += 12;
  const bars: string[][] = [];
  for (const n of notes) {
    const bar = Math.floor(n.bar / join);
    (bars[bar] ??= []).push(n.semi === null ? `r${beatsText(n.beats)}` : `${noteName(tonic + n.semi, flats)}${beatsText(n.beats)}`);
  }
  return bars.map((b) => b.join(' ')).join(' | ');
}

export interface FolkSpec {
  id: string;
  /** Earliest US print known (a year no later than 1930) and the public-domain print the songbook names. */
  published: number;
  source: string;
  bpm: number;
  /** Section labels, in order, each of this many bars. */
  sections: { label: string; bars: number }[];
  /** Why the tune is fit to be a head: its form for the ladder. */
  form: Head['form'];
  /** A shorter title than the songbook's, when that one is too long for a drill title. */
  title?: { en: string; he: string };
  /** Played as a ballad (a slow tune) instead of swung. */
  feel?: 'swing' | 'ballad';
}

/** Whether a songbook tune can become a head: four-beat bars (or pairs of two-beat bars), a whole number of four-bar phrases, no pickup. */
export function folkFits(s: SongDef): boolean {
  if (s.own || s.pattern) return false;
  const join = s.meter === 4 ? 1 : s.meter === 2 ? 2 : 0;
  if (!join) return false;
  const notes = songNotes(s);
  const bars = Math.max(...notes.map((n) => n.bar)) + 1;
  if (bars % (4 * join) !== 0) return false;
  const first = notes[0];
  return first.semi !== null;
}

export function folkHead(spec: FolkSpec): Head {
  const s = SONGBOOK.find((x) => x.id === spec.id);
  if (!s) throw new Error(`folkHead: no songbook tune ${spec.id}`);
  if (!folkFits(s)) throw new Error(`folkHead: ${spec.id} does not fit the head format`);
  const join = s.meter === 4 ? 1 : 2;
  const flats = flatsFor(s);
  return {
    id: spec.id,
    title: spec.title ?? s.title,
    form: spec.form,
    sections: spec.sections,
    home: s.minor ? { key: s.key, minor: true } : { key: s.key },
    bpm: spec.bpm,
    feel: spec.feel ?? 'swing',
    chords: chartOf(s, flats, join),
    melody: melodyOf(s, flats, join),
    licence: { kind: 'pd-folk', credit: s.credit, published: spec.published, source: spec.source },
  };
}
