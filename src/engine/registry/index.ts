// SPEC-COURSE-REGISTRY §4.1 (R1 step 1): the one course and instrument registry. Courses (what the learner picks),
// instruments (what is measured and heard) and modes (an instrument inside a course: organ in keys, upright in bass).
// Only primitives and ids; only whole-statement `import type { … }` from outside this folder (erased at compile time: no
// runtime edge, no import cycle; CR-IMPORT-1). Today's local unions are derived from these rows (step 5); the rows hold
// today's values exactly (zero behaviour change, B6). The modes organ and upright are DATA ONLY until step 9: no code
// reads modes[1…] before then (CR-MODE-0).
import type { DomainId } from '../rating';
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
  /** SPEC-STANDARDS-LIBRARY v1.6 §14.2: the course's tunes repertoires, one `TunesTrack` each (data only; the rank, the Role
   *  cards and the chip are one engine, engine/tunes/); [] = none. */
  readonly tunes: readonly TunesTrackDef[];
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

export const INSTRUMENT_DEFS = {
  piano: { setup: { title: { en: 'Play any key', he: 'נגנו על קליד כלשהו' }, hint: { en: 'A MIDI keyboard or the microphone hears it, and a chord answers you.', he: 'מקלדת MIDI או המיקרופון ישמעו אותו, ואקורד יענה לכם.' }, heard: { en: 'That was {n}. Here is its chord.', he: 'שמענו {n}. הנה האקורד שלו.' }, sim: 60, cal: { go: { en: 'Tap Start, then play one key on every click.', he: 'לחצו על ״להתחיל״, ואז נגנו על קליד אחד בכל קליק.' }, how: { en: 'Play one key on every click.', he: 'נגנו על קליד אחד בכל קליק.' } } }, inTuneInst: false, inNeckInstrument: false, inHeadInstrument: true, inDrillCreatorInst: true, inPartnerInstrument: true, kind: 'keyboard', storedAs: 'piano', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: 'piano', itemInput: 'keys' },
  organ: { setup: null, inTuneInst: false, inNeckInstrument: false, inHeadInstrument: false, inDrillCreatorInst: false, inPartnerInstrument: false, kind: 'keyboard', storedAs: 'piano', variantOf: 'piano', inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'keys' },
  guitar: { setup: { title: { en: 'Pluck the low string', he: 'פרטו על המיתר הנמוך' }, hint: { en: 'The tuner shows it, and the band answers.', he: 'הטיונר יראה אותו, והלהקה תענה.' }, heard: { en: '{n} — the string comes through.', he: '{n} — המיתר נשמע טוב.' }, sim: 40, cal: { go: { en: 'Tap Start, then pluck one string on every click.', he: 'לחצו על ״להתחיל״, ואז פרטו על מיתר אחד בכל קליק.' }, how: { en: 'Pluck one string on every click.', he: 'פרטו על מיתר אחד בכל קליק.' } } }, inTuneInst: true, inNeckInstrument: true, inHeadInstrument: true, inDrillCreatorInst: true, inPartnerInstrument: true, kind: 'strings-on-neck', storedAs: 'guitar', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: 'guitar', itemInput: 'guitar' },
  bass: { setup: { title: { en: 'Pluck the low string', he: 'פרטו על המיתר הנמוך' }, hint: { en: 'The tuner shows it, and the band answers.', he: 'הטיונר יראה אותו, והלהקה תענה.' }, heard: { en: '{n} — the bass comes through.', he: '{n} — הבס נשמע טוב.' }, sim: 28, fft: 4096, minHz: 28, cal: { go: { en: 'Tap Start, then pluck one string on every click.', he: 'לחצו על ״להתחיל״, ואז פרטו על מיתר אחד בכל קליק.' }, how: { en: 'Pluck one string on every click.', he: 'פרטו על מיתר אחד בכל קליק.' } } }, inTuneInst: true, inNeckInstrument: true, inHeadInstrument: false, inDrillCreatorInst: true, inPartnerInstrument: true, kind: 'strings-on-neck', storedAs: 'bass', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: null, itemInput: 'guitar' },
  upright: { setup: null, inTuneInst: false, inNeckInstrument: false, inHeadInstrument: false, inDrillCreatorInst: false, inPartnerInstrument: false, kind: 'strings-on-neck', storedAs: 'bass', variantOf: 'bass', inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'guitar' },
  drums: { setup: 'kit', inTuneInst: false, inNeckInstrument: false, inHeadInstrument: false, inDrillCreatorInst: false, inPartnerInstrument: true, kind: 'kit', storedAs: 'drums', variantOf: null, inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'drums' },
  voice: { setup: { title: { en: 'Sing any note', he: 'שירו צליל כלשהו' }, hint: { en: 'Hold it for a moment. Toni echoes it back.', he: 'החזיקו אותו רגע. טוני יחזיר לכם אותו.' }, heard: { en: '{n}. That is your note.', he: '{n}. זה הצליל שלכם.' }, sim: 57, cal: { go: { en: 'Tap Start, then clap on every click.', he: 'לחצו על ״להתחיל״, ואז מחאו כף בכל קליק.' }, how: { en: 'Clap on every click.', he: 'מחאו כף בכל קליק.' } } }, inTuneInst: false, inNeckInstrument: false, inHeadInstrument: false, inDrillCreatorInst: false, inPartnerInstrument: true, kind: 'voice', storedAs: null, variantOf: null, inLadderInst: false, inKeyInstrument: true, inLickInstrument: true, piece: null, itemInput: 'sung' },
} as const satisfies { readonly [I in InstrumentId]: InstrumentDef };

const T = (en: string, he: string): T2 => ({ en, he });
export const COURSE_DEFS = {
  ear: { beta: true, modes: [{ id: 'ear', instrument: null, name: T('Ear', 'שמיעה'), fromSetting: null }], familyPrefixes: [], familyIds: [], testCourse: false, topTier: 8, areas: ['pitch', 'time', 'memory', 'reading'],
    placementSkills: ['degrees', 'intervals', 'pitch', 'absolute', 'chords', 'cadences', 'modes', 'rhythm-dictation', 'rhythm-reading', 'tempo', 'meter', 'sequences', 'rhythm', 'form', 'notes', 'theory', 'sight', 'dictation', 'transpose', 'expression'],
    playbackGames: false, channel: false, drills: false, tracks: [], tunes: [],
    pick: 'one', extras: ['jazz', 'maqam', 'absolute', 'production', 'post-tonal'], defaultTracks: [], settings: ['examPrep', 'pathMode', 'answers'], answers: ['sing', 'mic'],
    entry: { verb: 'know', selfRatings: false, levelTest: 'ear', levelTestEar: 'any' },
  },
  voice: { beta: true, modes: [{ id: 'voice', instrument: 'voice', name: T('Voice', 'קול'), fromSetting: null }], familyPrefixes: ['v-'], familyIds: [], testCourse: true, topTier: 7, areas: ['voice'], placementSkills: null, playbackGames: false, channel: false, drills: false, tracks: ['classical', 'jazz', 'pop'], pick: 'one', extras: [], defaultTracks: ['jazz'], settings: ['pathMode'], answers: [], entry: { verb: 'sing', selfRatings: false, levelTest: 'vocal', levelTestEar: 'any' }, tunes: [] },
  keys: {
    beta: false,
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
  guitar: { beta: true, modes: [{ id: 'guitar', instrument: 'guitar', name: T('Guitar', 'גיטרה'), fromSetting: null }], familyPrefixes: ['g-'], familyIds: [], testCourse: true, topTier: 8, areas: ['instrument'], placementSkills: null, playbackGames: true, channel: true, drills: true, tracks: ['classical', 'jazz', 'pop'], pick: 'one', extras: [], defaultTracks: ['jazz'], settings: ['pathMode', 'channelSelf'], answers: [], entry: { verb: 'play', selfRatings: true, levelTest: 'drills', levelTestEar: 'any' }, tunes: [] },
  bass: {
    beta: true,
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
  drums: { beta: true, modes: [{ id: 'kit', instrument: 'drums', name: T('Drum kit', 'מערכת תופים'), fromSetting: null }], familyPrefixes: ['d-'], familyIds: [], testCourse: true, topTier: 8, areas: ['instrument', 'time'], placementSkills: null, playbackGames: false, channel: true, drills: true, tracks: [], pick: 'one', extras: [], defaultTracks: [], settings: ['pathMode', 'answers', 'channelSelf', 'fingerCoach'], answers: ['mic'], entry: { verb: 'play', selfRatings: true, levelTest: 'drills', levelTestEar: 'any' }, tunes: [] },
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
