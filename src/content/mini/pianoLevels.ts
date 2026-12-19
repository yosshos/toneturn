// Mini-lessons — see ../miniTypes.ts for the format and ./example.ts for the voice.
// Zoom-out A (RESEARCH-EXERCISE-GAPS-PIANO): the quick lessons for the new piano levels, wired through theoryConcepts.ts.
//  - minor-pentatonic → scales-37 (ABRSM jazz / RSL scale lists): 1 ♭3 4 5 ♭7, the relative of the major pentatonic.
//  - digital-patterns → k-theory-8…10: the 1-2-3-5 cell, its 24 orders, and the cell round the cycle of 4ths over
//    dominant 7ths (the pattern practice of Bergonzi's Melodic Structures; only what the drills do is described).
//  - jazz-waltz → k-comp-8: rootless left-hand comping in 3/4, on 2 and 3, or two dotted quarters a bar.
// Standard theory only; every example is what the level's generator plays (generate.ts tp-digital / tp-digcycle,
// soloPianoDrills.ts genWaltzComp).

import type { MiniLesson } from '../miniTypes';
import type { Stimulus } from '../../engine/lesson';

const notes = (midis: number[], each = 0.26): Stimulus => ({ kind: 'notes', midis, each });
const chord = (midis: number[], duration = 1.2): Stimulus => ({ kind: 'chord', midis, duration });
const rest = (duration = 0.3): Stimulus => ({ kind: 'rest', duration });

// A minor pentatonic (A C D E G) up and down from A3; C major pentatonic (the same five notes) from C4.
const A_MIN_PENT = [57, 60, 62, 64, 67, 69];
const A_MIN_PENT_DOWN = [69, 67, 64, 62, 60, 57];
const C_MAJ_PENT = [60, 62, 64, 67, 69, 72];

// The 1-2-3-5 cell on C, major and minor; the six orders that start on 1.
const C1235 = [60, 62, 64, 67];
const CM1235 = [60, 62, 63, 67];
const FROM_1 = [[1, 2, 3, 5], [1, 2, 5, 3], [1, 3, 2, 5], [1, 3, 5, 2], [1, 5, 2, 3], [1, 5, 3, 2]];
const deg = (d: number): number => 60 + (d === 1 ? 0 : d === 2 ? 2 : d === 3 ? 4 : 7);
// Round the cycle from C7, each cell from the root nearest the last note (as tp-digcycle draws it): C7 F7 B♭7 E♭7.
const CYCLE = [60, 62, 64, 67, 65, 67, 69, 72, 70, 72, 74, 77, 63, 65, 67, 70];
// Option 1: up on C7, then 5-3-2-1 down on F7 from its 5th.
const UP_DOWN = [60, 62, 64, 67, 72, 69, 67, 65];

// Rootless left-hand voicings for ii–V–I–VI in C (Dm7 G7 Cmaj7 A7), and the roots under them.
const DM7 = [53, 57, 60, 64];
const G7 = [53, 57, 59, 64];
const CMAJ7 = [52, 55, 59, 62];
const A7 = [55, 59, 61, 66];
/** One 3/4 bar at 120: the bass on 1, the chord on 2 and 3. */
const on23 = (root: number, v: number[]): Stimulus[] => [chord([root], 0.5), chord(v, 0.5), chord(v, 0.5)];
/** One 3/4 bar at 120: two dotted quarters, on 1 and the "and" of 2. */
const dotted = (v: number[]): Stimulus[] => [chord(v, 0.75), chord(v, 0.75)];

export const LESSONS: MiniLesson[] = [
  {
    id: 'minor-pentatonic',
    area: 'play',
    emoji: 'scale',
    title: { en: 'The minor pentatonic', he: 'הפנטטוני המינורי' },
    takeaway: { en: 'Five notes: 1, flat 3, 4, 5, flat 7. The same notes as the major pentatonic a minor 3rd up.', he: 'חמישה צלילים: 1, ‏3 במול, 4, 5, ‏7 במול. אותם צלילים כמו הפנטטוני המז׳ורי טרצה קטנה מעל.' },
    source: { class: 'T', ref: 'standard theory texts: key signatures, seventh chords, scales and modes, harmony of the key, post-tonal modes' },
    steps: [
      {
        say: { en: 'The minor pentatonic has five notes: the root, the flat 3, the 4, the 5 and the flat 7. In A minor: A, C, D, E, G.', he: 'לפנטטוני המינורי חמישה צלילים: השורש, 3 במול, 4, 5 ו־7 במול. בלה מינור: A, ‏C, ‏D, ‏E, ‏G.' },
        play: [notes(A_MIN_PENT)],
        show: { notes: A_MIN_PENT, key: 'C', text: { en: '1 ♭3 4 5 ♭7', he: '1 ♭3 4 5 ♭7' } },
      },
      {
        say: { en: 'It has no half steps. The gaps are a minor 3rd and a whole step, so every note is safe and none pulls hard.', he: 'אין בו חצאי טונים. המרווחים הם טרצה קטנה וטון שלם, אז כל צליל בטוח ואף אחד לא מושך חזק.' },
        play: [notes([57, 60], 0.45), rest(0.2), notes([60, 62], 0.45)],
        show: { notes: [57, 60, 62], text: { en: 'minor 3rd · whole step', he: 'טרצה קטנה · טון שלם' } },
      },
      {
        say: { en: 'A minor pentatonic and C major pentatonic share the same five notes, like A minor and C major. Only the home note differs.', he: 'לה מינור פנטטוני ודו מז׳ור פנטטוני חולקים אותם חמישה צלילים, כמו לה מינור ודו מז׳ור. רק צליל הבית שונה.' },
        play: [notes(A_MIN_PENT, 0.22), rest(0.3), notes(C_MAJ_PENT, 0.22)],
        show: { notes: C_MAJ_PENT, text: { en: 'A C D E G = C D E G A', he: 'A C D E G = C D E G A' } },
      },
      {
        say: { en: 'The level goes: each hand alone over one and two octaves, then both hands together, in parallel and in contrary motion.', he: 'השלב מתקדם כך: כל יד לבד באוקטבה אחת ובשתיים, ואז שתי הידיים יחד, במקביל ובתנועה נגדית.' },
        show: { text: { en: 'each hand · together · contrary', he: 'כל יד · יחד · נגדי' } },
      },
      {
        say: { en: 'To keep: five notes, no half steps, home on the minor root.', he: 'לזכור: חמישה צלילים, בלי חצאי טונים, הבית על השורש המינורי.' },
        show: { text: { en: '1 ♭3 4 5 ♭7', he: '1 ♭3 4 5 ♭7' } },
      },
    ],
    more: [
      {
        say: { en: 'Built from the natural minor scale, it leaves out the 2 and the flat 6, the two notes a half step from their neighbours.', he: 'הוא נבנה מהמינור הטבעי ומשמיט את ה־2 ואת ה־6 במול, שני הצלילים שבמרחק חצי טון משכניהם.' },
        play: [notes([57, 59, 60, 62, 64, 65, 67, 69], 0.22)],
        show: { notes: [57, 59, 60, 62, 64, 65, 67, 69], text: { en: 'natural minor without 2 and ♭6', he: 'מינור טבעי בלי 2 ובלי ♭6' } },
      },
      {
        say: { en: 'Down is the same five notes in reverse. Keep the gaps even in time: the minor 3rd steps are wider on the keys, not longer in time.', he: 'בירידה אותם חמישה צלילים בסדר הפוך. שומרים על זמן אחיד: הטרצות הקטנות רחבות יותר על הקלידים, לא ארוכות יותר בזמן.' },
        play: [notes(A_MIN_PENT_DOWN, 0.24)],
        show: { notes: A_MIN_PENT_DOWN, text: { en: 'even in time', he: 'אחיד בזמן' } },
      },
      {
        say: { en: 'In contrary motion the hands start on the same root and move apart, then come back together.', he: 'בתנועה נגדית הידיים מתחילות על אותו שורש, מתרחקות, ואז חוזרות להיפגש.' },
        show: { text: { en: 'out from the root · back in', he: 'החוצה מהשורש · ובחזרה' } },
      },
      {
        say: { en: 'A common slip is adding a note that is not in it: the 2 or the 6. Say the five notes before you play.', he: 'טעות נפוצה היא להוסיף צליל שאינו בו: ה־2 או ה־6. אומרים את חמשת הצלילים לפני שמנגנים.' },
        play: [notes([57, 59, 60, 62, 64], 0.24)],
        show: { text: { en: 'B is not in A minor pentatonic', he: 'B לא בלה מינור פנטטוני' } },
      },
      {
        say: { en: 'Over an A minor chord any order of the five notes fits. Here is a short phrase made only from them, down and back home to A.', he: 'מעל אקורד לה מינור כל סדר של חמשת הצלילים מתאים. הנה משפט קצר שבנוי רק מהם, יורד וחוזר הביתה ללה.' },
        play: [chord([45, 57, 60, 64], 1), rest(0.2), notes([69, 67, 64, 62, 64, 60, 57], 0.28)],
      },
      {
        say: { en: 'Where it lives: blues, rock, soul and jazz solos. Over a minor chord it is the first scale most players reach for.', he: 'איפה זה חי: בסולואים של בלוז, רוק, סול וג׳אז. מעל אקורד מינורי זה הסולם הראשון שרוב הנגנים בוחרים.' },
      },
      {
        say: { en: 'Recap: root, flat 3, 4, 5, flat 7; the relative of the major pentatonic; each hand, then together.', he: 'סיכום: שורש, 3 במול, 4, 5, ‏7 במול; הקרוב של הפנטטוני המז׳ורי; כל יד, ואז יחד.' },
      },
    ],
  },
  {
    id: 'digital-patterns',
    area: 'jazz',
    emoji: 'jazz',
    title: { en: 'Digital patterns: 1-2-3-5', he: 'תבניות דיגיטליות: 1-2-3-5' },
    takeaway: { en: 'Four notes of the chord and its 9th, in every order, then round the cycle of 4ths, each cell from the nearest root.', he: 'ארבעה צלילים של האקורד והנונה שלו, בכל סדר, ואז לאורך מעגל הקוורטות, כל תא מהשורש הקרוב.' },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'A digital pattern is a short cell named by its degrees. The most used is 1-2-3-5: root, 2nd, 3rd and 5th of the chord.', he: 'תבנית דיגיטלית היא תא קצר שנקרא לפי הדרגות שלו. הנפוצה ביותר היא 1-2-3-5: שורש, סקונדה, טרצה וקווינטה של האקורד.' },
        play: [notes(C1235, 0.3)],
        show: { notes: C1235, text: { en: '1 2 3 5', he: '1 2 3 5' } },
      },
      {
        say: { en: 'Over a minor chord the 3rd is flat: 1, 2, flat 3, 5. The level plays each cell over the major chord, then the minor.', he: 'מעל אקורד מינורי הטרצה במול: 1, ‏2, ‏3 במול, 5. השלב מנגן כל תא מעל האקורד המז׳ורי, ואז המינורי.' },
        play: [notes(C1235, 0.26), rest(0.3), notes(CM1235, 0.26)],
        show: { notes: CM1235, text: { en: 'C: 1 2 3 5 · Cm: 1 2 ♭3 5', he: 'C: 1 2 3 5 · Cm: 1 2 ♭3 5' } },
      },
      {
        say: { en: 'Four notes have 24 orders. Six start on 1, six on 2, six on 3, six on 5. Here are the six from the root.', he: 'לארבעה צלילים יש 24 סדרים. שישה מתחילים ב־1, שישה ב־2, שישה ב־3, שישה ב־5. הנה השישה מהשורש.' },
        play: [notes(FROM_1.flat().map(deg), 0.2)],
        show: { text: { en: '1235 1253 1325 1352 1523 1532', he: '1235 1253 1325 1352 1523 1532' } },
      },
      {
        say: { en: 'Then the cell moves round the cycle of 4ths over dominant 7ths: C7, F7, B flat 7, E flat 7, and on. Each cell starts on the root nearest the last note.', he: 'אחר כך התא נע לאורך מעגל הקוורטות מעל ספטאקורדים דומיננטיים: C7, ‏F7, ‏B♭7, ‏E♭7, וכן הלאה. כל תא מתחיל בשורש הקרוב לצליל האחרון.' },
        play: [notes(CYCLE, 0.2)],
        show: { notes: CYCLE, text: { en: 'C7  F7  B♭7  E♭7', he: 'C7  F7  B♭7  E♭7' } },
      },
      {
        say: { en: 'To keep: say the degrees, find the nearest root, and keep the 8ths even across every change.', he: 'לזכור: אומרים את הדרגות, מוצאים את השורש הקרוב, ושומרים על שמיניות אחידות בכל החלפה.' },
        show: { text: { en: 'degrees · nearest root · even 8ths', he: 'דרגות · שורש קרוב · שמיניות אחידות' } },
      },
    ],
    more: [
      {
        say: { en: 'The 2 is the 9th of the chord. It is the one note of the four outside the triad, so it adds colour without leaving the chord.', he: 'ה־2 הוא הנונה של האקורד. זה הצליל היחיד מהארבעה שמחוץ למשולש, אז הוא מוסיף צבע בלי לעזוב את האקורד.' },
        play: [chord([48, 60, 64, 67], 1), rest(0.2), notes(C1235, 0.3)],
        show: { notes: [60, 62, 64, 67], chord: true, text: { en: '2 = 9', he: '2 = 9' } },
      },
      {
        say: { en: 'Learn the orders as a set, one starting note at a time. Read them as numbers first, then play them without looking.', he: 'לומדים את הסדרים כקבוצה, צליל פתיחה אחד בכל פעם. קודם קוראים אותם כמספרים, ואז מנגנים בלי להסתכל.' },
        show: { text: { en: 'from 1 · from 2 · from 3 · from 5', he: 'מ־1 · מ־2 · מ־3 · מ־5' } },
      },
      {
        say: { en: 'In the second version the direction alternates: up on one chord, then 5-3-2-1 down on the next, from its 5th.', he: 'בגרסה השנייה הכיוון מתחלף: עולים על אקורד אחד, ואז 5-3-2-1 יורדים על הבא, מהקווינטה שלו.' },
        play: [notes(UP_DOWN, 0.24)],
        show: { notes: UP_DOWN, text: { en: 'C7 up · F7 down', he: 'C7 עולה · F7 יורד' } },
      },
      {
        say: { en: 'The last level doubles the speed of the changes: a chord a beat, the cell in 16ths. All twelve dominants pass in three bars.', he: 'השלב האחרון מכפיל את קצב ההחלפות: אקורד בכל פעמה, התא בשש־עשריות. כל שתים־עשרה הדומיננטות עוברות בשלוש תיבות.' },
        show: { text: { en: 'a chord a beat', he: 'אקורד בכל פעמה' } },
      },
      {
        say: { en: 'A common mistake is starting every cell from the same low root, which makes big leaps and late changes. Take the nearest root instead.', he: 'טעות נפוצה היא להתחיל כל תא מאותו שורש נמוך, מה שיוצר קפיצות גדולות והחלפות מאוחרות. לוקחים במקום זה את השורש הקרוב.' },
      },
      {
        say: { en: 'Practise each order slowly first, in time, then raise the tempo step by step. Over the minor chord only the 3rd changes, so keep the hand shape and lower one finger.', he: 'מתרגלים כל סדר קודם לאט, בזמן, ואז מעלים את הטמפו בהדרגה. מעל האקורד המינורי משתנה רק הטרצה, אז שומרים על צורת היד ומורידים אצבע אחת.' },
      },
      {
        say: { en: 'These drills follow the 1-2-3-5 practice in Jerry Bergonzi’s Melodic Structures. Recap: one cell, every order, every key, the nearest root.', he: 'התרגילים האלה הולכים לפי תרגול ה־1-2-3-5 בספר Melodic Structures של ג׳רי ברגונזי. סיכום: תא אחד, כל סדר, כל סולם, השורש הקרוב.' },
      },
    ],
  },
  {
    id: 'jazz-waltz',
    area: 'jazz',
    emoji: 'jazz',
    title: { en: 'Jazz waltz comping', he: 'ליווי ואלס ג׳אז' },
    takeaway: { en: 'Three beats a bar, swung. Comp on 2 and 3 while the bass takes 1, or two dotted quarters across the bar.', he: 'שלוש פעמות בתיבה, בסווינג. מלווים על 2 ועל 3 כשהבס לוקח את 1, או שני רבעים מנוקדים לאורך התיבה.' },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'A jazz waltz is in 3/4: three beats a bar, with swung 8ths. Count it: one, two, three. The left hand comps with rootless voicings, as in 4/4.', he: 'ואלס ג׳אז הוא ב־3/4: שלוש פעמות בתיבה, עם שמיניות בסווינג. סופרים: אחת, שתיים, שלוש. יד שמאל מלווה בפריסות בלי שורש, כמו ב־4/4.' },
        show: { text: { en: '3/4 · swung 8ths', he: '3/4 · שמיניות בסווינג' } },
      },
      {
        say: { en: 'The first rhythm: the bass plays 1, the chord answers on 2 and 3.', he: 'המקצב הראשון: הבס מנגן את 1, והאקורד עונה על 2 ועל 3.' },
        play: [...on23(38, DM7), ...on23(38, DM7)],
        show: { notes: DM7, chord: true, text: { en: '1 (bass) · 2 · 3', he: '1 (בס) · 2 · 3' } },
      },
      {
        say: { en: 'The progression is ii, V, I, VI in C, two bars on each chord: D minor 7, G7, C major 7, A7.', he: 'המהלך הוא ii, ‏V, ‏I, ‏VI בדו, שתי תיבות על כל אקורד: Dm7, ‏G7, ‏Cmaj7, ‏A7.' },
        play: [chord(DM7, 0.9), chord(G7, 0.9), chord(CMAJ7, 0.9), chord(A7, 1.2)],
        show: { text: { en: 'Dm7 | G7 | Cmaj7 | A7', he: 'Dm7 | G7 | Cmaj7 | A7' } },
      },
      {
        say: { en: 'The second rhythm: two dotted quarters a bar, on 1 and on the and of 2. It sounds like two big beats across the three.', he: 'המקצב השני: שני רבעים מנוקדים בתיבה, על 1 ועל ה״ו״ של 2. זה נשמע כמו שתי פעמות גדולות לאורך השלוש.' },
        play: [...dotted(DM7), ...dotted(DM7), ...dotted(G7), ...dotted(G7)],
        show: { text: { en: '1 · and of 2', he: '1 · ה״ו״ של 2' } },
      },
      {
        say: { en: 'To keep: count three, feel the bar, keep the voicings close as the chords change.', he: 'לזכור: סופרים שלוש, מרגישים את התיבה, ושומרים על הפריסות קרובות כשהאקורדים מתחלפים.' },
        show: { text: { en: 'count 3 · close voicings', he: 'סופרים 3 · פריסות קרובות' } },
      },
    ],
    more: [
      {
        say: { en: 'Leaving 1 to the bass keeps the bar clear: the downbeat is low, the chords are light. Do not play the chord on 1 too.', he: 'כשמשאירים את 1 לבס התיבה נשארת נקייה: הפעמה הראשונה נמוכה, האקורדים קלים. לא מנגנים את האקורד גם על 1.' },
        play: [...on23(43, G7), ...on23(36, CMAJ7)],
      },
      {
        say: { en: 'The dotted-quarter rhythm puts a 6/8 feel over the 3/4. Keep counting three underneath, or the bar line slips.', he: 'המקצב ברבעים מנוקדים שם תחושה של 6/8 מעל ה־3/4. ממשיכים לספור שלוש מתחת, אחרת קו התיבה בורח.' },
        play: [...dotted(CMAJ7), ...dotted(CMAJ7)],
        show: { text: { en: '3/4 counted · 6/8 felt', he: 'סופרים 3/4 · מרגישים 6/8' } },
      },
      {
        say: { en: 'Move each voicing to the nearest notes of the next chord. From D minor 7 to G7 only one note moves: C down to B.', he: 'מזיזים כל פריסה לצלילים הקרובים של האקורד הבא. מ־Dm7 ל־G7 זז רק צליל אחד: דו יורד לסי.' },
        play: [chord(DM7, 1), chord(G7, 1.2)],
        show: { notes: [...DM7, ...G7], text: { en: 'C → B', he: 'C → B' } },
      },
      {
        say: { en: 'The level starts in free time: find each voicing and its move first, then play the rhythm in tempo.', he: 'השלב מתחיל בזמן חופשי: קודם מוצאים כל פריסה ואת המעבר שלה, ואז מנגנים את המקצב בטמפו.' },
      },
      {
        say: { en: 'A common slip is a fourth beat: the hand waits one beat too long and the bar becomes 4/4. Count out loud for the first takes.', he: 'טעות נפוצה היא פעמה רביעית: היד מחכה פעמה אחת יותר מדי והתיבה הופכת ל־4/4. סופרים בקול בניסיונות הראשונים.' },
      },
      {
        say: { en: 'Hear the two rhythms side by side on the same chords: first on 2 and 3 with the bass on 1, then the dotted quarters.', he: 'שומעים את שני המקצבים זה לצד זה על אותם אקורדים: קודם על 2 ועל 3 עם הבס על 1, ואז הרבעים המנוקדים.' },
        play: [...on23(38, DM7), ...on23(43, G7), ...dotted(DM7), ...dotted(G7)],
      },
      {
        say: { en: 'Where it lives: jazz waltzes such as Someday My Prince Will Come and Waltz for Debby. Recap: three beats, bass on 1, light chords, close voicings.', he: 'איפה זה חי: בוואלסים של ג׳אז כמו Someday My Prince Will Come ו־Waltz for Debby. סיכום: שלוש פעמות, בס על 1, אקורדים קלים, פריסות קרובות.' },
      },
    ],
  },
];
