// Classical harmony lessons (owner 2026-12-19, docs/AUDIT-TRACK-SUBAREAS-2026-12-19.md): the facts of the classical Building
// chords (Levels 6-8) and Connecting chords (Level 8) steps. Every fact is standard tonal theory (Aldwell & Schachter, Harmony
// and Voice Leading; Kostka & Payne, Tonal Harmony) and matches its generator (generate.ts cadenceProg: the cadence-vii7 ...
// cadence-dim7piv kinds).
import type { Stimulus } from '../../engine/lesson';
import type { MiniLesson } from '../miniTypes';

const chord = (midis: number[], duration = 1.3): Stimulus => ({ kind: 'chord', midis, duration });
const SRC = { class: 'T', ref: 'Aldwell & Schachter, Harmony and Voice Leading; Kostka & Payne, Tonal Harmony' } as const;

export const LESSONS: MiniLesson[] = [
  {
    id: 'four-part-voicing',
    area: 'harmony',
    emoji: 'SATB',
    title: { en: 'Four parts from Roman numerals', he: 'ארבעה קולות מספרות רומיות' },
    takeaway: {
      en: 'The left hand plays the bass, the right hand three upper voices. Roman numerals give the chord, the figures give the bass note. Keep common tones, move the rest by step, no parallel fifths or octaves, never double the leading tone.',
      he: 'יד שמאל מנגנת את הבס, יד ימין שלושה קולות עליונים. הספרות הרומיות נותנות את האקורד, והמספרים נותנים את צליל הבס. משאירים צלילים משותפים, מזיזים את השאר בצעד, בלי קווינטות או אוקטבות מקבילות, ולעולם לא מכפילים את הצליל המוביל.',
    },
    source: SRC,
    steps: [
      {
        say: { en: 'A chorale texture has four voices: bass, tenor, alto and soprano. On the piano the bass goes to the left hand and the other three to the right.', he: 'מרקם של כורל הוא ארבעה קולות: בס, טנור, אלט וסופרן. בפסנתר הבס עובר ליד שמאל ושלושת האחרים ליד ימין.' },
        play: [chord([36, 64, 67, 72], 1.4)],
      },
      {
        say: { en: 'The Roman numeral names the chord. The figure under the bass says which note is lowest: 6 means the 3rd, 6/4 the 5th. For a seventh chord, 6/5 is the 3rd, 4/3 the 5th and 4/2 the 7th in the bass.', he: 'הספרה הרומית קובעת את האקורד. המספר מתחת לבס אומר איזה צליל נמצא הכי נמוך: 6 הוא הטרצה, 6/4 הקווינטה. באקורד ספטימה, 6/5 הוא הטרצה, 4/3 הקווינטה ו-4/2 הספטימה בבס.' },
        show: { text: { en: 'I · I6 · I6/4 · V7 · V6/5 · V4/3 · V4/2', he: 'I · I6 · I6/4 · V7 · V6/5 · V4/3 · V4/2' } },
      },
      {
        say: { en: 'In a phrase, keep the notes that two chords share and move the other voices the shortest way. Here I goes to V6 and back: the upper voices barely move.', he: 'במשפט משאירים את הצלילים המשותפים ומזיזים את שאר הקולות בדרך הקצרה ביותר. כאן עוברים מ-I אל V6 וחוזרים: הקולות העליונים כמעט לא זזים.' },
        play: [chord([36, 64, 67, 72], 1), chord([47, 62, 67, 71], 1), chord([36, 64, 67, 72], 1.4)],
      },
      {
        say: { en: 'Two voices a perfect fifth or an octave apart must not move to another fifth or octave together. The leading tone is not doubled, and it rises to the tonic. A chord 7th falls by step.', he: 'שני קולות במרחק קווינטה זכה או אוקטבה לא זזים יחד אל קווינטה או אוקטבה אחרת. הצליל המוביל לא מוכפל, והוא עולה אל הטוניקה. ספטימה באקורד יורדת בצעד.' },
      },
      {
        say: { en: 'In the exercise: play the bass with the left hand and three voices with the right, and watch the voices that must rise or fall.', he: 'בתרגיל: נגנו את הבס ביד שמאל ושלושה קולות ביד ימין, והשגיחו על הקולות שחייבים לעלות או לרדת.' },
      },
    ],
  },
  {
    id: 'leading-tone-sevenths',
    area: 'harmony',
    emoji: 'vii',
    title: { en: 'The leading-tone seventh chord', he: 'ספטאקורד הצליל המוביל' },
    takeaway: {
      en: 'Built on the 7th degree: half-diminished in major (B D F A in C), fully diminished in minor (B D F A♭). The leading tone rises, the 7th falls a step, the diminished 5th falls to the 3rd.',
      he: 'בנוי על הדרגה השביעית: חצי־מוקטן במז׳ור (סי רה פה לה בדו), מוקטן מלא במינור (סי רה פה לה♭). הצליל המוביל עולה, הספטימה יורדת בצעד, והקווינטה המוקטנת יורדת אל הטרצה.',
    },
    source: SRC,
    steps: [
      {
        say: { en: 'Stack thirds on the 7th degree. In C major: B, D, F, A. The triad is diminished and the 7th is a minor 7th above B, so the chord is half-diminished.', he: 'מערימים טרצות על הדרגה השביעית. בדו מז׳ור: סי, רה, פה, לה. המשולש מוקטן והספטימה היא ספטימה קטנה מעל סי, ולכן האקורד חצי־מוקטן.' },
        play: [chord([59, 62, 65, 69], 1.4)],
        show: { text: { en: 'vii°ø7', he: 'vii°ø7' } },
      },
      {
        say: { en: 'In C minor the 7th degree is raised, and the 6th degree is A flat: B, D, F, A flat. All the thirds are minor, so the chord is fully diminished.', he: 'בדו מינור הדרגה השביעית מורמת, והשישית היא לה♭: סי, רה, פה, לה♭. כל הטרצות קטנות, ולכן האקורד מוקטן מלא.' },
        play: [chord([59, 62, 65, 68], 1.4)],
        show: { text: { en: 'vii°7', he: 'vii°7' } },
      },
      {
        say: { en: 'It resolves to the tonic, from root position or an inversion. B rises to C, the 7th falls to G, F falls to E. With D in the bass (6/5) it goes to I6, because D to C with A to G would be parallel fifths.', he: 'הוא נפתר אל הטוניקה, ממצב יסוד או מהיפוך. סי עולה לדו, הספטימה יורדת לסול, פה יורד למי. כשרה בבס (6/5) הוא עובר אל I6, כי רה אל דו עם לה אל סול היו קווינטות מקבילות.' },
        play: [chord([47, 62, 65, 69], 1), chord([48, 64, 67, 72], 1.2), chord([50, 59, 65, 69], 1), chord([52, 60, 67, 72], 1.4)],
      },
      {
        say: { en: 'The same chord built on another degree is a secondary leading-tone chord: the leading-tone seventh of V in C is F sharp, A, C, E flat, and it resolves to V.', he: 'אותו אקורד על דרגה אחרת הוא אקורד צליל מוביל משני: ספטאקורד הצליל המוביל של V בדו הוא פה♯, לה, דו, מי♭, והוא נפתר אל V.' },
        play: [chord([54, 60, 63, 69], 1), chord([43, 62, 67, 71], 1.4)],
      },
    ],
  },
  {
    id: 'secondary-dominants',
    area: 'harmony',
    emoji: 'V/V',
    title: { en: 'Secondary dominants in four parts', he: 'דומיננטות משניות בארבעה קולות' },
    takeaway: {
      en: 'A secondary dominant is the V7 of a chord other than the tonic. Its third is the leading tone of that chord and rises; its 7th falls a step. In C: V7/V is D7, V7/vi is E7, V7/ii is A7, V7/iii is B7, V7/IV is C7.',
      he: 'דומיננטה משנית היא V7 של אקורד שאינו הטוניקה. הטרצה שלה היא הצליל המוביל של אותו אקורד ועולה; הספטימה יורדת בצעד. בדו: V7/V הוא D7, V7/vi הוא E7, V7/ii הוא A7, V7/iii הוא B7, V7/IV הוא C7.',
    },
    source: SRC,
    steps: [
      {
        say: { en: 'Any major or minor chord can be pointed at by its own dominant seventh. D7 points at G: V7 of V, written V7/V.', he: 'אפשר להצביע על כל אקורד מז׳ור או מינור באמצעות ספטאקורד הדומיננטה שלו. D7 מצביע על G: V7 של V, בכתיב V7/V.' },
        play: [chord([50, 54, 57, 60], 1), chord([43, 55, 59, 62], 1.4)],
        show: { text: { en: 'V7/V → V', he: 'V7/V → V' } },
      },
      {
        say: { en: 'Its third, F sharp, is the leading tone of G and rises to it. Its 7th, C, falls to B. The accidental in the chord is the sign of a secondary dominant.', he: 'הטרצה שלו, פה♯, היא הצליל המוביל של סול ועולה אליו. הספטימה, דו, יורדת לסי. הסימן המשתנה באקורד הוא הסימן לדומיננטה משנית.' },
      },
      {
        say: { en: 'The inversions work as in V7: 6/5 has the 3rd in the bass, 4/3 the 5th, 4/2 the 7th. V6/5 of V has F sharp in the bass and goes to V with the bass rising a half step.', he: 'ההיפוכים כמו ב-V7: ב-6/5 הטרצה בבס, ב-4/3 הקווינטה, ב-4/2 הספטימה. V6/5 של V עם פה♯ בבס עובר אל V כשהבס עולה בחצי טון.' },
        play: [chord([42, 57, 60, 62], 1), chord([43, 55, 59, 62], 1.4)],
      },
      {
        say: { en: 'The same idea points at vi (E7), ii (A7), iii (B7) and IV (C7). Each leading tone is a new chromatic note, and each 7th falls to a note of the chord it points at.', he: 'אותו רעיון מצביע על vi‏ (E7), ‏ii‏ (A7), ‏iii‏ (B7) ו-IV‏ (C7). כל צליל מוביל הוא צליל כרומטי חדש, וכל ספטימה יורדת אל צליל באקורד שהיא מצביעה עליו.' },
      },
    ],
  },
  {
    id: 'diminished-seventh-pivot',
    area: 'harmony',
    emoji: 'dim7',
    title: { en: 'The diminished seventh: passing, common-tone and pivot', he: 'הספטאקורד המוקטן: עובר, צליל משותף וציר' },
    takeaway: {
      en: 'A diminished seventh is a stack of minor thirds, so any of its four notes can be read as the root. It resolves up a half step to four different tonics, and it can link a chord to its neighbours chromatically, and its voice leading is always by half step.',
      he: 'ספטאקורד מוקטן הוא ערימה של טרצות קטנות, ולכן אפשר לקרוא כל אחד מארבעת צלליו כשורש. הוא נפתר בחצי טון למעלה אל ארבע טוניקות שונות, ויכול לחבר אקורד לשכניו בדרך כרומטית, והובלת הקולות שלו תמיד בחצי טון.',
    },
    source: SRC,
    steps: [
      {
        say: { en: 'C sharp, E, G, B flat: every interval between neighbours is a minor third, and the chord divides the octave into four equal parts.', he: 'דו♯, מי, סול, סי♭: כל מרווח בין שכנים הוא טרצה קטנה, והאקורד מחלק את האוקטבה לארבעה חלקים שווים.' },
        play: [chord([49, 52, 55, 58], 1.4)],
      },
      {
        say: { en: 'Read from C sharp it is the leading-tone seventh of D: C sharp goes up to D, B flat falls to A. In C major that is vii°7/ii, and the bass climbs C, C sharp, D.', he: 'כשקוראים מדו♯ הוא ספטאקורד הצליל המוביל של רה: דו♯ עולה לרה, סי♭ יורד ללה. בדו מז׳ור זה vii°7/ii, והבס מטפס דו, דו♯, רה.' },
        play: [chord([48, 64, 67, 72], 0.8), chord([49, 64, 67, 70], 0.8), chord([50, 62, 65, 69], 1.4)],
      },
      {
        say: { en: 'Read from E, the same notes are the leading-tone seventh of F: E goes up to F, D flat falls to C. So one chord can lead to D, F, A flat or B.', he: 'כשקוראים ממי, אותם צלילים הם ספטאקורד הצליל המוביל של פה: מי עולה לפה, רה♭ יורד לדו. כך אקורד אחד יכול להוביל אל רה, פה, לה♭ או סי.' },
        play: [chord([52, 55, 58, 61], 1), chord([53, 57, 60, 65], 1.4)],
      },
      {
        say: { en: 'A common-tone diminished seventh keeps one note of the chord it decorates. Over C: C, E flat, F sharp, A. C stays, E flat rises to E, F sharp rises to G, A falls to G. The chord is called a common-tone chord of the C major tonic.', he: 'ספטאקורד מוקטן עם צליל משותף שומר צליל אחד של האקורד שהוא מקשט. מעל דו: דו, מי♭, פה♯, לה. דו נשאר, מי♭ עולה למי, פה♯ עולה לסול, לה יורד לסול. האקורד נקרא אקורד צליל משותף של הטוניקה דו מז׳ור.' },
        play: [chord([36, 64, 67, 72], 1), chord([36, 57, 63, 66], 1), chord([36, 55, 64, 67], 1.4)],
      },
    ],
  },
  {
    id: 'modulation-pivot',
    area: 'harmony',
    emoji: 'mod',
    title: { en: 'Modulating by a pivot chord', he: 'מודולציה באקורד ציר' },
    takeaway: {
      en: 'A pivot chord belongs to both keys and is heard first in the old one, then in the new. Closely related keys differ by at most one accidental. Confirm the new key with its own V7 and a cadence.',
      he: 'אקורד ציר שייך לשני הסולמות ונשמע קודם בישן ואז בחדש. סולמות קרובים שונים לכל היותר בסימן מפתח אחד. מאשרים את הסולם החדש ב-V7 שלו ובקדנצה.',
    },
    source: SRC,
    steps: [
      {
        say: { en: 'C major and G major differ by one sharp. A minor belongs to both: it is vi in C and ii in G. That makes it the pivot.', he: 'דו מז׳ור וסול מז׳ור שונים בדיאז אחד. לה מינור שייך לשניהם: הוא vi בדו ו-ii בסול. זה הופך אותו לציר.' },
        play: [chord([48, 64, 67, 72], 1), chord([45, 60, 64, 69], 1.4)],
        show: { text: { en: 'C: I – vi = G: ii', he: 'דו: I – vi = סול: ii' } },
      },
      {
        say: { en: 'After the pivot comes the new key’s own dominant: D7 with F sharp, the note that is not in C. Then G, and a cadence in G to settle it.', he: 'אחרי הציר בא הדומיננטה של הסולם החדש: D7 עם פה♯, הצליל שאינו בדו. אחר כך סול, וקדנצה בסול כדי לקבע אותו.' },
        play: [chord([42, 57, 60, 62], 1), chord([43, 55, 59, 62], 1.2), chord([45, 57, 60, 64], 1), chord([45, 54, 60, 62], 1), chord([43, 55, 59, 62], 1.5)],
      },
      {
        say: { en: 'In minor the relative major is the usual goal. C minor to E flat major: F minor is iv in C minor and ii in E flat, so it is the pivot.', he: 'במינור היעד הרגיל הוא המז׳ור היחסי. מדו מינור אל מי♭ מז׳ור: פה מינור הוא iv בדו מינור ו-ii במי♭, ולכן הוא הציר.' },
        show: { text: { en: 'Cm: i – iv = E♭: ii', he: 'דו מינור: i – iv = מי♭: ii' } },
      },
    ],
  },
];
