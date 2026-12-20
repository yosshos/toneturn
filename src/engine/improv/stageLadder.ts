import { type StandardGroup } from '../standardsLib';
// The improvisation ladder (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §5.3–§5.6, chunk B5): every stage of Improvisation ·
// lines from Level 0 to Level 8, and the "use it" stages of Improvisation · vocabulary (§5.4), as data. Pure: no engine
// imports (contentTier, subAreas and the generator read it).
//
// Sources (§5.1): ABRSM Jazz Piano Grades 1–5 and Trinity Piano (from 2023) improvisation tests [V] for the forms, keys,
// quick studies, calls and motifs per grade; ABRSM Jazz Performance G6–8 for lead-sheet choruses. Tempo bands are app
// choices (no board sets them). Barry Harris: only the verified rules (BARRY-HARRIS-THEORY §8, the `harris` card).
//
// Every form is a rule: Roman-numeral charts written in C (transposed to the key), Trinity's chord lists for the unseen
// charts, or a standard's CHANGES ONLY from standards.ts (never a melody: no composed music, §5.7). Calls, motifs and
// quick-study bars come from the degree-walk generators in stageGen.ts.
//
// IDS: a stage's index in STAGES is its item option and its step id (`k-istage-<index + 1>`): APPEND ONLY.


export type StageSub = 'lines' | 'vocabulary';
export type StageMode = 'major' | 'minor' | 'either';
export type StageFeel = 'swing' | 'straight' | 'rock' | 'latin' | 'waltz';
/**
 * The left hand's role (§5.3 "Form (LH)"), graded by chord sets from Level 0 (W7). The role never drops back as the level
 * rises (REVIEW-IMPROV-LADDER §2.1 I2, owner Q4 2026-12-13): held 5th / root at L0, root and 5th at L1, root and 7th at
 * L2, shells from L3 (Levine, The Jazz Piano Book: 3-note voicings first [V-repo]), rootless A / B at 7f (Levine: rootless
 * after the 3-note voicings [V-repo]; A and B alternate on 4th motion, voice-led: owner 2026-12-07), quartal on modal
 * tunes (8b). `bassline` is the quick studies' two-feel line (roots on 1 and 3, a 5th or an approach note on 3).
 */
export type StageLh = 'fifth' | 'root' | 'root5' | 'root7' | 'shell' | 'rootless' | 'quartal' | 'bassline' | 'none';
/**
 * The left hand's rhythm (REVIEW-IMPROV-LADDER §3.3, owner Q4 2026-12-13: the solo LH lags the comping area by two levels).
 * [A/I] an app choice: no exam board sets a comping-rhythm ladder (CALIBRATION §3.14 "unanchored").
 *   whole            L0–2  one hit a chord (a long chord re-struck every 2 bars; the L0 drone every 4)
 *   half             L3–4  half notes on 1 and 3 (one hit a bar of 3/4); also the quick studies' two-feel bass line
 *   charleston       L5    1 and the "and" of 2 (the "and" of 2 voices a chord that starts on beat 3: anticipated)
 *   charleston-push  L6–7  Charleston plus the anticipation: the "and" of 4 voices the next bar's new chord, tied over
 *   pool             L8    a comping pattern from the shared pool (chartDrills COMP_HITS) that changes every chorus
 * Stride (root on 1 and 3, shell on 2 and 4) stays Beyond L8 (owner 2026-12-13).
 */
export type StageLhRhythm = 'whole' | 'half' | 'charleston' | 'charleston-push' | 'pool';
/** The rhythm each level's stages carry (bassline quick studies keep their two-feel `half`). */
export const LH_RHYTHM_BY_LEVEL: readonly StageLhRhythm[] = ['whole', 'whole', 'whole', 'half', 'half', 'charleston', 'charleston-push', 'charleston-push', 'pool'];
/**
 * Q20 (owner 2026-12-14): the ballad exception to the LH ladder. A take over a standard of the group `ballad`
 * (standards.ts) plays long notes, whole notes up to L6 and half notes on 1 and 3 from L7, instead of the level's
 * Charleston: a ballad's comp sustains. Keyed by the standard's group, never by a stage id (6f, 8c and any later ballad
 * get it from their chart); the stage's own `lhRhythm` field keeps the level's rhythm. [A/I] an app choice.
 */
export const LH_RHYTHM_BY_GROUP: Partial<Record<StandardGroup, readonly StageLhRhythm[]>> = {
  ballad: ['whole', 'whole', 'whole', 'whole', 'whole', 'whole', 'whole', 'half', 'half'],
};
/**
 * Standards whose changes are already a substitution system take no further substitutions on top (B8's subs from L5):
 * Coltrane changes (8f, Q18) ARE the reharmonisation; a tritone sub over them would blur the distant keys the stage drills.
 */
export const NO_SUBS_GROUPS: readonly StandardGroup[] = ['coltrane'];
/**
 * Beyond Level 8 (contentTier BEYOND_L8, CALIBRATION-PIANO-GRADES §5.1: diploma content, playable, never counted toward
 * Level 0–8; the step list shows "L8+"). A Beyond-L8 stage plays as L8 material: L8's LH rhythm, tier and measures.
 */
export const STAGE_BEYOND_L8 = 9;
/** The level a stage plays at (its measures, rotation tier and LH ladder row): Beyond L8 plays as L8. */
export const stagePlayLevel = (s: Pick<ImprovStage, 'level'>): number => Math.min(8, s.level);
/** The roles in rising order (the monotone check): a held 5th sounds root and 5th. */
export const LH_ROLE_RANK: Record<Exclude<StageLh, 'none' | 'bassline'>, number> = { root: 0, fifth: 1, root5: 1, root7: 2, shell: 3, rootless: 4, quartal: 4 };
/** A check beyond the measures every take gets (§5.2 "Extra"). */
export type StageCheck = 'playRest' | 'phrase' | 'endsCt' | 'contGap' | 'variety' | 'feel' | 'answerCall' | 'motif' | 'given' | 'strongCt' | 'form';

export type StageForm =
  /** A chart (bars split by "|"), written in C major or C minor (`minor`), transposed to the key. */
  | { kind: 'chart'; text: string; minor?: boolean; minorText?: string }
  /** Charts that rotate take by take (a mode vamp: dorian / mixolydian / …; the feels of 4d). */
  | { kind: 'rotate'; texts: string[]; minor?: boolean; minorTexts?: string[] }
  /** A standard's changes (standards.ts ids, rotating), each transposed from its lead-sheet tonic. */
  | { kind: 'std'; ids: string[] }
  /** Call and response: `n` app calls of 2 bars (range in semitones), each answered in the next 2 bars, over `text`. */
  | { kind: 'calls'; n: number; range: number; text: string; minor?: boolean; minorText?: string }
  /** A generated motif (bars) shown and played first, developed over the chart. */
  | { kind: 'motif'; motifBars: 1 | 2; text: string; minor?: boolean; minorText?: string }
  /** Quick study: `given` bars to play (range; both hands from 4q), then `free` bars improvised without a pause. */
  | { kind: 'quick'; given: 2 | 4; free: 2 | 4; range: number; hands: 'R' | 'RL'; dyads?: boolean; minor?: boolean }
  /** An unseen chart: `bars` bars drawn from the degree pool (Trinity's chord list for the grade), cadence rules. */
  | { kind: 'unseen'; bars: number; pool: string[]; perBar?: 1 | 2; minor?: boolean; minorPool?: string[] }
  /** Trading fours: the band plays 4 bars, you 4, over the chart. */
  | { kind: 'trade'; text: string };

export interface ImprovStage {
  /** §5.3 code ("0a", "3d", "5u"; vocabulary "v2"…). */
  code: string;
  sub: StageSub;
  /** The stage's level (0–8; STAGE_BEYOND_L8 = 9, beyond Level 8). */
  level: number;
  name: { en: string; he: string };
  /** Rule cards in force (ruleCards.ts ids); `|` rotates alternatives take by take ("enc-ab|enc-ba"). */
  cards: string[];
  /** A card's share to keep on this stage when it is lighter than the card's own (`RULE_CARDS[id].pass`): 5e's Harris intro. */
  cardPass?: Record<string, number>;
  form: StageForm;
  lh: StageLh;
  /** The LH's rhythm (LH_RHYTHM_BY_LEVEL; ignored when `lh` is 'none'). */
  lhRhythm: StageLhRhythm;
  /** Start → target tempo (♩). */
  tempo: [number, number];
  choruses: number;
  /** Given (a fixed form: one item per key) or unseen (a fresh chart, call or passage every take: key-free credit). */
  given: boolean;
  mode: StageMode;
  feel: StageFeel | 'rotate';
  meter?: number;
  /** Fewest notes a bar (W12: explicit). */
  minPerBar: number;
  checks: StageCheck[];
  /** Play / rest pattern in bars (0a). */
  playRest?: [number, number];
  /** The existing steps that serve the stage (§5.3 "From"), for the migration and the docs. */
  from?: string[];
  /** SPEC-IMPROV-FOLD Q7: a ladder chart's take (charts.ts IMPROV_LEVELS n, stageGen chartStage): its changes as written,
   *  never substituted (the block writer grades the chart itself). Never in STAGES. */
  chart?: number;
}

const T = (en: string, he: string) => ({ en, he });
// ── charts in C (degree text) ──
const BLUES_BASIC = 'C7 | F7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | G7';
const BLUES_JAZZ = 'C7 | F7 | C7 | C7 | F7 | F7 | C7 | A7 | Dm7 | G7 | C7 A7 | Dm7 G7';
const BLUES_MINOR_I = 'Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7';
const IV_I = 'Dm7 | G7 | Cmaj7 | Cmaj7';
const IIVI_8 = `${IV_I} | ${IV_I}`;
const MIN_IIVI_8 = 'Dm7b5 | G7b9 | Cm6 | Cm6 | Dm7b5 | G7b9 | Cm6 | Cm6';

/** The lines stages (§5.3) then the vocabulary "use it" stages (§5.4). APPEND ONLY. */
export const STAGES: readonly ImprovStage[] = [
  // ───────── L0 (pre-grade · Trinity Initial), K_I(0) = C
  { code: '0a', sub: 'lines', level: 0, name: T('Drone: play two bars, rest two', 'דרון: שתי תיבות מנגנים, שתיים נחים'), cards: ['inside'], form: { kind: 'chart', text: 'C | C | C | C | C | C | C | C', minorText: 'Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm' }, lh: 'fifth', lhRhythm: 'whole', tempo: [60, 72], choruses: 1, given: true, mode: 'either', feel: 'straight', minPerBar: 1, checks: ['playRest', 'phrase'], playRest: [2, 2], from: ['k-impro-1', 'k-impro-2'] },
  { code: '0b', sub: 'lines', level: 0, name: T('Answer the phrase', 'לענות למשפט'), cards: ['inside'], form: { kind: 'calls', n: 4, range: 4, text: 'C | C | C | C | C | C | C | C | C | C | C | C | C | C | C | C', minorText: 'Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm | Cm' }, lh: 'root', lhRhythm: 'whole', tempo: [60, 80], choruses: 1, given: false, mode: 'either', feel: 'straight', minPerBar: 1, checks: ['answerCall', 'contGap'] },
  { code: '0c', sub: 'lines', level: 0, name: T('I–V in four bars', 'I–V בארבע תיבות'), cards: ['inside', 'target-ct'], form: { kind: 'chart', text: 'C | G | G | C' }, lh: 'root', lhRhythm: 'whole', tempo: [60, 80], choruses: 1, given: true, mode: 'major', feel: 'straight', minPerBar: 1, checks: ['endsCt'] },
  { code: '0u', sub: 'lines', level: 0, name: T('Unseen chart: I and V', 'מהלך לא מוכר: I ו־V'), cards: ['inside', 'target-ct'], form: { kind: 'unseen', bars: 4, pool: ['I', 'V'] }, lh: 'root', lhRhythm: 'whole', tempo: [60, 72], choruses: 1, given: false, mode: 'major', feel: 'straight', minPerBar: 1, checks: ['endsCt'] },
  // ───────── L1 (Grade 1 · ABRSM Jazz G1, Trinity G1), K_I(1) = C, F, G
  { code: '1a', sub: 'lines', level: 1, name: T('Mode vamp', 'וואמפ מודאלי'), cards: ['inside', 'rest-bar'], form: { kind: 'rotate', texts: ['Dm7 | Dm7 | Dm7 | Dm7 | Dm7 | Dm7 | Dm7 | Dm7', 'G7 | G7 | G7 | G7 | G7 | G7 | G7 | G7', 'Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7', 'C6 | C6 | C6 | C6 | C6 | C6 | C6 | C6'] }, lh: 'root5', lhRhythm: 'whole', tempo: [70, 96], choruses: 1, given: true, mode: 'major', feel: 'rotate', minPerBar: 1, checks: ['feel'], from: ['k-impro-3'] },
  { code: '1b', sub: 'lines', level: 1, name: T('Quick study: two bars, then two of yours', 'לימוד מהיר: שתי תיבות, ועוד שתיים שלכם'), cards: ['inside'], form: { kind: 'quick', given: 2, free: 2, range: 5, hands: 'R' }, lh: 'none', lhRhythm: 'whole', tempo: [70, 90], choruses: 1, given: false, mode: 'either', feel: 'straight', minPerBar: 1, checks: ['given', 'contGap', 'endsCt'] },
  { code: '1c', sub: 'lines', level: 1, name: T('Call and response, four times', 'שאלה ותשובה, ארבע פעמים'), cards: ['inside'], form: { kind: 'calls', n: 4, range: 5, text: 'C | C | C | C | G | G | C | C | C | C | C | C | G | G | C | C', minorText: 'Cm | Cm | Cm | Cm | G7 | G7 | Cm | Cm | Cm | Cm | Cm | Cm | G7 | G7 | Cm | Cm' }, lh: 'root5', lhRhythm: 'whole', tempo: [70, 96], choruses: 1, given: false, mode: 'either', feel: 'swing', minPerBar: 1, checks: ['answerCall', 'contGap'] },
  { code: '1d', sub: 'lines', level: 1, name: T('I–V, eight bars', 'I–V, שמונה תיבות'), cards: ['inside', 'target-ct'], form: { kind: 'chart', text: 'C | G | G | C' }, lh: 'root5', lhRhythm: 'whole', tempo: [70, 96], choruses: 2, given: true, mode: 'major', feel: 'straight', minPerBar: 1, checks: ['endsCt'] },
  { code: '1u', sub: 'lines', level: 1, name: T('Unseen chart: I and V, twice', 'מהלך לא מוכר: I ו־V, פעמיים'), cards: ['inside', 'target-ct'], form: { kind: 'unseen', bars: 4, pool: ['I', 'V'] }, lh: 'root5', lhRhythm: 'whole', tempo: [70, 90], choruses: 2, given: false, mode: 'major', feel: 'straight', minPerBar: 1, checks: ['endsCt'] },
  // ───────── L2 (Grade 2), K_I(2) = C, F, G; D minor
  { code: '2a', sub: 'lines', level: 2, name: T('Basic blues', 'בלוז בסיסי'), cards: ['inside', 'call-response', 'target-ct'], form: { kind: 'chart', text: BLUES_BASIC }, lh: 'root7', lhRhythm: 'whole', tempo: [80, 112], choruses: 1, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-impro-4', 'k-impro-5'] },
  { code: '2b', sub: 'lines', level: 2, name: T('I–IV–V', 'I–IV–V'), cards: ['inside', 'target-ct', 'rest-bar'], form: { kind: 'chart', text: 'C | F | G | C' }, lh: 'root7', lhRhythm: 'whole', tempo: [80, 112], choruses: 2, given: true, mode: 'major', feel: 'straight', minPerBar: 2, checks: [] },
  { code: '2c', sub: 'lines', level: 2, name: T('Develop a two-bar motif', 'לפתח מוטיב של שתי תיבות'), cards: ['inside', 'repeat-vary'], form: { kind: 'motif', motifBars: 2, text: 'C | C | F | C | G | F | C | C', minorText: 'Cm | Cm | Fm | Cm | G7 | Fm | Cm | Cm' }, lh: 'root7', lhRhythm: 'whole', tempo: [80, 100], choruses: 1, given: false, mode: 'either', feel: 'straight', minPerBar: 2, checks: ['motif'] },
  { code: '2q', sub: 'lines', level: 2, name: T('Quick study: range of a 5th', 'לימוד מהיר: מנעד של קווינטה'), cards: ['inside'], form: { kind: 'quick', given: 2, free: 2, range: 7, hands: 'R' }, lh: 'none', lhRhythm: 'whole', tempo: [80, 100], choruses: 1, given: false, mode: 'either', feel: 'straight', minPerBar: 2, checks: ['given', 'contGap', 'endsCt'], from: [] },
  { code: '2u', sub: 'lines', level: 2, name: T('Unseen chart: I, IV and V', 'מהלך לא מוכר: I, IV ו־V'), cards: ['inside', 'target-ct'], form: { kind: 'unseen', bars: 8, pool: ['I', 'IV', 'V'] }, lh: 'root7', lhRhythm: 'whole', tempo: [80, 100], choruses: 1, given: false, mode: 'major', feel: 'straight', minPerBar: 2, checks: ['endsCt'] },
  // ───────── L3 (Grade 3), K_I(3) = C, F, G; D, A minor
  { code: '3a', sub: 'lines', level: 3, name: T('Blues, two choruses', 'בלוז, שני סבבים'), cards: ['three-on-one', 'inside', 'rest-bar'], form: { kind: 'chart', text: BLUES_BASIC }, lh: 'shell', lhRhythm: 'half', tempo: [90, 126], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: ['variety'] },
  { code: '3b', sub: 'lines', level: 3, name: T('I–vi–ii–V and I–ii–IV–V', 'I–vi–ii–V ו־I–ii–IV–V'), cards: ['target-ct', 'inside', 'start-two'], form: { kind: 'chart', text: 'C | Am | Dm | G | C | Dm | F | G' }, lh: 'shell', lhRhythm: 'half', tempo: [90, 120], choruses: 1, given: true, mode: 'major', feel: 'straight', minPerBar: 2, checks: [], from: ['k-impro-6', 'k-impro-7'] },
  { code: '3c', sub: 'lines', level: 3, name: T('Modal vamp: dorian or Lydian', 'וואמפ מודאלי: דורי או לידי'), cards: ['inside', 'repeat-vary'], form: { kind: 'rotate', texts: [Array(16).fill('Cm7').join(' | '), Array(16).fill('Cmaj7#11').join(' | ')], minorTexts: [Array(16).fill('Cm7').join(' | ')] }, lh: 'shell', lhRhythm: 'half', tempo: [90, 120], choruses: 1, given: true, mode: 'either', feel: 'straight', minPerBar: 2, checks: ['phrase'] },
  { code: '3d', sub: 'lines', level: 3, name: T('First ii–V–I', 'ii–V–I ראשון'), cards: ['guide-target', 'inside'], form: { kind: 'chart', text: IV_I }, lh: 'shell', lhRhythm: 'half', tempo: [90, 120], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-solo-1', 'jazz-1'] },
  { code: '3q', sub: 'lines', level: 3, name: T('Quick study: four bars, then four of yours', 'לימוד מהיר: ארבע תיבות, ועוד ארבע שלכם'), cards: ['inside'], form: { kind: 'quick', given: 4, free: 4, range: 9, hands: 'R' }, lh: 'none', lhRhythm: 'half', tempo: [90, 110], choruses: 1, given: false, mode: 'either', feel: 'straight', minPerBar: 2, checks: ['given', 'contGap', 'endsCt'] },
  { code: '3u', sub: 'lines', level: 3, name: T('Unseen chart: eight bars', 'מהלך לא מוכר: שמונה תיבות'), cards: ['target-ct', 'inside'], form: { kind: 'unseen', bars: 8, pool: ['I', 'ii', 'IV', 'V', 'vi'] }, lh: 'shell', lhRhythm: 'half', tempo: [90, 110], choruses: 1, given: false, mode: 'major', feel: 'straight', minPerBar: 2, checks: ['endsCt'] },
  // ───────── L4 (Grade 4), K_I(4) adds minor keys
  { code: '4a', sub: 'lines', level: 4, name: T('Jazz blues', 'בלוז ג׳אז'), cards: ['guide-target', 'approach', 'inside'], form: { kind: 'chart', text: BLUES_JAZZ }, lh: 'shell', lhRhythm: 'half', tempo: [100, 144], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: ['variety'], from: ['k-solo-2'] },
  { code: '4b', sub: 'lines', level: 4, name: T('Minor i–iv–V, twelve bars', 'i–iv–V במינור, שתים עשרה תיבות'), cards: ['target-ct', 'inside'], form: { kind: 'chart', text: 'Cm | Fm | G7 | Cm', minor: true }, lh: 'shell', lhRhythm: 'half', tempo: [100, 132], choruses: 3, given: true, mode: 'minor', feel: 'straight', minPerBar: 2, checks: [] },
  { code: '4c', sub: 'lines', level: 4, name: T('Major ii–V–I, eight bars', 'ii–V–I במז׳ור, שמונה תיבות'), cards: ['guide-target', 'approach'], form: { kind: 'chart', text: IIVI_8 }, lh: 'shell', lhRhythm: 'half', tempo: [100, 144], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-solo-1', 'k-solo-3'] },
  { code: '4d', sub: 'lines', level: 4, name: T('Three feels: swing, rock, Latin', 'שלוש תחושות: סווינג, רוק, לטיני'), cards: ['inside', 'target-ct'], form: { kind: 'chart', text: BLUES_BASIC, minorText: BLUES_MINOR_I }, lh: 'shell', lhRhythm: 'half', tempo: [100, 132], choruses: 1, given: true, mode: 'either', feel: 'rotate', minPerBar: 2, checks: ['feel'] },
  { code: '4q', sub: 'lines', level: 4, name: T('Quick study, both hands', 'לימוד מהיר, שתי ידיים'), cards: ['inside'], form: { kind: 'quick', given: 4, free: 4, range: 12, hands: 'RL' }, lh: 'bassline', lhRhythm: 'half', tempo: [100, 120], choruses: 1, given: false, mode: 'either', feel: 'straight', minPerBar: 2, checks: ['given', 'contGap', 'endsCt'] },
  { code: '4u', sub: 'lines', level: 4, name: T('Unseen chart: twelve bars', 'מהלך לא מוכר: שתים עשרה תיבות'), cards: ['target-ct', 'inside'], form: { kind: 'unseen', bars: 12, pool: ['I', 'ii', 'IV', 'V', 'vi'], minorPool: ['i', 'iv', 'V', 'VI'] }, lh: 'shell', lhRhythm: 'half', tempo: [100, 120], choruses: 1, given: false, mode: 'either', feel: 'straight', minPerBar: 2, checks: ['endsCt'] },
  // ───────── L5 (Grade 5), K_I(5) = 7 majors, 6 minors
  { code: '5a', sub: 'lines', level: 5, name: T('Minor ii–V–i with enclosures', 'ii–V–i במינור עם כיתורים'), cards: ['guide-target', 'enc-ab|enc-ba', 'inside'], form: { kind: 'chart', text: MIN_IIVI_8, minor: true }, lh: 'shell', lhRhythm: 'charleston', tempo: [110, 160], choruses: 2, given: true, mode: 'minor', feel: 'swing', minPerBar: 2, checks: [], from: ['k-solo-6', 'k-solo-7', 'k-solo-8'] },
  { code: '5b', sub: 'lines', level: 5, name: T('Two chords a bar: rhythm changes A', 'שני אקורדים בתיבה: ריתם צ׳יינג׳ס A'), cards: ['target-ct', 'approach'], form: { kind: 'std', ids: ['rhythm-a'] }, lh: 'shell', lhRhythm: 'charleston', tempo: [110, 160], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-solo-3'] },
  { code: '5c', sub: 'lines', level: 5, name: T('Latin form, straight eighths', 'צורה לטינית, שמיניות ישרות'), cards: ['guide-target', 'inside', 'use-lick'], form: { kind: 'std', ids: ['blue-bossa', 'minor-bossa'] }, lh: 'shell', lhRhythm: 'charleston', tempo: [110, 150], choruses: 2, given: true, mode: 'minor', feel: 'latin', minPerBar: 2, checks: ['feel'] },
  { code: '5d', sub: 'lines', level: 5, name: T('Waltz blues', 'בלוז בוואלס'), cards: ['inside', 'repeat-vary'], form: { kind: 'std', ids: ['blues-waltz'] }, lh: 'shell', lhRhythm: 'charleston', tempo: [110, 150], choruses: 2, given: true, mode: 'major', feel: 'waltz', meter: 3, minPerBar: 2, checks: [] },
  { code: '5q', sub: 'lines', level: 5, name: T('Quick study: two-note chords', 'לימוד מהיר: אקורדים של שני צלילים'), cards: ['inside'], form: { kind: 'quick', given: 4, free: 4, range: 16, hands: 'RL', dyads: true }, lh: 'bassline', lhRhythm: 'half', tempo: [110, 130], choruses: 1, given: false, mode: 'either', feel: 'straight', minPerBar: 2, checks: ['given', 'contGap', 'endsCt'] },
  { code: '5u', sub: 'lines', level: 5, name: T('Unseen chart: two chords a bar', 'מהלך לא מוכר: שני אקורדים בתיבה'), cards: ['target-ct', 'inside'], form: { kind: 'unseen', bars: 12, pool: ['i', 'iv', 'V', 'VI'], perBar: 2, minor: true }, lh: 'shell', lhRhythm: 'charleston', tempo: [110, 130], choruses: 1, given: false, mode: 'minor', feel: 'straight', minPerBar: 2, checks: ['endsCt'] },
  // ───────── L6 (Grade 6 · ABRSM Jazz Performance G6, Trinity G6)
  { code: '6a', sub: 'lines', level: 6, name: T('A standard’s changes', 'המהלך של סטנדרט'), cards: ['harris', 'guide-target', 'end-guide'], form: { kind: 'std', ids: ['tune-up', 'autumn'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [120, 180], choruses: 2, given: true, mode: 'either', feel: 'swing', minPerBar: 2, checks: ['variety'], from: ['k-solo-4', 'k-solo-5'] },
  { code: '6b', sub: 'lines', level: 6, name: T('Bebop blues', 'בלוז ביבופ'), cards: ['enc-step|enc-bebop', 'lick-every-4'], form: { kind: 'std', ids: ['blues-f'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [120, 180], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-bebop-4'] },
  // 6c sits Beyond Level 8 (B9 moved it to L8; owner Q18 option B 2026-12-14: Beyond L8, as stride, so L8 keeps 7 stages
  // with 8f). Its code and index stay (the index is its step id, k-istage-35); only the level moved. It plays as L8
  // material (stagePlayLevel: L8's pool LH, tier and measures); its content tier is BEYOND_L8 (never counted).
  { code: '6c', sub: 'lines', level: STAGE_BEYOND_L8, name: T('Trading fours', 'חילופי ארבע'), cards: ['inside'], form: { kind: 'trade', text: `${BLUES_JAZZ} | ${IV_I}` }, lh: 'shell', lhRhythm: 'pool', tempo: [120, 160], choruses: 1, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: ['strongCt'], from: ['k-bebop-8'] },
  { code: '6d', sub: 'lines', level: 6, name: T('Develop a one-bar motif', 'לפתח מוטיב של תיבה אחת'), cards: ['motif-dev'], form: { kind: 'motif', motifBars: 1, text: 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | C7 | Fmaj7 | Fm6 | Em7 | A7 | Dm7 G7 | Cmaj7' }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [100, 140], choruses: 1, given: false, mode: 'major', feel: 'swing', minPerBar: 2, checks: ['motif'] },
  { code: '6e', sub: 'lines', level: 6, name: T('Comp and solo: shells', 'ליווי וסולו: שלדים'), cards: ['harris', 'guide-target', 'end-guide'], form: { kind: 'chart', text: IIVI_8 }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [100, 150], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-solo-11'] },
  { code: '6u', sub: 'lines', level: 6, name: T('Unseen chart: sixteen bars with 7ths', 'מהלך לא מוכר: שש עשרה תיבות עם ספטאקורדים'), cards: ['guide-target', 'inside'], form: { kind: 'unseen', bars: 16, pool: ['Imaj7', 'ii7', 'IVmaj7', 'V7'], minorPool: ['i7', 'iiø7', 'iv7', 'V7'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [110, 140], choruses: 1, given: false, mode: 'either', feel: 'swing', minPerBar: 2, checks: ['endsCt'] },
  // ───────── L7 (Grade 7), all 12 keys
  { code: '7a', sub: 'lines', level: 7, name: T('Rhythm changes, the whole form', 'ריתם צ׳יינג׳ס, כל הצורה'), cards: ['harris', 'pivot', 'approach'], form: { kind: 'std', ids: ['rhythm-full'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [132, 200], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: ['variety'], from: ['k-solo-12', 'k-solo-13'] },
  { code: '7b', sub: 'lines', level: 7, name: T('Standards with key changes', 'סטנדרטים עם חילופי סולם'), cards: ['guide-target', 'three-on-one'], form: { kind: 'std', ids: ['attya', 'tune-up'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [132, 192], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [] },
  { code: '7c', sub: 'lines', level: 7, name: T('Minor standard', 'סטנדרט במינור'), cards: ['flat9', 'enc-delayed'], form: { kind: 'std', ids: ['minor-blues', 'autumn'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [132, 192], choruses: 2, given: true, mode: 'minor', feel: 'swing', minPerBar: 2, checks: [] },
  { code: '7d', sub: 'lines', level: 7, name: T('Barry Harris rules in context', 'החוקים של בארי האריס בהקשר'), cards: ['harris'], form: { kind: 'std', ids: ['blues-f', 'rhythm-a'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [132, 184], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [] },
  { code: '7e', sub: 'lines', level: 7, name: T('Superimposition', 'הנחת מבנים'), cards: ['triad-pair|pent-super'], form: { kind: 'chart', text: IIVI_8 }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [120, 176], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-solo-14', 'k-solo-16'] },
  { code: '7f', sub: 'lines', level: 7, name: T('Comp and solo: rootless', 'ליווי וסולו: בלי שורש'), cards: ['harris', 'pivot', 'approach'], form: { kind: 'chart', text: IIVI_8 }, lh: 'rootless', lhRhythm: 'charleston-push', tempo: [120, 176], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-solo-12'] },
  { code: '7u', sub: 'lines', level: 7, name: T('Unseen chart: secondary dominants', 'מהלך לא מוכר: דומיננטות משניות'), cards: ['guide-target', 'inside'], form: { kind: 'unseen', bars: 16, pool: ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'V7/ii', 'V7/vi'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [120, 150], choruses: 1, given: false, mode: 'major', feel: 'swing', minPerBar: 3, checks: ['endsCt'] },
  // ───────── L8 (Grade 8), all 12 keys
  { code: '8a', sub: 'lines', level: 8, name: T('Bebop at tempo', 'ביבופ בטמפו'), cards: ['harris', 'enc-bebop'], form: { kind: 'std', ids: ['blues-f', 'rhythm-a'] }, lh: 'shell', lhRhythm: 'pool', tempo: [160, 220], choruses: 3, given: true, mode: 'major', feel: 'swing', minPerBar: 3, checks: ['variety'], from: ['k-hlfast-1'] },
  { code: '8b', sub: 'lines', level: 8, name: T('Modal and sus', 'מודאלי וסוס'), cards: ['pent-super', 'wide', 'motif-dev'], form: { kind: 'std', ids: ['so-what', 'maiden'] }, lh: 'quartal', lhRhythm: 'pool', tempo: [132, 200], choruses: 3, given: true, mode: 'either', feel: 'swing', minPerBar: 3, checks: ['phrase'] },
  { code: '8c', sub: 'lines', level: 8, name: T('Ballad in double time', 'בלדה בדאבל טיים'), cards: ['double-bar', 'guide-target'], form: { kind: 'std', ids: ['ballad-backcycle', 'misty'] }, lh: 'shell', lhRhythm: 'pool', tempo: [56, 72], choruses: 1, given: true, mode: 'major', feel: 'swing', minPerBar: 3, checks: [] },
  { code: '8d', sub: 'lines', level: 8, name: T('Odd meter: a 5/4 vamp', 'משקל אי־זוגי: וואמפ ב־5/4'), cards: ['inside', 'start-two'], form: { kind: 'chart', text: 'Cmaj7 | Cmaj7 | Dm7 | Dm7 | Cmaj7 | Cmaj7 | Dm7 | Dm7 | Cmaj7 | Cmaj7 | Dm7 | Dm7 | Cmaj7 | Cmaj7 | Dm7 | Dm7', minorText: 'Cm7 | Cm7 | Gm7 | Gm7 | Cm7 | Cm7 | Gm7 | Gm7 | Cm7 | Cm7 | Gm7 | Gm7 | Cm7 | Cm7 | Gm7 | Gm7' }, lh: 'rootless', lhRhythm: 'pool', tempo: [120, 160], choruses: 2, given: true, mode: 'either', feel: 'straight', meter: 5, minPerBar: 3, checks: [] },
  { code: '8e', sub: 'lines', level: 8, name: T('Bird blues, tritone subs', 'בלוז בירד, תחליפי טריטון'), cards: ['tritone-sub', 'guide-target'], form: { kind: 'std', ids: ['bird-blues'] }, lh: 'shell', lhRhythm: 'pool', tempo: [140, 200], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 3, checks: [] },
  { code: '8u', sub: 'lines', level: 8, name: T('Unseen chart: 9ths and sus chords', 'מהלך לא מוכר: נונות וסוס'), cards: ['guide-target', 'inside'], form: { kind: 'unseen', bars: 16, pool: ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'V7/ii', 'V7/vi', 'V7sus', 'bVII7', 'iv6'], minorPool: ['i7', 'iiø7', 'iv7', 'V7', 'VImaj7', 'bVII7', 'V7b9', 'V7sus'] }, lh: 'shell', lhRhythm: 'pool', tempo: [120, 160], choruses: 1, given: false, mode: 'either', feel: 'swing', minPerBar: 3, checks: ['endsCt'] },
  // ───────── Improvisation · vocabulary: "use it" (§5.4): a lick from YOUR pool inside that level's lines stage (W5)
  { code: 'v2', sub: 'vocabulary', level: 2, name: T('Today’s lick on the blues', 'הליק של היום בבלוז'), cards: ['todays-lick', 'inside'], form: { kind: 'chart', text: BLUES_BASIC }, lh: 'root7', lhRhythm: 'whole', tempo: [80, 112], choruses: 1, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [] },
  { code: 'v3', sub: 'vocabulary', level: 3, name: T('Today’s lick on a ii–V–I', 'הליק של היום על ii–V–I'), cards: ['todays-lick', 'guide-target'], form: { kind: 'chart', text: IV_I }, lh: 'shell', lhRhythm: 'half', tempo: [90, 120], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [] },
  { code: 'v4', sub: 'vocabulary', level: 4, name: T('Use a lick you learned', 'להשתמש בליק שלמדתם'), cards: ['use-lick', 'guide-target'], form: { kind: 'chart', text: IIVI_8 }, lh: 'shell', lhRhythm: 'half', tempo: [100, 144], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [], from: ['k-solo-10'] },
  { code: 'v5', sub: 'vocabulary', level: 5, name: T('A lick every four bars, minor', 'ליק בכל ארבע תיבות, מינור'), cards: ['lick-every-4', 'guide-target'], form: { kind: 'chart', text: MIN_IIVI_8, minor: true }, lh: 'shell', lhRhythm: 'charleston', tempo: [110, 160], choruses: 2, given: true, mode: 'minor', feel: 'swing', minPerBar: 2, checks: [] },
  { code: 'v6', sub: 'vocabulary', level: 6, name: T('A lick in a new key', 'ליק בסולם חדש'), cards: ['lick-new-key', 'inside'], form: { kind: 'std', ids: ['blues-f'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [120, 180], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [] },
  { code: 'v7', sub: 'vocabulary', level: 7, name: T('A lick, varied', 'ליק, בווריאציה'), cards: ['lick-varied', 'guide-target'], form: { kind: 'std', ids: ['rhythm-a'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [132, 200], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [] },
  { code: 'v8', sub: 'vocabulary', level: 8, name: T('Three licks a chorus', 'שלושה ליקים בסבב'), cards: ['lick-three', 'harris'], form: { kind: 'std', ids: ['blues-f'] }, lh: 'shell', lhRhythm: 'pool', tempo: [160, 220], choruses: 3, given: true, mode: 'major', feel: 'swing', minPerBar: 3, checks: [] },
  // ───────── appended (APPEND ONLY: a new stage gets the next index, never a renumbered one)
  // 5e (B12, REVIEW-IMPROV-LADDER §6, owner OK 2026-12-13): a light Barry Harris intro at L5, so Harris does not first
  // appear at L6 as an 85 % card. The verified `harris` card only (BARRY-HARRIS-THEORY §8, the card in ruleCards.ts):
  // chord tones on the beats, and off the beat a chord tone or a step / half step into the next chord tone, over the plain
  // major ii–V–I. No modes, no scale overlay, no blue notes, no subs (the generator's Harris path: tier 0). No enclosure
  // card: the Harris chromatic rule is for approach lick 1 only, a half step below (owner 2026-12-09).
  // [I] app choices: the share is 75 % (the share the app asks of its other first devices: approach, the enclosures, the
  // pivot) against the card's own 85 % from L6; the tempo band is L4's ii–V–I band (4c, v4: 100 → 144), lighter than the
  // other L5 stages (110 → 160).
  { code: '5e', sub: 'lines', level: 5, name: T('Barry Harris intro: ii–V–I', 'מבוא לבארי האריס: ii–V–I'), cards: ['harris'], cardPass: { harris: 0.75 }, form: { kind: 'chart', text: IIVI_8 }, lh: 'shell', lhRhythm: 'charleston', tempo: [100, 144], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: [] },
  // B10 (REVIEW-IMPROV-LADDER §6 / §2.3 G4, AUDIT-IMPROV-FINAL §7 item 8; owner OK 2026-12-13). Changes only (owner
  // 2026-11-27: chord progressions are not copyrightable; no melody is served).
  // 4e: a modal TUNE at L4 (ABRSM Jazz G4 Footprints, G5 All Blues [V-repo SPEC §5.1]; Aebersold Vol 1 modal first
  // [V-repo]). L4, not L5: L4 → L5 is the ladder's heaviest step (REVIEW §2.4) and L5 already holds 7 stages. What a tune
  // adds over the 1a / 3c vamps: a 32-bar AABA whose centre moves for the bridge (So What: D dorian, E♭ dorian; the
  // generic two-mode form: A dorian, B♭ Lydian), so the scale changes at a section boundary. Minor keys only (dorian
  // centres; K_I(4) opens the minor keys). [I] app choices: the cards and the phrase check of 3c (the modal vamp) plus
  // the L4 approach device; L4's shells on half notes (B4: quartal stays the L8 modal LH, 8b); 4a's tempo band; 1 chorus.
  { code: '4e', sub: 'lines', level: 4, name: T('A modal tune', 'שיר מודאלי'), cards: ['inside', 'repeat-vary', 'approach'], form: { kind: 'std', ids: ['modal-a', 'so-what'] }, lh: 'shell', lhRhythm: 'half', tempo: [100, 144], choruses: 1, given: true, mode: 'minor', feel: 'swing', minPerBar: 2, checks: ['phrase'] },
  // 6f: a ballad IN TEMPO at L6 (RESEARCH-JAZZ-STANDARD-LEVELS §1.3 rung 2: ballads appear in every audition [V], so 8c's
  // double time at L8 is too late for the first one). Misty in a major key, My Funny Valentine in a minor key (the
  // research's L6 ballad row, device 13: back-cycling, the minor line cliché). [I] app choices: 8c's ballad band
  // (♩56 → 72; a ballad's band sits under the level's swing band, as 8c's does); one chorus of the chart (the research's
  // "one chorus"); the guide-tone cards of 6a; L6's shells on Charleston + anticipation (the LH ladder, B4).
  { code: '6f', sub: 'lines', level: 6, name: T('Ballad in tempo', 'בלדה בטמפו'), cards: ['guide-target', 'end-guide'], form: { kind: 'std', ids: ['misty', 'valentine'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [56, 72], choruses: 1, given: true, mode: 'either', feel: 'swing', minPerBar: 2, checks: [] },
  // Q18 option B (owner 2026-12-14; B10 rest): 7 stages a level at most, so AABA goes to L6 and Coltrane and distant
  // modulation share one L8 stage; 6c moved Beyond L8 to make room.
  // 6g: the 32-bar AABA, the whole form (RESEARCH-JAZZ-STANDARD-LEVELS §1.3: re-entering on the bridge and finding the top
  // after it). The `form` check (stageMeasure): every 8-bar section kept, and the bridge entry at bar 17 landed on the
  // bridge's first chord. A new measure, so SHADOW until the 2027-01-08 review (B2 / B3 / B6): it never changes a pass.
  // The chart: rhythm changes, the whole form (I Got Rhythm, 1930: public domain in the US since 2026; changes only). The
  // other AABA forms in standards.ts are later tunes (Satin Doll, A Train, Ipanema, So What, Maiden Voyage) or another
  // stage's (modal-a: 4e; fast-aaba-cycle: 8f). [I] app choices: L6's band (120 → 180) and LH; 6a's guide-tone cards
  // (a guide tone on every change makes the bridge's new key audible); 1 chorus (the form is the point; 7a takes 2).
  // The Hebrew name has no Latin letters (a level title is Hebrew: pianoAudit "no English words"; a name starting with "AABA" would also turn its dir="auto" line left to right).
  { code: '6g', sub: 'lines', level: 6, name: T('AABA: the whole form', 'כל הצורה, 32 תיבות'), cards: ['guide-target', 'end-guide'], form: { kind: 'std', ids: ['rhythm-full'] }, lh: 'shell', lhRhythm: 'charleston-push', tempo: [120, 180], choruses: 1, given: true, mode: 'major', feel: 'swing', minPerBar: 2, checks: ['form'] },
  // 8f: Distant keys (RESEARCH §1.3 rungs 8 and 15; AUDIT-IMPROV-FINAL §7 item 8). The form rotates take by take between
  // Coltrane changes (giant-slow, coltrane-subs: key centres a major 3rd apart) and an AABA whose bridge moves a half
  // step up (fast-aaba-cycle: B♭ → B). Changes only, generic forms: never a Coltrane melody. The ids alternate the two
  // kinds (Coltrane, half step, Coltrane, half step). No substitutions on the Coltrane takes (NO_SUBS_GROUPS). [I] app
  // choices: 8u's cards (a guide tone at every change, inside the changes); L8's lower band (120 → 180, as 8d / 8u, far
  // under the written bpm); 2 choruses with the variety check.
  { code: '8f', sub: 'lines', level: 8, name: T('Distant keys', 'סולמות רחוקים'), cards: ['guide-target', 'inside'], form: { kind: 'std', ids: ['giant-slow', 'fast-aaba-cycle', 'coltrane-subs', 'fast-aaba-cycle'] }, lh: 'shell', lhRhythm: 'pool', tempo: [120, 180], choruses: 2, given: true, mode: 'major', feel: 'swing', minPerBar: 3, checks: ['variety'] },
];

/**
 * Path ratings for the stages whose index is not their place (levelPlacement PLACEMENT_TABLES; the rest keep the index
 * placement, about 19 points a stage, spread over the family: an appended stage shifts them all a little). 6c moved to
 * L8 (B9): first of L8, between 7u (1627) and 8a (1647). 5e was appended at L5 (B12): last of L5, between 5u (1374) and
 * 6a (1393). B10 appended 4e at L4 and 6f at L6: 4e between 4q (1222) and 4u (1241), so a T6 start (27, which proves
 * 4u by number) proves it as it proves all of L4; 6f last of L6, between 6u (1467) and 7a (1486). The appends re-spread
 * the family: 6c between 7u (1599) and 8a (1618), 5e between 5u (1354) and 6a (1373). Q18 appended 6g at L6 and 8f at
 * L8 (63 stages, about 18.2 points a stage) and moved 6c Beyond L8: 4e between 4q (1207) and 4u (1226); 5e between 5u
 * (1335) and 6a (1353); 6f then 6g last of L6, between 6u (1444) and 7a (1463); 8f last of L8, after 8u (1681); 6c last
 * of the family (above every stage, the vocabulary stages' 1700–1809 included: diploma content). tests/improvStages.test.ts
 * checks every place. The level test reads these ratings too (testedLevelIds: a start proves every level rated at or below
 * the hardest one it proves by number).
 */
export const STAGE_PLACEMENT: Readonly<Record<string, number>> = { 'k-istage-35': 1890, 'k-istage-60': 1216, 'k-istage-63': 1690 };

/** The family of the stages (one step per stage). */
export const STAGE_FAMILY = 'k-istage';
/** A stage's step id. */
export const stageStepId = (i: number): string => `${STAGE_FAMILY}-${i + 1}`;
/** The stage of a step id (null when not a stage step). */
const BY_STEP = new Map<string, number>();
export function stageOfStep(id: string): { i: number; stage: ImprovStage } | null {
  if (!BY_STEP.size) STAGES.forEach((_, i) => BY_STEP.set(stageStepId(i), i));
  const i = BY_STEP.get(id);
  return i === undefined ? null : { i, stage: STAGES[i] };
}
/** The stage indexes of a sub-area, 1-based step numbers (STEP_SUB). */
export const stageNumsOf = (sub: StageSub): number[] => STAGES.map((s, i) => (s.sub === sub ? i + 1 : 0)).filter((n) => n > 0);

/** The lead-sheet tonic of each standard the ladder uses (pitch class; minor = a minor-key tune). Changes only. */
export const STD_TONIC: Readonly<Record<string, { pc: number; minor?: boolean }>> = {
  'blues-f': { pc: 5 },
  'blues-waltz': { pc: 5 },
  'bird-blues': { pc: 5 },
  'minor-blues': { pc: 0, minor: true },
  'rhythm-a': { pc: 10 },
  'rhythm-full': { pc: 10 },
  'tune-up': { pc: 2 },
  autumn: { pc: 7, minor: true },
  attya: { pc: 8 },
  'blue-bossa': { pc: 0, minor: true },
  'minor-bossa': { pc: 9, minor: true },
  'so-what': { pc: 2, minor: true },
  maiden: { pc: 2 },
  'ballad-backcycle': { pc: 3 },
  misty: { pc: 3 },
  // B10: 4e, 6f
  'modal-a': { pc: 9, minor: true },
  valentine: { pc: 0, minor: true },
  // Q18: 8f (Coltrane changes; the half-step-up bridge form)
  'giant-slow': { pc: 11 },
  'coltrane-subs': { pc: 0 },
  'fast-aaba-cycle': { pc: 10 },
};

/** The ladder of one level of a sub-area, in stage order (§5.3 rows). */
export const ladderOf = (level: number, sub: StageSub = 'lines'): { i: number; stage: ImprovStage }[] => STAGES.map((stage, i) => ({ i, stage })).filter((x) => x.stage.level === level && x.stage.sub === sub);

/** The cards of a stage for one take: a `a|b` card rotates by the take's turn (0, 1, …). */
export const cardsFor = (s: ImprovStage, turn: number): string[] => s.cards.map((c) => (c.includes('|') ? c.split('|')[Math.abs(turn) % c.split('|').length] : c));

/** Does the stage run in a key of this mode (§5.6 mode table)? */
export const stageRunsIn = (s: ImprovStage, minor: boolean): boolean => s.mode === 'either' || (s.mode === 'minor') === minor;
