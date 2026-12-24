// The classical library's record (RESEARCH-CLASSICAL-PIECES-2026-12-01 §4–§6, owner 2026-12-01): one metadata record
// per piece or étude, the rights rule every item must pass, and the table that links an étude's technique to the
// technique family it trains (Drills → Technique, a transfer form of that family). Pure.
//
// THE RIGHTS RULE (US law, owner 2026-11-22 and 2026-12-09: the library is judged by US copyright law):
//   1. US: the work was published 96+ years ago (as of 1 Jan 2026: published 1930 or earlier); the composer's death
//      year is still stored (metadata), but life + 70 is no longer a gate (owner 2026-12-09, Philipp);
//   2. the note data's licence is Public Domain, CC0 or CC BY (with its attribution text stored). CC BY-SA (share-alike
//      reaches our converted note data), NC / ND licences, "all rights reserved" and anything unknown are rejected.
// `tests/classicalLibrary.test.ts` rejects any library item without a valid rights record.

import type { FamilyId } from '../drills/types';
import type { StyleId } from '../styles';
import { familyStored, profileOf } from '../registry/owner';
import { pieceInstOfInstrument } from '../registry';

export type Bi = { en: string; he: string };
export type LibraryType = 'piece' | 'etude';
export type LibraryLicence = 'PD' | 'CC0' | 'CC-BY';
export type QaStatus = 'unchecked' | 'checked' | 'fingered';
/** How the timing of a take is judged (rubato.ts): the click's grid, or the player's own smooth local tempo. */
export type TimingStyle = 'strict' | 'flexible';
/** 'jazz-roots': the jazz roots shelf (ragtime, early jazz and blues piano; owner 2026-12-09), after the classical periods. */
export type Period = 'renaissance' | 'baroque' | 'classical' | 'romantic' | 'impressionist' | 'modern' | 'jazz-roots';

/** What a piece trains (a closed list: the library's technique filter and the étude → family link). */
export const TECHNIQUE_TAGS = [
  'five-finger',
  'scales',
  'arpeggios',
  'broken-chords',
  'alberti',
  'velocity',
  'trills',
  'ornaments',
  'repeated-notes',
  'held-notes',
  'hand-crossing',
  'leaps',
  'double-notes',
  'octaves',
  'counterpoint',
  'independence',
  'voicing',
  'legato',
  'staccato',
  'dynamics',
  'pedal',
  'rubato',
  // the guitar library (content/guitarLibrary.ts)
  'rest-stroke',
  'slurs',
  'shifts',
  'campanella',
  'barre',
  // SPEC-REPERTOIRE-READING §2.9 (a): appended for the passage detector (ids are never changed)
  'cross-rhythm',
  'polyphony-hand',
] as const;
export type TechniqueTag = (typeof TECHNIQUE_TAGS)[number];

export const TECHNIQUE_NAME: Record<TechniqueTag, Bi> = {
  'five-finger': { en: 'Five-finger position', he: 'תנוחת חמש אצבעות' },
  scales: { en: 'Scales', he: 'סולמות' },
  arpeggios: { en: 'Arpeggios', he: 'ארפג׳יו' },
  'broken-chords': { en: 'Broken chords', he: 'אקורדים שבורים' },
  alberti: { en: 'Alberti bass', he: 'בס אלברטי' },
  velocity: { en: 'Velocity', he: 'מהירות' },
  trills: { en: 'Trills', he: 'טרילים' },
  ornaments: { en: 'Ornaments', he: 'קישוטים' },
  'repeated-notes': { en: 'Repeated notes', he: 'צלילים חוזרים' },
  'held-notes': { en: 'Held notes', he: 'צלילים מוחזקים' },
  'hand-crossing': { en: 'Hand crossing', he: 'הצלבת ידיים' },
  leaps: { en: 'Leaps', he: 'קפיצות' },
  'double-notes': { en: 'Double notes', he: 'צלילים כפולים' },
  octaves: { en: 'Octaves', he: 'אוקטבות' },
  counterpoint: { en: 'Counterpoint', he: 'קונטרפונקט' },
  independence: { en: 'Hand independence', he: 'עצמאות ידיים' },
  voicing: { en: 'Voicing the melody', he: 'הבלטת המנגינה' },
  legato: { en: 'Legato', he: 'לגאטו' },
  staccato: { en: 'Staccato', he: 'סטקטו' },
  dynamics: { en: 'Dynamics', he: 'דינמיקה' },
  pedal: { en: 'Pedal', he: 'פדל' },
  rubato: { en: 'Rubato', he: 'רובטו' },
  'rest-stroke': { en: 'Rest stroke', he: 'אפויאנדו' },
  slurs: { en: 'Slurs', he: 'ליגאדו' },
  shifts: { en: 'Position shifts', he: 'מעברי פוזיציה' },
  campanella: { en: 'Campanella', he: 'קמפנלה' },
  barre: { en: 'Barré', he: 'בארה' },
  'cross-rhythm': { en: 'Cross-rhythm', he: 'פוליריתמיקה' },
  'polyphony-hand': { en: 'Two voices in one hand', he: 'שני קולות ביד אחת' },
};

/**
 * Technique tag → the keys technique family it trains. An étude is listed under Drills → Technique with its family, and
 * a clean étude at tempo is a transfer form of that family (it never adds rank by itself). Tags without a technique
 * family (dynamics, pedal, rubato …) belong to other areas and are never an étude's family.
 */
export const TAG_FAMILY: Partial<Record<TechniqueTag, FamilyId>> = {
  'five-finger': 'fingers',
  velocity: 'fingers',
  trills: 'fingers',
  ornaments: 'fingers',
  'repeated-notes': 'fingers',
  'held-notes': 'fingers',
  scales: 'scales',
  arpeggios: 'arpeggios',
  'broken-chords': 'arpeggios',
  'hand-crossing': 'advanced',
  leaps: 'advanced',
  'double-notes': 'advanced',
  octaves: 'advanced',
  counterpoint: 'k-indep',
  independence: 'k-indep',
  // SPEC-REPERTOIRE-READING §5: alberti and voicing were unmapped; the two appended tags
  alberti: 'accomp',
  voicing: 'control',
  'cross-rhythm': 'k-indep',
  'polyphony-hand': 'k-indep',
};
/** The same tags on a neck: the families of the guitar's figures (its other tags have none yet). */
const NECK_TAG_FAMILY: Partial<Record<TechniqueTag, FamilyId>> = { scales: 'g-scales', arpeggios: 'g-arps', 'broken-chords': 'g-arps' };
/** The family of a tag on an instrument: the one written for it, or none. */
export const tagFamilyOf = (tag: TechniqueTag, inst: string): FamilyId | undefined => [TAG_FAMILY[tag], NECK_TAG_FAMILY[tag]].find((f) => !!f && familyStored(f) === inst);
/** The technique families an étude may be linked to (keys course, Technique area). */
export const ETUDE_FAMILIES: FamilyId[] = ['fingers', 'scales', 'arpeggios', 'advanced', 'k-indep', 'control', 'accomp'];

/** SPEC-ETUDES v0.4 (owner 2026-12-19): an étude's kind, the internal tag of Repertoire · Études' contrast check (from Level 3 two
 *  études, one of each kind). Never a sub-area. */
export type EtudePart = 'fingers' | 'figures';

/** Where an item's notes come from: a seed excerpt in our own engraving, or a library score file (MusicXML / MIDI). */
export type NoteSource = { kind: 'pd'; id: string } | { kind: 'score'; file: string };

export interface LibraryMeta {
  /** Stable lowercase id (progress and URLs use it). */
  id: string;
  type: LibraryType;
  /** The piano library, or the guitar library (Beta; piece/instrument.ts grades it by microphone, score-informed). */
  instrument: 'piano' | 'guitar';
  /** Semitones from the score file's pitches to the sounding pitch (a guitar file written an octave up: −12). */
  soundingShift?: number;
  composer: Bi;
  /** The composer's surname for sorting and the composer filter (Latin). */
  composerKey: string;
  title: Bi;
  /** Catalogue number as printed (Latin, shown in <bdi>): "BWV 846", "Op. 100 No. 2". */
  catalogue: string;
  /** App level 0–8 (≈ the ABRSM grade, a hint). */
  level: number;
  /** What the level rests on when it is only a hint ("≈ ABRSM grade 3 (from memory, unverified)"). */
  levelBasis?: string;
  /** SPEC-REPERTOIRE-READING §5: a checked label's source (absent = a hint); content/library/pieceLabels.ts holds them. */
  levelSource?: LevelSource;
  /** SPEC-REPERTOIRE-READING §2.6: the character class (A agile, B lyrical, C other); absent = derived from the tags. */
  character?: 'A' | 'B' | 'C';
  /** A publication year no later than the work's first publication (rule 1). */
  published: number;
  /** What `published` rests on: the first edition, or the dated public-domain edition the notes were checked against. */
  publishedBasis: string;
  composerBorn?: number;
  composerDied: number;
  /** The note data's source (a public-domain edition scan, a Mutopia PD file, an OpenScore CC0 file …). */
  sourceUrl: string;
  /** The edition the notes were checked against, and how. */
  sourceEdition: string;
  /** Set when the notes were NOT compared note by note with a pre-1930 print (a fallback source; see the record's sourceEdition),
   *  or ('single-source-hand-checked') when they were read from one scan and checked bar by bar against it, with no second edition. */
  editionCheck?: 'unverified-edition' | 'single-source-hand-checked';
  /** The note data's licence as the source states it ("Public Domain", "CC0", "CC BY 4.0" …); normalised by licenceOf. */
  licence: string;
  /** Required for CC BY: the credit line shown with the piece. */
  attribution?: string;
  technique: TechniqueTag[];
  /** An essential piece of the canon at its level: shown first, marked. */
  essential: boolean;
  qa: QaStatus;
  timing: TimingStyle;
  period: Period;
  /** The style-focus style (SPEC-STYLE-FOCUS): classical. */
  style: StyleId;
  /** Not the whole piece: which part is here. */
  excerpt?: Bi;
  /** Target tempo (quarter bpm); else the score's marking. */
  tempo?: number;
  /** The tempo words printed in the edition ("Not fast", "Slow March Tempo"): piece/libraryTarget.ts turns them into the
   *  target when there is no `tempo` (a MIDI tempo set by the file's typesetter is no marking of the edition). */
  tempoMark?: string;
  /** Études: the technique family (default: the first tag that maps into a technique family). */
  family?: FamilyId;
  /** SPEC-ETUDES §2.2: the kind this piano étude trains (explicit, hand-set; not derived from tag order): the contrast tag. */
  part?: EtudePart;
  /** SPEC-REPERTOIRE-READING §2.9 (a) / §5: hand-checked technique passages (piece bar indexes, performance order). They
   *  override the detector's spans (content/library/techSpans.ts, generated) where both exist; `by` and `at` say who
   *  checked them and when. Absent = the detector's spans only. */
  techSpans?: { from: number; to: number; hand: 'R' | 'L' | 'RL'; tag: TechniqueTag; by: string; at: string }[];
  /** SPEC-REPERTOIRE-READING §2.8 / §5: accepted edition variants — per printed bar number, alternative note sets (the
   *  bar's MIDI pitches) that another edition prints; a bar played as one of them is not an error (piece/accept.ts).
   *  Only from an edition actually compared; absent = the score's notes only. */
  variants?: { bar: number; alt: number[][] }[];
  notes: NoteSource;
}

/** Where a checked level comes from (SPEC-REPERTOIRE-READING §2.3 calibration set, §5). */
export interface LevelSource {
  kind: 'henle' | 'abrsm' | 'trinity' | 'rcm' | 'owner' | 'hint';
  /** The listing or edition ("ABRSM Piano 2025–2026 Grade 3 A2", "Henle HN 1234 level 3"). */
  ref: string;
  /** The day it was checked (YYYY-MM-DD). */
  checked: string;
}

export interface LibraryItem extends LibraryMeta {
  /** Derived: the étude's technique family (études only). */
  etudeFamily?: FamilyId;
}

/** A source's licence text → one of the allowed licences, or null (rejected: BY-SA, NC, ND, unknown, all rights reserved). */
export function licenceOf(text: string): LibraryLicence | null {
  const t = text.trim().toLowerCase().replace(/[\s_]+/g, ' ');
  if (!t) return null;
  if (/\b(sa|share ?alike|nc|non ?commercial|nd|no ?deriv)/.test(t.replace(/^cc ?by/, 'ccby'))) return null;
  if (/all rights reserved|copyright ©|unknown/.test(t)) return null;
  if (t === 'pd' || t === 'public domain' || t === 'public domain mark' || /^pdm( 1\.0)?$/.test(t) || t === 'own engraving (public domain)') return 'PD';
  if (/^cc ?0( 1\.0)?( universal)?$/.test(t) || t === 'creative commons zero') return 'CC0';
  if (/^(cc ?by|creative commons attribution)( \d\.\d)?( international)?$/.test(t)) return 'CC-BY';
  return null;
}

export const RIGHTS_US_YEARS = 96;
/** Kept for display (when a work is also free under life + 70); not a gate since the owner's US-law rule of 2026-12-09. */
export const RIGHTS_LIFE_YEARS = 71;
export interface RightsCheck {
  ok: boolean;
  licence: LibraryLicence | null;
  errors: string[];
}

/** The rights rule (see the head of the file) for one record, as of `year` (default: this year). */
export function rightsCheck(m: Pick<LibraryMeta, 'id' | 'published' | 'publishedBasis' | 'composerDied' | 'sourceUrl' | 'licence' | 'attribution'>, year = new Date().getFullYear()): RightsCheck {
  const errors: string[] = [];
  const licence = licenceOf(m.licence ?? '');
  if (!licence) errors.push(`license "${m.licence}" is not allowed (only Public Domain, CC0, CC BY)`);
  if (licence === 'CC-BY' && !m.attribution?.trim()) errors.push('CC BY needs its attribution text');
  if (!Number.isInteger(m.published) || m.published < 1500) errors.push('publication year missing');
  else if (m.published > year - RIGHTS_US_YEARS) errors.push(`published ${m.published}: not public domain in the US before ${m.published + RIGHTS_US_YEARS}`);
  if (!m.publishedBasis?.trim()) errors.push('what the publication year rests on is missing');
  if (!Number.isInteger(m.composerDied) || m.composerDied < 1300) errors.push("composer's death year missing");
  if (!/^https:\/\/[^\s]+\.[^\s]+/.test(m.sourceUrl ?? '')) errors.push('source URL missing');
  return { ok: errors.length === 0, licence, errors };
}

/** Everything a record must hold beyond the rights (the metadata schema's shape). */
export function metaErrors(m: LibraryMeta): string[] {
  const e: string[] = [];
  if (!/^[a-z0-9][a-z0-9-]*$/.test(m.id)) e.push('id must be lowercase letters, digits and hyphens');
  if (m.type !== 'piece' && m.type !== 'etude') e.push('type');
  if (!m.title?.en || !m.title?.he) e.push('title en + he');
  if (!m.composer?.en || !m.composer?.he) e.push('composer en + he');
  if (!m.composerKey) e.push('composerKey');
  if (!m.catalogue) e.push('catalog number');
  if (!Number.isInteger(m.level) || m.level < 0 || m.level > 8) e.push('level 0–8');
  if (!m.technique?.length || m.technique.some((t) => !(TECHNIQUE_TAGS as readonly string[]).includes(t))) e.push('technique tags');
  if (!['unchecked', 'checked', 'fingered'].includes(m.qa)) e.push('qa status');
  if (m.timing !== 'strict' && m.timing !== 'flexible') e.push('timing style');
  if (!pieceInstOfInstrument(m.instrument)) e.push('instrument');
  // a two-hand étude is listed under its technique family, by its kind; a one-hand (guitar) étude has none (yet)
  const hands = profileOf(m.instrument).hands;
  if (m.type === 'etude' && hands === 2 && !etudeFamilyOf(m)) e.push('an étude needs a technique family');
  if (m.type === 'etude' && hands === 2 && m.part !== 'fingers' && m.part !== 'figures') e.push('a piano étude needs a part (fingers or figures)');
  if (m.excerpt && (!m.excerpt.en || !m.excerpt.he)) e.push('excerpt en + he');
  return e;
}

/** The étude's technique family: the explicit one, else the first tag that maps into a technique family. */
export function etudeFamilyOf(m: Pick<LibraryMeta, 'type' | 'family' | 'technique'> & { instrument?: LibraryMeta['instrument'] }): FamilyId | undefined {
  if (m.type !== 'etude' || profileOf(m.instrument).hands !== 2) return undefined;
  if (m.family) return ETUDE_FAMILIES.includes(m.family) ? m.family : undefined;
  for (const t of m.technique) {
    const f = TAG_FAMILY[t];
    if (f && ETUDE_FAMILIES.includes(f)) return f;
  }
  return undefined;
}

/** Only items with a valid rights record and schema reach the library (anything else is dropped, and the guard test fails). */
export function admit(ms: LibraryMeta[], year?: number): LibraryItem[] {
  return ms.filter((m) => rightsCheck(m, year).ok && metaErrors(m).length === 0).map((m) => ({ ...m, ...(m.type === 'etude' ? { etudeFamily: etudeFamilyOf(m) } : {}) }));
}
