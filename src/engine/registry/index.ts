// SPEC-COURSE-REGISTRY §4.1 (R1 step 1): the one course and instrument registry. Courses (what the learner picks),
// instruments (what is measured and heard) and modes (an instrument inside a course: organ in keys, upright in bass).
// Only primitives and ids; only whole-statement `import type { … }` from outside this folder (erased at compile time: no
// runtime edge, no import cycle; CR-IMPORT-1). Today's local unions are derived from these rows (step 5); the rows hold
// today's values exactly (zero behaviour change, B6). The modes organ and upright are DATA ONLY until step 9: no code
// reads modes[1…] before then (CR-MODE-0).
import type { CourseSub, DomainId } from '../rating';
import type { SkillId } from '../lesson';

type T2 = { readonly en: string; readonly he: string };
export type Na = { readonly na: string };

export const COURSE_IDS = ['ear', 'voice', 'keys', 'guitar', 'bass', 'drums'] as const; // today's order (CR-ORDER-1)
export type CourseId = (typeof COURSE_IDS)[number];
export const INSTRUMENT_IDS = ['piano', 'organ', 'guitar', 'bass', 'upright', 'drums', 'voice'] as const;
export type InstrumentId = (typeof INSTRUMENT_IDS)[number];

/** The input an item of each kind listens to (ItemInput): fixed by the kind, so a row cannot contradict it. */
type KindInput = { keyboard: 'keys'; 'strings-on-neck': 'guitar'; kit: 'drums'; voice: 'sung'; wind: 'mic' };
type Kind = keyof KindInput;
interface DefBase {
  /** The value written in DrillSpec.instrument / item ids / storage today (D3). Never changes. null = no Drill items. */
  readonly storedAs: string | null;
  /** A mode instrument: the main instrument it is a variant of (organ → piano, upright → bass). null = a main instrument. */
  readonly variantOf: InstrumentId | null;
  /** Membership of today's unions. The union member is the union key, storedAs ?? id (D7). */
  readonly inLadderInst: boolean; // LadderInst ×2, TierInst, SubInst
  readonly inKeyInstrument: boolean;
  readonly inLickInstrument: boolean;
  // step 5 (§4.4): the rest of today's instrument unions, each from its flag
  readonly inTuneInst: boolean; // TuneInst (tuneUp.ts)
  readonly inNeckInstrument: boolean; // ⊆ NeckInstrument (fretboard.ts: a tuning-table type, not derived)
  readonly inHeadInstrument: boolean; // HeadInstrument (heads.ts)
  readonly inDrillCreatorInst: boolean; // Inst (DrillCreator.tsx, SoloChorus.tsx)
  readonly inPartnerInstrument: boolean; // InstrumentId (partner/counts.ts)
  readonly piece: string | null; // PieceInstrumentId
  readonly setup: InstrumentSetup | 'kit' | null;
  /** Its name on screen (a mode's own name is on the course row). */
  readonly name: T2;
  /** The one character it is written as in a phrase code (encore/assign.ts); like storedAs, it never changes. null = no phrases. */
  readonly wire: string | null;
  readonly profile: InstrumentProfile;
}
export type InstrumentDef = { [K in Kind]: DefBase & { readonly kind: K; readonly itemInput: KindInput[K] } }[Kind];
/** The settings a mode is read from (D8), each through its own reader (SETTING_READERS, step 9). 'saxType' has no mode
 *  that reads it until SAX step 4 registers the sax course. */
export type SettingKey = 'bassTuning' | 'saxType';
export interface CourseMode {
  readonly id: string;
  readonly instrument: InstrumentId | null;
  readonly name: T2;
  /** The setting this mode is read from (D8); null = the main mode, or no setting. Data only until step 9. */
  readonly fromSetting: { readonly key: SettingKey; readonly values: readonly string[] } | null;
}
export interface CourseEntry {
  /** Not fully reviewed yet (owner 2026-12-22): a Beta pill wherever the course is chosen or named (kit BetaPill, read
   *  through isBetaCourse). */
  readonly beta: boolean;
  readonly modes: readonly [CourseMode, ...CourseMode[]]; // [0] = main = today; modes[1..] read from step 9 only
  readonly familyPrefixes: readonly string[];
  /** Family ids owned without (or against) a prefix (step 3, D4): the piano families with no prefix, and 'g-bass' (a bass
   *  family whose id keeps the old g- prefix so stored progress stays valid). familyOwner reads these before the prefixes. */
  readonly familyIds: readonly string[];
  readonly testCourse: boolean; // TestCourse (testPlacement.ts)
  readonly topTier: number; // courseTopTier (tiers.ts): voice 7, every other 8 (ear too)
  /** The areas the course's workout may draw area blocks from (COURSE_AREAS, step 2). */
  readonly areas: readonly DomainId[];
  /** The skills the course's own Find my level measures; null = a sectioned test (COURSE_PLACEMENT_SKILLS, step 2). */
  readonly placementSkills: readonly SkillId[] | null;
  // step 5 (§4.4): the course unions, each from its flag
  readonly playbackGames: boolean; // PlaybackInst (instGames.ts), RiffInstrument (riffEcho.ts): course ids
  readonly channel: boolean; // ChannelCourse (snapshot.ts)
  readonly drills: boolean; // DrillCourse (drillAreas.ts)
  /** SPEC-TRACKS §7, SPEC-MULTI-TRACK §4.1 item 5, §5: the course's tracks (a learner picks 1 to N, main first); [] = a
   *  course without tracks (one implicit track). A course gains tracks by data here plus its scope table
   *  (subAreas.ts scopeTableOf): no screen or engine branch per course. */
  readonly tracks: readonly TrackId[];
  /** SPEC-COURSE-ENTRY §3.2: 'many' = 1..N tracks with a main one (piano); 'one' = exactly one (guitar, bass, voice). */
  readonly pick: 'many' | 'one';
  /** Optional add-ons (weights only, never a level of their own): off by default (§3.2, D3, D4). */
  readonly extras: readonly TrackId[];
  /** Preselected on the Tracks step and the record's fallback ([] for a course without tracks: the empty record). */
  readonly defaultTracks: readonly TrackId[];
  /** The course-scope settings this course offers (SETTING_DEFS ids, registry/settings.ts, §3.5). */
  readonly settings: readonly CourseSettingId[];
  /** The answer modes a learner may leave out in this course (only modes it has content for). */
  readonly answers: readonly ('sing' | 'mic')[];
  /** Course-start wording (play / sing / know), the 1-5 self-ratings, the level-test runner (§3.2). `levelTestEar`: how the
   *  level test's by-ear probes are answered (levelTest/earAnswer.ts). 'instrument' = only hear-then-play items, never an answer
   *  entered on the screen (owner 2026-12-22, piano: identification by buttons is the Ear course's own test); 'any' = as the
   *  content gives them. */
  readonly entry: { readonly verb: 'play' | 'sing' | 'know'; readonly selfRatings: boolean; readonly levelTest: 'drills' | 'vocal' | 'ear'; readonly levelTestEar: 'instrument' | 'any' };
  /** DA §5.1, §3.1: how long its practice day is. */
  readonly day: CourseDay;
  /** The exam board its levels read as (a hint, SM §2.3). */
  readonly syllabus: 'ABRSM' | 'ABRSM aural' | 'RSL' | 'RSL Vocals';
  /** SPEC-STANDARDS-LIBRARY v1.6 §14.2: the course's tunes repertoires, one `TunesTrack` each (data only; the rank, the Role
   *  cards and the chip are one engine, engine/tunes/); [] = none. */
  readonly tunes: readonly TunesTrackDef[];
}

export interface DayPresets {
  /** Minutes of the daily preset; the 3x and 1x a week presets as [sessions, minutes]. */
  readonly daily: number;
  readonly x3: readonly [number, number];
  readonly x1: readonly [number, number];
}
export interface CourseDay extends DayPresets {
  /** A track whose presets differ (SPEC-WORKOUT-SUBAREA §9.2: the learner's chosen row). */
  readonly byTrack?: { readonly [track: string]: DayPresets };
  /** The weekly doses it has beside its areas (Time and Touch are areas of their own elsewhere). */
  readonly doses: readonly ('time' | 'touch')[];
  /** Minutes of a mixed segment kept before a game block; null = its plans never have one (every instrument). */
  readonly beforeGame: number | null;
}

/** §13.1 one Role of a tune on an instrument: the area whose level caps its card and opens it, and what a take credits
 *  ('area': an item of that area; 'realisation': the realisation records of the Solo sub-areas its LH and RH touch). */
export interface TunesRoleDef {
  readonly id: string;
  readonly area: string;
  readonly credit: 'area' | 'realisation';
  /** v1.8 §13.2 item 3 the sub-area whose key table the Role reads (through `tuneKeyTarget`, never a copied table). */
  readonly keySub: string;
}
/** §14.2 the `TunesTrack` config without its course (the registry entry it sits in names the course). */
export interface TunesTrackDef {
  readonly track: string;
  /** The Repertoire sub-area it feeds. */
  readonly sub: string;
  readonly roles: readonly TunesRoleDef[];
  /** §14.4 the ONE Role whose takes are classified melody / improv (never an improvise-over-roots Role). */
  readonly directionRole: string;
  /** §14.6 the level from which one counted tune needs a from-memory take. */
  readonly memoryFrom: number;
  /** v1.8 §14.3 n: the tunes a level needs (owner 2026-12-17: 2 on the piano Jazz track). */
  readonly tunesPerLevel: number;
  /** v1.8 §13.5 the Role an improvised right hand in a realisation take also fills (one take id); absent: none. */
  readonly improvRole?: string;
  /** §14.12 the Solo sub-areas a realisation take files under (its home), for the coverage condition. */
  readonly soloSubs: readonly string[];
}

/** SPEC-COURSE-ENTRY §3.1: the track rows, stored once. A row is a track or an extra only through a course row (§3.2:
 *  `pop` is an extra on piano and a track on guitar). Key order = the one display order. A row whose id is a style id
 *  takes its name from STYLE_TEXT (styles.ts); a row that is not a style carries `name`. `improv` is required on a row a
 *  course lists under `tracks`; `styles` the styles whose content the track holds; `subTags` its tag suffixes
 *  (`jazz:latin`); `electives` the sub-tags a learner may pick inside it; `electiveOfStyle` the style an elective is. */
export interface TrackDef {
  readonly name?: T2;
  readonly improv?: 'improv' | 'repertoire';
  readonly styles: readonly string[];
  readonly subTags: readonly string[];
  readonly electives?: readonly string[];
  readonly electiveOfStyle?: { readonly [style: string]: string };
}
export const TRACK_DEFS = {
  classical: { improv: 'repertoire', styles: ['classical'], subTags: [] },
  jazz: { improv: 'improv', styles: ['jazz', 'brazil', 'afrocuban', 'soul', 'neworleans'], subTags: ['latin', 'soul', 'gospel', 'nola', 'blues'], electives: ['soul', 'gospel', 'nola', 'blues'], electiveOfStyle: { soul: 'soul', neworleans: 'nola' } },
  pop: { improv: 'improv', styles: ['pop', 'prog'], subTags: [] },
  maqam: { name: { en: 'Maqam & Middle-Eastern rhythm', he: 'מקאמים ומקצבים מזרחיים' }, styles: [], subTags: [] },
  absolute: { name: { en: 'Absolute pitch', he: 'שמיעה מוחלטת' }, styles: [], subTags: [] },
  production: { name: { en: 'Production ear', he: 'אוזן של הפקה' }, styles: [], subTags: [] },
  'post-tonal': { name: { en: 'Post-tonal', he: 'פוסט־טונלי' }, styles: [], subTags: [] },
} as const satisfies { readonly [id: string]: TrackDef };
export type TrackId = keyof typeof TRACK_DEFS;
/** Every track id, in the one display order (replaces SHOW_ORDER). */
export const TRACK_IDS = Object.keys(TRACK_DEFS) as TrackId[];
/** The sub-tag suffixes a track carries (`jazz:latin`). */
export type SubTagOf<T extends TrackId> = (typeof TRACK_DEFS)[T]['subTags'][number];
/** SPEC-COURSE-ENTRY §3.5: the course-scope setting ids a course row may list (SETTING_DEFS, registry/settings.ts). */
export type CourseSettingId = 'examPrep' | 'pathMode' | 'answers' | 'channelSelf' | 'fingerCoach';

/** §3.3 the instrument check's texts, stored with the instrument: the screen title, the hint, the heard line (`{n}` =
 *  the note), the simulated note, the pitch-capture size; `cal` = the microphone timing calibration's how lines (the action
 *  for this instrument). 'kit' = the drum kit's own setup; null = no check of its own. */
export interface InstrumentSetup {
  readonly title: T2;
  readonly hint: T2;
  readonly heard: T2;
  readonly sim: number;
  readonly fft?: number;
  readonly minHz?: number;
  readonly cal: { readonly go: T2; readonly how: T2 };
}

type Span = readonly [lo: number, hi: number];
/**
 * AUDIT-UNIFY-FINAL W6: what the engine may ask about an instrument, each question once. An engine file never names an
 * instrument: it reads the answer here (owner.ts `profileOf`). A new instrument is a row, and a row does not compile
 * before it answers every question. Numbers are measured or from the sources named where they are read.
 */
export interface InstrumentProfile {
  /** How many hands play their own part? 2: a grand staff, right / left / together forms, a left-hand row, piano
   *  fingering. 1: the instrument plays one part, written for one hand. */
  readonly hands: 1 | 2;
  /** Can it sound a chord ('many'), or one note at a time ('one')? */
  readonly voices: 'one' | 'many';
  /** Does it play the band's bottom line? Then the band leaves its bass out, the comping under a call moves up and leaves the
   *  root to the player, and its notes sound on the bass voice. */
  readonly bassLine: boolean;
  /** May a take be judged on touch (loudness, length, release, pedal)? Only keys that report it. */
  readonly touch: boolean;
  /** The one-staff clef, and whether it sounds an octave lower than written. null: by the notes' register. */
  readonly clef: { readonly sign: 'G' | 'F'; readonly octave: 0 | -1 } | null;
  /** The strings on a neck; null = no neck. */
  readonly neck: NeckProfile | null;
  /** Where it plays, in sounding MIDI, by use. null = no pitched part (a kit). */
  readonly range: RangeProfile | null;
  /** How fast is fast on it? null = its takes are not measured in notes a second. */
  readonly speed: SpeedProfile | null;
  /** How steady can a take be asked to be? null = by its tempo alone (analyze.ts thresholds). */
  readonly steadiness: { readonly mic: { readonly cv: number; readonly sd: number }; readonly midiFloor: { readonly cv: number; readonly sd: number } } | null;
  /** How the microphone must listen to it. */
  readonly mic: MicProfile;
  /** Its key session: does each sub-area open at the learner's own level in it (the piano's gates, with the fresh, the
   *  vocabulary and the unlock blocks), and from which level does each later mode of a key open? null = no key ladder. */
  readonly keySession: { readonly bySubArea: boolean; readonly modesFrom: ModesFrom } | null;
  /** The families that hold a role in every plan: its sight-reading, its tune ladder, a new player's first ones. */
  readonly families: { readonly reading: string | null; readonly tunes: string | null; readonly first: readonly string[] };
  /** The skill a take on it counts for: the rating's skill, a played line's sub-skill, and its technique's. */
  readonly counts: { readonly skill: SkillId; readonly line: string; readonly tech: CourseSub | null };
}
export interface NeckProfile {
  /** The tuning when nobody chose one (a TUNINGS id, fretboard.ts). */
  readonly tuning: string;
  /** The highest fret a phrase is placed on, and the highest a rotated scale is drawn on. */
  readonly phraseFret: number;
  readonly scaleFret: number;
  /** Scales with three notes on a string are played on it. */
  readonly threeNotes: boolean;
  /** How hard a move is on this neck (points at saturation, difficulty.ts neckParts) … */
  readonly cost: { readonly shifts: number; readonly shiftSize: number; readonly skips: number; readonly stretch: number; readonly high: number; readonly low: number };
  /** … and what a note low on the neck adds to a key's awkwardness (phrase.ts instKeyCost). */
  readonly lowFret: number;
}
export interface RangeProfile {
  /** A lick or a phrase is placed in this window (a singer's own range replaces it). */
  readonly lick: Span;
  /** The register a game line is played in (the microphone hears any octave, MIDI too: pitch classes are graded). */
  readonly line: Span;
  /** Phrases by ear: 32 semitones or more, a neck to fret 16. */
  readonly phrase: Span | null;
  readonly solo: Span | null;
  /** Vocabulary lines: a written line up to an octave and a 9th wide always fits by octaves. */
  readonly vocab: Span | null;
  /** A tune's melody. */
  readonly head: Span | null;
  /** The roots of an odd-meter riff: twelve of them. */
  readonly riff: Span | null;
}
export interface SpeedProfile {
  /** A strong player's running line, notes a second (challenge.ts, difficulty.ts), and the rate no phrase goes over. */
  readonly line: number;
  readonly ceiling: number;
  /** The scale speeds of Levels 0-8; null = no graded speeds. */
  readonly ladder: {
    /** The level's speed, and the speed stage's target (the next level's), Levels 0-8. */
    readonly bench: readonly number[];
    readonly faster: readonly number[];
    /** A speed below the limit is that level; past the last limit, Level 8. */
    readonly below: readonly (readonly [limit: number, level: number])[];
    /** Arpeggios and blocked octaves ÷ this = the scale speed they equal. */
    readonly arpeggio: number;
    readonly octaves: number;
  } | null;
}
export interface MicProfile {
  /** The pitch of a new note is read this long after its attack (ms). */
  readonly pitchFrom: number;
  readonly pitchTo: number;
  /** Notes under the shared capture's reach (70 Hz): the lowest pitch searched and the frame, and the lowest pitch with an
   *  open string under `string` (MIDI). null = the shared capture. */
  readonly low: { readonly minHz: number; readonly fftSize: number; readonly string: number; readonly stringHz: number } | null;
}
export type ModesFrom = { readonly [M in 'aeolian' | 'melodic' | 'dorian' | 'mixolydian' | 'lydian' | 'phrygian' | 'locrian']: number };

/** Piano: Level N = ABRSM Grade N (docs/CALIBRATION-PIANO-GRADES.md §5.1, owner 2026-12-11); the limits are the midpoints; the
 *  last `faster` is the diploma speed, beyond Level 8. Arpeggios RCM, octaves RCM (Q8). */
const KEYBOARD_SPEED = {
  line: 7,
  ceiling: 16,
  ladder: {
    bench: [1.8, 2.0, 2.2, 2.7, 3.3, 4.0, 4.8, 5.3, 5.9],
    faster: [2.0, 2.2, 2.7, 3.3, 4.0, 4.8, 5.3, 5.9, 7.0],
    below: [[1.9, 0], [2.1, 1], [2.45, 2], [3.0, 3], [3.65, 4], [4.4, 5], [5.05, 6], [5.6, 7]],
    arpeggio: 0.78,
    octaves: 0.63,
  },
} as const;
/** The shared capture: a voice, a guitar, a keyboard. */
const MIC_SHARED = { pitchFrom: 20, pitchTo: 80, low: null } as const;
/** Electric and double bass by microphone (BASS_AUDIT A1): low E needs ~48 ms, low B ~65; 28 Hz, 22 with a string under E. */
const MIC_BASS = { pitchFrom: 40, pitchTo: 120, low: { minHz: 28, fftSize: 4096, string: 28, stringHz: 22 } } as const;
/** RESEARCH-TOP-TIERS §2.3: RSL Bass 2018 tempo steps (T2 a blend [E], T8 diploma [E]); its bands are tolerance only (no G6-G8
 *  tempo step: Levels 5-7 share one). No syllabus octave scales. */
const BASS_SPEED = {
  line: 4.5,
  ceiling: 12,
  ladder: {
    bench: [1.17, 1.17, 1.4, 2.67, 2.67, 3.33, 3.33, 3.33, 4.0],
    faster: [1.33, 1.5, 2.67, 3.33, 3.33, 4.0, 4.0, 4.0, 4.4],
    below: [[1.25, 0], [2.0, 2], [3.0, 3], [11 / 3, 5]],
    arpeggio: 1.0,
    octaves: 1,
  },
} as const;
const BASS_RANGE = { lick: [28, 60], line: [36, 55], phrase: [28, 60], solo: [36, 60], vocab: [28, 60], head: null, riff: [40, 51] } as const;
const KEYBOARD_RANGE = { lick: [55, 86], line: [60, 79], phrase: [55, 88], solo: [60, 84], vocab: [53, 86], head: [62, 86], riff: [55, 66] } as const;
/** BASS_AUDIT A7: a 25 ms frame clock can't do better at fast 16ths; MIDI never stricter than this. */
const BASS_STEADINESS = { mic: { cv: 0.06, sd: 28 }, midiFloor: { cv: 0.06, sd: 20 } } as const;
const BASS_MODES = { aeolian: 1, melodic: 6, dorian: 5, mixolydian: 5, lydian: 6, phrygian: 6, locrian: 7 } as const;

export const INSTRUMENT_DEFS = {
  piano: {
    setup: { title: { en: 'Play any key', he: 'נגנו על קליד כלשהו' }, hint: { en: 'A MIDI keyboard or the microphone hears it, and a chord answers you.', he: 'מקלדת MIDI או המיקרופון ישמעו אותו, ואקורד יענה לכם.' }, heard: { en: 'That was {n}. Here is its chord.', he: 'שמענו {n}. הנה האקורד שלו.' }, sim: 60, cal: { go: { en: 'Tap Start, then play one key on every click.', he: 'לחצו על ״להתחיל״, ואז נגנו על קליד אחד בכל קליק.' }, how: { en: 'Play one key on every click.', he: 'נגנו על קליד אחד בכל קליק.' } } }, inTuneInst: false, inNeckInstrument: false, inHeadInstrument: true, inDrillCreatorInst: true, inPartnerInstrument: true, kind: 'keyboard', storedAs: 'piano', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: 'piano', itemInput: 'keys',
    name: { en: 'Piano', he: 'פסנתר' }, wire: 'p',
    profile: {
      hands: 2, voices: 'many', bassLine: false, touch: true, clef: null, neck: null, range: KEYBOARD_RANGE, speed: KEYBOARD_SPEED, steadiness: null, mic: MIC_SHARED,
      keySession: { bySubArea: true, modesFrom: { aeolian: 1, melodic: 4, dorian: 4, mixolydian: 4, lydian: 4, phrygian: 5, locrian: 5 } },
      families: { reading: 'k-read', tunes: 'k-tune', first: ['scales', 'fingers', 'harris', 'k-ear'] },
      counts: { skill: 'instrument', line: 'instrument/piano-tech', tech: 'instrument/piano-tech' },
    },
  },
  organ: {
    setup: null, inTuneInst: false, inNeckInstrument: false, inHeadInstrument: false, inDrillCreatorInst: false, inPartnerInstrument: false, kind: 'keyboard', storedAs: 'piano', variantOf: 'piano', inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'keys',
    name: { en: 'Organ', he: 'עוגב' }, wire: null,
    profile: {
      hands: 2, voices: 'many', bassLine: false, touch: false, clef: null, neck: null, range: KEYBOARD_RANGE, speed: KEYBOARD_SPEED, steadiness: null, mic: MIC_SHARED,
      keySession: { bySubArea: true, modesFrom: { aeolian: 1, melodic: 4, dorian: 4, mixolydian: 4, lydian: 4, phrygian: 5, locrian: 5 } },
      families: { reading: 'k-read', tunes: 'k-tune', first: ['scales', 'fingers', 'harris', 'k-ear'] },
      counts: { skill: 'instrument', line: 'instrument/piano-tech', tech: 'instrument/piano-tech' },
    },
  },
  guitar: {
    setup: { title: { en: 'Pluck the low string', he: 'פרטו על המיתר הנמוך' }, hint: { en: 'The tuner shows it, and the band answers.', he: 'הטיונר יראה אותו, והלהקה תענה.' }, heard: { en: '{n} — the string comes through.', he: '{n} — המיתר נשמע טוב.' }, sim: 40, cal: { go: { en: 'Tap Start, then pluck one string on every click.', he: 'לחצו על ״להתחיל״, ואז פרטו על מיתר אחד בכל קליק.' }, how: { en: 'Pluck one string on every click.', he: 'פרטו על מיתר אחד בכל קליק.' } } }, inTuneInst: true, inNeckInstrument: true, inHeadInstrument: true, inDrillCreatorInst: true, inPartnerInstrument: true, kind: 'strings-on-neck', storedAs: 'guitar', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: 'guitar', itemInput: 'guitar',
    name: { en: 'Guitar', he: 'גיטרה' }, wire: 'g',
    profile: {
      hands: 1, voices: 'many', bassLine: false, touch: false, clef: { sign: 'G', octave: -1 },
      // a drop-2 voicing fits under a head up to G5 on the top four strings
      range: { lick: [43, 79], line: [52, 72], phrase: [47, 80], solo: [52, 79], vocab: [45, 79], head: [62, 79], riff: [50, 61] },
      neck: { tuning: 'standard', phraseFret: 19, scaleFret: 15, threeNotes: true, cost: { shifts: 70, shiftSize: 30, skips: 55, stretch: 45, high: 25, low: 0 }, lowFret: 0 },
      // RESEARCH-TOP-TIERS §2.2: the ABRSM Guitar 2019 speed table in quavers; T0 and T2 blends, T8 = Grade 8 x 1.2 [E]
      speed: { line: 5.5, ceiling: 14, ladder: { bench: [1.3, 1.6, 2.0, 2.67, 3.2, 3.73, 4.2, 4.8, 5.8], faster: [1.6, 2.0, 2.67, 3.2, 3.73, 4.2, 4.8, 5.8, 6.4], below: [[1.45, 0], [1.8, 1], [2.35, 2], [2.93, 3], [3.47, 4], [3.97, 5], [4.5, 6], [5.3, 7]], arpeggio: 0.8, octaves: 1 } },
      steadiness: null, mic: MIC_SHARED,
      keySession: { bySubArea: false, modesFrom: { aeolian: 4, melodic: 6, dorian: 5, mixolydian: 5, lydian: 6, phrygian: 6, locrian: 7 } },
      families: { reading: 'g-reading', tunes: 'g-tune', first: ['g-fretting', 'g-chords', 'g-scales'] },
      counts: { skill: 'instrument', line: 'instrument/guitar-tech', tech: 'instrument/guitar-tech' },
    },
  },
  bass: {
    setup: { title: { en: 'Pluck the low string', he: 'פרטו על המיתר הנמוך' }, hint: { en: 'The tuner shows it, and the band answers.', he: 'הטיונר יראה אותו, והלהקה תענה.' }, heard: { en: '{n} — the bass comes through.', he: '{n} — הבס נשמע טוב.' }, sim: 28, fft: MIC_BASS.low.fftSize, minHz: MIC_BASS.low.minHz, cal: { go: { en: 'Tap Start, then pluck one string on every click.', he: 'לחצו על ״להתחיל״, ואז פרטו על מיתר אחד בכל קליק.' }, how: { en: 'Pluck one string on every click.', he: 'פרטו על מיתר אחד בכל קליק.' } } }, inTuneInst: true, inNeckInstrument: true, inHeadInstrument: false, inDrillCreatorInst: true, inPartnerInstrument: true, kind: 'strings-on-neck', storedAs: 'bass', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: null, itemInput: 'guitar',
    name: { en: 'Bass', he: 'בס' }, wire: 'b',
    profile: {
      hands: 1, voices: 'one', bassLine: true, touch: false, clef: { sign: 'F', octave: -1 }, range: BASS_RANGE, speed: BASS_SPEED, steadiness: BASS_STEADINESS, mic: MIC_BASS,
      // wider frets: stretches and low positions cost more
      neck: { tuning: 'bass', phraseFret: 17, scaleFret: 12, threeNotes: false, cost: { shifts: 70, shiftSize: 30, skips: 50, stretch: 65, high: 15, low: 20 }, lowFret: 0.1 },
      keySession: { bySubArea: false, modesFrom: BASS_MODES },
      families: { reading: 'b-read', tunes: 'b-tune', first: ['b-pluck', 'b-time'] },
      counts: { skill: 'instrument', line: 'instrument/bass-tech', tech: 'instrument/bass-tech' },
    },
  },
  upright: {
    setup: null, inTuneInst: false, inNeckInstrument: false, inHeadInstrument: false, inDrillCreatorInst: false, inPartnerInstrument: false, kind: 'strings-on-neck', storedAs: 'bass', variantOf: 'bass', inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'guitar',
    name: { en: 'Double bass', he: 'קונטרבס' }, wire: null,
    profile: {
      hands: 1, voices: 'one', bassLine: true, touch: false, clef: { sign: 'F', octave: -1 }, range: BASS_RANGE, speed: BASS_SPEED, steadiness: BASS_STEADINESS, mic: MIC_BASS,
      neck: { tuning: 'upright', phraseFret: 17, scaleFret: 12, threeNotes: false, cost: { shifts: 70, shiftSize: 30, skips: 50, stretch: 65, high: 15, low: 20 }, lowFret: 0.1 },
      keySession: { bySubArea: false, modesFrom: BASS_MODES },
      families: { reading: 'b-up-read', tunes: 'b-tune', first: ['b-pluck', 'b-time'] },
      counts: { skill: 'instrument', line: 'instrument/bass-tech', tech: 'instrument/bass-tech' },
    },
  },
  drums: {
    setup: 'kit', inTuneInst: false, inNeckInstrument: false, inHeadInstrument: false, inDrillCreatorInst: false, inPartnerInstrument: true, kind: 'kit', storedAs: 'drums', variantOf: null, inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'drums',
    name: { en: 'Drums', he: 'תופים' }, wire: null,
    profile: {
      hands: 1, voices: 'many', bassLine: false, touch: false, clef: null, neck: null, range: null, speed: null, steadiness: null, mic: MIC_SHARED, keySession: null,
      families: { reading: 'd-read', tunes: null, first: ['d-strokes', 'd-time', 'd-rock'] },
      counts: { skill: 'instrument', line: 'instrument/drum-tech', tech: 'instrument/drum-tech' },
    },
  },
  voice: {
    setup: { title: { en: 'Sing any note', he: 'שירו צליל כלשהו' }, hint: { en: 'Hold it for a moment. Toni echoes it back.', he: 'החזיקו אותו רגע. טוני יחזיר לכם אותו.' }, heard: { en: '{n}. That is your note.', he: '{n}. זה הצליל שלכם.' }, sim: 57, cal: { go: { en: 'Tap Start, then clap on every click.', he: 'לחצו על ״להתחיל״, ואז מחאו כף בכל קליק.' }, how: { en: 'Clap on every click.', he: 'מחאו כף בכל קליק.' } } }, inTuneInst: false, inNeckInstrument: false, inHeadInstrument: false, inDrillCreatorInst: false, inPartnerInstrument: true, kind: 'voice', storedAs: null, variantOf: null, inLadderInst: false, inKeyInstrument: true, inLickInstrument: true, piece: null, itemInput: 'sung',
    name: { en: 'Voice', he: 'קול' }, wire: 'v',
    profile: {
      hands: 1, voices: 'one', bassLine: false, touch: false, clef: null, neck: null, range: { lick: [55, 72], line: [55, 72], phrase: null, solo: null, vocab: null, head: null, riff: null }, speed: { line: 3, ceiling: 8, ladder: null }, steadiness: null, mic: MIC_SHARED, keySession: null,
      families: { reading: null, tunes: null, first: [] },
      counts: { skill: 'singing', line: 'singing/line', tech: null },
    },
  },
} as const satisfies { readonly [I in InstrumentId]: InstrumentDef };

const T = (en: string, he: string): T2 => ({ en, he });
export const COURSE_DEFS = {
  ear: { day: { daily: 25, x3: [5, 15], x1: [3, 15], doses: [], beforeGame: 2 }, syllabus: 'ABRSM aural', beta: true, modes: [{ id: 'ear', instrument: null, name: T('Ear', 'שמיעה'), fromSetting: null }], familyPrefixes: [], familyIds: [], testCourse: false, topTier: 8, areas: ['pitch', 'time', 'memory', 'reading'],
    placementSkills: ['degrees', 'intervals', 'pitch', 'absolute', 'chords', 'cadences', 'modes', 'rhythm-dictation', 'rhythm-reading', 'tempo', 'meter', 'sequences', 'rhythm', 'form', 'notes', 'theory', 'sight', 'dictation', 'transpose', 'expression'],
    playbackGames: false, channel: false, drills: false, tracks: [], tunes: [],
    pick: 'one', extras: ['jazz', 'maqam', 'absolute', 'production', 'post-tonal'], defaultTracks: [], settings: ['examPrep', 'pathMode', 'answers'], answers: ['sing', 'mic'],
    entry: { verb: 'know', selfRatings: false, levelTest: 'ear', levelTestEar: 'any' },
  },
  voice: { day: { /* owner 2026-12-06: lengthened (5 min or less) so all 7 voice areas hold their weekly count (tests/voice2Da.test.ts DA-COV-1…3); on the 5-minute grid paceOf stores (a 12 would read back as 10, below the 1x count) */ daily: 25, x3: [5, 20], x1: [3, 15], byTrack: { classical: { daily: 30, x3: [5, 20], x1: [3, 15] } }, doses: [], beforeGame: 3 }, syllabus: 'RSL Vocals', beta: true, modes: [{ id: 'voice', instrument: 'voice', name: T('Voice', 'קול'), fromSetting: null }], familyPrefixes: ['v-'], familyIds: [], testCourse: true, topTier: 7, areas: ['voice'], placementSkills: null, playbackGames: false, channel: false, drills: false, tracks: ['classical', 'jazz', 'pop'], pick: 'one', extras: [], defaultTracks: ['jazz'], settings: ['pathMode'], answers: [], entry: { verb: 'sing', selfRatings: false, levelTest: 'vocal', levelTestEar: 'any' }, tunes: [] },
  keys: {
    day: { daily: 30, x3: [5, 20], x1: [3, 15], doses: ['time', 'touch'], beforeGame: null }, syllabus: 'ABRSM', beta: false,
    modes: [
      { id: 'piano', instrument: 'piano', name: T('Piano', 'פסנתר'), fromSetting: null },
      { id: 'organ', instrument: 'organ', name: T('Organ', 'עוגב'), fromSetting: null },
    ],
    familyPrefixes: ['k-'],
    familyIds: ['scales', 'arpeggios', 'cadences', 'fingers', 'control', 'advanced', 'harris', 'voicings', 'jazz', 'accomp'],
    testCourse: true,
    topTier: 8,
    areas: ['instrument'],
    placementSkills: null,
    playbackGames: true,
    channel: true,
    drills: true,
    tracks: ['classical', 'jazz'],
    pick: 'many',
    extras: ['pop'],
    defaultTracks: ['jazz'],
    settings: ['pathMode', 'answers', 'channelSelf', 'fingerCoach'],
    answers: ['mic'],
    // owner 2026-12-22: the piano test's ear part is hear, then play back on the keys (no answer by buttons)
    entry: { verb: 'play', selfRatings: true, levelTest: 'drills', levelTestEar: 'instrument' },
    // SPEC-STANDARDS-LIBRARY §13–§14: the jazz standards (three Roles; Solo piano is the direction Role; from memory at L8)
    tunes: [
      {
        track: 'jazz',
        sub: 'standards',
        roles: [
          { id: 'comp', area: 'comping', credit: 'area', keySub: 'comping' },
          { id: 'improvise', area: 'improv', credit: 'area', keySub: 'lines' },
          { id: 'solo', area: 'solo', credit: 'realisation', keySub: 'bass' },
        ],
        directionRole: 'solo',
        memoryFrom: 8,
        tunesPerLevel: 2,
        improvRole: 'improvise',
        soloSubs: ['bass', 'lhharmony', 'reharm', 'chordmelody'],
      },
    ],
  },
  guitar: { day: { daily: 30, x3: [5, 20], x1: [3, 15], byTrack: { pop: { daily: 25, x3: [5, 20], x1: [3, 12] } }, doses: ['time'], beforeGame: null }, syllabus: 'ABRSM', beta: true, modes: [{ id: 'guitar', instrument: 'guitar', name: T('Guitar', 'גיטרה'), fromSetting: null }], familyPrefixes: ['g-'], familyIds: [], testCourse: true, topTier: 8, areas: ['instrument'], placementSkills: null, playbackGames: true, channel: true, drills: true, tracks: ['classical', 'jazz', 'pop'], pick: 'one', extras: [], defaultTracks: ['jazz'], settings: ['pathMode', 'channelSelf'], answers: [], entry: { verb: 'play', selfRatings: true, levelTest: 'drills', levelTestEar: 'any' }, tunes: [] },
  bass: {
    day: { daily: 25, x3: [5, 15], x1: [3, 10], doses: [], beforeGame: null }, syllabus: 'RSL', beta: true,
    modes: [
      { id: 'electric', instrument: 'bass', name: T('Electric bass', 'בס חשמלי'), fromSetting: null },
      { id: 'upright', instrument: 'upright', name: T('Double bass', 'קונטרבס'), fromSetting: { key: 'bassTuning', values: ['upright'] } },
    ],
    familyPrefixes: ['b-'],
    familyIds: ['g-bass'],
    testCourse: true,
    topTier: 8,
    areas: ['instrument'],
    placementSkills: null,
    playbackGames: true,
    channel: true,
    drills: true,
    tracks: ['classical', 'jazz', 'pop'],
    pick: 'one',
    extras: [],
    defaultTracks: ['jazz'],
    settings: ['pathMode', 'channelSelf'],
    answers: [],
    entry: { verb: 'play', selfRatings: true, levelTest: 'drills', levelTestEar: 'any' },
    tunes: [],
  },
  drums: { day: { daily: 25, x3: [5, 15], x1: [3, 10], doses: [], beforeGame: null }, syllabus: 'RSL', beta: true, modes: [{ id: 'kit', instrument: 'drums', name: T('Drum kit', 'מערכת תופים'), fromSetting: null }], familyPrefixes: ['d-'], familyIds: [], testCourse: true, topTier: 8, areas: ['instrument', 'time'], placementSkills: null, playbackGames: false, channel: true, drills: true, tracks: [], pick: 'one', extras: [], defaultTracks: [], settings: ['pathMode', 'answers', 'channelSelf', 'fingerCoach'], answers: ['mic'], entry: { verb: 'play', selfRatings: true, levelTest: 'drills', levelTestEar: 'any' }, tunes: [] },
} as const satisfies { readonly [C in CourseId]: CourseEntry };

/** Families with no owner course or instrument (D4): the player's own drills, transcriptions and the lick book. */
export const UNOWNED_FAMILIES = ['custom', 'transcribe', 'licks'] as const;

/** SPEC-COURSE-REGISTRY §2.2.1 / §8.3 (D11): the six wrong answers R1 keeps byte for byte, each by name. Every legacy view
 *  in owner.ts that answers one of them names it at the branch; R3 (courseWiring KNOWN_GAPS) pins the same six names and
 *  their values. Each is fixed alone in step 13, owner-visible. */
export const KNOWN_GAPS = ['gBassAsGuitar', 'voiceAsKeysInSnapshot', 'voiceAsPianoInHub', 'unownedAsKeys', 'transcribeAsPianoEvenness', 'lickItemByIdSegment'] as const;
export type KnownGap = (typeof KNOWN_GAPS)[number];

// derived unions (D7): `as const satisfies`, not an annotation, so the literal flags survive
type Defs = typeof INSTRUMENT_DEFS;
type CDefs = typeof COURSE_DEFS;
export type Flag = 'inLadderInst' | 'inKeyInstrument' | 'inLickInstrument' | 'inTuneInst' | 'inNeckInstrument' | 'inHeadInstrument' | 'inDrillCreatorInst' | 'inPartnerInstrument';
/** The union key of an instrument: storedAs ?? id (voice → 'voice'; SAX sax / tenor → 'sax'). */
export type UnionKey<I extends InstrumentId> = Defs[I]['storedAs'] extends string ? Defs[I]['storedAs'] : I;
export type IdsIn<F extends Flag> = { [I in InstrumentId]: Defs[I][F] extends true ? UnionKey<I> : never }[InstrumentId];
export type CourseFlag = 'testCourse' | 'playbackGames' | 'channel' | 'drills';
export type CourseWith<F extends CourseFlag> = { [C in CourseId]: CDefs[C][F] extends true ? C : never }[CourseId];
export type HubInst = NonNullable<Defs[InstrumentId]['storedAs']>;
export type PieceInstrumentId = NonNullable<Defs[InstrumentId]['piece']>;
export type ItemInput = Defs[InstrumentId]['itemInput'];

/** Row rule: a variant has no union flag of its own and is stored as its main instrument. */
type VariantOk<I extends InstrumentId> = Defs[I]['variantOf'] extends InstrumentId
  ? [Defs[I][Flag]] extends [false]
    ? [Defs[I]['storedAs']] extends [Defs[Defs[I]['variantOf']]['storedAs']]
      ? true
      : false
    : false
  : true;
type AllVariantsOk = { [I in InstrumentId]: VariantOk<I> }[InstrumentId];
/** Row rule: every stored value names its main row (a row stored as S needs a row whose id is S, with variantOf null). */
type MainRowOk<I extends InstrumentId> = Defs[I]['storedAs'] extends null
  ? true
  : Defs[I]['storedAs'] extends InstrumentId
    ? Defs[Defs[I]['storedAs']]['variantOf'] extends null
      ? true
      : false
    : false;
type AllMainRowsOk = { [I in InstrumentId]: MainRowOk<I> }[InstrumentId];
/** Row rule: a main row that is stored is stored under its own id, so each stored value has exactly one main row. */
type MainIdOk<I extends InstrumentId> = Defs[I]['variantOf'] extends null ? (Defs[I]['storedAs'] extends null ? true : [Defs[I]['storedAs']] extends [I] ? true : false) : true;
type AllMainIdsOk = { [I in InstrumentId]: MainIdOk<I> }[InstrumentId];

export type Equals<A, B> = (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false;
export const typeChecks: [
  Equals<CourseId, 'ear' | 'voice' | 'keys' | 'guitar' | 'bass' | 'drums'>,
  Equals<IdsIn<'inLadderInst'>, 'piano' | 'guitar' | 'bass'>,
  Equals<IdsIn<'inKeyInstrument'>, 'piano' | 'guitar' | 'bass' | 'voice'>,
  Equals<IdsIn<'inLickInstrument'>, 'piano' | 'guitar' | 'bass' | 'voice'>,
  Equals<HubInst, 'piano' | 'guitar' | 'bass' | 'drums'>,
  Equals<CourseWith<'testCourse'>, 'keys' | 'guitar' | 'bass' | 'drums' | 'voice'>,
  Equals<PieceInstrumentId, 'piano' | 'guitar'>,
  Equals<ItemInput, 'keys' | 'guitar' | 'sung' | 'drums'>,
  Equals<IdsIn<'inTuneInst'>, 'guitar' | 'bass'>,
  Equals<IdsIn<'inNeckInstrument'>, 'guitar' | 'bass'>,
  Equals<IdsIn<'inHeadInstrument'>, 'piano' | 'guitar'>,
  Equals<IdsIn<'inDrillCreatorInst'>, 'piano' | 'guitar' | 'bass'>,
  Equals<IdsIn<'inPartnerInstrument'>, 'piano' | 'guitar' | 'bass' | 'drums' | 'voice'>,
  Equals<CourseWith<'playbackGames'>, 'keys' | 'guitar' | 'bass'>,
  Equals<CourseWith<'channel'>, 'keys' | 'guitar' | 'bass' | 'drums'>,
  Equals<CourseWith<'drills'>, 'keys' | 'guitar' | 'bass' | 'drums'>,
  Equals<AllVariantsOk, true>,
  Equals<AllMainRowsOk, true>,
  Equals<AllMainIdsOk, true>,
] = [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true];

// @ts-expect-error: a course id without a row does not compile (CR-TYPE-3)
export const missingRow: { readonly [C in CourseId | 'sax']: CourseEntry } = COURSE_DEFS;

/** SPEC-REPERTOIRE-READING §2.8 (Q10): the course's main mode plays keyboard pieces (two hands on keys: the hand-span
 *  setting applies). */
export function keyboardPiecesIn(course: CourseId): boolean {
  const inst = COURSE_DEFS[course].modes[0].instrument;
  return !!inst && INSTRUMENT_DEFS[inst].kind === 'keyboard' && INSTRUMENT_DEFS[inst].piece !== null;
}

/** The one reader of CourseEntry.beta (an id without a row: not beta). */
export function isBetaCourse(id: string): boolean {
  return (COURSE_DEFS as Record<string, { beta: boolean } | undefined>)[id]?.beta === true;
}

/** Two hands on keys (SPEC-SOLO-PIANO §5.1): the instrument kind is keyboard. */
export function twoHandsOn(inst: string): boolean {
  const d = (INSTRUMENT_DEFS as Record<string, { kind: string } | undefined>)[inst];
  return !!d && d.kind === 'keyboard';
}

/** A stored piece's instrument: pieces saved before the instrument field are piano pieces (one default, here). */
export function pieceInstOf(sp: { readonly instrument?: string | null }): string {
  return sp.instrument ? sp.instrument : 'piano';
}

/** The piece instrument an instrument plays (null = no piece source). */
export function pieceInstOfInstrument(inst: string): PieceInstrumentId | null {
  const d = (INSTRUMENT_DEFS as Record<string, { piece: string | null } | undefined>)[inst];
  return (d?.piece as PieceInstrumentId | null | undefined) ?? null;
}

/** SPEC-REPERTOIRE-READING Q1: the piece instrument of a course's main mode (keys → piano, guitar → guitar); null = the
 *  course has no piece source yet (its Repertoire stays beside rank). */
export function pieceInstOfCourse(course: CourseId): PieceInstrumentId | null {
  const inst = COURSE_DEFS[course].modes[0].instrument;
  return inst ? ((INSTRUMENT_DEFS[inst].piece as PieceInstrumentId | null) ?? null) : null;
}
