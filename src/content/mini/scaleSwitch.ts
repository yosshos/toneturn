// Mini-lessons — see ../miniTypes.ts for the format and ./example.ts for the voice.
// SPEC-SCALE-SWITCHING §6.4 (P2): the quick lesson that opens the piano's "Switching scales" steps (k-switch). Standard
// theory only (no author's name on these drills, §1): a scale can start on any degree; keys a 5th apart share six notes
// and differ in one (C / G: F and F♯); at a switch the line goes on to the next note of the new scale in the same
// direction (the `next` rule, §3.1), never back to the root.

import type { MiniLesson } from '../miniTypes';
import type { Stimulus } from '../../engine/lesson';

const notes = (midis: number[], each = 0.26): Stimulus => ({ kind: 'notes', midis, each });
const rest = (duration = 0.4): Stimulus => ({ kind: 'rest', duration });

// C major from its 3rd (E4 to E5 and back), C major up into G major (F♯ from the switch on), and the same downwards.
const FROM_3RD = [64, 65, 67, 69, 71, 72, 74, 76, 74, 72, 71, 69, 67, 65, 64];
const C_UP = [60, 62, 64, 65, 67, 69, 71, 72];
const G_ON = [74, 76, 78, 79, 81, 83];
const C_DOWN = [84, 83, 81, 79, 77, 76, 74, 72];
const G_DOWN = [71, 69, 67, 66, 64, 62];
const F_ON = [74, 76, 77, 79, 81, 82];

export const LESSONS: MiniLesson[] = [
  {
    id: 'scale-switch',
    area: 'play',
    emoji: 'scale',
    title: { en: 'Switching scales mid-line', he: 'מעבר בין סולמות באמצע קו' },
    takeaway: { en: 'At the switch, keep going: the next note of the new scale, the same direction. Never restart on the root.', he: 'בהחלפה ממשיכים: הצליל הבא של הסולם החדש, באותו כיוון. לא מתחילים מחדש מהשורש.' },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'A scale can start on any of its notes. Here is C major from its 3rd: E up to E, and back.', he: 'אפשר להתחיל סולם מכל צליל שלו. הנה דו מז׳ור מהדרגה השלישית: ממי עד מי, וחזרה.' },
        play: [notes(FROM_3RD)],
        show: { notes: FROM_3RD, key: 'C', text: { en: 'C major from E', he: 'דו מז׳ור ממי' } },
      },
      {
        say: { en: 'C major and G major are a 5th apart. They share six notes, and only one changes: F becomes F sharp.', he: 'דו מז׳ור וסול מז׳ור רחוקים קווינטה. יש להם שישה צלילים משותפים, ורק אחד משתנה: פה הופך לפה דיאז.' },
        play: [notes([65], 0.6), rest(0.2), notes([66], 0.6)],
        show: { notes: [65, 66], text: { en: 'C major: F · G major: F♯', he: 'דו מז׳ור: F · סול מז׳ור: F♯' } },
      },
      {
        say: { en: 'Up in C, then the switch to G. The line goes on to the next note of G above the last one, in the same direction.', he: 'עולים בדו, ואז מחליפים לסול. הקו ממשיך לצליל הבא של סול מעל האחרון, באותו כיוון.' },
        play: [notes([...C_UP, ...G_ON], 0.22)],
        show: { notes: [...C_UP, ...G_ON], text: { en: 'C D E F G A B C | D E F♯ G A B', he: 'C D E F G A B C | D E F♯ G A B' } },
      },
      {
        say: { en: 'Do not jump back to the new root, and do not play the last note twice. The line simply keeps flowing.', he: 'לא קופצים חזרה לשורש החדש, ולא מנגנים את הצליל האחרון פעמיים. הקו פשוט ממשיך לזרום.' },
        play: [notes([69, 71, 72, 74, 76, 78, 79], 0.26)],
        show: { notes: [69, 71, 72, 74, 76, 78, 79], text: { en: 'no restart · no repeat', he: 'בלי להתחיל מחדש · בלי לחזור' } },
      },
      {
        say: { en: 'The change is heard at the first note that differs: here the F sharp. Look a bar ahead and know the next scale before you reach it.', he: 'ההחלפה נשמעת בצליל הראשון ששונה: כאן הפה דיאז. מסתכלים תיבה קדימה ויודעים את הסולם הבא לפני שמגיעים אליו.' },
        play: [notes([72, 74, 76, 78], 0.4)],
        show: { notes: [72, 74, 76, 78], text: { en: 'the tell note: F♯', he: 'הצליל שמסגיר: F♯' } },
      },
      {
        say: { en: 'To keep: the next note of the new scale, the same direction, no restart.', he: 'לזכור: הצליל הבא של הסולם החדש, אותו כיוון, בלי להתחיל מחדש.' },
        show: { text: { en: 'next note · same direction · no restart', he: 'הצליל הבא · אותו כיוון · בלי להתחיל מחדש' } },
      },
    ],
    more: [
      {
        say: { en: 'Going down works the same way. Down in C, then the switch to G: the next note of G below the last one. The first note that differs is again the F sharp.', he: 'בירידה זה עובד אותו דבר. יורדים בדו, ואז מחליפים לסול: הצליל הבא של סול מתחת לאחרון. הצליל הראשון ששונה הוא שוב הפה דיאז.' },
        play: [notes([...C_DOWN, ...G_DOWN], 0.22)],
        show: { notes: [...C_DOWN, ...G_DOWN], text: { en: 'C B A G F E D C | B A G F♯ E D', he: 'C B A G F E D C | B A G F♯ E D' } },
      },
      {
        say: { en: 'The key a 5th below works too. C major and F major also share six notes; this time B becomes B flat.', he: 'גם הסולם שקווינטה מתחת עובד. דו מז׳ור ופה מז׳ור גם הם חולקים שישה צלילים; הפעם סי הופך לסי במול.' },
        play: [notes([...C_UP.slice(4), ...F_ON], 0.24)],
        show: { notes: [...C_UP.slice(4), ...F_ON], text: { en: 'C major: B · F major: B♭', he: 'דו מז׳ור: B · פה מז׳ור: B♭' } },
      },
      {
        say: { en: 'Up in one key, down in the other: at the top, turn straight into the new scale. Each bar has its own direction, so the turn is part of the line.', he: 'למעלה בסולם אחד, למטה בשני: בפסגה מסתובבים ישר אל הסולם החדש. לכל תיבה יש כיוון משלה, אז הסיבוב הוא חלק מהקו.' },
        show: { text: { en: 'up in C · down in G', he: 'למעלה בדו · למטה בסול' } },
      },
      {
        say: { en: 'Round the cycle of 4ths, every new key changes one note: C, then F adds B flat, then B flat adds E flat, and on through all twelve keys.', he: 'במעגל הקוורטות, כל סולם חדש משנה צליל אחד: דו, ואז פה מוסיף סי במול, ואז סי במול מוסיף מי במול, וכך הלאה בכל שנים־עשר הסולמות.' },
        show: { text: { en: 'C → F → B♭ → E♭ → …', he: 'C → F → B♭ → E♭ → …' } },
      },
      {
        say: { en: 'Keys further apart change more notes. A whole step up, C to D, changes two. A minor 3rd up, C to E flat, changes three. A tritone, C to F sharp, changes five.', he: 'סולמות רחוקים יותר משנים יותר צלילים. טון שלם למעלה, מדו לרה, משנה שניים. טרצה קטנה למעלה, מדו למי במול, משנה שלושה. טריטון, מדו לפה דיאז, משנה חמישה.' },
        show: { text: { en: 'D: 2 · E♭: 3 · F♯: 5', he: 'D: 2 · E♭: 3 · F♯: 5' } },
      },
      {
        say: { en: 'The common mistake is restarting each scale on its root. Hear it: two exercises glued together. Keep one line instead, in time, with the click.', he: 'הטעות הנפוצה היא להתחיל כל סולם מחדש מהשורש. שומעים: שני תרגילים מודבקים. במקום זה שומרים על קו אחד, בזמן, עם המטרונום.' },
        play: [notes([...C_UP, 67, 69, 71, 72], 0.22)],
        show: { text: { en: 'the restart: G again from its root', he: 'ההתחלה מחדש: שוב מהשורש סול' } },
      },
    ],
  },
];

