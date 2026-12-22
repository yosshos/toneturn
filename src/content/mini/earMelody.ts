// By ear · melodic, classical track: the lessons before k-ear-30 (minor key, anacrusis, dotted rhythm) and k-ear-31 (a
// minor sixth, chromatic notes). Every tune played here is copied from the excerpts of content/earExcerpts.ts, i.e. from
// public-domain scores in the library (tests/earExcerpts.test.ts checks it); the rest is plain scales and intervals.
import type { Stimulus } from '../../engine/lesson';
import type { MiniLesson } from '../miniTypes';

const tune = (midis: number[], beats: number[], bpm = 80): Stimulus => ({ kind: 'melody', midis, beats, bpm });
const notes = (midis: number[], each = 0.45): Stimulus => ({ kind: 'notes', midis, each });
const rest = (d = 0.4): Stimulus => ({ kind: 'rest', duration: d });
const am: Stimulus = { kind: 'chord', midis: [57, 60, 64], duration: 1.2 };
const SOURCE = { class: 'T', ref: 'standard elementary theory texts (minor scales, anacrusis, dotted notes, intervals, chromatic notes); the scores of the quoted pieces' } as const;

// Minuet in A minor (BWV Anh. 120), first phrase: pickup E, then two bars of 3/4.
const A_PHRASE = [64, 69, 71, 72, 71, 72, 69, 76];
const A_BEATS = [1, 0.75, 0.25, 1, 1, 1, 1, 2];
// Its second phrase (bars 5-8): the leap A to F, then D sharp and C sharp.
const B_PHRASE = [72, 69, 77, 76, 75, 76, 71, 76, 74, 73];
const B_BEATS = [1, 1, 2, 1, 1, 1, 1, 2, 1, 1];
// Polonaise in G minor (BWV Anh. 119), the first two bars.
const G_PHRASE = [67, 69, 70, 72, 69, 69, 70, 72];
const G_BEATS = [0.75, 0.25, 1, 1, 0.5, 0.25, 0.25, 2];

export const LESSONS: MiniLesson[] = [
  {
    id: 'melody-minor-pickup',
    area: 'ear',
    emoji: '𝄞',
    title: { en: 'A minor melody: pickup and dot', he: 'מנגינה במינור: אנקרוזה ונקודה' },
    takeaway: { en: 'Find home in the minor key, catch whether the melody starts before the first beat, then fit the long-short rhythm to the pulse.', he: 'למצוא את הבית בסולם המינור, לקלוט אם המנגינה מתחילה לפני הפעמה הראשונה, ואז להניח את הקצב ארוך־קצר על הפעמה.' },
    source: SOURCE,
    steps: [
      {
        say: { en: 'Here you play back the opening of a classical melody in a minor key. Start by finding home: the note where the melody can rest.', he: 'כאן מנגנים בחזרה פתיחה של מנגינה קלאסית בסולם מינור. מתחילים במציאת הבית: הצליל שבו המנגינה יכולה לנוח.' },
        play: [am, notes([69, 71, 72, 71, 69], 0.4)],
        show: { notes: [69, 71, 72, 71, 69], key: 'C', text: { en: 'A = home', he: 'לה = בית' } },
      },
      {
        say: { en: 'A minor key has a lowered third. It often raises the seventh too, so that it pulls up into home.', he: 'בסולם מינור הטרצה נמוכה. הרבה פעמים גם הצליל השביעי מוגבה, כדי שימשוך למעלה אל הבית.' },
        play: [am, notes([69, 71, 72, 74, 76, 77, 80, 81], 0.35)],
        show: { text: { en: 'G♯ → A', he: 'סול דיאז → לה' } },
      },
      {
        say: { en: 'Some melodies start before the first full bar. That pickup, or anacrusis, leads into the strong beat. Here one note leads in.', he: 'יש מנגינות שמתחילות לפני התיבה המלאה הראשונה. זו אנקרוזה: היא מובילה אל הפעמה החזקה. כאן צליל אחד מוביל פנימה.' },
        play: [tune(A_PHRASE, A_BEATS)],
        show: { notes: A_PHRASE, durs: A_BEATS, key: 'C', text: { en: 'pickup, then beat 1', he: 'אנקרוזה, ואז פעמה 1' } },
      },
      {
        say: { en: 'A dot adds half of a note again. A dotted eighth and a sixteenth share one beat: long, then very short.', he: 'נקודה מוסיפה לתו עוד חצי מערכו. שמינית מנוקדת ושש־עשרית חולקות פעמה אחת: ארוך, ואז קצר מאוד.' },
        play: [tune([69, 71, 72], [0.75, 0.25, 1], 60)],
        show: { notes: [69, 71, 72], durs: [0.75, 0.25, 1], key: 'C', text: { en: 'long–short', he: 'ארוך־קצר' } },
      },
      {
        say: { en: 'Before you play, tap the rhythm while you sing it. Then find the first note, and play the whole line in the same pulse.', he: 'לפני שמנגנים, תופפו את הקצב ושירו אותו. אחר כך מצאו את הצליל הראשון, ונגנו את כל הקו באותה פעמה.' },
        play: [tune(G_PHRASE, G_BEATS, 70)],
        show: { notes: G_PHRASE, durs: G_BEATS, key: 'Bb' },
      },
    ],
    more: [
      {
        say: { en: 'The first example is the Minuet in A minor from the notebook of Anna Magdalena Bach. The pickup is the fifth of the key, and it jumps up to home on beat 1.', he: 'הדוגמה הראשונה היא המינואט בלה מינור מהמחברת של אנה מגדלנה באך. האנקרוזה היא הצליל החמישי בסולם, והיא קופצת למעלה אל הבית על פעמה 1.' },
        play: [am, tune(A_PHRASE, A_BEATS)],
        show: { notes: A_PHRASE, durs: A_BEATS, key: 'C' },
      },
      {
        say: { en: 'To hear a pickup, count the beats while the key sounds. If the melody enters before your 1, the first note is light and the next one lands.', he: 'כדי לשמוע אנקרוזה, ספרו את הפעמות כשהאקורדים של הסולם מתנגנים. אם המנגינה נכנסת לפני ה־1 שלכם, הצליל הראשון קל והבא אחריו נוחת.' },
      },
      {
        say: { en: 'Not every tune has one. The Polonaise in G minor from the same notebook starts right on beat 1, with the long-short figure.', he: 'לא בכל מנגינה יש אנקרוזה. הפולונז בסול מינור מאותה מחברת מתחיל ישר על פעמה 1, עם התבנית ארוך־קצר.' },
        play: [tune(G_PHRASE, G_BEATS, 70)],
        show: { notes: G_PHRASE, durs: G_BEATS, key: 'Bb' },
      },
      {
        say: { en: 'A common mistake is to even out the dotted pair into two equal eighths. Keep the short note late and close to the next beat.', he: 'טעות נפוצה היא ליישר את הזוג המנוקד לשתי שמיניות שוות. השאירו את הצליל הקצר מאוחר וצמוד לפעמה הבאה.' },
        play: [tune([69, 71, 72], [0.5, 0.5, 1], 60), rest(0.6), tune([69, 71, 72], [0.75, 0.25, 1], 60)],
        show: { text: { en: 'even · dotted', he: 'שווה · מנוקד' } },
      },
      {
        say: { en: 'The notes above the fifth can change in minor: the sixth and seventh may be raised on the way up and lowered on the way down.', he: 'במינור, הצלילים שמעל לצליל החמישי יכולים להשתנות: השישי והשביעי מוגבהים לפעמים בעלייה ונמוכים בירידה.' },
        play: [notes([76, 78, 80, 81, 79, 77, 76], 0.4)],
        show: { text: { en: 'up: F♯ G♯ · down: G F', he: 'עולה: פה דיאז, סול דיאז · יורד: סול, פה' } },
      },
      {
        say: { en: 'To keep: home first, then whether there is a pickup, then the rhythm, and only then every note.', he: 'מה לזכור: קודם הבית, אחר כך אם יש אנקרוזה, אחר כך הקצב, ורק אז כל צליל.' },
      },
    ],
  },
  {
    id: 'melody-sixth-chromatic',
    area: 'ear',
    emoji: '𝄞',
    title: { en: 'A sixth and chromatic notes', he: 'סקסטה ותווים כרומטיים' },
    takeaway: { en: 'In a longer melody, mark the wide leap of a minor sixth, and hear a chromatic note as a half step that belongs to its neighbor.', he: 'במנגינה ארוכה יותר, מסמנים את הקפיצה הרחבה של סקסטה קטנה, ושומעים צליל כרומטי כחצי טון ששייך לשכן שלו.' },
    source: SOURCE,
    steps: [
      {
        say: { en: 'These melodies are longer, and two things stand out: a wide leap, and notes from outside the key.', he: 'המנגינות כאן ארוכות יותר, ושני דברים בולטים בהן: קפיצה רחבה, וצלילים מחוץ לסולם.' },
        play: [am, tune(B_PHRASE, B_BEATS, 90)],
        show: { text: { en: 'A ↗ F, and half steps', he: 'לה ↗ פה, וחצאי טונים' } },
      },
      {
        say: { en: 'A minor sixth is eight half steps. Here it rises from A to F, then F settles down to E.', he: 'סקסטה קטנה היא שמונה חצאי טונים. כאן היא עולה מלה לפה, ואז פה יורד ונרגע על מי.' },
        play: [notes([69, 77], 0.9), rest(), notes([69, 77, 76], 0.7)],
        show: { notes: [69, 77, 76], key: 'C', text: { en: 'A ↗ F → E', he: 'לה ↗ פה → מי' } },
      },
      {
        say: { en: 'To check the leap, sing up to the fifth and then one half step more. That is the minor sixth.', he: 'כדי לבדוק את הקפיצה, שירו עד לקווינטה ואז עוד חצי טון אחד. זו הסקסטה הקטנה.' },
        play: [notes([69, 76, 77], 0.8), rest(), notes([69, 77], 0.8)],
        show: { notes: [69, 76, 77], key: 'C', text: { en: '5th + half step', he: 'קווינטה + חצי טון' } },
      },
      {
        say: { en: 'A chromatic neighbor steps a half step away and comes straight back. Here E dips to D sharp and returns.', he: 'שכן כרומטי זז חצי טון וחוזר מיד. כאן מי יורד לרה דיאז וחוזר.' },
        play: [notes([76, 75, 76], 0.6)],
        show: { text: { en: 'E – D♯ – E', he: 'מי – רה דיאז – מי' } },
      },
      {
        say: { en: 'Chromatic notes can also walk in half steps. Learn the melody in two halves, and name the leap and each half step.', he: 'צלילים כרומטיים יכולים גם ללכת בחצאי טונים. למדו את המנגינה בשני חצאים, וזהו את הקפיצה ואת כל חצי טון.' },
        play: [tune([79, 78, 77, 76], [1, 2, 2, 2], 100)],
        show: { notes: [79, 78, 77, 76], key: 'C', text: { en: 'G – F♯ – F – E', he: 'סול – פה דיאז – פה – מי' } },
      },
    ],
    more: [
      {
        say: { en: 'The phrase with the leap is the second phrase of the Minuet in A minor from the notebook of Anna Magdalena Bach. It ends by stepping down from D to C sharp.', he: 'המשפט עם הקפיצה הוא המשפט השני של המינואט בלה מינור מהמחברת של אנה מגדלנה באך. הוא מסתיים בצעד מרה למטה אל דו דיאז.' },
        play: [tune(B_PHRASE, B_BEATS, 90)],
        show: { text: { en: 'A ↗ F, and half steps', he: 'לה ↗ פה, וחצאי טונים' } },
      },
      {
        say: { en: 'Do not guess the size of a leap from how far the hand wants to go. Hold the low note in your ear, hear the high one against it, and then move.', he: 'אל תנחשו את גודל הקפיצה לפי התנועה שהיד רוצה לעשות. החזיקו באוזן את הצליל הנמוך, שמעו מולו את הגבוה, ורק אז זוזו.' },
      },
      {
        say: { en: 'A major sixth is one half step wider, nine in all. Compare them: the minor one sounds darker.', he: 'סקסטה גדולה רחבה בחצי טון, תשעה בסך הכול. השוו ביניהן: הקטנה נשמעת כהה יותר.' },
        play: [notes([69, 77], 0.9), rest(0.6), notes([69, 78], 0.9)],
        show: { notes: [69, 77, 78], key: 'C', text: { en: 'minor · major', he: 'קטנה · גדולה' } },
      },
      {
        say: { en: 'The royal theme that opens the Musical Offering by Bach has a long chromatic descent. Each step is one key on the piano, black or white.', he: 'בנושא המלכותי שפותח את המנחה המוזיקלית של באך יש ירידה כרומטית ארוכה. כל צעד הוא קליד אחד בפסנתר, שחור או לבן.' },
        play: [tune([79, 78, 77, 76], [1, 2, 2, 2], 100)],
        show: { notes: [79, 78, 77, 76], key: 'C' },
      },
      {
        say: { en: 'A common mistake is to replace a chromatic note with the note of the key next to it. If a step sounds unusually close, it is probably a half step.', he: 'טעות נפוצה היא להחליף צליל כרומטי בצליל הסמוך ששייך לסולם. אם צעד נשמע קרוב במיוחד, כנראה זה חצי טון.' },
        play: [notes([76, 74, 76], 0.6), rest(0.6), notes([76, 75, 76], 0.6)],
        show: { text: { en: 'whole step · half step', he: 'טון · חצי טון' } },
      },
      {
        say: { en: 'To keep: split the melody into phrases, find the widest leap, then listen for half steps before you play.', he: 'מה לזכור: לחלק את המנגינה למשפטים, למצוא את הקפיצה הרחבה ביותר, ואז להקשיב לחצאי טונים לפני שמנגנים.' },
      },
    ],
  },
];
