// SPEC-COURSE-REGISTRY step 6 (D12): the instrument register and name tables, one each, outside the registry. The six
// register tables of before had five different value sets, so this keeps one row per USE with today's values exactly
// (phrase: PHRASE_REG and PB_REG; solo: soloDrills and SoloChorus; vocab; line: newGamesKit LINE_RANGE). The four
// copies of "Piano / Guitar / Bass / Voice" and keyMastery's lower-case one read INSTRUMENT_NAME.
import type { CourseWith, IdsIn } from './registry';
import { courseStored } from './registry/owner';

type KeyInst = IdsIn<'inKeyInstrument'>;
type LadderInst = IdsIn<'inLadderInst'>;
export type RangeUse = 'phrase' | 'solo' | 'vocab' | 'line';
/** MIDI registers [lo, hi] per use and instrument (today's values; a new instrument adds its row per use). */
export const RANGES = {
  /** The phrase families and the phrase-by-ear ladder (levels 7–9): each 32 semitones or more, the neck to fret 16. */
  phrase: { piano: [55, 88], guitar: [47, 80], bass: [28, 60] },
  /** Solo choruses (soloDrills, SoloChorus). */
  solo: { piano: [60, 84], guitar: [52, 79], bass: [36, 60] },
  /** Vocabulary lines: a written line up to an octave and a 9th wide always fits by octaves. */
  vocab: { piano: [53, 86], guitar: [45, 79], bass: [28, 60] },
  /** The register a game line is played in (the mic hears any octave, MIDI too: pitch classes are graded). */
  line: { piano: [60, 79], guitar: [52, 72], bass: [36, 55], voice: [55, 72] },
} as const satisfies { phrase: Record<LadderInst, readonly [number, number]>; solo: Record<LadderInst, readonly [number, number]>; vocab: Record<LadderInst, readonly [number, number]>; line: Record<KeyInst, readonly [number, number]> };
/** A play-back course's range row: its main stored instrument (keys → piano, guitar, bass). */
export const courseRangeKey = (c: CourseWith<'playbackGames'>): LadderInst => courseStored(c) as LadderInst;

type T2 = { en: string; he: string };
/** The instrument names (capitalised; the text on screen is today's). */
export const INSTRUMENT_NAME: Record<IdsIn<'inLickInstrument'>, T2> = { piano: { en: 'Piano', he: 'פסנתר' }, guitar: { en: 'Guitar', he: 'גיטרה' }, bass: { en: 'Bass', he: 'בס' }, voice: { en: 'Voice', he: 'קול' } };
/** The names in lower case (keyMastery: "on the piano"); Hebrew has no case. */
export const lowerNames = <K extends string>(names: Record<K, T2>): Record<K, T2> =>
  Object.fromEntries(Object.entries<T2>(names).map(([k, n]) => [k, { en: n.en.toLowerCase(), he: n.he }])) as Record<K, T2>;
