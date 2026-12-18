// The classical piano library (RESEARCH-CLASSICAL-PIECES-2026-12-01, owner 2026-12-01): every item's metadata and
// rights record (engine/library/schema.ts), where its notes come from, and the loader. It is seeded with the nine
// excerpts already engraved in content/classicalPD.ts; new pieces arrive as checked MusicXML files in
// src/content/library/ (scripts/library-check.ts runs the import pipeline on them) once the owner approves the sources.
//
// Publication years: `published` is the earliest year we can stand behind — the first edition where it is well known,
// otherwise the dated public-domain edition the notes were checked against (`publishedBasis` says which). Either way
// it is the year the US rule is checked on.

import { admit, type LibraryItem, type LibraryMeta } from '../engine/library/schema';
import type { Piece } from '../engine/piece/score';
import { parseMusicXml } from '../engine/piece/score';
import { pdPiece, pdToPiece, PD_PIECES } from './classicalPD';
import { MUTOPIA_META } from './library/mutopia';
import { VERIFIED_LABELS } from './library/pieceLabels';
import { GUITAR_META } from './guitarLibrary';
import { IMSLP_OMR_META } from './library/imslpOmr';
import { PDMX_META } from './library/pdmx';
import { CHORALE_META } from './library/chorales';
import { SCAN_META } from './library/scanChecked';
import { SCAN_CLASSICAL_META } from './library/scanClassical';
import { SCAN_JAZZROOTS_META } from './library/scanJazzRoots';
import { pieceInstrument } from '../engine/piece/instrument';

const pd = (id: string) => {
  const p = pdPiece(id);
  if (!p) throw new Error(`classicalLibrary: no seed excerpt ${id}`);
  return p;
};
/** A seed excerpt's record: names, dates, source and tempo from classicalPD.ts, the rest given here. */
function seed(id: string, m: Omit<LibraryMeta, 'id' | 'instrument' | 'composer' | 'title' | 'catalogue' | 'composerBorn' | 'composerDied' | 'sourceUrl' | 'sourceEdition' | 'licence' | 'excerpt' | 'tempo' | 'notes' | 'style'>): LibraryMeta {
  const p = pd(id);
  return {
    id,
    instrument: 'piano',
    composer: p.composer,
    title: p.title,
    catalogue: p.work,
    composerBorn: p.born,
    composerDied: p.died,
    sourceUrl: p.source.url,
    sourceEdition: `${p.source.edition}; ${p.source.checked}`,
    // our own engraving, checked against a Mutopia file marked "Public Domain"
    licence: p.source.licence,
    excerpt: p.excerpt,
    tempo: Math.round(p.tempo * (4 / p.unit)),
    style: 'classical',
    notes: { kind: 'pd', id },
    ...m,
  };
}

export const LIBRARY_META: LibraryMeta[] = [
  seed('ode-to-joy', { type: 'piece', composerKey: 'Beethoven', level: 1, published: 1826, publishedBasis: 'Symphony No. 9, first edition (Schott, 1826)', technique: ['five-finger', 'legato'], essential: false, qa: 'checked', timing: 'strict', period: 'classical' }),
  seed('minuet-g', { type: 'piece', composerKey: 'Petzold', level: 1, published: 1899, publishedBasis: 'Bach-Gesellschaft edition (1851–1899): the latest possible year', technique: ['independence', 'five-finger', 'legato'], essential: true, qa: 'checked', timing: 'strict', period: 'baroque' }),
  seed('la-candeur', { type: 'etude', part: 'figures', composerKey: 'Burgmüller', level: 2, published: 1900, publishedBasis: 'Collection Litolff edition (19th century): the latest possible year', technique: ['broken-chords', 'legato', 'voicing'], family: 'arpeggios', essential: true, qa: 'checked', timing: 'flexible', period: 'romantic' }),
  seed('clementi-36-1', { type: 'piece', composerKey: 'Clementi', level: 3, published: 1893, publishedBasis: 'Sonatina Album, G. Schirmer (1893)', technique: ['scales', 'alberti', 'staccato'], essential: true, qa: 'checked', timing: 'strict', period: 'classical' }),
  seed('fur-elise', { type: 'piece', composerKey: 'Beethoven', level: 4, published: 1867, publishedBasis: 'first edition (Nohl, 1867); notes checked against Breitkopf & Härtel (1888)', technique: ['broken-chords', 'legato'], essential: true, qa: 'checked', timing: 'strict', period: 'classical' }),
  seed('prelude-c', { type: 'piece', composerKey: 'Bach', level: 5, published: 1801, publishedBasis: 'Well-Tempered Clavier I, first editions (1801)', technique: ['broken-chords', 'held-notes', 'legato'], essential: true, qa: 'checked', timing: 'strict', period: 'baroque' }),
  seed('invention-8', { type: 'piece', composerKey: 'Bach', level: 6, published: 1899, publishedBasis: 'Bach-Gesellschaft edition (1851–1899): the latest possible year', technique: ['counterpoint', 'independence', 'staccato'], essential: true, qa: 'checked', timing: 'strict', period: 'baroque' }),
  seed('invention-13', { type: 'piece', composerKey: 'Bach', level: 7, published: 1899, publishedBasis: 'Bach-Gesellschaft edition (1851–1899): the latest possible year', technique: ['counterpoint', 'broken-chords'], essential: false, qa: 'checked', timing: 'strict', period: 'baroque' }),
  seed('prelude-c-minor', { type: 'piece', composerKey: 'Bach', level: 8, published: 1866, publishedBasis: 'Breitkopf & Härtel (1866)', technique: ['velocity', 'broken-chords', 'independence'], essential: false, qa: 'checked', timing: 'strict', period: 'baroque' }),
  // the Mutopia pieces: complete scores, converted from LilyPond + MIDI and cross-checked (content/library/mutopia.ts)
  ...MUTOPIA_META,
  // études read by optical music recognition from typeset IMSLP editions, cross-checked (content/library/imslpOmr.ts)
  ...IMSLP_OMR_META,
  // MuseScore.com CC0 scores from the PDMX dataset, 'unverified-edition' (content/library/pdmx.ts)
  ...PDMX_META,
  // Bach chorale starter set: DCML notes, semitone spots checked on the Breitkopf scan, 'unverified-edition' (content/library/chorales.ts)
  ...CHORALE_META,
  // transcribed from public-domain scans and checked bar by bar against them by hand (content/library/scanChecked.ts)
  ...SCAN_META,
  // the classical shelf (2026-12-09): more pieces and studies read from public-domain scans by hand (content/library/scanClassical.ts)
  ...SCAN_CLASSICAL_META,
  // the jazz roots shelf (2026-12-10): first-edition scans the owner downloaded, read by hand (content/library/scanJazzRoots.ts)
  ...SCAN_JAZZROOTS_META,
  // the guitar library (Beta): the Mutopia rows of docs/GUITAR-CATALOGUE-2026-12-02.md (owner OK 2026-12-03)
  ...GUITAR_META,
];

/**
 * Engraved excerpts that are the opening of a complete Mutopia piece in the library (full piece id → excerpt id). The
 * excerpt's bars are the full piece's first bars, bar for bar (tests/classicalExcerpts.test.ts checks every pair), so
 * the library lists the full piece once; the excerpt's record stays, because a learner's stored progress points at it
 * (StoredPiece.libId) and the keys path's k-classic ladder plays it. Opening the full piece carries what was learned on
 * the excerpt (engine/piece/excerpt.ts); the excerpt's own record and progress are never changed.
 */
export const FULL_PIECE_EXCERPT: Readonly<Record<string, string>> = {
  'minuet-g-anh114': 'minuet-g',
  'burgmuller-100-01': 'la-candeur',
  'clementi-36-1-i': 'clementi-36-1',
  'fur-elise-full': 'fur-elise',
  'wtc1-prelude-c': 'prelude-c',
  'bach-invention-08': 'invention-8',
  'bach-invention-13': 'invention-13',
  'wtc1-prelude-c-minor': 'prelude-c-minor',
};
const EXCERPT_FULL: Record<string, string> = Object.fromEntries(Object.entries(FULL_PIECE_EXCERPT).map(([full, ex]) => [ex, full]));

/** Every admitted record (lookups: stored progress may point at a record that is not listed). A record whose level is
 *  checked (content/library/pieceLabels.ts VERIFIED_LABELS: a board listing or a Henle level) carries that level, so the
 *  library lists, filters and orders it where the engine credits it (REPERTOIRE-GAPS-2026-12-13 §1: 68 records listed
 *  one or more levels away from their checked label, e.g. BWV Anh. 114 at Level 1 beside Köhler op. 190 no. 27, though
 *  RCM lists it a level higher). */
export const LIBRARY_ALL: LibraryItem[] = admit(LIBRARY_META).map((x) => {
  const v = VERIFIED_LABELS[x.id];
  return v && v.level !== x.level ? { ...x, level: v.level, levelBasis: `${v.ref} (checked ${v.checked}); record hint was Level ${x.level}` } : x;
});
/** The full piece that lists an excerpt in the library (when it is admitted). */
export const fullPieceOf = (excerptId: string): string | null => (EXCERPT_FULL[excerptId] && LIBRARY_ALL.some((x) => x.id === EXCERPT_FULL[excerptId]) ? EXCERPT_FULL[excerptId] : null);
/** The engraved excerpt of a full piece, if there is one. */
export const excerptOf = (fullId: string): string | null => FULL_PIECE_EXCERPT[fullId] ?? null;
/** The library as shown: only items with a valid rights record and schema (the guard test fails on any other), each
 *  work once — an excerpt whose full piece is in the library is listed as that full piece. */
export const LIBRARY: LibraryItem[] = LIBRARY_ALL.filter((x) => !fullPieceOf(x.id));
export const libraryItem = (id: string): LibraryItem | undefined => LIBRARY_ALL.find((x) => x.id === id);
/** One instrument's library (the piano library, or the guitar library). */
export const libraryFor = (instrument: LibraryItem['instrument']): LibraryItem[] => LIBRARY.filter((x) => x.instrument === instrument);
/** The credits page's sheet-music list: every listed piece whose edition asks for credit (CC BY), with its line. */
export const libraryCredits = (): { id: string; instrument: LibraryItem['instrument']; title: LibraryItem['title']; composer: LibraryItem['composer']; attribution: string }[] =>
  LIBRARY.filter((x) => x.attribution?.trim()).map((x) => ({ id: x.id, instrument: x.instrument, title: x.title, composer: x.composer, attribution: x.attribution! }));
/** The études (Drills → Technique, by family). */
export const etudesFor = (family: string): LibraryItem[] => LIBRARY.filter((x) => x.type === 'etude' && x.etudeFamily === family);
/** The id a library piece is stored under on the device (the piece coach's StoredPiece.id). */
export const libraryPieceId = (id: string) => `lib:${id}`;
export const libraryIdOf = (storedId: string): string | null => (storedId.startsWith('lib:') ? storedId.slice(4) : null);

// Library score files (MusicXML), bundled lazily: src/content/library/<file>.musicxml (the guitar library's in guitar/)
const SCORES = import.meta.glob(['./library/*.musicxml', './library/guitar/*.musicxml'], { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;

/** An item's notes as the piece coach's model. */
export async function loadLibraryPiece(item: LibraryItem, lang: 'en' | 'he' = 'en'): Promise<Piece> {
  // the instrument makes the piece its own (guitar: melody and bass parts, the sounding pitch; piece/instrument.ts)
  const inst = pieceInstrument(item.instrument);
  const shift = item.soundingShift ?? 0;
  const own = (p: Piece): Piece => inst.prepare(shift ? { ...p, notes: p.notes.map((n) => ({ ...n, midi: n.midi + shift })), ...(p.ornaments ? { ornaments: p.ornaments.map((o) => ({ ...o, pitch: o.pitch + shift })) } : {}) } : p);
  if (item.notes.kind === 'pd') {
    const p = pdToPiece(pd(item.notes.id), lang);
    return own({ ...p, ...(item.tempo ? { tempo: item.tempo } : {}) });
  }
  const load = SCORES[`./library/${item.notes.file}`];
  if (!load) throw new Error(`library score ${item.notes.file} is missing`);
  const piece = parseMusicXml(await load());
  return own({ ...piece, title: item.title[lang], composer: item.composer[lang], ...(item.tempo ? { tempo: item.tempo } : {}) });
}

/** Seeds cover the engraved excerpts exactly (a new excerpt in classicalPD.ts needs its record here). */
export const SEEDED = PD_PIECES.map((p) => p.id);
