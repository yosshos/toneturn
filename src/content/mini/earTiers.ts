// Ear content per level (zoom-out A 2026-12-01 gap 1): the quick lessons before the new Ear topics. Harmonic rhythm
// and harmonic sequences (gap E2) have their own lessons; the odd one out opens with the major / minor lesson and "choose the answer" with the call and
// response lesson, which already teach what those levels ask. Every fact matches src/engine/topicsEarTiers.ts.
import type { Stimulus } from '../../engine/lesson';
import type { MiniLesson } from '../miniTypes';

const ch = (midis: number[], duration = 0.55): Stimulus => ({ kind: 'chord', midis, duration });
const C = [48, 60, 64, 67];
const F = [41, 60, 65, 69];
const G = [43, 59, 62, 67];
const Am = [45, 60, 64, 69];
/** Eight beats of block chords, `per` beats each. */
const beats = (chords: number[][], per: number): Stimulus[] => chords.flatMap((c) => Array.from({ length: per }, () => ch(c)));
/** Block chords at a steady pace (a harmonic sequence: bass + three voices). */
const seq = (chords: number[][]): Stimulus[] => chords.map((c, i) => ch(c, i === chords.length - 1 ? 1.2 : 0.8));
// C major, root position, the upper voices close (each list: bass, then three upper voices).
const Bdim = [47, 62, 65, 71];
const Em = [40, 64, 67, 71];
const Dm = [38, 62, 65, 69];
const Dm2 = [50, 62, 65, 69];
const Em2 = [52, 64, 67, 71];
const Clow = [36, 64, 67, 72];
const Dm3 = [50, 65, 69, 74];
const Bdim3 = [47, 65, 71, 74];
const Em3 = [52, 67, 71, 76];
const Chigh = [48, 67, 72, 76];

export const LESSONS: MiniLesson[] = [
  {
    id: 'harmonic-rhythm',
    area: 'harmony',
    emoji: 'H',
    title: { en: 'Harmonic rhythm', he: 'קצב הרמוני' },
    takeaway: {
      en: 'Harmonic rhythm is how often the chords change, against the beat that keeps going. Count the beats, listen for the bass and the colour to move. Before a cadence the changes often come faster.',
      he: 'קצב הרמוני הוא כמה פעמים האקורדים מתחלפים, מול הפעמה שממשיכה. סופרים פעמות, ומקשיבים מתי הבס והצבע זזים. לפני קדנצה החילופים מגיעים לעתים קרובות מהר יותר.',
    },
    steps: [
      {
        say: { en: 'The beat goes on at one speed. The chords can change at another speed: once a bar, every two beats, or on every beat. That speed of change is called the harmonic rhythm.', he: 'הפעמה ממשיכה במהירות אחת. האקורדים יכולים להתחלף במהירות אחרת: פעם בתיבה, כל שתי פעמות, או בכל פעמה. מהירות החילופים הזאת נקראת קצב הרמוני.' },
        play: beats([C, F], 4),
        show: { text: { en: 'C | F — once a bar', he: 'C | F — פעם בתיבה' } },
      },
      {
        say: { en: 'Here is the same beat with the chords changing twice as often: every two beats. The pulse did not get faster; only the harmony did.', he: 'הנה אותה פעמה, והאקורדים מתחלפים בתדירות כפולה: כל שתי פעמות. הפעמה לא הואצה; רק ההרמוניה.' },
        play: beats([C, Am, F, G], 2),
        show: { text: { en: 'C Am | F G — every two beats', he: 'C Am | F G — כל שתי פעמות' } },
      },
      {
        say: { en: 'And on every beat: a new chord with each pulse, as in many hymns and chorales.', he: 'ובכל פעמה: אקורד חדש עם כל פעמה, כמו בהרבה מזמורים וכוראלים.' },
        play: beats([C, F, G, C, Am, F, G, C], 1),
      },
      {
        say: { en: 'How to hear it: count the beats aloud and notice when the bass moves and the colour changes. Each move is a chord change.', he: 'איך שומעים: סופרים את הפעמות בקול ושמים לב מתי הבס זז והצבע משתנה. כל תזוזה היא חילוף אקורד.' },
      },
      {
        say: { en: 'Composers often speed the changes up before a cadence, so the ending pushes forward: one chord a bar, then two.', he: 'מלחינים מאיצים לעתים קרובות את החילופים לפני קדנצה, כך שהסיום דוחף קדימה: אקורד אחד בתיבה, ואחר כך שניים.' },
        play: [...beats([C], 4), ...beats([Am], 4), ...beats([F, G], 2), ch(C, 1.4)],
      },
      {
        say: { en: 'To keep: the beat stays, the chords move; count, follow the bass, and listen for the push before the cadence.', he: 'מה לזכור: הפעמה נשארת, האקורדים זזים; סופרים, עוקבים אחרי הבס, ומקשיבים לדחיפה לפני הקדנצה.' },
      },
    ],
    more: [
      {
        say: { en: 'Harmonic rhythm is a rhythm of its own, laid over the beat. Two pieces at the same tempo can feel very different because one changes chord every beat and the other once in two bars.', he: 'קצב הרמוני הוא קצב בפני עצמו, מעל הפעמה. שני קטעים באותו טמפו יכולים להרגיש שונה מאוד, כי אחד מחליף אקורד בכל פעמה והשני פעם בשתי תיבות.' },
      },
      {
        say: { en: 'Chord changes usually fall on strong beats, most of all on beat one. So the harmonic rhythm also tells you where the bar begins.', he: 'חילופי אקורדים נופלים בדרך כלל על פעמות חזקות, ובעיקר על פעמה ראשונה. לכן הקצב ההרמוני גם מגלה איפה התיבה מתחילה.' },
        play: beats([C, F], 4),
      },
      {
        say: { en: 'Styles differ. A chorale often changes on every beat; much rock and pop holds a chord for a bar or two; the basic twelve-bar blues stays on I for four bars before it moves.', he: 'סגנונות שונים זה מזה. כוראל מחליף לעתים קרובות בכל פעמה; הרבה רוק ופופ מחזיקים אקורד תיבה או שתיים; הבלוז הבסיסי של שתים-עשרה תיבות נשאר על I ארבע תיבות לפני שהוא זז.' },
      },
      {
        say: { en: 'In jazz standards a ii–V often shares one bar, two beats each, while the I that follows takes a whole bar or more.', he: 'בסטנדרטים של ג׳אז ii–V חולקים לעתים קרובות תיבה אחת, שתי פעמות לכל אקורד, וה־I שאחריהם מקבל תיבה שלמה או יותר.' },
        play: [...beats([[50, 62, 65, 69], [43, 59, 62, 65]], 2), ...beats([C], 4)],
      },
      {
        say: { en: 'Speeding the changes up near a cadence adds drive; slowing them down, or holding one chord, lets the music settle.', he: 'האצת החילופים ליד קדנצה מוסיפה תנופה; האטה שלהם, או החזקת אקורד אחד, מאפשרת למוזיקה להירגע.' },
      },
      {
        say: { en: 'When you play or write, try the same chords at two harmonic rhythms and hear how the mood changes.', he: 'כשאתם מנגנים או כותבים, נסו את אותם אקורדים בשני קצבים הרמוניים ושמעו איך האווירה משתנה.' },
      },
    ],
  },
  {
    id: 'harmonic-sequence',
    area: 'harmony',
    emoji: 'S',
    title: { en: 'Harmonic sequences', he: 'סקוונצות הרמוניות' },
    takeaway: {
      en: 'A sequence repeats a short pattern of chords, each time higher or lower (a step or a 3rd away). Follow the bass: falling 5ths, falling 3rds, or the same pair moved by a step. The same pair in the same place is a repetition, not a sequence.',
      he: 'סקוונצה חוזרת על דגם קצר של אקורדים, בכל פעם גבוה או נמוך יותר (צעד או טרצה). עוקבים אחרי הבס: קווינטות יורדות, טרצות יורדות, או אותו זוג שזז בצעד. אותו זוג באותו מקום הוא חזרה, לא סקוונצה.',
    },
    steps: [
      {
        say: { en: 'A harmonic sequence takes a short pattern of chords, the model, and plays it again higher or lower, and again. Here is the most common one: each root falls a 5th.', he: 'סקוונצה הרמונית לוקחת דגם קצר של אקורדים, ומנגנת אותו שוב גבוה או נמוך יותר, ושוב. הנה הנפוצה ביותר: כל שורש יורד קווינטה.' },
        play: seq([C, F, Bdim, Em, Am, Dm, G, C]),
        show: { text: { en: 'I – IV – vii° – iii – vi – ii – V – I: down a 5th each time', he: 'I – IV – vii° – iii – vi – ii – V – I: בכל פעם קווינטה למטה' } },
      },
      {
        say: { en: 'The bass alternates: down a 5th, up a 4th, which lands on the same notes. Each pair of chords is the model; every pair starts a step lower. This is the descending fifths sequence, the circle of fifths inside one key.', he: 'הבס מתחלף: קווינטה למטה, קוורטה למעלה, שמגיעות לאותם צלילים. כל זוג אקורדים הוא הדגם; כל זוג מתחיל צעד נמוך יותר. זו סקוונצת הקווינטות היורדות, מעגל הקווינטות בתוך סולם אחד.' },
      },
      {
        say: { en: 'Turn it around and each root rises a 5th. The ascending fifths sequence sounds less final: each chord does not resolve into the next the way a dominant does.', he: 'הופכים את הכיוון וכל שורש עולה קווינטה. סקוונצת הקווינטות העולות נשמעת פחות סוגרת: כל אקורד לא נפתר אל הבא כמו דומיננטה.' },
        play: seq([C, G, Dm2, Am, Em2, Bdim]),
        show: { text: { en: 'I – V – ii – vi – iii – vii°: up a 5th each time', he: 'I – V – ii – vi – iii – vii°: בכל פעם קווינטה למעלה' } },
      },
      {
        say: { en: 'Down a 4th, up a step: the pairs start a 3rd lower each time. This descending thirds sequence opens the bass of Pachelbel’s Canon.', he: 'קוורטה למטה, צעד למעלה: כל זוג מתחיל טרצה נמוך יותר. סקוונצת הטרצות היורדות הזאת פותחת את הבס של הקנון של פכלבל.' },
        play: seq([C, G, Am, Em, F, Clow]),
        show: { text: { en: 'I – V | vi – iii | IV – I', he: 'I – V | vi – iii | IV – I' } },
      },
      {
        say: { en: 'Down a 3rd, up a 4th: the pairs climb a step each time. This is the ascending 5–6 sequence.', he: 'טרצה למטה, קוורטה למעלה: כל זוג מטפס צעד. זו סקוונצת 5–6 העולה.' },
        play: seq([C, Am, Dm3, Bdim3, Em3, Chigh]),
        show: { text: { en: 'I – vi | ii – vii° | iii – I', he: 'I – vi | ii – vii° | iii – I' } },
      },
      {
        say: { en: 'Compare: the same pair in the same place is only a repetition. A sequence always moves.', he: 'השוו: אותו זוג באותו מקום הוא רק חזרה. סקוונצה תמיד זזה.' },
        play: seq([C, F, C, F, C, F]),
      },
      {
        say: { en: 'To keep: hum the bass, find the model, and ask where each repeat goes: down a step, down a 3rd, up a step, or nowhere.', he: 'מה לזכור: מזמזמים את הבס, מוצאים את הדגם, ושואלים לאן כל חזרה הולכת: צעד למטה, טרצה למטה, צעד למעלה, או לשום מקום.' },
      },
    ],
    more: [
      {
        say: { en: 'In a sequence the chords are heard as a pattern more than as functions; the key is felt again at the cadence that ends it. That is why a sequence so often leads straight into a cadence: it is the way back home.', he: 'בסקוונצה שומעים את האקורדים כדגם יותר מאשר כתפקידים; הסולם מורגש שוב בקדנצה שמסיימת אותה. לכן סקוונצה מובילה כל כך הרבה פעמים ישר אל קדנצה: זו הדרך חזרה הביתה.' },
      },
      {
        say: { en: 'In a major key the descending fifths sequence passes through vii°, the diminished triad, and goes on to iii; inside a sequence that is normal.', he: 'בסולם מז׳ורי סקוונצת הקווינטות היורדות עוברת דרך vii°, המשולש המוקטן, וממשיכה אל iii; בתוך סקוונצה זה רגיל.' },
        play: seq([C, F, Bdim, Em]),
      },
      {
        say: { en: 'Add a 7th to each chord and the descending fifths sequence becomes a chain of ii–V motions, the root motion of many jazz standards.', he: 'מוסיפים ספטימה לכל אקורד, וסקוונצת הקווינטות היורדות הופכת לשרשרת של תנועות ii–V, תנועת השורשים של סטנדרטים רבים בג׳אז.' },
      },
      {
        say: { en: 'A sequence that stays inside the key is diatonic: its copies keep the scale, so a major chord can return as a minor one. A sequence that copies the exact intervals, adding accidentals, is a real sequence and passes through other keys.', he: 'סקוונצה שנשארת בתוך הסולם היא דיאטונית: החזרות שומרות על הסולם, ולכן אקורד מז׳ורי יכול לחזור כמינורי. סקוונצה שמעתיקה את המרווחים בדיוק, ומוסיפה סימני היתק, היא סקוונצה ממשית ועוברת דרך סולמות אחרים.' },
      },
      {
        say: { en: 'A model is rarely repeated more than two or three times: after that the ear predicts every chord, and the composer breaks off toward a cadence.', he: 'דגם חוזר לרוב לא יותר משתיים או שלוש פעמים: אחרי זה האוזן כבר מנחשת כל אקורד, והמלחין עוצר ופונה לקדנצה.' },
        play: seq([C, F, Bdim, Em, Am, Dm, G, C]),
      },
    ],
  },
];

export const UNITS: Record<string, string> = {
  'topic:harmonic-rhythm': 'harmonic-rhythm',
  'topic:harmonic-sequence': 'harmonic-sequence',
  'topic:odd-chord': 'major-minor',
  'topic:call-answer': 'call-response',
};
