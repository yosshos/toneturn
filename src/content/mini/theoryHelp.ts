// Theory help from the drills (AUDIT-THEORY-HELP-2026-12-01, owner OK 2026-12-01): the eight concept lessons that had no
// lesson of their own — tritone substitution, the minor ii–V–i, the altered dominant, the modes of melodic and harmonic
// minor, locked hands / four-way close, the Neapolitan and augmented sixths, the Kenny Barron voicing. Standard theory
// only (Levine, The Jazz Theory Book / Jazz Piano Book; Kostka–Payne, Aldwell–Schachter), no Barry Harris material, and
// the Kenny Barron shape exactly as the cadence library voices it (chartDrills.ts barronOffsets and its sources).
// Examples are plain chords and scales in C, like the other lessons.
import type { Stimulus } from '../../engine/lesson';
import type { MiniLesson } from '../miniTypes';

const chord = (midis: number[], duration = 1.2): Stimulus => ({ kind: 'chord', midis, duration });
const notes = (midis: number[], each = 0.28): Stimulus => ({ kind: 'notes', midis, each });
const rest = (duration = 0.3): Stimulus => ({ kind: 'rest', duration });
/** A scale up from `root` by its semitone steps, to the octave. */
const scale = (root: number, steps: number[]): number[] => [...steps.map((s) => root + s), root + 12];

// C melodic minor and C harmonic minor, and their modes as steps from each mode's own root.
const MM = [0, 2, 3, 5, 7, 9, 11];
const HM = [0, 2, 3, 5, 7, 8, 11];
const modeOf = (parent: number[], k: number): number[] => parent.map((_, i) => (parent[(i + k) % 7] - parent[k] + 12) % 12);

// Shells (root, 3rd / 7th) in C.
const DM7 = [38, 53, 60];
const G7 = [43, 53, 59];
const DB7 = [37, 53, 59];
const CMAJ7 = [36, 52, 59];

export const LESSONS: MiniLesson[] = [
  {
    id: 'tritone-sub',
    area: 'jazz',
    emoji: 'jazz',
    title: { en: 'Tritone substitution', he: 'תחליף טריטון' },
    takeaway: {
      en: 'A dominant 7th can be replaced by the dominant 7th a tritone away: G7 and D♭7 share their 3rd and 7th, so ii–♭II7–I pulls home like ii–V–I while the bass slides down by half steps.',
      he: 'אפשר להחליף ספטאקורד דומיננטי בספטאקורד הדומיננטי שבמרחק טריטון: ל־G7 ול־D♭7 אותן טרצה וספטימה, ולכן ii–♭II7–I מושך הביתה כמו ii–V–I, והבס גולש למטה בחצאי טונים.',
    },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'In a ii–V–I the V7 can be replaced by the dominant 7th a tritone away. In C: D minor 7, D flat 7, C major 7.', he: 'ב־ii–V–I אפשר להחליף את V7 בספטאקורד הדומיננטי שבמרחק טריטון. בדו: Dm7, ‏D♭7, ‏Cmaj7.' },
        play: [chord(DM7), chord(DB7), chord(CMAJ7, 1.8)],
        show: { text: { en: 'ii7 – ♭II7 – Imaj7', he: 'ii7 – ♭II7 – Imaj7' } },
      },
      {
        say: { en: 'Why it works: G7 holds B and F, its 3rd and 7th. D flat 7 holds F and C flat, which is B. The same two notes, swapped, so the pull to C stays.', he: 'למה זה עובד: ב־G7 יש סי ופה, הטרצה והספטימה שלו. ב־D♭7 יש פה ודו♭, שהוא סי. אותם שני צלילים, בתפקידים הפוכים, ולכן המשיכה לדו נשארת.' },
        play: [chord(G7), rest(), chord(DB7)],
        show: { text: { en: 'G7: B F · D♭7: F C♭', he: 'G7: B F · D♭7: F C♭' } },
      },
      {
        say: { en: 'Only the bass changes. Instead of falling a fifth from G to C, it slides down by half steps: D, D flat, C.', he: 'רק הבס משתנה. במקום לרדת קווינטה מסול לדו, הוא גולש בחצאי טונים: רה, רה♭, דו.' },
        play: [notes([38, 37, 36], 0.6), rest(0.3), chord(DM7, 0.9), chord(DB7, 0.9), chord(CMAJ7, 1.5)],
        show: { text: { en: 'D → D♭ → C', he: 'D → D♭ → C' } },
      },
      {
        say: { en: 'Every dominant has a partner six half steps away: G7 and D flat 7, D7 and A flat 7, C7 and G flat 7.', he: 'לכל דומיננטה יש בת זוג במרחק שישה חצאי טונים: G7 ו־D♭7, ‏D7 ו־A♭7, ‏C7 ו־G♭7.' },
        play: [chord([38, 54, 60]), rest(0.2), chord([44, 54, 60])],
        show: { text: { en: 'G7 ↔ D♭7 · D7 ↔ A♭7', he: 'G7 ↔ D♭7 · D7 ↔ A♭7' } },
      },
      {
        say: { en: 'The other notes of D flat 7 are the altered tensions of G7: D flat is its flat 5, A flat its flat 9.', he: 'שאר הצלילים של D♭7 הם המתחים האלטרד של G7: רה♭ היא ה־5 המונמכת שלו, ולה♭ הנונה המונמכת.' },
        show: { text: { en: 'D♭ = ♭5 of G · A♭ = ♭9 of G', he: 'D♭ = ♭5 של G · A♭ = ♭9 של G' } },
      },
      {
        say: { en: 'In the exercise: play ii, flat II7, I in each key the drill gives, and listen for the bass sliding home.', he: 'בתרגיל: נגנו ii, ‏♭II7, ‏I בכל סולם שהתרגיל נותן, והקשיבו לבס שגולש הביתה.' },
      },
    ],
    more: [
      {
        say: { en: 'A tritone is three whole steps, half an octave. Two dominant 7th chords whose roots are a tritone apart share their 3rd and 7th: the 3rd of one is the 7th of the other.', he: 'טריטון הוא שלושה טונים שלמים, חצי אוקטבה. לשני ספטאקורדים דומיננטיים ששורשיהם במרחק טריטון אותן טרצה וספטימה: הטרצה של האחד היא הספטימה של השני.' },
        show: { text: { en: 'G–D♭: 6 half steps', he: 'G–D♭: שישה חצאי טונים' } },
      },
      {
        say: { en: 'Spelling: the tritone sub of G7 is D flat 7, D flat, F, A flat, C flat. Lead sheets and voicings often write the C flat as B, the same key.', he: 'כתיב: תחליף הטריטון של G7 הוא D♭7, כלומר רה♭, פה, לה♭, דו♭. בדפי אקורדים ובקולות כותבים את הדו♭ פעמים רבות כסי, אותו קליד.' },
      },
      {
        say: { en: 'In shells the left hand barely moves: D minor 7 is D, F, C; D flat 7 is D flat, F, C flat; C major 7 is C, E, B. Each voice moves a half step or stays.', he: 'בשלדים יד שמאל כמעט לא זזה: Dm7 הוא רה, פה, דו; ‏D♭7 הוא רה♭, פה, דו♭; ‏Cmaj7 הוא דו, מי, סי. כל קול זז חצי טון או נשאר.' },
        play: [chord(DM7), chord(DB7), chord(CMAJ7, 1.8)],
      },
      {
        say: { en: 'Any dominant that resolves down a fifth can take the sub, secondary dominants too: A7 to D minor 7 can become E flat 7 to D minor 7.', he: 'כל דומיננטה שנפתרת קווינטה למטה יכולה לקבל את התחליף, גם דומיננטות משניות: A7 אל Dm7 יכול להפוך ל־E♭7 אל Dm7.' },
        play: [chord([45, 55, 61]), chord([38, 53, 60]), rest(0.3), chord([39, 55, 61]), chord([38, 53, 60])],
      },
      {
        say: { en: 'The tritone turnaround puts a sub on every dominant of I, VI7, II7, V7: in C it is C, E flat 7, A flat 7, D flat 7, and back to C.', he: 'הטרנאראונד של הטריטון שם תחליף על כל דומיננטה של I, ‏VI7, ‏II7, ‏V7: בדו זה C, ‏E♭7, ‏A♭7, ‏D♭7, וחזרה ל־C.' },
        show: { text: { en: 'I – ♭III7 – ♭VI7 – ♭II7', he: 'I – ♭III7 – ♭VI7 – ♭II7' } },
      },
      {
        say: { en: 'How to hear it: follow the bass into the chord after the ii. A leap up a fourth or down a fifth is the V. A slide down a half step is the tritone sub.', he: 'איך שומעים: עקבו אחרי הבס אל האקורד שאחרי ה־ii. קפיצה של קוורטה למעלה או קווינטה למטה היא ה־V. גלישה של חצי טון למטה היא תחליף הטריטון.' },
      },
      {
        say: { en: 'A common mistake is playing the G scale over D flat 7. Over the sub use D flat lydian dominant: D flat, E flat, F, G, A flat, B flat, C flat. Its G is the sharp 11.', he: 'טעות נפוצה היא לנגן את סולם סול מעל D♭7. מעל התחליף מנגנים את רה♭ לידי דומיננטי: רה♭, מי♭, פה, סול, לה♭, סי♭, דו♭. הסול שלו הוא ה־11 המוגבהת.' },
        play: [chord([37, 53, 59], 0.9), notes(scale(61, [0, 2, 4, 6, 7, 9, 10]), 0.26)],
      },
      {
        say: { en: 'On the bass and the guitar the sub turns the ii–V–I into a chromatic line: the root moves down a half step, then another.', he: 'בבס ובגיטרה התחליף הופך את ה־ii–V–I לקו כרומטי: השורש יורד חצי טון, ועוד חצי טון.' },
      },
      {
        say: { en: 'To keep: same 3rd and 7th, a new bass. Think ii, flat II7, I, and play it through all twelve keys.', he: 'מה לזכור: אותן טרצה וספטימה, בס חדש. חושבים ii, ‏♭II7, ‏I, ומנגנים בכל שנים־עשר הסולמות.' },
      },
    ],
  },
  {
    id: 'minor-ii-v',
    area: 'jazz',
    emoji: 'jazz',
    title: { en: 'The minor ii–V–i', he: 'ii–V–i מינורי' },
    takeaway: {
      en: 'In minor the ii is half-diminished (iiø7), the V is a dominant 7th with a flat 9 (V7♭9), and the tonic is minor: Dø7 – G7♭9 – Cm6 in C minor.',
      he: 'במינור ה־ii חצי־מוקטן (iiø7), ה־V הוא ספטאקורד דומיננטי עם נונה מונמכת (V7♭9), והטוניקה מינורית: Dø7 – G7♭9 – Cm6 בדו מינור.',
    },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'In a minor key the ii–V–i has chords of its own: D half-diminished 7, G7 flat 9, C minor.', he: 'בסולם מינורי ל־ii–V–i יש אקורדים משלו: Dø7, ‏G7♭9, ‏C מינור.' },
        play: [chord([38, 53, 56, 60]), chord([43, 53, 56, 59]), chord([36, 51, 55, 57], 1.8)],
        show: { text: { en: 'iiø7 – V7♭9 – im6', he: 'iiø7 – V7♭9 – im6' } },
      },
      {
        say: { en: 'The ii is half-diminished because its 5th, A flat, belongs to C minor: D, F, A flat, C. A minor 7th chord with a flat 5.', he: 'ה־ii חצי־מוקטן כי הקווינטה שלו, לה♭, שייכת לדו מינור: רה, פה, לה♭, דו. ספטאקורד מינורי עם 5 מונמכת.' },
        play: [notes([50, 53, 56, 60], 0.4), chord([50, 53, 56, 60], 1.2)],
        show: { notes: [50, 53, 56, 60], chord: true, key: 'Eb', text: { en: 'Dø7 = Dm7♭5', he: 'Dø7 = Dm7♭5' } },
      },
      {
        say: { en: 'The V takes B from harmonic minor, so it is a dominant 7th: G, B, D, F. Its flat 9, A flat, is again a note of the key.', he: 'ה־V לוקח את סי מהמינור ההרמוני, ולכן הוא ספטאקורד דומיננטי: סול, סי, רה, פה. הנונה המונמכת שלו, לה♭, היא שוב צליל של הסולם.' },
        play: [chord([43, 53, 56, 59], 1.4)],
        show: { text: { en: 'G7♭9: G B D F A♭', he: 'G7♭9: G B D F A♭' } },
      },
      {
        say: { en: 'The tonic is minor: C minor 6, C minor 7, or C minor with a major 7th.', he: 'הטוניקה מינורית: Cm6, ‏Cm7, או C מינור עם ספטימה גדולה.' },
        play: [chord([48, 51, 55, 57], 1), chord([48, 51, 55, 58], 1), chord([48, 51, 55, 59], 1.3)],
        show: { text: { en: 'Cm6 · Cm7 · Cm(maj7)', he: 'Cm6 · Cm7 · Cm(maj7)' } },
      },
      {
        say: { en: 'The guide tones still lead: the 7th of each chord falls by a step to the 3rd of the next, C to B, then F to E flat.', he: 'הצלילים המנחים עדיין מובילים: הספטימה של כל אקורד יורדת בצעד אל הטרצה של הבא, דו לסי, ואז פה למי♭.' },
        play: [chord([53, 60], 1), chord([53, 59], 1), chord([51, 59], 1.4)],
      },
      {
        say: { en: 'In the exercise: play the minor ii–V–i in each key of the drill, and hear the darker colour at every chord.', he: 'בתרגיל: נגנו את ה־ii–V–i המינורי בכל סולם של התרגיל, ושמעו את הצבע הכהה יותר בכל אקורד.' },
      },
    ],
    more: [
      {
        say: { en: 'Where the chords come from: build 7th chords on C harmonic minor, C, D, E flat, F, G, A flat, B. The second step gives D half-diminished, the fifth gives G7.', he: 'מאיפה באים האקורדים: בונים ספטאקורדים על דו מינור הרמוני, דו, רה, מי♭, פה, סול, לה♭, סי. הדרגה השנייה נותנת Dø7, החמישית נותנת G7.' },
        play: [notes(scale(48, HM), 0.25)],
      },
      {
        say: { en: 'The flat 9 of G7 is A flat, a half step above G. It is the flat 6 of C minor and wants to fall to G, the 5th of the tonic.', he: 'הנונה המונמכת של G7 היא לה♭, חצי טון מעל סול. היא ה־6 המונמכת של דו מינור, והיא רוצה לרדת לסול, הקווינטה של הטוניקה.' },
      },
      {
        say: { en: 'In shells: D half-diminished is D, C, F; G7 is G, F, B; C minor 6 is C, A, E flat. Root, then 7th and 3rd, or the 6th on the tonic.', he: 'בשלדים: Dø7 הוא רה, דו, פה; ‏G7 הוא סול, פה, סי; ‏Cm6 הוא דו, לה, מי♭. שורש, ואז ספטימה וטרצה, או הסקסטה על הטוניקה.' },
        play: [chord([38, 48, 53]), chord([43, 53, 59]), chord([36, 45, 51], 1.6)],
      },
      {
        say: { en: 'Scales: over the half-diminished chord, locrian or locrian natural 2; over V7 flat 9, phrygian dominant from harmonic minor, or the altered scale; over the tonic, melodic minor or dorian.', he: 'סולמות: מעל החצי־מוקטן, לוקרי או לוקרי עם 2 טבעית; מעל V7♭9, פריגי דומיננטי מהמינור ההרמוני, או הסולם האלטרד; מעל הטוניקה, מינור מלודי או דורי.' },
      },
      {
        say: { en: 'The same iiø7 – V7 flat 9 can resolve to a major chord: D half-diminished, G7 flat 9, C major 7. A dark approach to a bright home.', he: 'אותו iiø7 – V7♭9 יכול להיפתר לאקורד מז׳ורי: Dø7, ‏G7♭9, ‏Cmaj7. דרך כהה אל בית מואר.' },
        play: [chord([38, 53, 56, 60]), chord([43, 53, 56, 59]), chord([36, 52, 55, 59], 1.6)],
      },
      {
        say: { en: 'You meet it in every minor tune and minor blues, and inside major tunes whenever a ii–V leads to a minor chord: in C, B half-diminished, E7, A minor.', he: 'פוגשים אותו בכל שיר במינור ובבלוז מינורי, וגם בתוך שירים במז׳ור בכל פעם ש־ii–V מוביל לאקורד מינורי: בדו, Bø7, ‏E7, ‏A מינור.' },
      },
      {
        say: { en: 'A common mistake is D minor 7 instead of D half-diminished. Its A natural clashes with the A flat of the key. Wrong, then right:', he: 'טעות נפוצה היא Dm7 במקום Dø7. הלה הטבעי שלו מתנגש עם הלה♭ של הסולם. לא נכון, ואז נכון:' },
        play: [chord([38, 53, 57, 60]), rest(0.4), chord([38, 53, 56, 60])],
      },
      {
        say: { en: 'To keep: half-diminished ii, a dominant V with a flat 9, a minor i, and the 7ths falling to the 3rds.', he: 'מה לזכור: ii חצי־מוקטן, ‏V דומיננטי עם נונה מונמכת, ‏i מינורי, והספטימות יורדות אל הטרצות.' },
      },
    ],
  },
  {
    id: 'altered-dominant',
    area: 'jazz',
    emoji: 'jazz',
    title: { en: 'The altered dominant', he: 'הדומיננטה האלטרד' },
    takeaway: {
      en: 'A 7alt chord keeps the 3rd and ♭7 and alters the 5th and 9th (♭9, ♯9, ♭5, ♯5 / ♭13). Its scale is the altered scale, mode 7 of melodic minor: G altered = A♭ melodic minor from G.',
      he: 'אקורד 7alt שומר על הטרצה ועל ה־♭7 ומשנה את הקווינטה והנונה (♭9, ♯9, ♭5, ♯5 / ♭13). הסולם שלו הוא הסולם האלטרד, המודוס השביעי של מינור מלודי: סול אלטרד = לה♭ מינור מלודי מסול.',
    },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'An altered dominant keeps the 3rd and the flat 7, and alters the 5th and the 9th: flat 9, sharp 9, flat 5, sharp 5. The symbol is 7alt.', he: 'דומיננטה אלטרד שומרת על הטרצה ועל ה־♭7, ומשנה את הקווינטה והנונה: ♭9, ‏♯9, ‏♭5, ‏♯5. הסימן הוא 7alt.' },
        show: { text: { en: 'G7alt: G B F + A♭ A♯ D♭ D♯', he: 'G7alt: G B F + A♭ A♯ D♭ D♯' } },
      },
      {
        say: { en: 'Listen: G7 altered, then C. The tension is strong and dark, and it falls straight into the next chord.', he: 'הקשיבו: G7 אלטרד, ואז C. המתח חזק וכהה, והוא נופל ישר אל האקורד הבא.' },
        play: [chord([43, 53, 59, 63, 70], 1.4), chord([36, 52, 59, 62, 67], 1.8)],
      },
      {
        say: { en: 'The altered scale holds them all: G, A flat, B flat, B, D flat, E flat, F. Root, flat 9, sharp 9, 3rd, flat 5, flat 13, flat 7.', he: 'הסולם האלטרד מחזיק את כולם: סול, לה♭, סי♭, סי, רה♭, מי♭, פה. שורש, ‏♭9, ‏♯9, טרצה, ‏♭5, ‏♭13, ‏♭7.' },
        play: [notes(scale(55, modeOf(MM, 6)), 0.26)],
        show: { notes: scale(55, modeOf(MM, 6)), key: 'C', text: { en: '1 ♭9 ♯9 3 ♭5 ♭13 ♭7', he: '1 ♭9 ♯9 3 ♭5 ♭13 ♭7' } },
      },
      {
        say: { en: 'It is the seventh mode of melodic minor: A flat melodic minor, played from G.', he: 'זה המודוס השביעי של מינור מלודי: לה♭ מינור מלודי, מנוגן מסול.' },
        play: [notes(scale(56, MM), 0.24)],
        show: { text: { en: 'G altered = A♭ melodic minor', he: 'סול אלטרד = לה♭ מינור מלודי' } },
      },
      {
        say: { en: 'Each altered note sits a half step from a note of the C chord: A flat above G, E flat below E, D flat above C.', he: 'כל צליל אלטרד יושב חצי טון מצליל של אקורד דו: לה♭ מעל סול, מי♭ מתחת למי, רה♭ מעל דו.' },
      },
      {
        say: { en: 'In the exercise: play the altered dominant into its resolution in each key, and land on the next chord.', he: 'בתרגיל: נגנו את הדומיננטה האלטרד אל הפתרון שלה בכל סולם, ונחתו על האקורד הבא.' },
      },
    ],
    more: [
      {
        say: { en: 'Where it lives: on a V7 that resolves, above all into a minor chord, where the flat 9 and flat 13 are already notes of the key.', he: 'איפה הוא חי: על V7 שנפתר, ובעיקר אל אקורד מינורי, שבו ה־♭9 וה־♭13 הם כבר צלילים של הסולם.' },
      },
      {
        say: { en: 'Names on paper: the sharp 9 is sometimes written as a flat 3rd, and the flat 13 as a sharp 5. A chart may write 7alt, 7♯9, 7♭9, 7♯5 or 7♭13.', he: 'שמות על הדף: את ה־♯9 כותבים לפעמים כטרצה מונמכת, ואת ה־♭13 כ־♯5. דף אקורדים יכול לכתוב 7alt, ‏7♯9, ‏7♭9, ‏7♯5 או 7♭13.' },
      },
      {
        say: { en: 'A simple voicing: the 3rd and flat 7 in the left hand, B and F, and an E flat major triad above: flat 13, root, sharp 9.', he: 'קול פשוט: הטרצה וה־♭7 ביד שמאל, סי ופה, ומעליהן משולש מי♭ מז׳ור: ‏♭13, שורש, ‏♯9.' },
        play: [chord([53, 59, 63, 67, 70], 1.4), chord([52, 59, 62, 67], 1.6)],
      },
      {
        say: { en: 'A D flat major triad over the same 3rd and 7th gives the flat 5, the flat 7 and the flat 9: another altered colour.', he: 'משולש רה♭ מז׳ור מעל אותן טרצה וספטימה נותן את ה־♭5, ה־♭7 וה־♭9: עוד צבע אלטרד.' },
      },
      {
        say: { en: 'The tritone link: G altered has the same notes as D flat lydian dominant. G7 altered and D flat 7 sharp 11 share their sound.', he: 'הקשר לטריטון: לסול אלטרד אותם צלילים כמו לרה♭ לידי דומיננטי. ‏G7 אלטרד ו־D♭7♯11 חולקים צליל.' },
      },
      {
        say: { en: 'How to hear it: altered has no natural 5th and no natural 9th. Compare G7 with its 9th and 13th, then G7 altered.', he: 'איך שומעים: באלטרד אין קווינטה טבעית ואין נונה טבעית. השוו G7 עם הנונה והשלוש־עשרה שלו, ואז G7 אלטרד.' },
        play: [chord([43, 53, 57, 59, 64], 1.3), rest(0.4), chord([43, 53, 59, 63, 70], 1.3)],
      },
      {
        say: { en: 'A common mistake is using it on every dominant. Under a melody with a natural 9th or 13th it clashes, and a long blues dominant usually wants mixolydian or the blues scale.', he: 'טעות נפוצה היא להשתמש בו על כל דומיננטה. מתחת למנגינה עם נונה או שלוש־עשרה טבעיות הוא מתנגש, ודומיננטה ארוכה בבלוז רוצה לרוב מיקסולידי או סולם בלוז.' },
      },
      {
        say: { en: 'To keep: 3rd and flat 7 stay, the 5th and 9th move, and the scale is melodic minor from a half step above the root.', he: 'מה לזכור: הטרצה וה־♭7 נשארות, הקווינטה והנונה זזות, והסולם הוא מינור מלודי מחצי טון מעל השורש.' },
      },
    ],
  },
  {
    id: 'mm-modes',
    area: 'theory',
    emoji: 'scale',
    title: { en: 'The modes of melodic minor', he: 'המודוסים של מינור מלודי' },
    takeaway: {
      en: 'Jazz melodic minor (C D E♭ F G A B, the same both ways) has seven modes. The everyday three: mode 4 lydian dominant (7♯11), mode 6 locrian ♮2 (ø7), mode 7 altered (7alt).',
      he: 'מינור מלודי של ג׳אז (C D E♭ F G A B, זהה בשני הכיוונים) הוא בעל שבעה מודוסים. השלושה היומיומיים: מודוס 4 לידי דומיננטי (7♯11), מודוס 6 לוקרי ♮2 ‏(ø7), מודוס 7 אלטרד (7alt).',
    },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'Jazz melodic minor is minor at the bottom and major at the top, the same up and down: C, D, E flat, F, G, A, B.', he: 'מינור מלודי של ג׳אז מינורי למטה ומז׳ורי למעלה, זהה בעלייה ובירידה: דו, רה, מי♭, פה, סול, לה, סי.' },
        play: [notes(scale(60, MM), 0.28)],
        show: { notes: scale(60, MM), key: 'Eb', text: { en: 'C D E♭ F G A B', he: 'C D E♭ F G A B' } },
      },
      {
        say: { en: 'Like the major scale, it has seven modes: the same notes, starting from each step. Three of them are everyday jazz sounds.', he: 'כמו סולם המז׳ור, יש לו שבעה מודוסים: אותם צלילים, מתחילים מכל דרגה. שלושה מהם הם צלילים יומיומיים בג׳אז.' },
      },
      {
        say: { en: 'Mode 4, from F: lydian dominant. A dominant 7th with a sharp 11, for F7 sharp 11 and for a tritone sub.', he: 'מודוס 4, מפה: לידי דומיננטי. דומיננטה עם 11 מוגבהת, ל־F7♯11 ולתחליף טריטון.' },
        play: [notes(scale(53, modeOf(MM, 3)), 0.26)],
        show: { text: { en: 'F G A B C D E♭', he: 'F G A B C D E♭' } },
      },
      {
        say: { en: 'Mode 6, from A: locrian natural 2, for A half-diminished with a natural 9th.', he: 'מודוס 6, מלה: לוקרי עם 2 טבעית, ל־Aø7 עם נונה טבעית.' },
        play: [notes(scale(57, modeOf(MM, 5)), 0.26)],
        show: { text: { en: 'A B C D E♭ F G', he: 'A B C D E♭ F G' } },
      },
      {
        say: { en: 'Mode 7, from B: the altered scale, for B7 altered.', he: 'מודוס 7, מסי: הסולם האלטרד, ל־B7 אלטרד.' },
        play: [notes(scale(59, modeOf(MM, 6)), 0.26)],
        show: { text: { en: 'B C D E♭ F G A', he: 'B C D E♭ F G A' } },
      },
      {
        say: { en: 'And mode 1 itself fits C minor 6 and C minor with a major 7th, the bright minor tonic.', he: 'ומודוס 1 עצמו מתאים ל־Cm6 ול־C מינור עם ספטימה גדולה, הטוניקה המינורית המוארת.' },
        play: [chord([48, 51, 55, 59], 1.4)],
      },
      {
        say: { en: 'In the exercise: play each mode from its own root, and hear the chord it belongs to.', he: 'בתרגיל: נגנו כל מודוס מהשורש שלו, ושמעו לאיזה אקורד הוא שייך.' },
      },
    ],
    more: [
      {
        say: { en: 'Name each mode by how it differs from a mode you know. All examples come from C melodic minor, so the notes stay and only the home changes.', he: 'קוראים לכל מודוס לפי ההבדל שלו ממודוס מוכר. כל הדוגמאות באות מדו מינור מלודי, כך שהצלילים נשארים ורק הבית מתחלף.' },
      },
      {
        say: { en: 'Mode 1, C melodic minor: a major scale with a flat 3rd. It fits C minor 6 and C minor with a major 7th.', he: 'מודוס 1, דו מינור מלודי: סולם מז׳ור עם טרצה מונמכת. הוא מתאים ל־Cm6 ול־C מינור עם ספטימה גדולה.' },
        play: [notes(scale(60, MM), 0.24)],
      },
      {
        say: { en: 'Mode 2, from D: dorian flat 2, also called phrygian natural 6. D, E flat, F, G, A, B, C. It fits a sus chord with a flat 9th.', he: 'מודוס 2, מרה: דורי עם 2 מונמכת, שנקרא גם פריגי עם 6 טבעית. רה, מי♭, פה, סול, לה, סי, דו. הוא מתאים לאקורד sus עם נונה מונמכת.' },
        play: [notes(scale(62, modeOf(MM, 1)), 0.24)],
      },
      {
        say: { en: 'Mode 3, from E flat: lydian augmented. E flat, F, G, A, B, C, D. Lydian with a sharp 5th, for major 7 sharp 5.', he: 'מודוס 3, ממי♭: לידי מוגדל. מי♭, פה, סול, לה, סי, דו, רה. לידי עם קווינטה מוגדלת, ל־maj7♯5.' },
        play: [notes(scale(63, modeOf(MM, 2)), 0.24)],
      },
      {
        say: { en: 'Mode 4, from F: lydian dominant. F, G, A, B, C, D, E flat. Mixolydian with a sharp 4th, for 7 sharp 11, and the scale of a tritone sub.', he: 'מודוס 4, מפה: לידי דומיננטי. פה, סול, לה, סי, דו, רה, מי♭. מיקסולידי עם 4 מוגבהת, ל־7♯11, והסולם של תחליף טריטון.' },
        play: [notes(scale(53, modeOf(MM, 3)), 0.24)],
      },
      {
        say: { en: 'Mode 5, from G: mixolydian flat 6, also called aeolian dominant. G, A, B, C, D, E flat, F. For a dominant with a natural 9th and a flat 13th.', he: 'מודוס 5, מסול: מיקסולידי עם 6 מונמכת, שנקרא גם אאולי דומיננטי. סול, לה, סי, דו, רה, מי♭, פה. לדומיננטה עם נונה טבעית ו־13 מונמכת.' },
      },
      {
        say: { en: 'Mode 6, from A: locrian natural 2. A, B, C, D, E flat, F, G. Locrian with a natural 2nd, for a half-diminished chord with a natural 9th.', he: 'מודוס 6, מלה: לוקרי עם 2 טבעית. לה, סי, דו, רה, מי♭, פה, סול. לוקרי עם סקונדה טבעית, לאקורד חצי־מוקטן עם נונה טבעית.' },
      },
      {
        say: { en: 'Mode 7, from B: the altered scale, also called super locrian. B, C, D, E flat, F, G, A. Every tension altered, for 7alt.', he: 'מודוס 7, מסי: הסולם האלטרד, שנקרא גם סופר־לוקרי. סי, דו, רה, מי♭, פה, סול, לה. כל המתחים משתנים, ל־7alt.' },
      },
      {
        say: { en: 'Practise each mode as itself: its root, a chord on it, then the scale up and down. Then play two modes back to back and hear the one note that changes.', he: 'תרגלו כל מודוס כשלעצמו: השורש שלו, אקורד עליו, ואז הסולם בעלייה ובירידה. אחר כך נגנו שני מודוסים זה אחר זה ושמעו את הצליל היחיד שמשתנה.' },
      },
      {
        say: { en: 'To keep: one scale, seven homes. Mode 4 for 7 sharp 11, mode 6 for half-diminished, mode 7 for 7alt, mode 1 for the minor tonic.', he: 'מה לזכור: סולם אחד, שבעה בתים. מודוס 4 ל־7♯11, מודוס 6 לחצי־מוקטן, מודוס 7 ל־7alt, מודוס 1 לטוניקה המינורית.' },
      },
    ],
  },
  {
    id: 'hm-modes',
    area: 'theory',
    emoji: 'scale',
    title: { en: 'The modes of harmonic minor', he: 'המודוסים של מינור הרמוני' },
    takeaway: {
      en: 'Harmonic minor (C D E♭ F G A♭ B) raises the 7th so V is a dominant. Its best-known mode is the 5th, phrygian dominant, for V7♭9 in minor; its 7th mode holds a diminished 7th chord.',
      he: 'מינור הרמוני (C D E♭ F G A♭ B) מגביה את הדרגה השביעית כדי ש־V יהיה דומיננטה. המודוס המוכר ביותר שלו הוא החמישי, פריגי דומיננטי, ל־V7♭9 במינור; המודוס השביעי מחזיק ספטאקורד מוקטן.',
    },
    source: { class: 'T', ref: 'standard theory texts: key signatures, seventh chords, scales and modes, harmony of the key, post-tonal modes' },
    steps: [
      {
        say: { en: 'Harmonic minor is natural minor with a raised 7th: C, D, E flat, F, G, A flat, B. From A flat to B is an augmented 2nd, three half steps.', he: 'מינור הרמוני הוא מינור טבעי עם דרגה שביעית מוגבהת: דו, רה, מי♭, פה, סול, לה♭, סי. מלה♭ לסי יש סקונדה מוגדלת, שלושה חצאי טונים.' },
        play: [notes(scale(60, HM), 0.28)],
        show: { notes: scale(60, HM), key: 'Eb', text: { en: 'C D E♭ F G A♭ B', he: 'C D E♭ F G A♭ B' } },
      },
      {
        say: { en: 'It exists to give the minor key a real dominant: G7, built on its 5th step, pulling home to C minor.', he: 'הוא קיים כדי לתת לסולם המינורי דומיננטה אמיתית: G7, שנבנה על הדרגה החמישית ומושך הביתה לדו מינור.' },
        play: [chord([43, 53, 59, 62], 1.2), chord([36, 51, 55, 60], 1.6)],
      },
      {
        say: { en: 'Its most played mode is the 5th, from G: phrygian dominant, the sound of V7 flat 9 in a minor key.', he: 'המודוס המנוגן ביותר שלו הוא החמישי, מסול: פריגי דומיננטי, הצליל של V7♭9 בסולם מינורי.' },
        play: [notes(scale(55, modeOf(HM, 4)), 0.26)],
        show: { text: { en: 'G A♭ B C D E♭ F', he: 'G A♭ B C D E♭ F' } },
      },
      {
        say: { en: 'The 7th mode, from B, holds a diminished 7th chord: B, D, F, A flat.', he: 'המודוס השביעי, מסי, מחזיק ספטאקורד מוקטן: סי, רה, פה, לה♭.' },
        play: [chord([59, 62, 65, 68], 1.2), notes(scale(59, modeOf(HM, 6)), 0.24)],
      },
      {
        say: { en: 'Mode 1 fits C minor with a major 7th, the tonic chord of the scale.', he: 'מודוס 1 מתאים ל־C מינור עם ספטימה גדולה, אקורד הטוניקה של הסולם.' },
        play: [chord([48, 51, 55, 59], 1.4)],
      },
      {
        say: { en: 'In the exercise: play each mode from its own root, and listen for where the augmented 2nd falls.', he: 'בתרגיל: נגנו כל מודוס מהשורש שלו, והקשיבו איפה נופלת הסקונדה המוגדלת.' },
      },
    ],
    more: [
      {
        say: { en: 'All examples come from C harmonic minor: the notes stay, only the home changes. Each mode is named by how it differs from a familiar one.', he: 'כל הדוגמאות באות מדו מינור הרמוני: הצלילים נשארים, רק הבית מתחלף. כל מודוס נקרא לפי ההבדל שלו ממודוס מוכר.' },
      },
      {
        say: { en: 'Mode 1, C harmonic minor: natural minor with a raised 7th. It fits C minor with a major 7th, and minor melodies that lead up to the tonic.', he: 'מודוס 1, דו מינור הרמוני: מינור טבעי עם דרגה שביעית מוגבהת. הוא מתאים ל־C מינור עם ספטימה גדולה, ולמנגינות במינור שמובילות אל הטוניקה.' },
        play: [notes(scale(60, HM), 0.24)],
      },
      {
        say: { en: 'Mode 2, from D: locrian natural 6. D, E flat, F, G, A flat, B, C. Locrian with a natural 6th, for a half-diminished chord.', he: 'מודוס 2, מרה: לוקרי עם 6 טבעית. רה, מי♭, פה, סול, לה♭, סי, דו. לוקרי עם סקסטה טבעית, לאקורד חצי־מוקטן.' },
        play: [notes(scale(62, modeOf(HM, 1)), 0.24)],
      },
      {
        say: { en: 'Mode 3, from E flat: ionian sharp 5. E flat, F, G, A flat, B, C, D. Major with a raised 5th, for major 7 sharp 5.', he: 'מודוס 3, ממי♭: יוני עם 5 מוגבהת. מי♭, פה, סול, לה♭, סי, דו, רה. מז׳ור עם קווינטה מוגבהת, ל־maj7♯5.' },
      },
      {
        say: { en: 'Mode 4, from F: dorian sharp 4. F, G, A flat, B, C, D, E flat. Dorian with a raised 4th, for a minor 7th chord with a sharp 11.', he: 'מודוס 4, מפה: דורי עם 4 מוגבהת. פה, סול, לה♭, סי, דו, רה, מי♭. דורי עם קוורטה מוגבהת, לספטאקורד מינורי עם 11 מוגבהת.' },
      },
      {
        say: { en: 'Mode 5, from G: phrygian dominant. G, A flat, B, C, D, E flat, F. Phrygian with a major 3rd: flat 9 and flat 13 over a dominant, the V of a minor key.', he: 'מודוס 5, מסול: פריגי דומיננטי. סול, לה♭, סי, דו, רה, מי♭, פה. פריגי עם טרצה גדולה: ‏♭9 ו־♭13 מעל דומיננטה, ה־V של סולם מינורי.' },
        play: [chord([43, 53, 56, 59], 1), notes(scale(55, modeOf(HM, 4)), 0.24)],
      },
      {
        say: { en: 'Mode 6, from A flat: lydian sharp 2. A flat, B, C, D, E flat, F, G. Lydian with a raised 2nd, for major 7 sharp 11 with a sharp 9.', he: 'מודוס 6, מלה♭: לידי עם 2 מוגבהת. לה♭, סי, דו, רה, מי♭, פה, סול. לידי עם סקונדה מוגבהת, ל־maj7♯11 עם ♯9.' },
      },
      {
        say: { en: 'Mode 7, from B: altered double-flat 7, also called ultralocrian. B, C, D, E flat, F, G, A flat. Its chord is the diminished 7th, B, D, F, A flat.', he: 'מודוס 7, מסי: אלטרד עם 7 מונמכת פעמיים, שנקרא גם אולטרה־לוקרי. סי, דו, רה, מי♭, פה, סול, לה♭. האקורד שלו הוא הספטאקורד המוקטן, סי, רה, פה, לה♭.' },
      },
      {
        say: { en: 'How to hear the modes: find the augmented 2nd, the step of three half steps from A flat to B. In each mode it sits somewhere else, and gives the mode its colour.', he: 'איך שומעים את המודוסים: מוצאים את הסקונדה המוגדלת, הצעד של שלושה חצאי טונים מלה♭ לסי. בכל מודוס היא יושבת במקום אחר, ונותנת למודוס את הצבע שלו.' },
      },
      {
        say: { en: 'To keep: one scale, seven homes. Mode 5 for V7 flat 9 in minor, mode 2 for half-diminished, mode 7 for the diminished chord, mode 1 for the minor tonic.', he: 'מה לזכור: סולם אחד, שבעה בתים. מודוס 5 ל־V7♭9 במינור, מודוס 2 לחצי־מוקטן, מודוס 7 לאקורד המוקטן, מודוס 1 לטוניקה המינורית.' },
      },
    ],
  },
  {
    id: 'locked-hands',
    area: 'jazz',
    emoji: 'chords',
    title: { en: 'Locked hands and four-way close', he: 'ידיים נעולות וארבעה קולות צמודים' },
    takeaway: {
      en: 'Four-way close: the melody on top and the next three chord tones right under it, inside an octave. Locked hands: that shape in the right hand, the melody doubled an octave lower in the left; a passing melody note gets a diminished 7th chord.',
      he: 'ארבעה קולות צמודים: המנגינה למעלה ושלושת צלילי האקורד הבאים מיד מתחתיה, בתוך אוקטבה. ידיים נעולות: הצורה הזאת ביד ימין, והמנגינה מוכפלת אוקטבה נמוך יותר ביד שמאל; צליל מנגינה עובר מקבל ספטאקורד מוקטן.',
    },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'Four-way close: the melody on top, and the next three chord tones right under it, all inside one octave.', he: 'ארבעה קולות צמודים: המנגינה למעלה, ושלושת צלילי האקורד הבאים מיד מתחתיה, כולם בתוך אוקטבה אחת.' },
        play: [chord([67, 69, 72, 76], 1.4)],
        show: { notes: [67, 69, 72, 76], chord: true, key: 'C', text: { en: 'C6, E on top', he: 'C6, מי למעלה' } },
      },
      {
        say: { en: 'Locked hands: the right hand plays the four-way close, and the left hand doubles the melody an octave lower. Both hands move as one block.', he: 'ידיים נעולות: יד ימין מנגנת את ארבעת הקולות הצמודים, ויד שמאל מכפילה את המנגינה אוקטבה נמוך יותר. שתי הידיים זזות כגוש אחד.' },
        play: [chord([64, 67, 69, 72, 76], 1.6)],
      },
      {
        say: { en: 'A melody note that is not in the chord gets a diminished 7th chord under it, so every note of the line is harmonized.', he: 'צליל מנגינה שאינו באקורד מקבל מתחתיו ספטאקורד מוקטן, כך שכל צליל בקו מקבל הרמוניה.' },
        play: [chord([64, 67, 69, 72, 76], 0.9), chord([62, 65, 68, 71, 74], 0.9), chord([60, 64, 67, 69, 72], 1.4)],
        show: { text: { en: 'C6 · B°7 · C6', he: 'C6 · B°7 · C6' } },
      },
      {
        say: { en: 'Played in a row, every voice moves in parallel with the melody, like a section of horns playing one line in harmony.', he: 'כשמנגנים ברצף, כל קול זז במקביל למנגינה, כמו קבוצת כלי נשיפה שמנגנת קו אחד בהרמוניה.' },
        play: [chord([64, 67, 69, 72, 76], 0.7), chord([62, 65, 68, 71, 74], 0.7), chord([60, 64, 67, 69, 72], 0.7), chord([59, 62, 65, 68, 71], 0.7), chord([57, 60, 64, 67, 69], 1.3)],
      },
      {
        say: { en: 'Milt Buckner played block chords this way, and George Shearing made locked hands his signature sound.', he: 'מילט באקנר ניגן אקורדי בלוק כך, וג׳ורג׳ שירינג הפך את הידיים הנעולות לצליל המזוהה שלו.' },
      },
      {
        say: { en: 'In the exercise: the levels voice each chord of the chart with its melody note on top. Keep the three lower notes close under it.', he: 'בתרגיל: השלבים פורסים כל אקורד בדף עם צליל המנגינה שלו למעלה. שמרו על שלושת הצלילים התחתונים צמודים מתחתיו.' },
      },
    ],
    more: [
      {
        say: { en: 'Four-way close comes from big-band writing: four parts stacked as closely as possible under a lead line.', he: 'ארבעה קולות צמודים באים מכתיבה לביג בנד: ארבעה קולות שמונחים צפוף ככל האפשר מתחת לקו מוביל.' },
      },
      {
        say: { en: 'To build it, take the chord’s four notes, for C6 C, E, G, A. Put the melody note on top, then the next three chord tones below it, in order.', he: 'כדי לבנות אותו, לוקחים את ארבעת צלילי האקורד, ל־C6 דו, מי, סול, לה. שמים את צליל המנגינה למעלה, ומתחתיו את שלושת צלילי האקורד הבאים, לפי הסדר.' },
        play: [chord([64, 67, 69, 72], 1), chord([67, 69, 72, 76], 1), chord([69, 72, 76, 79], 1.3)],
      },
      {
        say: { en: 'On a 7th chord the four notes are 1, 3, 5 and 7. When the chord has a 9th, the 9th usually takes the root’s place, so the root is left to the bass.', he: 'בספטאקורד ארבעת הצלילים הם 1, 3, 5 ו־7. כשיש לאקורד נונה, הנונה תופסת בדרך כלל את מקום השורש, והשורש נשאר לבס.' },
      },
      {
        say: { en: 'Locked hands adds the melody an octave below the top: five notes, with the lead doubled, so the line sings out above the chords.', he: 'ידיים נעולות מוסיפות את המנגינה אוקטבה מתחת לצליל העליון: חמישה צלילים, והקו המוביל מוכפל, כך שהמנגינה בולטת מעל האקורדים.' },
      },
      {
        say: { en: 'The passing chord: over C6 it is B diminished 7, B, D, F, A flat, voiced close under the passing melody note.', he: 'האקורד העובר: מעל C6 זה B°7, סי, רה, פה, לה♭, בפריסה צפופה מתחת לצליל המנגינה העובר.' },
        play: [chord([60, 64, 67, 69, 72], 0.9), chord([59, 62, 65, 68, 71], 0.9), chord([60, 64, 67, 69, 72], 1.3)],
      },
      {
        say: { en: 'Drop 2 is the open cousin: lower the second voice from the top by an octave, and the close shape spreads over both hands.', he: 'דרופ 2 הוא בן הדוד הפתוח: מורידים את הקול השני מלמעלה באוקטבה, והצורה הצפופה נפרסת על שתי הידיים.' },
      },
      {
        say: { en: 'Where you hear it: George Shearing’s quintet made it famous from 1949, and pianists like Red Garland and Oscar Peterson also played block chords in their solos.', he: 'איפה שומעים: החמישייה של ג׳ורג׳ שירינג הפכה אותו למפורסם מ־1949, ופסנתרנים כמו רד גרלנד ואוסקר פיטרסון ניגנו גם הם אקורדי בלוק בסולואים.' },
      },
      {
        say: { en: 'A common mistake is letting the inner voices jump. Keep the three lower notes as close under the melody as the chord allows, so the block moves as one.', he: 'טעות נפוצה היא לתת לקולות הפנימיים לקפוץ. שמרו על שלושת הצלילים התחתונים צמודים למנגינה ככל שהאקורד מאפשר, כך שהגוש זז כיחידה אחת.' },
      },
      {
        say: { en: 'To keep: melody on top, three chord tones close below, the melody doubled in the left hand, and a diminished chord for a passing note.', he: 'מה לזכור: המנגינה למעלה, שלושה צלילי אקורד צמודים מתחתיה, המנגינה מוכפלת ביד שמאל, ואקורד מוקטן לצליל עובר.' },
      },
    ],
  },
  {
    id: 'neapolitan-aug6',
    area: 'harmony',
    emoji: 'chords',
    title: { en: 'The Neapolitan and augmented sixths', he: 'הנפוליטני והסקסטות המוגדלות' },
    takeaway: {
      en: 'Both lead to V. The Neapolitan sixth is a major chord on ♭2 with its 3rd in the bass (D♭/F in C minor). Augmented sixths put ♭6 in the bass and ♯4 above (A♭ and F♯), which spread out to G: Italian, French and German.',
      he: 'שניהם מובילים אל V. הסקסטה הנפוליטנית היא אקורד מז׳ור על ♭2 עם הטרצה בבס (D♭/F בדו מינור). הסקסטות המוגדלות שמות ♭6 בבס ו־♯4 מעליה (לה♭ ופה♯), והן נפתחות החוצה אל סול: איטלקית, צרפתית וגרמנית.',
    },
    source: { class: 'T', ref: 'standard theory texts: key signatures, seventh chords, scales and modes, harmony of the key, post-tonal modes' },
    steps: [
      {
        say: { en: 'Two chords that lead to the dominant with a strong pull: the Neapolitan sixth and the augmented sixth.', he: 'שני אקורדים שמובילים אל הדומיננטה במשיכה חזקה: הסקסטה הנפוליטנית והסקסטה המוגדלת.' },
        show: { text: { en: 'N6 → V · +6 → V', he: 'N6 → V · +6 → V' } },
      },
      {
        say: { en: 'The Neapolitan is a major chord on the lowered 2nd. In C minor: D flat, F, A flat, usually with F in the bass, so it is called the Neapolitan sixth.', he: 'הנפוליטני הוא אקורד מז׳ור על הדרגה השנייה המונמכת. בדו מינור: רה♭, פה, לה♭, בדרך כלל עם פה בבס, ולכן קוראים לו הסקסטה הנפוליטנית.' },
        play: [chord([53, 56, 61], 1.4)],
        show: { notes: [53, 56, 61], chord: true, key: 'Eb', text: { en: 'D♭/F', he: 'D♭/F' } },
      },
      {
        say: { en: 'It moves to V: D flat falls to B, the leading note, and the bass rises from F to G. Then home to C minor.', he: 'הוא עובר אל V: רה♭ יורדת לסי, הצליל המוביל, והבס עולה מפה לסול. ואז הביתה לדו מינור.' },
        play: [chord([41, 56, 61, 65]), chord([43, 55, 59, 62]), chord([36, 55, 60, 63], 1.6)],
      },
      {
        say: { en: 'The augmented sixth puts A flat in the bass and F sharp above it. The two notes spread outward by a half step, onto G and G.', he: 'הסקסטה המוגדלת שמה לה♭ בבס ופה♯ מעליה. שני הצלילים נפתחים החוצה בחצי טון, אל סול ואל סול.' },
        play: [chord([44, 60, 66], 1.2), chord([43, 59, 67], 1.6)],
      },
      {
        say: { en: 'There are three kinds, named by their other notes: Italian, A flat, C, F sharp; French adds D; German adds E flat.', he: 'יש שלושה סוגים, שנקראים לפי שאר הצלילים: איטלקית, לה♭, דו, פה♯; הצרפתית מוסיפה רה; הגרמנית מוסיפה מי♭.' },
        play: [chord([44, 60, 66], 1), rest(0.2), chord([44, 60, 62, 66], 1), rest(0.2), chord([44, 60, 63, 66], 1)],
        show: { text: { en: 'It+6 · Fr+6 · Ger+6', he: 'It+6 · Fr+6 · Ger+6' } },
      },
      {
        say: { en: 'In the exercise: play each chord into V in the keys the level gives, and follow the voices that move by half step.', he: 'בתרגיל: נגנו כל אקורד אל V בסולמות שהשלב נותן, ועקבו אחרי הקולות שזזים בחצי טון.' },
      },
    ],
    more: [
      {
        say: { en: 'Both are pre-dominant chords: they stand where ii or IV would, and lead to V, or to the cadential six-four just before V.', he: 'שניהם אקורדים טרום־דומיננטיים: הם עומדים במקום של ii או IV, ומובילים אל V, או אל הקוורט־סקסט הקדנציאלי שלפני V.' },
      },
      {
        say: { en: 'In a major key the Neapolitan borrows from minor: in C major it is still D flat, F, A flat.', he: 'בסולם מז׳ורי הנפוליטני שאול מהמינור: בדו מז׳ור הוא עדיין רה♭, פה, לה♭.' },
      },
      {
        say: { en: 'Voice leading: in the Neapolitan sixth the bass, F, is the note usually doubled. D flat falls to the leading note, a diminished 3rd, often through C on the way.', he: 'הובלת קולות: בסקסטה הנפוליטנית מכפילים בדרך כלל את הבס, פה. רה♭ יורדת אל הצליל המוביל, טרצה מוקטנת, פעמים רבות דרך דו בדרך.' },
        play: [chord([41, 56, 61, 65]), chord([43, 55, 60, 63]), chord([43, 55, 59, 62]), chord([36, 55, 60, 63], 1.6)],
      },
      {
        say: { en: 'The interval from A flat up to F sharp sounds like a minor 7th. It is spelled as an augmented sixth because each note resolves outward by a half step to G.', he: 'המרווח מלה♭ עד פה♯ נשמע כמו ספטימה קטנה. כותבים אותו כסקסטה מוגדלת כי כל צליל נפתר החוצה בחצי טון אל סול.' },
      },
      {
        say: { en: 'The German sixth sounds exactly like A flat 7. Straight to V it makes parallel fifths, A flat and E flat to G and D, so it usually goes to the cadential six-four first.', he: 'הסקסטה הגרמנית נשמעת בדיוק כמו A♭7. ישר אל V היא יוצרת קווינטות מקבילות, לה♭ ומי♭ אל סול ורה, ולכן היא עוברת בדרך כלל קודם לקוורט־סקסט הקדנציאלי.' },
        play: [chord([44, 60, 63, 66]), chord([43, 60, 63, 67]), chord([43, 59, 62, 67]), chord([36, 60, 63, 67], 1.5)],
      },
      {
        say: { en: 'The French sixth, A flat, C, D, F sharp, holds two tritones: A flat to D and C to F sharp. That gives it its whole-tone colour.', he: 'הסקסטה הצרפתית, לה♭, דו, רה, פה♯, מחזיקה שני טריטונים: לה♭ עם רה ודו עם פה♯. זה נותן לה את הצבע של סולם הטונים השלמים.' },
      },
      {
        say: { en: 'In jazz the German sixth returns as a dominant: A flat 7 going to G is the tritone substitute of D7, the V of V.', he: 'בג׳אז הסקסטה הגרמנית חוזרת כדומיננטה: A♭7 שהולך אל G הוא תחליף הטריטון של D7, ה־V של V.' },
      },
      {
        say: { en: 'Where you hear them: at big cadences in Baroque and Classical music. Mozart and Beethoven often place them just before the closing cadence of a section.', he: 'איפה שומעים אותם: בקדנצות גדולות במוזיקה הבארוקית והקלאסית. מוצרט ובטהובן ממקמים אותם פעמים רבות ממש לפני הקדנצה שסוגרת קטע.' },
      },
      {
        say: { en: 'To keep: the Neapolitan is a major chord on flat 2 with its 3rd in the bass; the augmented sixth spreads flat 6 and sharp 4 out to the octave on 5.', he: 'מה לזכור: הנפוליטני הוא אקורד מז׳ור על ♭2 עם הטרצה בבס; הסקסטה המוגדלת פותחת את ♭6 ואת ♯4 החוצה אל האוקטבה על 5.' },
      },
    ],
  },
  {
    id: 'kenny-barron',
    area: 'jazz',
    emoji: 'chords',
    title: { en: 'The Kenny Barron voicing', he: 'הקול של קני בארון' },
    takeaway: {
      en: 'A six-note minor 11 chord in two hands, each hand a stack of perfect fifths: left 1-5-9, right ♭3-♭7-11. On D minor: D A E / F C G.',
      he: 'אקורד מינור 11 בן שישה צלילים בשתי ידיים, כל יד ערימה של קווינטות זכות: שמאל 1-5-9, ימין ♭3-♭7-11. על רה מינור: D A E / F C G.',
    },
    source: { class: 'J', ref: 'standard jazz theory and jazz piano texts: the topic of this lesson (triad pairs, guide tones, spread voicings, scale choice, walking lines, ii-V-I and substitutes, voicings, jazz comping)' },
    steps: [
      {
        say: { en: 'The Kenny Barron voicing is a six-note minor 11 chord in two hands: root, 5th and 9th in the left, flat 3rd, flat 7th and 11th in the right.', he: 'הקול של קני בארון הוא אקורד מינור 11 בן שישה צלילים בשתי ידיים: שורש, קווינטה ונונה ביד שמאל, טרצה קטנה, ספטימה קטנה ו־11 ביד ימין.' },
        show: { text: { en: 'LH 1 5 9 · RH ♭3 ♭7 11', he: 'LH 1 5 9 · RH ♭3 ♭7 11' } },
      },
      {
        say: { en: 'On D minor: left hand D, A, E; right hand F, C, G.', he: 'על רה מינור: יד שמאל רה, לה, מי; יד ימין פה, דו, סול.' },
        play: [chord([38, 45, 52, 53, 60, 67], 1.8)],
      },
      {
        say: { en: 'Each hand is a stack of perfect fifths. The hands meet a half step apart: E on top of the left hand, F at the bottom of the right.', he: 'כל יד היא ערימה של קווינטות זכות. הידיים נפגשות במרחק חצי טון: מי בראש יד שמאל, פה בתחתית יד ימין.' },
        play: [chord([38, 45, 52], 1.1), rest(0.2), chord([53, 60, 67], 1.1), rest(0.2), chord([38, 45, 52, 53, 60, 67], 1.5)],
      },
      {
        say: { en: 'It is named after the pianist Kenny Barron. Open and modern, it holds every note of the chord and both of its upper tensions.', he: 'הוא נקרא על שם הפסנתרן קני בארון. פתוח ומודרני, הוא מחזיק כל צליל של האקורד ושני המתחים העליונים שלו.' },
      },
      {
        say: { en: 'Because it is one fixed shape, it moves as a whole. In the levels it goes on every minor 7th round the circle of fifths: D minor, then G minor.', he: 'כיוון שזו צורה קבועה אחת, היא זזה בשלמותה. בשלבים היא עוברת על כל אקורד m7 במעגל הקווינטות: רה מינור, ואז סול מינור.' },
        play: [chord([38, 45, 52, 53, 60, 67], 1.3), chord([43, 50, 57, 58, 65, 72], 1.6)],
      },
      {
        say: { en: 'In the exercise: build the shape on each minor chord the level gives, both hands at once, and keep it the same as it moves.', he: 'בתרגיל: בנו את הצורה על כל אקורד מינורי שהשלב נותן, בשתי הידיים יחד, ושמרו עליה זהה כשהיא זזה.' },
      },
    ],
    more: [
      {
        say: { en: 'Why it works: the chord is D minor 11, D, F, A, C, E, G: every chord tone and two tensions, the 9th and the 11th, spread out so nothing rubs.', he: 'למה זה עובד: האקורד הוא Dm11, רה, פה, לה, דו, מי, סול: כל צליל של האקורד ושני מתחים, הנונה וה־11, פרוסים כך ששום דבר לא מתחכך.' },
        play: [chord([38, 45, 52, 53, 60, 67], 1.8)],
      },
      {
        say: { en: 'The minor 3rd is the lowest note of the right hand, so the chord stays clearly minor although the left hand has no 3rd.', he: 'הטרצה הקטנה היא הצליל הנמוך ביד ימין, ולכן האקורד נשאר מינורי בבירור, למרות שביד שמאל אין טרצה.' },
      },
      {
        say: { en: 'On a minor chord the 11th is a consonant tension: it does not need to resolve, so the voicing can ring for a whole bar.', he: 'על אקורד מינורי ה־11 הוא מתח עיצורי: הוא לא צריך להיפתר, ולכן הקול יכול להדהד תיבה שלמה.' },
      },
      {
        say: { en: 'Compare it with the So What chord, three perfect fourths and a major third: D, G, C, F, A. The So What stacks fourths; the Barron stacks fifths and adds the 9th.', he: 'השוו אותו לאקורד So What, שלוש קוורטות זכות וטרצה גדולה: רה, סול, דו, פה, לה. ה־So What בנוי מקוורטות; הבארון בנוי מקווינטות ומוסיף את הנונה.' },
        play: [chord([38, 43, 48, 53, 57], 1.4), rest(0.4), chord([38, 45, 52, 53, 60, 67], 1.6)],
      },
      {
        say: { en: 'The span is wide, so place the left hand around the low middle of the keyboard. Much lower, and the fifths turn muddy.', he: 'המרחב רחב, לכן מניחים את יד שמאל באזור האמצעי־נמוך של המקלדת. נמוך הרבה יותר, והקווינטות נשמעות עכורות.' },
      },
      {
        say: { en: 'In the ii–V–I level the Barron shape sits on the ii; the V and the I take two-handed voicings of their own.', he: 'בשלב ה־ii–V–I צורת הבארון יושבת על ה־ii; ה־V וה־I מקבלים קולות של שתי ידיים משלהם.' },
      },
      {
        say: { en: 'Practise one minor chord at a time round the circle of fifths, slowly, both hands landing together and keeping the shape exact.', he: 'תרגלו אקורד מינורי אחד בכל פעם במעגל הקווינטות, לאט, כששתי הידיים נוחתות יחד ושומרות על הצורה מדויקת.' },
      },
      {
        say: { en: 'To keep: left hand 1, 5, 9; right hand flat 3, flat 7, 11; fifths in each hand, a half step between them.', he: 'מה לזכור: יד שמאל 1, 5, 9; יד ימין ♭3, ‏♭7, ‏11; קווינטות בכל יד, וחצי טון ביניהן.' },
      },
    ],
  },
];
