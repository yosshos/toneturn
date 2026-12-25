// What each course is made of, one row per course (AUDIT-UNIFY-FINAL W6: a course is content): its areas, its exercise families and the area
// each ranks on, its shares of the daily plan, its sub-areas with their steps, and the area ids it no longer has. A course = a row here,
// a row in registry/index.ts (its instrument, its entry), its families (drills/catalogue.ts) and, when it has one, its key ladder
// (drills/ladders.ts); a level that needs a place no rung or table gives writes it itself (LevelDef.contentLevel). Data only: areaMap.ts
// and subAreas.ts are the lookups. tests/newInstrument.test.ts adds a made-up course by these alone and plays it to a level.

import type { AreaDef } from './areaMap';
import { EAR_AREA_DEFS } from './earAreas';
import { PIANO_ALSO, PIANO_HOME_ALSO, PIANO_SCOPE, PIANO_STEPS, PIANO_SUBS, type PianoSubId } from './pianoSubs';
import type { CourseId } from './registry';
import type { AlsoCredit, StepRow, SubAreaDef, SubScope } from './subAreas';

/** A sub-area id, of any course: one course's alone (a stored record names it with no course). A course that gets sub-areas adds its ids. */
export type SubId = PianoSubId;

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

/** An area as authored: everything but its family lists (those come from the course's families) and its DA row (its shares). */
type AreaRow = Omit<AreaDef, 'families' | 'coverage' | 'da'>;
const A = (id: string, name: string, en: string, he: string, extra: Partial<AreaRow> = {}): AreaRow => ({ id, name, def: { en, he }, ...extra });
const REP_EN = 'Tunes, pieces and licks you learned and keep up';
const REP_HE = 'שירים, יצירות וליקים שלמדתם ושומרים עליהם';
const IMPROV_EN = 'Lines over changes, by rules and on unseen changes';
const IMPROV_HE = 'קווים על מהלכי אקורדים, לפי כללים ועל מהלכים חדשים';

/** The day's shares, % of the content minutes, by area as [jazz, classical, pop] (see COURSE_CONTENT). */
type Shares = Record<string, [number, number, number]>;

/** A course's sub-areas. `steps`: each family's drill steps by sub-area (a step in one alone); `also`, `homeAlso`: the second sub-area a take
 *  credits by one of its parts; `scope`: per track (absent = no tracks: every sub-area counts for everyone). */
export interface CourseSubs {
  readonly areas: readonly SubAreaDef[];
  readonly steps: readonly StepRow[];
  readonly also?: readonly (readonly [family: string, steps: readonly number[], credits: readonly AlsoCredit[]])[];
  readonly homeAlso?: Readonly<Partial<Record<SubId, readonly AlsoCredit[]>>>;
  readonly scope?: Readonly<Partial<Record<SubId, SubScope>>>;
}
/** No sub-areas yet: the area's level stands alone. */
const NO_SUBS: CourseSubs = { areas: [], steps: [] };

export interface CourseContent {
  /** The ordered areas (Repertoire last, where the course has one). */
  readonly areas: readonly AreaRow[];
  /** The family registry (owner 2026-12-11: adding an exercise family must be close to a one-place change): ONE typed
   * descriptor per family and course — today its area; later fields join `FamilyDesc` as optional members without
   * restructuring (see the interface). The areas' `families` / `coverage` lists are derived from it, so a new family is
   * one row here. Every family the generators emit must have a row (tests/areaMap.test.ts `family-registry-complete`).
   * Ear has no drill families (its exercises are topic levels, EAR_TIER).
   */
  readonly families: Readonly<Record<string, FamilyDesc>>;
  /** DA §3.3's base shares, % of the content minutes, as [jazz, classical, pop] (SPEC-WORKOUT-SUBAREA §2.2: per track). The
   * piano reads its two tracks' columns (Comping is O-jazz: SPEC-TRACKS §2, the classical column 0); a course without a
   * track table reads the column of its chosen preset row (§9.2); a course with neither (drums, Ear) one row, the first.
   * Voice: SPEC-VOICE-2 §4.4 (amends DA §3.3). An area left out has no share (Repertoire outside classical, bass
   * Repertoire).
   */
  readonly shares: Shares;
  /** The areas fed by doses (DA §3.4: the piano's Time and Touch), hosted by their family; every other area by its id's host. */
  readonly doses?: Readonly<Record<string, 'time' | 'touch'>>;
  readonly subs: CourseSubs;
  /** §2.4: a retired DA section id → the area ids it reads as (areaMap.ts legacyAreaId). */
  readonly retired?: Readonly<Record<string, string[]>>;
}

export const COURSE_CONTENT: Readonly<Record<CourseId, CourseContent>> = {
  keys: {
    areas: [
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
    families: {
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
    // SPEC-ETUDES §2.4 / owner 2026-12-19: Études is a sub-area of Repertoire, so its 10 folds back into Repertoire's classical
    // share (18 + 10 = 28; Technique stays 19; the column total unchanged)
    // owner 2026-12-20: a jazz-only learner gets a Repertoire (standards) block from Level 1, about a fifth of the day's minutes: the jazz
    // column gives Repertoire 15 and the other nine areas keep 85 of their 100 (rounded; the column still totals 100). Of the areas the plan
    // plans as blocks (Technique, Harmony, By ear, Reading, Improvisation: 60) that is 15 / 75 = 20 %. Classical and pop unchanged.
    shares: { technique: [16, 19, 18], touch: [3, 12, 4], time: [5, 4, 10], harmony: [12, 8, 14], comping: [12, 0, 20], solo: [5, 6, 8], improv: [17, 0, 10], byear: [10, 8, 10], reading: [5, 13, 6], repertoire: [15, 28, 0] },
    doses: { time: 'time', touch: 'touch' },
    subs: { areas: PIANO_SUBS, steps: PIANO_STEPS, also: PIANO_ALSO, homeAlso: PIANO_HOME_ALSO, scope: PIANO_SCOPE },
    retired: { tone: ['touch'] },
  },
  guitar: {
    areas: [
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
    families: {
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
    shares: { technique: [18, 28, 22], time: [8, 8, 12], harmony: [15, 10, 12], comping: [15, 2, 22], chordmelody: [8, 10, 2], improv: [20, 0, 16], byear: [10, 10, 10], reading: [6, 17, 4], repertoire: [0, 15, 0] },
    subs: NO_SUBS,
    retired: { rhythm: ['time', 'comping'] },
  },
  bass: {
    areas: [
      A('technique', 'Technique', 'Plucking, fretting, scales, shifting, slap', 'פריטה, לחיצה, סולמות, מעברי פוזיציה, סלאפ'),
      A('time', 'Time & groove', 'The pocket: steady time, feels and styles', 'הכיס: זמן יציב, תחושות וסגנונות'),
      A('lines', 'Lines & harmony', 'Chord tones, walking lines and the form', 'צלילי אקורד, בס מהלך והצורה'),
      A('improv', 'Improvisation', 'Fills, solos and lines over changes', 'מעברים, סולו וקווים על מהלכי אקורדים'),
      A('byear', 'By ear', 'Hear a bass line or phrase and play it back', 'לשמוע קו בס או משפט ולנגן אותו'),
      A('reading', 'Sight-reading', 'Play new lines and charts at first sight', 'לנגן קווים וצ׳ארטים שלא ראיתם'),
      A('repertoire', 'Repertoire', REP_EN, REP_HE, { repertoire: true }),
    ],
    families: {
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
    shares: { technique: [15, 18, 18], time: [20, 35, 35], lines: [30, 20, 20], improv: [15, 10, 10], byear: [12, 12, 12], reading: [8, 5, 5] },
    subs: NO_SUBS,
    retired: { groove: ['time'] },
  },
  drums: {
    areas: [
      A('technique', 'Rudiments', 'Strokes, rolls, rudiment families, brushes', 'מכות, גלגולים, משפחות רודימנטים, מברשות'),
      A('coord', 'Coordination', 'Four limbs, each with its own part', 'ארבע גפיים, כל אחת בתפקיד שלה'),
      A('grooves', 'Grooves', 'Grooves, feels, styles and meters, in steady time', 'גרובים, תחושות, סגנונות ומשקלים, בזמן יציב'),
      A('form', 'Fills & form', 'Fills and set-ups that land on the form', 'מעברים והכנות שנוחתים על הצורה'),
      A('byear', 'By ear', 'Hear a groove or a fill and play it back', 'לשמוע גרוב או מעבר ולנגן אותו'),
      A('reading', 'Sight-reading', 'Rhythms and charts at first sight', 'קצבים וצ׳ארטים ממבט ראשון'),
    ],
    families: {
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
    shares: { technique: [15, 18, 18], coord: [20, 18, 18], grooves: [30, 34, 34], form: [17, 14, 14], byear: [10, 8, 8], reading: [8, 8, 8] },
    subs: NO_SUBS,
    retired: { groove: ['grooves'], styles: ['grooves'], reading: ['reading', 'byear'] },
  },
  voice: {
    areas: [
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
    families: {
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
    shares: { pitch: [24, 28, 30], time: [8, 6, 12], range: [14, 18, 18], expression: [8, 10, 8], harmony: [12, 12, 12], reading: [14, 20, 12], improv: [20, 0, 8], repertoire: [0, 6, 0] },
    subs: NO_SUBS,
  },
  // the one Ear area map (earAreas.ts)
  ear: {
    areas: EAR_AREA_DEFS.map((d) => A(d.id, d.name.en, d.def.en, d.def.he, d.gated ? { gated: true } : {})),
    families: {},
    // DA §3.3's Ear row (melody 25, harmony 25, rhythm 18, reading 12, theory 12, improv 8) in the seven-area ids
    // (earAreas EAR_AREA_ALIAS: melody → pitch, theory → reading, so Reading holds 12 + 12). Memory and Expression have
    // no DA share yet (an owner decision): they are not planned and never "waiting".
    shares: { pitch: [25, 25, 25], harmony: [25, 25, 25], rhythm: [18, 18, 18], reading: [24, 24, 24], improv: [8, 8, 8] },
    subs: NO_SUBS,
    // the six-area ids (earAreas EAR_AREA_ALIAS)
    retired: { melody: ['pitch'], theory: ['reading'] },
  },
};
