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
  readonly piece: string | null; // PieceInstrumentId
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
}

export const INSTRUMENT_DEFS = {
  piano: { kind: 'keyboard', storedAs: 'piano', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: 'piano', itemInput: 'keys' },
  organ: { kind: 'keyboard', storedAs: 'piano', variantOf: 'piano', inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'keys' },
  guitar: { kind: 'strings-on-neck', storedAs: 'guitar', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: 'guitar', itemInput: 'guitar' },
  bass: { kind: 'strings-on-neck', storedAs: 'bass', variantOf: null, inLadderInst: true, inKeyInstrument: true, inLickInstrument: true, piece: null, itemInput: 'guitar' },
  upright: { kind: 'strings-on-neck', storedAs: 'bass', variantOf: 'bass', inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'guitar' },
  drums: { kind: 'kit', storedAs: 'drums', variantOf: null, inLadderInst: false, inKeyInstrument: false, inLickInstrument: false, piece: null, itemInput: 'drums' },
  voice: { kind: 'voice', storedAs: null, variantOf: null, inLadderInst: false, inKeyInstrument: true, inLickInstrument: true, piece: null, itemInput: 'sung' },
} as const satisfies { readonly [I in InstrumentId]: InstrumentDef };

const T = (en: string, he: string): T2 => ({ en, he });
export const COURSE_DEFS = {
  ear: { modes: [{ id: 'ear', instrument: null, name: T('Ear', 'שמיעה'), fromSetting: null }], familyPrefixes: [], familyIds: [], testCourse: false, topTier: 8, areas: ['pitch', 'time', 'memory', 'reading'],
    placementSkills: ['degrees', 'intervals', 'pitch', 'absolute', 'chords', 'cadences', 'modes', 'rhythm-dictation', 'rhythm-reading', 'tempo', 'meter', 'sequences', 'rhythm', 'form', 'notes', 'theory', 'sight', 'dictation', 'transpose', 'expression'],
  },
  voice: { modes: [{ id: 'voice', instrument: 'voice', name: T('Voice', 'קול'), fromSetting: null }], familyPrefixes: ['v-'], familyIds: [], testCourse: true, topTier: 7, areas: ['voice'], placementSkills: null },
  keys: {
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
  },
  guitar: { modes: [{ id: 'guitar', instrument: 'guitar', name: T('Guitar', 'גיטרה'), fromSetting: null }], familyPrefixes: ['g-'], familyIds: [], testCourse: true, topTier: 8, areas: ['instrument'], placementSkills: null },
  bass: {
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
  },
  drums: { modes: [{ id: 'kit', instrument: 'drums', name: T('Drum kit', 'מערכת תופים'), fromSetting: null }], familyPrefixes: ['d-'], familyIds: [], testCourse: true, topTier: 8, areas: ['instrument', 'time'], placementSkills: null },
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
type Flag = 'inLadderInst' | 'inKeyInstrument' | 'inLickInstrument';
/** The union key of an instrument: storedAs ?? id (voice → 'voice'; SAX sax / tenor → 'sax'). */
export type UnionKey<I extends InstrumentId> = Defs[I]['storedAs'] extends string ? Defs[I]['storedAs'] : I;
export type IdsIn<F extends Flag> = { [I in InstrumentId]: Defs[I][F] extends true ? UnionKey<I> : never }[InstrumentId];
export type CourseWith<F extends 'testCourse'> = { [C in CourseId]: CDefs[C][F] extends true ? C : never }[CourseId];
export type HubInst = NonNullable<Defs[InstrumentId]['storedAs']>;
export type PieceInstrumentId = NonNullable<Defs[InstrumentId]['piece']>;
export type ItemInput = Defs[InstrumentId]['itemInput'];

/** Row rule: a variant has no union flag of its own and is stored as its main instrument. */
type VariantOk<I extends InstrumentId> = Defs[I]['variantOf'] extends InstrumentId
  ? [Defs[I]['inLadderInst'] | Defs[I]['inKeyInstrument'] | Defs[I]['inLickInstrument']] extends [false]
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
  Equals<AllVariantsOk, true>,
  Equals<AllMainRowsOk, true>,
  Equals<AllMainIdsOk, true>,
] = [true, true, true, true, true, true, true, true, true, true, true];

// @ts-expect-error: a course id without a row does not compile (CR-TYPE-3)
export const missingRow: { readonly [C in CourseId | 'sax']: CourseEntry } = COURSE_DEFS;
