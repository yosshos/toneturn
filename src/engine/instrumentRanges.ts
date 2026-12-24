// SPEC-COURSE-REGISTRY step 6 (D12), W6: the instrument registers and names as tables per use, read from the registry rows
// (phrase: PHRASE_REG and PB_REG; solo: soloDrills and SoloChorus; vocab; line: newGamesKit LINE_RANGE).
import { INSTRUMENT_DEFS, type CourseWith, type IdsIn } from './registry';
import { courseStored, mapInstruments } from './registry/owner';

type LadderInst = IdsIn<'inLadderInst'>;
/** MIDI registers [lo, hi] per use and instrument, from the registry (`range`; a new instrument answers each use in its row). */
export const RANGES = {
  /** The phrase families and the phrase-by-ear ladder (levels 7–9). */
  phrase: mapInstruments('inLadderInst', (p) => p.range!.phrase!),
  /** Solo choruses (soloDrills, SoloChorus). */
  solo: mapInstruments('inLadderInst', (p) => p.range!.solo!),
  /** Vocabulary lines. */
  vocab: mapInstruments('inLadderInst', (p) => p.range!.vocab!),
  /** The register a game line is played in. */
  line: mapInstruments('inKeyInstrument', (p) => p.range!.line),
} as const;
/** A play-back course's range row: its main stored instrument (keys → piano, guitar, bass). */
export const courseRangeKey = (c: CourseWith<'playbackGames'>): LadderInst => courseStored(c) as LadderInst;

type T2 = { en: string; he: string };
/** The instrument names (capitalised; the text on screen is today's). */
export const INSTRUMENT_NAME = mapInstruments('inLickInstrument', (_p, i): T2 => INSTRUMENT_DEFS[i].name);
/** The names in lower case (keyMastery: "on the piano"); Hebrew has no case. */
export const lowerNames = <K extends string>(names: Record<K, T2>): Record<K, T2> =>
  Object.fromEntries(Object.entries<T2>(names).map(([k, n]) => [k, { en: n.en.toLowerCase(), he: n.he }])) as Record<K, T2>;
