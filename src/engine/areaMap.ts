// The one family→area map (docs/SPEC-SKILLS-FIX.md §2, chunk K1; SPEC-SKILL-MAP v7 §1–§3; SPEC-PROGRESS-MODEL §2.7, SM
// D10 binding): one table per course, each area with its English name (never translated: ja / ko / zh may add a local
// name later, SM-LBL-2), its one-line definition (en and he required), the families whose content ranks on it (one PRIMARY
// area per family, SM §3.0) and the coverage families whose minutes count there but never rank. Area ids are the AXES ids
// (the stored rank ids `ax:<course>:…:<area>`). Pure data plus lookups; the only renderer of `name` is ui/AxisName.tsx.
//
// API:
//   • `AREA_MAP[course]`: the ordered areas (Repertoire last, where the course has one).
//   • `LEVEL_HOME`: level id → the family whose area it belongs to (SM §3.6 moves + the generated 3rds rows, rule 7).
//   • `areaOf(course, family, levelId?)`: the level's area, coverage included (minutes, plan); null = none.
//   • `rankAreaOf(course, family, levelId?)`: the same without coverage (what ranks); undefined = coverage / unknown.
//   • `primaryArea(course, levelId)`: the one area a pass record of the level counts in (rule 10: identical material
//     counts in the area of its alias set's first member; rule 11 filters pass records by it).
//   • `twinsElsewhere(course, levelId)`: the identical levels of other areas, whose sub-areas read the pass too.
//   • `areaFamilies(course, area)`: every family with a level that ranks on the area.
//   • `storedPassArea` / `keepStoredPass`: rule 11 (M8), the read-time area filter of pass records.
//   • `legacyAreaId(course, id)`: a retired DA section id → the area ids it reads as (§2.4).
//   • `courseFamilies(course)`: every family of an instrument course (the channel numbers' filter, AUDIT-SKILL-MAP F7).
//   • `EAR_AXIS_SKILLS`: the Ear areas' rating skills (SM §2.6; internal, for practice routing only, never a level).
//   • `AreaDef.da` (chunk K2): the daily allocation's row of the area — DA §3.3's base shares per track, its floor,
//     its host, its dose (piano Time / Touch). dailyAllocation.ts reads it; Drums and Ear have rows that DA_COURSES does
//     not wire yet (K11).
//   • Ear (rule 9): `areaOf('ear', topic, 'topic:level')` reads EAR_TIER (content/earTier.ts), its one table.
//
// TODO(K15): `areaGlyph`.

import type { CourseId } from './courses';
import type { AxisHost } from './dailyAllocation';
import { courseTrackIds } from './styles';
import { DA_FLOOR } from './blockFloors';
import { COURSE_DEFS } from './registry';
import { EAR_TIER } from '../content/earTier';
import { EAR_AREA_DEFS } from './earAreas';
import { STEP_SUB, SUB_AREA, WAS_PREFIX, type PianoSubId } from './subAreas';

export interface AreaDef {
  id: string;
  /** English, everywhere (SM D10). */
  name: string;
  def: { en: string; he: string };
  /** Primary families (SM §3.1–§3.5; one area per family, SM §3.0), in FAMILIES order; derived, never authored here. */
  families: string[];
  /** Coverage families (SKILLS-FIX §2.2 rule 2): their minutes count here, they never rank; derived from FAMILIES. */
  coverage?: string[];
  /** A piece area (Repertoire, with its Pieces, Études and Standards): its evidence is learned pieces, never drill steps — no level
   *  test, no placement, no round. Where a piece source exists it counts like any area (progressModel.isCounted). */
  repertoire?: true;
  /** Improvisation's display gate applies (SM §2.6: Voice, Ear and classical-focus instruments). */
  gated?: true;
  /** The daily allocation's row (DA §3.3; SPEC-VOICE-2 §4.4 for voice): shares per style group (%, 0 = not planned in that
   *  group), the floor (DA §1), the host, and on piano the dose this area is fed by (DA §3.4: a dose line, never a segment). */
  da: AreaDa;
}
export interface AreaDa {
  /** SPEC-WORKOUT-SUBAREA §2.2: % per track — a course with a track table one entry per track (`classical`, `jazz`), a
   *  course without one exactly one entry, keyed by the course id (its one track, dailyAllocation.planTracksOf). */
  share: Record<string, number>;
  floor: number;
  host: AxisHost;
  dose?: 'time' | 'touch';
}

/**
 * One exercise family's descriptor in a course (the seed of the one family registry). Fields to come, each replacing
 * per-family wiring elsewhere (the K1 report lists the files): `glyph` (stepGlyphs FAMILY_GLYPH), `keyRule` (keys12 /
 * keyFacet), `measure` (the measurement kind), `tempo` (the tempo profile), `levelTest` (inclusion), `opener` (openers
 * TOP_UNIT_FAMILIES), `badge` (badgeCatalog), `tiers` (contentTier), `offer` (offer/graph), `material` (materialAlias).
 */
export interface FamilyDesc {
  /** The area id (AREA_MAP) the family ranks on, or — with `coverage` — only counts minutes in. */
  area: string;
  /** Coverage only (§2.2 rule 2): minutes count in `area`, it never ranks. */
  coverage?: true;
}

/** An area as authored: everything but its family lists (those come from FAMILIES) and its DA row (DA_ROWS). */
type AreaRow = Omit<AreaDef, 'families' | 'coverage' | 'da'>;
const A = (id: string, name: string, en: string, he: string, extra: Partial<AreaRow> = {}): AreaRow => ({ id, name, def: { en, he }, ...extra });
const REP_EN = 'Tunes, pieces and licks you learned and keep up';
const REP_HE = 'שירים, יצירות וליקים שלמדתם ושומרים עליהם';
const IMPROV_EN = 'Lines over changes, by rules and on unseen changes';
const IMPROV_HE = 'קווים על מהלכי אקורדים, לפי כללים ועל מהלכים חדשים';

const AREA_ROWS: Record<CourseId, AreaRow[]> = {
  keys: [
    A('technique', 'Technique', 'Scales, arpeggios, fingers and both hands, at speed', 'סולמות, ארפג׳יו, אצבעות ושתי ידיים, במהירות'),
    A('touch', 'Touch', 'Loud and soft, balance, articulation, the top voice, pedal', 'חזק וחלש, איזון, ארטיקולציה, הבלטת הקול העליון, פדל'),
    A('time', 'Time', 'Steady pulse and subdivision, with less and less click', 'דופק וחלוקה יציבים, עם פחות ופחות קליק'),
    A('harmony', 'Harmony & voicings', 'Building and connecting chords: shells to rootless, drop 2, 6th-diminished', 'בניית אקורדים וחיבורם: משלדים ועד rootless, drop 2 ו־6th-diminished'),
    A('comping', 'Comping', 'Voicings in rhythm behind a melody or a soloist', 'voicings בקצב, מאחורי מנגינה או סולן'),
    A('solo', 'Solo piano', 'Both hands alone: a bass line, left-hand chords, harmonizing a melody, chord melody', 'שתי הידיים לבד: קו בס, אקורדים ביד שמאל, הרמוניזציה של מנגינה, מנגינה באקורדים'),
    A('improv', 'Improvisation', IMPROV_EN, IMPROV_HE),
    A('byear', 'By ear', 'Hear a phrase and play it back, up to transcribing a chorus', 'לשמוע משפט ולנגן אותו, עד תמלול של כורוס'),
    A('reading', 'Sight-reading', 'Play new music from the page at first sight; quick study at the top', 'לנגן מהדף מוזיקה שלא ראיתם; לימוד מהיר בשלבים העליונים'),
    A('repertoire', 'Repertoire', REP_EN, REP_HE, { repertoire: true }),
  ],
  guitar: [
    A('technique', 'Technique', 'Fretting, picking, legato, scales and arpeggios, at speed', 'לחיצה, פריטה, לגאטו, סולמות וארפג׳יו, במהירות'),
    A('time', 'Time', 'Steady pulse, subdivision, meters and riffs in time', 'דופק יציב, חלוקה, משקלים וריפים בזמן'),
    A('harmony', 'Harmony & voicings', 'Chords, drop 2 / drop 3, voice leading, 6th-diminished on the neck', 'אקורדים, drop 2 / drop 3, הובלת קולות, 6th-diminished על הצוואר'),
    A('comping', 'Comping', 'Rhythm guitar: voicings in rhythm behind a melody or a soloist', 'גיטרת ליווי: voicings בקצב, מאחורי מנגינה או סולן'),
    A('chordmelody', 'Chord-melody', 'Melody and chords together on one guitar', 'מנגינה ואקורדים יחד על גיטרה אחת'),
    A('improv', 'Improvisation', IMPROV_EN, IMPROV_HE),
    A('byear', 'By ear', 'Hear a phrase and play it back, up to transcribing a chorus', 'לשמוע משפט ולנגן אותו, עד תמלול של כורוס'),
    A('reading', 'Sight-reading', 'Play new music from the page, in positions', 'לנגן מהדף מוזיקה שלא ראיתם, לפי פוזיציות'),
    A('repertoire', 'Repertoire', REP_EN, REP_HE, { repertoire: true }),
  ],
  bass: [
    A('technique', 'Technique', 'Plucking, fretting, scales, shifting, slap', 'פריטה, לחיצה, סולמות, מעברי פוזיציה, סלאפ'),
    A('time', 'Time & groove', 'The pocket: steady time, feels and styles', 'הכיס: זמן יציב, תחושות וסגנונות'),
    A('lines', 'Lines & harmony', 'Chord tones, walking lines and the form', 'צלילי אקורד, בס מהלך והצורה'),
    A('improv', 'Improvisation', 'Fills, solos and lines over changes', 'מעברים, סולו וקווים על מהלכי אקורדים'),
    A('byear', 'By ear', 'Hear a bass line or phrase and play it back', 'לשמוע קו בס או משפט ולנגן אותו'),
    A('reading', 'Sight-reading', 'Play new lines and charts at first sight', 'לנגן קווים וצ׳ארטים שלא ראיתם'),
    A('repertoire', 'Repertoire', REP_EN, REP_HE, { repertoire: true }),
  ],
  drums: [
    A('technique', 'Rudiments', 'Strokes, rolls, rudiment families, brushes', 'מכות, גלגולים, משפחות רודימנטים, מברשות'),
    A('coord', 'Coordination', 'Four limbs, each with its own part', 'ארבע גפיים, כל אחת בתפקיד שלה'),
    A('grooves', 'Grooves', 'Grooves, feels, styles and meters, in steady time', 'גרובים, תחושות, סגנונות ומשקלים, בזמן יציב'),
    A('form', 'Fills & form', 'Fills and set-ups that land on the form', 'מעברים והכנות שנוחתים על הצורה'),
    A('byear', 'By ear', 'Hear a groove or a fill and play it back', 'לשמוע גרוב או מעבר ולנגן אותו'),
    A('reading', 'Sight-reading', 'Rhythms and charts at first sight', 'קצבים וצ׳ארטים ממבט ראשון'),
  ],
  voice: [
    A('pitch', 'Pitch', 'Singing in tune: melodies, intervals, lines', 'שירה מדויקת: מנגינות, מרווחים, קווים'),
    A('time', 'Time', 'Placing sung notes on the pulse', 'למקם את הצלילים על הדופק'),
    A('range', 'Range & agility', 'Your comfortable range, leaps and runs (never extremes)', 'המנעד הנוח שלכם, קפיצות וריצות (בלי קצוות)'),
    // SPEC-VOICE-2 §3.2, §4.1: the 7th axis (breath and vibrato leave Range); measured by the microphone only.
    A('expression', 'Expression & control', 'Dynamics, vibrato, articulation and breath, as the microphone measures them', 'הבעה ושליטה: דינמיקה, ויברטו, ארטיקולציה ונשימה, כפי שהמיקרופון מודד'),
    A('harmony', 'Harmony', 'Holding your part against other voices', 'להחזיק את הקול שלכם מול קולות אחרים'),
    A('reading', 'Sight-reading', 'Singing new music from the page', 'לשיר מהדף מוזיקה שלא ראיתם'),
    A('improv', 'Improvisation', 'Scat over changes', 'סקאט על מהלכי אקורדים', { gated: true }),
    A('repertoire', 'Repertoire', 'Songs you learned and keep up', 'שירים שלמדתם ושומרים עליהם', { repertoire: true }),
  ],
  // the one Ear area map (earAreas.ts)
  ear: EAR_AREA_DEFS.map((d) => A(d.id, d.name.en, d.def.en, d.def.he, d.gated ? { gated: true } : {})),
};

/**
 * The family registry (owner 2026-12-11: adding an exercise family must be close to a one-place change): ONE typed
 * descriptor per family and course — today its area; later fields join `FamilyDesc` as optional members without
 * restructuring (see the interface). The areas' `families` / `coverage` lists are derived from it, so a new family is
 * one row here. Every family the generators emit must have a row (tests/areaMap.test.ts `family-registry-complete`).
 * Ear has no drill families (its exercises are topic levels, EAR_TIER).
 */
export const FAMILIES: Readonly<Record<CourseId, Readonly<Record<string, FamilyDesc>>>> = {
  keys: {
    'k-first': { area: 'technique' },
    scales: { area: 'technique' },
    arpeggios: { area: 'technique' },
    fingers: { area: 'technique' },
    advanced: { area: 'technique' },
    'k-indep': { area: 'technique' },
    'k-modes': { area: 'technique' },
    'k-mmhm': { area: 'technique' },
    'k-keyx': { area: 'technique' },
    'k-switch': { area: 'technique' },
    control: { area: 'touch' },
    'k-pedal': { area: 'touch' },
    'k-rhythm': { area: 'time' },
    'k-odd': { area: 'time' },
    cadences: { area: 'harmony' },
    voicings: { area: 'harmony' },
    'k-vl': { area: 'harmony' },
    'k-theory': { area: 'harmony' },
    'k-keys': { area: 'harmony' },
    'k-sharm': { area: 'harmony' },
    'k-sixdim': { area: 'harmony' },
    'k-reharm': { area: 'harmony' },
    'k-mediant': { area: 'harmony' },
    'k-cadlib': { area: 'harmony' },
    'k-dimcol': { area: 'harmony' },
    'k-comp': { area: 'comping' },
    'k-brazil': { area: 'comping' },
    'k-montuno': { area: 'comping' },
    'k-gospel': { area: 'comping' },
    'k-pop': { area: 'comping' },
    'k-souljazz': { area: 'comping' },
    'k-organ': { area: 'comping' },
    accomp: { area: 'solo' },
    'k-lh': { area: 'solo' },
    'k-tex': { area: 'solo' },
    'k-nola': { area: 'solo' },
    // SPEC-SOLO-PIANO v0.6 §10.6 item 7: Harmonize a melody (k-rbr, k-ctone) and the melody-in-the-voicing family moved
    // to Solo piano
    'k-harm': { area: 'solo' },
    'k-ctone': { area: 'solo' },
    'k-rbr': { area: 'solo' },
    harris: { area: 'improv' },
    jazz: { area: 'improv' },
    'k-bebop': { area: 'improv' },
    'k-vocab': { area: 'improv' },
    'k-keylick': { area: 'improv' },
    'k-harrisline': { area: 'improv' },
    'k-hlfast': { area: 'improv' },
    'k-ctx': { area: 'improv' },
    'k-solo': { area: 'improv' },
    'k-impro': { area: 'improv' },
    'k-istage': { area: 'improv' },
    'k-tpair': { area: 'improv' },
    licks: { area: 'improv', coverage: true },
    'k-ear': { area: 'byear' },
    'k-phrase': { area: 'byear' },
    'k-read': { area: 'reading' },
    'k-tune': { area: 'repertoire' },
    'k-gig': { area: 'repertoire' },
    'k-classic': { area: 'repertoire' },
  },
  guitar: {
    'g-first': { area: 'technique' },
    'g-fretting': { area: 'technique' },
    'g-picking': { area: 'technique' },
    'g-legato': { area: 'technique' },
    'g-lead': { area: 'technique' },
    'g-speed': { area: 'technique' },
    'g-fingerstyle': { area: 'technique' },
    'g-flamenco': { area: 'technique' },
    'g-scales': { area: 'technique' },
    'g-arps': { area: 'technique' },
    'g-meter': { area: 'time' },
    'g-riff': { area: 'time' },
    'g-prog': { area: 'time' },
    'g-chords': { area: 'harmony' },
    'g-vl': { area: 'harmony' },
    'g-harm': { area: 'harmony' },
    'g-theory': { area: 'harmony' },
    'g-keys': { area: 'harmony' },
    'g-harris': { area: 'harmony' },
    'g-ctone': { area: 'harmony' },
    'g-color': { area: 'harmony' },
    'g-cadlib': { area: 'harmony' },
    'g-jazz': { area: 'harmony' },
    'g-rhythm': { area: 'comping' },
    'g-jblues': { area: 'comping' },
    'g-brazil': { area: 'comping' },
    'g-guajeo': { area: 'comping' },
    'g-soul': { area: 'comping' },
    'g-cmel': { area: 'chordmelody' },
    'g-cmarr': { area: 'chordmelody' },
    'g-solojazz': { area: 'chordmelody' },
    'g-impro': { area: 'improv' },
    'g-bebop': { area: 'improv' },
    'g-harrisline': { area: 'improv' },
    'g-hlfast': { area: 'improv' },
    'g-tpair': { area: 'improv' },
    'g-ctx': { area: 'improv' },
    'g-solo': { area: 'improv' },
    'g-fusion': { area: 'improv' },
    licks: { area: 'improv', coverage: true },
    'g-ear': { area: 'byear' },
    'g-phrase': { area: 'byear' },
    'g-reading': { area: 'reading' },
    'g-tune': { area: 'repertoire' },
    'g-gig': { area: 'repertoire' },
  },
  bass: {
    'b-first': { area: 'technique' },
    'b-pluck': { area: 'technique' },
    'b-fret': { area: 'technique' },
    'b-length': { area: 'technique' },
    'b-legato': { area: 'technique' },
    'b-ext': { area: 'technique' },
    'b-pick': { area: 'technique' },
    'b-slap': { area: 'technique' },
    'g-bass': { area: 'technique' },
    'b-up-pos': { area: 'technique' },
    'b-up-arco': { area: 'technique' },
    'b-up-pizz': { area: 'technique' },
    'b-scale': { area: 'technique' },
    'b-up-scales': { area: 'technique' },
    'b-time': { area: 'time' },
    'b-pocket': { area: 'time' },
    'b-ghost': { area: 'time' },
    'b-feel': { area: 'time' },
    'b-swing': { area: 'time' },
    'b-styles': { area: 'time' },
    'b-latin': { area: 'time' },
    'b-soul': { area: 'time' },
    'b-nola': { area: 'time' },
    'b-riff': { area: 'time' },
    'b-odd': { area: 'time' },
    'b-prog': { area: 'time' },
    'b-poly': { area: 'time' },
    'b-chord': { area: 'lines' },
    'b-walk': { area: 'lines' },
    'b-barry': { area: 'lines' },
    'b-keys': { area: 'lines' },
    'b-counter': { area: 'lines' },
    'b-jform': { area: 'lines' },
    'b-std': { area: 'lines' },
    'b-cadlib': { area: 'lines' },
    'b-up-walk': { area: 'lines' },
    'b-impro': { area: 'improv' },
    'b-bebop': { area: 'improv' },
    'b-harrisline': { area: 'improv' },
    'b-hlfast': { area: 'improv' },
    'b-tpair': { area: 'improv' },
    'b-ctx': { area: 'improv' },
    'b-solo': { area: 'improv' },
    licks: { area: 'improv', coverage: true },
    'b-ear': { area: 'byear' },
    'b-phrase': { area: 'byear' },
    'b-read': { area: 'reading' },
    'b-posread': { area: 'reading' },
    'b-up-read': { area: 'reading' },
    'b-tune': { area: 'repertoire' },
    'b-gig': { area: 'repertoire' },
  },
  drums: {
    'd-first': { area: 'technique' },
    'd-strokes': { area: 'technique' },
    'd-rolls': { area: 'technique' },
    'd-diddles': { area: 'technique' },
    'd-pas': { area: 'technique' },
    'd-stick': { area: 'technique' },
    'd-brush': { area: 'technique' },
    'd-indep': { area: 'coord' },
    'd-feet': { area: 'coord' },
    'd-chapin': { area: 'coord' },
    'd-time': { area: 'grooves' },
    'd-rock': { area: 'grooves' },
    'd-funk': { area: 'grooves' },
    'd-shuffle': { area: 'grooves' },
    'd-jazz': { area: 'grooves' },
    'd-linear': { area: 'grooves' },
    'd-latin': { area: 'grooves' },
    'd-mideast': { area: 'grooves' },
    'd-prog': { area: 'grooves' },
    'd-count': { area: 'grooves' },
    'd-oddtempo': { area: 'grooves' },
    'd-synco': { area: 'grooves' },
    'd-fills': { area: 'form' },
    'd-form': { area: 'form' },
    'd-song': { area: 'form' },
    'd-trade': { area: 'form' },
    'd-ear': { area: 'byear' },
    'd-read': { area: 'reading' },
    'd-notation': { area: 'reading' },
  },
  voice: {
    'v-first': { area: 'pitch' },
    'v-pitch': { area: 'pitch' },
    'v-scale': { area: 'pitch' },
    'v-ear': { area: 'pitch' },
    'v-barry': { area: 'pitch' },
    'v-arp2': { area: 'pitch' },
    'v-leaps': { area: 'pitch' },
    'v-time': { area: 'time' },
    'v-range': { area: 'range' },
    'v-agility': { area: 'range' },
    'v-runs': { area: 'range' },
    'v-top': { area: 'range', coverage: true },
    'v-breath': { area: 'expression' },
    'v-dyn': { area: 'expression' },
    'v-vib': { area: 'expression' },
    'v-inflect': { area: 'expression' },
    'v-artic': { area: 'expression' },
    'v-harmony': { area: 'harmony' },
    'v-part': { area: 'harmony' },
    'v-sight': { area: 'reading' },
    'v-quick': { area: 'reading' },
    'v-scat': { area: 'improv' },
    'v-scat2': { area: 'improv' },
    'v-impro': { area: 'improv' },
    'v-jazz1': { area: 'improv' },
    'v-songs': { area: 'repertoire' },
    'v-standards': { area: 'repertoire' },
    'v-style': { area: 'repertoire' },
    'v-pop': { area: 'repertoire' },
  },
  ear: {},
};

/**
 * DA §3.3's base shares, % of the content minutes, as [jazz, classical, pop] (SPEC-WORKOUT-SUBAREA §2.2: per track). The
 * piano reads its two tracks' columns (Comping is O-jazz: SPEC-TRACKS §2, the classical column 0); a course without a
 * track table reads the column of its chosen preset row (§9.2); a course with neither (drums, Ear) one row, the first.
 * Voice: SPEC-VOICE-2 §4.4 (amends DA §3.3). An area left out has no share (Repertoire outside classical, bass
 * Repertoire).
 */
type Shares = Record<string, [number, number, number]>;
export const DA_SHARES: Record<CourseId, Shares> = {
  // SPEC-ETUDES §2.4 / owner 2026-12-19: Études is a sub-area of Repertoire, so its 10 folds back into Repertoire's classical
  // share (18 + 10 = 28; Technique stays 19; the column total unchanged)
  // owner 2026-12-20: a jazz-only learner gets a Repertoire (standards) block from Level 1, about a fifth of the day's minutes: the jazz
  // column gives Repertoire 15 and the other nine areas keep 85 of their 100 (rounded; the column still totals 100). Of the areas the plan
  // plans as blocks (Technique, Harmony, By ear, Reading, Improvisation: 60) that is 15 / 75 = 20 %. Classical and pop unchanged.
  keys: { technique: [16, 19, 18], touch: [3, 12, 4], time: [5, 4, 10], harmony: [12, 8, 14], comping: [12, 0, 20], solo: [5, 6, 8], improv: [17, 0, 10], byear: [10, 8, 10], reading: [5, 13, 6], repertoire: [15, 28, 0] },
  guitar: { technique: [18, 28, 22], time: [8, 8, 12], harmony: [15, 10, 12], comping: [15, 2, 22], chordmelody: [8, 10, 2], improv: [20, 0, 16], byear: [10, 10, 10], reading: [6, 17, 4], repertoire: [0, 15, 0] },
  bass: { technique: [15, 18, 18], time: [20, 35, 35], lines: [30, 20, 20], improv: [15, 10, 10], byear: [12, 12, 12], reading: [8, 5, 5] },
  drums: { technique: [15, 18, 18], coord: [20, 18, 18], grooves: [30, 34, 34], form: [17, 14, 14], byear: [10, 8, 8], reading: [8, 8, 8] },
  voice: { pitch: [24, 28, 30], time: [8, 6, 12], range: [14, 18, 18], expression: [8, 10, 8], harmony: [12, 12, 12], reading: [14, 20, 12], improv: [20, 0, 8], repertoire: [0, 6, 0] },
  // DA §3.3's Ear row (melody 25, harmony 25, rhythm 18, reading 12, theory 12, improv 8) in the seven-area ids
  // (earAreas EAR_AREA_ALIAS: melody → pitch, theory → reading, so Reading holds 12 + 12). Memory and Expression have
  // no DA share yet (an owner decision): they are not planned and never "waiting".
  ear: { pitch: [25, 25, 25], harmony: [25, 25, 25], rhythm: [18, 18, 18], reading: [24, 24, 24], improv: [8, 8, 8] },
};
/** Piano's Time and Touch are fed by doses (DA §3.4), hosted by their family; every other area by its id's host. */
const DA_DOSE: Record<CourseId, Record<string, 'time' | 'touch'>> = {
  keys: { time: 'time', touch: 'touch' },
  guitar: {},
  bass: {},
  drums: {},
  voice: {},
  ear: {},
};
function daRow(course: CourseId, id: string): AreaDa {
  const [jazz, classical, pop] = DA_SHARES[course][id] ?? [0, 0, 0];
  const dose = DA_DOSE[course][id];
  const piece = id === 'repertoire';
  const host: AxisHost = dose ? 'family' : id === 'improv' ? 'improv' : piece ? 'repertoire' : id === 'reading' ? 'sight' : 'matrix';
  // SPEC-WORKOUT-SUBAREA §2.2: the shares per track — the piano's two tracks (no pop track, SPEC-TRACKS v0.3); a course
  // without a track table, its preset rows (registry `rows`, §9.2: one chosen); a course with neither, one row (its id)
  const cols: Record<string, number> = { jazz, classical, pop };
  const rows: readonly string[] = courseTrackIds(course);
  const share: Record<string, number> = rows.length ? Object.fromEntries(rows.map((r) => [r, cols[r]])) : { [course]: jazz };
  return { share, floor: piece ? DA_FLOOR.piece : id === 'byear' || id === 'reading' ? DA_FLOOR.light : DA_FLOOR.content, host, ...(dose ? { dose } : {}) };
}

/** An area row with its family lists, derived from FAMILIES (registry order), and its DA row. */
function withFamilies(course: CourseId): AreaDef[] {
  const fams = Object.entries(FAMILIES[course]);
  return AREA_ROWS[course].map((r): AreaDef => {
    const cov = fams.filter(([, d]) => d.area === r.id && d.coverage).map(([f]) => f);
    return { ...r, families: fams.filter(([, d]) => d.area === r.id && !d.coverage).map(([f]) => f), ...(cov.length ? { coverage: cov } : {}), da: daRow(course, r.id) };
  });
}
/** The areas of every course (the AXES ids), each with its families from the registry. */
export const AREA_MAP: Record<CourseId, AreaDef[]> = {
  keys: withFamilies('keys'),
  guitar: withFamilies('guitar'),
  bass: withFamilies('bass'),
  drums: withFamilies('drums'),
  voice: withFamilies('voice'),
  ear: withFamilies('ear'),
};

/** A family's descriptor in a course (undefined = not a family of that course). */
export function familyDesc(course: CourseId, family: string): FamilyDesc | undefined {
  return FAMILIES[course]?.[family];
}

/** SM §2.6: the Ear axes' rating skills (internal routing for "practise this"; never a level, never shown as a number). */
export const EAR_AXIS_SKILLS: Record<string, string[]> = Object.fromEntries(EAR_AREA_DEFS.map((d) => [d.id, [...d.skills]]));

/** SM §3.6: levels whose content belongs to another family's area (level id → that family), plus the generated 3rds rows
 *  (§2.2 rule 7). The one level table (m17): there is no second one. */
export const LEVEL_HOME: Record<string, string> = {
  'control-11': 'k-read',
  'control-12': 'k-read',
  'voicings-11': 'k-comp',
  'voicings-14': 'k-comp',
  'voicings-17': 'k-comp',
  'k-reharm-5': 'k-comp',
  'k-reharm-7': 'k-tex',
  'harris-9': 'k-sixdim',
  'harris-10': 'k-sixdim',
  'harris-13': 'k-sixdim',
  'jazz-8': 'k-tex',
  // Owner 2026-12-23: comp and solo is Solo piano (as STEP_SUB has it: left-hand harmony)
  'k-solo-11': 'k-lh',
  'k-solo-12': 'k-lh',
  // Owner 2026-12-23: arpeggiated triads on every degree are Technique, arpeggios
  'k-sharm-7': 'arpeggios',
  'k-sharm-8': 'arpeggios',
  // SOLO v0.6 §10.6 item 7: the reharm steps of other families moved with Harmonize to Solo piano
  'k-reharm-4': 'k-rbr',
  'k-reharm-16': 'k-rbr',
  'k-reharm-18': 'k-rbr',
  'k-reharm-23': 'k-rbr',
  'k-reharm-24': 'k-rbr',
  'k-theory-5': 'k-rbr',
  // SKILL-MAP v7.2: k-harm-2…13 moved to Solo piano; k-harm-1 (the melody alone) is Repertoire, as STEP_SUB has it
  'k-harm-1': 'k-tune',
  'k-tune-7': 'k-rbr',
  'k-tune-8': 'k-rbr',
  'k-tune-9': 'k-rbr',
  'k-tune-10': 'k-rbr',
  // SPEC-PRACTICE-BY-SUBAREA §10 B10: staccato double notes are Touch · articulation (STEP_SUB), not finger work
  'advanced-12': 'control',
  'advanced-13': 'control',
  'd-first-5': 'd-rock',
  'd-first-7': 'd-read',
  'd-stick-6': 'd-chapin',
  // SPEC-VOICE-2 §4.1: voice levels by their path step id `vocal:<ref>` (decimal, no leading zeros).
  'vocal:2105': 'v-time',
  'vocal:1201': 'v-harmony',
  'vocal:1202': 'v-harmony',
  'vocal:303': 'v-harmony',
  'vocal:304': 'v-harmony',
  'vocal:305': 'v-harmony',
  'vocal:501': 'v-agility',
  'vocal:502': 'v-agility',
  'vocal:503': 'v-agility',
  'vocal:504': 'v-agility',
  // rule 7 (m18): a k-sharm / g-harm level whose every spec is a 3rds kind (THIRDS_KINDS) is scale technique.
  // Generated from the catalogue by tests/areaMap.test.ts (GEN_AREA_MAP=1 rewrites the block; the guard fails when stale).
  // <generated thirds>
  "k-sharm-1": "scales",
  "k-sharm-2": "scales",
  "k-sharm-3": "scales",
  "k-sharm-4": "scales",
  "k-sharm-5": "scales",
  "k-sharm-6": "scales",
  "g-harm-1": "g-scales",
  "g-harm-2": "g-scales",
  "g-harm-3": "g-scales",
  // </generated thirds>
};

/** Spec kinds that drill the scale itself, note by note or in diatonic 3rds (rule 7, m18). */
export const THIRDS_KINDS: ReadonlySet<string> = new Set(['hl-line', 'hl-3b', 'hl-3t']);
/** The technique family a 3rds level of a harmonised-spine family moves to. */
export const THIRDS_HOME: Readonly<Record<string, string>> = { 'k-sharm': 'scales', 'g-harm': 'g-scales' };
/** Rule 7 (m18): the LEVEL_HOME row of a k-sharm / g-harm level — technique only when EVERY spec is a 3rds kind (as
 *  stages.ts's `specs.every`); a mixed level stays in Harmony (null). The generated rows are this over the catalogue. */
export function thirdsHome(level: { id: string; specs: readonly { kind: string }[] }): string | null {
  const home = THIRDS_HOME[familyOfLevelId(level.id)];
  return home && level.specs.length > 0 && level.specs.every((s) => THIRDS_KINDS.has(s.kind)) ? home : null;
}

/** Rule 10 (H12): levels of identical material (every item of one is a pass twin of an item of another, practice/
 *  passUnion.ts PASS_TWINS), as alias sets in catalogue order (the course's family order, then level order). Generated
 *  by tests/areaMap.test.ts (GEN_AREA_MAP=1 rewrites the block; the guard fails when stale). */
export const LEVEL_TWINS: readonly (readonly string[])[] = [
  // <generated twins>
  ["jazz-8","k-sharm-69"],
  ["accomp-5","accomp-10","k-nola-6","k-nola-7","k-nola-8"],
  ["k-sharm-23","k-sharm-31"],
  ["k-harm-8","k-tex-14"],
  ["k-harrisline-10","k-harrisline-11","k-harrisline-15","k-hlfast-1"],
  ["k-harrisline-14","k-harrisline-18","k-harrisline-30","k-hlfast-4"],
  ["k-impro-1","k-impro-2","k-impro-3"],
  ["k-impro-4","k-impro-5","k-impro-7"],
  ["k-brazil-12","k-brazil-14"],
  ["k-montuno-6","k-montuno-17"],
  ["k-montuno-7","k-montuno-11"],
  ["k-gospel-13","k-gospel-14"],
  ["g-picking-4","g-speed-5"],
  ["g-picking-6","g-speed-3"],
  ["g-chords-4","g-rhythm-2"],
  ["g-jazz-12","g-solojazz-1"],
  ["g-harrisline-1","g-hlfast-1"],
  ["g-harrisline-2","g-hlfast-4"],
  ["g-harrisline-4","g-hlfast-2"],
  ["g-prog-1","g-meter-3"],
  ["g-prog-4","g-meter-5"],
  ["g-prog-5","g-meter-6"],
  ["g-prog-7","g-fusion-1"],
  ["b-fret-7","b-slap-2"],
  ["b-read-3","b-up-read-1"],
  ["b-read-4","b-up-read-2"],
  ["b-read-5","b-up-read-3","b-up-read-4"],
  ["b-read-6","b-read-7"],
  ["b-ghost-2","b-ghost-4"],
  ["b-walk-1","b-up-walk-1"],
  ["b-walk-2","b-up-walk-2"],
  ["b-walk-3","b-up-walk-3"],
  ["b-walk-4","b-walk-17","b-up-walk-4"],
  ["b-walk-7","b-up-walk-5"],
  ["b-swing-6","b-up-walk-7"],
  ["b-harrisline-1","b-hlfast-1"],
  ["b-soul-1","b-soul-5","b-soul-6"],
  ["b-nola-1","b-nola-4","b-nola-5"],
  ["b-pick-2","b-slap-7"],
  ["b-odd-2","b-poly-7"],
  // </generated twins>
];

export const areasOf = (course: CourseId): AreaDef[] => AREA_MAP[course] ?? [];
/** Owner decisions 2026-12-17 (evening): the two channel areas of an instrument course (their levels come only from
 *  fresh, unnamed material and decide how every other item is shown: presentationMode.ts). */
export const channelOfArea = (id: string): 'reading' | 'byear' | null => (id === 'reading' || id === 'byear' ? id : null);
export const areaDef = (course: CourseId, id: string): AreaDef | undefined => areasOf(course).find((a) => a.id === id);
/** The English area name (only AxisName renders it on screen). */
export const areaName = (course: CourseId, id: string): string => areaDef(course, id)?.name ?? id;

const FAMILY_AREA = new Map<string, string>();
const COVER_AREA = new Map<string, string>();
for (const [course, list] of Object.entries(AREA_MAP))
  for (const a of list) {
    for (const f of a.families) FAMILY_AREA.set(`${course}|${f}`, a.id);
    for (const f of a.coverage ?? []) COVER_AREA.set(`${course}|${f}`, a.id);
  }

/** The family of a level id (`scales-8` → `scales`, `k-keyx-3` → `k-keyx`). */
export function familyOfLevelId(levelId: string): string {
  return levelId.replace(/-\d+$/, '');
}

/** The area a family's content ranks on, after the level's LEVEL_HOME move; undefined = coverage only / unknown. Ear
 *  (rule 9): the topic level `topic:level` in EAR_TIER (an unplaced level ranks nowhere yet). */
export function rankAreaOf(course: CourseId, family: string, levelId?: string): string | undefined {
  if (course === 'ear') return levelId ? EAR_TIER[levelId]?.area : undefined;
  const home = levelId ? LEVEL_HOME[levelId] : undefined;
  const area = FAMILY_AREA.get(`${course}|${home ?? family}`);
  return levelId && area && PIECE_AREAS.has(`${course}|${area}`) ? (stepArea(levelId) ?? area) : area;
}

/** A piece area's evidence is learned pieces, never drill steps: a drill step of one of its families (a tune's comping, a
 *  gig form) ranks in the area of its sub-area, the one that asks for it, or its pass would be read by no area at all
 *  (2026-12-23, docs/research/LEVEL-TIME-SIM-2026-12-23.md §6). */
const PIECE_AREAS: ReadonlySet<string> = new Set(Object.entries(AREA_MAP).flatMap(([c, list]) => list.filter((a) => a.repertoire).map((a) => `${c}|${a.id}`)));
const stepArea = (levelId: string): string | undefined => (STEP_SUB[levelId] ? SUB_AREA[STEP_SUB[levelId]].area : undefined);

/** Every family with a level that ranks on this area: its own, then those whose level moved in (`LEVEL_HOME`, a piece
 *  area's drill steps). The one list the exercise readers walk; each level is still asked with `rankAreaOf`. */
export function areaFamilies(course: CourseId, area: string): string[] {
  const own = areaDef(course, area)?.families ?? [];
  const fams = new Set(own);
  for (const [lv, home] of Object.entries(LEVEL_HOME)) if (own.includes(home) && !lv.startsWith('vocal:')) fams.add(familyOfLevelId(lv));
  for (const a of areasOf(course)) if (a.repertoire && a.id !== area) for (const f of a.families) if (!fams.has(f) && Object.keys(STEP_SUB).some((id) => familyOfLevelId(id) === f && rankAreaOf(course, f, id) === area)) fams.add(f);
  return [...fams];
}

/** The area of a family / level, coverage included (its minutes count there); null = no area (an unknown family). */
export function areaOf(course: CourseId, family: string, levelId?: string): string | null {
  return rankAreaOf(course, family, levelId) ?? COVER_AREA.get(`${course}|${family}`) ?? null;
}


const TWIN_FIRST = new Map<string, string>();
const TWIN_SET = new Map<string, readonly string[]>();
for (const set of LEVEL_TWINS)
  for (const id of set) {
    TWIN_FIRST.set(id, set[0]);
    TWIN_SET.set(id, set);
  }

/** Rule 10: the one area a pass record of `levelId` counts in — the area of its alias set's first member (the level's own
 *  area when it has no identical twin); null when the level ranks nowhere (an unknown family, coverage). */
export function primaryArea(course: CourseId, levelId: string): string | null {
  const first = TWIN_FIRST.get(levelId) ?? levelId;
  return rankAreaOf(course, familyOfLevelId(first), first) ?? null;
}
/** Rule 10's other side (2026-12-23): the identical levels that rank in ANOTHER area. Identical material is one exercise of
 *  one area's breadth, but every sub-area that asks for it reads the pass: a sub-area can hold keys no other step offers. */
export function twinsElsewhere(course: CourseId, levelId: string): string[] {
  const set = TWIN_SET.get(levelId);
  if (!set) return [];
  const own = rankAreaOf(course, familyOfLevelId(levelId), levelId);
  return set.filter((id) => id !== levelId && rankAreaOf(course, familyOfLevelId(id), id) !== own);
}

const RUNG_SEP = '#r'; // techniqueAreas.ts RUNG_SEP: a rung exercise is `<levelId>#r<t>`
/**
 * Rule 11 (M8): the area a pass record counts in now. A level id (or a rung of one) → `primaryArea` of the level; a
 * transfer record `xfer:<family>:<tier>` → its family's area; anything else (`blk:`, `read:`, `rep:`, an id no catalogue
 * knows) → undefined: the caller keeps it, which is the behaviour before the filter.
 */
export function storedPassArea(course: CourseId, exerciseId: string): string | undefined {
  if (exerciseId.startsWith('xfer:')) return rankAreaOf(course, exerciseId.slice(5).split(':')[0]);
  if (exerciseId.includes(':')) return undefined;
  const i = exerciseId.indexOf(RUNG_SEP);
  return primaryArea(course, i < 0 ? exerciseId : exerciseId.slice(0, i)) ?? undefined;
}
/**
 * Owner 2026-12-23 (stored passes never fall): the levels an owner decision moved to another area, and until when a pass counts
 * where it was earned too — in the old area, and in the old sub-area (`sub`, where that changed). A pass from after the move
 * counts in the new home only.
 */
export const MOVED_LEVELS: Readonly<Record<string, { from: string; sub?: PianoSubId; until: number }>> = {
  'k-sharm-7': { from: 'harmony', sub: 'build', until: Date.parse('2026-12-24T12:00:00Z') },
  'k-sharm-8': { from: 'harmony', sub: 'build', until: Date.parse('2026-12-24T12:00:00Z') },
  'k-solo-11': { from: 'improv', until: Date.parse('2026-12-24T12:00:00Z') },
  'k-solo-12': { from: 'improv', until: Date.parse('2026-12-24T12:00:00Z') },
};
/** The record id of a pass from before its level's move, read by its old sub-area (subAreas.ts `subOf`). */
export const wasRecordId = (sub: PianoSubId, levelId: string): string => `${WAS_PREFIX}${sub}:${levelId}`;
/** Rule 11: keep a pass record on `area` only when it counts there now (unknown ids are kept), or was earned there before the
 *  level moved (`at`, MOVED_LEVELS). */
export function keepStoredPass(course: CourseId, area: string, exerciseId: string, at?: number): boolean {
  const m = MOVED_LEVELS[exerciseId];
  if (m && m.from === area && at !== undefined && at < m.until) return true;
  const a = storedPassArea(course, exerciseId);
  return a === undefined || a === area;
}

/**
 * §2.4: a retired DA section id (`toneturn.daCover`, a saved WorkoutRun, a snapshot) → the area ids it reads as; the
 * one table of old area ids (the labels' old Ear area ids too). Drums `reading` is also a current id: callers apply it
 * only to data written before K2 (the cover log's version mark, a snapshot without `areas: 2`).
 */
const LEGACY: Record<CourseId, Record<string, string[]>> = {
  keys: { tone: ['touch'] },
  guitar: { rhythm: ['time', 'comping'] },
  bass: { groove: ['time'] },
  drums: { groove: ['grooves'], styles: ['grooves'], reading: ['reading', 'byear'] },
  ear: { melody: ['pitch'], theory: ['reading'] }, // the six-area ids (earAreas EAR_AREA_ALIAS)
  voice: {},
};
export function legacyAreaId(course: CourseId, id: string): string[] {
  return LEGACY[course]?.[id] ?? [id]; // `?.`: a course id read from stored data may be unknown
}

/** The host of an area's daily-plan segment (DA §3.3 row; 'matrix' for an id the course does not have). */
export const daHostOf = (course: CourseId, id: string): AxisHost => areaDef(course, id)?.da.host ?? 'matrix';

const FAMILY_SETS = new Map<CourseId, ReadonlySet<string>>();
/**
 * Every family of a drill course (its areas' primary families; undefined for a course without drills: Ear, Voice). The channel numbers (fresh ear takes, sight takes) count only these items, so one instrument's
 * takes never move another course's By ear / Reading (AUDIT-SKILL-MAP F7). Coverage ('licks', the shared lick book) is
 * no course's family.
 */
export function courseFamilies(course: CourseId): ReadonlySet<string> | undefined {
  if (!COURSE_DEFS[course].drills) return undefined;
  let s = FAMILY_SETS.get(course);
  if (!s) FAMILY_SETS.set(course, (s = new Set(areasOf(course).flatMap((a) => a.families))));
  return s;
}
