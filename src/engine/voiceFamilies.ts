// The voice course's families (docs/research/VOICE_CURRICULUM.md §5): 15 families + Barry Harris. Old levels keep
// their numbers and facts and are only re-homed by this display map (family → list of level numbers); new levels get
// new number bases (600 breath, 700 pitch, 800 range, 900 dynamics, 1000 vibrato, 1100 time, 1200 ear, 1300 songs,
// 1400 standards, 1500 scat, 1600 agility, 1700 harmony, 1800 inflections, 1900 sight). Pure data.

import { vocalVerified } from './verifiedContent';
import { rampOrder } from './rampLevel';
import { BARRY_LEVELS, DEFAULT_RANGE, HARMONY_LEVELS, LADDER, MODE_LEVELS, ONE_BAR_RHYTHMS, ORNAMENT_LEVELS, SIGHT_LEVELS, echoBar, harmonyLine, isHoldGen, itemTargets, type HarmonyGen, type VocalItem, type VocalLevel, type VoiceRange } from './vocal';
import { SONGBOOK, songNotes } from '../content/songbook';
import { VOICE_TOP_FAMILIES, VOICE_TOP_LEVELS, VOICE_TOP_NAMES } from './voiceTop';
import { AUDIT7_VOICE_FAMILIES, AUDIT7_VOICE_LEVELS, AUDIT7_VOICE_NAMES, FIRST_MORE_LEVELS } from './voiceAudit7';

type Bi = { en: string; he: string };
type Item = Omit<VocalItem, 'id' | 'level'>;

/** A new level: items get ids "<prefix><n>-<k>" (never reused). */
function lv(n: number, pass: number, items: Item[]): VocalLevel {
  return { level: n, pass, kind: [...new Set(items.map((i) => i.kind))], items: items.map((it, k) => ({ ...it, id: `vf${n}-${k + 1}`, level: n })) };
}

// ---------------------------------------------------------------- F7 time feel (1100)

const TIME = (bpm: number, bars: number, hits: number[], feel: NonNullable<VocalItem['time']>['feel'], difficulty: number, extra: Partial<NonNullable<VocalItem['time']>> = {}): Item => ({
  kind: 'time',
  seconds: ((bars + 1) * 4 * 60) / bpm,
  reference: 'before',
  at: 0.4,
  time: { bpm, meter: 4, bars, hits, feel, ...extra },
  difficulty,
});
/** A one-bar pattern repeated over `bars` bars (beats inside the bar). */
const rep = (pattern: number[], bars: number) => Array.from({ length: bars }, (_, b) => pattern.map((x) => b * 4 + x)).flat();
const swung = (beats: number) => Array.from({ length: beats }, (_, k) => [k, k + 2 / 3]).flat();

/** A time item in any meter (`meter` beats a bar; 7/8 counts eighths as beats). */
function TIMEM(bpm: number, meter: number, bars: number, hits: number[], difficulty: number, extra: Partial<NonNullable<VocalItem['time']>> = {}): Item {
  return { kind: 'time', seconds: ((bars + 1) * meter * 60) / bpm, reference: 'before', at: 0.4, time: { bpm, meter, bars, hits, feel: 'on', ...extra }, difficulty };
}
/** Every beat of `bars` bars of `meter`. */
const allBeats = (meter: number, bars: number) => Array.from({ length: meter * bars }, (_, k) => k);
/** The group starts of each bar (beats), e.g. 7/8 2+2+3 → 0, 2, 4. */
export const groupStarts = (groups: number[], bars: number): number[] => {
  const m = groups.reduce((a, b) => a + b, 0);
  const one = groups.map((_, i) => groups.slice(0, i).reduce((a, b) => a + b, 0));
  return Array.from({ length: bars }, (_, b) => one.map((x) => b * m + x)).flat();
};
/** Sung 3 against 2: three even notes over each two beats. */
export const threeOverTwo = (beats: number): number[] => Array.from({ length: (beats / 2) * 3 }, (_, k) => (k * 2) / 3);
const SAY = {
  trip: { en: 'Sing "doo-ba-da" on every click: three even notes a beat.', he: 'שירו "דו-בה-דה" על כל קליק: שלושה צלילים שווים בפעמה.' },
  three2: { en: 'Three even "dah"s across every two clicks — 3 against 2.', he: 'שלושה "דה" שווים על פני כל שני קליקים — 3 נגד 2.' },
  hemi: { en: '3/4: "dah" on every beat for two bars, then every second beat across the bar line.', he: '3/4: "דה" על כל פעמה שתי תיבות, ואז כל פעמה שנייה מעבר לקו התיבה.' },
  five32: { en: '5/4 as 3+2: scat "doo-ba-da doo-ba" on every beat. A click starts each group.', he: '5/4 כ-3+2: שירו "דו-בה-דה דו-בה" על כל פעמה. קליק פותח כל קבוצה.' },
  five23: { en: '5/4 as 2+3: scat "doo-ba doo-ba-da" on every beat. A click starts each group.', he: '5/4 כ-2+3: שירו "דו-בה דו-בה-דה" על כל פעמה. קליק פותח כל קבוצה.' },
  seven223: { en: '7/8 as 2+2+3: scat "doo-ba doo-ba doo-ba-da" on every eighth.', he: '7/8 כ-2+2+3: שירו "דו-בה דו-בה דו-בה-דה" על כל שמינית.' },
  seven322: { en: '7/8 as 3+2+2: scat "doo-ba-da doo-ba doo-ba" on every eighth.', he: '7/8 כ-3+2+2: שירו "דו-בה-דה דו-בה דו-בה" על כל שמינית.' },
  starts: { en: 'Sing "dah" only on the first note of each group. The click marks only beat 1.', he: 'שירו "דה" רק בתחילת כל קבוצה. הקליק מסמן רק את 1.' },
};
function meterLevels(): VocalLevel[] {
  const trip = (bars: number) => Array.from({ length: bars * 12 }, (_, k) => k / 3);
  return [
    lv(1108, 0.58, [TIMEM(60, 4, 2, trip(2), 1350, { say: SAY.trip }), TIMEM(72, 4, 2, trip(2), 1400, { say: SAY.trip })]),
    lv(1109, 0.56, [TIMEM(60, 4, 2, threeOverTwo(8), 1400, { say: SAY.three2 }), TIMEM(72, 4, 2, threeOverTwo(8), 1450, { say: SAY.three2 })]),
    lv(1110, 0.56, [TIMEM(96, 3, 4, [0, 1, 2, 3, 4, 5, 6, 8, 10], 1450, { say: SAY.hemi }), TIMEM(112, 3, 4, [0, 1, 2, 3, 4, 5, 6, 8, 10], 1500, { say: SAY.hemi })]),
    lv(1111, 0.56, [TIMEM(132, 5, 2, allBeats(5, 2), 1500, { say: SAY.five32, clickOn: [0, 3] }), TIMEM(132, 5, 2, allBeats(5, 2), 1550, { say: SAY.five23, clickOn: [0, 2] })]),
    lv(1112, 0.56, [TIMEM(176, 7, 2, allBeats(7, 2), 1550, { say: SAY.seven223, clickOn: [0, 2, 4] }), TIMEM(176, 7, 2, allBeats(7, 2), 1600, { say: SAY.seven322, clickOn: [0, 3, 5] })]),
    lv(1113, 0.56, [TIMEM(200, 7, 4, groupStarts([2, 2, 3], 4), 1600, { say: SAY.starts, clickOn: [0] }), TIMEM(150, 5, 4, groupStarts([3, 2], 4), 1600, { say: SAY.starts, clickOn: [0] })]),
  ];
}

export const TIME_LEVELS: VocalLevel[] = [
  // L2: "dah" on the click, then on 2 and 4 only (the jazz backbeat)
  lv(1101, 0.6, [TIME(80, 4, rep([0, 1, 2, 3], 4), 'on', 1050), TIME(90, 4, rep([1, 3], 4), 'on', 1100, { clickOn: [1, 3] }), TIME(100, 4, rep([0, 1, 2, 3], 4), 'on', 1150)]),
  // L3: rests and pickups — entries on the "and"
  lv(1102, 0.6, [TIME(84, 4, rep([1.5, 3], 4), 'entry', 1150), TIME(88, 4, rep([0.5, 2, 3.5], 4), 'entry', 1200), TIME(92, 4, rep([0, 1, 3.5], 4), 'entry', 1250)]),
  // L4: anticipations — the next downbeat pushed an eighth early
  lv(1103, 0.58, [TIME(88, 4, rep([0, 1, 2, 3.5], 4), 'anticipate', 1250), TIME(96, 4, rep([0, 1.5, 3.5], 4), 'anticipate', 1300)]),
  // L5: swing eighths on "doo-bah", clicks on 2 and 4
  lv(1104, 0.58, [TIME(100, 2, swung(8), 'swing', 1300, { clickOn: [1, 3] }), TIME(120, 2, swung(8), 'swing', 1350, { clickOn: [1, 3] }), TIME(144, 2, swung(8), 'swing', 1400, { clickOn: [1, 3] })]),
  // L6: the same four bars on top of the beat, then laid back
  lv(1105, 0.58, [TIME(96, 4, rep([0, 1, 2, 3], 4), 'on', 1350), TIME(96, 4, rep([0, 1, 2, 3], 4), 'behind', 1400)]),
  // L7: back-phrasing — start late, catch up by the target note
  lv(1106, 0.56, [TIME(88, 2, [], 'back', 1400, { written: [0, 1, 2, 3, 4], target: 4 }), TIME(96, 2, [], 'back', 1450, { written: [0, 0.5, 1, 2, 3, 4], target: 4 })]),
  // L8: the inner clock — 4 bars with the click, 4 silent, the next downbeat with the click again
  lv(1107, 0.56, [TIME(84, 9, Array.from({ length: 36 }, (_, k) => k), 'clock', 1450, { silent: [16, 32] }), TIME(100, 9, Array.from({ length: 36 }, (_, k) => k), 'clock', 1500, { silent: [16, 32] })]),
  // AUDIT-CONTENT-THEORY R-3/R-5 (the voice course had no meter or cross-rhythm): triplets, sung 3:2, the hemiola,
  // 5/4 and 7/8 scatted in their groups, then only the group starts. Each says what to sing (TimeSpec.say).
  ...meterLevels(),
];

// ---------------------------------------------------------------- SPEC-VOICE-2 §4.7.2 Time at T0–T2 (2411–2416)
// Before 1101 (T2) in v-time. Each item is a rhythm built only from the values the spec names for its level; the sung
// pitch is free (one note), only the onsets are graded (VoiceTimed, the ST click, blanking and zero; §4.6).
// 2412 and 2416: content decided by the owner 2026-12-04 (the spec had left it open): 2412 a one-bar spoken echo of
// quarters and halves, drawn every session; 2416 one note on every beat with the click on 2 and 4 only.

const ST_SAY = {
  wholeHalf: { en: 'One note on "dah": whole and half notes, each one started on its click. Start every note again.', he: 'צליל אחד על "דה": שלמים וחצאים, כל אחד מתחיל על הקליק שלו. התחילו כל צליל מחדש.' },
  rests: { en: 'One note on "dah" on the beats; stay silent on the rests.', he: 'צליל אחד על "דה" על הפעמות; שקט בהפסקות.' },
  spoken: { en: 'Listen to two bars, then say them back on "dah", spoken, in time.', he: 'הקשיבו לשתי תיבות, ואז אמרו אותן בחזרה על "דה", בדיבור, בזמן.' },
  echo1: { en: 'Listen to one bar, then say it back on "dah", in time: quarters and halves.', he: 'הקשיבו לתיבה אחת, ואז אמרו אותה בחזרה על "דה", בזמן: רבעים וחצאים.' },
  twoFour: { en: 'One note on "dah" on every beat. The click plays only on 2 and 4: keep 1 and 3 yourself.', he: 'צליל אחד על "דה" על כל פעמה. הקליק נשמע רק על 2 ו־4: את 1 ו־3 שומרים לבד.' },
  echo: { en: 'Listen to two bars, then sing them back on "dah": the rests silent, the tied note held through.', he: 'הקשיבו לשתי תיבות, ואז שירו אותן בחזרה על "דה": שקט בהפסקות, והצליל הקשור מוחזק עד הסוף.' },
};
/** One note on the click: onsets `hits` (beats) over `bars` bars of 4/4, every beat clicked. */
const ONE = (bpm: number, bars: number, hits: number[], say: Bi, difficulty: number): Item => ({ ...TIME(bpm, bars, hits, 'on', difficulty, { say }), at: 0.4 });
/** 2412: a one-bar spoken call of quarters and halves, answered in bar 2; the catalogue holds rhythm `k`, each session
 *  draws its own (`sessionEchoItem`). */
const ECHO1 = (bpm: number, k: number, difficulty: number): Item => ({
  kind: 'time',
  seconds: (3 * 4 * 60) / bpm,
  reference: 'before',
  at: 0.4,
  time: echoBar({ bpm, meter: 4, bars: 2, hits: [], feel: 'call', say: ST_SAY.echo1, spoken: true, echoGen: 1 }, ONE_BAR_RHYTHMS[k]),
  difficulty,
});
/** 2416: one note on every beat of `bars` bars; after a full count-in the click sounds only on beats 2 and 4. */
const TWO_FOUR = (bpm: number, bars: number, difficulty: number): Item => ({ ...TIME(bpm, bars, Array.from({ length: bars * 4 }, (_, k) => k), 'on', difficulty, { say: ST_SAY.twoFour, clickOn: [1, 3] }), at: 0.4 });
/** Call and response, two bars each: the app plays the call (its written lengths), the singer answers in bars 3–4. */
const ECHO2 = (bpm: number, call: number[], durs: number[], say: Bi, difficulty: number, spoken = false): Item => ({
  kind: 'time',
  seconds: (5 * 4 * 60) / bpm,
  reference: 'before',
  at: 0.4,
  time: { bpm, meter: 4, bars: 4, hits: call.map((x) => x + 8), feel: 'call', call, callDurs: durs, answerAt: 8, say, ...(spoken ? { spoken: true } : {}) },
  difficulty,
});

export const TIME_ENTRY_LEVELS: VocalLevel[] = [
  // 2411 (T0): one note, whole and half notes on the click, ♩60
  lv(2411, 0.6, [ONE(60, 4, [0, 4, 8, 12], ST_SAY.wholeHalf, 720), ONE(60, 4, [0, 2, 4, 6, 8, 10, 12, 14], ST_SAY.wholeHalf, 730), ONE(60, 4, [0, 4, 6, 8, 12, 14], ST_SAY.wholeHalf, 740), ONE(60, 4, [0, 2, 4, 8, 10, 12], ST_SAY.wholeHalf, 750)]),
  // 2412 (T0, GAP V9 Stoloff; owner 2026-12-04): a one-bar spoken echo of quarters and halves, ♩60–72
  lv(2412, 0.6, [ECHO1(60, 0, 750), ECHO1(66, 2, 760), ECHO1(72, 4, 770)]),
  // 2413 (T1, GAP V9 Stoloff): spoken scat, a two-bar call with eighths, answered
  lv(2413, 0.6, [
    ECHO2(80, [0, 1, 1.5, 2, 3, 4, 5, 5.5, 6], [1, 0.5, 0.5, 1, 1, 1, 0.5, 0.5, 2], ST_SAY.spoken, 820, true),
    ECHO2(84, [0, 0.5, 1, 2, 2.5, 3, 4, 6], [0.5, 0.5, 1, 0.5, 0.5, 1, 2, 2], ST_SAY.spoken, 830, true),
    ECHO2(88, [0, 1, 2, 2.5, 3, 4, 4.5, 5, 6], [1, 1, 0.5, 0.5, 1, 0.5, 0.5, 1, 2], ST_SAY.spoken, 840, true),
  ]),
  // 2414 (T1, RSL G1): one note with quarter rests, ♩70–80
  lv(2414, 0.6, [ONE(70, 4, rep([0, 1, 2], 4), ST_SAY.rests, 850), ONE(76, 4, rep([0, 2, 3], 4), ST_SAY.rests, 860), ONE(80, 4, [0, 1, 2, 5, 6, 7, 8, 10, 12, 13, 15], ST_SAY.rests, 870)]),
  // 2415 (T2, RSL G2): a two-bar echo with eighths, rests and a tie
  lv(2415, 0.6, [
    ECHO2(80, [0, 1, 1.5, 3, 4.5, 5, 6], [1, 0.5, 1, 1.5, 0.5, 1, 1], ST_SAY.echo, 900),
    ECHO2(84, [0, 0.5, 1, 2, 3.5, 5, 6, 6.5], [0.5, 0.5, 1, 1, 1.5, 1, 0.5, 0.5], ST_SAY.echo, 910),
    ECHO2(88, [0, 2, 2.5, 4, 5.5, 6, 7], [1.5, 0.5, 1.5, 1, 0.5, 1, 1], ST_SAY.echo, 920),
  ]),
  // 2416 (T2; owner 2026-12-04): one note on every beat, the click on 2 and 4 only, ♩72–88
  lv(2416, 0.6, [TWO_FOUR(72, 4, 940), TWO_FOUR(80, 4, 950), TWO_FOUR(88, 4, 960)]),
];


// ---------------------------------------------------------------- F13 songs with the band (1300)

const SONG = (id: string, s: Omit<NonNullable<VocalItem['song']>, 'id'>, difficulty: number): Item => ({ kind: 'song', seconds: 30, reference: 'before', song: { id, ...s }, difficulty });

export const SONG_LEVELS: VocalLevel[] = [
  // L2: one phrase over a pop groove (the Song Singer road starts here)
  lv(1301, 0.7, [SONG('twinkle', { phrases: [0, 0], band: true, rhythm: false, need: 0.7 }, 950), SONG('morning-line', { phrases: [0, 0], band: true, rhythm: false, need: 0.7 }, 1000), SONG('low-road-blues', { phrases: [0, 0], band: true, rhythm: false, need: 0.7 }, 1000)]),
  // L3: two phrases, rhythm graded
  lv(1302, 0.7, [SONG('ode', { phrases: [0, 1], band: true, rhythm: true, need: 0.7 }, 1050), SONG('morning-line', { phrases: [0, 1], band: true, rhythm: true, need: 0.7 }, 1050), SONG('homeward', { phrases: [0, 1], band: true, rhythm: true, need: 0.7 }, 1050)]),
  // L4 (milestone Song Singer): a whole song, every phrase ≥ 0.75, the weakest looped slower until it passes
  lv(1303, 0.75, [SONG('twinkle', { band: true, rhythm: true, need: 0.75 }, 1100), SONG('morning-line', { band: true, rhythm: true, need: 0.75 }, 1100), SONG('saints', { band: true, rhythm: true, need: 0.75 }, 1150)]),
  // L5: our own pop songs — and the chorus louder than the verse
  lv(1304, 0.75, [SONG('paper-boats', { band: true, rhythm: true, need: 0.75, chorus: true }, 1150), SONG('city-rain', { band: true, rhythm: true, need: 0.75, chorus: true }, 1200)]),
  // L6: unaccompanied, from memory (ABRSM-style): the key once, then no band
  lv(1305, 0.7, [SONG('new-world', { band: false, rhythm: true, need: 0.7, drift: { max: 25, median: 25 } }, 1200), SONG('auld', { band: false, rhythm: true, need: 0.7, drift: { max: 25, median: 25 } }, 1250)]),
  // L7: minor keys and longer songs
  lv(1306, 0.75, [SONG('northern-lights', { band: true, rhythm: true, need: 0.75 }, 1250), SONG('korobeiniki', { band: true, rhythm: true, need: 0.75 }, 1300), SONG('greensleeves', { band: true, rhythm: true, need: 0.75 }, 1300)]),
  // L9: the performance take — one pass, no loops, scored and kept
  lv(1307, 0.8, [SONG('city-rain', { band: true, rhythm: true, need: 0.8, recital: true, chorus: true }, 1350), SONG('northern-lights', { band: true, rhythm: true, need: 0.8, recital: true }, 1350)]),
];

// ---------------------------------------------------------------- F2 drift: unaccompanied (701–705)

export const PITCH_LEVELS: VocalLevel[] = [
  // L4: fine tuning into a drone — within ±10 ¢ inside a second
  lv(701, 0.6, [
    { kind: 'fine-tune', seconds: 5, reference: 'during', at: 0.45, difficulty: 1050 },
    { kind: 'fine-tune', seconds: 5, reference: 'during', at: 0.3, difficulty: 1100 },
    { kind: 'fine-tune', seconds: 5, reference: 'during', at: 0.65, difficulty: 1100 },
  ]),
  // L5: the tonic again after a phrase, with nothing played between
  lv(702, 0.6, [
    { kind: 'drift-phrase', seconds: 8, reference: 'before', at: 0.3, steps: [0, 2, 4, 5, 7, 5, 4, 2, 0], difficulty: 1100 },
    { kind: 'drift-phrase', seconds: 9, reference: 'before', at: 0.3, steps: [0, 4, 7, 9, 7, 5, 4, 2, 0], difficulty: 1150 },
    { kind: 'drift-phrase', seconds: 9, reference: 'before', at: 0.35, steps: [0, -1, 2, 5, 4, 2, -1, 0], difficulty: 1200 },
  ]),
  // L6: eight bars of a folk song, unaccompanied
  lv(703, 0.62, [SONG('new-world', { band: false, rhythm: false, need: 0.6, drift: { max: 25, median: 25 } }, 1150), SONG('yonatan', { band: false, rhythm: false, need: 0.6, drift: { max: 25, median: 25 } }, 1150), SONG('michael-row', { band: false, rhythm: false, need: 0.6, drift: { max: 25, median: 25 } }, 1200)]),
  // L8: a minor song with chromatic notes, sixteen bars: the drift within 10 ¢
  lv(705, 0.6, [SONG('greensleeves', { band: false, rhythm: false, need: 0.6, tol: 40, drift: { max: 10, median: 15 } }, 1350), SONG('hevenu', { band: false, rhythm: false, need: 0.6, tol: 40, drift: { max: 10, median: 15 } }, 1400)]),
];

// ---------------------------------------------------------------- F14 standards (1400)

export const STANDARD_LEVELS: VocalLevel[] = [
  // L1: a blues head as written, swing 100
  lv(1401, 0.75, [SONG('blue-window', { band: true, rhythm: true, need: 0.75 }, 1300)]),
  // L2: a public-domain head, as written (the spirituals with our jazz chords)
  lv(1402, 0.75, [SONG('saints-jazz', { phrases: [0, 1], band: true, rhythm: true, need: 0.75 }, 1300), SONG('swing-low-jazz', { phrases: [0, 1], band: true, rhythm: true, need: 0.75 }, 1350)]),
  // L3: the same head interpreted — keep the long notes, move the rhythm
  lv(1403, 0.7, [SONG('saints-jazz', { phrases: [0, 1], band: true, rhythm: false, need: 0.65, interpret: true }, 1400), SONG('blue-window', { band: true, rhythm: false, need: 0.65, interpret: true }, 1450)]),
  // L4: a laid-back chorus — behind the beat, steadily
  lv(1404, 0.7, [SONG('corner-light', { band: true, rhythm: false, need: 0.65, feel: 'behind' }, 1450), SONG('saints-jazz', { phrases: [0, 1], band: true, rhythm: false, need: 0.65, feel: 'behind' }, 1450)]),
  // L5 (milestone Jazz Singer with scat L5): a ballad — long tones, one breath per phrase
  lv(1405, 0.75, [SONG('slow-harbor', { band: true, rhythm: false, need: 0.75, longNotes: 'steady' }, 1450), SONG('swing-low-jazz', { phrases: [0, 1], band: true, rhythm: false, need: 0.75, longNotes: 'steady', bpm: 66 }, 1500)]),
  // L7: a bossa — straight eighths, soft, no vibrato
  lv(1406, 0.75, [SONG('rio-gray', { band: true, rhythm: true, need: 0.75, longNotes: 'straight' }, 1500), SONG('city-rain', { band: true, rhythm: true, need: 0.75, longNotes: 'straight', phrases: [0, 1] }, 1450)]),
  // L8: a rhythm-changes head at 160, then 180
  lv(1407, 0.7, [SONG('fast-tracks', { band: true, rhythm: true, need: 0.7 }, 1550), SONG('fast-tracks', { band: true, rhythm: true, need: 0.7, bpm: 180 }, 1600), SONG('minor-street', { band: true, rhythm: true, need: 0.7 }, 1550)]),
];

// ---------------------------------------------------------------- F15 scat (1500)

const CALL = (bpm: number, call: number[], difficulty: number): Item => ({
  kind: 'time',
  seconds: (5 * 4 * 60) / bpm,
  reference: 'before',
  at: 0.4,
  time: { bpm, meter: 4, bars: 4, hits: call.map((x) => x + 8), feel: 'call', clickOn: [1, 3], call, answerAt: 8 },
  difficulty,
});
const SCAT = (mode: NonNullable<VocalItem['scat']>['mode'], chart: string, bpm: number, difficulty: number, loops = 1): Item => ({ kind: 'scat', seconds: 30, reference: 'before', scat: { mode, chart, style: 'swing', bpm, loops }, difficulty });
const BLUES = 'C7 | F7 | C7 | C7 | F7 | F7 | C7 | A7 | Dm7 | G7 | C7 A7 | Dm7 G7';
const TWO_FIVE = 'Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7';

export const SCAT_LEVELS: VocalLevel[] = [
  // L1: rhythmic scat on one note — copy the call (two bars), clicks on 2 and 4
  lv(1501, 0.6, [CALL(100, [0, 1, 1.67, 3], 1250), CALL(100, [0.67, 1.67, 2, 3, 4.67, 5], 1300), CALL(112, [0, 0.67, 1.67, 2.67, 4, 5.67, 6], 1350)]),
  // L4: guide tones — 3rds and 7ths through ii–V–I, half notes
  lv(1502, 0.6, [SCAT('guide', TWO_FIVE, 96, 1400), SCAT('guide', 'Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7', 104, 1450)]),
  // L5: chord-tone landing — free lines, a chord tone on beat 1 of every chord (milestone Jazz Singer)
  lv(1503, 0.58, [SCAT('landing', TWO_FIVE, 112, 1450), SCAT('landing', BLUES, 120, 1500)]),
  // L6: chromatic approach — land chord tones from a half step away
  lv(1504, 0.56, [SCAT('approach', TWO_FIVE, 112, 1550), SCAT('approach', BLUES, 126, 1600)]),
];

// ---------------------------------------------------------------- F6 agility: runs, turns, melisma, bebop lines (1600)

/** Full tempo (100 %) of a run: sixteenths at ♩80, 5⅓ notes a second. */
export const RUN_FULL_BPM = 80;
/**
 * A run heard, then sung back on one vowel, at `pct` % of full tempo: sixteenths on the pulse (count-in, click and
 * now-cue), graded by the melody grader (notes, timing, joins; lenient below 1300 like every sung melody).
 */
const RUN = (steps: number[], pct: number, shape: NonNullable<VocalItem['run']>['shape'], difficulty: number, at = 0.35): Item => {
  const bpm = Math.round((RUN_FULL_BPM * pct) / 100);
  return { kind: 'melody', seconds: Math.ceil((steps.length * 60) / bpm / 4) + 3, reference: 'before', at, steps, bpm, perBeat: 4, run: { pct, shape }, difficulty };
};
const UP5 = [0, 2, 4, 5, 7];
const DOWN5 = [7, 5, 4, 2, 0];
const UPDOWN9 = [0, 2, 4, 5, 7, 5, 4, 2, 0];
const DOWNUP9 = [7, 5, 4, 2, 0, 2, 4, 5, 7];
const MIN_PENTA_DOWN = [12, 10, 7, 5, 3, 0];
const MAJ_PENTA_9 = [0, 2, 4, 7, 9, 7, 4, 2, 0];
const RNB_LICK = [12, 10, 7, 5, 3, 5, 3, 0];
const BLUES_DOWN = [12, 10, 7, 6, 5, 3, 0];
const BLUES_UP = [0, 3, 5, 6, 7, 10, 12];
const GOSPEL_BLUES = [10, 12, 10, 7, 6, 5, 3, 0];
const TURN_1 = [0, 2, 0, -1, 0];
const TURN_5_RUN = [7, 9, 7, 5, 7, 5, 4, 2, 0];
const TURNS_UP = [2, 0, -1, 0, 5, 4, 2, 4, 9, 7, 5, 7];
const MELISMA_UP = [0, 2, 4, 5, 2, 4, 5, 7, 4, 5, 7, 9, 7];
const MELISMA_DOWN = [12, 11, 9, 7, 11, 9, 7, 5, 9, 7, 5, 4, 0];

/** Agility before the bebop lines (AUDIT-5 V-11): 5 → 9-note runs, pentatonic and blues runs, turns, melisma; 60 → 120 %. */
export const RUN_LEVELS: VocalLevel[] = [
  lv(1603, 0.6, [RUN(UP5, 60, 'run', 1200), RUN(DOWN5, 60, 'run', 1200), RUN(UP5, 80, 'run', 1250), RUN(DOWN5, 80, 'run', 1250)]),
  lv(1604, 0.58, [RUN(UP5, 100, 'run', 1300), RUN(DOWN5, 100, 'run', 1300), RUN(UP5, 120, 'run', 1350), RUN(DOWN5, 120, 'run', 1350)]),
  lv(1605, 0.58, [RUN(UPDOWN9, 60, 'run', 1300), RUN(DOWNUP9, 60, 'run', 1300), RUN(UPDOWN9, 80, 'run', 1350), RUN(DOWNUP9, 80, 'run', 1350)]),
  lv(1606, 0.56, [RUN(UPDOWN9, 100, 'run', 1400), RUN(DOWNUP9, 100, 'run', 1400), RUN(UPDOWN9, 120, 'run', 1450), RUN(DOWNUP9, 120, 'run', 1450)]),
  lv(1607, 0.56, [RUN(MIN_PENTA_DOWN, 80, 'penta', 1350, 0.3), RUN(MAJ_PENTA_9, 80, 'penta', 1400), RUN(MIN_PENTA_DOWN, 100, 'penta', 1400, 0.3), RUN(RNB_LICK, 120, 'penta', 1450, 0.3)]),
  lv(1608, 0.56, [RUN(BLUES_DOWN, 80, 'blues', 1400, 0.3), RUN(BLUES_UP, 100, 'blues', 1450, 0.3), RUN(GOSPEL_BLUES, 100, 'blues', 1450, 0.3), RUN(BLUES_DOWN, 120, 'blues', 1500, 0.3)]),
  lv(1609, 0.56, [RUN(TURN_1, 80, 'turn', 1400, 0.4), RUN(TURN_5_RUN, 80, 'turn', 1450), RUN(TURN_1, 100, 'turn', 1450, 0.4), RUN(TURNS_UP, 100, 'turn', 1500, 0.3)]),
  lv(1610, 0.55, [RUN(MELISMA_UP, 60, 'melisma', 1400, 0.3), RUN(MELISMA_DOWN, 80, 'melisma', 1450, 0.3), RUN(MELISMA_UP, 100, 'melisma', 1500, 0.3)]),
  lv(1611, 0.55, [RUN(MELISMA_DOWN, 100, 'melisma', 1500, 0.3), RUN(MELISMA_UP, 120, 'melisma', 1550, 0.3), RUN(MELISMA_DOWN, 120, 'melisma', 1550, 0.3)]),
];

export const AGILITY_LEVELS: VocalLevel[] = [
  lv(1601, 0.7, [SONG('bop-line', { band: true, rhythm: true, need: 0.7, tol: 45 }, 1450), SONG('bop-line-2', { band: true, rhythm: true, need: 0.7, tol: 45 }, 1500)]),
  lv(1602, 0.7, [SONG('bop-line', { band: true, rhythm: true, need: 0.7, tol: 45, bpm: 160 }, 1550), SONG('bop-line-2', { band: true, rhythm: true, need: 0.7, tol: 45, bpm: 160 }, 1600)]),
];

// ---------------------------------------------------------------- F1 breath (600)

const b72 = 60 / 72;
export const BREATH_LEVELS: VocalLevel[] = [
  // L2: 10 s without a reference; the last quarter graded double (steady to the end of the breath)
  lv(601, 0.6, [
    { kind: 'breath-hold', seconds: 10, reference: 'before', at: 0.45, more: { finalShare: 0.25 }, difficulty: 1000 },
    { kind: 'breath-hold', seconds: 12, reference: 'before', at: 0.55, more: { finalShare: 0.25 }, difficulty: 1050 },
  ]),
  // L3: a four-bar phrase on one breath, 72 bpm
  lv(602, 0.6, [
    { kind: 'breath-phrase', seconds: 10, reference: 'before', at: 0.3, steps: [0, 2, 4, 2, 0], noteSecs: [2, 2, 2, 2, 2].map((x) => x * b72), difficulty: 1050 },
    { kind: 'breath-phrase', seconds: 11, reference: 'before', at: 0.3, steps: [0, 4, 7, 4], noteSecs: [2, 2, 2, 4].map((x) => x * b72), difficulty: 1100 },
  ]),
  // L4: a breath plan — breathe at the marks, and only there
  lv(603, 0.58, [
    { kind: 'breath-plan', seconds: 16, reference: 'before', at: 0.3, steps: [0, 2, 4, 5, 7, 5, 4, 2, 4, 2, 0], noteSecs: Array(11).fill(1.2), more: { breathAfter: [3, 7] }, difficulty: 1150 },
    { kind: 'breath-plan', seconds: 16, reference: 'before', at: 0.3, steps: [0, 4, 7, 9, 7, 4, 5, 4, 2, 0], noteSecs: Array(10).fill(1.3), more: { breathAfter: [4] }, difficulty: 1200 },
  ]),
  // L5: a 12–16 s phrase at a ballad tempo; the last note in tune
  lv(604, 0.58, [{ kind: 'breath-phrase', seconds: 18, reference: 'before', at: 0.35, steps: [0, 2, 4, 7, 4, 2, 0], noteSecs: Array(7).fill(2), difficulty: 1250 }]),
  // L6: 20 s on one breath, fading to the end
  lv(605, 0.56, [{ kind: 'breath-phrase', seconds: 22, reference: 'before', at: 0.45, steps: [7, 5, 4, 2, 0], noteSecs: Array(5).fill(4), curve: 'decresc', difficulty: 1350 }]),
];

// ---------------------------------------------------------------- F3 range and registers (800)

export const RANGE_LEVELS: VocalLevel[] = [
  // L3: a siren across the break — smooth, no crack
  lv(801, 0.58, [
    { kind: 'siren', seconds: 5, reference: 'before', at: [0.15, 0.95], difficulty: 1150 },
    { kind: 'siren', seconds: 5, reference: 'before', at: [0.3, 1], difficulty: 1200 },
  ]),
  // L4: five notes through the break, three times: soft, medium, loud
  lv(802, 0.56, [{ kind: 'terraced-scale', seconds: 14, reference: 'before', at: 0.55, steps: [0, 2, 4, 5, 7, 0, 2, 4, 5, 7, 0, 2, 4, 5, 7], noteSecs: Array(15).fill(0.6), more: { reps: 3 }, difficulty: 1250 }]),
  // L5: the edge — a half step above the top of your range, held for two seconds (a soft goal; never strain)
  lv(803, 0.5, [{ kind: 'edge', seconds: 2.5, reference: 'before', at: 1, more: { above: 1 }, difficulty: 1300 }]),
  // L6: an octave and a fifth, legato, on one breath (an octave when the range is smaller)
  lv(804, 0.56, [
    { kind: 'breath-phrase', seconds: 10, reference: 'before', at: 0.05, steps: [0, 4, 7, 12, 16, 19, 16, 12, 7, 4, 0], noteSecs: Array(11).fill(0.7), difficulty: 1400 },
    { kind: 'breath-phrase', seconds: 8, reference: 'before', at: 0.1, steps: [0, 4, 7, 12, 7, 4, 0], noteSecs: Array(7).fill(0.7), difficulty: 1300 },
  ]),
];

// ---------------------------------------------------------------- F4 dynamics (900)

export const DYN_LEVELS: VocalLevel[] = [
  // L1: crescendo, decrescendo and the swell on one note (the ornament program's dynamics, as their own level)
  lv(901, 0.58, [
    { kind: 'dynamic', seconds: 5, reference: 'before', at: 0.4, curve: 'cresc', difficulty: 1100 },
    { kind: 'dynamic', seconds: 5, reference: 'before', at: 0.45, curve: 'decresc', difficulty: 1100 },
    { kind: 'dynamic', seconds: 6, reference: 'before', at: 0.5, curve: 'swell', difficulty: 1150 },
  ]),
  // L3: terraced — soft, medium, loud on three notes, the pitch staying put
  lv(902, 0.58, [
    { kind: 'terraced', seconds: 7, reference: 'before', at: 0.4, steps: [0, 2, 4], noteSecs: [1.6, 1.6, 1.6], more: { levels: [0, 1, 2] }, difficulty: 1200 },
    { kind: 'terraced', seconds: 7, reference: 'before', at: 0.5, steps: [4, 2, 0], noteSecs: [1.6, 1.6, 1.6], more: { levels: [0, 1, 2] }, difficulty: 1250 },
  ]),
  // L4: accents where they are marked, and nowhere else
  lv(903, 0.56, [
    { kind: 'accents', seconds: 7, reference: 'before', at: 0.35, steps: [0, 2, 4, 5, 7, 5, 4, 2], noteSecs: Array(8).fill(0.5), more: { accents: [true, false, false, true, false, false, true, false] }, difficulty: 1250 },
    { kind: 'accents', seconds: 7, reference: 'before', at: 0.35, steps: [0, 4, 7, 4, 2, 5, 9, 5], noteSecs: Array(8).fill(0.5), more: { accents: [false, true, false, false, false, true, false, true] }, difficulty: 1300 },
  ]),
  // L5: the arc of a phrase — louder to its peak note, softer after it
  lv(904, 0.56, [{ kind: 'arc', seconds: 10, reference: 'before', at: 0.3, steps: [0, 2, 4, 5, 7, 9, 7, 5, 4, 2, 0], noteSecs: Array(11).fill(0.7), more: { levels: [0, 0.4, 0.8, 1.2, 1.6, 2, 1.6, 1.2, 0.8, 0.4, 0] }, difficulty: 1350 }]),
];

// ---------------------------------------------------------------- F5 vibrato (1000)

export const VIB_LEVELS: VocalLevel[] = [
  // L4: jazz style — straight for two thirds of the note, then a narrow vibrato
  lv(1001, 0.58, [
    { kind: 'vibrato-jazz', seconds: 6, reference: 'before', at: 0.45, cueOn: 4, difficulty: 1300 },
    { kind: 'vibrato-jazz', seconds: 7.5, reference: 'before', at: 0.55, cueOn: 5, difficulty: 1350 },
  ]),
  // L5: vibrato only on the last note of each phrase
  lv(1002, 0.56, [
    { kind: 'vibrato-notes', seconds: 9, reference: 'before', at: 0.35, steps: [0, 2, 4, 2, 4, 5, 7, 4], noteSecs: [0.5, 0.5, 0.5, 1.8, 0.5, 0.5, 0.5, 1.8], vibNotes: [false, false, false, true, false, false, false, true], difficulty: 1350 },
    { kind: 'vibrato-notes', seconds: 9, reference: 'before', at: 0.4, steps: [7, 5, 4, 5, 4, 2, 0], noteSecs: [0.5, 0.5, 0.5, 1.8, 0.5, 0.5, 2.2], vibNotes: [false, false, false, true, false, false, true], difficulty: 1400 },
  ]),
  // L6: a terminal vibrato that widens a little to the end
  lv(1003, 0.56, [{ kind: 'vibrato-widen', seconds: 6, reference: 'before', at: 0.5, difficulty: 1400 }]),
  // L7: straight tone in close harmony — no vibrato while the chord sounds
  lv(1004, 0.58, [
    { kind: 'harmony-hold', seconds: 4, reference: 'during', at: 0.45, accompany: [-4, 3], more: { straight: true, tone: '3' }, difficulty: 1350 },
    { kind: 'harmony-hold', seconds: 4, reference: 'during', at: 0.5, accompany: [-7, -3, 2], more: { straight: true, tone: '5' }, difficulty: 1400 },
  ]),
  // L8: the same vibrato on five notes across the range
  lv(1005, 0.56, [{ kind: 'vibrato-register', seconds: 4, reference: 'before', at: [0.1, 0.3, 0.5, 0.7, 0.9], difficulty: 1450 }]),
];

// ---------------------------------------------------------------- F10 the singer's ear (1200)

const TONE = (accompany: number[], tone: string, at: number, difficulty: number): Item => ({ kind: 'harmony-hold', seconds: 4, reference: 'during', at, accompany, more: { tone }, difficulty });
export const EAR_LEVELS: VocalLevel[] = [
  // L4: a named chord tone of a sounding triad or seventh chord
  lv(1201, 0.6, [TONE([-4, 3], '3', 0.45, 1150), TONE([-7, -3], '5', 0.5, 1150), TONE([-10, -6, -3], '7', 0.5, 1200), TONE([-3, 4, 7], 'R', 0.35, 1200)]),
  // L6: tensions on demand over a voiced chord: 9, 11, 13, ♭9, ♯11
  lv(1202, 0.58, [TONE([-14, -10, -7, -3], '9', 0.55, 1350), TONE([-17, -14, -10, -7], '11', 0.55, 1400), TONE([-21, -11, -5, -2], '13', 0.6, 1400), TONE([-13, -9, -6, -3], '♭9', 0.55, 1450), TONE([-18, -14, -11, -7], '♯11', 0.6, 1500)]),
];

// ---------------------------------------------------------------- F11 harmony singing (1700)

const LINE = (extra: Partial<VocalItem>, difficulty: number): Item => ({ kind: 'harmony-line', seconds: 10, reference: 'during', at: 0.4, ...extra, difficulty });
export const HARMONY_MORE_LEVELS: VocalLevel[] = [
  // L6: backing vocals — an "oo" pad (two beats a note) under a lead the app plays
  lv(1701, 0.56, [LINE({ steps: [4, 5, 4, 2], melody: [7, 9, 9, 12, 7, 11, 7, 9], bpm: 76, perBeat: 0.5 }, 1350), LINE({ steps: [0, 2, 4, 2], melody: [4, 5, 5, 9, 7, 11, 5, 7], bpm: 76, perBeat: 0.5 }, 1400)]),
  // L7: the guide-tone line held while the bass moves (ii–V–I and on)
  lv(1702, 0.56, [
    LINE({ steps: [0, -1, 4, 7, 6, 5, 4], chords: [[-10, -3, 5], [-17, -10, -7], [-12, -5, -1], [-15, 0, 4], [-10, -3, 0], [-17, -1, 2], [-12, -5, -1]], bpm: 60, perBeat: 1, at: 0.45 }, 1450),
  ]),
  // L8: close harmony in three parts — you sing the middle part
  lv(1703, 0.55, [LINE({ steps: [4, 5, 2, 0, 5, 2, 4], chords: [[0, 7], [0, 9], [-1, 7], [-3, 4], [0, 9], [-1, 5], [0, 7]], bpm: 60, perBeat: 1, at: 0.4 }, 1500)]),
];

// ---------------------------------------------------------------- SPEC-VOICE-2 §4.7.4 harmony entry (stage 10d)

/** A harmony item on a generated line (`harmonyLine`): a fresh line every session (`sessionHarmonyItem`); the line in
 *  the catalogue is the one of seed `k` (for the level list, range fit and the tests). One note a beat. 2421 holds the
 *  tonic for the whole line (graded as a hold); 2423–2425 are by ear (the staff stays empty while singing). */
const GEN = (g: HarmonyGen, k: number, bpm: number, difficulty: number): Item => {
  const h = harmonyLine(k, g);
  const beats = h.melody.length;
  return { kind: 'harmony-line', seconds: Math.ceil((beats * 60) / bpm) + 1, reference: 'during', at: g.gen === 3 ? 0.55 : 0.35, ...h, bpm, perBeat: isHoldGen(g) ? 1 / beats : 1, harmonyGen: g, difficulty };
};
export const HARMONY_ENTRY_LEVELS: VocalLevel[] = [
  // T2: hold the tonic while the other voice moves by step
  lv(2421, 0.6, [GEN({ gen: 1 }, 1, 66, 880), GEN({ gen: 1 }, 2, 72, 900), GEN({ gen: 1 }, 3, 76, 920)]),
  // T2 (owner 2026-12-04): hold the 5th while the other voice moves — both readings, mixed: (A) the third, fifth and
  // octave above the held note; (B) the tonic triad's degrees 3, 5 and 8
  lv(2422, 0.6, [GEN({ gen: 5, reading: 'A' }, 1, 66, 930), GEN({ gen: 5, reading: 'B' }, 2, 66, 940), GEN({ gen: 5, reading: 'A' }, 3, 72, 950), GEN({ gen: 5, reading: 'B' }, 4, 72, 960)]),
  // T3, by ear: a diatonic third above a line moving by step (major)
  lv(2423, 0.58, [GEN({ gen: 2 }, 1, 66, 1080), GEN({ gen: 2 }, 2, 72, 1100), GEN({ gen: 2 }, 3, 76, 1120)]),
  // T4, by ear: a third or a sixth below a line with skips (major)
  lv(2424, 0.58, [GEN({ gen: 3, below: 3 }, 1, 66, 1160), GEN({ gen: 3, below: 6 }, 2, 66, 1180), GEN({ gen: 3, below: 3 }, 3, 72, 1180), GEN({ gen: 3, below: 6 }, 4, 72, 1200)]),
  // T5, by ear: a third above a line with leaps up to a fifth (minor)
  lv(2425, 0.56, [GEN({ gen: 4 }, 1, 66, 1280), GEN({ gen: 4 }, 2, 72, 1300), GEN({ gen: 4 }, 3, 76, 1320)]),
];

// ---------------------------------------------------------------- F12 inflections (1800)

const INF = (shape: 'scoop' | 'fall' | 'bend' | 'ghost', at: number, difficulty: number, steps?: number[]): Item => ({ kind: 'inflect', seconds: 3, reference: 'before', at, more: { shape }, ...(steps ? { steps, noteSecs: steps.map(() => 0.5) } : {}), difficulty });
export const INFLECT_LEVELS: VocalLevel[] = [
  // L4: an intentional scoop into the note, and a fall-off at its end
  lv(1801, 0.56, [INF('scoop', 0.45, 1350), INF('scoop', 0.6, 1350), INF('fall', 0.55, 1400), INF('fall', 0.4, 1400)]),
  // L5: the blue-note bend (♭3 toward 3), and a ghosted note
  lv(1802, 0.55, [INF('bend', 0.45, 1450), INF('bend', 0.55, 1450), INF('ghost', 0.4, 1450, [0, 2, 4]), INF('ghost', 0.4, 1500, [7, 5, 4])]),
];

// ---------------------------------------------------------------- F9 sight-singing (1900) and F8 arpeggios (2000)

const SIGHTX = (steps: number[], durs: number[], bpm: number, difficulty: number, clef?: 'bass'): Item => ({ kind: 'sight', seconds: 12, reference: 'before', at: 0.3, steps, durs, bpm, ...(clef ? { more: { clef } } : {}), difficulty });
export const SIGHT_MORE_LEVELS: VocalLevel[] = [
  // L6: bass clef for low voices (the same reading as L3–L5)
  lv(1901, 0.56, SIGHT_LEVELS.slice(2, 5).map((l, k) => ({ ...l.items[k], more: { clef: 'bass' as const } })).map(({ id: _id, level: _lv, ...it }) => it)),
  // L7: chromatic neighbours and passing notes
  lv(1902, 0.55, [
    SIGHTX([0, 2, 4, 5, 6, 7, 9, 7, 6, 7], [1, 1, 1, 0.5, 0.5, 1, 1, 0.5, 0.5, 2], 76, 1450),
    SIGHTX([7, 6, 7, 4, 3, 4, 0, 1, 2, 0], [1, 0.5, 0.5, 1, 0.5, 0.5, 1, 0.5, 0.5, 2], 76, 1500),
    SIGHTX([0, 3, 2, 3, 5, 6, 7, 8, 7, 5, 3, 0], [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 1, 1, 1, 1, 2], 80, 1550),
  ]),
];
export const ARPEGGIO_LEVELS: VocalLevel[] = [
  // Arpeggios as a technical exercise (RSL lists them): triads, sevenths, ninths
  lv(2001, 0.6, [
    { kind: 'melody', seconds: 7, reference: 'before', at: 0.2, steps: [0, 4, 7, 12, 7, 4, 0], difficulty: 1150 },
    { kind: 'melody', seconds: 7, reference: 'before', at: 0.2, steps: [0, 3, 7, 12, 7, 3, 0], difficulty: 1150 },
    { kind: 'melody', seconds: 8, reference: 'before', at: 0.15, steps: [0, 4, 7, 10, 12, 10, 7, 4, 0], difficulty: 1250 },
    { kind: 'melody', seconds: 8, reference: 'before', at: 0.15, steps: [0, 3, 7, 10, 12, 10, 7, 3, 0], difficulty: 1250 },
    { kind: 'melody', seconds: 9, reference: 'before', at: 0.1, steps: [0, 4, 7, 11, 14, 11, 7, 4, 0], difficulty: 1350 },
  ]),
];

// ---------------------------------------------------------------- F15 scat, further (1505–1506)

export const SCAT_MORE_LEVELS: VocalLevel[] = [
  // L8: tensions in the line — the 9 and the 13 on dominants, ♯11 on major sevenths, on strong beats
  lv(1505, 0.56, [SCAT('tensions', 'Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 | A7 | Dm7 | G7', 112, 1600), SCAT('tensions', BLUES, 120, 1650)]),
  // L9: style — a bossa (straight) and a minor blues (swing), landing on chord tones in each
  lv(1506, 0.56, [{ ...SCAT('landing', 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7b9 | Dm7 | G7', 120, 1600), scat: { mode: 'landing', chart: 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7b9 | Dm7 | G7', style: 'bossa', bpm: 120 } }, SCAT('landing', 'Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7', 120, 1650)]),
];

// ---------------------------------------------------------------- P2: the levels left out of the first build

const P2SCAT = (sc: NonNullable<VocalItem['scat']>, difficulty: number): Item => ({ kind: 'scat', seconds: 30, reference: 'before', scat: sc, difficulty });
const MICRO = (steps: number[], difficulty: number, at = 0.4): Item => ({ kind: 'micro', seconds: steps.length * 0.85 + 1, reference: 'before', at, steps, noteSecs: steps.map(() => 0.85), difficulty });

/** F2 L7: chromatic neighbours, then the quarter tones of the maqam (Rast, Bayati, Sikah) — each note on its own syllable. */
export const MICRO_LEVELS: VocalLevel[] = [lv(704, 0.55, [MICRO([0, 1, 0, -1, 0], 1250), MICRO([0, 2, 3.5, 5, 3.5, 2, 0], 1350), MICRO([0, 1.5, 3, 5, 3, 1.5, 0], 1400), MICRO([0, 1.5, 3.5, 1.5, 0], 1450)])];

/** F9 L8–L9: reading over the band (the melody is never played), then jazz lead sheets with chord symbols. */
export const READ_LEVELS: VocalLevel[] = [
  lv(1903, 0.55, [SONG('read-first-light', { band: true, rhythm: true, need: 0.55, read: 'band' }, 1300), SONG('read-quiet-road', { band: true, rhythm: true, need: 0.55, read: 'band' }, 1300), SONG('read-grey-morning', { band: true, rhythm: true, need: 0.55, read: 'band' }, 1350), SONG('read-three-steps', { band: true, rhythm: true, need: 0.55, read: 'band' }, 1350)]),
  lv(1904, 0.55, [SONG('lead-night-walk', { band: true, rhythm: true, need: 0.55, read: 'lead' }, 1450), SONG('lead-corner-swing', { band: true, rhythm: true, need: 0.55, read: 'lead' }, 1500), SONG('lead-late-train', { band: true, rhythm: true, need: 0.55, read: 'lead' }, 1500)]),
];

/** F13 L8: my song — the singer's own recording, its melody taken from the audio on the device. */
export const MY_SONG_LEVELS: VocalLevel[] = [lv(1308, 0.7, [{ kind: 'song', seconds: 60, reference: 'before', song: { id: 'mine', band: true, rhythm: true, need: 0.7, mine: true }, difficulty: 1300 }])];

/** F14 L6 colla voce, L9 a full AABA (the last A interpreted), L10 a blues in call and response with falls. */
export const STANDARD_MORE_LEVELS: VocalLevel[] = [
  // P3: the first phrase colla voce (the band's groove stretched to the singer), then a count-in and back on the bar.
  // Item 3 (P3 follow-up): a free section in the middle — A free, A in time, the bridge free, the last A in time.
  lv(1408, 0.7, [{ ...SONG('slow-harbor', { band: true, rhythm: true, need: 0.7, freeUntil: 1 }, 1500), seconds: 40 }, { ...SONG('corner-light', { band: true, rhythm: true, need: 0.7, freeUntil: 1 }, 1550), seconds: 30 }, { ...SONG('lantern-street', { band: true, rhythm: true, need: 0.7, freeUntil: 1, freeAgain: { from: 2, until: 3 } }, 1600), seconds: 100 }]),
  // P3: the rubato verse (colla voce) → a count-in → the AABA chorus in time; then the last A interpreted.
  lv(1409, 0.72, [{ ...SONG('lantern-street-verse', { band: true, rhythm: true, need: 0.72, freeUntil: 2 }, 1600), seconds: 85 }, SONG('lantern-street', { band: true, rhythm: true, need: 0.72, interpretFrom: 3 }, 1650)]),
  lv(1410, 0.7, [SONG('call-and-answer', { band: true, rhythm: true, need: 0.7, falls: true }, 1600), SONG('call-and-answer', { band: true, rhythm: true, need: 0.7, falls: true, bpm: 120 }, 1650)]),
];

/** F15 L2 motif, L3 embellishing a head, L7 bebop syllable accents, L10 trading twos and fours. */
export const SCAT_P2_LEVELS: VocalLevel[] = [
  lv(1507, 0.56, [
    P2SCAT({ mode: 'motif', chart: 'Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7', style: 'swing', bpm: 100, cell: [[0, 0, 1], [1, 2, 1], [2, 4, 2]] }, 1300),
    P2SCAT({ mode: 'motif', chart: 'Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7', style: 'swing', bpm: 112, cell: [[0.5, 7, 0.5], [1, 9, 1], [2, 4, 2]] }, 1350),
  ]),
  lv(1508, 0.6, [SONG('saints-jazz', { phrases: [0, 1], band: true, rhythm: false, need: 0.55, embellish: true }, 1400), SONG('blue-window', { band: true, rhythm: false, need: 0.55, embellish: true }, 1450)]),
  lv(1509, 0.65, [SONG('bop-line', { band: true, rhythm: true, need: 0.65, tol: 45, bop: true }, 1550), SONG('bop-line-2', { band: true, rhythm: true, need: 0.65, tol: 45, bop: true }, 1600)]),
  lv(1510, 0.56, [P2SCAT({ mode: 'trade', chart: BLUES, style: 'swing', bpm: 140, turn: 2 }, 1600), P2SCAT({ mode: 'trade', chart: BLUES, style: 'swing', bpm: 160, turn: 4, loops: 2 }, 1700)]),
  // AUDIT-DEPTH-3 C2: the head embellished as written — approaches, then enclosures, into every bar (in time, measured).
  lv(1511, 0.6, [SONG('saints-jazz', { phrases: [0, 1], band: true, rhythm: true, need: 0.6, written: 'approach' }, 1380), SONG('blue-window', { band: true, rhythm: true, need: 0.6, written: 'approach' }, 1420), SONG('slow-harbor', { band: true, rhythm: true, need: 0.6, written: 'enclose' }, 1500)]),
];

// ---------------------------------------------------------------- P3: the ear and first-song topics as sung levels

/** An echo: the app plays the line (its own rhythm), the singer sings it back. */
const ECHO = (steps: number[], beats: number[], bpm: number, difficulty: number, at = 0.35, song?: string): Item => ({
  kind: 'melody',
  seconds: Math.round((beats.reduce((a, b) => a + b, 0) * 60) / bpm + 3),
  reference: 'before',
  at,
  steps,
  noteSecs: beats.map((b) => (b * 60) / bpm),
  ear: { mode: 'echo', ...(song ? { song } : {}) },
  difficulty,
});
/** An interval from a given note: only the first note is played; the singer sings it, then the named interval. */
const IVL = (semis: number, at: number, difficulty: number): Item => ({ kind: 'leap', seconds: 5, reference: 'before', at, steps: [0, semis], ear: { mode: 'interval' }, difficulty });
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const deg = (i: number) => 12 * Math.floor(i / 7) + MAJOR[((i % 7) + 7) % 7];
/** Audiation: a motif moves by step bar by bar; two bars are played, the third (never played) is sung. */
const AUD = (motif: number[], start: number, dir: 1 | -1, bpm: number, difficulty: number): Item => {
  const bar = (j: number) => motif.map((x) => deg(start + j * dir + x));
  const sec = 60 / bpm;
  const lead = [...bar(0), ...bar(1)];
  return { kind: 'melody', seconds: Math.round(motif.length * sec + 3), reference: 'before', at: 0.4, steps: bar(2), noteSecs: motif.map(() => sec), ear: { mode: 'audiate', lead, leadSecs: lead.map(() => sec) }, difficulty };
};
/** F13 L1: the first phrase of a level-1 songbook song (public domain), repeated notes joined into one (the echo is pitch-graded). */
function songEcho(id: string, difficulty: number): Item {
  const s = SONGBOOK.find((x) => x.id === id)!;
  const end = s.phrases[0] ?? s.melody.split('|').length;
  const steps: number[] = [];
  const beats: number[] = [];
  let rest = true;
  for (const n of songNotes(s)) {
    if (n.bar >= end) break;
    if (n.semi === null) {
      rest = true;
      continue;
    }
    if (!rest && steps.length && steps[steps.length - 1] === n.semi) beats[beats.length - 1] += n.beats;
    else {
      steps.push(n.semi);
      beats.push(n.beats);
    }
    rest = false;
  }
  return ECHO(steps, beats, 96, difficulty, 0.3, id);
}

export const EAR_P3_LEVELS: VocalLevel[] = [
  // F10 L1: echo short melodies, two bars with their rhythm, growing
  lv(1203, 0.6, [ECHO([0, 2, 4, 2, 0], [1, 1, 1, 1, 2], 100, 1000), ECHO([0, 4, 7, 4, 5, 2, 0], [1, 1, 1, 0.5, 0.5, 1, 2], 100, 1050), ECHO([0, -1, 0, 2, 4, 2, 4, 7], [0.5, 0.5, 1, 1, 0.5, 0.5, 1, 2], 96, 1100), ECHO([7, 5, 4, 2, 4, 0, -3, 0], [1, 0.5, 0.5, 1, 1, 1, 1, 2], 96, 1150)]),
  // F10 L3: intervals up and down from a given note (sing-intervals L1–4)
  lv(1204, 0.6, [IVL(4, 0.3, 1000), IVL(7, 0.25, 1050), IVL(-3, 0.6, 1100), IVL(-5, 0.65, 1150), IVL(9, 0.2, 1200), IVL(-8, 0.7, 1250)]),
  // F10 L5: audiation — hear two bars of a sequence, sing the third that is not played
  lv(1205, 0.6, [AUD([0, 1, 2, 0], 0, 1, 88, 1350), AUD([0, 2, 1], 0, 1, 88, 1400), AUD([2, 1, 0], 4, -1, 88, 1400), AUD([0, 2, 4, 2], 4, -1, 84, 1450)]),
  // AUDIT-CONTENT-THEORY §ב.5: sung intervals beyond the sixth — sevenths and the octave, up and down
  lv(1206, 0.6, [IVL(10, 0.2, 1300), IVL(12, 0.1, 1300), IVL(11, 0.15, 1350), IVL(-10, 0.8, 1350), IVL(-12, 0.9, 1400), IVL(-11, 0.85, 1450)]),
  // …then the ninths (a minor-9th leap is the hardest); the octave down keeps the level open to a one-octave range
  lv(1207, 0.58, [IVL(14, 0.05, 1400), IVL(-14, 0.95, 1450), IVL(13, 0.05, 1450), IVL(-13, 0.95, 1500), IVL(-12, 0.9, 1400)]),
];
/** F13 L1: echo one phrase of a level-1 public-domain song. */
export const SONG_ECHO_LEVELS: VocalLevel[] = [lv(1309, 0.6, [songEcho('jacques', 950), songEcho('mary', 1000), songEcho('yonatan', 1000), songEcho('london', 1050)])];

/**
 * AUDIT-CONTENT-THEORY §ז.2, the first steps (2100): posture with a note held over a sounding drone, the same note
 * through a lip trill or a straw (semi-occluded, measured like any hold), then sliding onto the drone from either side —
 * the help for a singer who cannot yet match a pitch. Low in the range, short, every item with the reference sounding.
 */
export const FIRST_LEVELS: VocalLevel[] = [
  lv(2101, 0.55, [
    { kind: 'hold', seconds: 2, reference: 'during', at: 0.3, difficulty: 700 },
    { kind: 'hold', seconds: 3, reference: 'during', at: 0.35, difficulty: 720 },
    { kind: 'hold', seconds: 3, reference: 'during', at: 0.4, difficulty: 740 },
  ]),
  lv(2102, 0.55, [
    { kind: 'hold', seconds: 3, reference: 'during', at: 0.3, difficulty: 740 },
    { kind: 'hold', seconds: 4, reference: 'during', at: 0.4, difficulty: 760 },
    { kind: 'hold', seconds: 4, reference: 'during', at: 0.35, difficulty: 780 },
  ]),
  lv(2103, 0.55, [
    { kind: 'glide', seconds: 3, reference: 'before', at: 0.3, steps: [0, 2], difficulty: 800 },
    { kind: 'glide', seconds: 3, reference: 'before', at: 0.45, steps: [0, -2], difficulty: 820 },
    { kind: 'glide', seconds: 3, reference: 'before', at: 0.3, steps: [0, 4], difficulty: 850 },
    { kind: 'glide', seconds: 3, reference: 'before', at: 0.5, steps: [0, -4], difficulty: 870 },
  ]),
];

/** Every new level of the families. */
export const NEW_LEVELS: VocalLevel[] = [...TIME_ENTRY_LEVELS, ...HARMONY_ENTRY_LEVELS, ...AUDIT7_VOICE_LEVELS, ...VOICE_TOP_LEVELS, ...FIRST_LEVELS, ...EAR_P3_LEVELS, ...SONG_ECHO_LEVELS, ...MICRO_LEVELS, ...READ_LEVELS, ...MY_SONG_LEVELS, ...STANDARD_MORE_LEVELS, ...SCAT_P2_LEVELS, ...SIGHT_MORE_LEVELS, ...ARPEGGIO_LEVELS, ...SCAT_MORE_LEVELS, ...BREATH_LEVELS, ...PITCH_LEVELS, ...RANGE_LEVELS, ...DYN_LEVELS, ...VIB_LEVELS, ...TIME_LEVELS, ...EAR_LEVELS, ...SONG_LEVELS, ...STANDARD_LEVELS, ...SCAT_LEVELS, ...RUN_LEVELS, ...AGILITY_LEVELS, ...HARMONY_MORE_LEVELS, ...INFLECT_LEVELS];

// ---------------------------------------------------------------- the families

export interface VoiceFamily {
  id: string;
  title: Bi;
  /** Level numbers in teaching order (old ones re-homed, new ones). */
  refs: number[];
  /** The stage the family's first levels belong to (VOICE_CURRICULUM §8). */
  stage: 'A' | 'B' | 'C' | 'D';
  /** P3 (v1 only): levels put in front of the family after placement starts were saved. SPEC-VOICE-2 §6.2: 0 in every
   *  family in the new order; the old value lives only in VOICE_ORDER_V1. */
  before?: number;
}

const nums = (base: number, levels: VocalLevel[]) => levels.map((_, i) => base + i + 1);
/** `a` moved to just before `b` (SPEC-VOICE-2 §4.2 order changes). */
const inFront = (refs: number[], a: number, b: number): number[] => {
  const out = refs.filter((x) => x !== a);
  out.splice(out.indexOf(b), 0, a);
  return out;
};

/**
 * The 15 families + Barry Harris, in teaching order (= path order: the first ones open first). AUDIT-6 V-W1: each
 * family's levels follow their items' ratings (levelPlacement.voiceItemRating) — arpeggios after the first scales (RSL
 * G1–G3), Barry Harris's lines (308–310) before the harder rule levels; small inversions (the singer's leaps) stay
 * in their curated place and the path keeps the family rising (levelPlacement.monotoneFamily).
 * Step ids (`vocal:<n>`) are unchanged; only the order moved.
 * SPEC-VOICE-2 §4.2 (2026-12-03): v-ear, v-range, v-time, v-agility, v-first and v-sight reordered so no level is lifted
 * a tier by monotoneFamily; no `before` (§6.2: saved starts are translated through VOICE_ORDER_V1).
 */
const ALL_VOICE_FAMILIES: VoiceFamily[] = [
  // The on-ramp first (owner: "every great jazz singer can sing a simple song perfectly — start here"), with the breath.
  // P2 levels sit where they teach (my song before the performance take); old levels keep opening by number.
  // P3: F13 L1 (echo one phrase of a simple song) opens the family.
  { id: 'v-songs', title: { en: 'Songs with the band', he: 'שירים עם להקה' }, refs: [1309, ...SONG_LEVELS.slice(0, -1).map((l) => l.level), 1308, ...SONG_LEVELS.slice(-1).map((l) => l.level)], stage: 'A' },
  { id: 'v-breath', title: { en: 'Breath & sustain', he: 'נשימה והחזקה' }, refs: [1, ...BREATH_LEVELS.map((l) => l.level)], stage: 'A' },
  { id: 'v-pitch', title: { en: 'Pitch & intonation', he: 'גובה ואינטונציה' }, refs: [2, 7, ...PITCH_LEVELS.map((l) => l.level), 704], stage: 'A' },
  { id: 'v-range', title: { en: 'Range & registers', he: 'מנעד ורגיסטרים' }, refs: [6, 4, ...RANGE_LEVELS.map((l) => l.level)], stage: 'A' },
  // AUDIT-CONTENT-THEORY §ב.5: the family opened on its hardest level (old ladder 9, 16ths at ♩66–80); it now sits after
  // the swing and on-top / laid-back levels, and the family opens on the click.
  // SPEC-VOICE-2 §4.7.2: the T0–T2 entry (2411–2416, built ones only) opens the family, in PLANNED_ORDER's order.
  { id: 'v-time', title: { en: 'Time feel', he: 'תחושת זמן' }, refs: [...TIME_ENTRY_LEVELS.map((l) => l.level), 1101, 1102, 1103, 9, 1104, 1105, 1108, 1106, 1109, 1107, 1110, 1111, 1112, 1113], stage: 'A' },
  // P3: F10 L1 echo, L3 intervals and L5 audiation as sung levels, where the plan puts them (L2 = ladder 8).
  // §ב.5: sevenths, the octave and ninths after the tensions (appended: saved placement starts keep their levels).
  { id: 'v-ear', title: { en: "The singer's ear", he: 'האוזן של הזמר' }, refs: [1203, 1204, 1201, 8, 1206, 1205, 1202, 1207], stage: 'A' },
  { id: 'v-dyn', title: { en: 'Dynamics', he: 'דינמיקה' }, refs: [901, 5, ...DYN_LEVELS.slice(1).map((l) => l.level)], stage: 'B' },
  { id: 'v-scale', title: { en: 'Scales & modes', he: 'סולמות ומודוסים בשירה' }, refs: [101, 102, ...ARPEGGIO_LEVELS.map((l) => l.level), 103, 104, 105, 107, 106, ...nums(100, MODE_LEVELS).slice(7)], stage: 'B' },
  { id: 'v-sight', title: { en: 'Sight-singing', he: 'שירה מתווים' }, refs: [401, 402, 403, 1903, 404, 1901, 1904, ...nums(400, SIGHT_LEVELS).slice(4), 1902], stage: 'B' },
  { id: 'v-vib', title: { en: 'Vibrato control', he: 'שליטה בוויברטו' }, refs: [3, 10, 1001, 1002, 1004, 11, 1003, 1005], stage: 'B' },
  // AUDIT-5 V-11: runs, turns and melisma (60 → 120 %) before the two bebop lines, which stay the top levels.
  { id: 'v-agility', title: { en: 'Agility & bebop lines', he: 'גמישות וקווי ביבופ' }, refs: inFront([...RUN_LEVELS, ...AGILITY_LEVELS].map((l) => l.level), 1607, 1606), stage: 'C' },
  { id: 'v-harmony', title: { en: 'Harmony singing', he: 'שירה בהרמוניה' }, refs: [2421, 2422, 201, 202, 2423, 2424, 203, 204, 2425, 1701, 205, 1702, 1703], stage: 'B' },
  { id: 'v-inflect', title: { en: 'Ornaments & inflections', he: 'קישוטים וגוונים' }, refs: [501, 502, 1801, 503, 1802, 504], stage: 'C' },
  { id: 'v-standards', title: { en: 'Standards & ballads', he: 'סטנדרטים ובלדות' }, refs: [1401, 1402, 1403, 1404, 1405, 1406, 1408, 1407, 1409, 1410], stage: 'C' },
  { id: 'v-scat', title: { en: 'Scat & improvisation', he: 'סקאט ואלתור' }, refs: [1501, 1507, 1508, 1511, 1502, 1503, 1504, 1509, 1505, 1506, 1510], stage: 'C' },
  // AUDIT-CONTENT-THEORY §ז.2: the first steps open the voice path (VOICE_LATER puts them first; listed here so Barry
  // Harris stays last in the list).
  // STAGE C (AUDIT-6 §3.5): the top ladder — altered arpeggios, wide leaps, runs, quick study, one part from the score,
  // style studies, scat on rhythm changes, the top of the range (voiceTop.ts; placed by VOICE_TOP_PLACEMENT).
  ...VOICE_TOP_FAMILIES,
  // AUDIT-7 (#2, #8, #9): the singer's jazz entry, improvising outside jazz, pop and theatre style (voiceAudit7.ts).
  ...AUDIT7_VOICE_FAMILIES,
  // AUDIT-7 #8: four more measured first steps (match a note, a rhythm sung back, five notes echoed, a four-bar song).
  { id: 'v-first', title: { en: 'First steps', he: 'צעדים ראשונים' }, refs: inFront([...FIRST_LEVELS, ...FIRST_MORE_LEVELS].map((l) => l.level), 2104, 2103), stage: 'A' },
  { id: 'v-barry', title: { en: 'Barry Harris lines', he: 'קווים של בארי האריס' }, refs: [301, 303, 302, 308, 304, 309, 310, 305, 306, 307], stage: 'D' },
];
/** The families as shown: levels hidden until verified (verifiedContent.ts) left out; saved progress keeps their refs. */
export const VOICE_FAMILIES: VoiceFamily[] = ALL_VOICE_FAMILIES.map((f) => (f.refs.every(vocalVerified) ? f : { ...f, refs: f.refs.filter(vocalVerified) })).filter((f) => f.refs.length > 0);

/**
 * SPEC-VOICE-2 §6.2: a frozen copy of the families' `refs` and `before` as the live build stored starts against them
 * (VOICE_FAMILIES after the verified filter; identical at cfe0936b and fd3d47f6). A v1 start (`ax:voice:starts`,
 * settings.drillStart) is a place in this order; it is translated read-only into the new order. Never edit.
 */
export const VOICE_ORDER_V1: Readonly<Record<string, { refs: readonly number[]; before?: number }>> = {
  'v-songs': { refs: [1309, 1301, 1302, 1303, 1304, 1305, 1306, 1308, 1307], before: 1 },
  'v-breath': { refs: [1, 601, 602, 603, 604, 605] },
  'v-pitch': { refs: [2, 7, 701, 702, 703, 705, 704] },
  'v-range': { refs: [4, 6, 801, 802, 803, 804] },
  'v-time': { refs: [1101, 1102, 1103, 1104, 1105, 9, 1108, 1106, 1109, 1107, 1110, 1111, 1112, 1113] },
  'v-ear': { refs: [1203, 8, 1204, 1201, 1205, 1202, 1206, 1207], before: 1 },
  'v-dyn': { refs: [901, 5, 902, 903, 904] },
  'v-scale': { refs: [101, 102, 2001, 103, 104, 105, 107, 106, 108] },
  'v-sight': { refs: [401, 402, 403, 404, 1903, 1901, 1904, 405, 1902] },
  'v-vib': { refs: [3, 10, 1001, 1002, 1004, 11, 1003, 1005] },
  'v-agility': { refs: [1603, 1604, 1605, 1606, 1607, 1608, 1609, 1610, 1611, 1601, 1602], before: 9 },
  'v-harmony': { refs: [201, 202, 203, 204, 1701, 205, 1702, 1703] },
  'v-inflect': { refs: [501, 502, 1801, 503, 1802, 504] },
  'v-standards': { refs: [1401, 1402, 1403, 1404, 1405, 1406, 1408, 1407, 1409, 1410] },
  'v-scat': { refs: [1501, 1507, 1508, 1511, 1502, 1503, 1504, 1509, 1505, 1506, 1510] },
  'v-arp2': { refs: [2201, 2202, 2203] },
  'v-leaps': { refs: [2211, 2212, 2213] },
  'v-runs': { refs: [2221, 2222, 2223] },
  'v-quick': { refs: [2231, 2232, 2233] },
  'v-part': { refs: [2241, 2242, 2243] },
  'v-style': { refs: [2251, 2252, 2253] },
  'v-scat2': { refs: [2261, 2262, 2263] },
  'v-top': { refs: [2271, 2272, 2273] },
  'v-jazz1': { refs: [2301, 2302, 2303, 2304] },
  'v-impro': { refs: [2311, 2312, 2313, 2314] },
  'v-pop': { refs: [2321, 2322, 2323, 2324, 2325] },
  'v-first': { refs: [2101, 2102, 2103, 2104, 2105, 2106, 2107] },
  'v-barry': { refs: [301, 303, 302, 308, 304, 310, 305, 306, 307] },
};

/**
 * SPEC-VOICE-2 §4.2 / §6.2: the new order of the families whose planned levels (2401–2455, §7 stage 10) are not built yet.
 * Places in `ax:voice2:starts` rows count in this order, so a start saved now keeps its meaning when those levels land.
 * Every other family's order is its full list (`ALL_VOICE_FAMILIES`, before the verified filter).
 */
const PLANNED_ORDER: Record<string, number[]> = {
  'v-time': [2411, 2412, 2413, 2414, 2415, 2416, 1101, 1102, 1103, 9, 1104, 1105, 1108, 1106, 1109, 1107, 1110, 1111, 1112, 1113],
  'v-dyn': [2407, 2405, 901, 2406, 5, 902, 903, 904, 2410],
  'v-vib': [3, 2408, 10, 1001, 2409, 1002, 1004, 11, 1003, 1005],
  'v-sight': [2431, 2433, 2432, 2434, 401, 402, 403, 2435, 2436, 1903, 2437, 2438, 404, 2439, 1901, 2440, 1904, 2441, 405, 1902],
  'v-harmony': [2421, 2422, 201, 202, 2423, 2424, 203, 204, 2425, 1701, 205, 1702, 1703],
  'v-impro': [2311, 2312, 2313, 2451, 2452, 2455, 2314, 2453, 2454],
  'v-artic': [2401, 2402, 2403, 2404],
};
/** §6.2: the order `ax:voice2:starts` places count in (the shown family is this list without unbuilt / hidden levels). */
export const voiceOrderV2 = (familyId: string): readonly number[] => PLANNED_ORDER[familyId] ?? ALL_VOICE_FAMILIES.find((f) => f.id === familyId)?.refs ?? [];
const shownRefs = (familyId: string): readonly number[] => VOICE_FAMILIES.find((f) => f.id === familyId)?.refs ?? [];

/**
 * §6.2 (review of stages 1–3): the refs of the v2 orders that were NOT built (shown) when versioned starts shipped —
 * the planned 2401–2455 (§7 stage 10) and the levels hidden until verified. Frozen: a level unbuilt when a start op is
 * written never becomes placed by that op (`voicePlaceableBy`). Never edit; add a release time to VOICE2_BUILT_SINCE.
 */
export const VOICE2_UNBUILT_AT_V2: ReadonlySet<number> = new Set([
  309, 2401, 2402, 2403, 2404, 2405, 2406, 2407, 2408, 2409, 2410, 2411, 2412, 2413, 2414, 2415, 2416, 2421, 2422, 2423, 2424, 2425, 2431, 2432, 2433,
  2434, 2435, 2436, 2437, 2438, 2439, 2440, 2441, 2451, 2452, 2453, 2454, 2455,
]);
/**
 * When a level of VOICE2_UNBUILT_AT_V2 is built (shown), the release time (at36: Unix seconds, base 36, 6+ chars) from
 * which start ops may place it. A shown level missing here is never placed by a start op (tests/voice2Starts.test.ts
 * lists them, so the build that adds it adds its time).
 */
/**
 * The ONE release time of SPEC-VOICE-2 stage 10 (2411–2416, 2421–2425): set it to the deploy time at merge. Start ops
 * written from it may place those levels (VOICE2_BUILT_SINCE), and the evidence from before it keeps the old order open
 * (voiceStage10Kept, storage/drillStarts.ts voiceBeforeStage10).
 */
export const STAGE10_RELEASE_AT = '2026-12-04T10:00:00Z';
const at36Of = (iso: string): string => Math.floor(Date.parse(iso) / 1000).toString(36).padStart(6, '0');
const STAGE10_AT36 = at36Of(STAGE10_RELEASE_AT);
export const VOICE2_BUILT_SINCE: Readonly<Record<number, string>> = {
  // §7 stage 10a and 10d, released at STAGE10_RELEASE_AT
  2411: STAGE10_AT36,
  2413: STAGE10_AT36,
  2414: STAGE10_AT36,
  2415: STAGE10_AT36,
  2412: STAGE10_AT36,
  2416: STAGE10_AT36,
  2422: STAGE10_AT36,
  2421: STAGE10_AT36,
  2423: STAGE10_AT36,
  2424: STAGE10_AT36,
  2425: STAGE10_AT36,
};
const cmpAt36 = (a: string, b: string): number => (a.length !== b.length ? a.length - b.length : a < b ? -1 : a > b ? 1 : 0);
/** §6.2: whether a start op written at `at` (at36) may place `ref`: the level was built when the op was written. */
export function voicePlaceableBy(ref: number, at: string): boolean {
  if (!VOICE2_UNBUILT_AT_V2.has(ref)) return true;
  const since = VOICE2_BUILT_SINCE[ref];
  return since !== undefined && cmpAt36(at, since) >= 0;
}

/** A start in the shown family (1-based: the levels before it are done) → its place in the v2 order (just after the last
 *  done level, so an unbuilt level after it is never counted done). A start past the family's end → just after its last
 *  built level (never past the planned, unbuilt ones). */
export function shownToV2(familyId: string, p: number): number {
  const shown = shownRefs(familyId);
  const full = voiceOrderV2(familyId);
  if (p <= 1 || !shown.length) return Math.max(1, Math.min(p, 1));
  const last = Math.min(p - 1, shown.length);
  const i = full.indexOf(shown[last - 1]);
  return i < 0 ? last + 1 : i + 2;
}
/** A place in the v2 order → the start in the shown family (the shown levels before it, + 1). */
export function v2ToShown(familyId: string, q: number): number {
  const shown = new Set(shownRefs(familyId));
  return voiceOrderV2(familyId).slice(0, Math.max(0, q - 1)).filter((r) => shown.has(r)).length + 1;
}

/**
 * §6.2: a v1 start, read-only, in the new order. `done` = the refs v1 placed (places 1…(start − 1) of VOICE_ORDER_V1,
 * its `before` counted); the new start = the first place of the v2 order whose ref is not done.
 */
export function translateV1(familyId: string, n: number): { start: number; done: number[] } {
  const v1 = VOICE_ORDER_V1[familyId];
  if (!v1) return { start: Math.max(1, n), done: [] };
  const eff = n <= 1 ? 1 : n + (v1.before ?? 0);
  const done = v1.refs.slice(0, Math.max(0, eff - 1));
  const set = new Set(done);
  const full = voiceOrderV2(familyId);
  const i = full.findIndex((r) => !set.has(r));
  return { start: i < 0 ? full.length + 1 : i + 1, done: [...done] };
}

/** A saved start in the family's order. SPEC-VOICE-2 §6.2: `before` = 0 everywhere, so this is the identity. */
export const voiceStartNow = (_familyId: string, start: number | undefined): number => start ?? 1;

/**
 * SPEC-VOICE-2 §4.3.1: a level is open when it is the family's first, done (passed, sticky pass or placed), practised,
 * or the level before it in the family is done. Family order only: the old by-number rule and FORMER_REFS are gone.
 */
export function voiceLevelUnlocked(f: Pick<VoiceFamily, 'refs'>, n: number, done: ReadonlySet<number>, practised: ReadonlySet<number>): boolean {
  const i = f.refs.indexOf(n);
  return i <= 0 || done.has(n) || practised.has(n) || done.has(f.refs[i - 1]);
}

/**
 * §4.3.1 grandfathering (review of stages 1–3, coordinator decision; [[never-lose-progress]]): the unlock rule of the
 * build before SPEC-VOICE-2, frozen. A level was open when it was its family's first, the one before it (in VOICE_ORDER_V1)
 * or the one before it by number was passed, or it sat in a family's former order (FORMER_REFS_V1: the first entry always
 * open, the others after the former previous one). Never edit.
 */
export const FORMER_REFS_V1: Readonly<Record<string, readonly number[]>> = { 'v-agility': [1601, 1602], 'v-songs': [1301, 1302, 1303, 1304, 1305, 1306, 1308, 1307], 'v-ear': [8, 1201, 1202], 'v-time': [9, 1101, 1102, 1103, 1104, 1105, 1106, 1107] };
/** Every level open under the old rule for a learner who passed `passed` (the families of VOICE_ORDER_V1). */
export function voiceOldRuleOpen(passed: ReadonlySet<number>): number[] {
  const out = new Set<number>();
  for (const [id, f] of Object.entries(VOICE_ORDER_V1)) {
    const old = FORMER_REFS_V1[id];
    f.refs.forEach((n, i) => {
      const j = old ? old.indexOf(n) : -1;
      if (i <= 0 || passed.has(f.refs[i - 1]) || passed.has(n - 1) || j === 0 || (j > 0 && passed.has(old![j - 1]))) out.add(n);
    });
  }
  return [...out].sort((a, b) => a - b);
}

/**
 * Review round 2 of stages 6/10a/10d ([[never-lose-progress]]): v-time and v-harmony as they were shown before stage 10
 * put 2411–2416 and 2421–2425 among them, and the time those levels are released (STAGE10_RELEASE_AT).
 * Never edit.
 */
export const ORDER_BEFORE_STAGE10: Readonly<Record<string, readonly number[]>> = {
  'v-time': [1101, 1102, 1103, 9, 1104, 1105, 1108, 1106, 1109, 1107, 1110, 1111, 1112, 1113],
  'v-harmony': [201, 202, 203, 204, 1701, 205, 1702, 1703],
};
/**
 * The levels a learner keeps open from before stage 10, whatever the new levels in front of them say: a level whose
 * previous one in ORDER_BEFORE_STAGE10 was passed before the release (203 after 202, 1701 after 204), and a family's
 * former first level (1101, 201) once anything at or after it was passed or sung before the release. A learner who
 * started after the release follows the new order. `passedBefore` / `sungBefore`: refs with a pass / a take dated before
 * STAGE10_RELEASE_AT (voiceKeptOpen collects them).
 */
export function voiceStage10Kept(passedBefore: ReadonlySet<number>, sungBefore: ReadonlySet<number>): number[] {
  const out: number[] = [];
  for (const o of Object.values(ORDER_BEFORE_STAGE10))
    o.forEach((ref, i) => {
      if (i === 0 ? o.some((r) => passedBefore.has(r) || sungBefore.has(r)) : passedBefore.has(o[i - 1])) out.push(ref);
    });
  return out;
}

let ITEM_REF: Map<string, number[]> | null = null;
/**
 * §4.3.1: the levels with a saved take (`vocal.takes[].level`, 0 = no ref) or a best of one of their items (`vocal.best`,
 * even 0: takes are cut to the last 400).
 */
export function voicePractised(p: { vocal?: { takes?: readonly { level: number }[]; best?: Record<string, number> } }): ReadonlySet<number> {
  const out = new Set<number>();
  for (const t of p.vocal?.takes ?? []) if (t.level) out.add(t.level);
  const best = p.vocal?.best ?? {};
  if (Object.keys(best).length) {
    if (!ITEM_REF) {
      ITEM_REF = new Map();
      // every level an item belongs to (an item id shared by levels marks each of them)
      for (const [n, l] of BY_REF) for (const it of l.items) ITEM_REF.set(it.id, [...(ITEM_REF.get(it.id) ?? []), n]);
    }
    for (const id of Object.keys(best)) for (const n of ITEM_REF.get(id) ?? []) out.add(n);
  }
  return out;
}

/** Every vocal level by its number: the old programs and the new families. */
const BY_REF = new Map<number, VocalLevel>();
LADDER.forEach((l, i) => BY_REF.set(i + 1, l));
MODE_LEVELS.forEach((l, i) => BY_REF.set(101 + i, l));
HARMONY_LEVELS.forEach((l, i) => BY_REF.set(201 + i, l));
BARRY_LEVELS.forEach((l, i) => BY_REF.set(301 + i, l));
SIGHT_LEVELS.forEach((l, i) => BY_REF.set(401 + i, l));
ORNAMENT_LEVELS.forEach((l, i) => BY_REF.set(501 + i, l));
for (const l of NEW_LEVELS) BY_REF.set(l.level, l);

/**
 * SPEC-VOICE-2 §4.2 sparse levels (AUD F1.4): the levels with fewer than three items — the listed ones and every STAGE C
 * level (the top ladder, voiceTop.ts) with two — get "a repeat in another key" up to three items. Computed, not listed by
 * hand, for STAGE C.
 */
export const SPARSE_LISTED: readonly number[] = [4, 604, 605, 802, 803, 904, 1003, 1005, 1308, 1401, 1702, 1703, 2263, 2303, 2304];
export const SPARSE_MIN_ITEMS = 3;
const clamp01 = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 100) / 100;
const shiftAt = (at: VocalItem['at'], d: number): VocalItem['at'] => (Array.isArray(at) ? at.map((x) => clamp01(x + d)) : clamp01((at ?? 0.5) + d));
/**
 * Kinds whose sung notes do not follow `at`: the timed songs, scat and time items take their key from the range, and an
 * edge item sits just above the range. A moved `at` would repeat the same exercise, so they get no repeat (review of
 * stage 5: "two different items" must be two different things to sing).
 */
const AT_BLIND: ReadonlySet<VocalItem['kind']> = new Set(['song', 'scat', 'time', 'edge']);
/** The singer ranges a repeat must differ in: the default range and a low and a high one around it. */
export const SPARSE_CHECK_RANGES: readonly VoiceRange[] = [DEFAULT_RANGE, { low: 48, high: 60 }, { low: 57, high: 69 }];
const baseIdOf = (id: string) => id.replace(/~k[23]$/, '');
/**
 * What a singer actually sings for an item in a range (the notes after the range placement), as a comparable key. A
 * STAGE C keyed item (`more.key12`) is sung in its session key (voiceTop.sessionKeyItem, by its place in the level), so
 * each such item, its repeat included, is its own key; an `at`-blind kind is its base exercise.
 */
export function sungContent(item: VocalItem, range: VoiceRange): string {
  if (AT_BLIND.has(item.kind) && !item.more?.key12) return `x:${baseIdOf(item.id)}`;
  return `${item.kind}:${item.more?.key ?? ''}:${JSON.stringify(itemTargets(item, range))}`;
}
/**
 * §4.2 `withRepeats(level, n)`, after `lv()`: for each base item b, `{ ...b, id: b.id~k2, at: clamp(b.at + 0.12) }`, then
 * `~k3` at `b.at − 0.12`, until the level has `n` items (build note: the repeats are added in that order — every base
 * item's ~k2 first — and stop at n, since the spec asks for "at least 3"). Explicit ids (never by position: `lv()` and
 * `L()` number by place); the existing ids never change. An absent `at` is the middle of the range (itemTargets' 0.5).
 * A repeat is kept only when it is a different thing to sing (review of stage 5): a keyed STAGE C item always is (its
 * own place, its own session key); an `at`-blind kind never is; any other repeat only when its notes differ from every
 * item before it in each of SPARSE_CHECK_RANGES. Nothing else is invented, so such a level can stay under n.
 */
export function withRepeats(level: VocalLevel, n = SPARSE_MIN_ITEMS): VocalLevel {
  if (level.items.length >= n) return level;
  const base = level.items;
  const reps = [...base.map((b) => ({ ...b, id: `${b.id}~k2`, at: shiftAt(b.at, 0.12) })), ...base.map((b) => ({ ...b, id: `${b.id}~k3`, at: shiftAt(b.at, -0.12) }))];
  const items = [...base];
  for (const r of reps) {
    if (items.length >= n) break;
    if (AT_BLIND.has(r.kind) && !r.more?.key12) continue;
    if (!r.more?.key12 && !SPARSE_CHECK_RANGES.every((g) => items.every((x) => sungContent(x, g) !== sungContent(r, g)))) continue;
    items.push(r);
  }
  return { ...level, items };
}
const STAGE_C_SPARSE = VOICE_TOP_FAMILIES.flatMap((f) => f.refs).filter((n) => BY_REF.get(n)?.items.length === 2);
/** §4.2: the sparse levels (the listed ones and STAGE C's two-item levels). */
export const SPARSE_LEVELS: ReadonlySet<number> = new Set([...SPARSE_LISTED, ...STAGE_C_SPARSE]);
for (const n of SPARSE_LEVELS) {
  const l = BY_REF.get(n);
  if (l) BY_REF.set(n, withRepeats(l));
}
/**
 * §4.2: a sparse level passes only with two different things sung clean, besides the level's own pass mark. "Different"
 * is what was sung (`sungContent` in the singer's range), not the item id; and the need is min(2, the different things
 * this session offers): items that do not fit the singer's range are left out of a session (Vocal.tsx `itemFits`), so a
 * session with one fitting item passes on it, as before the sparse rule (review of stage 5).
 */
export function sparsePassOk(level: number, clean: readonly VocalItem[], session: readonly VocalItem[], range: VoiceRange): boolean {
  if (!SPARSE_LEVELS.has(level)) return true;
  const need = Math.min(2, new Set(session.map((x) => sungContent(x, range))).size);
  return new Set(clean.map((x) => sungContent(x, range))).size >= need;
}

// Curriculum flow (rule 3, Voice-Drums audit R9/V14): a level's items rise in difficulty (ties and unrated items keep
// their written order), so a session climbs instead of dropping back after a hard item.
for (const [n, l] of BY_REF) {
  const items = rampOrder(l.items, (it) => (it as { difficulty?: number }).difficulty);
  if (items.some((it, i) => it !== l.items[i])) BY_REF.set(n, { ...l, items });
}

export const vocalLevelByRef = (n: number): VocalLevel | undefined => BY_REF.get(n);
export const familyOfRef = (n: number): VoiceFamily | undefined => VOICE_FAMILIES.find((f) => f.refs.includes(n));
/** A new level (a family level built for the voice course), not one of the old programs. */
export const isNewLevel = (n: number) => n >= 600;

/** Level names of the new levels (he + en). */
export const NEW_LEVEL_NAMES: Record<number, Bi> = {
  601: { en: 'Ten seconds, steady to the end', he: 'עשר שניות, יציב עד הסוף' },
  602: { en: 'A phrase on one breath', he: 'משפט בנשימה אחת' },
  603: { en: 'A breath plan', he: 'תוכנית נשימה' },
  604: { en: 'A long ballad phrase', he: 'משפט בלדה ארוך' },
  605: { en: 'Twenty seconds, fading', he: 'עשרים שניות, בדעיכה' },
  801: { en: 'A siren across the break', he: 'סירנה דרך המעבר' },
  802: { en: 'Through the break, soft to loud', he: 'דרך המעבר, מחלש לחזק' },
  803: { en: 'The edge of the range', he: 'קצה המנעד' },
  804: { en: 'An octave and a fifth, one breath', he: 'אוקטבה וקווינטה, בנשימה אחת' },
  901: { en: 'Louder and softer', he: 'חזק יותר וחלש יותר' },
  902: { en: 'Soft, medium, loud', he: 'חלש, בינוני, חזק' },
  903: { en: 'Accents', he: 'הדגשות' },
  904: { en: 'The arc of a phrase', he: 'הקשת של המשפט' },
  1001: { en: 'Late, narrow vibrato', he: 'ויברטו מאוחר וצר' },
  1002: { en: 'Vibrato at the phrase ends', he: 'ויברטו בסופי משפטים' },
  1003: { en: 'A vibrato that opens', he: 'ויברטו שנפתח' },
  1004: { en: 'Straight tone in harmony', he: 'צליל ישר בהרמוניה' },
  1005: { en: 'One vibrato, five notes', he: 'ויברטו אחד, חמישה צלילים' },
  1201: { en: 'A named chord tone', he: 'צליל אקורד לפי שם' },
  1202: { en: 'Tensions on demand', he: 'מתחים לפי בקשה' },
  1701: { en: 'Backing vocals', he: 'קולות רקע' },
  1702: { en: 'A guide-tone line', he: 'קו של צלילים מנחים' },
  1703: { en: 'Close harmony, the middle part', he: 'הרמוניה צפופה, הקול האמצעי' },
  1801: { en: 'Scoops and falls', he: 'החלקות פנימה ונפילות' },
  1802: { en: 'Blue-note bends and ghost notes', he: 'כיפופי בלוז וצלילי רפאים' },
  1101: { en: 'On the click', he: 'על הקליק' },
  // SPEC-VOICE-2 §4.7.2
  2411: { en: 'Long notes on the click', he: 'צלילים ארוכים על הקליק' },
  2413: { en: 'Spoken scat, call and answer', he: 'סקאט מדובר, שאלה ותשובה' },
  2414: { en: 'Quarter rests', he: 'הפסקות רבע' },
  2415: { en: 'Two-bar echo: rests and a tie', he: 'הד של שתי תיבות: הפסקות וליגטורה' },
  2412: { en: 'One-bar echo, spoken', he: 'הד של תיבה אחת, בדיבור' },
  2416: { en: 'The click on 2 and 4', he: 'הקליק על 2 ו־4' },
  2422: { en: 'Hold the fifth, the other voice moves', he: 'מחזיקים את הדרגה החמישית, הקול השני זז' },
  2421: { en: 'Hold the tonic, the other voice moves', he: 'מחזיקים את הטוניקה, הקול השני זז' },
  2423: { en: 'By ear: a third above the line', he: 'לפי שמיעה: טרצה מעל הקו' },
  2424: { en: 'By ear: a third or a sixth below', he: 'לפי שמיעה: טרצה או סקסטה מתחת' },
  2425: { en: 'By ear: a third above, in minor', he: 'לפי שמיעה: טרצה מעל, במינור' },
  2101: { en: 'Stand tall, hold with the drone', he: 'עומדים זקוף, מחזיקים עם הצליל' },
  2102: { en: 'Lip trill or straw: hold the note', he: 'רטט שפתיים או קשית: מחזיקים צליל' },
  2103: { en: 'Slide onto the note', he: 'מחליקים אל הצליל' },
  1102: { en: 'Rests & pickups', he: 'הפסקות וכניסות' },
  1103: { en: 'Anticipations', he: 'הקדמות' },
  1104: { en: 'Swing eighths', he: 'שמיניות בסווינג' },
  1105: { en: 'On top, then laid back', he: 'על הפעמה, ואז מאחוריה' },
  1106: { en: 'Back-phrasing', he: 'פרייזינג מאוחר' },
  1107: { en: 'The inner clock', he: 'השעון הפנימי' },
  // AUDIT-CONTENT-THEORY R-3/R-5: meter and cross-rhythm, sung.
  1108: { en: 'Triplets on the click', he: 'טריולות על הקליק' },
  1109: { en: '3 against 2, sung', he: '3 נגד 2 בשירה' },
  1110: { en: 'The hemiola, sung', he: 'ההמיולה בשירה' },
  1111: { en: '5/4 in groups', he: '5/4 בקבוצות' },
  1112: { en: '7/8 in groups', he: '7/8 בקבוצות' },
  1113: { en: 'Only the group starts', he: 'רק תחילות הקבוצות' },
  1301: { en: 'One phrase with the band', he: 'משפט אחד עם הלהקה' },
  1302: { en: 'Two phrases, in time', he: 'שני משפטים, בזמן' },
  1303: { en: 'A whole song', he: 'שיר שלם' },
  1304: { en: 'Our songs: verse and chorus', he: 'השירים שלנו: בית ופזמון' },
  1305: { en: 'Unaccompanied, from memory', he: 'בלי ליווי, מהזיכרון' },
  1306: { en: 'Minor keys', he: 'סולמות מינוריים' },
  1307: { en: 'The performance take', he: 'טייק ההופעה' },
  701: { en: 'Fine tuning into a drone', he: 'כוונון עדין מול צליל מתמשך' },
  702: { en: 'Back to the tonic', he: 'חזרה לטוניקה' },
  703: { en: 'Eight bars unaccompanied', he: 'שמונה תיבות בלי ליווי' },
  705: { en: 'A minor song, no drift', he: 'שיר במינור, בלי זחילה' },
  1401: { en: 'A blues head', he: 'נושא בלוז' },
  1402: { en: 'A head as written', he: 'נושא כפי שנכתב' },
  1403: { en: 'Interpreting the head', he: 'לפרש את הנושא' },
  1404: { en: 'A laid-back chorus', he: 'כורוס מאחורי הפעמה' },
  1405: { en: 'A ballad', he: 'בלדה' },
  1406: { en: 'A bossa nova', he: 'בוסה נובה' },
  1407: { en: 'Rhythm changes at tempo', he: 'ריתם צ׳יינג׳ס בטמפו' },
  1501: { en: 'Call and response', he: 'שאלה ותשובה' },
  1502: { en: 'Guide tones', he: 'צלילים מנחים' },
  1503: { en: 'Landing on chord tones', he: 'נחיתה על צלילי אקורד' },
  1504: { en: 'Chromatic approach', he: 'גישה כרומטית' },
  1601: { en: 'A bebop line', he: 'קו ביבופ' },
  1603: { en: 'Five-note runs, slow', he: 'ראנים של חמישה צלילים, לאט' },
  1604: { en: 'Five-note runs at tempo', he: 'ראנים של חמישה צלילים בטמפו' },
  1605: { en: 'Nine-note runs, slow', he: 'ראנים של תשעה צלילים, לאט' },
  1606: { en: 'Nine-note runs at tempo', he: 'ראנים של תשעה צלילים בטמפו' },
  1607: { en: 'Pentatonic runs', he: 'ראנים פנטטוניים' },
  1608: { en: 'Blues runs', he: 'ראנים של בלוז' },
  1609: { en: 'Turns', he: 'טרנים' },
  1610: { en: 'A melisma', he: 'מליסמה' },
  1611: { en: 'Melisma at 120%', he: 'מליסמה ב־120%' },
  1505: { en: 'Tensions in the line', he: 'מתחים בקו' },
  1506: { en: 'Two styles: bossa and blues', he: 'שני סגנונות: בוסה ובלוז' },
  1901: { en: 'Reading in the bass clef', he: 'קריאה במפתח פה' },
  1902: { en: 'Chromatic notes', he: 'צלילים כרומטיים' },
  2001: { en: 'Arpeggios', he: 'ארפג׳יו' },
  1602: { en: 'Bebop at 160', he: 'ביבופ ב־160' },
  704: { en: 'Quarter tones', he: 'רבעי טונים' },
  1903: { en: 'Reading with the band', he: 'קריאה עם הלהקה' },
  1904: { en: 'A jazz lead sheet', he: 'דף אקורדים בג׳אז' },
  1308: { en: 'My song', he: 'השיר שלי' },
  1408: { en: 'Colla voce: the band follows you', he: 'קולה ווצ׳ה: הלהקה הולכת אחריכם' },
  1409: { en: 'A whole AABA chorus', he: 'כורוס שלם בשלושה חלקי A וגשר' },
  1410: { en: 'Blues call and response', he: 'בלוז בשאלה ותשובה' },
  1507: { en: 'Develop a motif', he: 'לפתח מוטיב' },
  1508: { en: 'Embellish the head', he: 'לקשט את הנושא' },
  1511: { en: 'Approach and enclose the head', he: 'גישות וכיתורים בנושא' },
  1509: { en: 'Bebop accents', he: 'הדגשות ביבופ' },
  1510: { en: 'Trading twos and fours', he: 'חילופי שתיים וארבע' },
  1203: { en: 'Sing it back', he: 'לשיר בחזרה' },
  1204: { en: 'Intervals from a note', he: 'מרווחים מצליל נתון' },
  1205: { en: 'The bar not played', he: 'התיבה שלא נוגנה' },
  1206: { en: 'Sevenths and the octave', he: 'ספטימות ואוקטבה' },
  1207: { en: 'Ninths', he: 'נונות' },
  1309: { en: 'One phrase of a song', he: 'משפט אחד משיר' },
  ...VOICE_TOP_NAMES,
  ...AUDIT7_VOICE_NAMES,
};

// ---------------------------------------------------------------- rating tags of the new families

type TagT = { skill: import('./lesson').SkillId; sub: string; w: number };
const T3 = (...xs: [import('./lesson').SkillId, string, number][]): TagT[] => xs.map(([skill, sub, w]) => ({ skill, sub: `${skill}/${sub}`, w }));

/** The skill and rating tags of a new family's item (feeds ratings, the skill map, leagues — "everything connects"). */
export function voiceItemTags(level: number, item: Pick<VocalItem, 'kind' | 'scat' | 'time'> & Partial<Pick<VocalItem, 'ear' | 'run'>>): { skill: import('./lesson').SkillId; tags: TagT[] } {
  const fam = familyOfRef(level)?.id;
  // P3 ear items: intervals rate interval singing; echoes and audiation rate the inner ear (sequences).
  if (item.ear?.mode === 'interval') return { skill: 'singing', tags: T3(['singing', 'intervals', 0.7], ['intervals', 'melodic', 0.3]) };
  if (item.ear && fam === 'v-songs') return { skill: 'singing', tags: T3(['singing', 'songs', 0.5], ['singing', 'sequence', 0.3], ['sequences', 'inner', 0.2]) };
  if (item.ear) return { skill: 'singing', tags: T3(['singing', 'sequence', 0.6], ['sequences', 'inner', 0.4]) };
  switch (fam) {
    case 'v-time':
      return { skill: 'technique', tags: T3(['technique', 'control', 0.4], ['timing', 'precision', 0.4], ['rhythm-dictation', 'feel', 0.2]) };
    case 'v-songs':
      return { skill: 'singing', tags: T3(['singing', 'songs', 0.6], ['timing', 'precision', 0.2], ['technique', 'control', 0.2]) };
    case 'v-standards':
      return { skill: 'singing', tags: T3(['singing', 'songs', 0.5], ['rhythm-dictation', 'feel', 0.2], ['timing', 'precision', 0.15], ['expression', 'articulation', 0.15]) };
    case 'v-scat':
      if (item.scat?.mode === 'trade') return { skill: 'improv', tags: T3(['improv', 'answer', 0.5], ['improv', 'play', 0.3], ['timing', 'precision', 0.2]) };
      if (item.scat?.mode === 'motif') return { skill: 'improv', tags: T3(['improv', 'play', 0.7], ['improv', 'answer', 0.3]) };
      if (item.kind === 'time') return { skill: 'improv', tags: T3(['improv', 'answer', 0.6], ['timing', 'precision', 0.4]) };
      return { skill: 'improv', tags: T3(['improv', 'play', 0.6], ['singing', 'harmony', 0.25], ['chords', 'quality', 0.15]) };
    case 'v-pitch':
      return { skill: 'singing', tags: T3(['singing', 'sequence', 0.6], ['technique', 'control', 0.4]) };
    case 'v-agility':
      return { skill: 'agility', tags: T3(['agility', 'runs', 0.6], ['timing', 'precision', 0.4]) };
    case 'v-breath':
    case 'v-range':
      return { skill: 'technique', tags: T3(['technique', 'control', 1]) };
    case 'v-dyn':
      return { skill: 'technique', tags: T3(['technique', 'control', 0.6], ['expression', 'dynamics', 0.4]) };
    case 'v-vib':
      return { skill: 'technique', tags: T3(['technique', 'vibrato', 1]) };
    case 'v-inflect':
      return { skill: 'agility', tags: T3(['agility', 'ornaments', 0.7], ['expression', 'articulation', 0.3]) };
    case 'v-ear':
    case 'v-harmony':
      return { skill: 'singing', tags: T3(['singing', 'harmony', 1]) };
    case 'v-sight':
    case 'v-part':
      return { skill: 'sight', tags: T3(['sight', 'sing', 0.6], ['singing', 'sequence', 0.4]) };
    // STAGE C: the top ladder.
    case 'v-arp2':
    case 'v-leaps':
      return { skill: 'singing', tags: T3(['singing', 'intervals', 0.6], ['singing', 'sequence', 0.4]) };
    case 'v-runs':
      return { skill: 'agility', tags: T3(['agility', 'runs', 0.7], ['timing', 'precision', 0.3]) };
    case 'v-quick':
    case 'v-scat2':
      if (item.kind === 'scat') return { skill: 'improv', tags: T3(['improv', 'play', 0.6], ['singing', 'harmony', 0.25], ['timing', 'precision', 0.15]) };
      return { skill: 'sight', tags: T3(['sight', 'sing', 0.5], ['singing', 'songs', 0.3], ['improv', 'play', 0.2]) };
    case 'v-style':
      return { skill: 'singing', tags: T3(['singing', 'songs', 0.6], ['expression', 'articulation', 0.2], ['timing', 'precision', 0.2]) };
    case 'v-top':
      return { skill: 'technique', tags: T3(['technique', 'control', 1]) };
    // AUDIT-7: the first steps' rhythm echo rates timing; the jazz entry, improvising in pop and pop style.
    case 'v-first':
      if (item.kind === 'time') return { skill: 'technique', tags: T3(['timing', 'precision', 0.6], ['technique', 'control', 0.4]) };
      if (item.kind === 'song') return { skill: 'singing', tags: T3(['singing', 'songs', 0.7], ['timing', 'precision', 0.3]) };
      return { skill: 'technique', tags: T3(['technique', 'control', 1]) };
    case 'v-jazz1':
      if (item.kind === 'time') return { skill: 'improv', tags: T3(['improv', 'answer', 0.6], ['timing', 'precision', 0.4]) };
      if (item.kind === 'scat') return { skill: 'singing', tags: T3(['singing', 'harmony', 0.6], ['chords', 'quality', 0.2], ['timing', 'precision', 0.2]) };
      return { skill: 'singing', tags: T3(['singing', 'songs', 0.6], ['rhythm-dictation', 'feel', 0.2], ['timing', 'precision', 0.2]) };
    case 'v-impro':
      if (item.scat?.mode === 'trade') return { skill: 'improv', tags: T3(['improv', 'answer', 0.5], ['improv', 'play', 0.3], ['timing', 'precision', 0.2]) };
      return { skill: 'improv', tags: T3(['improv', 'play', 0.6], ['timing', 'precision', 0.2], ['chords', 'quality', 0.2]) };
    case 'v-pop':
      if (item.kind === 'song') return { skill: 'singing', tags: T3(['singing', 'songs', 0.6], ['expression', 'articulation', 0.2], ['timing', 'precision', 0.2]) };
      if (item.run) return { skill: 'agility', tags: T3(['agility', 'runs', 0.7], ['timing', 'precision', 0.3]) };
      if (item.kind === 'arc') return { skill: 'technique', tags: T3(['technique', 'control', 0.6], ['expression', 'dynamics', 0.4]) };
      return { skill: 'technique', tags: T3(['technique', 'control', 1]) };
    default:
      return { skill: 'technique', tags: T3(['technique', 'control', 1]) };
  }
}

// ---------------------------------------------------------------- the placement probe (§8, about 2½ minutes)

export interface ProbeScores {
  hold: number;
  echo: number;
  time: number;
  song: number;
  /** Only sung when the earlier items passed. */
  guide?: number;
}
/**
 * Where each family starts after the probe: the levels before `start` are ✓ by test (they stay open to practice).
 * Cautious (the path's ✓ rule): one or two levels per family at most, from a clear pass (≥ 0.85); jazz-experienced
 * singers (the guide-tone line passed too) skip the first stage's opening levels.
 */
export function probeStarts(s: ProbeScores): Record<string, number> {
  const out: Record<string, number> = {};
  const ok = (x: number | undefined) => (x ?? 0) >= 0.85;
  const jazz = ok(s.guide) && ok(s.echo) && ok(s.time) && ok(s.song);
  if (ok(s.hold)) out['v-breath'] = jazz ? 3 : 2;
  // A clear hold and echo: the first steps (posture, SOVT, sliding onto a note) are ✓. AUDIT-7 #8 added v-first 4–7
  // (match a note, a rhythm sung back, five notes echoed, a four-bar song): a clear pass of the probe item that asks
  // the same proves them too, in order — matching with the hold and echo, the rhythm (and then the five-note echo)
  // with the time item, the song with the song (0.97 leftovers: strong singers no longer keep them "to do").
  if (ok(s.hold) && ok(s.echo)) out['v-first'] = ok(s.time) ? (ok(s.song) ? 8 : 7) : 5;
  if (ok(s.echo)) {
    out['v-pitch'] = jazz ? 4 : 3;
    out['v-ear'] = 2;
  }
  if (ok(s.time)) out['v-time'] = jazz ? 4 : 3;
  if (ok(s.song)) out['v-songs'] = jazz ? 4 : 2;
  if (jazz) {
    out['v-scat'] = 3;
    out['v-range'] = 2;
  }
  return out;
}
