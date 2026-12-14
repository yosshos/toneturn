// A generated chord-tone pattern in the songbook's melody notation: for songs whose tune was written for the app and
// has no public-domain replacement (owner rule 2026-12-14: no Claude-composed music). It is not a tune: every bar is
// the arpeggio of that bar's chords (root, 3rd, 5th, 7th), quarter notes (half notes for a ballad), rising in even bars and falling in odd ones,
// ending on a held root. The rule is mechanical, so the pattern has no author and needs no rights.
import { parseChart } from './charts';
import { chordTones, type SongChord } from '../content/songbook';

/** One chord of a bar: its tones in semitones from the tonic (root first, ascending) and its length in beats. */
export interface PatternChord {
  tones: number[];
  beats: number;
}

const MAJ = [0, 2, 4, 5, 7, 9, 11];
const MIN = [0, 2, 3, 5, 7, 8, 10];

/** Semitones from the tonic -> a melody token body ("3b", "4#", "5'", "6,"), in the song's scale. */
export function degreeToken(semi: number, minor = false): string {
  const scale = minor ? MIN : MAJ;
  const oct = Math.floor(semi / 12);
  const r = semi - oct * 12;
  let d = scale.indexOf(r);
  let acc = '';
  if (d < 0) {
    const sharp = minor ? r === 4 : r === 1 || r === 6;
    const up = sharp ? -1 : scale.findIndex((x) => x - 1 === r);
    if (up >= 0) {
      d = up;
      acc = 'b';
    } else {
      d = scale.findIndex((x) => x + 1 === r);
      acc = '#';
    }
  }
  return `${d + 1}${acc}${oct > 0 ? "'".repeat(oct) : ','.repeat(-oct)}`;
}

const lenOf = (beats: number): string => (beats === 4 ? 'w' : beats === 3 ? 'h.' : beats === 2 ? 'h' : '');

/** The pattern of a song: `bars` = the chords of each bar (their beats add up to `meter`). */
export function arpeggioPattern(bars: PatternChord[][], meter: number, minor = false, half = false): string {
  return bars
    .map((chords, bi) => {
      if (bi === bars.length - 1) {
        const root = chords[chords.length - 1].tones[0];
        return `${degreeToken(root, minor)}${lenOf(meter)}`;
      }
      const out: string[] = [];
      const step = half ? 2 : 1;
      let at = 0;
      chords.forEach((c, ci) => {
        const n = Math.max(1, Math.round(c.beats / step));
        const seq = bi % 2 === 0 ? c.tones : [...c.tones].reverse();
        // half notes (a ballad): one tone a chord, each chord starting one tone further on
        for (let j = 0; j < n && at < meter; j++, at += step) out.push(degreeToken(seq[(half ? j + ci : j) % seq.length], minor) + (half ? 'h' : ''));
      });
      while (at < meter) {
        out.push(out[out.length - 1]);
        at += step;
      }
      return out.join(' ');
    })
    .join(' | ');
}

/** A chord's four chord tones (root, 3rd, 5th, 7th or 6th when it has one), the root placed within a tritone of the tonic. */
function tonesOf(root: number, iv: number[]): number[] {
  const r = root % 12 > 6 ? (root % 12) - 12 : root % 12;
  const third = iv.find((x) => x === 3 || x === 4) ?? iv.find((x) => x === 2 || x === 5) ?? 4;
  const fifth = iv.find((x) => x === 6 || x === 7 || x === 8) ?? 7;
  const seventh = iv.find((x) => x === 9 || x === 10 || x === 11);
  return [0, third, fifth, ...(seventh === undefined ? [] : [seventh])].map((x) => r + x);
}

/** The pattern of a voice song's chart (chord symbols in C, or C minor for a minor song, one bar per "|"). */
export function patternFromChart(chart: string, meter: number, minor = false, half = false): string {
  const p = parseChart(chart, meter);
  const bars: PatternChord[][] = Array.from({ length: p.bars }, () => []);
  for (const c of p.chords) bars[c.bar].push({ tones: tonesOf(c.root, c.iv), beats: c.beats });
  return arpeggioPattern(bars, meter, minor, half);
}

/** The pattern of a songbook song's chords (its Roman-numeral chart). */
export function patternFromSongChords(chords: SongChord[], bars: number, meter: number, minor = false): string {
  const out: PatternChord[][] = Array.from({ length: bars }, () => []);
  for (const c of chords) {
    const t = chordTones(c);
    const root = c.root > 6 ? c.root - 12 : c.root;
    out[Math.floor(c.at / meter + 1e-9)].push({ tones: t.map((x) => root + (x - c.root)), beats: c.beats });
  }
  return arpeggioPattern(out, meter, minor);
}
