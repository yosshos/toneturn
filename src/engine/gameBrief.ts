// ONE-ENGINE-AUDIT item 4 (owner rule, memory path-names-and-brief + brief-before-task): every exercise opens with a short
// brief page, and the brief is the ONE TaskBrief (engine/drills/taskBrief.ts, ui/TaskBrief.tsx). A game's brief says what
// it is (the game's one-line goal: GAMES2 or EXTRA_WHAT below), how it is graded (HOW below: its rules, with the numbers
// read from the engine, never copied), and, where the board draws marks, the legend of those marks. It is mounted once, by
// the shared game cover (ui/GameCover.tsx CoverHero, on every game's setup page) — never per game. Pure (no React).
import { B_LAPS, B_LAP_PASS, B_LIVES } from './beginnerRun';
import { TAKES_PER_RUN, type TakeGame } from './instGames';
import { DRUM_GAME_ROUNDS } from './drumGames';
import { countNoun } from './plural';
import { GROOVE_OFF_ROUNDS } from './grooveOff';
import type { TaskBrief, TaskMode } from './drills/taskBrief';

type T2 = { en: string; he: string };
const t = (en: string, he: string): T2 => ({ en, he });
const pct = (x: number) => Math.round(x * 100);

/** The cover's one-line goal for the games outside GAMES2 (Echo Chain, Beat Echo, Truth or Bluff, ...). */
export const EXTRA_WHAT: Record<string, T2> = {
  melody: t('Hear the chain, play it back — one note longer each turn.', 'שומעים את השרשרת ומנגנים בחזרה — צליל נוסף בכל תור.'),
  rhythm: t('Hear the rhythm, tap it back — one beat longer each turn.', 'שומעים את המקצב ומקישים בחזרה — פעמה נוספת בכל תור.'),
  truefalse: t('A statement about music: true or bluff? Fast.', 'משפט על מוזיקה: אמת או בלוף? מהר.'),
  duel: t('Two players, one phone: the first right answer wins the round.', 'שני שחקנים, טלפון אחד: התשובה הנכונה הראשונה זוכה בסיבוב.'),
  daily: t('The same questions for everyone today.', 'אותן שאלות לכולם היום.'),
  ghost: t('Race your own best run.', 'מתחרים בריצה הטובה ביותר שלכם.'),
  online: t('Everyone answers the same question at once.', 'כולם עונים על אותה שאלה באותו רגע.'),
  groove: t('A fading click, the pocket, swing — keep the time yours.', 'קליק שנעלם, כיס וסווינג — הזמן נשאר שלכם.'),
};

const LIVES3 = t('Three lives. A wrong answer costs one.', 'שלושה חיים. תשובה שגויה עולה בחיים.');
const FAST3 = t('Three lives. Quick right answers score more.', 'שלושה חיים. תשובה נכונה ומהירה שווה יותר.');
const TIMED = t('A streak multiplies the score; a wrong answer costs 2 seconds.', 'רצף מכפיל את הניקוד; תשובה שגויה עולה 2 שניות.');
const DRUM = t(`${countNoun(DRUM_GAME_ROUNDS, 'rounds', 'en')}, each measured on the kit: clean 100 points, almost 70.`, `${countNoun(DRUM_GAME_ROUNDS, 'סיבובים', 'he')}, כל אחד נמדד על המערכת: נקי 100 נקודות, כמעט 70.`);
/** The shared take path (TakeShell): every note and its timing, one line after a take that names what missed. */
const takeHow = (g: TakeGame, en: string, he: string): T2 => t(`${TAKES_PER_RUN[g]} ${en}`, `${TAKES_PER_RUN[g]} ${he}`);

/** The marks a take game's board draws after a take (the same words as its on-board legend). */
const RIGHT_ANOTHER_MISSED = t('Marks: right · another note · missed', 'סימונים: נכון · צליל אחר · חסר');

interface Src {
  how: T2;
  /** Which mode of answering the game is (the brief's mode): ear, reading, or playing. */
  mode?: TaskMode;
  legend?: T2;
}

const HOW: Record<string, Src> = {
  // speed games
  'rush-chord': { how: TIMED, mode: 'read' },
  'rush-note': { how: TIMED, mode: 'read' },
  'rush-keysig': { how: TIMED, mode: 'read' },
  'rush-fretboard': { how: TIMED, mode: 'read' },
  'rush-interval': { how: TIMED, mode: 'ear' },
  'rush-scale': { how: TIMED, mode: 'ear' },
  'rush-progression': { how: t('A wrong answer costs a life; the cases get harder.', 'תשובה שגויה עולה בחיים; התיקים נעשים קשים יותר.'), mode: 'ear' },
  'rush-voicing': { how: t('Three lives, no clock. A wrong answer costs one; the cases get harder.', 'שלושה חיים, בלי שעון. תשובה שגויה עולה בחיים; התיקים נעשים קשים יותר.'), mode: 'ear' },
  'rush-standard': { how: t('No clock. A right answer scores; a faster one scores more.', 'בלי שעון. תשובה נכונה מזכה בניקוד; מהירה יותר — ביותר.'), mode: 'ear' },
  // ear and memory
  peakhunter: { how: t('10 rounds. The closer to the boosted band, the more points.', '10 סיבובים. ככל שקרובים יותר לפס המוגבר — יותר נקודות.'), mode: 'ear' },
  nametune: { how: t('10 rounds. A right pick scores; the faster, the more points.', '10 סיבובים. בחירה נכונה מזכה בניקוד; ככל שמהר יותר — יותר נקודות.'), mode: 'ear' },
  tuneup: { how: t('8 rounds. The closer you tune to the reference, the more points.', '8 סיבובים. ככל שהכיוון קרוב יותר לצליל הייחוס — יותר נקודות.'), mode: 'ear' },
  pitchmemory: { how: t('One try a day. The result is how many cents you are from your note.', 'ניסיון אחד ביום. התוצאה: כמה סנטים אתם רחוקים מהצליל שלכם.'), mode: 'ear' },
  melodypuzzle: { how: t('Put the notes in their slots, then check. Right slots score.', 'מניחים את התווים במשבצות ובודקים. משבצת נכונה מזכה בניקוד.'), mode: 'ear' },
  melody: { how: t('The chain grows by a note each round; a player who fails a round is out.', 'השרשרת גדלה בצליל בכל סיבוב; מי שנכשל בסיבוב יוצא.'), mode: 'ear' },
  rhythm: { how: t('The pattern grows by a beat each round; a player who fails a round is out.', 'התבנית גדלה בפעמה בכל סיבוב; מי שנכשל בסיבוב יוצא.'), mode: 'ear' },
  transcribe: { how: t('Five phrases. Points per note in place and in time; speed adds a bonus.', 'חמישה משפטים. נקודות לכל צליל במקומו ובזמן; מהירות מוסיפה בונוס.'), mode: 'ear' },
  reharm: { how: t('Three lives. A case counts when the bar and the name are both right.', 'שלושה חיים. תיק נספר כשהתיבה והשם שניהם נכונים.'), mode: 'ear' },
  crossword: { how: t('Check locks what is right; the rest gets one more try.', 'בדיקה נועלת את מה שנכון; השאר מקבל עוד ניסיון.'), mode: 'ear' },
  holdnote: { how: FAST3, mode: 'ear' },
  bordercontrol: { how: t('Three lives. A wrong stamp costs one.', 'שלושה חיים. חותמת שגויה עולה בחיים.'), mode: 'ear' },
  whichbrother: { how: LIVES3, mode: 'ear' },
  thirdjump: { how: t('Three lives. Right jumps in a row build the film cue.', 'שלושה חיים. קפיצות נכונות ברצף בונות מוזיקת סרט.'), mode: 'ear' },
  whichpair: { how: FAST3, mode: 'ear' },
  mirror: { how: t('Three lives. Every round is quicker.', 'שלושה חיים. כל סיבוב מהיר יותר.'), mode: 'ear' },
  darkside: { how: t('Tap Now the moment the borrowed chord arrives, then name it.', 'מקישים „עכשיו” ברגע שהאקורד השאול מגיע, ואז נותנים לו שם.'), mode: 'ear' },
  tonnetz: { how: t('The fewer moves to the target, the better the score.', 'ככל שפחות מהלכים אל היעד — הניקוד טוב יותר.'), mode: 'ear' },
  euclid: { how: t('Faster right answers score more.', 'תשובה נכונה ומהירה שווה יותר.'), mode: 'ear' },
  truefalse: { how: t('A right answer scores; faster scores more.', 'תשובה נכונה מזכה בניקוד; מהירה — ביותר.') },
  duel: { how: t('The first right answer takes the round.', 'התשובה הנכונה הראשונה לוקחת את הסיבוב.') },
  daily: { how: t('One set a day, the same for everyone; right answers score.', 'סט אחד ביום, זהה לכולם; תשובות נכונות מזכות בניקוד.') },
  ghost: { how: t('Your score against your own best run.', 'הניקוד שלכם מול הריצה הטובה ביותר שלכם.') },
  online: { how: t('Right answers score; faster scores more.', 'תשובות נכונות מזכות בניקוד; מהירות — ביותר.') },
  // rhythm
  highway: { how: t('Each tap is graded against its note, in time.', 'כל הקשה מדורגת מול התו שלה, בזמן.'), legend: t('Grades: Perfect · Good · Miss · Wrong note', 'דירוגים: מושלם · טוב · פספוס · תו אחר') },
  polylock: { how: t('Two bars with a guide, then six alone. Each hit is graded on its pulse.', 'שתי תיבות עם ליווי, ואז שש לבד. כל הקשה נבדקת מול הפעימה שלה.') },
  riffecho: { how: t('Six riffs, three lives. A riff counts when you play it back right, in its meter.', 'שישה ריפים, שלושה חיים. ריף נספר כשמנגנים אותו בחזרה נכון, במשקל שלו.') },
  groove: { how: t('Your timing is measured against the click.', 'הזמן שלכם נמדד מול הקליק.') },
  namegroove: { how: t('A right style scores; a faster answer scores more.', 'סגנון נכון מזכה בניקוד; תשובה מהירה יותר — ביותר.'), mode: 'ear' },
  'groove-off': { how: t(`${GROOVE_OFF_ROUNDS} grooves, each measured: the verdict, every limb's time, the tempo.`, `${GROOVE_OFF_ROUNDS} גרובים, כל אחד נמדד: התוצאה, הזמן של כל גפה, הטמפו.`) },
  // drums (DrumGame)
  land: { how: DRUM },
  'groove-echo': { how: DRUM, mode: 'ear' },
  'odd-echo': { how: DRUM, mode: 'ear' },
  'time-lock': { how: DRUM },
  'ghost-control': { how: DRUM },
  'rudiment-rush': { how: DRUM },
  kitread: { how: t('90 seconds. A right bar scores; a wrong answer costs 3 s.', '90 שניות. תיבה נכונה מזכה בניקוד; תשובה שגויה עולה 3 שניות.'), mode: 'ear' },
  // voice
  flight: { how: t('Three lives. A gate missed costs one.', 'שלושה חיים. פתח שהוחטא עולה בחיים.') },
  harmonyhold: { how: t('Five takes. Each is graded on the chord tone you hold while the chords move.', 'חמש הקלטות. כל אחת נבדקת לפי צליל האקורד שמחזיקים בזמן שהאקורדים זזים.') },
  singinterval: { how: t('90 seconds. A right note scores; a wrong note or a long silence costs 3 s.', '90 שניות. צליל נכון מזכה בניקוד; צליל שגוי או שתיקה ארוכה עולים 3 שניות.') },
  runcatcher: { how: t('Three lives. A badly missed run costs one.', 'שלושה חיים. ראן שהוחטא בגדול עולה בחיים.') },
  singback: { how: beginnerHow() },
  // SPEC-SING-YOUR-LINE (mockup screen 3): the inputs rule (O5) is the how-line (the Why? row's marks carry their legend on the take screen)
  singline: { how: t('Mic: your voice only. Keys: by MIDI.', 'מיקרופון: רק הקול. מקשים: מהמקלדת המחוברת.') },
  // instrument
  voicingsprint: { how: t('A voicing counts once all its notes are down; a wrong one costs 2 seconds.', 'וויסינג נספר כשכל הצלילים שלו לחוצים; שגוי עולה 2 שניות.') },
  compcaller: { how: t('Four takes, three lives. Each is graded on the called rhythm, switched on the bar.', 'ארבע הקלטות, שלושה חיים. כל אחת נבדקת לפי המקצב שנקרא, עם החלפה על התיבה.') },
  elevator: { how: LIVES3 },
  guidetone: { how: t('Each change is graded on the beat; a clean lap makes the next a little faster.', 'כל החלפה נבדקת על הפעמה; סיבוב נקי מאיץ קצת את הבא.') },
  bhtime: { how: t('Graded on the rule: chord notes on the beats, diminished notes between.', 'נבדק לפי הכלל: צלילי האקורד על הפעמות, הצלילים המוקטנים ביניהם.') },
  staffrunner: { how: beginnerHow() },
  rootcatch: { how: beginnerHow() },
  strumchange: { how: beginnerHow() },
  rebound: { how: beginnerHow() },
  // take games on the shared take path
  playback: { how: takeHow('playback', 'phrases. Every note and its timing are graded; one line says what missed.', 'משפטים. כל צליל והתזמון שלו נבדקים; שורה אחת אומרת מה החטיא.'), legend: RIGHT_ANOTHER_MISSED },
  rootsear: { how: takeHow('rootsear', 'progressions. One root per chord, in order; one line says what missed.', 'מהלכים. שורש אחד לכל אקורד, לפי הסדר; שורה אחת אומרת מה החטיא.'), legend: RIGHT_ANOTHER_MISSED },
  walkchanges: { how: takeHow('walkchanges', 'charts. A beat counts when it is in time; the marked beats keep the rule.', 'מהלכים. פעמה נספרת כשהיא בזמן; הפעמות המסומנות שומרות על הכלל.'), legend: t('Marks: right, in time · late or another note · missed', 'סימונים: נכון ובזמן · מאוחר או צליל אחר · חסר') },
  changerace: { how: takeHow('changerace', 'takes. A chord counts when it is strummed clean, on its beat.', 'הקלטות. אקורד נספר כשפורטים אותו נקי, על הפעמה שלו.'), legend: t('Marks: on the beat · off the beat · not clear · other chord · missed', 'סימונים: על הפעמה · לא על הפעמה · לא ברור · אקורד אחר · חסר') },
  call5432: { how: takeHow('call5432', 'calls. Rubato first, then with the band; notes and timing are graded.', 'קריאות. קודם רובאטו, אחר כך עם הלהקה; הצלילים והתזמון נבדקים.'), legend: t('Marks: right · late · wrong or missed', 'סימונים: נכון · מאוחר · שגוי או חסר') },
  enclosure: { how: takeHow('enclosure', 'targets. The figure, the landing and the beat are all graded.', 'מטרות. הכיתור, הנחיתה והפעמה נבדקים.'), legend: t('Marks: right · figure, landing or beat off', 'סימונים: נכון · הכיתור, הנחיתה או הפעמה לא מדויקים') },
};

/** The five beginner games share one run: laps, lives and the lap pass share. */
function beginnerHow(): T2 {
  return t(`${B_LAPS} laps, ${B_LIVES} lives. A lap passes at ${pct(B_LAP_PASS)} % right; a failed lap costs a life.`, `${countNoun(B_LAPS, 'סיבובים', 'he')}, ${B_LIVES} חיים. סיבוב עובר ב־${pct(B_LAP_PASS)}% נכון; סיבוב שנכשל עולה בחיים.`);
}

/** The game ids that have a brief (every game on a cover but the Drills tile, which has the drill brief). */
export const GAME_BRIEF_IDS: string[] = Object.keys(HOW);

/**
 * The brief of a game: its goal line (`what`, the cover's), how it is graded and the legend of its marks. The kind is
 * `game:<id>`, so a game is its own task kind; the answer mode is the game's (ear, reading or playing).
 */
export function gameBriefOf(id: string, what: T2): TaskBrief | null {
  const s = HOW[id];
  if (!s) return null;
  return { kind: `game:${id}`, mode: s.mode ?? 'play', what, how: s.how, hideMaterial: false, ...(s.legend ? { legend: s.legend } : {}) };
}
