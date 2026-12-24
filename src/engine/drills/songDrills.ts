// Song drills (owner 2026-11-07): practice real (public-domain) songs on the instrument, not only exercises —
// the melody (right hand / on the neck), the chords (left hand / strummed shapes) or both hands. Built on the drill
// creator's format, so the tempo ladder, the ✓/✗ marks, MIDI / microphone and the tab view all work unchanged.

import type { CustomDrill, Drill } from './types';
import { customToDrill, guitarTonic, tuningOfCustom } from './custom';
import { generateGuitar } from './guitar';
import { SONGBOOK, SONG_QUAL_IV, songChordParts, songChords, songNotes, songRange, songRestIn, songStart, type SongChord, type SongDef } from '../../content/songbook';
import { chordLabel } from './chartCells';
import { BOUNDARY_DEFAULTS } from '../registry/owner';
import type { MeterSpec } from './timeline';

export type SongPart = 'melody' | 'chords' | 'both';

const MAJ = [0, 2, 4, 5, 7, 9, 11];
const MIN = [0, 2, 3, 5, 7, 8, 10];

/** Semitones from the tonic → a creator degree (1 = tonic, 8 = an octave up, ≤ 0 below) + a ♯/♭ when off the scale. */
export function semiToDeg(semi: number, minor = false): { deg: number; alt?: -1 | 1 } {
  const scale = minor ? MIN : MAJ;
  const oct = Math.floor(semi / 12);
  const pc = semi - oct * 12;
  const i = scale.indexOf(pc);
  if (i >= 0) return { deg: i + 1 + 7 * oct };
  // Off the scale: a raised degree below it (♯4, ♯7 in minor …).
  const below = scale.filter((x) => x < pc).length - 1;
  return { deg: below + 1 + 7 * oct, alt: 1 };
}

type Row = CustomDrill['pattern'];
type Marks = NonNullable<CustomDrill['marks']>;

function melodyRow(s: SongDef): { row: Row; marks: Marks } {
  const row: Row = [];
  const marks: Marks = [];
  for (const n of songNotes(s)) {
    if (n.semi === null) {
      // A rest needs a note to hang on: the tonic, marked as a rest.
      row.push({ deg: 1, dur: n.beats, hand: 'R' });
      marks.push({ rest: true });
      continue;
    }
    const d = semiToDeg(n.semi, s.minor);
    row.push({ deg: d.deg, ...(d.alt ? { alt: d.alt } : {}), dur: n.beats, hand: 'R' });
    marks.push(null);
  }
  // The rest that fills up a pickup bar is not waited out: the take starts on the first sung note, in its pickup bar (songMeters).
  // A tune of ours that comes in after the beat (a blues riff) keeps its rest: that bar is the form's first one.
  if (!s.own) {
    while (marks.length && marks[0]?.rest) {
      row.shift();
      marks.shift();
    }
    // (a pickup that comes in after the click keeps the part of the beat it waits: the clicks stay on the tune's beats)
    const wait = songRestIn(s) - songStart(s);
    if (wait > 0) {
      row.unshift({ deg: 1, dur: wait, hand: 'R' });
      marks.unshift({ rest: true });
    }
  }
  return { row, marks };
}

/**
 * The song's bars (a hostile beginner review, 2026-12-24: with its leading rest dropped, a pickup stood on beat 1 and every
 * bar line of the tune came early; a tune in three was ruled in four). The pickup is a bar of its own, the rest are the
 * tune's meter: `meter` = beats a bar (a 3/8 tune two bars to a 6/8 one), `meters` = the plan with the pickup bar.
 */
export function songMeters(s: SongDef): Pick<Drill, 'meter' | 'meters'> {
  const bar = s.compound ? 3 : s.meter;
  const full: MeterSpec = s.compound ? { num: 6, den: 8, groups: [3, 3] } : { num: s.meter, den: 4 };
  const up = songRestIn(s) > 0 ? s.meter - songStart(s) : 0;
  if (!up) return s.compound ? { meter: bar, meters: [{ bar: 0, meter: full }] } : { meter: bar };
  // (a pickup as long as the bar is that bar)
  if (up >= bar) return { meter: bar };
  return { meter: bar, meters: [{ bar: 0, meter: { num: up, den: 4, pickup: true } }, { bar: 1, meter: full }] };
}

/** Left-hand chords: root–3rd–5th (–7th) as a block per chord, an octave below the tonic. */
function chordRow(s: SongDef, hand: 'L' | 'R'): Row {
  const row: Row = [];
  const pickup = songStart(s);
  for (const c of songChords(s)) {
    if (c.at + c.beats <= pickup) continue; // the pickup bar's chord is not played
    const tones = chordTonesClose(c);
    const beats = c.at < pickup ? c.at + c.beats - pickup : c.beats;
    tones.forEach((semi, i) => {
      const d = semiToDeg(semi, s.minor);
      row.push({ deg: d.deg, ...(d.alt ? { alt: d.alt } : {}), dur: i === tones.length - 1 ? beats : 0, hand });
    });
  }
  return row;
}

/** Chord tones in close position from the root (root 0–11 above the tonic), max 4 notes. */
function chordTonesClose(c: SongChord): number[] {
  const iv = SONG_QUAL_IV[c.quality];
  // Keep the root in the lower half so the block sits around the LH tonic.
  const root = c.root > 7 ? c.root - 12 : c.root;
  return iv.map((x) => root + x);
}

const bpmFor = (s: SongDef) => (s.level <= 2 ? 72 : s.level === 3 ? 80 : 88);

/** The song as a creator drill for the piano (or the melody on a guitar / bass neck). */
export function songCustom(s: SongDef, part: SongPart, instrument: 'piano' | 'guitar' | 'bass' = BOUNDARY_DEFAULTS.instrumentDefault): CustomDrill {
  const mel = melodyRow(s);
  const base: CustomDrill = {
    id: `song-${s.id}-${part}-${instrument}`.slice(0, 40),
    name: s.title.en,
    scale: s.minor ? 'natural' : 'major',
    pattern: mel.row,
    marks: mel.marks,
    sequenceSteps: 0,
    hands: 'R',
    createdAt: '2026-11-07T00:00:00.000Z',
    v: 2,
    keys: [s.key],
    minor: !!s.minor,
    startBpm: Math.round(bpmFor(s) * 0.75),
    goalBpm: bpmFor(s) + 20,
    instrument,
    inToday: false,
    inWorkout: false,
    inPath: false,
  };
  if (instrument !== 'piano') {
    // The tonic sits on the lowest string by default; a song that dips well below its tonic (Für Elise, a G-major
    // tune going down to D) would fall off the neck — move the tonic to the next string up until it fits.
    const tu = tuningOfCustom(base);
    const n = tu.open.length;
    const [lo] = songRange(s);
    for (let rs = n; rs >= 1; rs--) {
      if (guitarTonic({ ...base, rootString: rs }, s.key) + lo >= tu.open[n - 1]) return rs === n ? base : { ...base, rootString: rs };
    }
    return base;
  }
  if (part === 'melody') return base;
  if (part === 'chords') return { ...base, pattern: chordRow(s, 'L'), marks: undefined, hands: 'L', handsMode: 'L' };
  return { ...base, hands: 'RL', handsMode: 'independent', lh: chordRow(s, 'L') };
}

/** A runnable drill: piano parts and guitar melody through the creator; guitar chords as real strummed shapes. */
export function songDrill(s: SongDef, part: SongPart, instrument: 'piano' | 'guitar' | 'bass' = BOUNDARY_DEFAULTS.instrumentDefault): Drill {
  return { ...songDrillRaw(s, part, instrument), ...songMeters(s), chart: songChart(s) };
}

/** Chord names per bar ("C | F C | G7 C"), in the song's key. */
export function songChart(s: SongDef): string[] {
  const flats = [5, 10, 3, 8, 1].includes(s.key);
  const bars = s.chords.split('|').length;
  const cs = songChords(s);
  const cells = Array.from({ length: bars }, (_, b) => cs.filter((c) => Math.floor(c.at / s.meter + 1e-9) === b).map((c) => chordLabel(songChordParts(c, s.key, flats))).join(' '));
  // (a 3/8 tune: its bars in pairs, the pickup bar on its own)
  if (!s.compound || s.meter >= 3) return cells;
  const lead = songRestIn(s) > 0 ? cells.slice(0, 1) : [];
  const body = cells.slice(lead.length);
  return [...lead, ...Array.from({ length: Math.ceil(body.length / 2) }, (_, i) => body.slice(i * 2, i * 2 + 2).join(' '))];
}

function songDrillRaw(s: SongDef, part: SongPart, instrument: 'piano' | 'guitar' | 'bass'): Drill {
  if (instrument !== 'piano' && part === 'chords') {
    const i = SONGBOOK.indexOf(s);
    return generateGuitar({ family: 'g-chords', kind: 'song', key: s.key, hands: 'R', instrument: 'guitar', option: i });
  }
  const d0 = customToDrill(songCustom(s, part, instrument), s.key);
  // A swung tune (songbook `feel`): the 8th on the "and" is played and graded two thirds into the beat.
  const d = s.feel ? { ...d0, spec: { ...d0.spec, swing: true } } : d0;
  return { ...d, title: { en: `${s.title.en} · ${PART_NAME[part].en}`, he: `${s.title.he} · ${PART_NAME[part].he}` } };
}

export const PART_NAME: Record<SongPart, { en: string; he: string }> = {
  melody: { en: 'melody', he: 'מנגינה' },
  chords: { en: 'chords', he: 'אקורדים' },
  both: { en: 'both hands', he: 'שתי ידיים' },
};
