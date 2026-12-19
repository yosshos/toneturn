// Sing Your Line: every string on its screens (SPEC-SING-YOUR-LINE §12, plus the approved mockup's own lines).
// Hebrew: plural address, רמה for level, English names and chord symbols in their own  isolates (IsoMix renders
// … in a string), no isolate holds a list.
import type { SLChord, SLLine, SLRetry, SLStage } from '../engine/singLine';
import type { Settings } from '../storage/progress';
import { noteNameIn } from './BeginnerShell';
import { countNoun } from '../engine/plural';
import { chordLabel } from '../engine/drills/chartCells';

export type Lang = 'he' | 'en';
type L2 = Record<Lang, string>;
const t = (en: string, he: string): L2 => ({ en, he });

const STAGE: Record<SLStage, L2> = { a: t('Free play', 'נגינה חופשית'), b: t('In time', 'בזמן'), c: t('At tempo', 'בטמפו'), d: t('Together', 'ביחד') };
/** The sheet's narrow column heads (mockup screen 7). */
const STAGE_SHORT: Record<SLStage, L2> = { a: t('Free play', 'חופשי'), b: t('In time', 'בזמן'), c: t('At tempo', 'בטמפו'), d: t('Together', 'ביחד') };
/** One short line per level (mockup screen 7). */
const LEVEL_LINE: L2[] = [
  t('3 notes · drone', '3 צלילים · צליל ממושך'),
  t('5 notes · one chord', '5 צלילים · אקורד'),
  t('2 bars · one chord', '2 תיבות · אקורד'),
  t('2 bars · ii–V–I', '2 תיבות · ii–V–I'),
  t('2 bars · + minor', '2 תיבות · + מינור'),
  t('2 bars · swing', '2 תיבות · סווינג'),
  t('4 bars · blues', '4 תיבות · בלוז'),
  t('4 bars · jazz blues', '4 תיבות · בלוז ג׳אז'),
  t('4 bars · standards', '4 תיבות · סטנדרטים'),
];

export const SL_TX = {
  title: t('Sing Your Line', 'שרים ומנגנים'),
  blurb: t('Sing a line you hear inside, then play it.', 'שרים קו ששומעים בפנים, ואז מנגנים אותו.'),
  brief0: t('Sing 3 notes over the drone, then play them.', 'שירו 3 צלילים מעל הצליל הממושך, ואז נגנו אותם.'),
  brief: { en: (n: number) => `Sing a ${n}-bar line, then play what you sang.`, he: (n: number) => `שירו קו של ${countNoun(n, 'תיבות', 'he')}, ואז נגנו את מה ששרתם.` },
  briefTogether: t('Sing and play the line together.', 'שירו ונגנו את הקו ביחד.'),
  needsMidi: t('This game needs a MIDI keyboard: the mic hears your voice, the keys come in by MIDI.', 'המשחק צריך מקלדת MIDI: המיקרופון שומע את הקול, והמקשים נכנסים ב־MIDI.'),
  needsMidiShort: t('Needs a MIDI keyboard', 'צריך מקלדת MIDI'),
  plugKeys: t('Plug in your MIDI keyboard and play a note.', 'חברו את מקלדת ה־MIDI ונגנו צליל.'),
  connect: t('Connect a keyboard', 'חיבור מקלדת'),
  needsMic: t('The mic hears your voice: allow it to play.', 'המיקרופון שומע את הקול: אשרו אותו כדי לשחק.'),
  midiLost: t('Keyboard disconnected', 'המקלדת התנתקה'),
  resume: t('Go on', 'ממשיכים'),
  back: t('Back', 'חזרה'),
  stop: t('Stop', 'עצירה'),
  start: t('Start', 'להתחיל'),
  cont: { en: (n: number) => `Continue from lap ${n}`, he: (n: number) => `להמשיך מסיבוב ${n}` },
  newRun: t('New run', 'ריצה חדשה'),
  level: t('Level', 'רמה'),
  levels: t('Levels', 'רמות'),
  close: t('Close', 'סגירה'),
  key: t('Key', 'סולם'),
  lap: t('Lap', 'סיבוב'),
  lives: t('Lives', 'חיים'),
  bestLine: t('Best line', 'הקו הארוך'),
  notes: { en: (n: number) => (n === 1 ? '1 note' : `${n} notes`), he: (n: number) => (n === 1 ? 'צליל אחד' : `${n} צלילים`) },
  stage: STAGE,
  stageShort: STAGE_SHORT,
  levelLine: LEVEL_LINE,
  bestNotes: t('Best (notes)', 'שיא (צלילים)'),
  mark: { c: t('cleared', 'עבר'), n: t('now', 'עכשיו'), o: t('open', 'פתוח'), x: t('not yet', 'עוד לא') },
  badge1: t('Sang it, played it', 'שרתי, ניגנתי'),
  badge1How: t('Clear Level 2', 'לעבור את רמה 2'),
  badge1Got: t('Level 2 cleared', 'רמה 2 עברה'),
  badge2: t('Hear it inside', 'שומעים בפנים'),
  badge2How: t('Clear Level 5', 'לעבור את רמה 5'),
  badge2Got: t('Level 5 cleared', 'רמה 5 עברה'),
  badge3: t('Together', 'ביחד'),
  badge3How: t('Clear Together, Level 3 or up', 'לעבור "ביחד" מרמה 3'),
  badge3Got: t('Together cleared', '"ביחד" עבר'),
  tileStart: t('Start: 3 notes', 'להתחיל: 3 צלילים'),
  tileLevel: { en: (n: number, s: SLStage) => `Level ${n} · ${STAGE[s].en}`, he: (n: number, s: SLStage) => `רמה ${n} · ${STAGE[s].he}` },
  tileBest: { en: (n: number) => `Best line: ${n} notes`, he: (n: number) => `הקו הארוך: ${n} צלילים` },
  game: t('Game', 'משחק'),
  // the take
  micChip: t('Mic:', 'מיקרופון:'),
  micVoice: t('your voice', 'הקול'),
  keysChip: t('Keys:', 'מקשים:'),
  phaseSing: t('Sing', 'שרים'),
  phasePlay: t('Play', 'מנגנים'),
  phaseTogether: t('Sing + play', 'שרים + מנגנים'),
  singAgain: t('Sing again', 'שרים שוב'),
  getReady: t('Get ready to sing', 'מתכוננים לשיר'),
  barsThenPlay: { en: (n: number) => `${countNoun(n, 'bars', 'en')}, then play them`, he: (n: number) => `${countNoun(n, 'תיבות', 'he')}, ואז מנגנים אותן` },
  notesThenPlay: { en: (n: number) => `${n} notes, then play them`, he: (n: number) => `${n} צלילים, ואז מנגנים אותם` },
  countIn: t('Count-in…', 'ספירה…'),
  listening: t('Listening to your voice', 'מקשיבים לקול שלכם'),
  voiceAndKeys: t('Voice and keys together', 'קול ומקשים ביחד'),
  voiceLive: t('Your voice, live', 'הקול שלכם, בזמן אמת'),
  nowDot: t('Now', 'עכשיו'),
  stripNow: t('Yellow strip: the bar now', 'פס צהוב: התיבה עכשיו'),
  nowPlay: t('Now play it', 'עכשיו מנגנים'),
  sameBars: { en: (n: number) => `Same ${countNoun(n, 'bars', 'en')}, on the click`, he: (n: number) => `אותן ${countNoun(n, 'תיבות', 'he')}, על הקליק` },
  sameFree: t('In your own time', 'בקצב שלכם'),
  playNextBar: t('Play, on the next bar', 'מנגנים, בתיבה הבאה'),
  keysPlayed: t('Keys you played', 'מקשים שניגנתם'),
  keyNow: t('The key now', 'המקש עכשיו'),
  beatNow: t('The beat now', 'הפעמה עכשיו'),
  countTag: t('Count-in', 'ספירה'),
  nextLine: t('Next line', 'הקו הבא'),
  nextKey: t('A new line, in the next key', 'קו חדש, בסולם הבא'),
  newLine: t('Sing a new line', 'שרים קו חדש'),
  spanLead: t('Longest line today:', 'הקו הארוך היום:'),
  spanBest: t('best', 'שיא'),
  spanFirst: t('Longest line today: your first one comes next', 'הקו הארוך היום: הראשון בדרך'),
  // verdicts
  cleanSub: t('Clean lap: a little faster', 'סיבוב נקי: קצת יותר מהר'),
  cleanSubFree: t('Clean lap', 'סיבוב נקי'),
  passed: { en: (a: number, b: number) => `Lap passed · ${a}/${b}`, he: (a: number, b: number) => `הסיבוב עבר · ${a}/${b}` },
  notYet: { en: (a: number, b: number, need: number) => `${a} of ${b} matched: a lap passes at ${need}`, he: (a: number, b: number, need: number) => `${a} מתוך ${b} תאמו: סיבוב עובר ב־${need}` },
  why: t('Why?', 'למה?'),
  sung: t('Sung', 'שרתם'),
  played: t('Played', 'ניגנתם'),
  markWord: { hit: t('hit', 'נכון'), miss: t('missed', 'חסר'), wrong: t('wrong or extra', 'שגוי או מיותר') },
  vTogether: { en: (n: number, m: number) => `Sung ${n} of ${m} with the hands.`, he: (n: number, m: number) => `שרתם ${n} מתוך ${m} יחד עם הידיים.` },
  pause: t("Let's try a shorter line?", 'ננסה קו קצר יותר?'),
  shorter: t('Shorter', 'קצר יותר'),
  goOn: t('Go on', 'ממשיכים'),
  stopHere: t("Let's stop here: a shorter line next time.", 'נעצור כאן: בפעם הבאה קו קצר יותר.'),
  // Together and the bleed test
  bleedTest: t("Play low C, middle E, high G, loud. Don't sing.", 'נגנו דו נמוך, מי באמצע וסול גבוה, חזק. בלי לשיר.'),
  bleedClosed: t('Together needs headphones: the mic hears the piano.', '"ביחד" צריך אוזניות: המיקרופון שומע את הפסנתר.'),
  bleedOk: t('No bleed: Together is open.', 'אין זליגה: "ביחד" פתוח.'),
  bleedAgain: t('Test bleed again', 'לבדוק זליגה שוב'),
  bleedLegend: t('Top: the key, by MIDI. Bottom: what the mic heard.', 'למעלה: המקש, לפי MIDI. למטה: מה שהמיקרופון שמע.'),
  checkingMic: t('Checking the mic', 'בודקים את המיקרופון'),
  lowC: t('Low C', 'דו נמוך'),
  midE: t('Middle E', 'מי באמצע'),
  highG: t('High G', 'סול גבוה'),
  playedWord: t('played', 'נוגן'),
  nowWord: t('now', 'עכשיו'),
  nextWord: t('next', 'הבא'),
  micNothing: t('mic: nothing', 'מיקרופון: כלום'),
  micHeard: t('mic heard it', 'המיקרופון שמע'),
  micHeardN: { en: (n: number) => `The mic heard ${n} of 3 notes.`, he: (n: number) => `המיקרופון שמע ${n} מתוך 3 צלילים.` },
  hpHow: t("Plug headphones into the piano's own jack: its speakers go quiet.", 'חברו אוזניות לשקע של הפסנתר עצמו: הרמקולים שלו משתתקים.'),
  backToC: t('Back to At tempo', 'חזרה ל"בטמפו"'),
  // the summary
  over: t('Run over', 'הריצה נגמרה'),
  lapsPassed: t('Laps passed', 'סיבובים שעברו'),
  match: t('Match', 'התאמה'),
  longest: t('Longest line', 'הקו הארוך'),
  longestNotes: t('Longest line (notes)', 'הקו הארוך (צלילים)'),
  tempo: t('Tempo reached', 'טמפו'),
  retries: t('Retries', 'חזרות'),
  clearLine: {
    en: (stage: string, acc: number) => `${stage} clears at 80 % in 2 of 3 runs. This run: ${acc} %.`,
    he: (stage: string, acc: number) => `"${stage}" עובר ב־80% ב־2 מתוך 3 ריצות. הריצה הזאת: ${acc}%.`,
  },
};

const KEY_LETTERS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const CHORD_Q: Record<SLChord['q'], string> = { maj: '', min: 'm', maj7: 'maj7', m7: 'm7', '7': '7', m7b5: 'm7♭5', dim7: '°7' };
/** A chord symbol in the key (letters in every language: chord symbols are not translated). */
export const slChordLabel = (key: number, c: SLChord): string => chordLabel({ root: key + c.root, suffix: CHORD_Q[c.q], names: KEY_LETTERS });

/** A retry's one line (§3.3, §4.2), by its cause. */
export function slRetryLine(r: SLRetry, lang: Lang, settings: Settings, key: number): string {
  const n = r.n ?? 0;
  const m = r.m ?? 0;
  const k = r.k ?? 1;
  const keyName = noteNameIn(60 + (r.key ?? key), r.key ?? key, settings, lang);
  const chord = r.chord ? slChordLabel(key, r.chord) : '';
  const LINES: Record<SLRetry['cause'], L2> = {
    voice: t('No voice heard: sing a little louder.', 'לא נשמע קול: שירו קצת יותר חזק.'),
    keys: t('Keys were played: sing first, then play.', 'נוגנו מקשים: קודם שרים, אחר כך מנגנים.'),
    held: t('Lift the keys and the pedal before singing.', 'הרימו את הידיים ואת הפדל לפני השירה.'),
    unclear: t('Some notes were unclear: sing a little steadier.', 'חלק מהצלילים לא היו ברורים: שירו קצת יותר יציב.'),
    'd1.short': t(`Too short: ${n} notes, the line needs ${m}.`, `קצר מדי: ${n} צלילים, הקו צריך ${m}.`),
    'd1.long': t(`Too long: fit it in ${countNoun(n, 'bars', 'en')}.`, `ארוך מדי: התאימו אותו ${countNoun(n, 'תיבות', 'he', 'ל')}.`),
    d2: t(`Only ${n} different notes: use at least ${m}.`, `רק ${n} צלילים שונים: לפחות ${m}.`),
    d3: t(`One note ${n} times in a row: move after 3.`, `אותו צליל ${n} פעמים ברצף: זוזו אחרי 3.`),
    'd4.up': t('The line only goes up: turn at least once.', 'הקו רק עולה: שנו כיוון לפחות פעם אחת.'),
    'd4.down': t('The line only goes down: turn at least once.', 'הקו רק יורד: שנו כיוון לפחות פעם אחת.'),
    'd4.more': t(`Turn the line ${n} times.`, `שנו את כיוון הקו ${n} פעמים.`),
    d5: t(`Note ${k} is outside the scale: keep to ${keyName}.`, `צליל ${k} מחוץ לסולם: הישארו ב־${keyName}.`),
    'd6.third': t('Add one leap of a 3rd.', 'הוסיפו קפיצה אחת של טרצה.'),
    'd6.fourth': t('Add one leap of a 4th or more.', 'הוסיפו קפיצה אחת של קוורטה או יותר.'),
    'd6.approach': t('Add one approach note (a half step into a chord tone).', 'הוסיפו צליל גישה אחד (חצי טון אל צליל של האקורד).'),
    'd6.enclosure': t('Add an enclosure or a tension.', 'הוסיפו כיתור או מתח.'),
    d7: t(`End on a chord tone of ${chord}.`, `סיימו על צליל של ${chord}.`),
    d8: t('Same line as before: sing a new one.', 'אותו קו כמו קודם: שירו קו חדש.'),
    d9: t(`Too wide for this level: keep it within ${n} semitones.`, `רחב מדי לרמה הזאת: עד ${n} חצאי טונים.`),
  };
  return LINES[r.cause][lang];
}

/** A lap's one verdict line (§12 singline.v.*), the names in the player's naming. */
export function slVerdictText(v: SLLine, lang: Lang, settings: Settings, key: number): string {
  const he = lang === 'he';
  const name = (m?: number) => `${m === undefined ? '–' : noteNameIn(m, key, settings, lang)}`;
  const k = v.k ?? 1;
  switch (v.key) {
    case 'clean':
      return he ? 'ניגנתם את הקו שלכם ✓' : 'You played your line ✓';
    case 'note':
      return v.b === undefined ? (he ? `צליל ${k}: שרתם ${name(v.a)}, לא נוגן.` : `Note ${k}: you sang ${name(v.a)}, not played.`) : he ? `צליל ${k}: שרתם ${name(v.a)}, ניגנתם ${name(v.b)}.` : `Note ${k}: you sang ${name(v.a)}, played ${name(v.b)}.`;
    case 'extra':
      return he ? `צליל אחד מיותר אחרי צליל ${k}.` : `One extra note after note ${k}.`;
    case 'contour':
      return he ? `צליל ${k} ירד; שרתם אותו עולה.` : `Note ${k} went down; you sang it up.`;
    case 'rhythm':
      return he ? `צליל ${k} הגיע מאוחר.` : `Note ${k} came late.`;
    case 'passed':
      return he ? 'הסיבוב עבר' : 'Lap passed';
  }
}
