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
        play: [chord([36, 64, 67, 72], 1), chord([47, 62, 67, 74], 1), chord([36, 64, 67, 72], 1.4)],
      },
      {
        say: { en: 'Two voices a perfect fifth or an octave apart must not move to another fifth or octave together. The leading tone is not doubled, and it rises to the tonic. A chord 7th falls by step.', he: 'שני קולות במרחק קווינטה זכה או אוקטבה לא זזים יחד אל קווינטה או אוקטבה אחרת. הצליל המוביל לא מוכפל, והוא עולה אל הטוניקה. ספטימה באקורד יורדת בצעד.' },
        play: [chord([43, 62, 65, 71], 1), chord([48, 60, 64, 72], 1.4)],
      },
      {
        say: { en: 'In the exercise: play the bass with the left hand and three voices with the right, and watch the voices that must rise or fall.', he: 'בתרגיל: נגנו את הבס ביד שמאל ושלושה קולות ביד ימין, והשגיחו על הקולות שחייבים לעלות או לרדת.' },
      },
    ],
    more: [
      {
        say: { en: 'Spacing: keep the soprano, alto and tenor close, each within an octave of the one above it. Close position stacks them tightly; open position leaves a gap between tenor and alto. The bass is free to sit far below.', he: 'מרווחים: שומרים על הסופרן, האלט והטנור קרובים, כל אחד במרחק של עד אוקטבה מזה שמעליו. במיקום צפוף הם מוערמים קרוב; במיקום פתוח יש רווח בין הטנור לאלט. הבס חופשי לשבת הרבה למטה.' },
        play: [chord([48, 64, 67, 72], 1), chord([36, 55, 64, 72], 1.4)],
      },
      {
        say: { en: 'A triad has three notes and there are four voices, so one note is doubled. In root position double the root. In first inversion double the soprano or the bass, but never the leading tone. A seventh chord has four notes, so nothing is doubled.', he: 'באקורד משולש יש שלושה צלילים וארבעה קולות, ולכן צליל אחד מוכפל. במצב יסוד מכפילים את השורש. בהיפוך ראשון מכפילים את הסופרן או את הבס, אבל לעולם לא את הצליל המוביל. באקורד ספטימה יש ארבעה צלילים, ולכן אין הכפלה.' },
      },
      {
        say: { en: 'Contrary motion is the safest way to avoid parallels: when the bass rises, let the upper voices fall or stay, and the other way round. Here the bass climbs from C to G while the upper voices step down or hold.', he: 'תנועה מנוגדת היא הדרך הבטוחה ביותר להימנע ממקבילות: כשהבס עולה, הקולות העליונים יורדים או נשארים, ולהפך. כאן הבס עולה מדו לסול והקולות העליונים יורדים בצעד או נשארים.' },
        play: [chord([36, 64, 67, 72], 1), chord([43, 62, 67, 71], 1.4)],
      },
      {
        say: { en: 'Parallel fifths: two voices a fifth apart that move in the same direction to another fifth. The two lines sound like one voice doubled, and they lose their independence. Hear C and G move to D and A.', he: 'קווינטות מקבילות: שני קולות במרחק קווינטה שזזים באותו כיוון אל קווינטה אחרת. שני הקווים נשמעים כקול אחד מוכפל, והם מאבדים את העצמאות שלהם. שמעו את דו וסול עוברים אל רה ולה.' },
        play: [chord([48, 55], 0.9), chord([50, 57], 1.3)],
      },
      {
        say: { en: 'A common mistake is to write each chord from scratch. Ask first which notes the two chords share, hold them, and move the other voices to the nearest chord tone. A leap in an upper voice usually means a closer way existed.', he: 'טעות נפוצה היא לכתוב כל אקורד מאפס. שואלים קודם אילו צלילים שני האקורדים חולקים, משאירים אותם במקומם, ומזיזים את שאר הקולות אל צליל האקורד הקרוב ביותר. קפיצה בקול עליון בדרך כלל אומרת שהייתה דרך קרובה יותר.' },
      },
      {
        say: { en: 'Recap: the bass in the left hand and three voices in the right; keep them close; double the root of a root-position triad; move by step and keep common tones; avoid parallel fifths and octaves.', he: 'לסיכום: הבס ביד שמאל ושלושה קולות ביד ימין; שומרים אותם קרובים; מכפילים את השורש באקורד במצב יסוד; זזים בצעדים ומשאירים צלילים משותפים; נמנעים מקווינטות ואוקטבות מקבילות.' },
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
        play: [chord([47, 62, 65, 69], 1), chord([48, 60, 64, 67], 1.2), chord([50, 59, 65, 69], 1), chord([52, 60, 64, 67], 1.4)],
      },
      {
        say: { en: 'The same chord built on another degree is a secondary leading-tone chord: the leading-tone seventh of V in C is F sharp, A, C, E flat, and it resolves to V.', he: 'אותו אקורד על דרגה אחרת הוא אקורד צליל מוביל משני: ספטאקורד הצליל המוביל של V בדו הוא פה♯, לה, דו, מי♭, והוא נפתר אל V.' },
        play: [chord([54, 60, 63, 69], 1), chord([55, 59, 62, 67], 1.4)],
      },
      {
        say: { en: 'In a major key you can also borrow the fully diminished chord from the parallel minor: B, D, F, A flat in C major. Hear the half-diminished chord first, then the fully diminished one.', he: 'במז׳ור אפשר גם לשאול את האקורד המוקטן המלא מהמינור המקביל: סי, רה, פה, לה♭ בדו מז׳ור. שמעו קודם את החצי־מוקטן ואחר כך את המוקטן המלא.' },
        play: [chord([59, 62, 65, 69], 1), chord([59, 62, 65, 68], 1.4)],
      },
    ],
    more: [
      {
        say: { en: 'Why it works: B, D and F are also the top three notes of V7 (G, B, D, F). So the leading-tone seventh sounds like a dominant without its root, and it resolves like V7. Hear G7, then the chord above B.', he: 'למה זה עובד: סי, רה ופה הם גם שלושת הצלילים העליונים של V7 (סול, סי, רה, פה). לכן ספטאקורד הצליל המוביל נשמע כדומיננטה בלי שורש, והוא נפתר כמו V7. שמעו סול7, ואז את האקורד שמעל סי.' },
        play: [chord([55, 59, 62, 65], 1), chord([59, 62, 65, 69], 1.4)],
      },
      {
        say: { en: 'B and F make a tritone, a diminished fifth. It wants to close inward to a third: B rises to C, F falls to E. The fully diminished chord has a second tritone, D with A flat, and that one closes too.', he: 'סי ופה יוצרים טריטון, קווינטה מוקטנת. הוא רוצה להיסגר פנימה אל טרצה: סי עולה לדו, פה יורד למי. באקורד המוקטן המלא יש טריטון שני, רה עם לה♭, וגם הוא נסגר.' },
        play: [chord([59, 65], 0.9), chord([60, 64], 1.3)],
      },
      {
        say: { en: 'The figures name the bass, as for V7: 6/5 has D in the bass, 4/3 has F, 4/2 has A. Whatever the bass, the three resolutions stay: the leading tone rises, the 7th falls, the diminished fifth falls.', he: 'המספרים קובעים את הבס כמו ב־V7: ב־6/5 רה בבס, ב־4/3 פה, ב־4/2 לה. תמיד נשארות שלושת הפתרונות: הצליל המוביל עולה, הספטימה יורדת, והקווינטה המוקטנת יורדת.' },
      },
      {
        say: { en: 'The usual slip is to double the leading tone or to leave the 7th hanging. Say the resolutions before you play: B up, A down, F down. With D in the bass, go to the first inversion of the tonic, to avoid parallel fifths.', he: 'הטעות הרגילה היא להכפיל את הצליל המוביל או להשאיר את הספטימה תלויה. אומרים את הפתרונות לפני הנגינה: סי למעלה, לה למטה, פה למטה. כשרה בבס, ממשיכים להיפוך הראשון של הטוניקה כדי להימנע מקווינטות מקבילות.' },
      },
      {
        say: { en: 'Recap: built on the 7th degree; half-diminished in major, fully diminished in minor; it shares B, D and F with V7; the tritone closes inward; the leading tone rises, the 7th and the fifth fall.', he: 'לסיכום: בנוי על הדרגה השביעית; חצי־מוקטן במז׳ור, מוקטן מלא במינור; חולק עם V7 את סי, רה ופה; הטריטון נסגר פנימה; הצליל המוביל עולה, והספטימה והקווינטה יורדות.' },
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
        play: [chord([50, 57, 60, 66], 1), chord([43, 55, 59, 67], 1.4)],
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
        say: { en: 'The same idea points at vi (E7), ii (A7), iii (B7) and IV (C7). Each leading tone is a new chromatic note, and each 7th falls to a note of the chord it points at.', he: 'אותו רעיון מצביע על vi‏ (E7), ‏ii‏ (A7), ‏iii‏ (B7) ו־IV‏ (C7). כל צליל מוביל הוא צליל כרומטי חדש, וכל ספטימה יורדת אל צליל באקורד שהיא מצביעה עליו.' },
      },
      {
        say: { en: 'In context: C, then D7, then G, then C. The chromatic F sharp in the middle is what tells the ear that G has become a goal for a moment.', he: 'בהקשר: דו, אחר כך D7, אחר כך סול, ואז דו. הפה♯ הכרומטי באמצע הוא מה שאומר לאוזן שסול נעשה יעד לרגע.' },
        play: [chord([48, 64, 67, 72], 1), chord([50, 57, 60, 66], 1), chord([43, 55, 59, 67], 1), chord([48, 60, 64, 67], 1.5)],
      },
    ],
    more: [
      {
        say: { en: 'To spell a secondary dominant, find the root of the chord it points at and go up a perfect fifth: the target ii is D, so its dominant is A7; the target vi is A, so its dominant is E7. The dominant of V is D7, the dominant of IV is C7.', he: 'כדי לכתוב דומיננטה משנית, מוצאים את השורש של האקורד שהיא מצביעה עליו ועולים קווינטה זכה: היעד ii הוא רה, ולכן הדומיננטה שלו היא A7; היעד vi הוא לה, ולכן הדומיננטה שלו היא E7. הדומיננטה של V היא D7, הדומיננטה של IV היא C7.' },
      },
      {
        say: { en: 'A secondary dominant colours a chord for a moment. It is a tonicization, not a modulation: the key changes only if the new chord is confirmed by a cadence and the music stays there.', he: 'דומיננטה משנית צובעת אקורד לרגע. זו טוניקיזציה ולא מודולציה: הסולם משתנה רק אם האקורד החדש מאושר בקדנצה והמוזיקה נשארת שם.' },
      },
      {
        say: { en: 'Here E7 points at A minor and rests there: the leading tone G sharp rises to A, the 7th D falls to C. For a moment A minor sounds like home, and then C major returns.', he: 'כאן E7 מצביע על לה מינור ונח שם: הצליל המוביל סול♯ עולה ללה, והספטימה רה יורדת לדו. לרגע לה מינור נשמע כבית, ואז דו מז׳ור חוזר.' },
        play: [chord([40, 59, 68, 74], 1), chord([45, 57, 69, 72], 1.5)],
      },
      {
        say: { en: 'In minor the same idea works: in C minor, B flat 7 points at E flat, the relative major, and D7 points at G, the dominant. Hear B flat 7 resolve to E flat.', he: 'במינור אותו רעיון עובד: בדו מינור, סי♭7 מצביע על מי♭, המז׳ור היחסי, ו־D7 מצביע על סול, הדומיננטה. שמעו את סי♭7 נפתר אל מי♭.' },
        play: [chord([46, 65, 68, 74], 1), chord([51, 63, 67, 75], 1.5)],
      },
      {
        say: { en: 'Common mistake: playing the chromatic note too softly or forgetting it. The accidental is the whole point. Name it before you play: F sharp for G, C sharp for D, G sharp for A.', he: 'טעות נפוצה: לנגן את הצליל הכרומטי בשקט מדי או לשכוח אותו. הסימן המשתנה הוא העיקר. קוראים אותו בשמו לפני הנגינה: פה♯ בשביל סול, דו♯ בשביל רה, סול♯ בשביל לה.' },
      },
      {
        say: { en: 'Recap: a secondary dominant is the V7 of a chord that is not the tonic; its third rises to the target, its 7th falls; spell it a fifth above the target; one cadence turns a tonicization into a modulation.', he: 'לסיכום: דומיננטה משנית היא V7 של אקורד שאינו הטוניקה; הטרצה שלה עולה אל היעד, הספטימה יורדת; כותבים אותה קווינטה מעל היעד; קדנצה אחת הופכת טוניקיזציה למודולציה.' },
      },
    ],
  },
  {
    id: 'diminished-seventh-pivot',
    area: 'harmony',
    emoji: 'dim7',
    title: { en: 'The diminished seventh: passing, common-tone and pivot', he: 'הספטאקורד המוקטן: עובר, צליל משותף וציר' },
    takeaway: {
      en: 'A diminished seventh is a stack of minor thirds, so any of its four notes can be read as the root. It resolves up a half step to four different tonics, it links neighbouring chords chromatically, and a common-tone version decorates a chord and keeps one note.',
      he: 'ספטאקורד מוקטן הוא ערימה של טרצות קטנות, ולכן אפשר לקרוא כל אחד מארבעת צלליו כשורש. הוא נפתר בחצי טון למעלה אל ארבע טוניקות שונות, מחבר אקורדים שכנים בדרך כרומטית, וגרסה עם צליל משותף מקשטת אקורד ושומרת צליל אחד.',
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
        play: [chord([52, 58, 61, 67], 1), chord([53, 57, 60, 65], 1.4)],
      },
      {
        say: { en: 'A common-tone diminished seventh keeps one note of the chord it decorates. Over the C major tonic: C, E flat, F sharp, A. C stays, E flat rises to E, F sharp rises to G, A falls to G.', he: 'ספטאקורד מוקטן עם צליל משותף שומר צליל אחד של האקורד שהוא מקשט. מעל הטוניקה דו מז׳ור: דו, מי♭, פה♯, לה. דו נשאר, מי♭ עולה למי, פה♯ עולה לסול, לה יורד לסול.' },
        play: [chord([36, 64, 67, 72], 1), chord([36, 57, 63, 66], 1), chord([36, 55, 64, 67], 1.4)],
      },
      {
        say: { en: 'As a pivot, approach the chord in the old key and resolve it in the new. From C major, E, G, B flat, D flat is read as G, B flat, D flat, F flat: the leading-tone seventh of A flat. The same sound opens a new key.', he: 'כציר, ניגשים אל האקורד בסולם הישן ופותרים אותו בסולם החדש. מדו מז׳ור, מי, סול, סי♭, רה♭ נקרא כסול, סי♭, רה♭, פה♭: ספטאקורד הצליל המוביל של לה♭. אותו צליל פותח סולם חדש.' },
        play: [chord([48, 64, 67, 72], 1), chord([52, 58, 61, 67], 1), chord([51, 56, 60, 68], 1.5)],
      },
    ],
    more: [
      {
        say: { en: 'Every interval between neighbours is a minor third, so the chord looks the same from any of its notes. On the piano there are only three different diminished sevenths: from C, from C sharp and from D. Every other one is one of these in a new inversion.', he: 'כל מרווח בין שכנים הוא טרצה קטנה, ולכן האקורד נראה אותו דבר מכל אחד מצלליו. בפסנתר יש רק שלושה ספטאקורדים מוקטנים שונים: מדו, מדו♯ ומרה. כל האחרים הם אחד מהם בהיפוך אחר.' },
        play: [chord([48, 51, 54, 57], 1), chord([49, 52, 55, 58], 1), chord([50, 53, 56, 59], 1.3)],
      },
      {
        say: { en: 'In notation the chord has three minor thirds and one augmented second: C sharp, E, G, B flat. The leap from B flat up to C sharp is an augmented second, not a minor third. When you read the chord from another note you spell all four notes again.', he: 'בכתב יש באקורד שלוש טרצות קטנות וסקונדה מוגדלת אחת: דו♯, מי, סול, סי♭. הקפיצה מסי♭ אל דו♯ היא סקונדה מוגדלת ולא טרצה קטנה. כשקוראים את האקורד מצליל אחר, כותבים מחדש את כל ארבעת הצלילים.' },
      },
      {
        say: { en: 'Voice leading decides the resolution: find the leading tone, the note a half step below the target. In C sharp, E, G, B flat aimed at D minor, C sharp rises to D. The other notes close in by the shortest step: E to D or F, G to F, B flat to A.', he: 'הובלת הקולות קובעת את הפתרון: מוצאים את הצליל המוביל, הצליל שחצי טון מתחת ליעד. ב־דו♯, מי, סול, סי♭ שמכוון אל רה מינור, דו♯ עולה לרה. שאר הצלילים נסגרים בצעד הקצר ביותר: מי לרה או לפה, סול לפה, סי♭ ללה.' },
      },
      {
        say: { en: 'Used between two chords whose bass is a step apart, the chord passes the bass chromatically: C, C sharp, D. It has no stable sound of its own, so it always needs to move on. Listen again to the passing chord between C and D minor.', he: 'כשהוא בא בין שני אקורדים שהבס שלהם במרחק צעד, האקורד מעביר את הבס בצעדים כרומטיים: דו, דו♯, רה. אין לו צליל יציב משלו, ולכן הוא תמיד צריך להמשיך הלאה. שמעו שוב את האקורד העובר בין דו לרה מינור.' },
        play: [chord([48, 64, 67, 72], 0.8), chord([49, 64, 67, 70], 0.8), chord([50, 62, 65, 69], 1.4)],
      },
      {
        say: { en: 'Recap: a stack of minor thirds, so four possible roots and four possible targets; only three different chords on the keys; resolve the leading tone up a half step; a common-tone version keeps one note; as a pivot, respell it.', he: 'לסיכום: ערימה של טרצות קטנות, ולכן ארבעה שורשים אפשריים וארבעה יעדים אפשריים; רק שלושה אקורדים שונים על הקלידים; פותרים את הצליל המוביל בחצי טון למעלה; גרסה עם צליל משותף שומרת צליל אחד; כציר, כותבים אותו מחדש.' },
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
        say: { en: 'In minor the relative major is the usual goal. C minor to E flat major: F minor is iv in C minor and ii in E flat, so it is the pivot.', he: 'במינור היעד הרגיל הוא המז׳ור היחסי. מדו מינור אל מי♭ מז׳ור: פה מינור הוא iv בדו מינור ו־ii במי♭, ולכן הוא הציר.' },
        play: [chord([48, 63, 67, 72], 1), chord([53, 60, 65, 68], 1.2), chord([46, 65, 68, 74], 1), chord([51, 63, 67, 75], 1.5)],
        show: { text: { en: 'Cm: i – iv = E♭: ii', he: 'דו מינור: i – iv = מי♭: ii' } },
      },
      {
        say: { en: 'To find a pivot, list the chords of both keys. C major has C, Dm, Em, F, G, Am. G major has G, Am, Bm, C, D, Em. They share C, Em, G and Am. C is I in C and IV in G.', he: 'כדי למצוא ציר, רושמים את אקורדי שני הסולמות. בדו מז׳ור יש דו, רה מינור, מי מינור, פה, סול, לה מינור. בסול מז׳ור יש סול, לה מינור, סי מינור, דו, רה, מי מינור. המשותפים הם דו, מי מינור, סול ולה מינור. דו הוא I בדו ו־IV בסול.' },
      },
      {
        say: { en: 'The easy goals are the closely related keys. From C major they are G, F, A minor, E minor and D minor, each one accidental or fewer away from C.', he: 'היעדים הקלים הם הסולמות הקרובים. מדו מז׳ור אלה סול, פה, לה מינור, מי מינור ורה מינור, כל אחד במרחק של סימן מפתח אחד לכל היותר מדו.' },
      },
    ],
    more: [
      {
        say: { en: 'The order of events: establish the old key; sound the pivot chord, now heard in its new role; add a chord that belongs only to the new key; close with a cadence. Hear C, A minor, D7, G, as in the first example.', he: 'סדר האירועים: מבססים את הסולם הישן; מנגנים את אקורד הציר, שנשמע עכשיו בתפקידו החדש; מוסיפים אקורד ששייך רק לסולם החדש; סוגרים בקדנצה. שמעו דו, לה מינור, D7, סול, כמו בדוגמה הראשונה.' },
        play: [chord([48, 64, 67, 72], 0.9), chord([45, 60, 64, 69], 0.9), chord([42, 57, 60, 62], 0.9), chord([43, 55, 59, 62], 1.4)],
      },
      {
        say: { en: 'The other close direction goes the other way round the circle of fifths. D minor is ii in C and vi in F. After it comes C7, whose B flat is the note that is not in C major, and then F.', he: 'הכיוון הקרוב השני הולך הפוך במעגל הקווינטות. רה מינור הוא ii בדו ו־vi בפה. אחריו בא C7, שהסי♭ שלו הוא הצליל שאינו בדו מז׳ור, ואחר כך פה.' },
        play: [chord([50, 57, 62, 65], 1), chord([36, 55, 64, 70], 1), chord([41, 53, 65, 69], 1.5)],
      },
      {
        say: { en: 'The new key is confirmed by what it adds: the new leading tone and a cadence. One chord is not enough; if the music turns back at once, it was only a tonicization, a colour on one chord.', he: 'הסולם החדש מאושר במה שהוא מוסיף: הצליל המוביל החדש וקדנצה. אקורד אחד לא מספיק; אם המוזיקה חוזרת מיד, זו הייתה רק טוניקיזציה, צבע על אקורד אחד.' },
      },
      {
        say: { en: 'Common mistake: choosing a pivot that is only in the old key and leaving a gap before the new key. A pivot is a chord both keys own, and it comes just before the chord that belongs only to the new key.', he: 'טעות נפוצה: לבחור ציר ששייך רק לסולם הישן ולהשאיר רווח לפני הסולם החדש. ציר הוא אקורד ששני הסולמות הם הבעלים שלו, והוא בא רגע לפני האקורד ששייך רק לסולם החדש.' },
      },
      {
        say: { en: 'Recap: find a chord both keys share; hear it in the old key, then in the new; add the new leading tone with V7; close with a cadence; the closest goals differ by one accidental or none.', he: 'לסיכום: מוצאים אקורד ששני הסולמות חולקים; שומעים אותו בסולם הישן ואז בחדש; מוסיפים את הצליל המוביל החדש ב־V7; סוגרים בקדנצה; היעדים הקרובים ביותר שונים בסימן מפתח אחד או באף אחד.' },
      },
    ],
  },
];
