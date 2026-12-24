// SPEC-PRESENTATION-MODES §6 / PM8: one chord-label function. These pins were taken from the private `chordName`
// functions BEFORE they were folded into chartCells.ts `chordLabel`; the folded paths must give the same text
// (spelling ♭/♯ by key, ASCII where the module wrote ASCII, the quality suffix).
// Re-recorded 2026-12-24, the "lick key" lines alone: a phrase's chord is named in its key (E♭7 in C and D, never D#7; G♭7 in G♭), as its
// notes are (tests/encoreSpelling.test.ts). The same chords.
// And the "lick suffixes" line: the triads, 7sus4 and m(maj7) a phrase can now stand on, before the qualities pinned there (tests/encoreTriads.test.ts).
import { describe, expect, it } from 'vitest';
import { songChordParts, type SongChord } from '../src/content/songbook';
import { bassChordParts, type Q } from '../src/engine/drills/bass';
import { trackChordParts, type TrackQuality } from '../src/engine/chordTrack';
import { chordParts } from '../src/engine/chordFinder';
import { lickChordParts } from '../src/engine/encore/phrase';
import { chordLabel } from '../src/engine/drills/chartCells';
import { LICK_Q } from '../src/engine/licks';
import type { ChordQuality } from '../src/engine/chordRecognize';

const songName = (c: SongChord, tonic: number, flats: boolean) => chordLabel(songChordParts(c, tonic, flats));
const bassName = (key: number, c: [number, Q], home?: number) => chordLabel(bassChordParts(key, c, home));
const trackName = (s: { root: number | null; q: TrackQuality | null }) => chordLabel(trackChordParts(s) ?? '?');
const instName = (c: { root: number; quality: ChordQuality }) => chordLabel(chordParts(c));
const lickName = (c: [number, string, number], key: number) => chordLabel(lickChordParts(c, key));

const PCS = Array.from({ length: 12 }, (_, i) => i);
const SONG_Q: SongChord['quality'][] = ['maj', 'min', 'dim', 'dom7', 'min7', 'maj7'];
const BASS_Q: Q[] = ['M', 'm', '7', 'm7', 'maj7', 'm7b5', 'dim7'];
const TRACK_Q: TrackQuality[] = ['M', 'm', '7', 'maj7', 'm7'];
const INST_Q: ChordQuality[] = ['M', 'm', '7', 'maj7', 'm7', 'm7b5', 'dim7', 'sus2', 'sus4', '5', '9', 'add9'];

/** Every output of each label path over its whole domain, one line per (spelling, quality). */
const outputs = (): Record<string, string> => {
  const o: Record<string, string> = {};
  for (const flats of [false, true]) for (const q of SONG_Q) o[`song ${flats ? 'flats' : 'sharps'} ${q}`] = PCS.map((r) => songName({ root: r, quality: q, at: 0, beats: 1, label: '' }, 0, flats)).join(' ');
  for (const home of PCS) o[`bass home ${home}`] = PCS.map((pc) => bassName(0, [pc, 'M'], home)).join(' ');
  for (const q of BASS_Q) o[`bass ${q}`] = PCS.map((key) => bassName(key, [2, q])).join(' ');
  o['track ?'] = trackName({ root: null, q: 'M' }) + ' ' + trackName({ root: 0, q: null });
  for (const q of TRACK_Q) o[`track ${q}`] = PCS.map((root) => trackName({ root, q })).join(' ');
  for (const q of INST_Q) o[`inst ${q}`] = PCS.map((root) => instName({ root: root + 48, quality: q })).join(' ');
  for (const key of PCS) o[`lick key ${key}`] = PCS.map((r) => lickName([r, '7', 4], key)).join(' ');
  o['lick suffixes'] = [...Object.keys(LICK_Q), 'nope'].map((q) => lickName([0, q, 4], 0)).join(' ');
  return o;
};

describe('chord labels: the pinned outputs of the old chordName functions', () => {
  it('every label path gives the same text as before the fold', () => {
    expect(outputs()).toMatchSnapshot();
  });
});
