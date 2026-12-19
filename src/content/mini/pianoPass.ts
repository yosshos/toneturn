// Mini-lessons — see ../miniTypes.ts for the format and ./example.ts for the voice.
// SPEC-LESSONS-PASS waves W1 and W2, PIANO rows (owner 2026-12-18): the lessons for piano levels that had none, each tied to
// the levels it teaches in teaches.ts (a concept row in theoryConcepts.ts, one lesson per concept).
//  W1  first-hands-together (k-first-2, k-first-6), first-positions (k-first-5), hand-balance (k-indep-7, k-indep-12),
//      blues-scale (scales-29).
//  W2  two-voices-one-hand (k-indep-3, k-indep-10), read-position-shifts (k-read-3), read-melody-held (k-read-4),
//      tie (k-rhythm-8), pop-accompaniment (k-first-11), charleston-shells (k-sharm-66), sus-chords (k-sharm-73),
//      shell-extensions (k-sharm-74).
// Tone (SPEC-LESSONS-PASS §4): no greeting, no name, no exclamation mark, one idea a step, what the take measures in one line.
// Sources (§5): T standard theory text, J standard jazz pedagogy, I instrument technique, A the app itself.
// Examples are scales, chords, voicings and rhythm cells written as notes (theory illustrations, §5), never a tune.
// Hebrew: plural, רמה for level, a Latin or numeric token in its own isolate (FSI … PDI), no isolate holds a list.
import type { MiniLesson } from '../miniTypes';
import type { NoteEvent, Stimulus } from '../../engine/lesson';
import { FSI, PDI } from '../../engine/drills/isoLatin';

const notes = (midis: number[], each = 0.5): Stimulus => ({ kind: 'notes', midis, each });
const chord = (midis: number[], duration = 1.2): Stimulus => ({ kind: 'chord', midis, duration });
const rest = (duration = 0.3): Stimulus => ({ kind: 'rest', duration });
const ev = (events: NoteEvent[], length: number): Stimulus => ({ kind: 'events', events, length });
/** A Latin or numeric token inside a Hebrew line, as its own isolate. */
const i = (s: string): string => `${FSI}${s}${PDI}`;

/** C position, right hand (C D E F G) and left hand (an octave below). */
const RH_C = [60, 62, 64, 65, 67];
const LH_C = [48, 50, 52, 53, 55];
/** G position and F position, right hand: G A B C D and F G A B♭ C. */
const RH_G = [67, 69, 71, 72, 74];
const RH_F = [65, 67, 69, 70, 72];
const LH_G = [43, 45, 47, 48, 50];

/** A note of `len` seconds starting at `at`. */
const nt = (midi: number, at: number, len: number, velocity = 0.6): NoteEvent => ({ midi, start: at, duration: len, velocity });

/** ii–V–I in C as left-hand shells: Dm7 (1-3-7), G7 (1-7-3, the 3rd a tenth above the root), Cmaj7 (1-3-7). */
const DM7_SHELL = [50, 53, 60];
const G7_SHELL = [43, 53, 59];
const CMAJ7_SHELL = [48, 52, 59];
/** A shell on the Charleston: beat 1 and the "and" of 2 of a 4/4 bar at 100 bpm; `bar` is the bar index. */
const BEAT = 0.6;
const charleston = (shell: number[], bar: number): NoteEvent[] =>
  [0, 1.5].flatMap((b) => shell.map((m) => nt(m, (bar * 4 + b) * BEAT, BEAT * 0.45, 0.62)));

export const LESSONS: MiniLesson[] = [
  // ---------------------------------------------------------------- W1
  {
    id: 'first-hands-together',
    area: 'play',
    emoji: '',
    title: { en: 'Both hands in the C position', he: 'שתי ידיים בעמדת דו' },
    takeaway: { en: 'Each hand alone, even and with the click; then the two together, so that each pair of notes sounds as one.', he: 'כל יד לחוד, אחידה ועם הקליק; ואז שתיהן יחד, כך שכל זוג צלילים נשמע כצליל אחד.' },
    source: { class: 'I', ref: 'standard first-year piano method books: hands separately, then together' },
    steps: [
      { say: { en: 'Two hands are two jobs at once. Start with what you know: the C position, the right hand on C D E F G and the left hand on the C an octave below.', he: 'שתי ידיים הן שתי משימות בבת אחת. מתחילים ממה שמכירים: עמדת דו, יד ימין על דו רה מי פה סול ויד שמאל על הדו שמתחת, באוקטבה נמוכה יותר.' }, play: [chord([48, 60], 0.9)], show: { notes: [...LH_C, ...RH_C] } },
      { say: { en: 'First one hand, then the other, slow and even with the click. A hand that is not even alone will not become even when the other joins it.', he: 'קודם יד אחת, אחר כך השנייה, לאט ואחיד עם הקליק. יד שאינה אחידה לבד לא תהיה אחידה כשהשנייה מצטרפת.' }, play: [notes(RH_C, 0.4), rest(0.3), notes(LH_C, 0.4)] },
      { say: { en: 'Now together. Both hands climb: the right hand with fingers 1 2 3 4 5, the left hand with 5 4 3 2 1. The note names match, an octave apart.', he: 'עכשיו יחד. שתי הידיים עולות: יד ימין באצבעות 1 2 3 4 5, יד שמאל באצבעות 5 4 3 2 1. שמות הצלילים זהים, במרחק אוקטבה.' }, play: [chord([48, 60], 0.45), chord([50, 62], 0.45), chord([52, 64], 0.45), chord([53, 65], 0.45), chord([55, 67], 0.8)], show: { notes: [48, 60], text: { en: 'RH 1 · LH 5', he: `${i('1')} · ${i('5')}` } } },
      { say: { en: 'Each pair is one sound. If you hear two separate attacks, one hand is early. Slow down until every pair lands clean.', he: 'כל זוג הוא צליל אחד. אם שומעים שתי הקשות נפרדות, אחת הידיים מקדימה. מאטים עד שכל זוג נוחת נקי.' }, play: [chord([52, 64], 0.7), chord([53, 65], 0.7)] },
      { say: { en: 'Play it: up and down in pairs with the click. If a pair splits, go back to one hand. The app listens for the right notes in both hands and for the pairs landing together.', he: 'נגנו: למעלה ולמטה בזוגות עם הקליק. אם זוג מתפצל, חוזרים ליד אחת. האפליקציה מקשיבה לצלילים הנכונים בשתי הידיים ולזוגות שנוחתים יחד.' } },
    ],
    more: [
      { say: { en: 'The stronger hand pulls the other along. Watch the weaker hand with your eyes and listen to both with your ears.', he: 'היד החזקה גוררת אחריה את השנייה. עקבו אחרי היד החלשה בעיניים והקשיבו לשתיהן באוזניים.' } },
      { say: { en: 'Moving in the same direction, as here, is parallel motion. Moving in opposite directions is contrary motion: the right hand climbs while the left hand descends.', he: 'תנועה באותו כיוון, כמו כאן, היא תנועה מקבילה. תנועה בכיוונים הפוכים היא תנועה נגדית: יד ימין עולה ויד שמאל יורדת.' }, play: [chord([55, 60], 0.45), chord([53, 62], 0.45), chord([52, 64], 0.45), chord([50, 65], 0.45), chord([48, 67], 0.8)] },
      { say: { en: 'In contrary motion from the C position the same finger numbers play together: 1 with 1, 2 with 2, up to 5 with 5. In parallel motion the numbers are opposite, 1 with 5.', he: 'בתנועה נגדית מעמדת דו אותם מספרי אצבעות מנגנים יחד: 1 עם 1, 2 עם 2, עד 5 עם 5. בתנועה מקבילה המספרים הפוכים, 1 עם 5.' }, show: { notes: [55, 60, 53, 62, 52, 64, 50, 65, 48, 67] } },
      { say: { en: 'Tension travels. A raised shoulder or a tight wrist in one hand soon shows in the other. Let the arms hang, then place the hands.', he: 'מתח עובר מיד ליד. כתף מורמת או שורש כף יד מכווץ בצד אחד מופיעים מהר גם בצד השני. משחררים את הידיים ואז מניחים אותן.' } },
      { say: { en: 'Say the finger numbers aloud for the first passes: one to five in the right hand, five to one in the left. Naming them keeps your attention on both hands.', he: 'אומרים את מספרי האצבעות בקול בכמה המעברים הראשונים: אחת עד חמש ביד ימין, חמש עד אחת ביד שמאל. השמות שומרים את תשומת הלב על שתי הידיים.' } },
      { say: { en: 'Recap: each hand alone first, then together, every pair one sound, parallel and contrary motion, and slow before fast.', he: 'לסיכום: קודם כל יד לחוד, אחר כך יחד, כל זוג צליל אחד, תנועה מקבילה ונגדית, ולאט לפני מהר.' }, play: [chord([48, 60], 0.6), chord([55, 67], 0.9)] },
    ],
  },
  {
    id: 'first-positions',
    area: 'play',
    emoji: '',
    title: { en: 'Five-finger positions: C, G and F', he: 'עמדות חמש אצבעות: דו, סול ופה' },
    takeaway: { en: 'A position is five neighbouring notes under five fingers. The shape is whole step, whole step, half step, whole step; move the hand and the shape comes with it.', he: 'עמדה היא חמישה צלילים סמוכים תחת חמש אצבעות. הצורה היא טון, טון, חצי טון, טון; מזיזים את היד והצורה באה איתה.' },
    source: { class: 'I', ref: 'standard first-year piano method books: five-finger major patterns' },
    steps: [
      { say: { en: 'A position puts five fingers over five neighbouring notes. The C position is C D E F G. Move the whole hand and you have a new position.', he: 'עמדה מניחה חמש אצבעות מעל חמישה צלילים סמוכים. עמדת דו היא דו רה מי פה סול. מזיזים את כל היד וזו עמדה חדשה.' }, play: [notes(RH_C, 0.4)], show: { notes: RH_C } },
      { say: { en: 'The shape is the same in every major position: whole step, whole step, half step, whole step, counted from the thumb.', he: 'הצורה זהה בכל עמדה מז׳ורית: טון, טון, חצי טון, טון, מונים מהאגודל.' }, play: [notes(RH_C, 0.4)], show: { text: { en: 'W W H W', he: 'טון טון חצי טון' } } },
      { say: { en: 'The G position: thumb on G, then G A B C D. All white keys. The half step is B to C, between fingers 3 and 4.', he: 'עמדת סול: האגודל על סול, ואז סול לה סי דו רה. כל הקלידים לבנים. חצי הטון הוא סי־דו, בין אצבע 3 לאצבע 4.' }, play: [notes(RH_G, 0.4)], show: { notes: RH_G } },
      { say: { en: 'The F position: thumb on F, then F G A B♭ C. Finger 4 plays the black key B♭, because the half step must fall between fingers 3 and 4: A to B♭.', he: 'עמדת פה: האגודל על פה, ואז פה סול לה סי במול דו. אצבע 4 מנגנת את הקליד השחור סי במול, כי חצי הטון חייב ליפול בין אצבע 3 לאצבע 4: לה־סי במול.' }, play: [notes(RH_F, 0.4)], show: { notes: RH_F } },
      { say: { en: 'Play it: each position, each hand alone, then together, with the click. To change position, move the whole hand at once, thumb first. The app listens for the right notes and the timing.', he: 'נגנו: כל עמדה, כל יד לחוד, ואז יחד, עם הקליק. כדי להחליף עמדה מזיזים את כל היד בבת אחת, האגודל קודם. האפליקציה מקשיבה לצלילים הנכונים ולתזמון.' } },
    ],
    more: [
      { say: { en: 'The left hand uses the same notes with the numbers reversed: the little finger, 5, plays the lowest note. The left G position is G A B C D with fingers 5 4 3 2 1.', he: 'יד שמאל משתמשת באותם צלילים עם מספרים הפוכים: הזרת, 5, מנגנת את הצליל הנמוך. עמדת סול בשמאל היא סול לה סי דו רה באצבעות 5 4 3 2 1.' }, play: [notes(LH_G, 0.4)], show: { notes: LH_G } },
      { say: { en: 'Fingers 1, 3 and 5 of a major position play the chord of that key. In C they play C E G, in G they play G B D, in F they play F A C.', he: 'אצבעות 1, 3 ו־5 בעמדה מז׳ורית מנגנות את אקורד אותו סולם. בדו הן מנגנות דו מי סול, בסול הן מנגנות סול סי רה, בפה הן מנגנות פה לה דו.' }, play: [chord([60, 64, 67], 0.8), chord([67, 71, 74], 0.8), chord([65, 69, 72], 0.8)] },
      { say: { en: 'The third finger always sits a major 3rd above the thumb: C to E, G to B, F to A. That is why the three chords sound the same kind, major.', he: 'אצבע 3 תמיד יושבת טרצה גדולה מעל האגודל: דו־מי, סול־סי, פה־לה. לכן שלושת האקורדים נשמעים מאותו סוג, מז׳ור.' } },
      { say: { en: 'A common mistake is moving only the fingers and leaving the hand behind. Carry the hand with the thumb, and let the fingers fall onto their keys.', he: 'טעות נפוצה היא להזיז רק את האצבעות ולהשאיר את היד מאחור. נושאים את היד עם האגודל ומניחים לאצבעות ליפול על הקלידים שלהן.' } },
      { say: { en: 'Recap: five notes under five fingers, the same shape from any thumb, G with all white keys, F with one black key, and the whole hand moves as one.', he: 'לסיכום: חמישה צלילים תחת חמש אצבעות, אותה צורה מכל אגודל, סול עם קלידים לבנים בלבד, פה עם קליד שחור אחד, וכל היד זזה כיחידה אחת.' } },
    ],
  },
  {
    id: 'hand-balance',
    area: 'play',
    emoji: '',
    title: { en: 'One hand loud, the other soft', he: 'יד אחת חזקה, השנייה רכה' },
    takeaway: { en: 'The two hands can play at different loudness. One hand sings, the other stays under it; the weight of the arm sets the difference.', he: 'שתי הידיים יכולות לנגן בעוצמות שונות. יד אחת שרה, השנייה נשארת מתחתיה; משקל הזרוע קובע את ההבדל.' },
    source: { class: 'I', ref: 'standard piano technique: voicing and balance between the hands; the app compares the two hands' },
    steps: [
      { say: { en: 'In most music one hand leads and the other accompanies, so the hands play at different loudness. Here: the right hand loud, the left hand soft.', he: 'ברוב המוזיקה יד אחת מובילה והשנייה מלווה, ולכן הידיים מנגנות בעוצמות שונות. כאן: יד ימין חזקה, יד שמאל רכה.' }, play: [ev([...RH_C.map((m, k) => nt(m, k * 0.45, 0.4, 0.85)), ...LH_C.map((m, k) => nt(m, k * 0.45, 0.4, 0.3))], 2.4)] },
      { say: { en: 'The difference comes from the weight of the arm, not from the finger alone. More weight into the keys is louder; less weight is softer.', he: 'ההבדל בא ממשקל הזרוע, לא מהאצבע לבד. יותר משקל לתוך הקלידים נשמע חזק יותר; פחות משקל נשמע רך יותר.' }, play: [ev([nt(60, 0, 0.6, 0.3), nt(60, 0.9, 0.6, 0.85)], 1.7)] },
      { say: { en: 'Then swap: the left hand loud, the right hand soft. Both directions are needed, because the melody is sometimes in the bass.', he: 'ואז מחליפים: יד שמאל חזקה, יד ימין רכה. צריך את שני הכיוונים, כי לפעמים המנגינה נמצאת בבס.' }, play: [ev([...RH_C.map((m, k) => nt(m, k * 0.45, 0.4, 0.3)), ...LH_C.map((m, k) => nt(m, k * 0.45, 0.4, 0.85))], 2.4)] },
      { say: { en: 'Keep the soft hand soft all the way: it should not rise with the loud hand, and it should not drop out. Both hands play every note.', he: 'שומרים על היד הרכה רכה עד הסוף: היא לא צריכה לעלות עם היד החזקה, וגם לא להיעלם. שתי הידיים מנגנות כל צליל.' }, play: [ev([nt(48, 0, 0.5, 0.3), nt(60, 0, 0.5, 0.85), nt(50, 0.6, 0.5, 0.3), nt(62, 0.6, 0.5, 0.85)], 1.5)] },
      { say: { en: 'Play it: one scale, the loud hand first on one pass and the other on the next. A MIDI keyboard reports how hard each key is struck, and the app compares the two hands.', he: `נגנו: סולם אחד, פעם עם יד אחת חזקה ופעם עם השנייה. מקלדת ${i('MIDI')} מדווחת כמה חזק הקליד נלחץ, והאפליקציה משווה בין שתי הידיים.` } },
    ],
    more: [
      { say: { en: 'A bigger gap is easier to hear than a small one. Aim for a clear difference, loud and soft, before trying a fine one.', he: 'פער גדול קל יותר לשמוע מפער קטן. מכוונים להבדל ברור, חזק ורך, לפני שמנסים הבדל עדין.' } },
      { say: { en: 'The usual error is the soft hand following the loud one. Practise the soft hand alone at its volume first, then add the loud hand over it.', he: 'השגיאה הרגילה היא היד הרכה שעוקבת אחרי החזקה. מתרגלים קודם את היד הרכה לבד בעוצמה שלה, ואז מוסיפים מעליה את היד החזקה.' }, play: [ev(LH_C.map((m, k) => nt(m, k * 0.45, 0.4, 0.3)), 2.4)] },
      { say: { en: 'The same idea runs through all piano music: a melody over an accompaniment, a bass line under chords. The ear follows the louder voice.', he: 'אותו רעיון עובר בכל מוזיקת הפסנתר: מנגינה מעל ליווי, קו בס מתחת לאקורדים. האוזן עוקבת אחרי הקול החזק יותר.' } },
      { say: { en: 'Keyboards with weighted keys respond to the arm. A keyboard with light keys may send nearly the same value for every touch; if the app cannot see a difference, check the keyboard’s touch setting.', he: 'מקלדות עם קלידים משוקללים מגיבות לזרוע. מקלדת עם קלידים קלים עשויה לשלוח כמעט אותו ערך לכל מגע; אם האפליקציה אינה רואה הבדל, בדקו את הגדרת המגע של המקלדת.' } },
      { say: { en: 'Try a few notes with the eyes closed. The balance is easier to hear when you do not watch the keys. If the soft hand disappears, raise it slightly; it must stay audible.', he: 'מנסים כמה צלילים בעיניים עצומות. קל יותר לשמוע את האיזון כשלא מסתכלים על הקלידים. אם היד הרכה נעלמת, מגבירים אותה מעט; היא חייבת להישאר נשמעת.' } },
      { say: { en: 'Recap: one hand leads, one accompanies, the arm’s weight sets the difference, and the soft hand stays soft.', he: 'לסיכום: יד אחת מובילה, אחת מלווה, משקל הזרוע קובע את ההבדל, והיד הרכה נשארת רכה.' }, play: [ev([...RH_C.slice(0, 3).map((m, k) => nt(m, k * 0.5, 0.45, 0.85)), ...LH_C.slice(0, 3).map((m, k) => nt(m, k * 0.5, 0.45, 0.3))], 1.8)] },
    ],
  },
  {
    id: 'blues-scale',
    area: 'play',
    emoji: '',
    title: { en: 'The blues scale', he: 'סולם הבלוז' },
    takeaway: { en: 'The blues scale is the minor pentatonic with one added note, the ♭5: 1, ♭3, 4, ♭5, 5, ♭7. In C: C E♭ F G♭ G B♭.', he: 'סולם הבלוז הוא הפנטטוני המינורי עם צליל אחד נוסף, ♭5: ‏1, ‏♭3, ‏4, ‏♭5, ‏5, ‏♭7. בדו: דו מי במול פה סול במול סול סי במול.' },
    source: { class: 'J', ref: 'standard jazz theory texts: the blues scale as the minor pentatonic plus the ♭5' },
    steps: [
      { say: { en: 'The blues scale has six notes: 1, ♭3, 4, ♭5, 5, ♭7. In C they are C, E♭, F, G♭, G and B♭.', he: 'בסולם הבלוז שישה צלילים: ‏1, ‏♭3, ‏4, ‏♭5, ‏5, ‏♭7. בדו הם דו, מי במול, פה, סול במול, סול וסי במול.' }, play: [notes([60, 63, 65, 66, 67, 70, 72], 0.4)], show: { notes: [60, 63, 65, 66, 67, 70, 72] } },
      { say: { en: 'Start from what you know: the minor pentatonic, C E♭ F G B♭. Five notes, with no half steps.', he: 'מתחילים ממה שמכירים: הפנטטוני המינורי, דו מי במול פה סול סי במול. חמישה צלילים, בלי חצאי טון.' }, play: [notes([60, 63, 65, 67, 70, 72], 0.4)] },
      { say: { en: 'The blues scale adds one note between 4 and 5: the ♭5, G♭. It is the blue note: tense, leaning toward G, and usually passed through, not held.', he: 'סולם הבלוז מוסיף צליל אחד בין 4 ל־5: ♭5, סול במול. זה צליל הבלוז: מתוח, נוטה אל סול, ובדרך כלל עוברים דרכו ולא מחזיקים אותו.' }, play: [notes([65, 66, 67], 0.5)], show: { text: { en: '4 · ♭5 · 5', he: '4 · ♭5 · 5' } } },
      { say: { en: 'The steps between the notes are 3, 2, 1, 1, 3, 2 semitones. The two neighbouring half steps, F to G♭ to G, are the sound of the scale.', he: 'המרווחים בין הצלילים הם 3, 2, 1, 1, 3, 2 חצאי טון. שני חצאי הטון הסמוכים, פה־סול במול־סול, הם הצליל של הסולם.' }, play: [notes([63, 65, 66, 67, 70], 0.4)] },
      { say: { en: 'Play it: the scale in each hand, then in both hands, in parallel and in contrary motion, with the click. The app listens for the notes of the scale and an even pulse.', he: 'נגנו: הסולם בכל יד, ואז בשתי הידיים, בתנועה מקבילה ובתנועה נגדית, עם הקליק. האפליקציה מקשיבה לצלילי הסולם ולפולס אחיד.' } },
    ],
    more: [
      { say: { en: 'Three of the six notes are black keys: E♭, G♭ and B♭. Keep the hand loose over the black keys and let the fingers choose the nearest key.', he: 'שלושה מתוך ששת הצלילים הם קלידים שחורים: מי במול, סול במול וסי במול. שומרים על יד רפויה מעל הקלידים השחורים ונותנים לאצבעות לבחור את הקליד הקרוב.' } },
      { say: { en: 'The ♭5 is named by its job: the 5th lowered by a half step. In C it is spelled G♭, not F♯, and it sits beside the G it leans toward.', he: '♭5 נקרא לפי תפקידו: הקווינטה שהורדה בחצי טון. בדו היא נכתבת סול במול ולא פה דיאז, והיא יושבת ליד הסול שאליו היא נוטה.' } },
      { say: { en: 'Played down, the scale reads the same notes in reverse: C B♭ G G♭ F E♭ C. Practise both directions at the same speed.', he: 'בירידה הסולם הוא אותם צלילים בסדר הפוך: דו סי במול סול סול במול פה מי במול דו. מתרגלים את שני הכיוונים באותה מהירות.' }, play: [notes([72, 70, 67, 66, 65, 63, 60], 0.4)] },
      { say: { en: 'Blues players often use one blues scale over a whole twelve-bar chorus, mixing its notes with the chord tones of each chord.', he: 'נגני בלוז משתמשים לעיתים בסולם בלוז אחד לאורך כל מחזור של שתים־עשרה תיבות, ומערבבים את צלילי הסולם עם צלילי האקורד של כל אקורד.' } },
      { say: { en: 'Compare it with the minor pentatonic: only one note is new, the ♭5. That is why the blues scale sounds familiar and sharpened at the same moment.', he: 'משווים לפנטטוני המינורי: רק צליל אחד חדש, ♭5. לכן סולם הבלוז נשמע מוכר וגם חד יותר באותו רגע.' } },
      { say: { en: 'Recap: the minor pentatonic plus the ♭5, six notes, 3 2 1 1 3 2 semitones, and the blue note is passed through.', he: 'לסיכום: הפנטטוני המינורי ועוד ♭5, שישה צלילים, מרווחים של 3 2 1 1 3 2 חצאי טון, ועוברים דרך צליל הבלוז.' }, play: [notes([60, 63, 65, 66, 67, 70, 72], 0.3)] },
    ],
  },
  // ---------------------------------------------------------------- W2
  {
    id: 'two-voices-one-hand',
    area: 'play',
    emoji: '',
    title: { en: 'Two voices in one hand', he: 'שני קולות ביד אחת' },
    takeaway: { en: 'One hand plays two lines: a long note held on top, shorter notes moving underneath. Each line keeps its own length.', he: 'יד אחת מנגנת שני קווים: צליל ארוך מוחזק למעלה, צלילים קצרים יותר נעים מתחתיו. כל קו שומר על האורך שלו.' },
    source: { class: 'I', ref: 'standard piano technique: finger independence, holding one voice while another moves' },
    steps: [
      { say: { en: 'A voice is a line you can follow by ear. Two voices in one hand means the hand plays two lines at once, each with its own rhythm.', he: 'קול הוא קו שאפשר לעקוב אחריו באוזן. שני קולות ביד אחת פירושו שהיד מנגנת שני קווים בו־זמנית, לכל אחד המקצב שלו.' }, play: [ev([nt(67, 0, 2.2, 0.5), ...[60, 62, 64].map((m, k) => nt(m, k * 0.7, 0.6, 0.65))], 2.4)] },
      { say: { en: 'Right hand: finger 5 holds a long G on top. It stays down, relaxed, for the whole pattern.', he: 'יד ימין: אצבע 5 מחזיקה סול ארוך למעלה. היא נשארת למטה, רפויה, לאורך כל התבנית.' }, play: [ev([nt(67, 0, 2.6, 0.55)], 2.8)], show: { notes: [67] } },
      { say: { en: 'Under it, fingers 1 2 3 2 1 play C D E D C, one note at a time. The held note keeps sounding while they move.', he: 'מתחתיו, אצבעות 1 2 3 2 1 מנגנות דו רה מי רה דו, צליל אחד בכל פעם. הצליל המוחזק ממשיך להישמע בזמן שהן נעות.' }, play: [ev([nt(67, 0, 2.6, 0.5), ...[60, 62, 64, 62, 60].map((m, k) => nt(m, k * 0.5, 0.45, 0.65))], 2.8)], show: { notes: [60, 62, 64, 67] } },
      { say: { en: 'Listen to the two lines apart. The held note must not be struck again or let go early, and the moving notes must stay even.', he: 'הקשיבו לשני הקווים בנפרד. את הצליל המוחזק אין לנגן שוב ואין לשחרר מוקדם, והצלילים הנעים צריכים להישאר אחידים.' }, play: [notes([60, 62, 64, 62, 60], 0.4)] },
      { say: { en: 'Play it: each hand alone, slowly, with the click. The app listens for the held note lasting its full length and for the moving notes in time.', he: 'נגנו: כל יד לחוד, לאט, עם הקליק. האפליקציה מקשיבה לצליל המוחזק שנמשך כל אורכו ולצלילים הנעים בזמן.' } },
    ],
    more: [
      { say: { en: 'Turn it around: the top finger moves and a lower finger holds. The held note is then in the middle of the hand, which is harder to keep still.', he: 'הופכים: האצבע העליונה נעה ואצבע תחתונה מחזיקה. הצליל המוחזק נמצא אז באמצע היד, וקשה יותר להשאיר אותו יציב.' }, play: [ev([nt(60, 0, 2.6, 0.5), ...[64, 65, 67, 65, 64].map((m, k) => nt(m, k * 0.5, 0.45, 0.65))], 2.8)] },
      { say: { en: 'The weak fingers, 4 and 5, are the hardest to keep still. Give them a little more weight when they hold, and let the stronger fingers move lightly.', he: 'האצבעות החלשות, 4 ו־5, הן הקשות ביותר להשארה במקום. נותנים להן קצת יותר משקל כשהן מחזיקות, ונותנים לאצבעות החזקות לנוע בקלילות.' } },
      { say: { en: 'The same idea in a minor key, and in the harmonic minor, whose seventh note is raised by a half step. In A harmonic minor the G becomes G♯. The held note and the moving line follow the same plan.', he: 'אותו רעיון במינור, ובמינור ההרמוני, שהצליל השביעי בו מורם בחצי טון. בלה מינור הרמוני הסול נהיה סול דיאז. הצליל המוחזק והקו הנע פועלים לפי אותה תוכנית.' }, play: [notes([57, 59, 60, 62, 64, 65, 68, 69], 0.3)] },
      { say: { en: 'Two voices in one hand is how chorales and fugues are played, and how a melody holds one note while the inner line moves.', he: 'שני קולות ביד אחת הם הדרך שבה מנגנים כוראלים ופוגות, והדרך שבה מנגינה מחזיקה צליל אחד בזמן שהקו הפנימי נע.' } },
      { say: { en: 'Play the held voice alone, then the moving voice alone, then both. Keep the held note a little softer, so that the ear hears two layers.', he: 'מנגנים את הקול המוחזק לבד, אחר כך את הקול הנע לבד, ואז את שניהם. שומרים על הצליל המוחזק רך מעט יותר, כך שהאוזן שומעת שתי שכבות.' } },
      { say: { en: 'Recap: one hand, two lines; the held voice keeps its length; the moving voice stays even; slow before fast.', he: 'לסיכום: יד אחת, שני קווים; הקול המוחזק שומר על האורך שלו; הקול הנע נשאר אחיד; לאט לפני מהר.' } },
    ],
  },
  {
    id: 'read-position-shifts',
    area: 'play',
    emoji: '',
    title: { en: 'Reading a position shift', he: 'קריאה עם החלפת עמדה' },
    takeaway: { en: 'When the notes leave your five, the whole hand moves to a new position. Find the new first note early, and move on the last note before it.', he: 'כשהצלילים יוצאים מחמשת הצלילים שלכם, כל היד עוברת לעמדה חדשה. מוצאים את הצליל הראשון החדש מוקדם, ומזיזים את היד בצליל האחרון שלפניו.' },
    source: { class: 'I', ref: 'standard first-year piano method books: reading, hand position and position changes' },
    steps: [
      { say: { en: 'In five-finger reading the hand stays over five notes. A position shift moves the whole hand to a new set of five in the middle of the music.', he: 'בקריאה בחמש אצבעות היד נשארת מעל חמישה צלילים. החלפת עמדה מעבירה את כל היד לחמישה צלילים חדשים באמצע המוזיקה.' }, play: [notes(RH_C, 0.3), notes(RH_G, 0.3)], show: { notes: [...RH_C, ...RH_G], clef: 'treble', durs: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] } },
      { say: { en: 'Spot the shift on the page: a note outside your five, or a new finger number printed over the next note. That note is where the new position begins.', he: 'מזהים את ההחלפה בתווים: צליל מחוץ לחמישה שלכם, או מספר אצבע חדש שכתוב מעל הצליל הבא. הצליל הזה הוא תחילת העמדה החדשה.' }, play: [notes([65, 67, 69], 0.45)], show: { notes: [65, 67, 69], clef: 'treble', durs: [1, 1, 1] } },
      { say: { en: 'Look ahead. While you play the last note of the old position, read the next group and find its first key.', he: 'מסתכלים קדימה. בזמן שמנגנים את הצליל האחרון של העמדה הישנה, קוראים את הקבוצה הבאה ומוצאים את הקליד הראשון שלה.' }, play: [notes([64, 65, 67], 0.45), rest(0.2), notes([69, 71, 72], 0.45)] },
      { say: { en: 'Move the whole hand, thumb leading, not one finger stretching out. Shift in a rest or on a long note when the music gives you time.', he: 'מזיזים את כל היד, האגודל מוביל, ולא אצבע אחת שנמתחת. מחליפים עמדה בהפסקה או בצליל ארוך כשהמוזיקה נותנת זמן.' }, play: [notes([64, 65, 67], 0.5), notes([67, 69, 71], 0.5)] },
      { say: { en: 'Play it: read each line slowly with the click and keep the beat through the shift. The app listens for the notes and the timing, so a late shift shows as a late note.', he: 'נגנו: קוראים כל שורה לאט עם הקליק ושומרים על הפעמה גם בהחלפה. האפליקציה מקשיבה לצלילים ולתזמון, כך שהחלפה מאוחרת נראית כצליל מאוחר.' } },
    ],
    more: [
      { say: { en: 'A shift needs a plan before the first take. Mark each shift in pencil and say the new thumb note aloud, so the hand knows where it is going before it leaves.', he: 'להחלפה צריך תוכנית לפני הניסיון הראשון. מסמנים כל החלפה בעיפרון ואומרים בקול את צליל האגודל החדש, כך שהיד יודעת לאן היא הולכת עוד לפני שהיא יוצאת.' } },
      { say: { en: 'Shifts are easier when they follow the music’s shape. A scale-like line leaves one position and enters the next on the very next step.', he: 'קל יותר להחליף כשההחלפה עוקבת אחרי צורת המוזיקה. קו דמוי סולם יוצא מעמדה אחת ונכנס לבאה בצעד הבא.' }, play: [notes([62, 64, 65, 67, 69, 71, 72], 0.35)] },
      { say: { en: 'Never stop the beat to look at the keys. Learn the hand’s feel: each position is a place the hand can find by touch.', he: 'לא עוצרים את הפעמה כדי להסתכל על הקלידים. לומדים את תחושת היד: כל עמדה היא מקום שהיד יכולה למצוא במגע.' } },
      { say: { en: 'A common mistake is waiting until the shift to read the next note. By then the beat has gone. Read a beat ahead.', he: 'טעות נפוצה היא לחכות עד ההחלפה כדי לקרוא את הצליל הבא. עד אז הפעמה כבר עברה. קוראים פעמה קדימה.' }, play: [notes([65, 67], 0.5), rest(0.2), notes([69, 71], 0.5)] },
      { say: { en: 'Practise the shift alone: play the last note of the old position and the first note of the new one, back and forth, thumb leading, until the hand lands without a look.', he: 'מתרגלים את ההחלפה לבד: מנגנים את הצליל האחרון של העמדה הישנה ואת הראשון של החדשה, הלוך ושוב, האגודל מוביל, עד שהיד נוחתת בלי להסתכל.' } },
      { say: { en: 'Recap: spot the shift, read ahead, move the whole hand with the thumb, and keep the beat.', he: 'לסיכום: מזהים את ההחלפה, קוראים קדימה, מזיזים את כל היד עם האגודל, ושומרים על הפעמה.' } },
    ],
  },
  {
    id: 'read-melody-held',
    area: 'play',
    emoji: '',
    title: { en: 'Reading a melody over held notes', he: 'קריאה: מנגינה מעל צלילים מוחזקים' },
    takeaway: { en: 'The right hand plays the moving line, the left hand holds a long note. Read both staves at once and give the held note its full length.', he: 'יד ימין מנגנת את הקו הנע, יד שמאל מחזיקה צליל ארוך. קוראים את שתי החמשות יחד ונותנים לצליל המוחזק את כל אורכו.' },
    source: { class: 'I', ref: 'standard first-year piano method books: reading on the grand staff, hands together' },
    steps: [
      { say: { en: 'On the grand staff the right hand reads the upper staff and the left hand the lower. When the hands play together, the notes that sound together stand one above the other.', he: 'בחמשה הכפולה יד ימין קוראת את החמשה העליונה ויד שמאל את התחתונה. כשהידיים מנגנות יחד, צלילים שנשמעים יחד כתובים זה מעל זה.' }, play: [chord([48, 60], 1.0)], show: { notes: [48, 60], clef: 'treble' } },
      { say: { en: 'Here the left hand holds one long note while the right hand moves. A whole note lasts four beats; the right hand plays four quarters over it.', he: 'כאן יד שמאל מחזיקה צליל ארוך אחד בזמן שיד ימין נעה. תו שלם נמשך ארבע פעמות; יד ימין מנגנת מעליו ארבעה רבעים.' }, play: [ev([nt(48, 0, 4 * 0.5, 0.5), ...[60, 62, 64, 65].map((m, k) => nt(m, k * 0.5, 0.45, 0.65))], 2.2)], show: { notes: [60, 62, 64, 65], clef: 'treble', durs: [1, 1, 1, 1] } },
      { say: { en: 'Read the bar in two steps: first the long note and its length, then the moving line. Count the beats aloud so you know when the long note ends.', he: 'קוראים את התיבה בשני שלבים: קודם הצליל הארוך ואורכו, ואז הקו הנע. סופרים את הפעמות בקול כדי לדעת מתי הצליל הארוך מסתיים.' }, play: [notes([60, 62, 64, 65], 0.5)] },
      { say: { en: 'Keep the held key down without pressing harder. The left hand rests on it while the right hand does the moving.', he: 'משאירים את הקליד המוחזק למטה בלי ללחוץ חזק יותר. יד שמאל נחה עליו בזמן שיד ימין עושה את התנועה.' } },
      { say: { en: 'Play it: read each line slowly with the click. The app listens for the notes of both hands, the timing, and the held note lasting its length.', he: 'נגנו: קוראים כל שורה לאט עם הקליק. האפליקציה מקשיבה לצלילים של שתי הידיים, לתזמון ולצליל המוחזק שנמשך כל אורכו.' } },
    ],
    more: [
      { say: { en: 'Half notes hold for two beats. Under a right-hand line of quarters, the left hand changes note every two beats.', he: 'חצאים נמשכים שתי פעמות. מתחת לקו של רבעים ביד ימין, יד שמאל מחליפה צליל כל שתי פעמות.' }, play: [ev([nt(48, 0, 1, 0.5), nt(43, 1, 1, 0.5), ...[60, 62, 64, 62].map((m, k) => nt(m, k * 0.5, 0.45, 0.65))], 2.2)] },
      { say: { en: 'The eye moves in two lanes. Look at the next beat in the right hand, and glance at the left hand only where its note changes.', he: 'העין נעה בשני נתיבים. מסתכלים על הפעמה הבאה ביד ימין, ומציצים ביד שמאל רק היכן שהצליל שלה משתנה.' } },
      { say: { en: 'A common mistake is releasing the held note when the right hand moves. If the long note stops early, the bar sounds thin and the count is lost.', he: 'טעות נפוצה היא לשחרר את הצליל המוחזק כשיד ימין נעה. אם הצליל הארוך נפסק מוקדם, התיבה נשמעת דלילה והספירה אובדת.' } },
      { say: { en: 'Play each hand alone first, at a tempo where you do not stop. Then put them together at the same tempo, and slow down again only if the long note starts to shorten.', he: 'מנגנים קודם כל יד לחוד, בטמפו שבו לא עוצרים. אחר כך מחברים אותן באותו טמפו, ומאטים שוב רק אם הצליל הארוך מתחיל להתקצר.' }, play: [ev([nt(48, 0, 2.0, 0.5), ...[60, 62, 64, 65].map((m, k) => nt(m, k * 0.5, 0.45, 0.65))], 2.2)] },
      { say: { en: 'Count aloud: for a whole note say one, two, three, four while the right hand plays its four quarters. The count keeps the held note from ending early.', he: 'סופרים בקול: בתו שלם אומרים אחת, שתיים, שלוש, ארבע בזמן שיד ימין מנגנת את ארבעת הרבעים שלה. הספירה מונעת מהצליל המוחזק להסתיים מוקדם.' } },
      { say: { en: 'Recap: two staves, one held note, one moving line, count the long note, and keep it down.', he: 'לסיכום: שתי חמשות, צליל מוחזק אחד, קו נע אחד, סופרים את הצליל הארוך ומשאירים אותו למטה.' } },
    ],
  },
  {
    id: 'tie',
    area: 'rhythm',
    emoji: '',
    title: { en: 'The tie', he: 'קשת חיבור' },
    takeaway: { en: 'A tie joins two notes of the same pitch into one note as long as both together. Only the first is played; a tie can cross the bar line.', he: 'קשת חיבור מאחדת שני צלילים באותו גובה לצליל אחד באורך שניהם יחד. מנגנים רק את הראשון; קשת חיבור יכולה לחצות את קו התיבה.' },
    source: { class: 'T', ref: 'standard music theory texts: ties and dotted notes in notation' },
    steps: [
      { say: { en: 'A tie is a curved line joining two notes of the same pitch. You play the first note and hold it for the length of both.', he: 'קשת חיבור היא קו מעוגל שמחבר שני צלילים באותו גובה. מנגנים את הצליל הראשון ומחזיקים אותו כאורך שניהם.' }, play: [ev([nt(60, 0, 1.5, 0.6)], 1.8)], show: { notes: [60, 60], clef: 'treble', durs: [1, 2] } },
      { say: { en: 'A quarter tied to a half lasts three beats: one plus two. You hear one note, one attack, three beats long.', he: 'רבע קשור לחצי נמשך שלוש פעמות: אחת ועוד שתיים. שומעים צליל אחד, תחילת צליל אחת, באורך שלוש פעמות.' }, play: [ev([nt(60, 0, 3 * 0.5, 0.6), nt(64, 3 * 0.5, 0.45, 0.6)], 2.2)] },
      { say: { en: 'A tie can cross the bar line. The last note of one bar is tied to the first note of the next, and the second note is not played again.', he: 'קשת חיבור יכולה לחצות את קו התיבה. הצליל האחרון של תיבה אחת קשור לצליל הראשון בתיבה הבאה, והצליל השני אינו מנגן שוב.' }, show: { text: { en: '| ♩ ⌒ ♩ |', he: '| ♩ ⌒ ♩ |' } } },
      { say: { en: 'A dot gives the same length inside a bar: a dotted half note is a half tied to a quarter. A dot cannot cross a bar line, so across it you use a tie.', he: 'נקודה נותנת אותו אורך בתוך תיבה: חצי עם נקודה הוא חצי קשור לרבע. נקודה לא יכולה לחצות קו תיבה, ולכן מעבר לו משתמשים בקשת חיבור.' }, play: [ev([nt(60, 0, 1.5, 0.6)], 1.8)] },
      { say: { en: 'Play it: the dotted quarter and eighth, and ties over the bar line, with the click. Count the held beats silently. The app listens for each onset; a tied note gives no new onset.', he: 'נגנו: רבע עם נקודה ושמינית, וקשתות חיבור מעבר לקו התיבה, עם הקליק. סופרים את הפעמות המוחזקות בלי קול. האפליקציה מקשיבה לכל תחילת צליל; לצליל קשור אין תחילת צליל חדשה.' } },
    ],
    more: [
      { say: { en: 'Do not confuse a tie with a slur. A tie joins two notes of the same pitch into one. A slur is a curve over notes of different pitches that tells you to play them smoothly.', he: 'אין לבלבל בין קשת חיבור לקשת ביטוי. קשת חיבור מחברת שני צלילים באותו גובה לצליל אחד. קשת ביטוי היא קו מעל צלילים בגבהים שונים שאומר לנגן אותם בחלקות.' } },
      { say: { en: 'The dotted quarter and eighth: the long note starts on 1 and holds through 2, and the short note lands on the “and” of 2. A quarter tied to an eighth gives the same sound.', he: 'רבע עם נקודה ושמינית: הצליל הארוך מתחיל על 1 ונמשך דרך 2, והקצר נוחת על ה״ו״ של 2. רבע קשור לשמינית נשמע אותו דבר.' }, play: [ev([nt(60, 0, 0.75, 0.6), nt(64, 0.75, 0.2, 0.6)], 1.2)] },
      { say: { en: 'Ties let a note start anywhere. A note that starts on the last beat of a bar and holds into the next is common in pop and in jazz.', he: 'קשתות חיבור מאפשרות לצליל להתחיל בכל מקום. צליל שמתחיל בפעמה האחרונה של תיבה ונמשך אל הבאה נפוץ בפופ ובג׳אז.' }, play: [ev([nt(60, 0, 1.0, 0.6), nt(64, 1.0, 0.4, 0.6)], 1.6)] },
      { say: { en: 'A common mistake is playing the second note of a tie again. Count the held beats and let the key stay down.', he: 'טעות נפוצה היא לנגן שוב את הצליל השני של הקשת. סופרים את הפעמות המוחזקות ומשאירים את הקליד למטה.' } },
      { say: { en: 'To check a tie, count the beats with the click and note where the second note would have started. Nothing sounds there; the first note keeps ringing through it.', he: 'כדי לבדוק קשת חיבור סופרים את הפעמות עם הקליק ומציינים היכן הצליל השני היה מתחיל. שם לא נשמע דבר; הצליל הראשון ממשיך להישמע דרכו.' } },
      { say: { en: 'Recap: same pitch joined, play the first and hold both lengths, and a tie crosses the bar line where a dot cannot.', he: 'לסיכום: אותו גובה מחובר, מנגנים את הראשון ומחזיקים את שני האורכים, וקשת חיבור חוצה את קו התיבה במקום שבו נקודה לא יכולה.' } },
    ],
  },
  {
    id: 'pop-accompaniment',
    area: 'play',
    emoji: '',
    title: { en: 'Pop accompaniment: root and triad', he: 'ליווי פופ: שורש ומשולש' },
    takeaway: { en: 'The left hand plays the root of the chord, the right hand plays the triad above it. One chord symbol gives both hands their notes.', he: 'יד שמאל מנגנת את שורש האקורד, יד ימין מנגנת את המשולש מעליו. סימן אקורד אחד נותן לשתי הידיים את הצלילים שלהן.' },
    source: { class: 'I', ref: 'standard keyboard method books: chord-symbol accompaniment, root in the left hand and triad in the right' },
    steps: [
      { say: { en: 'Pop accompaniment splits the work between the hands. The left hand plays the root of the chord, a single low note. The right hand plays the chord above it.', he: 'ליווי פופ מחלק את העבודה בין הידיים. יד שמאל מנגנת את שורש האקורד, צליל נמוך אחד. יד ימין מנגנת את האקורד מעליו.' }, play: [chord([48], 0.8), chord([60, 64, 67], 1.0)], show: { notes: [48, 60, 64, 67] } },
      { say: { en: 'The chord symbol gives both: C means the root C and the triad C E G. Read the letter for the left hand, then build the triad for the right.', he: 'סימן האקורד נותן את שניהם: דו פירושו שורש דו והמשולש דו מי סול. קוראים את האות ליד שמאל, ואז בונים את המשולש ליד ימין.' }, play: [chord([48, 60, 64, 67], 1.2)] },
      { say: { en: 'A common loop is I V vi IV. In C that is C, G, Am, F. The left hand plays C, G, A, F; the right hand moves as little as it can.', he: 'לולאה נפוצה היא ' + `${i('I')} ${i('V')} ${i('vi')} ${i('IV')}` + '. בדו אלה דו, סול, לה מינור, פה. יד שמאל מנגנת דו, סול, לה, פה; יד ימין זזה כמה שפחות.' }, play: [chord([48, 60, 64, 67], 0.9), chord([43, 59, 62, 67], 0.9), chord([45, 60, 64, 69], 0.9), chord([41, 60, 65, 69], 0.9)], show: { text: { en: 'C · G · Am · F', he: `${i('C')} · ${i('G')} · ${i('Am')} · ${i('F')}` } } },
      { say: { en: 'Keep the right-hand notes close from chord to chord. Where a note repeats, keep the finger on it; move only the notes that change.', he: 'שומרים על צלילי יד ימין קרובים מאקורד לאקורד. היכן שצליל חוזר, משאירים את האצבע עליו; מזיזים רק את הצלילים שמשתנים.' } },
      { say: { en: 'Play it: root and triad together, one chord a bar, with the click. The app listens for the root in the left hand, the triad in the right, and the change on the beat.', he: 'נגנו: שורש ומשולש יחד, אקורד אחד בתיבה, עם הקליק. האפליקציה מקשיבה לשורש ביד שמאל, למשולש ביד ימין ולהחלפה על הפעמה.' } },
    ],
    more: [
      { say: { en: 'A triad has three notes: the root, the 3rd and the 5th. A minor chord, like Am, has a minor 3rd: A C E.', he: 'במשולש שלושה צלילים: השורש, הטרצה והקווינטה. באקורד מינורי, כמו לה מינור, יש טרצה קטנה: לה דו מי.' }, play: [chord([57, 60, 64], 1.0)] },
      { say: { en: 'The right hand does not need to stay in root position. In the loop, G is played as B D G and F as C F A, so the hand barely moves.', he: 'יד ימין אינה חייבת להישאר במצב יסודי. בלולאה, סול מנוגן כסי רה סול ופה כדו פה לה, כך שהיד כמעט לא זזה.' }, play: [chord([59, 62, 67], 1.0), chord([60, 65, 69], 1.0)] },
      { say: { en: 'Once the notes are automatic, add rhythm: repeat the chord on each beat, or play it on 1 and 3. The root stays on the first beat of the bar.', he: 'כשהצלילים אוטומטיים מוסיפים מקצב: חוזרים על האקורד בכל פעמה, או מנגנים אותו על 1 ו־3. השורש נשאר על הפעמה הראשונה של התיבה.' } },
      { say: { en: 'A common mistake is playing the root in both hands. Give the root to the left hand only, and let the right hand play the 3rd and 5th with it.', he: 'טעות נפוצה היא לנגן את השורש בשתי הידיים. נותנים את השורש רק ליד שמאל, ויד ימין מנגנת איתו את הטרצה והקווינטה.' } },
      { say: { en: 'Name the chords first, hands off the keys: C, G, A minor, F. Then find each root, then each triad. Knowing the order by name makes the hands faster.', he: 'קודם מונים את האקורדים בשמם, בלי ידיים על הקלידים: דו, סול, לה מינור, פה. אחר כך מוצאים כל שורש, ואחר כך כל משולש. הכרת הסדר בשמות מזרזת את הידיים.' } },
      { say: { en: 'Recap: letter for the left hand, triad for the right hand, keep the right hand close, and change on the beat.', he: 'לסיכום: האות ליד שמאל, המשולש ליד ימין, שומרים על יד ימין קרובה, ומחליפים על הפעמה.' } },
    ],
  },
  {
    id: 'charleston-shells',
    area: 'jazz',
    emoji: '',
    title: { en: 'Shells in the Charleston', he: 'שלדים בצ׳רלסטון' },
    takeaway: { en: 'A shell is the root, the 3rd and the 7th. Two orders, 1-3-7 and 1-7-3, carry a ii–V–I in the left hand, played on beat 1 and the “and” of 2.', he: 'שלד הוא השורש, הטרצה והספטימה. שני סדרים, ' + '1-3-7 ו־1-7-3, מובילים ii–V–I ביד שמאל, ומנוגנים על פעמה 1 ועל ה״ו״ של 2.' },
    source: { class: 'J', ref: 'standard jazz piano texts: shell voicings 1-3-7 and 1-7-3, the Charleston comping rhythm' },
    steps: [
      { say: { en: 'A shell keeps only what defines the chord: the root, the 3rd and the 7th. In the left hand it leaves the right hand free.', he: 'שלד שומר רק את מה שמגדיר את האקורד: השורש, הטרצה והספטימה. ביד שמאל הוא משאיר את יד ימין חופשית.' }, play: [chord(DM7_SHELL, 1.2)], show: { notes: DM7_SHELL, chord: true } },
      { say: { en: 'Two orders. 1-3-7: the root, the 3rd, the 7th on top. 1-7-3: the root, the 7th, and the 3rd above it. Dm7 is D F C, or D C F.', he: 'שני סדרים. ' + '1-3-7: השורש, הטרצה, הספטימה למעלה. 1-7-3: השורש, הספטימה, והטרצה מעליה. רה מינור 7 הוא רה פה דו, או רה דו פה.' }, play: [chord([50, 53, 60], 1.0), chord([50, 60, 65], 1.0)], show: { text: { en: '1-3-7 · 1-7-3', he: `${i('1-3-7')} · ${i('1-7-3')}` } } },
      { say: { en: 'Through ii–V–I in C: Dm7, G7, Cmaj7. F stays and C falls to B, then F falls to E. The upper notes move by a half step or not at all.', he: 'לאורך ii–V–I בדו: רה מינור 7, סול 7, דו מז׳ור 7. פה נשאר ודו יורד לסי, ואז פה יורד למי. הצלילים העליונים זזים בחצי טון או לא זזים כלל.' }, play: [chord(DM7_SHELL, 0.9), chord(G7_SHELL, 0.9), chord(CMAJ7_SHELL, 1.2)], show: { text: { en: 'Dm7 · G7 · Cmaj7', he: `${i('Dm7')} · ${i('G7')} · ${i('Cmaj7')}` } } },
      { say: { en: 'The Charleston puts a chord on beat 1 and on the “and” of 2, and leaves the rest of the bar empty. Keep the chords short.', he: 'הצ׳רלסטון מניח אקורד על פעמה 1 ועל ה״ו״ של 2, ומשאיר את שאר התיבה ריק. שומרים על אקורדים קצרים.' }, play: [ev([...charleston(DM7_SHELL, 0), ...charleston(G7_SHELL, 1), ...charleston(CMAJ7_SHELL, 2)], 3 * 4 * BEAT + 0.4)], show: { text: { en: '1 · and of 2', he: '1 · ה״ו״ של 2' } } },
      { say: { en: 'Play it: the shells alone in the left hand, then in the Charleston through the ii–V–I. The app listens for the notes of each shell and the chords on beat 1 and the “and” of 2.', he: 'נגנו: השלדים לבד ביד שמאל, ואחר כך בצ׳רלסטון לאורך ה־ii–V–I. האפליקציה מקשיבה לצלילי כל שלד ולאקורדים על פעמה 1 ועל ה״ו״ של 2.' } },
    ],
    more: [
      { say: { en: 'Why leave out the 5th? The 3rd and the 7th tell major from minor from dominant, and the 5th adds little. The root gives the bass.', he: 'למה משמיטים את הקווינטה? הטרצה והספטימה מבדילות בין מז׳ור למינור ולדומיננטה, והקווינטה מוסיפה מעט. השורש נותן את הבס.' }, play: [chord(DM7_SHELL, 1.0), chord([50, 53, 57, 60], 1.0)] },
      { say: { en: 'Keep the shells low, around the C below middle C, and leave the octave above for the right hand. Close and low together sound muddy.', he: 'שומרים על השלדים נמוכים, סביב הדו שמתחת לדו האמצעי, ומשאירים את האוקטבה שמעליו ליד ימין. צלילים צמודים ונמוכים יחד נשמעים עכורים.' } },
      { say: { en: 'The “and” of 2 is the second half of beat 2. In swing it falls late, on the last third of the beat, not exactly halfway.', he: 'ה״ו״ של 2 היא המחצית השנייה של פעמה 2. בסווינג היא נופלת מאוחר, בשליש האחרון של הפעמה, ולא בדיוק באמצע.' }, play: [ev([...charleston(DM7_SHELL, 0)], 4 * BEAT + 0.4)] },
      { say: { en: 'A common mistake is holding the shell through the rest of the bar. Release each chord quickly; the silence is part of the rhythm.', he: 'טעות נפוצה היא להחזיק את השלד עד סוף התיבה. משחררים כל אקורד במהירות; השקט הוא חלק מהמקצב.' } },
      { say: { en: 'Play the ii–V–I in both orders and notice how little the hand moves. The orders are chosen so that the upper notes stay close to the ones before them.', he: 'מנגנים את ה־ii–V–I בשני הסדרים ושמים לב כמה מעט היד זזה. הסדרים נבחרים כך שהצלילים העליונים נשארים קרובים לאלה שלפניהם.' } },
      { say: { en: 'Recap: root, 3rd and 7th; 1-3-7 and 1-7-3; F stays and C falls to B; chords on 1 and the “and” of 2.', he: 'לסיכום: שורש, טרצה וספטימה; ' + `${i('1-3-7')} ו־${i('1-7-3')}` + '; פה נשאר ודו יורד לסי; אקורדים על 1 ועל ה״ו״ של 2.' } },
    ],
  },
  {
    id: 'sus-chords',
    area: 'jazz',
    emoji: '',
    title: { en: 'Sus chords: the 4th instead of the 3rd', he: 'אקורדי סוס: קוורטה במקום טרצה' },
    takeaway: { en: 'A sus4 chord replaces the 3rd with the 4th. The 4th wants to fall to the 3rd: in G7sus4 to G7, C falls to B.', he: 'באקורד סוס 4 הקוורטה מחליפה את הטרצה. הקוורטה רוצה ליפול לטרצה: מ־סול 7 סוס 4 אל סול 7, דו יורד לסי.' },
    source: { class: 'J', ref: 'standard jazz theory texts: suspended chords and their resolution' },
    steps: [
      { say: { en: 'A sus chord replaces the 3rd with another note. In a sus4 chord that note is the 4th. The 3rd decides major or minor, so without it the chord sounds open and unsettled.', he: 'אקורד סוס מחליף את הטרצה בצליל אחר. באקורד סוס 4 הצליל הזה הוא הקוורטה. הטרצה קובעת מז׳ור או מינור, ובלעדיה האקורד נשמע פתוח וחסר מנוחה.' }, play: [chord([43, 47, 53], 1.0), chord([43, 48, 53], 1.2)] },
      { say: { en: 'G7sus4 is G, C and F: the root, the 4th and the ♭7. As a left-hand shell it is the root, the 4th and the 7th.', he: 'סול 7 סוס 4 הוא סול, דו ופה: השורש, הקוורטה והספטימה הקטנה. כשלד ביד שמאל: השורש, הקוורטה והספטימה.' }, play: [chord([43, 48, 53], 1.2)], show: { notes: [43, 48, 53], chord: true } },
      { say: { en: 'The 4th wants to fall to the 3rd. From G7sus4 to G7 only one note moves: C falls to B, a half step.', he: 'הקוורטה רוצה ליפול לטרצה. מ־סול 7 סוס 4 אל סול 7 זז צליל אחד בלבד: דו יורד לסי, חצי טון.' }, play: [chord([43, 48, 53], 1.0), chord([43, 47, 53], 1.4)], show: { text: { en: 'C → B', he: `${i('C')} → ${i('B')}` } } },
      { say: { en: 'The sus chord is often a delay. Play the 4th first, then let it fall to the 3rd later in the bar.', he: 'אקורד הסוס הוא לעיתים עיכוב. מנגנים קודם את הקוורטה, ואז נותנים לה ליפול לטרצה בהמשך התיבה.' }, play: [ev([...[43, 48, 53].map((m) => nt(m, 0, 1.0, 0.6)), ...[43, 47, 53].map((m) => nt(m, 1.2, 1.2, 0.6))], 2.6)] },
      { say: { en: 'Play it: the shells with the 4th, then the 4th falling to the 3rd, in each key. The app listens for the notes of the shell and for the fall to the 3rd.', he: 'נגנו: השלדים עם הקוורטה, ואז הקוורטה נופלת לטרצה, בכל סולם. האפליקציה מקשיבה לצלילי השלד ולנפילה אל הטרצה.' } },
    ],
    more: [
      { say: { en: 'Sus2 also exists: the 2nd replaces the 3rd. This level uses the sus4, which is the one that resolves down to the 3rd.', he: 'קיים גם סוס 2: הסקונדה מחליפה את הטרצה. השלב הזה משתמש בסוס 4, זה שמתפתר מטה אל הטרצה.' } },
      { say: { en: 'The same note is called the 4th in a close shell and the 11th when it sits above the 9th. It is one pitch class, F above C, named by where it stands.', he: 'אותו צליל נקרא קוורטה בשלד צמוד ואחד־עשרה כשהוא יושב מעל הנונה. זה אותו צליל, ושמו תלוי במקומו.' }, play: [chord([43, 48, 53], 1.0), chord([43, 53, 60], 1.0)] },
      { say: { en: 'Sus chords are not always resolved. In modern jazz and pop a sus chord can stand as a colour of its own, without the 3rd following.', he: 'אקורדי סוס אינם תמיד מתפתרים. בג׳אז מודרני ובפופ אקורד סוס יכול לעמוד כצבע בפני עצמו, בלי שהטרצה תבוא אחריו.' }, play: [chord([43, 48, 53], 1.4)] },
      { say: { en: 'A common clash: if the right hand plays the 3rd while the left hand holds the 4th, the half step between them rubs. Let the 4th fall first.', he: 'התנגשות נפוצה: אם יד ימין מנגנת את הטרצה בזמן שיד שמאל מחזיקה את הקוורטה, חצי הטון ביניהן מחכך. נותנים לקוורטה ליפול קודם.' } },
      { say: { en: 'Play G7sus4 and G7 in turn. The sus chord asks, the dominant answers; listen for the half step from C to B, the fall the ear waits for.', he: 'מנגנים סול 7 סוס 4 וסול 7 בזה אחר זה. אקורד הסוס שואל, הדומיננטי עונה; מקשיבים לחצי הטון מדו לסי, הנפילה שהאוזן מחכה לה.' } },
      { say: { en: 'Recap: 4th for 3rd, G7sus4 is G C F, the 4th falls to the 3rd, and a sus chord can also stand alone.', he: 'לסיכום: קוורטה במקום טרצה, סול 7 סוס 4 הוא סול דו פה, הקוורטה נופלת לטרצה, ואקורד סוס יכול גם לעמוד לבד.' } },
    ],
  },
  {
    id: 'shell-extensions',
    area: 'jazz',
    emoji: '',
    title: { en: 'Shells plus one: the 9th and the 13th', he: 'שלד ועוד צליל: נונה וטרצדצימה' },
    takeaway: { en: 'Add one note above a shell for colour: the 9th on Dm7 and Cmaj7, the 13th on G7. Through a ii–V–I the added note stays, then falls by a step.', he: 'מוסיפים צליל אחד מעל השלד לצבע: נונה על רה מינור 7 ועל דו מז׳ור 7, טרצדצימה על סול 7. לאורך ii–V–I הצליל הנוסף נשאר, ואז יורד בצעד.' },
    source: { class: 'J', ref: 'standard jazz piano texts: extensions (9th, 13th) added to shell voicings' },
    steps: [
      { say: { en: 'A shell has three notes: root, 3rd, 7th. One more note on top gives colour. The usual ones are the 9th and the 13th.', he: 'בשלד שלושה צלילים: שורש, טרצה, ספטימה. צליל נוסף למעלה נותן צבע. הרגילים הם הנונה והטרצדצימה.' }, play: [chord(DM7_SHELL, 1.0)] },
      { say: { en: 'The 9th is the note a step above the root, an octave up: on D that is E. The 13th is the 6th above the root, an octave up: on G that is E.', he: 'הנונה היא הצליל שצעד אחד מעל השורש, באוקטבה גבוהה יותר: על רה זה מי. הטרצדצימה היא הסקסטה מעל השורש, באוקטבה גבוהה יותר: על סול זה מי.' }, show: { text: { en: '9 = 2 · 13 = 6', he: `${i('9')} = ${i('2')} · ${i('13')} = ${i('6')}` } } },
      { say: { en: 'Dm7 plus the 9th: D F C and E on top, a Dm9. In the same ii–V–I, G7 with the 13th also has E on top.', he: 'רה מינור 7 ועוד נונה: רה פה דו ומי למעלה, רה מינור 9. באותו ii–V–I, סול 7 עם טרצדצימה גם הוא עם מי למעלה.' }, play: [chord([...DM7_SHELL, 64], 1.2), chord([...G7_SHELL, 64], 1.2)] },
      { say: { en: 'Then Cmaj7 with the 9th, D on top. Across the three chords the top note stays on E and falls to D: one smooth line over the changes.', he: 'ואז דו מז׳ור 7 עם נונה, ורה למעלה. לאורך שלושת האקורדים הצליל העליון נשאר על מי ויורד לרה: קו חלק אחד מעל המעברים.' }, play: [chord([...DM7_SHELL, 64], 0.9), chord([...G7_SHELL, 64], 0.9), chord([...CMAJ7_SHELL, 62], 1.4)], show: { text: { en: 'E · E · D', he: `${i('E')} · ${i('E')} · ${i('D')}` } } },
      { say: { en: 'Play it: the ii–V–I with a shell and one added note, in each key. The app listens for the notes of the shell and the added 9th or 13th.', he: 'נגנו: ii–V–I עם שלד וצליל נוסף אחד, בכל סולם. האפליקציה מקשיבה לצלילי השלד ולנונה או לטרצדצימה שנוספו.' } },
    ],
    more: [
      { say: { en: 'The 9th, 11th and 13th are the 2nd, 4th and 6th an octave higher. The names tell you where the note sits above the chord.', he: 'הנונה, האחד־עשרה והטרצדצימה הן הסקונדה, הקוורטה והסקסטה באוקטבה גבוהה יותר. השמות אומרים היכן הצליל יושב מעל האקורד.' }, play: [chord([50, 53, 60, 64], 1.0), chord([50, 53, 60, 67], 1.0)] },
      { say: { en: 'On a dominant chord the plain 9th and 13th are the gentle colours. The altered ones, ♭9, ♯9 and ♭13, are sharper and come later.', he: 'באקורד דומיננטי הנונה והטרצדצימה הרגילות הן הצבעים הרכים. המשונות, ♭9, ‏♯9 ו־♭13, חדות יותר ובאות מאוחר יותר.' }, play: [chord([...G7_SHELL, 64], 1.2)] },
      { say: { en: 'The 13th takes the place of the 5th, which the shell already leaves out. That is why a dominant 13th chord is playable with so few notes.', he: 'הטרצדצימה תופסת את מקומה של הקווינטה, שהשלד כבר משמיט. לכן אפשר לנגן אקורד דומיננטי 13 בכל כך מעט צלילים.' } },
      { say: { en: 'Keep the added note lighter than the shell, so that it colours the chord and does not hide the 3rd and 7th.', he: 'שומרים על הצליל הנוסף קל יותר מהשלד, כך שהוא צובע את האקורד ולא מסתיר את הטרצה והספטימה.' } },
      { say: { en: 'Try the added note in the right hand and keep the shell in the left. The hands then share the chord, and the right hand stays free to follow a melody.', he: 'מנסים את הצליל הנוסף ביד ימין ושומרים על השלד ביד שמאל. הידיים חולקות את האקורד, ויד ימין נשארת חופשית לעקוב אחרי מנגינה.' } },
      { say: { en: 'Recap: a shell plus one; the 9th on Dm7 and Cmaj7, the 13th on G7; the top note stays on E and falls to D.', he: 'לסיכום: שלד ועוד צליל אחד; נונה על רה מינור 7 ועל דו מז׳ור 7, טרצדצימה על סול 7; הצליל העליון נשאר על מי ויורד לרה.' } },
    ],
  },
];
