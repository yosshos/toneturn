// Ear content per level (zoom-out A 2026-12-01 gap 1): the quick lessons before the new Ear topics. Harmonic rhythm
// has its own lesson; the odd one out opens with the major / minor lesson and "choose the answer" with the call and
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
];

export const UNITS: Record<string, string> = {
  'topic:harmonic-rhythm': 'harmonic-rhythm',
  'topic:odd-chord': 'major-minor',
  'topic:call-answer': 'call-response',
};
