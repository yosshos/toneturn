// Game level tiers (docs/research/GAMES_TIERS_PLAN.md, owner-approved 2026-11-10). Every game has six tiers named
// with the app's dynamics scale pp · p · mp · mf · f · ff — the same rating bands as the course level (DYN in
// courseSocial.ts), so "mf in Chord Rush" and "mf in the Ear course" mean the same rating band.
//   * The game opens at the player's tier: the rating of its main skill (one tier lower while that rating is
//     provisional), never below the last tier cleared + 1.
//   * The player may pick any lower tier (warm-up) and ONE tier above the open one (rated, counts toward clearing it).
//   * A tier is cleared when 2 of its last 3 runs meet the game's rule. No demotion: a cleared tier stays cleared.
//   * Rated difficulty follows the tier's band, so an ff run is ff evidence.
//   * Games give XP: per right answer (or per 10 % accuracy), × the tier's factor, at most 25 a game (SPEC-XP Q5: the 100-a-day cap is deleted).
// Pure: tables + functions; the state lives in progress.gameTiers (src/storage/progress.ts).

import { courseRating, type DynName } from './courseSocial';
import type { CourseId } from './courses';
import { PROVISIONAL_UNTIL, type CourseSub, type Ratings } from './rating';
import type { SkillId } from './lesson';
import { type InstrumentProfile } from './registry';
import { courseProfile } from './registry/owner';

export type { DynName };
// Own copies of courseSocial's DYN (same names and thresholds — tests/gameTiers.test.ts checks): this module is
// imported by gameRating.ts, which sits in an import cycle with courseSocial.ts, so nothing from there is read at load.
export const DYN_NAMES: DynName[] = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
export const DYN_FROM: number[] = [0, 800, 950, 1100, 1250, 1400];
export const TIERS: DynName[] = DYN_NAMES;
export const isTier = (x: unknown): x is DynName => typeof x === 'string' && (DYN_NAMES as string[]).includes(x);
export const tierIndex = (t: DynName): number => DYN_NAMES.indexOf(t);
export const tierAt = (i: number): DynName => DYN_NAMES[Math.max(0, Math.min(DYN_NAMES.length - 1, Math.round(i)))];

/** The rating band of each tier (pp starts at 650 and ff runs to 1600 so the end tiers have a width). */
export const TIER_BANDS: Record<DynName, [number, number]> = { pp: [650, 800], p: [800, 950], mp: [950, 1100], mf: [1100, 1250], f: [1250, 1400], ff: [1400, 1600] };

/** The tier of a rating (DYN thresholds). */
export function tierOfRating(r: number): DynName {
  let i = 0;
  DYN_FROM.forEach((from, k) => {
    if (r >= from) i = k;
  });
  return DYN_NAMES[i];
}

/** Difficulty of a rated event in tier `t`, rung `i` of `n` (linear across the band). */
export function tierDifficulty(t: DynName, i = 0, n = 1): number {
  const [lo, hi] = TIER_BANDS[t];
  const k = Math.max(0, Math.min(n - 1, i));
  return Math.round(lo + ((k + 0.5) / Math.max(1, n)) * (hi - lo));
}

/** XP factor of a tier (pp 1.0 … ff 1.5). */
export const tierFactor = (t: DynName) => 1 + 0.1 * tierIndex(t);
export const GAME_XP_MAX = 25;

// ---------------------------------------------------------------- per-game tier tables

export type Bi = { en: string; he: string };
/** A topic level used as a rung (TOPIC_GEN id + 1-based level). */
export interface RungRef {
  topic: string;
  level: number;
}
export type ClearKind = 'rush' | 'streak' | 'timing' | 'accuracy' | 'flight' | 'chain' | 'window' | 'social';

export interface TierDef {
  /** One line on the setup screen: what this tier holds. */
  label: Bi;
  /** Rush games: the tier's rungs, easiest first (the run climbs inside them). */
  rungs?: RungRef[];
  /** Games with their own levels: the level(s) of the tier (Highway: one per song chip). */
  levels?: number[];
  /** Game parameters (BPM, pad set, notes, cents window …). */
  params?: Record<string, number | string | boolean | number[]>;
  /** Clear rule target (right answers, chain length, gates …). */
  target?: number;
  /**
   * Tiers made of parts (Groove ff): the passing runs that clear the tier must come from at least this many different
   * parts (the run's `detail.part`).
   */
  distinctParts?: number;
  /** Content the plan calls for that is not built yet (shown nowhere; listed in the plan's Implemented section). */
  todo?: string;
}

export interface GameTierSpec {
  game: string;
  /** The rating that opens the game. */
  source: (course: CourseId) => SkillId | CourseSub;
  clear: ClearKind;
  tiers: Record<DynName, TierDef>;
  /** Advanced games open at this tier (lower ones are shown as "opens at mp"). */
  minTier?: DynName;
  /**
   * A game with its own ladder (SPEC-SING-YOUR-LINE Q2): levels 0..levels−1, each with these stages, kept on the same
   * tier record (GameTierState.ladder). The clear rule (2 of the last 3 runs) and the XP rule are the tiers' own; the
   * tiers above only give the XP factor of a level (ladderTier).
   */
  ladder?: { levels: number; stages: readonly LadderStage[] };
}

const r = (topic: string, ...levels: number[]): RungRef[] => levels.map((level) => ({ topic, level }));
const L = (en: string, he: string): Bi => ({ en, he });
const RUSH_TARGET: Record<DynName, number> = { pp: 12, p: 14, mp: 15, mf: 16, f: 18, ff: 20 };
const rushTiers = (defs: Record<DynName, Omit<TierDef, 'target'>>): Record<DynName, TierDef> =>
  Object.fromEntries(DYN_NAMES.map((t) => [t, { ...defs[t], target: RUSH_TARGET[t] }])) as Record<DynName, TierDef>;

/** A game played on an instrument rates that instrument's technique in its course; elsewhere (`other`) what it trains by ear or
 *  on the screen. `on`: the instruments the game is played on, asked of the profile. */
const techIf =
  (on: (p: InstrumentProfile) => boolean, other: SkillId | CourseSub) =>
  (c: CourseId): SkillId | CourseSub => {
    const p = courseProfile(c);
    return p?.counts.tech && on(p) ? p.counts.tech : other;
  };
/** Pitched chords can be sounded on it (keys, guitar). */
const soundsChords = (p: InstrumentProfile): boolean => p.voices === 'many' && !!p.range;

export const GAME_TIERS: Record<string, GameTierSpec> = {
  'rush-interval': {
    game: 'rush-interval',
    source: () => 'intervals',
    clear: 'rush',
    tiers: rushTiers({
      pp: { label: L('Up: 3rds, 4th, 5th, octave', 'עולים: טרצות, קוורטה, קווינטה, אוקטבה'), rungs: r('intervals-all', 1) },
      p: { label: L('Up: all twelve', 'עולים: כל השנים־עשר'), rungs: r('intervals-all', 1, 2) },
      mp: { label: L('Up and down', 'עולים ויורדים'), rungs: [...r('intervals-all', 2), ...r('intervals-all', 4)] },
      mf: { label: L('Together (harmonic) and down', 'יחד (הרמוני) ויורדים'), rungs: r('intervals-all', 4, 3) },
      f: { label: L('Compound: 9ths and 10ths', 'מורכבים: נונות ודצימות'), rungs: [...r('intervals-all', 3), ...r('compound-intervals', 1, 2)] },
      // 0.75: the cells and jazz names (engine/topicsTopTiers.ts) — quick notes, no replay, 8 options
      ff: { label: L('To the 12th, 3-note cells, jazz names (♭9 ♯11 ♭13)', 'עד הדואודצימה, תאי 3 צלילים, שמות ג׳אז (♭9 ♯11 ♭13)'), rungs: [...r('compound-intervals', 3), ...r('interval-cells', 1, 2)] },
    }),
  },
  'rush-chord': {
    game: 'rush-chord',
    source: () => 'chords',
    clear: 'rush',
    tiers: rushTiers({
      pp: { label: L('Major and minor', 'מז׳ור ומינור'), rungs: r('chord-read', 1) },
      p: { label: L('+ diminished and augmented', '+ מוקטן ומוגדל'), rungs: r('chord-read', 1, 2) },
      mp: { label: L('Seventh chords', 'ספטאקורדים'), rungs: r('chord-read', 2, 3) },
      mf: { label: L('Inversions and guitar shapes', 'היפוכים וצורות גיטרה'), rungs: r('chord-read', 3, 4, 5) },
      f: { label: L('Extensions: 9, 11, 13', 'הרחבות: 9, 11, 13'), rungs: r('chord-read', 5, 6) },
      ff: { label: L('Altered, upper structures, quartal, everything', 'אלטרד, מבנים עליונים, קוורטלי, הכול'), rungs: [...r('chord-read', 7), ...r('chord-read-alt', 1, 2, 3)] },
    }),
  },
  'rush-progression': {
    game: 'rush-progression',
    source: () => 'cadences',
    clear: 'streak',
    tiers: rushTiers({
      pp: { label: L('I, IV, V', 'I, IV, V'), rungs: r('harmonic-dictation', 1) },
      p: { label: L('Pop progressions, ii and vi', 'מהלכי פופ, ii ו־vi'), rungs: [...r('progressions', 1), ...r('harmonic-dictation', 2)] },
      mp: { label: L('Inversions, V/V, minor keys', 'היפוכים, V/V, מינור'), rungs: r('harmonic-dictation', 3, 4) },
      mf: { label: L('Sevenths, ii–V–I, jazz', 'ספטים, ii–V–I, ג׳אז'), rungs: [...r('harmonic-dictation', 5), ...r('progressions', 2), ...r('turnarounds', 1)] },
      f: { label: L('Secondary dominants, borrowed, blues', 'דומיננטות משניות, שאולים, בלוז'), rungs: [...r('harmonic-dictation', 6), ...r('progressions', 3), ...r('turnarounds', 2), ...r('chromatic-harmony', 4)] },
      ff: { label: L('Tritone subs, backdoor, ii–V chains, Coltrane', 'תחליף טריטון, דלת אחורית, שרשראות ii–V, קולטריין'), rungs: [...r('turnarounds', 3), ...r('chromatic-harmony', 6), ...r('jazz-chains', 1, 2, 3)] },
    }),
  },
  'rush-note': {
    game: 'rush-note',
    source: () => 'notes',
    clear: 'rush',
    tiers: rushTiers({
      pp: { label: L('Treble clef', 'מפתח סול'), rungs: r('note-reading', 1) },
      p: { label: L('Bass clef', 'מפתח פה'), rungs: r('note-reading', 1, 2) },
      mp: { label: L('Grand staff', 'חמשה כפולה'), rungs: r('note-reading', 2, 6) },
      mf: { label: L('Ledger lines, any clef', 'קווי עזר, כל מפתח'), rungs: r('note-reading', 6, 4) },
      f: { label: L('Alto clef', 'מפתח דו (אלט)'), rungs: r('note-reading', 4, 3) },
      ff: { label: L('Tenor clef, transposing instruments', 'מפתח טנור, כלים מטרנספזים'), rungs: [...r('note-reading', 5), ...r('transposition', 2, 3)] },
    }),
  },
  'rush-keysig': {
    game: 'rush-keysig',
    source: () => 'theory',
    clear: 'rush',
    tiers: rushTiers({
      pp: { label: L('Up to 2 sharps or flats', 'עד 2 דיאזים או במולים'), rungs: r('key-signatures', 1) },
      p: { label: L('Up to 4', 'עד 4'), rungs: r('key-signatures', 1, 2) },
      mp: { label: L('Up to 6, major or minor', 'עד 6, מז׳ור או מינור'), rungs: r('key-signatures', 2, 3) },
      mf: { label: L('All keys, relative minor', 'כל הסולמות, המינור המקביל'), rungs: [...r('key-signatures', 3), ...r('circle-fifths', 1, 2)] },
      f: { label: L('Modes and chord-scales', 'מודוסים וסולמות־אקורד'), rungs: [...r('circle-fifths', 3), ...r('chord-scale', 1)] },
      ff: { label: L('Key of a chart, melodic-minor scales', 'הסולם של תרשים, סולמות מינור מלודי'), rungs: [...r('chart-analysis', 1), ...r('chord-scale', 2, 3)] },
    }),
  },
  'rush-fretboard': {
    game: 'rush-fretboard',
    // (not on a neck: the general instrument rating, never the guitar's technique)
    source: techIf((p) => !!p.neck, 'instrument'),
    clear: 'rush',
    tiers: rushTiers({
      pp: { label: L('Natural notes, low strings', 'תווים טבעיים, מיתרים נמוכים'), rungs: r('fretboard', 1) },
      p: { label: L('Natural notes, every string', 'תווים טבעיים, כל המיתרים'), rungs: r('fretboard', 1, 2) },
      mp: { label: L('Sharps and flats, low strings', 'דיאזים ובמולים, מיתרים נמוכים'), rungs: r('fretboard', 2, 3) },
      mf: { label: L('Every note, every string', 'כל התווים, כל המיתרים'), rungs: r('fretboard', 3, 4) },
      f: { label: L('The exact pitch (octave)', 'הגובה המדויק (אוקטבה)'), rungs: r('fretboard', 4, 5) },
      // 0.75: chord tones of a named chord on one string, then tensions and approach notes (rush.ts chordToneTarget)
      // 0.76: + drop-2 / drop-3 voicing tones (guitar) and intervals across the G–B shift (rush.ts levels 8–9)
      ff: { label: L('Chord tones, tensions, drop-2/3 tones, across the G–B shift', 'צלילי אקורד, טנשנים, צלילי דרופ 2/3, מעבר ה־G–B'), rungs: r('fretboard', 6, 7, 8, 9) },
    }),
  },
  highway: {
    game: 'highway',
    source: techIf((p) => !p.range, 'rhythm-reading'),
    clear: 'timing',
    tiers: {
      pp: { label: L('Quarters and halves', 'רבעים וחצאים'), levels: [1], params: { bpm: 70, pitch: [1], kit: [1], lanes: 3 }, target: 90 },
      p: { label: L('Eighths', 'שמיניות'), levels: [2], params: { bpm: 85, pitch: [1], kit: [2], lanes: 3 }, target: 90 },
      mp: { label: L('Dotted notes, sixteenths', 'מנוקדים, שש־עשריות'), levels: [3, 4, 4], params: { bpm: 95, pitch: [2], kit: [3], lanes: 4 }, target: 90 },
      mf: { label: L('Syncopation', 'סינקופות'), levels: [5], params: { bpm: 105, pitch: [3], kit: [4], lanes: 4 }, target: 90 },
      f: { label: L('Triplets, 3/4 · 6/8, swing', 'טריולות, 3/4 · 6/8, סווינג'), levels: [6, 7, 8], params: { bpm: 120, pitch: [4], kit: [5, 6, 6], lanes: 5 }, target: 90 },
      ff: { label: L('Odd meters, polyrhythm; kit: 7/8, double kick, half-time shuffle', 'משקלים אי־זוגיים, פולי־ריתם; מערכת: 7/8, קיק כפול, שאפל חצי־זמן'), levels: [9, 10, 9], params: { bpm: 140, pitch: [4], kit: [7], lanes: 5 }, target: 92 },
    },
  },
  melody: {
    game: 'melody',
    source: () => 'sequences',
    clear: 'chain',
    tiers: {
      pp: { label: L('Four pads: 1 2 3 5', 'ארבעה פדים: 1 2 3 5'), params: { pads: 'basic', bpm: 80 }, target: 5 },
      p: { label: L('Pentatonic pads', 'פדים פנטטוניים'), params: { pads: 'penta', bpm: 85 }, target: 6 },
      mp: { label: L('All seven degrees', 'כל שבע הדרגות'), params: { pads: 'full', bpm: 90 }, target: 6 },
      mf: { label: L('Seven degrees + ♭3 and ♭7', 'שבע דרגות + ♭3 ו־♭7'), params: { pads: 'blue', bpm: 100 }, target: 7 },
      f: { label: L('All twelve notes', 'כל שנים־עשר הצלילים'), params: { pads: 'chroma', bpm: 110 }, target: 7 },
      // 0.75: no pads — the answer comes from the voice or an instrument (microphone) only (Games.tsx noPads)
      ff: { label: L('All twelve, no pads: sing or play it back', 'כל השנים־עשר, בלי פדים: לשיר או לנגן בחזרה'), params: { pads: 'chroma', bpm: 120, noPads: true }, target: 9 },
    },
  },
  rhythm: {
    game: 'rhythm',
    source: () => 'rhythm',
    clear: 'chain',
    tiers: {
      pp: { label: L('Slow', 'לאט'), params: { bpm: 75, swing: false }, target: 5 },
      p: { label: L('A little faster', 'קצת יותר מהר'), params: { bpm: 85, swing: false }, target: 6 },
      mp: { label: L('Medium', 'בינוני'), params: { bpm: 95, swing: false }, target: 6 },
      mf: { label: L('Swing', 'סווינג'), params: { bpm: 100, swing: true }, target: 7 },
      // 0.75: f = 3/4 with triplets, ff = 5/8 · 7/8 on an 8th pulse with a 16th displacement (memory.ts meterPattern)
      f: { label: L('3/4 with triplets', '3/4 עם טריולות'), params: { bpm: 100, swing: false, meter: 'triplet' }, target: 8 },
      ff: { label: L('5/8 and 7/8, displaced 16ths', '5/8 ו־7/8, שש־עשריות מוזזות'), params: { bpm: 110, swing: false, meter: 'odd' }, target: 9 },
    },
  },
  melodypuzzle: {
    game: 'melodypuzzle',
    source: () => 'dictation',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('Three notes by step', 'שלושה צלילים בצעדים'), levels: [1, 2], target: 85 },
      p: { label: L('Longer, with leaps', 'ארוך יותר, עם קפיצות'), levels: [3, 3], target: 85 },
      mp: { label: L('Five and six notes', 'חמישה ושישה צלילים'), levels: [4, 5], target: 85 },
      mf: { label: L('Minor', 'מינור'), levels: [6, 6], target: 85 },
      f: { label: L('Chromatic notes', 'צלילים כרומטיים'), levels: [7, 7], target: 85 },
      // 0.75: then jazz lines (melodyPuzzle.ts level 9: enclosures, bebop passing tones, half in the bass register)
      ff: { label: L('Eight notes, then jazz lines: enclosures, bebop', 'שמונה צלילים, ואז קווי ג׳אז: עטיפות, ביבופ'), levels: [8, 9], target: 85 },
    },
  },
  flight: {
    game: 'flight',
    source: () => 'singing',
    clear: 'flight',
    tiers: {
      pp: { label: L('Wide gates, by step', 'שערים רחבים, בצעדים'), levels: [1], target: 20 },
      p: { label: L('Steps, longer flight', 'צעדים, טיסה ארוכה'), levels: [1], target: 30 },
      mp: { label: L('Leaps', 'קפיצות'), levels: [2], target: 30 },
      mf: { label: L('Leaps, longer flight', 'קפיצות, טיסה ארוכה'), levels: [2], target: 40 },
      f: { label: L('Chromatic', 'כרומטי'), levels: [3], target: 30 },
      // 0.75: flight.ts level 4 — the chord sounds once (no drone), ±25 ¢ gates on 9 ♯11 13 ♭7
      ff: { label: L('No drone, 25 ¢ gates, jazz degrees', 'בלי בורדון, שערים של 25 ¢, דרגות ג׳אז'), levels: [4], target: 30 },
    },
  },
  nametune: {
    game: 'nametune',
    source: () => 'sequences',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('The whole opening', 'הפתיחה כולה'), params: { notes: 0 }, target: 85 },
      p: { label: L('More folk songs and spirituals, six notes', 'עוד שירי עם וספיריטואלס, שישה צלילים'), params: { notes: 6 }, target: 85 },
      mp: { label: L('Classical themes, five notes', 'נושאים קלאסיים, חמישה צלילים'), params: { notes: 5 }, target: 85 },
      mf: { label: L('Ragtime, Foster, waltzes, four notes', 'רגטיים, פוסטר, ואלסים, ארבעה צלילים'), params: { notes: 4 }, target: 85 },
      // 0.75: started mid-phrase (nameTune.ts openingSlice)
      f: { label: L('Everything, in minor, four notes from mid-phrase', 'הכול, במינור, ארבעה צלילים מאמצע המשפט'), params: { notes: 4, minor: true, mid: true }, target: 80 },
      ff: { label: L('Everything, three notes (next: Name That Standard)', 'הכול, שלושה צלילים (הבא: זהו את הסטנדרט)'), params: { notes: 3 }, target: 90 },
    },
  },
  truefalse: {
    game: 'truefalse',
    source: () => 'theory',
    clear: 'rush',
    tiers: {
      pp: { label: L('Basics', 'שורשים'), levels: [1], target: 10 },
      p: { label: L('Basics, more topics', 'שורשים, יותר נושאים'), levels: [1], target: 14 },
      mp: { label: L('Medium', 'בינוני'), levels: [2], target: 12 },
      mf: { label: L('Medium, faster', 'בינוני, מהר יותר'), levels: [2], target: 16 },
      f: { label: L('Modes, harmony, jazz', 'מודוסים, הרמוניה, ג׳אז'), levels: [3], target: 12 },
      // 0.75: 5 s per statement (TrueFalse.tsx perMs) — an unanswered one counts as a miss
      ff: { label: L('Hard + jazz harmony, 5 s a statement', 'קשה + הרמוניית ג׳אז, 5 שניות לטענה'), levels: [3], params: { jazz: true, perMs: 5000 }, target: 16 },
    },
  },
  peakhunter: {
    game: 'peakhunter',
    source: () => 'timbre',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('Wide bands', 'פסים רחבים'), levels: [1], target: 70 },
      p: { label: L('Wide bands, closer', 'פסים רחבים, מדויק יותר'), levels: [1], target: 85 },
      mp: { label: L('Octave bands', 'פסי אוקטבה'), levels: [2], target: 75 },
      mf: { label: L('Octave bands, closer', 'פסי אוקטבה, מדויק יותר'), levels: [2], target: 85 },
      f: { label: L('Narrow bands', 'פסים צרים'), levels: [3], target: 75 },
      // 0.75: peakHunter.ts level 4 — third-octave neighbours on a full mix, and the amount (+3 / +6 / +9 dB)
      ff: { label: L('Third-octave neighbors and the amount, full mix', 'שכנים בשליש אוקטבה והכמות, מיקס מלא'), levels: [4], target: 85 },
    },
  },
  tuneup: {
    game: 'tuneup',
    source: () => 'pitch',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('Far out: 30–50 cents', 'רחוק: ⁨30–50⁩ סנט'), params: { lo: 30, hi: 50 }, target: 85 },
      p: { label: L('20–30 cents', '⁨20–30⁩ סנט'), params: { lo: 20, hi: 30 }, target: 85 },
      mp: { label: L('15–25 cents', '⁨15–25⁩ סנט'), params: { lo: 15, hi: 25 }, target: 85 },
      mf: { label: L('10–15 cents', '⁨10–15⁩ סנט'), params: { lo: 10, hi: 15 }, target: 85 },
      f: { label: L('6–10 cents', '⁨6–10⁩ סנט'), params: { lo: 6, hi: 10 }, target: 88 },
      // 0.75: against a sounding chord, no unison reference (tuneUp.ts chordRound)
      ff: { label: L('4–6 cents, against a sounding chord', '⁨4–6⁩ סנט, מול אקורד שמצלצל'), params: { lo: 4, hi: 6, chord: true }, target: 90 },
    },
  },
  pitchmemory: {
    game: 'pitchmemory',
    source: () => 'absolute',
    clear: 'window',
    tiers: {
      pp: { label: L('Within 100 cents', 'עד 100 סנט'), params: { cents: 100 } },
      p: { label: L('Within 70 cents', 'עד 70 סנט'), params: { cents: 70 } },
      mp: { label: L('Within 50 cents', 'עד 50 סנט'), params: { cents: 50 } },
      mf: { label: L('Within 35 cents', 'עד 35 סנט'), params: { cents: 35 } },
      f: { label: L('Within 25 cents', 'עד 25 סנט'), params: { cents: 25 } },
      // 0.75: two notes — the note of the day, then a named interval above it, both from memory (both within 15 ¢)
      ff: { label: L('Two notes: a named interval, within 15 cents', 'שני צלילים: מרווח בשמו, עד 15 סנט'), params: { cents: 15, two: true } },
    },
  },
  groove: {
    game: 'groove',
    source: () => 'timing',
    clear: 'timing',
    tiers: {
      pp: { label: L('1 silent bar', 'תיבה שקטה אחת'), params: { bars: 1, bpm: 90 }, target: 85 },
      p: { label: L('2 silent bars', '2 תיבות שקטות'), params: { bars: 2, bpm: 90 }, target: 85 },
      mp: { label: L('4 silent bars', '4 תיבות שקטות'), params: { bars: 4, bpm: 90 }, target: 85 },
      mf: { label: L('4 bars at 60', '4 תיבות ב־60'), params: { bars: 4, bpm: 60 }, target: 85 },
      f: { label: L('8 bars', '8 תיבות'), params: { bars: 8, bpm: 90 }, target: 85 },
      // 0.75: parts (grooveTier.ts GROOVE_FF_PARTS): 8 slow bars, 7/8 fade, lay back vs a pushing band, swing match;
      // 0.76: + a tempo change to hold. 2026-11-12 (owner): ff clears only with passing runs in two different parts.
      ff: { label: L('8 bars slow; 7/8, lay back, swing match, new tempo — pass two different parts', '8 תיבות לאט; 7/8, להישען, סווינג תואם, טמפו חדש — לעבור בשני חלקים שונים'), params: { bars: 8, bpm: 60 }, target: 85, distinctParts: 2 },
      // 0.70: the level test (GrooveTrainer 'Level test' tab) scores accuracy 0..100; cleared at 85.
    },
  },
  // Drum games P1 (DRUMS_NICHE_PLAN §3; rounds in engine/drumGames.ts): five measured takes on the kit, cleared at the
  // target share of rounds passed.
  land: {
    game: 'land',
    source: () => 'instrument/drum-tech',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('1- and 2-beat fills, ♩70, ±30 ms', 'מעברים של ⁨1–2⁩ פעמות, ⁦♩70⁩, ±30 מ״ש'), params: { bpm: 70, ms: 30 }, target: 80 },
      p: { label: L('1- and 2-beat fills, ♩80, ±27 ms', 'מעברים של ⁨1–2⁩ פעמות, ⁦♩80⁩, ±27 מ״ש'), params: { bpm: 80, ms: 27 }, target: 80 },
      mp: { label: L('+ a whole-bar fill, ♩90', '+ מעבר של תיבה, ⁦♩90⁩'), params: { bpm: 90, ms: 24 }, target: 80 },
      mf: { label: L('16th hi-hat groove, ♩100', 'גרוב היי־האט בשש-עשריות, ⁦♩100⁩'), params: { bpm: 100, ms: 22 }, target: 80 },
      f: { label: L('Long fills, ♩110, ±20 ms', 'מעברים ארוכים, ⁦♩110⁩, ±20 מ״ש'), params: { bpm: 110, ms: 20 }, target: 80 },
      ff: { label: L('Triplet and 16th fills, ♩120, ±18 ms', 'מעברים בטריולות ובשש-עשריות, ⁦♩120⁩, ±18 מ״ש'), params: { bpm: 120, ms: 18 }, target: 80 },
    },
  },
  'groove-echo': {
    game: 'groove-echo',
    source: () => 'instrument/drum-tech',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('Rock 8ths', 'רוק בשמיניות'), params: { bpm: 70 }, target: 80 },
      p: { label: L('Rock, kick variations', 'רוק, וריאציות קיק'), params: { bpm: 80 }, target: 80 },
      mp: { label: L('16th hi-hat, ghost notes', 'היי־האט בשש-עשריות, רפאים'), params: { bpm: 85 }, target: 80 },
      mf: { label: L('Shuffle', 'שאפל'), params: { bpm: 90 }, target: 80 },
      f: { label: L('Bossa nova, maqsum', 'בוסה נובה, מקסום'), params: { bpm: 95 }, target: 80 },
      ff: { label: L('Two bars with a fill', 'שתי תיבות עם מעבר'), params: { bpm: 100 }, target: 80 },
    },
  },
  'odd-echo': {
    game: 'odd-echo',
    source: () => 'instrument/drum-tech',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('5/8: 3+2 or 2+3', '5/8: 3+2 או 2+3'), params: { bpm: 180, meters: [5] }, target: 80 },
      p: { label: L('7/8: 2+2+3 or 3+2+2', '7/8: 2+2+3 או 3+2+2'), params: { bpm: 190, meters: [7] }, target: 80 },
      mp: { label: L('7/8: three groupings', '7/8: שלוש חלוקות'), params: { bpm: 200, meters: [7] }, target: 80 },
      mf: { label: L('9/8: 2+2+2+3 or 3+3+3', '9/8: 2+2+2+3 או 3+3+3'), params: { bpm: 210, meters: [9] }, target: 80 },
      f: { label: L('11/8 and 9/8', '11/8 ו־9/8'), params: { bpm: 220, meters: [11, 9] }, target: 80 },
      ff: { label: L('13/8 and 15/8', '13/8 ו־15/8'), params: { bpm: 240, meters: [13, 15] }, target: 80 },
    },
  },
  // DRUMS_NICHE_PLAN P2 (§3): Time Lock and Ghost Control (engine/drumGames.ts), one surface — a pad by microphone too.
  'time-lock': {
    game: 'time-lock',
    source: () => 'instrument/drum-tech',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('1–2 silent bars, ♩70, ±30 ms', '⁨1–2⁩ תיבות שקטות, ⁦♩70⁩, ±30 מ״ש'), params: { bpm: 70, ms: 30 }, target: 80 },
      p: { label: L('2–4 silent bars, ♩80, ±26 ms', '⁨2–4⁩ תיבות שקטות, ⁦♩80⁩, ±26 מ״ש'), params: { bpm: 80, ms: 26 }, target: 80 },
      mp: { label: L('4 silent bars, ♩90, ±22 ms', '4 תיבות שקטות, ⁦♩90⁩, ±22 מ״ש'), params: { bpm: 90, ms: 22 }, target: 80 },
      mf: { label: L('4–8 silent bars, 16ths, ±20 ms', '⁨4–8⁩ תיבות שקטות, שש-עשריות, ±20 מ״ש'), params: { bpm: 95, ms: 20 }, target: 80 },
      f: { label: L('8 silent bars, ♩100, ±18 ms', '8 תיבות שקטות, ⁦♩100⁩, ±18 מ״ש'), params: { bpm: 100, ms: 18 }, target: 80 },
      ff: { label: L('8 silent bars, ♩110, ±15 ms', '8 תיבות שקטות, ⁦♩110⁩, ±15 מ״ש'), params: { bpm: 110, ms: 15 }, target: 80 },
    },
  },
  'ghost-control': {
    game: 'ghost-control',
    source: () => 'instrument/drum-tech',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('Accents and taps, 8ths, ♩70', 'הדגשות ונקישות, שמיניות, ⁦♩70⁩'), params: { bpm: 70 }, target: 80 },
      p: { label: L('Accents and taps, 8ths, ♩75', 'הדגשות ונקישות, שמיניות, ⁦♩75⁩'), params: { bpm: 75 }, target: 80 },
      mp: { label: L('+ ghost notes, 16ths, ♩80', '+ תווי רפאים, שש-עשריות, ⁦♩80⁩'), params: { bpm: 80 }, target: 80 },
      mf: { label: L('Three bands, 16ths, ♩85', 'שלוש עוצמות, שש-עשריות, ⁦♩85⁩'), params: { bpm: 85 }, target: 80 },
      f: { label: L('Accents off the beat, ♩90', 'הדגשות מחוץ לפעמה, ⁦♩90⁩'), params: { bpm: 90 }, target: 80 },
      ff: { label: L('Three bands, ♩100', 'שלוש עוצמות, ⁦♩100⁩'), params: { bpm: 100 }, target: 80 },
    },
  },
  // Rudiment Rush (rudimentRush.ts): two clean bars a round, faster after every pass; sticking graded in two zones.
  'rudiment-rush': {
    game: 'rudiment-rush',
    source: () => 'instrument/drum-tech',
    clear: 'accuracy',
    tiers: {
      pp: { label: L('Singles and doubles in 8ths, ♩60 up', 'בודדות וכפולות בשמיניות, מ־⁦♩60⁩'), params: { bpm: 60 }, target: 80 },
      p: { label: L('16ths and the paradiddle, ♩66 up', 'שש־עשריות ופאראדידל, מ־⁦♩66⁩'), params: { bpm: 66 }, target: 80 },
      mp: { label: L('Paradiddle family, ♩70 up', 'משפחת הפאראדידל, מ־⁦♩70⁩'), params: { bpm: 70 }, target: 80 },
      mf: { label: L('Triplet diddles, 5- and 6-stroke rolls', 'דידלים בטריולות, גלגולי 5 ו־6'), params: { bpm: 72 }, target: 80 },
      f: { label: L('7- and 9-stroke rolls, triple paradiddle', 'גלגולי 7 ו־9, פאראדידל משולש'), params: { bpm: 80 }, target: 80 },
      ff: { label: L('Mixed, ♩90 up', 'מעורב, מ־⁦♩90⁩'), params: { bpm: 90 }, target: 80 },
    },
  },
  // Groove-off (grooveOff.ts): the drum duel. Its tier is the challenger's drum level from the ladder (in the seed).
  'groove-off': {
    game: 'groove-off',
    source: () => 'instrument/drum-tech',
    clear: 'social',
    tiers: {
      pp: { label: L('Rock grooves', 'גרובי רוק'), target: 80 },
      p: { label: L('Rock, funk, the shuffle', 'רוק, פאנק, שאפל'), target: 80 },
      mp: { label: L('Funk, shuffle, maqsum, bossa', 'פאנק, שאפל, מקסום, בוסה'), target: 80 },
      mf: { label: L('16th funk, samba, clave, jazz ride', 'פאנק בשש־עשריות, סמבה, קלאבה, רייד ג׳אז'), target: 80 },
      f: { label: L('Barks, cascara, jazz, wahda', 'פתיחות, קסקרה, ג׳אז, וחדה'), target: 80 },
      ff: { label: L('Go-go, bembé, baião, 9/8', 'גו־גו, במבה, באיון, 9/8'), target: 80 },
    },
  },
};

// ---------------------------------------------------------------- advanced games (P2 rest + P3, 0.70)
// They open at mp: pp and p are listed (the card says "opens at mp") but cannot be picked.
const OPENS = L('Opens at Stage 3', 'נפתח בשלב 3');
const advanced = (spec: Omit<GameTierSpec, 'minTier'>): GameTierSpec => ({ ...spec, minTier: 'mp' });

/** Voicing Spy: hear a chord, name its voicing type (a Rush streak mode). */
GAME_TIERS['rush-voicing'] = advanced({
  game: 'rush-voicing',
  source: () => 'chords',
  clear: 'streak',
  tiers: rushTiers({
    pp: { label: OPENS, rungs: r('triads', 5) },
    p: { label: OPENS, rungs: r('triads', 5) },
    mp: { label: L('Close or open; close or drop 2', 'צפוף או פתוח; צפוף או דרופ 2'), rungs: [...r('triads', 5), ...r('voicing-type', 1)] },
    mf: { label: L('Close, drop 2, drop 3, spread', 'צפוף, דרופ 2, דרופ 3, פרוש'), rungs: [...r('voicing-type', 2), ...r('voicings', 1)] },
    f: { label: L('Shells or rootless, inversions of 7ths', 'שלדים או בלי שורש, היפוכי ספטים'), rungs: [...r('voicings', 2), ...r('voicing-type', 3)] },
    ff: { label: L('Closed, drop 2, rootless, quartal, upper structure', 'צפוף, דרופ 2, בלי שורש, קוורטלי, מבנה עליון'), rungs: [...r('voicing-type', 4), ...r('voicings', 4), ...r('voicing-type', 5)] },
  }),
});

/** Scale & Mode Rush: hear a scale or mode, name it (60 s). */
GAME_TIERS['rush-scale'] = advanced({
  game: 'rush-scale',
  source: () => 'modes',
  clear: 'rush',
  tiers: rushTiers({
    pp: { label: OPENS, rungs: r('scale-types', 1) },
    p: { label: OPENS, rungs: r('scale-types', 2, 3) },
    mp: { label: L('Modes of the major scale', 'המודוסים של הסולם המז׳ורי'), rungs: r('modes-ear', 1, 2, 3) },
    mf: { label: L('Melodic minor, whole tone, diminished', 'מינור מלודי, טון שלם, מוקטן'), rungs: [...r('scale-types', 4), ...r('modes-ear', 3)] },
    f: { label: L('Bebop scales, modes in a tune', 'סולמות ביבופ, מודוסים בתוך מנגינה'), rungs: [...r('scale-types', 5), ...r('modes-ear', 4)] },
    ff: { label: L('Melodic-minor modes: lydian dominant, altered, locrian ♮2', 'מודוסים של מינור מלודי: לידי דומיננטי, אלטרד, לוקרי ♮2'), rungs: [...r('modes-ear', 5), ...r('mm-modes', 1, 2)] },
  }),
});

/** Name That Standard: hear the changes comped (no melody), pick the tune among 4 (10 rounds). */
GAME_TIERS['rush-standard'] = advanced({
  game: 'rush-standard',
  source: () => 'cadences',
  clear: 'accuracy',
  tiers: {
    pp: { label: OPENS, rungs: r('name-standard', 1), target: 80 },
    p: { label: OPENS, rungs: r('name-standard', 1), target: 80 },
    mp: { label: L('Blues, rhythm changes, Autumn Leaves — from bar 1', 'בלוז, ריתם צ׳יינג׳ס, עלי שלכת — מתיבה 1'), rungs: r('name-standard', 1), target: 80 },
    mf: { label: L('+ Satin Doll, Blue Bossa, Misty — from bar 1', '+ סאטן דול, בלו בוסה, מיסטי — מתיבה 1'), rungs: r('name-standard', 1, 2), target: 80 },
    f: { label: L('Any tune, from the bridge or bar 9', 'כל שיר, מהגשר או מתיבה 9'), rungs: r('name-standard', 2, 3), target: 80 },
    ff: { label: L('Another key, mid-form, look-alike tunes', 'סולם אחר, מאמצע הצורה, שירים דומים'), rungs: r('name-standard', 3, 4), target: 80 },
  },
});

/** Reharm Spotter: original, then reharmonised — tap the bar that changed, then name the substitution. */
GAME_TIERS.reharm = advanced({
  game: 'reharm',
  source: () => 'cadences',
  clear: 'streak',
  tiers: {
    pp: { label: OPENS, levels: [1], params: { cases: 6 } },
    p: { label: OPENS, levels: [1], params: { cases: 6 } },
    mp: { label: L('Diatonic swaps', 'החלפות דיאטוניות'), levels: [1], params: { cases: 6, bars: 4 } },
    mf: { label: L('Secondary dominants, backdoor', 'דומיננטות משניות, דלת אחורית'), levels: [2], params: { cases: 6, bars: 4 } },
    f: { label: L('Tritone subs, borrowed chords', 'תחליפי טריטון, אקורדים שאולים'), levels: [3], params: { cases: 8, bars: 8 } },
    ff: { label: L('ii–V chains, planing, Coltrane subs', 'שרשראות ii–V, הקבלה, תחליפי קולטריין'), levels: [4], params: { cases: 8, bars: 8 } },
  },
});

/** Transcription Race: hear a phrase, write it on the keys (5 phrases, accuracy × time). */
GAME_TIERS.transcribe = advanced({
  game: 'transcribe',
  source: () => 'dictation',
  clear: 'accuracy',
  tiers: {
    pp: { label: OPENS, levels: [1], params: { notes: 4 }, target: 85 },
    p: { label: OPENS, levels: [1], params: { notes: 4 }, target: 85 },
    mp: { label: L('Diatonic, four or five notes', 'דיאטוני, ארבעה–חמישה צלילים'), levels: [1], params: { notes: 5, bpm: 90 }, target: 85 },
    mf: { label: L('Minor, one chromatic note', 'מינור, צליל כרומטי אחד'), levels: [2], params: { notes: 6, bpm: 100 }, target: 85 },
    f: { label: L('Bebop line with enclosures, swing', 'קו ביבופ עם עטיפות, סווינג'), levels: [3], params: { notes: 7, bpm: 120 }, target: 85 },
    ff: { label: L('A line over changes, altered tensions', 'קו מעל מהלך, טנשנים אלטרד'), levels: [4], params: { notes: 8, bpm: 140 }, target: 85 },
  },
});

/** Barry Harris in Time: 8th-note lines on the keys over a vamp, measured by MIDI (or the mic). */
GAME_TIERS.bhtime = advanced({
  game: 'bhtime',
  source: techIf((p) => p.hands === 2, 'improv'),
  clear: 'timing',
  tiers: {
    pp: { label: OPENS, levels: [1], params: { bpm: 80 }, target: 85 },
    p: { label: OPENS, levels: [1], params: { bpm: 80 }, target: 85 },
    mp: { label: L('Major 6th-diminished scale from the root', 'סולם שישית־מוקטן מהשורש'), levels: [1], params: { bpm: 90 }, target: 85 },
    mf: { label: L('Scale runs from 3, 5 and 7', 'ריצות מ־3, 5 ו־7'), levels: [2], params: { bpm: 110 }, target: 85 },
    f: { label: L('Chromatic added notes, pivots at tempo', 'צלילים כרומטיים נוספים, פיבוטים בטמפו'), levels: [3], params: { bpm: 140 }, target: 85 },
    ff: { label: L('ii–V chains, minor 6 and dominant conversions, fast', 'שרשראות ii–V, המרות מינור 6 ודומיננטה, מהר'), levels: [4], params: { bpm: 200 }, target: 85 },
  },
});

/** Odd-Meter Riff Echo: hear an original 1–2 bar riff, play it back (mic / MIDI / kit). */
GAME_TIERS.riffecho = advanced({
  game: 'riffecho',
  source: techIf(() => true, 'meter'),
  clear: 'timing',
  tiers: {
    pp: { label: OPENS, levels: [1], params: { bpm: 80 }, target: 85 },
    p: { label: OPENS, levels: [1], params: { bpm: 80 }, target: 85 },
    mp: { label: L('6/8 and 3/4 riffs', 'ריפים ב־6/8 וב־3/4'), levels: [1], params: { bpm: 90, grouping: true }, target: 85 },
    mf: { label: L('5/8 and 7/8, grouping shown', '5/8 ו־7/8, החלוקה מוצגת'), levels: [2], params: { bpm: 100, grouping: true }, target: 85 },
    f: { label: L('9/8 and 11/8, grouping hidden', '9/8 ו־11/8, החלוקה מוסתרת'), levels: [3], params: { bpm: 110, grouping: false }, target: 85 },
    ff: { label: L('Mixed meter, 13/8, displaced accents', 'משקל מעורב, 13/8, הטעמות מוזזות'), levels: [4], params: { bpm: 120, grouping: false }, target: 85 },
  },
});

/** Polyrhythm Lock: two lanes (two hands), 8 bars, % of hits in the window per hand. */
GAME_TIERS.polylock = advanced({
  game: 'polylock',
  source: () => 'timing',
  clear: 'timing',
  tiers: {
    pp: { label: OPENS, levels: [1], params: { bpm: 60 }, target: 85 },
    p: { label: OPENS, levels: [1], params: { bpm: 60 }, target: 85 },
    mp: { label: L('2 against 1, 3 against 2', '2 נגד 1, 3 נגד 2'), levels: [1], params: { bpm: 70 }, target: 85 },
    mf: { label: L('4 against 3', '4 נגד 3'), levels: [2], params: { bpm: 72 }, target: 85 },
    f: { label: L('3 against 2 with a hand swap, 5 against 4', '3 נגד 2 עם החלפת ידיים, 5 נגד 4'), levels: [3], params: { bpm: 76 }, target: 85 },
    ff: { label: L('7 against 4, over a groove', '7 נגד 4, מעל גרוב'), levels: [4], params: { bpm: 120 }, target: 85 },
  },
});

// ---------------------------------------------------------------- 0.76: instrument, voice and drum games
// GAMES_TIERS_PLAN §3 / P3 "thin game shells": measured by MIDI or the microphone with the existing machinery. They
// start at pp (not advanced). On-screen taps are practice (MEASURED_ONLY below): they never clear a tier.

/** Play It Back (keys, guitar, bass — owner 2026-11-14): hear a phrase, play it back (MIDI / mic). Accuracy rounds. ff climbs past the jazz line: enclosures, the bebop scale, altered tensions (levels 7–9, instGames playbackLevelAt). */
GAME_TIERS.playback = {
  game: 'playback',
  source: techIf((p) => !!p.keySession, 'dictation'),
  clear: 'accuracy',
  tiers: {
    pp: { label: L('One note: hear it, find it', 'צליל אחד: שומעים ומוצאים'), levels: [1], params: { bpm: 80 }, target: 85 },
    p: { label: L('Two or three notes by step', 'שניים–שלושה צלילים בצעדים'), levels: [2], params: { bpm: 80 }, target: 85 },
    mp: { label: L('Four-note tunes, leaps inside the chord', 'מנגינות של ארבעה צלילים, קפיצות בתוך האקורד'), levels: [3], params: { bpm: 90 }, target: 85 },
    mf: { label: L('The bass line of four chords', 'קו הבס של ארבעה אקורדים'), levels: [4], params: { bpm: 90 }, target: 85 },
    f: { label: L('Five or six notes, with their rhythm', 'חמישה–שישה צלילים, עם המקצב'), levels: [5], params: { bpm: 100, rhythm: true }, target: 85 },
    ff: { label: L('Jazz lines, then enclosures, the bebop scale, altered tensions', 'קווי ג׳אז, ואז כיתורים, סולם הביבופ, מתחים אלטרד'), levels: [6, 7, 8, 9], params: { bpm: 110, rhythm: true }, target: 85 },
  },
};

/** Voicing Sprint (keys): a chord symbol appears — play the voicing on MIDI. 60 s. */
GAME_TIERS.voicingsprint = {
  game: 'voicingsprint',
  source: techIf((p) => p.hands === 2, 'chords'),
  clear: 'rush',
  tiers: {
    pp: { label: L('Major and minor triads', 'משולשים מז׳וריים ומינוריים'), levels: [1], target: 12 },
    p: { label: L('Triads in a named inversion (C/E)', 'משולשים בהיפוך נתון (C/E)'), levels: [2], target: 12 },
    mp: { label: L('Shells: 1-3-7 and 1-7-3', 'שלדים: 1-3-7 ו־1-7-3'), levels: [3], target: 10 },
    mf: { label: L('Rootless A and B (3-5-7-9, 7-9-3-5)', 'בלי שורש A ו־B (3-5-7-9, 7-9-3-5)'), levels: [4], target: 10 },
    f: { label: L('Drop 2 sevenths', 'ספטים בדרופ 2'), levels: [5], target: 8 },
    ff: { label: L('Upper structures over a tritone shell', 'מבנים עליונים מעל שלד טריטון'), levels: [6], target: 8 },
  },
};

/** Chord Change Race (guitar): strum each chord of a progression on its downbeat (mic onsets + chroma). */
GAME_TIERS.changerace = {
  game: 'changerace',
  source: () => 'instrument/guitar-tech',
  clear: 'timing',
  tiers: {
    pp: { label: L('Open chords, a bar each', 'אקורדים פתוחים, תיבה לכל אחד'), levels: [1], params: { bpm: 70, beats: 4 }, target: 85 },
    p: { label: L('Open chords and open sevenths', 'אקורדים פתוחים וספטים פתוחים'), levels: [2], params: { bpm: 80, beats: 4 }, target: 85 },
    mp: { label: L('Barre chords, major and minor', 'אקורדי ברה, מז׳ור ומינור'), levels: [3], params: { bpm: 80, beats: 4 }, target: 85 },
    mf: { label: L('Sevenths in any key (CAGED)', 'ספטים בכל סולם (CAGED)'), levels: [4], params: { bpm: 90, beats: 4 }, target: 85 },
    f: { label: L('Jazz sevenths through ii–V–I (drop 2 / drop 3)', 'ספטים של ג׳אז ב־ii–V–I (דרופ 2 / דרופ 3)'), levels: [5], params: { bpm: 100, beats: 4 }, target: 85 },
    ff: { label: L('Jazz changes, two beats a chord', 'מהלכי ג׳אז, שתי פעמות לאקורד'), levels: [6], params: { bpm: 110, beats: 2 }, target: 85 },
  },
};

/** Walk the Changes (bass): quarter-note lines over a chart, chord tones on 1 and 3 (mic / MIDI). */
GAME_TIERS.walkchanges = {
  game: 'walkchanges',
  source: () => 'instrument/bass-tech',
  clear: 'timing',
  tiers: {
    pp: { label: L('Blues: root on 1, fifth on 3', 'בלוז: שורש ב־1, קווינטה ב־3'), levels: [1], params: { bpm: 80 }, target: 85 },
    p: { label: L('Blues: chord tones on 1 and 3', 'בלוז: צלילי אקורד ב־1 וב־3'), levels: [2], params: { bpm: 90 }, target: 85 },
    mp: { label: L('ii–V–I: chord tones, an approach note on 4', 'ii–V–I: צלילי אקורד, צליל גישה ב־4'), levels: [3], params: { bpm: 100 }, target: 85 },
    mf: { label: L('Rhythm changes A: two chords a bar', 'ריתם צ׳יינג׳ס A: שני אקורדים בתיבה'), levels: [4], params: { bpm: 110 }, target: 85 },
    f: { label: L('Rhythm changes bridge, faster', 'הגשר של ריתם צ׳יינג׳ס, מהר יותר'), levels: [5], params: { bpm: 140 }, target: 85 },
    ff: { label: L('Giant Steps: key centers in thirds', 'ג׳איינט סטפס: מרכזים טונליים בטרצות'), levels: [6], params: { bpm: 160 }, target: 85 },
  },
};

/** Roots by Ear (bass): hear a progression (no bass), play its roots (mic / MIDI). */
GAME_TIERS.rootsear = {
  game: 'rootsear',
  source: () => 'cadences',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('I, IV, V', 'I, IV, V'), levels: [1], params: { bpm: 80 }, target: 85 },
    p: { label: L('Pop progressions: + ii and vi', 'מהלכי פופ: + ii ו־vi'), levels: [2], params: { bpm: 85 }, target: 85 },
    mp: { label: L('Minor keys, ♭VI and ♭VII', 'מינור, ♭VI ו־♭VII'), levels: [3], params: { bpm: 90 }, target: 85 },
    mf: { label: L('ii–V–I and V/V, with sevenths', 'ii–V–I ו־V/V, עם ספטים'), levels: [4], params: { bpm: 95 }, target: 85 },
    f: { label: L('Secondary dominants, borrowed chords, blues', 'דומיננטות משניות, אקורדים שאולים, בלוז'), levels: [5], params: { bpm: 100 }, target: 85 },
    ff: { label: L('Tritone subs, backdoor, ii–V chains', 'תחליפי טריטון, דלת אחורית, שרשראות ii–V'), levels: [6], params: { bpm: 110 }, target: 85 },
  },
};

/** Harmony Hold (voice): sing a named chord tone while the chord changes under it (cents, mic). */
GAME_TIERS.harmonyhold = {
  game: 'harmonyhold',
  source: () => 'singing',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Hold one note while the chord moves', 'מחזיקים צליל אחד והאקורד זז'), levels: [1], params: { cents: 50 }, target: 85 },
    p: { label: L('The root, 3rd or 5th of each triad', 'השורש, הטרצה או הקווינטה של כל משולש'), levels: [2], params: { cents: 40 }, target: 85 },
    mp: { label: L('3rds and 7ths of seventh chords', 'טרצות וספטימות של ספטאקורדים'), levels: [3], params: { cents: 35 }, target: 85 },
    mf: { label: L('Guide tones through ii–V–I', 'צלילים מנחים ב־ii–V–I'), levels: [4], params: { cents: 30 }, target: 85 },
    f: { label: L('Guide tones through ii–V chains, minor ii–V', 'צלילים מנחים בשרשראות ii–V, ii–V מינורי'), levels: [5], params: { cents: 25 }, target: 85 },
    ff: { label: L('Upper extensions: 9, ♯11, 13, ♭9', 'הרחבות עליונות: 9, ♯11, 13, ♭9'), levels: [6], params: { cents: 25 }, target: 85 },
  },
};

/** Sing the Interval Sprint (voice): a note sounds and an interval is named — sing the other note (mic). 90 s. */
GAME_TIERS.singinterval = {
  game: 'singinterval',
  source: () => 'singing',
  clear: 'rush',
  tiers: {
    pp: { label: L('Up: 3rds, 4th, 5th, octave', 'עולים: טרצות, קוורטה, קווינטה, אוקטבה'), levels: [1], params: { cents: 50 }, target: 8 },
    p: { label: L('Up: all twelve', 'עולים: כל השנים־עשר'), levels: [2], params: { cents: 50 }, target: 9 },
    mp: { label: L('Up and down', 'עולים ויורדים'), levels: [3], params: { cents: 40 }, target: 10 },
    mf: { label: L('6ths and 7ths both ways, closer', 'סקסטות וספטימות לשני הכיוונים, מדויק יותר'), levels: [4], params: { cents: 35 }, target: 10 },
    f: { label: L('Compound: 9ths and 10ths', 'מורכבים: נונות ודצימות'), levels: [5], params: { cents: 35 }, target: 10 },
    ff: { label: L('Chord tones of a named chord (the ♭7 of G7)', 'צלילי אקורד בשם (ה־♭7 של G7)'), levels: [6], params: { cents: 30 }, target: 10 },
  },
};

/** Kit Read Rush (drums): hear one bar, pick the written bar (Note Rush on drum notation). */
GAME_TIERS.kitread = {
  game: 'kitread',
  source: () => 'rhythm-reading',
  clear: 'rush',
  tiers: {
    pp: { label: L('Rock beat', 'ביט רוק'), levels: [1], target: 8 },
    p: { label: L('Kick variations', 'וריאציות בקיק'), levels: [2], target: 8 },
    mp: { label: L('Fills', 'מעברים'), levels: [3], target: 9 },
    mf: { label: L('Sixteenth hi-hats', 'היי־האט בשש־עשריות'), levels: [4], target: 9 },
    f: { label: L('Open hi-hat and ghost notes', 'היי־האט פתוח ותווי רפאים'), levels: [5], target: 10 },
    ff: { label: L('Odd meters, flams and drags, ride patterns', 'משקלים אי־זוגיים, פלאמים ודראגים, דפוסי רייד'), levels: [6], target: 10 },
  },
};

/** Name That Groove (drums): hear a groove, name its style — 10 rounds. */
GAME_TIERS.namegroove = {
  game: 'namegroove',
  source: () => 'rhythm',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Rock, pop, half-time', 'רוק, פופ, חצי־טמפו'), levels: [1], target: 80 },
    p: { label: L('+ funk, shuffle, disco', '+ פאנק, שאפל, דיסקו'), levels: [2], target: 80 },
    mp: { label: L('+ jazz swing, bossa nova, samba', '+ סווינג ג׳אז, בוסה נובה, סמבה'), levels: [3], target: 80 },
    mf: { label: L('+ reggae, Afro-Cuban 6/8, songo, maqsum', '+ רגאיי, אפרו־קובני 6/8, סונגו, מקסום'), levels: [4], target: 80 },
    f: { label: L('+ second line, Purdie shuffle, drum and bass, train beat', '+ סקנד ליין, שאפל פרדי, דראם אנד בייס, ביט רכבת'), levels: [5], target: 80 },
    ff: { label: L('Odd meter and prog: 7/8, 5/4, 9/8, look-alike decoys', 'משקל אי־זוגי ופרוג: 7/8, 5/4, 9/8, מסיחים דומים'), levels: [6], target: 80 },
  },
};

// ---------------------------------------------------------------- new games (AUDIT-GAMES §4.2, 2026-11-15)

/** Border Control (Ear, Jazz): a key move by ear — stamp the means and the new key (two stamps a case, 8 cases). */
GAME_TIERS.bordercontrol = {
  game: 'bordercontrol',
  source: () => 'cadences',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Pivot chord or direct', 'אקורד ציר או ישירות'), levels: [1], params: { cases: 8 }, target: 80 },
    p: { label: L('+ a ii–V of the new key', '+ ii–V של הסולם החדש'), levels: [2], params: { cases: 8 }, target: 80 },
    mp: { label: L('+ the common diminished', '+ המוקטן המשותף'), levels: [3], params: { cases: 8 }, target: 80 },
    mf: { label: L('+ a tritone sub into it', '+ תחליף טריטון לתוכו'), levels: [4], params: { cases: 8 }, target: 80 },
    f: { label: L('All five, distant keys', 'כל החמישה, סולמות רחוקים'), levels: [5], params: { cases: 8 }, target: 80 },
    ff: { label: L('A tune’s key centers', 'המרכזים הטונליים של שיר'), levels: [6], params: { cases: 8 }, target: 80 },
  },
};

/** Which Brother? (Jazz, Keys): Barry Harris's family of dominants — by ear (pp–mp), then on the keys (mf–ff). */
GAME_TIERS.whichbrother = {
  game: 'whichbrother',
  source: techIf((p) => p.hands === 2, 'chords'),
  clear: 'streak',
  tiers: {
    pp: { label: L('V7 or its tritone brother, into I', 'V7 או אח הטריטון שלו, אל I'), levels: [1], params: { cases: 8, run: 10 } },
    p: { label: L('All four brothers', 'כל ארבעת האחים'), levels: [2], params: { cases: 8, run: 10 } },
    mp: { label: L('The dim move: which brother is born?', 'מהלך הדים: איזה אח נולד?'), levels: [3], params: { cases: 8, run: 10 } },
    mf: { label: L('Play the brother a half step into I', 'לנגן את האח שנוחת חצי טון אל I'), levels: [4], params: { cases: 8, run: 10 } },
    f: { label: L('Play a named brother', 'לנגן אח בשמו'), levels: [5], params: { cases: 8, run: 10 } },
    ff: { label: L('Hear a brother, play it back', 'שומעים אח ומנגנים אותו'), levels: [6], params: { cases: 8, run: 10 } },
  },
};

/** Run Catcher (Voice): a run heard, then sung back in time; the tempo climbs 10 % per clean catch. */
GAME_TIERS.runcatcher = {
  game: 'runcatcher',
  source: () => 'agility',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('3-note turns', 'סיבובים של 3 צלילים'), levels: [1], target: 75 },
    p: { label: L('5-note runs and turns', 'ראנים וסיבובים של 5'), levels: [2], target: 75 },
    mp: { label: L('Pentatonic and blues runs', 'ראנים פנטטוניים ובלוז'), levels: [3], target: 75 },
    mf: { label: L('R&B melisma, gospel licks', 'מליסמות R&B, ליקים של גוספל'), levels: [4], target: 75 },
    f: { label: L('Bebop lines', 'קווי ביבופ'), levels: [5], target: 75 },
    ff: { label: L('All of them, up to 130 %', 'הכול, עד 130%'), levels: [6], target: 75 },
  },
};

/** Comp Caller (Keys, Guitar, Jazz): comp the called rhythm on the chart, switched on the bar. */
GAME_TIERS.compcaller = {
  game: 'compcaller',
  source: techIf(soundsChords, 'improv'),
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Charleston and reverse', 'צ׳רלסטון והפוך'), levels: [1], params: { bpm: 100 }, target: 75 },
    p: { label: L('+ Beat-3 Charleston', '+ צ׳רלסטון מ־3'), levels: [2], params: { bpm: 110 }, target: 75 },
    mp: { label: L('Basie, push-off, lead-in', 'בייסי, פוש־אוף, כניסה'), levels: [3], params: { bpm: 120 }, target: 75 },
    mf: { label: L('+ Red Garland', '+ רד גרלנד'), levels: [4], params: { bpm: 130 }, target: 75 },
    f: { label: L('Two-bar patterns, anticipations', 'תבניות דו־תיבתיות, הקדמות'), levels: [5], params: { bpm: 140 }, target: 75 },
    ff: { label: L('Everything, called at ♩160', 'הכול, ב־⁦♩160⁩'), levels: [6], params: { bpm: 160 }, target: 75 },
  },
};

/** Elevator (Keys, Guitar): Echols's floors on the 6th-diminished scales, from the tonic — build the voicing, then play it. */
GAME_TIERS.elevator = {
  game: 'elevator',
  source: techIf(soundsChords, 'chords'),
  clear: 'streak',
  tiers: {
    pp: { label: L('Floors 2–3 in the 6-dim scale', 'קומות ⁨2–3⁩ בסולם 6־דים'), levels: [1], params: { cases: 8, run: 10 } },
    p: { label: L('Up a floor: contrary motion', 'קומה למעלה: תנועה נגדית'), levels: [2], params: { cases: 8, run: 10 } },
    mp: { label: L('The minor 6-dim scale', 'סולם m6־דים'), levels: [3], params: { cases: 8, run: 10 } },
    mf: { label: L('The whole ride: floors 3–9', 'כל הנסיעה: קומות ⁨3–9⁩'), levels: [4], params: { cases: 8, run: 10 } },
    f: { label: L('Borrowing: 1–3 voices', 'שאילה: ⁨1–3⁩ קולות'), levels: [5], params: { cases: 8, run: 10 } },
    ff: { label: L('All four scales, floors to 9', 'כל ארבעת הסולמות, עד קומה 9'), levels: [6], params: { cases: 8, run: 10 } },
  },
};

// ---------------------------------------------------------------- AUDIT-GAMES §4.2 new games (#1–#5)

/** The instrument course's technique rating (the jazz / ear courses: the improvising rating). */
const playedSource = techIf((p) => !!p.keySession, 'improv');

/** Guide-Tone Runner: a 3rd or 7th on every change, in time — one miss ends the run (target = changes in a row). */
GAME_TIERS.guidetone = {
  game: 'guidetone',
  source: playedSource,
  clear: 'chain',
  tiers: {
    pp: { label: L('ii–V–I in one key', 'ii–V–I בסולם אחד'), levels: [1], params: { bpm: 80 }, target: 9 },
    p: { label: L('ii–V–I round the cycle of 4ths', 'ii–V–I במעגל הקוורטות'), levels: [2], params: { bpm: 88 }, target: 12 },
    mp: { label: L('Minor ii–V–i', 'ii–V–i מינורי'), levels: [3], params: { bpm: 88 }, target: 9 },
    mf: { label: L('Jazz blues', 'בלוז ג׳אז'), levels: [4], params: { bpm: 100 }, target: 20 },
    f: { label: L('Rhythm changes A: two chords a bar', 'ריתם צ׳יינג׳ס A: שני אקורדים בתיבה'), levels: [5], params: { bpm: 96 }, target: 16 },
    ff: { label: L('Standards’ A sections, faster', 'חלקי A של סטנדרטים, מהר יותר'), levels: [6], params: { bpm: 120 }, target: 16 },
  },
};

/** 5-4-3-2 Call: a number and a chord are called — play that Barry Harris phrase (rubato, then with the band). */
GAME_TIERS.call5432 = {
  game: 'call5432',
  source: playedSource,
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Major, rubato', 'מז׳ור, רובאטו'), levels: [1], target: 80 },
    p: { label: L('Dominant 7th, rubato', 'ספט דומיננטי, רובאטו'), levels: [2], target: 80 },
    mp: { label: L('Minor, rubato', 'מינור, רובאטו'), levels: [3], target: 80 },
    mf: { label: L('Mixed numbers and chords', 'מספרים ואקורדים מעורבים'), levels: [4], target: 80 },
    f: { label: L('Called on the V or the I of a ii–V–I', 'נקרא על ה־V או ה־I של ii–V–I'), levels: [5], params: { bpm: 92 }, target: 80 },
    ff: { label: L('In time with the band', 'בזמן עם הלהקה'), levels: [6], params: { bpm: 108 }, target: 80 },
  },
};

/** Enclosure Target: approach a chord tone with the named enclosure and land it on the beat. */
GAME_TIERS.enclosure = {
  game: 'enclosure',
  source: playedSource,
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Half step below into the root, rubato', 'חצי טון מתחת אל השורש, רובאטו'), levels: [1], target: 80 },
    p: { label: L('Half step above and below, on the beat', 'חצי טון מעל ומתחת, על הפעמה'), levels: [2], params: { bpm: 80 }, target: 80 },
    mp: { label: L('Scale step above, half step below', 'צעד בסולם מעל, חצי טון מתחת'), levels: [3], params: { bpm: 88 }, target: 80 },
    mf: { label: L('The 4-note bebop enclosure', 'כיתור ביבופ בארבעה צלילים'), levels: [4], params: { bpm: 92 }, target: 80 },
    f: { label: L('Delayed resolution', 'פתרון מושהה'), levels: [5], params: { bpm: 96 }, target: 80 },
    ff: { label: L('Through ii–V–I: the 3rds on beat 1', 'דרך ii–V–I: הטרצות בפעמה 1'), levels: [6], params: { bpm: 104 }, target: 80 },
  },
};

/** Changes Crossword: hear 4 bars, fill root / quality / bass; right parts lock, one fix pass (partial credit). */
GAME_TIERS.crossword = {
  game: 'crossword',
  source: () => 'cadences',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('I, IV, V and vi', 'I, IV, V ו־vi'), levels: [1], target: 80 },
    p: { label: L('ii–V with sevenths', 'ii–V עם ספטים'), levels: [2], target: 80 },
    mp: { label: L('Secondary dominants, the bass', 'דומיננטות משניות, הבס'), levels: [3], target: 80 },
    mf: { label: L('Borrowed chords', 'אקורדים שאולים'), levels: [4], target: 80 },
    f: { label: L('Tritone subs', 'תחליפי טריטון'), levels: [5], target: 80 },
    ff: { label: L('A standard’s A section, 8 bars', 'חלק A של סטנדרט, 8 תיבות'), levels: [6], target: 80 },
  },
};

/** Hold the Note: one note, many chords — which chords keep it and what it is over them; fast. */
GAME_TIERS.holdnote = {
  game: 'holdnote',
  source: () => 'cadences',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Which triad has the note', 'באיזה משולש יש את הצליל'), levels: [1], target: 85 },
    p: { label: L('Which 7th chord', 'באיזה ספטאקורד'), levels: [2], target: 85 },
    mp: { label: L('Its degree in the chord', 'הדרגה שלו באקורד'), levels: [3], target: 85 },
    mf: { label: L('Tensions: 9, 11, 13, ♭9, ♯11', 'טנשנים: 9, 11, 13, ♭9, ♯11'), levels: [4], target: 85 },
    f: { label: L('A 4-bar chain: which bar drops it', 'שרשרת 4 תיבות: באיזו תיבה הוא נעלם'), levels: [5], target: 85 },
    ff: { label: L('8 ways, no repeats (tap or play)', '8 דרכים, בלי חזרות (הקשה או נגינה)'), levels: [6], target: 85 },
  },
};

// ---------------------------------------------------------------- HARMONY-REHARM "still open" games (REHARM-AND-COLOR C.2, C.3)

/** Third Jump: chromatic mediants — jump to the chord a 3rd away that keeps the glowing note. ff is played (MIDI). */
GAME_TIERS.thirdjump = {
  game: 'thirdjump',
  source: () => 'cadences',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Major triads: the jump that keeps the note', 'משולשים מז׳וריים: הקפיצה ששומרת על הצליל'), levels: [1], target: 85 },
    p: { label: L('Major and minor triads', 'משולשים מז׳וריים ומינוריים'), levels: [2], target: 85 },
    mp: { label: L('+ the jump that keeps nothing', '+ הקפיצה שלא שומרת אף צליל'), levels: [3], target: 85 },
    mf: { label: L('By ear: where did it jump?', 'בשמיעה: לאן הוא קפץ?'), levels: [4], target: 85 },
    f: { label: L('The note’s degree in the new chord', 'הדרגה של הצליל באקורד החדש'), levels: [5], target: 85 },
    ff: { label: L('Play the jump (MIDI)', 'מנגנים את הקפיצה (MIDI)'), levels: [6], target: 85 },
  },
};

/** Dark Side: modal interchange by ear in time — tap the borrowed chord's moment, then name it. */
GAME_TIERS.darkside = {
  game: 'darkside',
  source: () => 'cadences',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Pop loops: iv or ♭VII', 'לופים של פופ: iv או ♭VII'), levels: [1], params: { bpm: 80 }, target: 80 },
    p: { label: L('+ ♭VI and ♭III', '+ ♭VI ו־♭III'), levels: [2], params: { bpm: 88 }, target: 80 },
    mp: { label: L('Jazz: ivm6, iiø7, ♭VImaj7, ♭VII7', 'ג׳אז: ivm6, iiø7, ♭VImaj7, ♭VII7'), levels: [3], params: { bpm: 92 }, target: 80 },
    mf: { label: L('Every borrowed 7th chord', 'כל ספטאקורד שאול'), levels: [4], params: { bpm: 100 }, target: 80 },
    f: { label: L('Two or three borrowed, named in the key', 'שניים או שלושה שאולים, בשמם בסולם'), levels: [5], params: { bpm: 100 }, target: 80 },
    ff: { label: L('+ borrowing in minor', '+ השאלה במינור'), levels: [6], params: { bpm: 108 }, target: 80 },
  },
};

// ---------------------------------------------------------------- triad pairs, deep (src/engine/whichPair.ts)

/** Which Pair?: a chord sounds, pick (or play, ff on MIDI) the triad pair that fits it. */
GAME_TIERS.whichpair = {
  game: 'whichpair',
  source: () => 'modes',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Three pairs: dorian, mixolydian, lydian', 'שלושה זוגות: דורי, מיקסולידי, לידי'), levels: [1], target: 80 },
    p: { label: L('Six pairs, every key', 'שישה זוגות, כל הסולמות'), levels: [2], target: 80 },
    mp: { label: L('+ melodic minor, half-diminished, harmonic minor', '+ מינור מלודי, חצי מוקטן, מינור הרמוני'), levels: [3], target: 80 },
    mf: { label: L('By ear: which color is the pair?', 'בשמיעה: איזה צבע הזוג?'), levels: [4], target: 80 },
    f: { label: L('The colors a pair adds', 'הצבעים שזוג מוסיף'), levels: [5], target: 80 },
    ff: { label: L('Play the pair (MIDI)', 'מנגנים את הזוג (MIDI)'), levels: [6], target: 80 },
  },
};

// ---------------------------------------------------------------- negative harmony (src/engine/mirrorGame.ts)

/** Mirror: tap the mirror of a note, chord or cadence around the key's axis, against a shrinking clock. */
GAME_TIERS.mirror = {
  game: 'mirror',
  source: () => 'theory',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Notes of the scale: C, G, F', 'צלילי הסולם: C, G, F'), levels: [1], target: 80 },
    p: { label: L('Every note, eight keys', 'כל הצלילים, שמונה סולמות'), levels: [2], target: 80 },
    mp: { label: L('Triads', 'משולשים'), levels: [3], target: 80 },
    mf: { label: L('Seventh chords', 'ספטאקורדים'), levels: [4], target: 80 },
    f: { label: L('Whole cadences', 'קדנצות שלמות'), levels: [5], target: 80 },
    ff: { label: L('All of it, mixed and faster', 'הכל, מעורב ומהר יותר'), levels: [6], target: 80 },
  },
};

// ---------------------------------------------------------------- Symmetry unit (src/engine/tonnetz.ts)

/** Tonnetz: walk the triad grid with P, L, R to the target in the fewest moves (a round is right at par). */
GAME_TIERS.tonnetz = {
  game: 'tonnetz',
  source: () => 'chords',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('One move: P, L or R', 'מהלך אחד (P / L / R)'), levels: [1], target: 65 },
    p: { label: L('Two moves', 'שני מהלכים'), levels: [2], target: 65 },
    mp: { label: L('Three moves: mediants and beyond', 'שלושה מהלכים: מדיאנטות והלאה'), levels: [3], target: 65 },
    mf: { label: L('By ear: one or two moves', 'בשמיעה: מהלך אחד או שניים'), levels: [4], target: 65 },
    f: { label: L('By ear: two or three moves', 'בשמיעה: שניים או שלושה מהלכים'), levels: [5], target: 65 },
    ff: { label: L('By ear: three or four moves', 'בשמיעה: שלושה או ארבעה מהלכים'), levels: [6], target: 65 },
  },
};

// ---------------------------------------------------------------- AUDIT-7 hole #14: a beginner game per instrument
// (src/engine/beginnerRun.ts). Laps against the click, measured by MIDI or the microphone only; a run at ≥ 80 % of its
// targets clears the tier. They start at pp (the beginner band) and climb to ff.

/** Staff Runner (keys): read the note at the now-cue, play it on its beat. */
GAME_TIERS.staffrunner = {
  game: 'staffrunner',
  source: techIf((p) => p.hands === 2, 'notes'),
  clear: 'accuracy',
  tiers: {
    pp: { label: L('C, G and F positions, treble clef, half notes', 'פוזיציות C, G ו־F, מפתח סול, חצאים'), levels: [1], params: { bpm: 60 }, target: 80 },
    p: { label: L('The same in the bass clef', 'אותו דבר במפתח פה'), levels: [2], params: { bpm: 60 }, target: 80 },
    mp: { label: L('Both clefs, steps and skips, quarters, + D and B♭', 'שני המפתחות, צעדים ודילוגים, רבעים, + D ו־B♭'), levels: [3], params: { bpm: 66 }, target: 80 },
    mf: { label: L('Up to three sharps or flats, leaps to a 5th', 'עד שלושה דיאזים או במולים, קפיצות עד קווינטה'), levels: [4], params: { bpm: 72 }, target: 80 },
    f: { label: L('All 12 keys, leaps to the octave', 'כל 12 הסולמות, קפיצות עד אוקטבה'), levels: [5], params: { bpm: 80 }, target: 80 },
    ff: { label: L('All 12 keys with eighth notes, faster', 'כל 12 הסולמות עם שמיניות, מהר יותר'), levels: [6], params: { bpm: 88 }, target: 80 },
  },
};

/** Root Catcher (bass): each chord's root on its first beat. */
GAME_TIERS.rootcatch = {
  game: 'rootcatch',
  source: () => 'instrument/bass-tech',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('I, IV, V in E, A and D', 'I, IV, V ב־E, A ו־D'), levels: [1], params: { bpm: 70 }, target: 80 },
    p: { label: L('+ vi, in five keys', '+ vi, בחמישה סולמות'), levels: [2], params: { bpm: 76 }, target: 80 },
    mp: { label: L('Minor keys: i, iv, v, ♭VI, ♭VII', 'סולמות מינוריים: i, iv, v, ♭VI, ♭VII'), levels: [3], params: { bpm: 80 }, target: 80 },
    mf: { label: L('The 8-bar blues', 'בלוז של 8 תיבות'), levels: [4], params: { bpm: 88 }, target: 80 },
    f: { label: L('ii–V–I, two chords a bar, all 12 keys', 'ii–V–I, שני אקורדים בתיבה, כל 12 הסולמות'), levels: [5], params: { bpm: 92 }, target: 80 },
    ff: { label: L('Roman numerals only, all 12 keys', 'רק ספרות רומיות, כל 12 הסולמות'), levels: [6], params: { bpm: 100 }, target: 80 },
  },
};

/** Strum Changes (guitar): strum the new chord on its first beat. */
GAME_TIERS.strumchange = {
  game: 'strumchange',
  source: () => 'instrument/guitar-tech',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Open-chord pairs: E–A, A–D, Em–Am', 'זוגות של אקורדים פתוחים: E–A, A–D, Em–Am'), levels: [1], params: { bpm: 60 }, target: 80 },
    p: { label: L('More pairs: G–C, D–G, C–Am, G–Em', 'עוד זוגות: G–C, D–G, C–Am, G–Em'), levels: [2], params: { bpm: 66 }, target: 80 },
    mp: { label: L('Four-chord songs in open keys', 'שירים של ארבעה אקורדים בסולמות פתוחים'), levels: [3], params: { bpm: 72 }, target: 80 },
    mf: { label: L('Two changes a bar', 'שתי החלפות בתיבה'), levels: [4], params: { bpm: 72 }, target: 80 },
    f: { label: L('Barre chords: I–IV–I–V in all 12 keys', 'אקורדי ברה: I–IV–I–V בכל 12 הסולמות'), levels: [5], params: { bpm: 76 }, target: 80 },
    ff: { label: L('7th chords: I–vi–ii–V, two a bar, 12 keys', 'ספטאקורדים: I–vi–ii–V, שניים בתיבה, 12 סולמות'), levels: [6], params: { bpm: 84 }, target: 80 },
  },
};

/** Rebound Ball (drums): even strokes against the click. */
GAME_TIERS.rebound = {
  game: 'rebound',
  source: () => 'instrument/drum-tech',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Quarter notes, one hand', 'רבעים, יד אחת'), levels: [1], params: { bpm: 70 }, target: 80 },
    p: { label: L('Eighth notes, alternating', 'שמיניות, ידיים לסירוגין'), levels: [2], params: { bpm: 70 }, target: 80 },
    mp: { label: L('Eighths with an accent on every beat', 'שמיניות עם הטעמה בכל פעמה'), levels: [3], params: { bpm: 76 }, target: 80 },
    mf: { label: L('Doubles: RRLL, both strokes alike', 'כפולות: RRLL, שתי המכות שוות'), levels: [4], params: { bpm: 80 }, target: 80 },
    f: { label: L('Sixteenth notes, alternating', 'שש־עשריות, לסירוגין'), levels: [5], params: { bpm: 72 }, target: 80 },
    ff: { label: L('A swell: soft to loud to soft', 'קרשנדו ודימינואנדו: חלש, חזק, חלש'), levels: [6], params: { bpm: 84 }, target: 80 },
  },
};

/** Sing Your Line (SPEC-SING-YOUR-LINE): a ladder game, levels 0–8 × stages; the tiers give only the XP factor. */
GAME_TIERS.singline = {
  game: 'singline',
  source: () => 'improv',
  clear: 'accuracy',
  ladder: { levels: 9, stages: ['a', 'b', 'c', 'd'] },
  tiers: {
    pp: { label: L('Level 0: 3 notes over a drone', 'רמה 0: 3 צלילים מעל צליל ממושך'), levels: [0], target: 80 },
    p: { label: L('Levels 1–2: one chord', 'רמות ⁨1–2⁩: אקורד אחד'), levels: [1, 2], target: 80 },
    mp: { label: L('Level 3: ii–V–I', 'רמה 3: ii–V–I'), levels: [3], target: 80 },
    mf: { label: L('Levels 4–5: approach notes, swing', 'רמות ⁨4–5⁩: צלילי גישה, סווינג'), levels: [4, 5], target: 80 },
    f: { label: L('Levels 6–7: the blues', 'רמות ⁨6–7⁩: בלוז'), levels: [6, 7], target: 80 },
    ff: { label: L('Level 8: a standard’s changes', 'רמה 8: הרמוניה של סטנדרט'), levels: [8], target: 80 },
  },
};

/** Sing It Back (voice): a phrase played, then sung back in time in the next bar. */
GAME_TIERS.singback = {
  game: 'singback',
  source: () => 'singing',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Two notes: match the pitch', 'שני צלילים: להתאים את הגובה'), levels: [1], params: { bpm: 66 }, target: 80 },
    p: { label: L('Three notes by step: do re mi', 'שלושה צלילים בצעדים: דו רה מי'), levels: [2], params: { bpm: 70 }, target: 80 },
    mp: { label: L('Three notes with skips: 1 3 5', 'שלושה צלילים עם דילוגים: 1 3 5'), levels: [3], params: { bpm: 72 }, target: 80 },
    mf: { label: L('Four notes, steps and skips', 'ארבעה צלילים, צעדים ודילוגים'), levels: [4], params: { bpm: 76 }, target: 80 },
    f: { label: L('Four notes in minor, all 12 keys', 'ארבעה צלילים במינור, כל 12 הסולמות'), levels: [5], params: { bpm: 80 }, target: 80 },
    ff: { label: L('Five notes with eighths, to the octave', 'חמישה צלילים עם שמיניות, עד האוקטבה'), levels: [6], params: { bpm: 88 }, target: 80 },
  },
};

/** Euclid (owner 2026-11-19): Euclidean rhythms on a circle — set the onsets by ear, then tap them back in time. */
GAME_TIERS.euclid = {
  game: 'euclid',
  source: () => 'rhythm-dictation',
  clear: 'accuracy',
  tiers: {
    pp: { label: L('Small circles: 4, 5 and 8 pulses', 'עד 8 משבצות במעגל'), levels: [1], params: { ppm: 220 }, target: 80 },
    p: { label: L('+ spread k hits evenly; 7 and 9', '+ לפזר k מכות באופן שווה; 7 ו־9'), levels: [2], params: { ppm: 240 }, target: 80 },
    mp: { label: L('Circles of 9 and 12', 'מעגלים של 9 ו־12'), levels: [3], params: { ppm: 260 }, target: 80 },
    mf: { label: L('Rotations: the start moves', 'רוטציות: נקודת ההתחלה זזה'), levels: [4], params: { ppm: 260 }, target: 80 },
    f: { label: L('Circles of 16, rotated', 'מעגלים של 16, עם רוטציות'), levels: [5], params: { ppm: 300 }, target: 80 },
    ff: { label: L('Tap it back in time', 'מקישים בחזרה בזמן'), levels: [6], params: { ppm: 240 }, target: 80 },
  },
};

/** Games whose on-screen (touch) input is practice only: it never clears a tier. */
export const MEASURED_ONLY = new Set(['singline', 'bhtime', 'riffecho', 'playback', 'voicingsprint', 'changerace', 'walkchanges', 'rootsear', 'harmonyhold', 'singinterval', 'whichbrother', 'compcaller', 'staffrunner', 'rootcatch', 'strumchange', 'rebound', 'singback']);

// Social sets (duel, ghost, rooms, daily): the tier picks the items (engine/tournament.ts tournamentItem).
const SOCIAL_LABEL: Record<DynName, Bi> = {
  pp: L('Triads, 3rds and 5ths, degrees 1 3 5', 'משולשים, טרצות וקווינטות, דרגות 1 3 5'),
  p: L('All intervals, all degrees', 'כל המרווחים, כל הדרגות'),
  mp: L('Sevenths, down intervals, modes', 'ספטים, מרווחים יורדים, מודוסים'),
  mf: L('Harmonic intervals, chromatic degrees', 'מרווחים הרמוניים, דרגות כרומטיות'),
  f: L('Extensions, compound intervals', 'הרחבות, מרווחים מורכבים'),
  ff: L('Altered chords, jazz changes', 'אקורדים אלטרד, מהלכי ג׳אז'),
};
const socialSpec = (game: string): GameTierSpec => ({
  game,
  source: () => 'intervals',
  clear: 'social',
  tiers: Object.fromEntries(DYN_NAMES.map((t) => [t, { label: SOCIAL_LABEL[t] }])) as Record<DynName, TierDef>,
});
GAME_TIERS.ghost = socialSpec('ghost');
GAME_TIERS.duel = socialSpec('duel');
GAME_TIERS.daily = socialSpec('daily');
GAME_TIERS.online = socialSpec('online');

/** The tier spec of a game id (Highway etc. by route id; melody-puzzle and tune-up aliases too). */
export function tierSpec(game: string): GameTierSpec | null {
  const g = game === 'melody-puzzle' ? 'melodypuzzle' : game === 'tune-up' ? 'tuneup' : game === 'name-tune' ? 'nametune' : game === 'pitch-memory' ? 'pitchmemory' : game;
  return GAME_TIERS[g] ?? null;
}
export const tierDef = (game: string, t: DynName): TierDef | null => tierSpec(game)?.tiers[t] ?? null;

// ---------------------------------------------------------------- state

export interface GameTierState {
  /** Highest tier cleared (null = none yet). */
  cleared: DynName | null;
  /** Last runs per tier: 1 = met the rule, 0 = not (newest last, at most 3). */
  recent: Partial<Record<DynName, (0 | 1)[]>>;
  /** Best score per tier. */
  best: Partial<Record<DynName, number>>;
  runs: number;
  at?: string;
  /** Tiers made of parts (TierDef.distinctParts): the parts with a passing run, per tier. */
  parts?: Partial<Record<DynName, string[]>>;
  /** A ladder game's own levels and stages (GameTierSpec.ladder): the same record, not a second store. */
  ladder?: LadderState;
}

// ---------------------------------------------------------------- own ladders (SPEC-SING-YOUR-LINE Q2)

export type LadderStage = 'a' | 'b' | 'c' | 'd';
export const LADDER_STAGES: LadderStage[] = ['a', 'b', 'c', 'd'];
/** A rung of a ladder: "3b" = level 3, stage b. */
export const rungId = (level: number, stage: LadderStage): string => `${level}${stage}`;
export interface LadderState {
  /** Rungs cleared ("0a", "0b" …). A cleared rung stays cleared (no demotion). */
  cleared: string[];
  /** Last runs per rung: 1 = met the rule (newest last, at most 3). */
  recent: Record<string, (0 | 1)[]>;
  /** Best line (notes) per rung. */
  best: Record<string, number>;
}
export const EMPTY_LADDER: LadderState = { cleared: [], recent: {}, best: {} };
/** The XP factor's tier of a ladder level: tierAt(L × 5 / 8) — L0 = pp (1.0) … L8 = ff (1.5), the span of pp–ff. */
export const ladderTier = (level: number, levels = 9): DynName => tierAt((Math.max(0, Math.min(levels - 1, level)) * 5) / (levels - 1));
/** Highest level whose last main stage (c) is cleared, −1 none. */
export function ladderTop(st: LadderState | undefined, levels = 9): number {
  let top = -1;
  for (let l = 0; l < levels; l++) if (st?.cleared.includes(rungId(l, 'c'))) top = l;
  return top;
}
/** Record a run on a rung: cleared when 2 of its last 3 runs met the rule; clearing c clears the level. */
export function ladderAfterRun(st: LadderState | undefined, level: number, stage: LadderStage, pass: boolean, line: number): { state: LadderState; newlyCleared: string | null } {
  const cur = st ?? EMPTY_LADDER;
  const id = rungId(level, stage);
  const recent = [...(cur.recent[id] ?? []), pass ? 1 : 0].slice(-3) as (0 | 1)[];
  const clears = !cur.cleared.includes(id) && recent.reduce<number>((a, b) => a + b, 0) >= 2;
  return {
    state: { cleared: clears ? [...cur.cleared, id] : cur.cleared, recent: { ...cur.recent, [id]: recent }, best: { ...cur.best, [id]: Math.max(cur.best[id] ?? 0, line) } },
    newlyCleared: clears ? id : null,
  };
}
/**
 * Which rungs are open (§4.3): a level is reached when the level below cleared c (or it is at or below the start level);
 * inside a level, a opens with the level, b after a, c after b, d after c (and a non-bleeding route, checked at run time).
 * One level above the reached one may be picked (§10.2).
 */
export function ladderOpen(st: LadderState | undefined, start: number, levels = 9): { level: number; stage: LadderStage; max: number } {
  const reached = Math.min(levels - 1, Math.max(start, ladderTop(st, levels) + 1));
  const has = (s: LadderStage) => st?.cleared.includes(rungId(reached, s));
  const stage: LadderStage = !has('a') ? 'a' : !has('b') ? 'b' : !has('c') ? 'c' : 'd';
  return { level: reached, stage, max: Math.min(levels - 1, reached + 1) };
}
/** May this rung be played now? (any level up to max; inside a level only the stages its clears opened). */
export function rungOpen(st: LadderState | undefined, start: number, level: number, stage: LadderStage, levels = 9): boolean {
  const o = ladderOpen(st, start, levels);
  if (level > o.max || level < 0) return false;
  if (stage === 'a') return true;
  const prev = LADDER_STAGES[LADDER_STAGES.indexOf(stage) - 1];
  return !!st?.cleared.includes(rungId(level, prev)) || (level < o.level && stage !== 'd');
}
export function mergeLadder(a: LadderState | undefined, b: LadderState | undefined): LadderState | undefined {
  if (!a) return b;
  if (!b) return a;
  const best = { ...a.best };
  for (const [k, v] of Object.entries(b.best)) best[k] = Math.max(best[k] ?? 0, v);
  const recent = { ...a.recent };
  for (const [k, v] of Object.entries(b.recent)) if ((v?.length ?? 0) > (recent[k]?.length ?? 0)) recent[k] = v;
  return { cleared: [...new Set([...a.cleared, ...b.cleared])], recent, best };
}
export type GameTiers = Record<string, GameTierState>;
const EMPTY: GameTierState = { cleared: null, recent: {}, best: {}, runs: 0 };

/** Key of a game's tier state (aliases folded). */
export const tierKey = (game: string) => tierSpec(game)?.game ?? game;

/**
 * Record a run at a tier. Returns the new state and the tier this run cleared (null if none): a tier is cleared when
 * 2 of its last 3 runs met the rule — and, for a tier made of parts (`needParts`), when passing runs came from that
 * many different parts. A cleared tier never goes back.
 */
export function afterRun(s: GameTierState | undefined, tier: DynName, pass: boolean, score: number, at?: string, opts: { part?: string; needParts?: number } = {}): { state: GameTierState; newlyCleared: DynName | null } {
  const cur = s ?? EMPTY;
  const recent = [...(cur.recent[tier] ?? []), pass ? 1 : 0].slice(-3) as (0 | 1)[];
  const passes = recent.reduce<number>((a, b) => a + b, 0);
  const already = cur.cleared !== null && tierIndex(cur.cleared) >= tierIndex(tier);
  const had = cur.parts?.[tier] ?? [];
  const partsNow = pass && opts.part && !had.includes(opts.part) ? [...had, opts.part] : had;
  const clears = !already && passes >= 2 && partsNow.length >= (opts.needParts ?? 0);
  const state: GameTierState = {
    cleared: clears ? tier : cur.cleared,
    recent: { ...cur.recent, [tier]: recent },
    best: { ...cur.best, [tier]: Math.max(cur.best[tier] ?? 0, score) },
    runs: cur.runs + 1,
    ...(at ? { at } : {}),
    ...(partsNow.length || cur.parts ? { parts: { ...(cur.parts ?? {}), ...(partsNow.length ? { [tier]: partsNow } : {}) } } : {}),
  };
  return { state, newlyCleared: clears ? tier : null };
}

/** Merge two devices' tier states (sync): the higher cleared tier, the longer history, the better bests. */
export function mergeGameTiers(a: GameTiers | undefined, b: GameTiers | undefined): GameTiers | undefined {
  if (!a) return b;
  if (!b) return a;
  const out: GameTiers = { ...a };
  for (const [k, y] of Object.entries(b)) {
    const x = out[k];
    if (!x) {
      out[k] = y;
      continue;
    }
    const cleared = x.cleared && y.cleared ? (tierIndex(x.cleared) >= tierIndex(y.cleared) ? x.cleared : y.cleared) : (x.cleared ?? y.cleared);
    const best: GameTierState['best'] = { ...x.best };
    for (const [t, v] of Object.entries(y.best) as [DynName, number][]) best[t] = Math.max(best[t] ?? 0, v);
    const parts: GameTierState['parts'] = { ...(x.parts ?? {}) };
    for (const [t, v] of Object.entries(y.parts ?? {}) as [DynName, string[]][]) parts[t] = [...new Set([...(parts[t] ?? []), ...v])];
    const ladder = mergeLadder(x.ladder, y.ladder);
    out[k] = { cleared, recent: x.runs >= y.runs ? x.recent : y.recent, best, runs: Math.max(x.runs, y.runs), at: (x.at ?? '') > (y.at ?? '') ? x.at : y.at, ...(Object.keys(parts).length ? { parts } : {}), ...(ladder ? { ladder } : {}) };
  }
  return out;
}

// ---------------------------------------------------------------- which tier opens

export interface TierInfo {
  game: string;
  /** The tier the game opens at. */
  open: DynName;
  /** Highest cleared tier. */
  cleared: DynName | null;
  /** Highest tier the player may pick (open + 1). */
  max: DynName;
  /** The tier the rating alone gives (before the cleared floor). */
  rated: DynName | null;
  provisional: boolean;
  /** Advanced games: tiers below this one are shown as "opens at …". */
  minTier?: DynName;
  /** A path step asked for this tier (opens there, still capped at max + steps never lock). */
  forced?: DynName;
}

/** The rating behind a game for this player, and whether it is provisional. */
export function tierRating(game: string, ratings: Ratings, course: CourseId, courses?: CourseId[]): { r: number | null; provisional: boolean } {
  const spec = tierSpec(game);
  const key = spec?.source(course);
  const own = key ? ratings[key] : undefined;
  if (own && own.n >= PROVISIONAL_UNTIL) return { r: own.r, provisional: false };
  if (own && own.n > 0) return { r: own.r, provisional: true };
  const c = courseRating(course, ratings, courses);
  return { r: c, provisional: true };
}

/** Which tier a game opens at, and how far up the player may pick. A game never played opens at its first stage (owner 2026-12-24: the
 *  course rating knows the skill, not this game's rules); how far up he may pick follows the rating, as before. */
export function tierInfo(game: string, ratings: Ratings, state: GameTierState | undefined, course: CourseId, courses?: CourseId[]): TierInfo {
  const spec = tierSpec(game);
  const { r, provisional } = tierRating(game, ratings, course, courses);
  let i = r === null ? 0 : tierIndex(tierOfRating(r));
  if (provisional) i = Math.max(0, i - 1);
  const c = state?.cleared ? tierIndex(state.cleared) : -1;
  let open = Math.min(DYN_NAMES.length - 1, Math.max(i, c + 1));
  if (spec?.minTier) open = Math.max(open, tierIndex(spec.minTier));
  const max = tierAt(open + 1);
  if (!state?.runs && c < 0) open = spec?.minTier ? tierIndex(spec.minTier) : 0;
  return { game: spec?.game ?? game, open: DYN_NAMES[open], cleared: state?.cleared ?? null, max, rated: r === null ? null : tierOfRating(r), provisional, ...(spec?.minTier ? { minTier: spec.minTier } : {}) };
}

/** May the player pick tier t now? (any tier from the advanced minimum up to open + 1; a forced tier always). */
export function tierAllowed(info: TierInfo, t: DynName): boolean {
  if (info.forced === t) return true;
  const i = tierIndex(t);
  if (info.minTier && i < tierIndex(info.minTier)) return false;
  return i <= tierIndex(info.max);
}

/** Why a tier is locked (one line), or null. */
export function lockReason(info: TierInfo, t: DynName, lang: 'en' | 'he'): string | null {
  if (tierAllowed(info, t)) return null;
  const i = tierIndex(t);
  if (info.minTier && i < tierIndex(info.minTier)) return lang === 'he' ? `נפתח בשלב ${tierIndex(info.minTier) + 1}` : `opens at Stage ${tierIndex(info.minTier) + 1}`;
  const need = tierAt(i - 2);
  return lang === 'he' ? `קודם לעבור את שלב ${tierIndex(need) + 1}` : `clear Stage ${tierIndex(need) + 1} first`;
}

/** The tier a game should start at: the forced one (path step) else the open one. */
export const startTier = (info: TierInfo): DynName => info.forced ?? info.open;

/** What the game card shows: "mf · next f" and a thin bar (never full below ff). */
export function tierCard(info: TierInfo, state: GameTierState | undefined): { tier: DynName; next: DynName | null; into: number; isNew: boolean } {
  const t = info.open;
  const i = tierIndex(t);
  const next = i < DYN_NAMES.length - 1 ? DYN_NAMES[i + 1] : null;
  const passes = (state?.recent[t] ?? []).reduce<number>((a, b) => a + b, 0);
  const cleared = state?.cleared ? tierIndex(state.cleared) >= i : false;
  const into = !next ? (cleared ? 1 : Math.min(0.95, passes / 2)) : Math.min(0.95, passes / 2);
  return { tier: t, next, into, isNew: !state || state.runs === 0 };
}

// ---------------------------------------------------------------- the clear rule

const num = (d: Record<string, unknown>, k: string): number | null => (typeof d[k] === 'number' && Number.isFinite(d[k]) ? (d[k] as number) : null);

/** Accuracy 0..1 of a run as the tier rules read it (right / (right + wrong), else the score as a percentage). */
function runAccuracy(score: number, d: Record<string, unknown>): number {
  const right = num(d, 'right');
  const wrong = num(d, 'wrong');
  if (right !== null && wrong !== null) return right / Math.max(1, right + wrong);
  const acc = num(d, 'accuracy');
  if (acc !== null) return acc > 1 ? acc / 100 : acc;
  const max = num(d, 'max');
  if (max) return Math.max(0, Math.min(1, score / max));
  return Math.max(0, Math.min(1, score / 100));
}

/** Did this run meet the game's rule for its tier? */
export function clearsRun(game: string, tier: DynName, score: number, detail: unknown): boolean {
  const spec = tierSpec(game);
  if (!spec) return false;
  const def = spec.tiers[tier];
  const d = (detail && typeof detail === 'object' ? detail : {}) as Record<string, unknown>;
  const target = def.target ?? 0;
  if (d.input === 'touch' && MEASURED_ONLY.has(spec.game)) return false;
  // SPEC-SING-YOUR-LINE §3.3 / §4.3: a run ended by retries is not counted; stage c clears only at the target tempo
  if (d.uncounted === true || d.atTarget === false) return false;
  // Third Jump ff is the played tier: on-screen taps there are practice.
  if (game === 'thirdjump' && tier === 'ff' && d.input !== 'midi') return false;
  // Which Pair? ff is the played tier too.
  if (game === 'whichpair' && tier === 'ff' && d.input !== 'midi') return false;
  switch (spec.clear) {
    case 'rush': {
      const right = num(d, 'right') ?? 0;
      const n = def.rungs?.length ?? 1;
      const top = num(d, 'level') ?? n;
      return right >= target && runAccuracy(score, d) >= 0.85 && (!def.rungs || top >= n);
    }
    case 'streak': {
      const cases = typeof def.params?.cases === 'number' ? def.params.cases : 3 * (def.rungs?.length ?? 1);
      return (num(d, 'right') ?? 0) >= cases;
    }
    case 'timing': {
      // on-screen taps of a played-instrument game are practice (measured input only)
      if (d.input === 'touch' && (game === 'bhtime' || game === 'riffecho' || (game === 'highway' && d.mode === 'kit'))) return false;
      // a slower practice tempo (Highway 60 / 80 %) is practice; the tier is cleared at its own tempo
      if ((num(d, 'tempoPct') ?? 100) < 100) return false;
      // a build-up layer (kick only, + snare, + hi-hat) is practice; the tier is cleared on the whole song
      if (num(d, 'layer') !== undefined && (num(d, 'layer') ?? 0) < (num(d, 'layers') ?? 0)) return false;
      const acc = num(d, 'accuracy') ?? score;
      return acc >= (target || 90);
    }
    case 'accuracy': {
      if (game === 'tuneup' || game === 'tune-up') {
        const mean = num(d, 'meanCents');
        return mean !== null && mean <= 7.5 - (tierIndex(tier) >= 4 ? 2 : 0);
      }
      if (game === 'peakhunter') {
        const oct = num(d, 'meanOctaves');
        // ff (0.75) also asks the amount: 7 of 10 right
        const amt = num(d, 'amount');
        return oct !== null && 1 - oct >= target / 100 && (amt === null || amt >= 0.7);
      }
      return runAccuracy(score, d) >= target / 100;
    }
    case 'flight':
      return d.input !== 'touch' && (num(d, 'gates') ?? 0) >= target;
    case 'chain':
      return (num(d, 'best') ?? num(d, 'length') ?? 0) >= target;
    case 'window': {
      const cents = num(d, 'cents');
      const w = Number(def.params?.cents ?? 50);
      return cents !== null && Math.abs(cents) <= w;
    }
    case 'social':
      return runAccuracy(score, d) >= 0.8;
  }
}

// ---------------------------------------------------------------- XP

/** XP of one finished game at a tier. */
export function gameXp(game: string, tier: DynName, score: number, detail: unknown): number {
  const d = (detail && typeof detail === 'object' ? detail : {}) as Record<string, unknown>;
  const right = num(d, 'right');
  const chain = num(d, 'best');
  const spec = tierSpec(game);
  let base: number;
  if (right !== null) base = right;
  else if (spec?.clear === 'chain' && chain !== null) base = chain * 2;
  else if (spec?.clear === 'window') base = 5;
  else base = Math.round(runAccuracy(score, d) * 10);
  return Math.max(0, Math.min(GAME_XP_MAX, Math.round(base * tierFactor(tier))));
}


// ---------------------------------------------------------------- badges and path

/** Games whose tiers count for a course's tier badges. */
export function tiersCleared(tiers: GameTiers | undefined, games: string[], at: DynName): number {
  const want = tierIndex(at);
  return games.filter((g) => {
    const c = tiers?.[tierKey(g)]?.cleared;
    return !!c && tierIndex(c) >= want;
  }).length;
}

/** Highest tier cleared in any game. */
export function topCleared(tiers: GameTiers | undefined): DynName | null {
  let best = -1;
  for (const s of Object.values(tiers ?? {})) if (s.cleared) best = Math.max(best, tierIndex(s.cleared));
  return best < 0 ? null : DYN_NAMES[best];
}

/** The tier a path game step asks for: the band of the step's difficulty. */
export const stepTier = (difficulty: number): DynName => tierOfRating(difficulty);

/** Stars of a path game step: 3 when the run met the rule at (or above) the step's tier, else by accuracy, at most 2. */
export function tierStepStars(stepT: DynName, runTier: DynName | null, pass: boolean, acc: number): number {
  if (runTier && pass && tierIndex(runTier) >= tierIndex(stepT)) return 3;
  const s = acc >= 0.8 ? 2 : acc >= 0.6 ? 1 : 0;
  return Math.min(2, s);
}

/** The step index of a tier's rungs for rated difficulty (Rush: the rung the run reached). */
export function runDifficulty(game: string, tier: DynName, detail: Record<string, unknown>): number {
  const def = tierDef(game, tier);
  const n = def?.rungs?.length ?? def?.levels?.length ?? 1;
  const lvl = Number(detail.level);
  const i = def?.rungs && Number.isFinite(lvl) ? lvl - 1 : Math.floor((n - 1) / 2);
  return tierDifficulty(tier, i, n);
}

// ---------------------------------------------------------------- social: tier in the seed

/**
 * Duels, rooms and ghosts carry the tier in their 32-bit seed (no schema change): the top byte is 0xE1…0xE5 for
 * p … ff; any other seed is pp (every seed from before tiers). A pp seed never has such a top byte.
 */
const TIER_MARK = 0xe0;
export function tierSeed(base: number, t: DynName): number {
  const i = tierIndex(t);
  const low = (base >>> 0) & 0xffffff;
  if (i <= 0) {
    const s = base >>> 0;
    const top = s >>> 24;
    return top > TIER_MARK && top <= TIER_MARK + 5 ? (s ^ 0x40000000) >>> 0 : s;
  }
  return ((TIER_MARK + i) * 0x1000000 + low) >>> 0;
}
export function seedTier(seed: number): DynName {
  if (!(seed >= 0 && seed < 2 ** 32)) return 'pp';
  const top = Math.floor(seed / 0x1000000);
  return top > TIER_MARK && top <= TIER_MARK + 5 ? DYN_NAMES[top - TIER_MARK] : 'pp';
}

/** Daily challenge bands (owner 2026-11-10): soft = pp–p, mid = mp–mf, loud = f–ff. */
export type DailyBand = 'soft' | 'mid' | 'loud';
export const DAILY_BANDS: DailyBand[] = ['soft', 'mid', 'loud'];
export const bandOfTier = (t: DynName): DailyBand => (tierIndex(t) <= 1 ? 'soft' : tierIndex(t) <= 3 ? 'mid' : 'loud');
/** The two tiers of a band (rounds alternate between them). */
export const bandTiers = (b: DailyBand): [DynName, DynName] => (b === 'soft' ? ['pp', 'p'] : b === 'mid' ? ['mp', 'mf'] : ['f', 'ff']);
export const BAND_NAMES: Record<DailyBand, Bi> = { soft: L('Stages 1–2', 'שלבים ⁨1–2⁩'), mid: L('Stages 3–4', 'שלבים ⁨3–4⁩'), loud: L('Stages 5–6', 'שלבים ⁨5–6⁩') };
/** The bands a player may play: their own and one above. */
export const bandsOpen = (own: DailyBand): DailyBand[] => DAILY_BANDS.slice(0, Math.min(3, DAILY_BANDS.indexOf(own) + 2));

/** The social tier for a course: the course level, one lower while provisional (like a game). */
export function socialInfo(ratings: Ratings, course: CourseId, state: GameTierState | undefined, courses?: CourseId[]): TierInfo {
  const r = courseRating(course, ratings, courses);
  const i = r === null ? 0 : tierIndex(tierOfRating(r));
  const c = state?.cleared ? tierIndex(state.cleared) : -1;
  const open = Math.min(DYN_NAMES.length - 1, Math.max(i, c + 1));
  return { game: 'social', open: DYN_NAMES[open], cleared: state?.cleared ?? null, max: tierAt(open + 1), rated: r === null ? null : tierOfRating(r), provisional: r === null };
}

/** The tier index cleared in a game (−1 = none); G02's per-game stage (SPEC-BADGES D7; moved from gameBadges.ts). */
export function gameClearedIndex(tiers: GameTiers | undefined, game: string): number {
  const c = tiers?.[tierKey(game)]?.cleared;
  return c ? tierIndex(c) : -1;
}
