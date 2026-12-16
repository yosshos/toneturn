// The standards library schema (SPEC-STANDARDS-LIBRARY v1.5 §1). Types only. One record per tune: its facts, its plain
// chord skeleton, and where the facts came from. CHORDS ONLY, with one exception (owner 2026-12-15, spec 14.8): a tune first
// published in the US no later than pdCutoff() may carry `melody`, a LINK to a public-domain head with its verification line.
// There is no field for notes, a head, lyrics or pitches, and the T5' test fails if one is ever added.

import type { ChartStyle } from '../../engine/charts';

type Bi = { en: string; he: string };

export type StandardGroup = 'blues' | 'rhythm' | 'swing' | 'ballad' | 'latin' | 'modal' | 'bebop' | 'coltrane';
export const STANDARD_GROUPS: Record<StandardGroup, Bi> = {
  blues: { en: 'Blues forms', he: 'צורות בלוז' },
  rhythm: { en: 'Rhythm changes', he: 'ריתם צ׳יינג׳ס' },
  swing: { en: 'Swing standards', he: 'סטנדרטים בסווינג' },
  ballad: { en: 'Ballads', he: 'בלדות' },
  latin: { en: 'Bossa and Latin', he: 'בוסה ולטיני' },
  modal: { en: 'Modal and jazz-funk', he: 'מודאלי וג׳אז־פאנק' },
  bebop: { en: 'Bebop and post-bop', he: 'ביבופ ופוסט־בופ' },
  coltrane: { en: 'Coltrane changes', he: 'קולטריין צ׳יינג׳ס' },
};

export type FormName = 'AABA' | "AABA'" | 'AABC' | 'ABAC' | "ABAB'" | 'ABA' | 'AAB' | 'AB' | 'ABCD' | 'through' | 'blues' | 'rhythm' | 'other';
export type BluesVariant = 'basic' | 'quick' | 'jazz' | 'jazz-slow' | 'minor' | 'bird' | 'other';
export type Feel = 'swing' | 'ballad' | 'bossa' | 'latin' | 'waltz' | 'modal' | 'funk' | 'calypso' | 'bebop' | 'rock' | 'pop';
/** `published-analysis`: a book, academic or editorial harmonic analysis (coordinator 2026-12-14); `recording-analysis`: a transcription or analysis of a named recording (Weimar Jazz Database). */
export type SourceFamily = 'period-sheet' | 'composer-sheet' | 'fake-book' | 'published-analysis' | 'recording-analysis' | 'community-chart';
export type StandardStatus = 'verified' | 'one-source' | 'conflict' | 'legacy';

export interface FormSpec {
  name: FormName;
  /** The sum of the sections in `order`. */
  bars: number;
  blues?: BluesVariant;
  note?: string;
}

/** `text` = chart text in the grammar of `parseChart` (charts.ts), written in `home`. */
export interface Section {
  label: string;
  text: string;
}
/** Core chords on which the sources disagree: data only, never served as the base. */
export interface SourceVariant {
  bars: [number, number];
  base: string;
  alt: string;
  sources: string[];
}
export interface SourceRef {
  family: SourceFamily;
  cite: string;
  url?: string;
  /** ISO date. */
  checked: string;
  agrees: 'all' | 'base';
}
export interface DrillLink {
  area: string;
  use: string;
}

/**
 * The original key is a catalogue fact (shown on the record, the default display key before any practice). It has no
 * role in practice (spec §3.0): keys come from the one shared rotation engine. `mode` names a modal tune's mode.
 */
export interface HomeKey {
  key: number;
  minor: boolean;
  mode?: Bi;
  /** How the home was decided (spec 1.1, the home rule): never the first chord. Required. */
  homeBasis: HomeBasis;
  /**
   * For a tune with no single tonic: the key centres of the form (data; the home is one of them, by the spec's rule: the key of the form's
   * final resolution, or, when the form loops, of bar 1's resolution target). Required when the home is not the root of the final
   * resolution chord (scripts/standards-check.ts), together with `homeNote`.
   */
  centres?: HomeCentre[];
  /** Why the home differs from the final chord's key, in one line (English, a catalogue note). */
  homeNote?: string;
  /** True when the sources leave the home open: key freshness (spec 14.14) does not count the tune until it is settled. */
  homeUnsettled?: true;
}
export interface HomeCentre {
  key: number;
  minor: boolean;
  mode?: Bi;
}
/**
 * `final-tonic`: the last chord of the published form is the tonic. `final-cadence`: the form ends on a dominant that resolves into the
 * home (a loop). `loop-same-chord`: the form ends on a dominant of its own tonic chord and loops onto it. `centres`: the form has several
 * centres; the home is named by the rule and the note. `cite`: the source of the chart whose final bar was read (a family name from
 * `sources` or, for a record with no source yet, the legacy marker).
 */
export interface HomeBasis {
  how: 'final-tonic' | 'final-cadence' | 'loop-same-chord' | 'centres';
  /** The final chord of the base chart as written. */
  finalChord: string;
  cite: string;
}

/** The verification line of a public-domain melody (spec 14.8): one per tune, every field non-empty. */
export interface PdVerification {
  /** The year of first US publication. */
  firstPublished: number;
  /** The copyright notice as printed on the period sheet, or 'none'. */
  notice: string;
  /** The renewal entry when known (matters only for 1929-1963 works). */
  renewal?: string;
  /** The source of the notes: the period sheet (IMSLP, Library of Congress, a university collection), URL. */
  periodSheet: string;
  /** Where a second trusted source exists: how it compares bar by bar (the bars that differ); otherwise a line saying no second source was compared (owner 2026-12-17: one trusted source is enough). */
  leadSheetAgrees: string;
  /** Which trusted source(s) the notes come from (owner 2026-12-17): 'freedjazz.org' (typeset lead sheets), 'Creole Jazz Band fake book' (archive.org creole_jazz), or a period sheet (IMSLP / Library of Congress / archive.org). At least one. */
  sources: string[];
  /** ISO date. */
  checked: string;
}
/** The link from a record to its public-domain head in src/content/heads.ts. The record never holds the notes. */
export interface PdMelodyLink {
  headId: string;
  verification: PdVerification;
}

export interface StandardRecord {
  /** Stable. The 45 ids of the first library are kept for ever: they sit inside stored item ids. */
  id: string;
  kind: 'tune' | 'form';
  title: Bi;
  aliases?: string[];
  /** As credited on the first publication (Latin). Empty for a generic form. */
  composers: string[];
  /** First publication or copyright year; absent for a generic form. */
  year?: number;
  /** What `year` rests on. */
  yearBasis: string;
  form: FormSpec;
  /** Beats per bar given to parseChart; style 'waltz' <=> meter 3. */
  meter: 3 | 4;
  home: HomeKey;
  feel: Feel;
  /** What the engine plays (charts.ts). */
  style: ChartStyle;
  /** The picker group (the view the library lists by). */
  group: StandardGroup;
  /** Which part of the form `sections` holds: "Whole form", "A section" ... */
  part: Bi;
  /** The default practice tempo, inside `tempo`. */
  bpm: number;
  tempo: { lo: number; hi: number; basis: string };
  /** 0-8: the base skeleton's difficulty (spec §1.4). */
  level: number;
  /** SPEC-STANDARDS-LIBRARY v1.9 section 1.4: 'rule' = the chord rule (tuneLevelOf); 'melody' = the PD melody's level is higher
   *  (melodyLevelOf, at the reference tempo); 'external' = a grade 6-8 list of ABRSM Jazz Performance or LCM jazz places the tune
   *  higher (externalGrades.ts); 'owner' = an owner decision. `level` = libraryLevelOf(e).level for the first three. */
  levelBasis: 'rule' | 'melody' | 'external' | 'owner';
  levelNote?: string;
  sections: Section[];
  busyBars?: number[];
  /** A view record: same base as the parent, its own `order` slice or `bpm`. A view with no `sections` reads the parent's. */
  viewOf?: string;
  /** A retired id that still resolves, so stored progress keeps working. */
  retired?: boolean;
  /** The form as section labels, e.g. ['A1', 'A2', 'B', 'A2']. */
  order: string[];
  variants?: SourceVariant[];
  /** At least 2, from 2 families, when status = 'verified'. */
  sources: SourceRef[];
  status: StandardStatus;
  /** What was checked and why the record is not verified yet (the comparison log, spec 4.3). */
  checkLog?: string;
  verifiedBy?: string;
  verifiedOn?: string;
  feeds: DrillLink[];
  /** A link to a verified US public-domain melody (spec 14.8); absent for every record without one. */
  melody?: PdMelodyLink;
  /** Spec 13.4.2: the per-tune target tempo (quarter-note bpm) for the levels it names, replacing the feel x level ladder
   *  there; `basis` cites why (a recording, a method book, a harmonic-rhythm reason). */
  targetTempo?: { byLevel: Partial<Record<number, number>>; basis: string };
  /** references.ts id (recordings), or null for a generic form with no original. */
  listen: string | null;
}

/** An app-own exercise progression, not a titled tune (spec §2.5): same parse and key tests, no sources. */
export interface StudyForm {
  id: string;
  kind: 'study-form';
  title: Bi;
  form: FormSpec;
  meter: 3 | 4;
  home: HomeKey;
  style: ChartStyle;
  group: StandardGroup;
  part: Bi;
  bpm: number;
  level: number;
  sections: Section[];
  order: string[];
  feeds: DrillLink[];
  listen: null;
}

export type StandardEntry = StandardRecord | StudyForm;
