// Real music (owner 2026-12-01: a launch condition; docs/ZOOMOUT-PRODUCT-2026-12-01-A-pedagogy.md gaps 3–4,
// docs/SPEC-HOLISTIC-2.md §8). Two collections, every item with a rights record:
//
//  1. Public-domain tunes (`group: 'pd'`): compositions published in 1930 or earlier, so public domain in the US (rights
//     are judged by US law, owner 2026-11-22: a work published in year Y enters the US public domain on 1 January of
//     Y + 96; in 2026 that is every work published in 1930 or earlier). Each records its publication year and every
//     credited author with the year they died, which gives the region tier (§8.1): 1A = also out of copyright under
//     life + 70 (every author died 70+ years ago), 1B = US only. A tier only matters for a served MELODY; chord charts
//     serve everywhere. A melody is served only when it already exists in the app checked note for note (heads.ts,
//     against a Public Domain Mutopia source) or in the songbook; no melody is written from memory here.
//  2. A pop starter (`group: 'pop'`): 20 well-known teaching songs as CHORD CHARTS ONLY — chords, sections, key and
//     tempo. Chord progressions are not protected; lyrics and melodies are, so no lyric and no melody is stored, and the
//     title and artist are identifiers only. Every progression here is one I can state with confidence; a song whose
//     chart I was not sure of was left out.
//
// Recordings are never hosted: an official recording is only ever an embedded official video (officialRecordings.ts).
// Every chart is the app's own analysis (never copied from a fake book or a chord site) and waits for the owner's check
// (`chartChecked: false`), like the heads (§8.3: every chart has a provenance and a human verifier).

import type { ChartStyle } from '../engine/charts';
import { HEADS, type Head } from './heads';
import { SONGBOOK, songChordParts, songChords, type SongDef } from './songbook';
import { chordLabel } from '../engine/drills/chartCells';

type Bi = { en: string; he: string };

export interface RealAuthor {
  name: string;
  /** The year they died; null = unknown (traditional, attributed). */
  died: number | null;
}

export type RealRights =
  /** A public-domain composition (US: published ≥ 96 calendar years before the current year). */
  | {
      kind: 'pd-composition';
      /** A year by which the work was published (its first print, or an earlier year it is known in print). */
      published: number;
      /** Every credited author (composers and lyricists); empty for a traditional tune. */
      authors: RealAuthor[];
      traditional?: boolean;
      /** Where the publication year comes from, in one line. */
      basis: string;
    }
  /** A protected song used as a chord chart only: chords and structure, no lyric, no melody. */
  | { kind: 'chords-only'; note: string };

export interface RealSection {
  label: Bi;
  /** For the drum song form (drumSong.ts typed songs): what the section is. */
  kind: 'verse' | 'chorus' | 'bridge' | 'intro';
  /** The section's bars, charts.ts syntax ("|" between bars). */
  chords: string;
}

export interface RealTune {
  id: string;
  group: 'pd' | 'pop';
  title: Bi;
  /** pop only: the recording artist, as an identifier (no other information about the recording is stored). */
  artist?: string;
  /** The chart's key (the recording's key for pop; the lead-sheet key for a PD tune). */
  home: { key: number; minor?: boolean };
  /** The chart tempo (♩, about the recording's for pop). */
  bpm: number;
  style: ChartStyle;
  form: Bi;
  sections: RealSection[];
  rights: RealRights;
  /** The served melody, when one exists in the app (a head checked note for note, or a songbook tune). */
  melody?: { from: 'head' | 'songbook'; id: string };
  /** The repertoire tab it sits in (1 Foundations … 4 Advanced). */
  tab: 1 | 2 | 3 | 4;
  /** The chart has been checked by the owner (SPEC-HOLISTIC-2 §8.3). */
  chartChecked: boolean;
}

/** The current US public-domain cutoff: works published in this year or earlier are PD (17 U.S.C. §304, 95 years). */
export const usPdCutoff = (year = new Date().getFullYear()): number => year - 96;
/** Is the composition public domain in the US in `year`? (chords-only items are not PD claims.) */
export const isUsPd = (r: RealRights, year = new Date().getFullYear()): boolean => r.kind === 'pd-composition' && r.published <= usPdCutoff(year);
/**
 * The region tier of a PD composition (§8.1): 1A when every credited author died at least 70 full years ago (or the
 * tune is traditional with no known author), else 1B (US only). null for a chords-only item.
 */
export function rightsTier(r: RealRights, year = new Date().getFullYear()): '1A' | '1B' | null {
  if (r.kind !== 'pd-composition') return null;
  if (!r.authors.length) return r.traditional ? '1A' : '1B';
  return r.authors.every((a) => a.died !== null && a.died <= year - 71) ? '1A' : '1B';
}

const B = (en: string, he: string): Bi => ({ en, he });
const VERSE = B('Verse', 'בית');
const CHORUS = B('Chorus', 'פזמון');
const LOOP = B('Verse and chorus', 'בית ופזמון');
const sec = (label: Bi, kind: RealSection['kind'], chords: string): RealSection => ({ label, kind, chords });
const LOOP_FORM = B('One progression throughout', 'מהלך אחד לאורך כל השיר');

// ───────────────────────────── public-domain tunes ─────────────────────────────

const HEAD_SRC = 'heads.ts license (publication year from docs/research/STANDARDS_LEGAL.md §2.1)';
/** A PD tune whose chart (and melody, when served) is a head of heads.ts. */
function fromHead(id: string, tab: RealTune['tab'], formEn: string, formHe: string): RealTune {
  const h = HEADS.find((x) => x.id === id) as Head;
  const pd = h.licence.kind === 'pd-worldwide' ? h.licence : h.licence.kind === 'chart-only' ? h.licence.pd : undefined;
  if (!pd) throw new Error(`realMusic: ${id} is not a PD head`);
  const bars = h.chords.split('|').map((x) => x.trim());
  let at = 0;
  const sections = h.sections.map((s) => {
    const chords = bars.slice(at, at + s.bars).join(' | ');
    at += s.bars;
    return sec(B(s.label, s.label), /^b/i.test(s.label) ? 'bridge' : /refrain/i.test(s.label) ? 'chorus' : 'verse', chords);
  });
  return {
    id: h.id,
    group: 'pd',
    title: h.title,
    home: h.home,
    bpm: h.bpm,
    style: h.feel === 'ballad' ? 'ballad' : 'swing',
    form: B(formEn, formHe),
    sections,
    rights: { kind: 'pd-composition', published: pd.published, authors: pd.composers.map((c) => ({ name: c.name, died: c.died })), basis: pd.source.startsWith('https://') ? `${pd.published} print (${pd.source.split(' ')[0]})` : HEAD_SRC },
    ...(h.melody ? { melody: { from: 'head' as const, id: h.id } } : {}),
    tab,
    chartChecked: false,
  };
}

/** The chart text of a songbook tune, bar by bar in its key. */
function songbookChart(s: SongDef): string {
  const flats = [5, 10, 3, 8, 1].includes(s.key);
  const bars = s.chords.split('|').length;
  const cs = songChords(s);
  return Array.from({ length: bars }, (_, b) => cs.filter((c) => Math.floor(c.at / s.meter + 1e-9) === b).map((c) => chordLabel(songChordParts(c, s.key, flats))).join(' ') || '%').join(' | ');
}
/** A PD tune whose melody and chords are a songbook tune (4/4 only: the chart player's meter). */
function fromSongbook(id: string, published: number, basis: string, tab: RealTune['tab'], style: ChartStyle, bpm: number, formEn: string, formHe: string): RealTune {
  const s = SONGBOOK.find((x) => x.id === id) as SongDef;
  if (s.meter !== 4) throw new Error(`realMusic: ${id} is not in 4/4`);
  return {
    id: `sb-${s.id}`,
    group: 'pd',
    title: s.title,
    home: { key: s.key, ...(s.minor ? { minor: true } : {}) },
    bpm,
    style,
    form: B(formEn, formHe),
    sections: [sec(B('Song', 'שיר'), 'verse', songbookChart(s))],
    rights: { kind: 'pd-composition', published, authors: [], traditional: true, basis },
    melody: { from: 'songbook', id: s.id },
    tab,
    chartChecked: false,
  };
}

const RHY_A1 = 'Bb G7 | Cm7 F7 | Bb G7 | Cm7 F7 | Bb Bb7 | Eb Edim7 | Bb G7 | Cm7 F7';
const RHY_A2 = 'Bb G7 | Cm7 F7 | Bb G7 | Cm7 F7 | Bb Bb7 | Eb Edim7 | Cm7 F7 | Bb';
const FIVE_A = 'C | E7 | A7 | A7 | D7 | G7 | C | G7';

export const PD_TUNES: RealTune[] = [
  fromSongbook('swing-low', 1872, 'Fisk Jubilee Singers, "Jubilee Songs" (1872); traditional spiritual (attributed to Wallace Willis)', 1, 'ballad', 72, 'Song, 16 bars', 'שיר, 16 תיבות'),
  fromSongbook('michael-row', 1867, '"Slave Songs of the United States" (1867); traditional spiritual', 1, 'swing', 96, 'Song, 8 bars and a pickup', 'שיר, 8 תיבות ואנקרוזה'),
  fromSongbook('auld', 1799, 'Scottish traditional air, in print by 1799 (G. Thomson, Select Scottish Airs)', 1, 'ballad', 72, 'Verse, 8 bars and a pickup', 'בית, 8 תיבות ואנקרוזה'),
  fromHead('hard-times', 2, 'Verse and refrain, 16 bars', 'בית ופזמון, 16 תיבות'),
  fromHead('music-in-the-air', 2, 'Song, 16 bars', 'שיר, 16 תיבות'),
  fromHead('indiana', 3, 'ABAC, 32 bars', 'ABAC, ‏32 תיבות'),
  fromHead('love-me-or-leave-me', 3, 'AABA, 32 bars', 'AABA, ‏32 תיבות'),
  fromHead('mean-to-me', 3, 'AABA, 32 bars', 'AABA, ‏32 תיבות'),
  fromHead('my-blue-heaven', 3, 'AABA, 32 bars', 'AABA, ‏32 תיבות'),
  {
    id: 'five-foot-two',
    group: 'pd',
    title: B('Five Foot Two, Eyes of Blue', 'Five Foot Two, Eyes of Blue'),
    home: { key: 0 },
    bpm: 160,
    style: 'swing',
    form: B('AABA, 32 bars; the bridge walks the dominants E7–A7–D7–G7', 'AABA, ‏32 תיבות; הגשר הולך בדומיננטים E7–A7–D7–G7'),
    sections: [sec(B('A', 'A'), 'verse', FIVE_A), sec(B('A', 'A'), 'verse', FIVE_A), sec(B('B', 'B'), 'bridge', 'E7 | E7 | A7 | A7 | D7 | D7 | G7 | G7'), sec(B('A', 'A'), 'verse', 'C | E7 | A7 | A7 | D7 | G7 | C | C')],
    rights: { kind: 'pd-composition', published: 1925, authors: [{ name: 'Ray Henderson', died: 1970 }, { name: 'Sam M. Lewis', died: 1959 }, { name: 'Joe Young', died: 1939 }], basis: 'Published 1925 (Leo Feist)' },
    tab: 3,
    chartChecked: false,
  },
  {
    id: 'i-got-rhythm',
    group: 'pd',
    title: B('I Got Rhythm', 'I Got Rhythm'),
    home: { key: 10 },
    bpm: 170,
    style: 'swing',
    form: B('AABA, 32 bars (the jazz form; the 1930 song adds a 2-bar tag)', 'AABA, ‏32 תיבות (צורת הג׳אז; השיר מ־1930 מוסיף סיומת של 2 תיבות)'),
    sections: [sec(B('A', 'A'), 'verse', RHY_A1), sec(B('A', 'A'), 'verse', RHY_A2), sec(B('B', 'B'), 'bridge', 'D7 | D7 | G7 | G7 | C7 | C7 | F7 | F7'), sec(B('A', 'A'), 'verse', RHY_A2)],
    rights: { kind: 'pd-composition', published: 1930, authors: [{ name: 'George Gershwin', died: 1937 }, { name: 'Ira Gershwin', died: 1983 }], basis: 'Published 1930 (Girl Crazy, New World Music); US public domain since 1 January 2026' },
    tab: 4,
    chartChecked: false,
  },
];

// ───────────────────────────── the pop starter: chords only ─────────────────────────────

const CHORDS_ONLY: RealRights = { kind: 'chords-only', note: 'Chord progression and structure only; no lyric and no melody is stored or shown. Title and artist are identifiers.' };
const pop = (id: string, title: string, artist: string, home: RealTune['home'], bpm: number, style: ChartStyle, sections: RealSection[], form: Bi = LOOP_FORM): RealTune => ({
  id,
  group: 'pop',
  title: B(title, title),
  artist,
  home,
  bpm,
  style,
  form,
  sections,
  rights: CHORDS_ONLY,
  tab: 1,
  chartChecked: false,
});
const VC = B('Verse, then chorus', 'בית, ואז פזמון');

export const POP_STARTER: RealTune[] = [
  pop('let-it-be', 'Let It Be', 'The Beatles', { key: 0 }, 72, 'pop', [sec(VERSE, 'verse', 'C G | Am F | C G | F C'), sec(CHORUS, 'chorus', 'Am G | F C | C G | F C')], VC),
  pop('stand-by-me', 'Stand By Me', 'Ben E. King', { key: 9 }, 118, 'pop', [sec(LOOP, 'verse', 'A | A | F#m | F#m | D | E | A | A')]),
  pop('knockin', "Knockin' on Heaven's Door", 'Bob Dylan', { key: 7 }, 68, 'pop', [sec(LOOP, 'verse', 'G | D | Am | Am | G | D | C | C')]),
  pop('with-or-without-you', 'With or Without You', 'U2', { key: 2 }, 110, 'rock', [sec(LOOP, 'verse', 'D | A | Bm | G')]),
  pop('no-woman-no-cry', 'No Woman, No Cry', 'Bob Marley & The Wailers', { key: 0 }, 78, 'pop', [sec(LOOP, 'verse', 'C G/B | Am F | C F | C G')]),
  pop('twist-and-shout', 'Twist and Shout', 'The Beatles', { key: 2 }, 124, 'rock', [sec(LOOP, 'verse', 'D G | A | D G | A')]),
  pop('la-bamba', 'La Bamba', 'Ritchie Valens', { key: 0 }, 150, 'rock', [sec(LOOP, 'verse', 'C F | G | C F | G')]),
  pop('louie-louie', 'Louie Louie', 'The Kingsmen', { key: 9 }, 118, 'rock', [sec(LOOP, 'verse', 'A D | Em D | A D | Em D')]),
  pop('wild-thing', 'Wild Thing', 'The Troggs', { key: 9 }, 106, 'rock', [sec(LOOP, 'verse', 'A D | E D | A D | E D')]),
  pop('dont-stop-believin', "Don't Stop Believin'", 'Journey', { key: 4 }, 119, 'rock', [sec(LOOP, 'verse', 'E B | C#m A | E B | G#m A')]),
  pop('im-yours', "I'm Yours", 'Jason Mraz', { key: 11 }, 150, 'pop', [sec(LOOP, 'verse', 'B | F# | G#m | E')]),
  pop('zombie', 'Zombie', 'The Cranberries', { key: 4, minor: true }, 84, 'rock', [sec(LOOP, 'verse', 'Em | C | G | D/F#')]),
  pop('save-tonight', 'Save Tonight', 'Eagle-Eye Cherry', { key: 9, minor: true }, 120, 'pop', [sec(LOOP, 'verse', 'Am F | C G | Am F | C G')]),
  pop('viva-la-vida', 'Viva la Vida', 'Coldplay', { key: 8 }, 138, 'pop', [sec(LOOP, 'verse', 'Db | Eb | Ab | Fm')]),
  pop('get-lucky', 'Get Lucky', 'Daft Punk', { key: 11, minor: true }, 116, 'pop', [sec(LOOP, 'verse', 'Bm7 | D | F#m7 | E')]),
  pop('hotel-california', 'Hotel California', 'Eagles', { key: 11, minor: true }, 74, 'rock', [sec(VERSE, 'verse', 'Bm | F# | A | E | G | D | Em | F#')], B('Verse progression (8 bars)', 'מהלך הבית (8 תיבות)')),
  pop('creep', 'Creep', 'Radiohead', { key: 7 }, 92, 'rock', [sec(LOOP, 'verse', 'G | B | C | Cm')]),
  pop('shape-of-you', 'Shape of You', 'Ed Sheeran', { key: 1, minor: true }, 96, 'pop', [sec(LOOP, 'verse', 'C#m | F#m | A | B')]),
  pop('despacito', 'Despacito', 'Luis Fonsi', { key: 11, minor: true }, 89, 'pop', [sec(LOOP, 'verse', 'Bm | G | D | A')]),
  pop('wonderful-tonight', 'Wonderful Tonight', 'Eric Clapton', { key: 7 }, 96, 'ballad', [sec(VERSE, 'verse', 'G | D/F# | C | D')], B('Verse progression (4 bars)', 'מהלך הבית (4 תיבות)')),
];

/** Every real-music item: the PD tunes, then the pop starter (ids are unique across both). */
export const REAL_TUNES: RealTune[] = [...PD_TUNES, ...POP_STARTER];
export const realTuneById = (id: string): RealTune | undefined => REAL_TUNES.find((t) => t.id === id);
/** One chorus of the chart (every section in order), charts.ts syntax. */
export const realTuneText = (t: Pick<RealTune, 'sections'>): string => t.sections.map((s) => s.chords).join(' | ');
