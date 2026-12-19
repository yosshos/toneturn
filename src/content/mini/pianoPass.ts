// Mini-lessons — see ../miniTypes.ts for the format and ./example.ts for the voice.
// SPEC-LESSONS-PASS waves W1 and W2, PIANO rows (owner 2026-12-18): the lessons for piano levels that had none, each tied to
// the levels it teaches in teaches.ts (a concept row in theoryConcepts.ts, one lesson per concept).
//  W1  first-hands-together (k-first-2, k-first-6), first-positions (k-first-5), hand-balance (k-indep-7, k-indep-12),
//      blues-scale (scales-29).
//  W2  two-voices-one-hand (k-indep-3, k-indep-10), read-position-shifts (k-read-3), read-melody-held (k-read-4),
//      tie (k-rhythm-8), pop-accompaniment (k-first-11), charleston-shells (k-sharm-66), sus-chords (k-sharm-73),
//      shell-extensions (k-sharm-74).
//  W3  ostinato (k-indep-4), hands-three-two (k-indep-5), touch-per-hand (k-indep-6, k-indep-11), read-moving-bass
//      (k-read-5), read-minor-keys (k-read-7), read-lh-chords (k-read-8), six-nine-chords (k-sharm-67, k-sharm-75),
//      sharp-eleven (k-sharm-77).
//  W4  first-piece (k-first-9), read-double-notes (k-read-9), quick-study (k-read-10, k-read-15), read-four-voices (k-read-11),
//      read-changing-metres (k-read-13), read-lead-hits (k-read-14), modal-comping (k-reharm-5), solo-bass-roles (k-reharm-7),
//      rit-a-tempo (k-rhythm-14), duplets-cut-time (k-rhythm-15), drop-two-four (k-sharm-35), filled-octaves (k-sharm-68).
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

/** Slurs and dots as the notes sound: a joined run (each note holds to the next), a dotted run (each note short). */
const SLUR_RUN: NoteEvent[] = [60, 62, 64, 65, 67].map((m, k) => nt(m, k * 0.4, 0.42));
const DOT_RUN: NoteEvent[] = [60, 62, 64, 65, 67].map((m, k) => nt(m, k * 0.4, 0.1));
const PAIRS: NoteEvent[] = [60, 62, 64, 65, 67, 69, 71, 72].map((m, k) => nt(m, k * 0.3 + (k >> 1) * 0.12, k % 2 ? 0.2 : 0.32));
const TWO_TWO: NoteEvent[] = [60, 62, 64, 65, 67, 69, 71, 72].map((m, k) => nt(m, k * 0.3, k % 4 < 2 ? 0.32 : 0.1));

/** ii–V–I in C as left-hand shells: Dm7 (1-3-7), G7 (1-7-3, the 3rd a tenth above the root), Cmaj7 (1-3-7). */
const DM7_SHELL = [50, 53, 60];
const G7_SHELL = [43, 53, 59];
const CMAJ7_SHELL = [48, 52, 59];
/** A shell on the Charleston: beat 1 and the "and" of 2 of a 4/4 bar at 100 bpm; `bar` is the bar index. */
const BEAT = 0.6;
const charleston = (shell: number[], bar: number): NoteEvent[] =>
  [0, 1.5].flatMap((b) => shell.map((m) => nt(m, (bar * 4 + b) * BEAT, BEAT * 0.45, 0.62)));

// ---- W3 examples (scales, chords, voicings and rhythm cells written as notes; the levels' own figures)
/** The k-indep-4 ostinato in C: 1-5-8-5 in the left hand. */
const OST_158 = [48, 55, 60, 55];
/** Two bars: the ostinato in eighths under the C scale's first notes in half notes. */
const OST_UNDER: NoteEvent[] = [
  ...Array.from({ length: 16 }, (_, k) => nt(OST_158[k % 4], k * 0.28, 0.28, 0.45)),
  ...[60, 62, 64, 65].map((m, k) => nt(m + 12, k * 1.12, 1.1, 0.62)),
];
/** The syncopated bass of k-indep-4: a dotted quarter on the root, an eighth on the fifth, a half note on the octave. */
const SYNC_BASS: NoteEvent[] = [nt(48, 0, 0.84), nt(55, 0.84, 0.28), nt(60, 1.12, 1.12)];
/** C D E F G F E D, the k-indep-5 scale line, in semitones. */
const C_LINE = [0, 2, 4, 5, 7, 5, 4, 2];
/** `r` even notes a beat in the right hand against `l` in the left (0 = that hand rests), on the scale line. */
const poly = (r: number, l: number, beats: number, beat = 1, end = true): NoteEvent[] => {
  const out: NoteEvent[] = [];
  for (let b = 0; b < beats; b++) {
    for (let k = 0; k < r; k++) out.push(nt(60 + C_LINE[(b * r + k) % 8], (b + k / r) * beat, (beat / r) * 0.9, 0.58));
    for (let k = 0; k < l; k++) out.push(nt(48 + C_LINE[(b * l + k) % 8], (b + k / l) * beat, (beat / l) * 0.9, 0.5));
  }
  if (end) out.push(nt(60, beats * beat, 0.5), nt(48, beats * beat, 0.5));
  return out;
};
const POLY_32 = poly(3, 2, 3);
const POLY_23 = poly(2, 3, 3);
const POLY_43 = poly(4, 3, 3);
const POLY_R3 = poly(3, 0, 2, 0.8, false);
const POLY_L2 = poly(0, 2, 2, 0.8, false);
/** Staccato: the C position, each note short. */
const STACC_RH: NoteEvent[] = RH_C.map((m, k) => nt(m, k * 0.3, 0.1));
/** k-indep-6: right hand legato up and down, left hand staccato in contrary motion, in eighths. */
const TOUCH_RL: NoteEvent[] = C_LINE.flatMap((d, k) => [nt(60 + d, k * 0.3, 0.3, 0.55), nt(55 - d, k * 0.3, 0.1, 0.55)]);
/** k-read-5's bass: root, fifth, third, fifth of I, IV and V in C. */
const BASS_C = [48, 55, 52, 55];
const BASS_F = [41, 48, 45, 48];
const BASS_G = [43, 50, 47, 50];
/** Two bars: the bass in quarter notes, a chord tone held above each bar. */
const MEL_OVER_BASS: NoteEvent[] = [...[...BASS_C, ...BASS_G].map((m, k) => nt(m, k * 0.6, 0.55, 0.5)), nt(64, 0, 2.4, 0.62), nt(62, 2.4, 2.4, 0.62)];
/** The natural minor scale on A. */
const A_MINOR_UP = [57, 59, 60, 62, 64, 65, 67, 69];
/** k-read-8's left-hand chords: root-position triads of I, IV and V below middle C. */
const LH_CHORD_C = [48, 52, 55];
const LH_CHORD_F = [41, 45, 48];
const LH_CHORD_G = [43, 47, 50];
/** Two bars of half-note chords (C C, then G G) under chord tones of each (E G, then D B), then C. */
const MEL_OVER_CHORDS: NoteEvent[] = [
  ...[LH_CHORD_C, LH_CHORD_C, LH_CHORD_G, LH_CHORD_G].flatMap((c, k) => c.map((m) => nt(m, k * 1.0, 0.95, 0.45))),
  ...[64, 67, 74, 71].map((m, k) => nt(m, k * 1.0, 0.95, 0.62)),
  ...[...LH_CHORD_C, 72].map((m) => nt(m, 4.0, 1.0, 0.55)),
];
/** C6/9 and its two grips: 1-3-6-9 (left hand) and 3-6-9-5 over the root (each note a 4th above the last). */
const C69 = [48, 52, 55, 57, 62];
const GRIP_1369 = [48, 52, 57, 62];
const GRIP_3695 = [48, 64, 69, 74, 79];
/** C Lydian, Cmaj7♯11 (root, then 3-7-♯11) and D♭7♯11 (root, then 3-♭7-♯11). */
const LYDIAN_C = [60, 62, 64, 66, 67, 69, 71, 72];
const CMAJ7S11 = [48, 64, 71, 78];
const DB7S11 = [49, 65, 71, 79];

// ---- W4 examples (scales, chords, voicings and rhythm cells written as notes; the levels' own figures)
/** Four voices of C major (bass, tenor, alto, soprano) and of G major after it, each voice moving as little as it can. */
const FOUR_C = [48, 55, 64, 72];
const FOUR_G = [43, 55, 62, 71];
/** A bar of `beats` quarter notes at `bar` bars in: beat 1 low and strong, the others lighter. */
const metreBar = (beats: number, bar0: number): NoteEvent[] =>
  Array.from({ length: beats }, (_, k) => nt(k === 0 ? 48 : 60, (bar0 + k) * 0.5, 0.4, k === 0 ? 0.8 : 0.5));
/** 4/4, 3/4, 2/4 in turn (the pulse stays the same, the bar changes length). */
const CHANGING: NoteEvent[] = [...metreBar(4, 0), ...metreBar(3, 4), ...metreBar(2, 7), ...metreBar(4, 9)];
/** The sixteenths of k-rhythm-14: four to the beat, each beat a little longer through the rit., then back a tempo. */
const RIT_STEPS = [0.15, 0.15, 0.15, 0.15, 0.17, 0.2, 0.23, 0.23, 0.15, 0.15];
const RIT_LINE: NoteEvent[] = (() => {
  const out: NoteEvent[] = [];
  let at = 0;
  RIT_STEPS.forEach((len, b) => {
    for (let k = 0; k < 4; k++) {
      out.push(nt(60 + [0, 2, 4, 5][k], at, len * 0.9, b % 4 === 0 && k === 0 ? 0.75 : 0.55));
      at += len;
    }
  });
  return out;
})();
/** One 6/8 half-bar of three eighths (0.2 s each): straight, then as a duplet (two notes in the same time). */
const THREE_EIGHTHS: NoteEvent[] = [0, 1, 2].map((k) => nt(60 + k * 2, k * 0.2, 0.18));
const DUPLET: NoteEvent[] = [0, 1].map((k) => nt(60 + k * 4, k * 0.3, 0.27));
/** One 2/4 beat as two eighths, then as a triplet (three notes in the same time). */
const TWO_EIGHTHS: NoteEvent[] = [0, 1].map((k) => nt(60 + k * 2, k * 0.25, 0.22));
const TRIPLET: NoteEvent[] = [0, 1, 2].map((k) => nt(60 + k * 2, (k * 0.5) / 3, 0.15));
/** Bars of 4 and 3, 3 and 2, 4 and 2 quarter notes (the same pulse). */
const M43: NoteEvent[] = [...metreBar(4, 0), ...metreBar(3, 4)];
const M32: NoteEvent[] = [...metreBar(3, 0), ...metreBar(2, 3)];
const M42: NoteEvent[] = [...metreBar(4, 0), ...metreBar(2, 4)];
/** One bar of 3/4 (three quarters) and one of 6/8 (two groups of three eighths). */
const QS_34: NoteEvent[] = metreBar(3, 0);
const QS_68: NoteEvent[] = Array.from({ length: 6 }, (_, k) => nt(k % 3 === 0 ? 48 : 60, k * 0.25, 0.22, k % 3 === 0 ? 0.8 : 0.5));
/** A dotted quarter and an eighth, one rhythm cell. */
const CELL_DOTTED: NoteEvent[] = [nt(60, 0, 0.84), nt(62, 0.84, 0.28)];
/** Alto E held two seconds while the soprano passes C B A G above it. */
const HELD_ALTO: NoteEvent[] = [nt(64, 0, 2, 0.5), ...[72, 71, 69, 67].map((m, k) => nt(m, k * 0.5, 0.45, 0.62))];
/** Pieces of the rit. line: the slowing (beats 0-5) and the return (beats 6-9); and an accelerando. */
const RIT_SLOW: NoteEvent[] = RIT_LINE.slice(0, 24);
const RIT_BACK: NoteEvent[] = RIT_LINE.slice(24).map((e) => ({ ...e, start: e.start - RIT_LINE[24].start }));
const ACCEL: NoteEvent[] = (() => {
  const out: NoteEvent[] = [];
  let at = 0;
  [0.24, 0.2, 0.17, 0.14, 0.12].forEach((len) => {
    for (let k = 0; k < 4; k++) {
      out.push(nt(60 + [0, 2, 4, 5][k], at, len * 0.9, 0.55));
      at += len;
    }
  });
  return out;
})();
/** Three eighths in the left hand against a duplet in the right (6/8, one beat). */
const DUPLET_VS: NoteEvent[] = [...[0, 1, 2].map((k) => nt(48, k * 0.2, 0.18, 0.5)), ...DUPLET];
/** 2/2: two half-note beats in one bar. */
const HALF2: NoteEvent[] = [nt(48, 0, 0.95, 0.8), nt(55, 1, 0.95, 0.55)];
/** Cmaj7 close position (C E G B) and in drop 2 and 4: the 2nd voice from the top (G) and the lowest (C) an octave lower. */
const CMAJ7_CLOSE = [60, 64, 67, 71];
const CMAJ7_D24 = [48, 55, 64, 71];
/** Walking, tenths and a two-feel under Dm7 (D F A C), one bar each. */
const WALK_DM7: NoteEvent[] = [50, 53, 57, 54].map((m, k) => nt(m, k * 0.5, 0.45, 0.6));
const TENTHS_DM7: NoteEvent[] = [0, 1].flatMap((k) => [nt(38, k * 1.0, 0.95, 0.6), nt(53, k * 1.0, 0.95, 0.6)]);
const TWOFEEL_DM7: NoteEvent[] = [nt(38, 0, 0.95, 0.6), ...[53, 57, 60].map((m) => nt(m, 0.5, 0.45, 0.5)), nt(45, 1, 0.95, 0.6), ...[53, 57, 60].map((m) => nt(m, 1.5, 0.45, 0.5))];
/** D dorian, the pedal D and A, and two quartal stacks from the mode: D G C and E A D. */
const D_DORIAN = [62, 64, 65, 67, 69, 71, 72, 74];
const PEDAL_D = [38, 45];
const QUARTAL_D = [62, 67, 72];
const QUARTAL_E = [64, 69, 74];
/** The ii–V–I of the filled-octave lesson: a rootless left hand (three or four notes) and the right-hand octave with one chord tone inside. */
const FILL_DM7 = { lh: [48, 50, 53, 57], rh: [65, 72, 77] };
const FILL_G7 = { lh: [47, 50, 53, 57], rh: [62, 71, 74] };
const FILL_CMAJ7 = { lh: [47, 50, 52, 55], rh: [64, 71, 76] };
/** The Charleston on a shell, bar 0 (the rhythm of a written hit on 1 and the "and" of 2). */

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
  // ---------------------------------------------------------------- W3
  {
    id: 'ostinato',
    area: 'play',
    emoji: '',
    title: { en: 'An ostinato under a melody', he: 'אוסטינטו מתחת למנגינה' },
    takeaway: { en: 'An ostinato is a short figure repeated without change. Make it run by itself in the left hand, then add the right-hand line on top.', he: 'אוסטינטו הוא דמות קצרה שחוזרת בלי שינוי. נותנים לה לרוץ לבד ביד שמאל, ואז מוסיפים מעליה את הקו של יד ימין.' },
    source: { class: 'I', ref: 'standard piano method books: left-hand ostinato and accompaniment figures under a melody' },
    steps: [
      { say: { en: 'An ostinato is a short figure repeated over and over. Here the left hand plays C, G, C, G in eighth notes: the root, the fifth, the octave and the fifth again.', he: 'אוסטינטו הוא דמות קצרה שחוזרת שוב ושוב. כאן יד שמאל מנגנת דו, סול, דו, סול בשמיניות: השורש, הקווינטה, האוקטבה ושוב הקווינטה.' }, play: [notes(OST_158, 0.28), notes(OST_158, 0.28)], show: { notes: OST_158, clef: 'bass' } },
      { say: { en: 'The figure has to run by itself before the melody comes in. Play it alone until it is even and quiet, and you could talk over it.', he: 'הדמות צריכה לרוץ לבד לפני שהמנגינה נכנסת. מנגנים אותה לבד עד שהיא אחידה ושקטה, ואפשר לדבר מעליה.' }, play: [notes([...OST_158, ...OST_158], 0.28)] },
      { say: { en: 'Then the right hand plays a line on top. Now the hands keep different rhythms: the left hand in steady eighths, the right hand in longer notes.', he: 'ואז יד ימין מנגנת קו מעליה. עכשיו לכל יד קצב משלה: יד שמאל בשמיניות קבועות, יד ימין בצלילים ארוכים יותר.' }, play: [ev(OST_UNDER, 4.6)] },
      { say: { en: 'A three-note figure in eighths, the root, the fifth and the tenth, does not fill four beats evenly. Its first note falls in a different place in each bar, so count the bar, not the figure.', he: 'דמות של שלושה צלילים בשמיניות, השורש, הקווינטה והדצימה, לא ממלאת ארבע פעמות באופן שווה. הצליל הראשון שלה נופל במקום אחר בכל תיבה, ולכן סופרים את התיבה ולא את הדמות.' }, play: [notes([48, 55, 64, 48, 55, 64, 48, 55], 0.28)], show: { notes: [48, 55, 64], clef: 'bass' } },
      { say: { en: 'Play it: the left hand alone first, then add the right hand. The app listens for the right notes in both hands and for their timing.', he: 'נגנו: קודם יד שמאל לבד, ואז מוסיפים את יד ימין. האפליקציה מקשיבה לצלילים הנכונים בשתי הידיים ולתזמון שלהם.' } },
    ],
    more: [
      { say: { en: 'Keep the left hand softer than the right. The ostinato is the floor; the melody stands on it.', he: 'שומרים על יד שמאל רכה מיד ימין. האוסטינטו הוא הרצפה; המנגינה עומדת עליה.' }, play: [ev(OST_UNDER, 4.6)] },
      { say: { en: 'The third figure in the exercise is a syncopated bass: a dotted quarter on the root, an eighth on the fifth, then a half note on the octave.', he: 'הדמות השלישית בתרגיל היא בס מסונקופ: רבע עם נקודה על השורש, שמינית על הקווינטה, ואז חצי על האוקטבה.' }, play: [ev(SYNC_BASS, 2.4)], show: { rhythm: 'q.eh' } },
      { say: { en: 'Practise one bar on a loop. When it runs without thought, add the right hand note by note, at a tempo where nothing breaks.', he: 'מתרגלים תיבה אחת בלולאה. כשהיא רצה בלי מחשבה, מוסיפים את יד ימין צליל אחר צליל, בטמפו שבו שום דבר לא נשבר.' } },
      { say: { en: 'A common slip: the left hand copies the right hand’s rhythm and stops where the melody holds a long note. The ostinato never waits: keep it going through the long notes and the rests.', he: 'טעות נפוצה: יד שמאל מעתיקה את הקצב של יד ימין ונעצרת כשהמנגינה מחזיקה צליל ארוך. האוסטינטו אף פעם לא מחכה: ממשיכים אותו דרך הצלילים הארוכים ודרך ההפסקות.' } },
      { say: { en: 'Repeated left-hand figures are everywhere at the piano: the broken-chord Alberti bass in classical music, the repeated bass lines of boogie-woogie, and the vamp under a pop song.', he: 'דמויות חוזרות ביד שמאל נמצאות בכל מקום בפסנתר: בס אלברטי של אקורד שבור במוזיקה הקלאסית, קווי הבס החוזרים של בוגי־ווגי, והוואמפ מתחת לשיר פופ.' }, play: [notes([48, 55, 52, 55, 48, 55, 52, 55], 0.25)] },
      { say: { en: 'Recap: a short figure repeated, the left hand alone first, softer than the melody, counted by the bar, and it never waits.', he: 'לסיכום: דמות קצרה שחוזרת, קודם יד שמאל לבד, רכה מהמנגינה, סופרים לפי התיבה, והיא אף פעם לא מחכה.' } },
    ],
  },
  {
    id: 'hands-three-two',
    area: 'play',
    emoji: '',
    title: { en: 'Three against two between the hands', he: 'שלוש נגד שתיים בין הידיים' },
    takeaway: { en: 'In one beat one hand plays three even notes and the other two. They meet on the beat; in between the order is right, left, right. Four against three works the same way.', he: 'בפעמה אחת יד אחת מנגנת שלושה צלילים שווים והשנייה שניים. הן נפגשות על הפעמה; ביניהן הסדר הוא ימין, שמאל, ימין. ארבע נגד שלוש עובד באותה דרך.' },
    source: { class: 'T', ref: 'standard rhythm texts: polyrhythm, 3 against 2 and 4 against 3 by the common subdivision' },
    steps: [
      { say: { en: 'Three against two: in the time of one beat, one hand plays three even notes and the other plays two. Both hands start together on the beat.', he: 'שלוש נגד שתיים: בזמן של פעמה אחת, יד אחת מנגנת שלושה צלילים שווים והשנייה שניים. שתי הידיים מתחילות יחד על הפעמה.' }, play: [ev(POLY_32, 3.6)], show: { text: { en: '3 : 2', he: `${i('3')} נגד ${i('2')}` } } },
      { say: { en: 'Between the beats the notes alternate: together, then right, then left, then right. The phrase nice cup of tea fits it, one word for each note.', he: 'בין הפעמות הצלילים מתחלפים: יחד, ואז ימין, ואז שמאל, ואז ימין. משפט קצר בארבע הברות, הברה לכל צליל, עוזר להרגיש את זה.' }, play: [ev(POLY_32, 3.6)] },
      { say: { en: 'Each hand stays even on its own. Do not let the two-note hand lean toward the three, or the three crowd toward the two.', he: 'כל יד נשארת אחידה בפני עצמה. לא נותנים ליד של השניים להימשך אל השלושה, ולא לשלושה להידחק אל השניים.' }, play: [ev(POLY_R3, 1.7), rest(0.3), ev(POLY_L2, 1.7)] },
      { say: { en: 'Four against three is the same idea, busier: four notes in one hand against three in the other, meeting only on the beat.', he: 'ארבע נגד שלוש הוא אותו רעיון, צפוף יותר: ארבעה צלילים ביד אחת נגד שלושה בשנייה, והן נפגשות רק על הפעמה.' }, play: [ev(POLY_43, 3.6)], show: { text: { en: '4 : 3', he: `${i('4')} נגד ${i('3')}` } } },
      { say: { en: 'Play it: slow, each hand alone, then together. The app checks that each hand stays even and that the hands meet on the beat.', he: 'נגנו: לאט, כל יד לחוד, ואז יחד. האפליקציה בודקת שכל יד נשארת אחידה ושהידיים נפגשות על הפעמה.' } },
    ],
    more: [
      { say: { en: 'Why it works: split the beat into six. Three notes fall on parts 1, 3 and 5; two notes on parts 1 and 4. Together they make the pattern together, right, left, right.', he: 'למה זה עובד: מחלקים את הפעמה לשש. שלושה צלילים נופלים על חלקים 1, 3 ו־5; שניים על חלקים 1 ו־4. יחד הם יוצרים את הסדר יחד, ימין, שמאל, ימין.' }, show: { text: { en: '1 2 3 4 5 6', he: `${i('1')} ${i('2')} ${i('3')} ${i('4')} ${i('5')} ${i('6')}` } } },
      { say: { en: 'The exercise also turns it round: two in the right hand, three in the left. The order between the beats becomes left, right, left.', he: 'התרגיל גם הופך את זה: שניים ביד ימין, שלושה ביד שמאל. הסדר בין הפעמות הופך לשמאל, ימין, שמאל.' }, play: [ev(POLY_23, 3.6)] },
      { say: { en: 'Tap it on a table before you play it: both hands on the beat, then the order between. When the taps are even, move to the keys.', he: 'מתופפים את זה על השולחן לפני שמנגנים: שתי הידיים על הפעמה, ואז הסדר שביניהן. כשההקשות אחידות, עוברים לקלידים.' } },
      { say: { en: 'For four against three, split the beat into twelve. Four notes fall on 1, 4, 7 and 10; three on 1, 5 and 9. Pass the golden butter is the usual phrase for it.', he: 'לארבע נגד שלוש מחלקים את הפעמה לשתים־עשרה. ארבעה צלילים נופלים על 1, 4, 7 ו־10; שלושה על 1, 5 ו־9. גם כאן משפט קצר, הברה לכל צליל, עוזר.' }, play: [ev(POLY_43, 3.6)] },
      { say: { en: 'A common mistake is to play the pattern but lose the evenness: the three becomes long, short, short. Listen to each hand alone inside the pattern.', he: 'טעות נפוצה היא לנגן את הסדר אבל לאבד את האחידות: השלושה הופכים לארוך, קצר, קצר. מקשיבים לכל יד לבד בתוך הסדר.' } },
      { say: { en: 'Recap: three against two meet on the beat; between, right, left, right; each hand even; four against three by twelve parts.', he: 'לסיכום: שלוש נגד שתיים נפגשים על הפעמה; ביניהם ימין, שמאל, ימין; כל יד אחידה; ארבע נגד שלוש לפי שתים־עשרה חלקים.' } },
    ],
  },
  {
    id: 'touch-per-hand',
    area: 'play',
    emoji: '',
    title: { en: 'Legato in one hand, staccato in the other', he: 'לגאטו ביד אחת, סטקטו בשנייה' },
    takeaway: { en: 'Each hand keeps its own touch: one joins the notes, the other separates them. Staccato is a quick release, not a harder attack.', he: 'לכל יד מגע משלה: אחת מחברת את הצלילים, השנייה מפרידה ביניהם. סטקטו הוא שחרור מהיר, לא הקשה חזקה יותר.' },
    source: { class: 'I', ref: 'standard piano technique texts: legato and staccato touch, hand independence' },
    steps: [
      { say: { en: 'Legato joins the notes: each key comes up as the next goes down, with no gap. Staccato makes them short and separate.', he: 'לגאטו מחבר את הצלילים: כל קליד עולה כשהבא יורד, בלי רווח. סטקטו הופך אותם לקצרים ונפרדים.' }, play: [notes(RH_C, 0.3), rest(0.3), ev(STACC_RH, 1.6)] },
      { say: { en: 'Here each hand has its own touch: the right hand legato, the left hand staccato, then the other way round. Both play eighth notes in contrary motion.', he: 'כאן לכל יד מגע משלה: יד ימין לגאטו, יד שמאל סטקטו, ואז להפך. שתיהן מנגנות שמיניות בתנועה נגדית.' }, play: [ev(TOUCH_RL, 2.6)] },
      { say: { en: 'Staccato comes from a quick release, not a hard attack. Let the key come up at once, and keep the staccato hand as loud as the legato hand.', he: 'סטקטו בא משחרור מהיר, לא מהקשה חזקה. נותנים לקליד לעלות מיד, ושומרים על יד הסטקטו חזקה בדיוק כמו יד הלגאטו.' }, play: [ev(TOUCH_RL, 2.6)] },
      { say: { en: 'The usual slip: one hand copies the other. The staccato hand smears, or the legato hand turns short. Play each hand alone and listen to where every note ends.', he: 'הטעות הרגילה: יד אחת מעתיקה את השנייה. יד הסטקטו נמרחת, או שיד הלגאטו מתקצרת. מנגנים כל יד לחוד ומקשיבים איפה כל צליל נגמר.' } },
      { say: { en: 'Play it: slow first, then on the tempo ladder. A MIDI keyboard measures how long each key is held in each hand; the microphone hears less of it.', he: `נגנו: קודם לאט, ואז בסולם הטמפו. מקלדת ${i('MIDI')} מודדת כמה זמן כל קליד מוחזק בכל יד; המיקרופון שומע פחות מזה.` } },
    ],
    more: [
      { say: { en: 'Legato is a hand-over: the finger that plays the next note goes down at the moment the last one comes up. Too early and the notes blur; too late and there is a gap.', he: 'לגאטו הוא מסירה: האצבע של הצליל הבא יורדת ברגע שהקודמת עולה. מוקדם מדי והצלילים נמרחים; מאוחר מדי ויש רווח.' }, play: [notes(RH_C, 0.35)] },
      { say: { en: 'Staccato on the piano is played from the fingers and wrist with the arm relaxed. Keep the fingers close to the keys so the next note is ready.', he: 'סטקטו בפסנתר מנוגן מהאצבעות ומשורש כף היד, כשהזרוע משוחררת. שומרים את האצבעות קרוב לקלידים כדי שהצליל הבא יהיה מוכן.' }, play: [ev(STACC_RH, 1.6)] },
      { say: { en: 'Start with the touch you find harder in the weaker hand. For most players that is staccato in the left hand under a legato right hand.', he: 'מתחילים עם המגע הקשה יותר ביד החלשה. אצל רוב הנגנים זה סטקטו ביד שמאל מתחת ליד ימין בלגאטו.' } },
      { say: { en: 'The harmonic minor level asks the same thing in minor keys, so the hands also meet the augmented second between the 6th and the 7th.', he: 'הרמה של מינור הרמוני מבקשת את אותו הדבר בסולמות מינוריים, כך שהידיים פוגשות גם את הסקונדה המוגדלת בין הדרגה השישית לשביעית.' }, play: [notes([69, 71, 72, 74, 76, 77, 80, 81], 0.3)] },
      { say: { en: 'In real music this is a singing melody over a detached accompaniment, or a legato bass under short chords in the right hand.', he: 'במוזיקה אמיתית זו מנגינה שרה מעל ליווי מנותק, או בס בלגאטו מתחת לאקורדים קצרים ביד ימין.' } },
      { say: { en: 'Recap: legato joins, staccato separates; staccato is a quick release; each hand keeps its touch; listen to where the notes end.', he: 'לסיכום: לגאטו מחבר, סטקטו מפריד; סטקטו הוא שחרור מהיר; כל יד שומרת על המגע שלה; מקשיבים איפה הצלילים נגמרים.' } },
    ],
  },
  {
    id: 'read-moving-bass',
    area: 'play',
    emoji: '',
    title: { en: 'Reading a melody over a moving bass', he: 'קריאת מנגינה מעל בס נע' },
    takeaway: { en: 'The left hand reads a bass line in the bass clef, one note a beat, outlining the bar’s chord: root, fifth, third. Read the two staves together, beat by beat.', he: 'יד שמאל קוראת קו בס במפתח פה, צליל לכל פעמה, שמתאר את האקורד של התיבה: שורש, קווינטה, טרצה. קוראים את שני החמשירים יחד, פעמה אחר פעמה.' },
    source: { class: 'I', ref: 'standard piano sight-reading methods: grand staff reading, bass lines outlining I, IV and V' },
    steps: [
      { say: { en: 'Now both hands read. The right hand has the melody in the treble clef; the left hand has a bass line in the bass clef, one note on each beat.', he: 'עכשיו שתי הידיים קוראות. ליד ימין המנגינה במפתח סול; ליד שמאל קו בס במפתח פה, צליל על כל פעמה.' }, play: [notes(BASS_C, 0.45)], show: { notes: BASS_C, clef: 'bass' } },
      { say: { en: 'The bass outlines the chord of the bar: the root, then the fifth and the third. In C, a C bar reads C, G, E, G.', he: 'הבס מתאר את האקורד של התיבה: השורש, ואז הקווינטה והטרצה. בדו מז׳ור, תיבה של דו נקראת דו, סול, מי, סול.' }, play: [notes(BASS_C, 0.4), notes(BASS_F, 0.4), notes(BASS_G, 0.4)], show: { notes: [...BASS_C, ...BASS_F, ...BASS_G], clef: 'bass' } },
      { say: { en: 'Read the staves together, beat by beat: notes that line up on the page sound together.', he: 'קוראים את החמשירים יחד, פעמה אחר פעמה: צלילים שעומדים זה מעל זה בדף נשמעים יחד.' }, play: [ev(MEL_OVER_BASS, 5.0)] },
      { say: { en: 'Keep your eyes a little ahead of your hands. Read the bass by its shape, steps and leaps, up and down, more than by its note names.', he: 'העיניים קצת לפני הידיים. קוראים את הבס לפי הצורה שלו, צעדים וקפיצות, למעלה ולמטה, יותר מאשר לפי שמות הצלילים.' } },
      { say: { en: 'Play it: four bars, both hands. Keep the beat going after a slip. The app checks the notes and their timing in both hands.', he: 'נגנו: ארבע תיבות, שתי ידיים. ממשיכים בפעמה גם אחרי טעות. האפליקציה בודקת את הצלילים ואת התזמון שלהם בשתי הידיים.' } },
    ],
    more: [
      { say: { en: 'The bass clef is also called the F clef: its two dots sit around the F line, the F below middle C. Read from that note by steps.', he: 'מפתח פה נקרא כך כי שתי הנקודות שלו מקיפות את הקו של פה, הפה שמתחת לדו האמצעי. קוראים מהצליל הזה בצעדים.' }, play: [notes([53], 0.8)], show: { notes: [53], clef: 'bass' } },
      { say: { en: 'Only three chords come in these pieces: I, IV and V. In C those are C, F and G. Once you know the bass of each, you know half the page.', he: `ביצירות האלה מופיעים רק שלושה אקורדים: ${i('I')}, ${i('IV')} ו־${i('V')}. בדו מז׳ור אלה דו, פה וסול. מי שמכיר את הבס של כל אחד מכיר חצי מהדף.` }, play: [notes(BASS_C, 0.35), notes(BASS_F, 0.35), notes(BASS_G, 0.35)] },
      { say: { en: 'In 3/4 the bass plays root, fifth, third; in 6/8 it plays the root and the fifth on the two big beats. The last bar returns to the root of the key.', he: `במשקל ${i('3/4')} הבס מנגן שורש, קווינטה, טרצה; במשקל ${i('6/8')} הוא מנגן את השורש ואת הקווינטה על שתי הפעמות הגדולות. התיבה האחרונה חוזרת לשורש של הסולם.` }, play: [notes([48, 55, 52], 0.45)] },
      { say: { en: 'First read the bass alone through the four bars, then the melody alone, then both. A short look at each staff before you start, naming the chord of each bar, saves many stops.', he: 'קודם קוראים את הבס לבד לאורך ארבע התיבות, אחר כך את המנגינה לבד, ואז את שתיהן. מבט קצר בכל חמשיר לפני ההתחלה, עם שם האקורד של כל תיבה, חוסך הרבה עצירות.' } },
      { say: { en: 'Recap: bass clef, one bass note a beat, root, fifth and third of I, IV or V, read both staves beat by beat, and keep the beat going.', he: 'לסיכום: מפתח פה, צליל בס לכל פעמה, שורש, קווינטה וטרצה של האקורדים הראשי, הרביעי והחמישי, קוראים את שני החמשירים פעמה אחר פעמה, וממשיכים בפעמה.' } },
    ],
  },
  {
    id: 'read-minor-keys',
    area: 'play',
    emoji: '',
    title: { en: 'Reading in a minor key', he: 'קריאה בסולם מינורי' },
    takeaway: { en: 'A minor key shares its key signature with its relative major, a minor third higher. The raised 7th, written as an accidental, and the last bass note tell you it is minor.', he: 'סולם מינורי חולק את סימני ההיתק שלו עם המז׳ור המקביל, טרצה קטנה מעליו. הדרגה השביעית המוגבהת, שנכתבת כסימן מקרי, וצליל הבס האחרון מגלים שזה מינור.' },
    source: { class: 'T', ref: 'standard theory texts: relative keys, harmonic minor, accidentals within the bar' },
    steps: [
      { say: { en: 'A key signature belongs to two keys: a major key and its relative minor, a minor third lower. No sharps or flats means C major or A minor.', he: 'סימני היתק שייכים לשני סולמות: סולם מז׳ור והמינור המקביל לו, טרצה קטנה מתחתיו. בלי דיאזים ובלי במולים זה דו מז׳ור או לה מינור.' }, play: [notes(A_MINOR_UP, 0.3)], show: { notes: A_MINOR_UP } },
      { say: { en: 'In minor the 7th is often raised by an accidental: G sharp in A minor. It makes the dominant chord major, and that chord pulls home.', he: 'במינור הדרגה השביעית מוגבהת לעיתים קרובות בסימן מקרי: סול דיאז בלה מינור. היא הופכת את אקורד הדומיננטה למז׳ורי, והאקורד הזה מושך הביתה.' }, play: [chord([52, 56, 59], 0.9), chord([45, 57, 60, 64], 1.2)], show: { notes: [52, 56, 59], chord: true } },
      { say: { en: 'An accidental holds to the end of its bar. Read it once and keep it for the same note later in the bar; the bar line cancels it.', he: 'סימן מקרי תקף עד סוף התיבה שלו. קוראים אותו פעם אחת ושומרים עליו לאותו צליל בהמשך התיבה; קו התיבה מבטל אותו.' }, play: [notes([69, 68, 69, 71, 68, 69], 0.35)] },
      { say: { en: 'To tell major from minor, look at the end: a piece in A minor usually ends on A, over an A in the bass. The left hand here holds the bass note of each bar.', he: 'כדי להבחין בין מז׳ור למינור מסתכלים על הסוף: יצירה בלה מינור נגמרת בדרך כלל על לה, מעל לה בבס. יד שמאל כאן מחזיקה את צליל הבס של כל תיבה.' }, play: [chord([45, 57], 1.2)] },
      { say: { en: 'Play it: a short piece in a minor key, both hands. A minor, E minor and D minor come first. The app checks the notes and their timing.', he: 'נגנו: יצירה קצרה בסולם מינורי, בשתי ידיים. קודם לה מינור, מי מינור ורה מינור. האפליקציה בודקת את הצלילים ואת התזמון שלהם.' } },
    ],
    more: [
      { say: { en: 'One sharp is G major or E minor; the raised 7th in E minor is D sharp. One flat is F major or D minor; its raised 7th is C sharp.', he: 'דיאז אחד הוא סול מז׳ור או מי מינור; הדרגה השביעית המוגבהת במי מינור היא רה דיאז. במול אחד הוא פה מז׳ור או רה מינור; השביעית המוגבהת שלו היא דו דיאז.' }, play: [notes([64, 66, 67, 69, 71, 72, 75, 76], 0.28)] },
      { say: { en: 'The relative minor starts on the 6th degree of the major scale. Count up six notes in C major and you reach A; count down three half steps from C and you reach A as well.', he: 'המינור המקביל מתחיל על הדרגה השישית של סולם המז׳ור. סופרים שישה צלילים למעלה בדו מז׳ור ומגיעים ללה; סופרים שלושה חצאי טון למטה מדו ומגיעים גם ללה.' }, play: [notes([60, 62, 64, 65, 67, 69], 0.3)] },
      { say: { en: 'The scale in these pieces is harmonic minor: natural minor with the 7th raised. Between the 6th and the raised 7th there is a step and a half, F to G sharp in A minor.', he: 'הסולם ביצירות האלה הוא מינור הרמוני: מינור טבעי עם דרגה שביעית מוגבהת. בין הדרגה השישית לשביעית המוגבהת יש טון וחצי, פה עד סול דיאז בלה מינור.' }, play: [notes([65, 68], 0.6)] },
      { say: { en: 'A common slip is to play the raised 7th once and then forget it a beat later in the same bar. Mark it with your eyes before you start.', he: 'טעות נפוצה היא לנגן את השביעית המוגבהת פעם אחת ולשכוח אותה פעמה אחר כך באותה תיבה. מסמנים אותה בעיניים לפני שמתחילים.' } },
      { say: { en: 'Recap: one signature, two keys; the relative minor a minor third lower; the raised 7th as an accidental; it holds to the bar line; the last bass note names the key.', he: 'לסיכום: סימני היתק אחד, שני סולמות; המינור המקביל טרצה קטנה מתחת; השביעית המוגבהת כסימן מקרי; הוא תקף עד קו התיבה; צליל הבס האחרון קובע את הסולם.' } },
    ],
  },
  {
    id: 'read-lh-chords',
    area: 'play',
    emoji: '',
    title: { en: 'Reading chords in the left hand', he: 'קריאת אקורדים ביד שמאל' },
    takeaway: { en: 'Read a left-hand chord as a shape: three notes stacked on lines or in spaces are a root-position triad. Find the root, and the chord follows the melody: I, IV or V.', he: 'קוראים אקורד ביד שמאל כצורה: שלושה צלילים מוערמים על קווים או ברווחים הם משולש במצב יסודי. מוצאים את השורש, והאקורד הולך אחרי המנגינה: הראשי, הרביעי או החמישי.' },
    source: { class: 'I', ref: 'standard piano reading methods: root-position triads read by shape, I, IV and V accompaniment' },
    steps: [
      { say: { en: 'Now the left hand plays chords: three notes stacked on the staff, read and played together.', he: 'עכשיו יד שמאל מנגנת אקורדים: שלושה צלילים מוערמים על החמשיר, נקראים ומנוגנים יחד.' }, play: [chord(LH_CHORD_C, 1.0)], show: { notes: LH_CHORD_C, chord: true, clef: 'bass' } },
      { say: { en: 'Read a chord as one shape, not three names. Three notes on three neighbouring lines, or in three neighbouring spaces, are a triad in root position.', he: 'קוראים אקורד כצורה אחת, לא כשלושה שמות. שלושה צלילים על שלושה קווים סמוכים, או בשלושה רווחים סמוכים, הם משולש במצב יסודי.' }, play: [chord(LH_CHORD_C, 0.8), chord(LH_CHORD_F, 0.8)] },
      { say: { en: 'Find the lowest note, the root, and the shape gives the rest. In C the three chords are C, F and G: C E G, F A C and G B D.', he: 'מוצאים את הצליל הנמוך, השורש, והצורה נותנת את השאר. בדו מז׳ור שלושת האקורדים הם דו, פה וסול: דו מי סול, פה לה דו וסול סי רה.' }, play: [chord(LH_CHORD_C, 0.7), chord(LH_CHORD_F, 0.7), chord(LH_CHORD_G, 0.7), chord(LH_CHORD_C, 1.0)], show: { notes: [...LH_CHORD_C, ...LH_CHORD_F, ...LH_CHORD_G], clef: 'bass' } },
      { say: { en: 'The chord follows the melody: in each bar the left hand plays, in two half notes, the chord whose notes the melody uses there.', he: 'האקורד הולך אחרי המנגינה: בכל תיבה יד שמאל מנגנת, בשני חצאים, את האקורד שהמנגינה משתמשת בצלילים שלו.' }, play: [ev(MEL_OVER_CHORDS, 5.2)] },
      { say: { en: 'Play it: the melody in the right hand, half-note chords in the left. The app checks the notes and their timing in both hands.', he: 'נגנו: המנגינה ביד ימין, אקורדים בחצאים ביד שמאל. האפליקציה בודקת את הצלילים ואת התזמון שלהם בשתי הידיים.' } },
    ],
    more: [
      { say: { en: 'Finger a left-hand root-position triad 5, 3, 1: the little finger on the root, the middle finger on the third, the thumb on the fifth.', he: `מאצבעים משולש במצב יסודי ביד שמאל ${i('5')}, ${i('3')}, ${i('1')}: הזרת על השורש, האצבע האמצעית על הטרצה, האגודל על הקווינטה.` }, play: [chord(LH_CHORD_C, 1.0)] },
      { say: { en: 'From C to F the whole hand moves down a fourth and keeps its shape. From C to G it moves down a fifth. Let the hand travel as one block.', he: 'מדו לפה כל היד יורדת קוורטה ושומרת על הצורה. מדו לסול היא יורדת קווינטה. נותנים ליד לנוע כגוש אחד.' }, play: [chord(LH_CHORD_C, 0.7), chord(LH_CHORD_F, 0.7), chord(LH_CHORD_C, 0.7), chord(LH_CHORD_G, 0.7)] },
      { say: { en: 'Read the chord before the bar starts, while the right hand still plays the bar before. The left hand then lands on time.', he: 'קוראים את האקורד לפני שהתיבה מתחילה, בזמן שיד ימין עוד מנגנת את התיבה הקודמת. כך יד שמאל נוחתת בזמן.' } },
      { say: { en: 'Chords can also be turned around: an inversion puts the 3rd or the 5th at the bottom, and the shape on the staff changes. Here every chord stands on its root.', he: 'אפשר גם להפוך אקורדים: היפוך שם את הטרצה או את הקווינטה למטה, והצורה על החמשיר משתנה. כאן כל אקורד עומד על השורש שלו.' }, play: [chord(LH_CHORD_C, 0.8), chord([52, 55, 60], 0.8)] },
      { say: { en: 'Keep the chords softer than the melody, all three notes together. A chord that rolls from bottom to top is a broken chord, which is a different sign.', he: 'שומרים על האקורדים רכים מהמנגינה, שלושת הצלילים יחד. אקורד שמתגלגל מלמטה למעלה הוא אקורד שבור, וזה סימון אחר.' } },
      { say: { en: 'Recap: a stack of three lines or three spaces is a root-position triad; read the root; C, F and G; 5, 3, 1; the chord follows the melody.', he: `לסיכום: ערימה של שלושה קווים או שלושה רווחים היא משולש במצב יסודי; קוראים את השורש; דו, פה וסול; אצבעות ${i('5')}, ${i('3')}, ${i('1')}; האקורד הולך אחרי המנגינה.` } },
    ],
  },
  {
    id: 'six-nine-chords',
    area: 'jazz',
    emoji: '',
    title: { en: '6/9 chords', he: `אקורדי ${i('6/9')}` },
    takeaway: { en: 'A 6/9 chord is a major triad with the 6th and the 9th and no 7th; its five notes are the major pentatonic. Two grips: 1-3-6-9, and 3-6-9-5 over the root.', he: `אקורד ${i('6/9')} הוא משולש מז׳ורי עם סקסטה ונונה ובלי ספטימה; חמשת הצלילים שלו הם הפנטטוני המז׳ורי. שתי אחיזות: ${i('1-3-6-9')}, ו־${i('3-6-9-5')} מעל השורש.` },
    source: { class: 'J', ref: 'Levine, The Jazz Piano Book (6/9 as a major-chord colour); standard jazz piano voicing texts' },
    steps: [
      { say: { en: 'A 6/9 chord is a major triad with the 6th and the 9th added, and no 7th. C6/9 is C, E, G, A and D.', he: `אקורד ${i('6/9')} הוא משולש מז׳ורי שנוספו לו סקסטה ונונה, בלי ספטימה. ${i('C6/9')} הוא דו, מי, סול, לה ורה.` }, play: [chord(C69, 1.4)], show: { notes: C69, chord: true } },
      { say: { en: 'It is a tonic colour: like Cmaj7 it rests, but it sounds open. Its five notes, C D E G A, are the major pentatonic scale, so there is no half step inside.', he: `זה צבע של טוניקה: כמו ${i('Cmaj7')} הוא נח, אבל נשמע פתוח. חמשת הצלילים שלו, דו רה מי סול לה, הם הסולם הפנטטוני המז׳ורי, ולכן אין בתוכו חצי טון.` }, play: [notes([60, 62, 64, 67, 69], 0.3), chord(C69, 1.2)] },
      { say: { en: 'Grip one, in the left hand: 1-3-6-9, here C, E, A and D. The 5th is left out.', he: `אחיזה ראשונה, ביד שמאל: ${i('1-3-6-9')}, כאן דו, מי, לה ורה. הקווינטה נשמטת.` }, play: [chord(GRIP_1369, 1.3)], show: { notes: GRIP_1369, chord: true, clef: 'bass' } },
      { say: { en: 'Grip two, over the root: 3-6-9-5, here E, A, D and G above a low C. Each note of the grip is a fourth above the one below it.', he: `אחיזה שנייה, מעל השורש: ${i('3-6-9-5')}, כאן מי, לה, רה וסול מעל דו נמוך. כל צליל באחיזה נמצא קוורטה מעל זה שמתחתיו.` }, play: [chord(GRIP_3695, 1.4)], show: { notes: GRIP_3695, chord: true } },
      { say: { en: 'Minor works too: lower the 3rd and keep the major 6th. Cm6/9 is C, E flat, G, A and D. Play both grips on I and IV in each key; the app checks every note.', he: `גם במינור: מנמיכים את הטרצה ומשאירים את הסקסטה הגדולה. ${i('Cm6/9')} הוא דו, מי במול, סול, לה ורה. מנגנים את שתי האחיזות על ${i('I')} ועל ${i('IV')} בכל סולם; האפליקציה בודקת כל צליל.` }, play: [chord([48, 51, 57, 62], 1.3)] },
    ],
    more: [
      { say: { en: 'On a major tonic the 6th can stand in for the major 7th: C6 and Cmaj7 do the same job. The 6/9 adds the 9th on top of that.', he: `על טוניקה מז׳ורית הסקסטה יכולה לבוא במקום הספטימה הגדולה: ${i('C6')} ו־${i('Cmaj7')} עושים את אותה עבודה. ה־${i('6/9')} מוסיף על זה את הנונה.` }, play: [chord([48, 52, 55, 57], 1.0), chord([48, 52, 55, 59], 1.0)] },
      { say: { en: 'Grip two has the same notes as a fourths voicing of Dm7: E, A, D and G are the 9, 5, root and 11 of D minor. One shape, two chords.', he: `לאחיזה השנייה אותם צלילים כמו לפריסת קוורטות של ${i('Dm7')}: מי, לה, רה וסול הם הנונה, הקווינטה, השורש והאחת־עשרה של רה מינור. צורה אחת, שני אקורדים.` }, play: [chord([50, 64, 69, 74, 79], 1.3)] },
      { say: { en: 'In the first 6/9 level, I and IV take the 6/9 grip and ii and V take fourths stacks: on G7 that is F, B, E and A, the 7th, 3rd, 13th and 9th.', he: `ברמה הראשונה של ${i('6/9')}, האקורדים הראשי והרביעי מקבלים את אחיזת ה־${i('6/9')}, והשני והחמישי מקבלים ערימות קוורטות: על ${i('G7')} זה פה, סי, מי ולה, הספטימה, הטרצה, הטרצדצימה והנונה.` }, play: [chord([43, 53, 59, 64, 69], 1.3), chord(GRIP_3695, 1.3)] },
      { say: { en: 'Keep the hand close from chord to chord: each grip can move up or down an octave, so choose the one nearest to the last.', he: 'שומרים על היד קרובה מאקורד לאקורד: כל אחיזה יכולה לזוז אוקטבה למעלה או למטה, ובוחרים את זו הקרובה ביותר לקודמת.' } },
      { say: { en: 'The 6/9 is often the last chord of a tune, a resting place with no pull. In a minor key, the minor 6/9 does the same on the tonic.', he: `אקורד ${i('6/9')} הוא לעיתים קרובות האקורד האחרון של שיר, מקום מנוחה בלי משיכה. בסולם מינורי, ה־${i('m6/9')} עושה את אותו הדבר על הטוניקה.` } },
      { say: { en: 'Recap: triad plus 6 and 9, no 7th; the major pentatonic as a chord; 1-3-6-9 and 3-6-9-5; minor keeps the major 6th.', he: `לסיכום: משולש ועוד סקסטה ונונה, בלי ספטימה; הפנטטוני המז׳ורי כאקורד; ${i('1-3-6-9')} ו־${i('3-6-9-5')}; במינור נשארת הסקסטה הגדולה.` } },
    ],
  },
  {
    id: 'sharp-eleven',
    area: 'jazz',
    emoji: '',
    title: { en: '♯11 chords: Lydian and Lydian dominant', he: `אקורדי ${i('♯11')}: לידי ולידי דומיננטי` },
    takeaway: { en: 'The natural 11th clashes with a major 3rd, so it is raised: maj7♯11 comes from the Lydian mode, 7♯11 from the Lydian dominant. Voice them root in the left hand, 3, 7 and ♯11 in the right.', he: `האחת־עשרה הטבעית מתנגשת בטרצה גדולה, ולכן מגביהים אותה: ${i('maj7♯11')} בא מהמודוס הלידי, ${i('7♯11')} מהלידי הדומיננטי. השורש ביד שמאל, ${i('3')}, ${i('7')} ו־${i('♯11')} ביד ימין.` },
    source: { class: 'J', ref: 'Nettles and Graf, The Chord Scale Theory and Jazz Harmony (Lydian, Lydian dominant, the tritone substitute); Levine, The Jazz Piano Book' },
    steps: [
      { say: { en: 'On a major chord the natural 11th clashes with the 3rd: F sits a half step above E. Raise the 11th a half step and it rings. That is the sharp 11.', he: `באקורד מז׳ורי האחת־עשרה הטבעית מתנגשת בטרצה: פה יושב חצי טון מעל מי. מגביהים את האחת־עשרה בחצי טון והיא מצלצלת. זו ה־${i('♯11')}.` }, play: [chord([48, 64, 71, 77], 1.0), chord([48, 64, 71, 78], 1.3)] },
      { say: { en: 'Cmaj7 sharp 11 is C, E, G, B and F sharp. Its scale is Lydian: the major scale with a raised 4th.', he: `${i('Cmaj7♯11')} הוא דו, מי, סול, סי ופה דיאז. הסולם שלו הוא לידי: סולם מז׳ור עם דרגה רביעית מוגבהת.` }, play: [notes(LYDIAN_C, 0.28), chord(CMAJ7S11, 1.3)], show: { notes: LYDIAN_C } },
      { say: { en: 'In a major key the IV chord is Lydian already. In C, Fmaj7 sharp 11 uses only white keys: F, A, C, E and B.', he: `בסולם מז׳ור האקורד הרביעי כבר לידי. בדו מז׳ור, ${i('Fmaj7♯11')} משתמש רק בקלידים לבנים: פה, לה, דו, מי וסי.` }, play: [chord([41, 57, 64, 71], 1.3)] },
      { say: { en: 'On a dominant chord the sharp 11 gives the Lydian dominant sound, 7 sharp 11. It fits the tritone substitute: D flat 7 sharp 11 into C.', he: `באקורד דומיננטי ה־${i('♯11')} נותנת את הצליל הלידי הדומיננטי, ${i('7♯11')}. היא מתאימה לתחליף הטריטון: ${i('D♭7♯11')} אל דו.` }, play: [chord(DB7S11, 1.1), chord([48, 64, 71, 74], 1.4)] },
      { say: { en: 'Play it: the root in the left hand, the 3rd, 7th and sharp 11 in the right, through each chord in every key. The app checks every note of each voicing.', he: `נגנו: השורש ביד שמאל, הטרצה, הספטימה וה־${i('♯11')} ביד ימין, דרך כל אקורד בכל סולם. האפליקציה בודקת כל צליל בכל פריסה.` } },
    ],
    more: [
      { say: { en: 'Lydian dominant is the 4th mode of melodic minor. D flat Lydian dominant has the notes of A flat melodic minor.', he: `הלידי הדומיננטי הוא המודוס הרביעי של מינור מלודי. ל־${i('D♭')} לידי דומיננטי יש את הצלילים של ${i('A♭')} מינור מלודי.` }, play: [notes([49, 51, 53, 55, 56, 58, 59, 61], 0.28)] },
      { say: { en: 'The level also plays D7 sharp 11, the dominant of the dominant, on its way to G7 and C. Its sharp 11 is G sharp.', he: `הרמה מנגנת גם ${i('D7♯11')}, הדומיננטה של הדומיננטה, בדרך ל־${i('G7')} ולדו. ה־${i('♯11')} שלו היא סול דיאז.` }, play: [chord([50, 66, 72, 80], 1.1), chord([43, 65, 71, 76], 1.1), chord([48, 64, 71, 74], 1.3)] },
      { say: { en: 'The sharp 11 sounds like a flat 5, but the chord is different: in 7 sharp 11 the natural 5th may still be there, and the sharp 11 sits above it as a colour.', he: `ה־${i('♯11')} נשמעת כמו קווינטה מוקטנת, אבל האקורד שונה: ב־${i('7♯11')} הקווינטה הטבעית יכולה להישאר, וה־${i('♯11')} יושבת מעליה כצבע.` } },
      { say: { en: 'You will see it written as maj7 sharp 11, with the 11 in brackets, or with a triangle for maj7. The sharp 11 is always the raised 4th, an octave up.', he: `רואים את זה כתוב כ־${i('maj7♯11')}, לפעמים עם ה־${i('11')} בסוגריים, או עם משולש במקום ${i('maj7')}. ה־${i('♯11')} היא תמיד הדרגה הרביעית המוגבהת, אוקטבה למעלה.` } },
      { say: { en: 'In the voicing the sharp 11 is on top, so it is heard first. Keep it a little lighter than the 3rd and 7th, which carry the chord.', he: `בפריסה ה־${i('♯11')} למעלה, ולכן היא נשמעת ראשונה. שומרים עליה קלה מעט יותר מהטרצה ומהספטימה, שנושאות את האקורד.` }, play: [chord(CMAJ7S11, 1.3)] },
      { say: { en: 'Recap: the natural 11 clashes, the sharp 11 rings; maj7 sharp 11 is Lydian, also on IV; 7 sharp 11 is Lydian dominant, on the tritone sub and on II7.', he: `לסיכום: האחת־עשרה הטבעית מתנגשת, ה־${i('♯11')} מצלצלת; ${i('maj7♯11')} הוא לידי, גם על הרביעי; ${i('7♯11')} הוא לידי דומיננטי, על תחליף הטריטון ועל ${i('II7')}.` } },
    ],
  },
  // ---------------------------------------------------------------- W4
  {
    id: 'first-piece',
    area: 'play',
    emoji: '',
    title: { en: 'Learning a first piece', he: 'לומדים יצירה ראשונה' },
    takeaway: { en: 'Read it through before you play: clefs, hand positions, metre, the places where a hand moves. Each hand alone and slow, then together, with a steady pulse.', he: 'קוראים אותה מההתחלה ועד הסוף לפני שמנגנים: מפתחות, עמדות הידיים, משקל, והמקומות שבהם יד זזה. כל יד לחוד ולאט, ואז יחד, בקצב יציב.' },
    source: { class: 'I', ref: 'standard first-year piano method books: read through first, hands separately, then together at a steady slow pulse' },
    steps: [
      { say: { en: 'A first piece uses the positions you already know, C, G and F, written for both hands. Before you play a note, read it through once without sound.', he: `יצירה ראשונה משתמשת בעמדות שכבר מכירים, דו, סול ופה, כתובות לשתי ידיים. לפני שמנגנים צליל, קוראים אותה פעם אחת בלי קול.` }, play: [notes(RH_C, 0.35), rest(0.3), notes(LH_C, 0.35)] },
      { say: { en: 'Check four things: the clef of each hand, where each hand starts, the time signature, and the places where a hand has to move to a new position.', he: 'בודקים ארבעה דברים: המפתח של כל יד, מאיפה כל יד מתחילה, המשקל, והמקומות שבהם יד צריכה לעבור לעמדה חדשה.' } },
      { say: { en: 'Play each hand alone, slowly, with the click. A hand that is uneven alone will not become even when the other joins it.', he: 'מנגנים כל יד לחוד, לאט, עם הקליק. יד שאינה אחידה לבד לא תהיה אחידה כשהשנייה מצטרפת.' }, play: [notes(RH_C, 0.5), rest(0.4), notes(LH_C, 0.5)] },
      { say: { en: 'Then both hands together, still slow. Keep the pulse going and let a small slip pass. A steady slow take is worth more than a fast one that stops.', he: 'אחר כך שתי הידיים יחד, עדיין לאט. שומרים על הדופק ונותנים לטעות קטנה לעבור. הקלטה איטית ויציבה שווה יותר מהירה שנעצרת.' }, play: [chord([48, 60], 0.5), chord([50, 62], 0.5), chord([52, 64], 0.5), chord([53, 65], 0.5)] },
      { say: { en: 'Play it: the whole piece, both hands, with the click. The app listens for the right notes in both hands and for even timing. The tempo rises only after a clean take.', he: 'נגנו: כל היצירה, בשתי ידיים, עם הקליק. האפליקציה מקשיבה לצלילים הנכונים בשתי הידיים ולתזמון אחיד. הקצב עולה רק אחרי הקלטה נקייה.' } },
    ],
    more: [
      { say: { en: 'Work in short pieces, one or two bars at a time. When a bar goes wrong, play just that bar a few times, then join it to the bar before.', he: 'עובדים בקטעים קצרים, תיבה או שתיים בכל פעם. כשתיבה משתבשת, מנגנים רק אותה כמה פעמים, ואז מחברים אותה לתיבה שלפניה.' }, play: [notes(RH_C.slice(0, 4), 0.4)] },
      { say: { en: 'Keep one fingering and repeat it every time. A fingering that changes between takes is another thing to remember, and the hand learns the first one it plays.', he: 'שומרים על אצבוע אחד וחוזרים עליו בכל פעם. אצבוע שמשתנה בין הקלטות הוא עוד דבר לזכור, והיד לומדת את מה שניגנה ראשון.' } },
      { say: { en: 'Look ahead. The eyes should be on the next bar while the hands play this one, and a position change is easiest when you have seen it coming.', he: 'מסתכלים קדימה. העיניים צריכות להיות בתיבה הבאה בזמן שהידיים מנגנות את הנוכחית, ומעבר עמדה קל יותר כשרואים אותו מגיע.' } },
      { say: { en: 'Notice the shape of the piece: a phrase often returns, the same or a little changed. A repeated phrase is half the work already done.', he: 'שמים לב לצורה של היצירה: משפט חוזר לעיתים קרובות, זהה או משונה מעט. משפט חוזר הוא חצי מהעבודה שכבר נעשתה.' }, play: [notes(RH_C.slice(0, 3), 0.35), notes(RH_C.slice(0, 3), 0.35)] },
      { say: { en: 'If a bar keeps failing, slow it down until it is right, even much slower than the rest of the piece. The hand remembers what it does, right or wrong, so a slow right take is the one worth repeating.', he: 'אם תיבה ממשיכה להיכשל, מאטים אותה עד שהיא נכונה, גם הרבה יותר לאט משאר היצירה. היד זוכרת את מה שהיא עושה, נכון או שגוי, ולכן הקלטה איטית ונכונה היא זו ששווה לחזור עליה.' } },
      { say: { en: 'Recap: read it through first, each hand alone, then together, short pieces, one fingering, eyes ahead, steady before fast.', he: 'לסיכום: קוראים קודם עד הסוף, כל יד לחוד, ואז יחד, קטעים קצרים, אצבוע אחד, עיניים קדימה, יציב לפני מהר.' } },
    ],
  },
  {
    id: 'read-double-notes',
    area: 'play',
    emoji: '',
    title: { en: 'Reading double notes in the right hand', he: 'קריאת צלילים כפולים ביד ימין' },
    takeaway: { en: 'A double note is two notes struck together by one hand, here mostly thirds. A third lies on two neighbouring lines or two neighbouring spaces, with one line or space between.', he: 'צליל כפול הוא שני צלילים שיד אחת מקישה יחד, כאן לרוב טרצות. טרצה יושבת על שני קווים סמוכים או שני רווחים סמוכים, עם קו או רווח אחד ביניהם.' },
    source: { class: 'T', ref: 'standard piano reading methods: intervals read by shape on the staff, thirds on adjacent lines or spaces' },
    steps: [
      { say: { en: 'Now the right hand plays two notes at once, over a left-hand bass. Read the pair as one shape, not as two separate notes.', he: 'עכשיו יד ימין מנגנת שני צלילים בבת אחת, מעל בס ביד שמאל. קוראים את הזוג כצורה אחת, לא כשני צלילים נפרדים.' }, play: [chord([64, 67], 1.0), chord([62, 65], 1.0)] },
      { say: { en: 'Most of these pairs are thirds. A third sits on two neighbouring lines, or two neighbouring spaces, with one space or line between them. C and E are a third; so are D and F.', he: 'רוב הזוגות האלה הם טרצות. טרצה יושבת על שני קווים סמוכים, או שני רווחים סמוכים, עם רווח או קו אחד ביניהם. דו ומי הם טרצה; וכך גם רה ופה.' }, play: [chord([60, 64], 0.9), chord([62, 65], 0.9)] },
      { say: { en: 'Read the lower note, and the upper note follows: a third above it. The key signature tells you whether it is a major third or a minor one, so look at it first.', he: 'קוראים את הצליל התחתון, והעליון בא אחריו: טרצה מעליו. סימני ההיתק אומרים אם זו טרצה גדולה או קטנה, ולכן מסתכלים עליהם קודם.' }, play: [chord([60, 64], 0.8), chord([62, 65], 0.8)] },
      { say: { en: 'Strike both notes together. If you hear a small gap between them, one finger is late. Fingers 1 and 3, 2 and 4, or 3 and 5 make a third.', he: `מקישים את שני הצלילים יחד. אם שומעים רווח קטן ביניהם, אצבע אחת מאחרת. האצבעות ${i('1')} ו־${i('3')}, ${i('2')} ו־${i('4')}, או ${i('3')} ו־${i('5')} עושות טרצה.` } },
      { say: { en: 'Play it: the melody in thirds in the right hand, a bass note in the left. The app checks both notes of every pair and the timing.', he: 'נגנו: המנגינה בטרצות ביד ימין, צליל בס ביד שמאל. האפליקציה בודקת את שני הצלילים בכל זוג ואת התזמון.' } },
    ],
    more: [
      { say: { en: 'The thirds of the C major scale go C-E, D-F, E-G, F-A, G-B, A-C, B-D. Four are minor and three are major; the pattern repeats in every major key.', he: `הטרצות של סולם דו מז׳ור הן דו־מי, רה־פה, מי־סול, פה־לה, סול־סי, לה־דו, סי־רה. ארבע קטנות ושלוש גדולות; התבנית חוזרת בכל סולם מז׳ור.` }, play: [chord([60, 64], 0.5), chord([62, 65], 0.5), chord([64, 67], 0.5), chord([65, 69], 0.5), chord([67, 71], 0.5), chord([69, 72], 0.5), chord([71, 74], 0.5)] },
      { say: { en: 'A major third is four half steps and a minor third is three. In the scale, the major thirds start on C, F and G.', he: 'טרצה גדולה היא ארבעה חצאי טון וטרצה קטנה היא שלושה. בסולם, הטרצות הגדולות מתחילות על דו, פה וסול.' }, play: [chord([60, 64], 0.9), chord([62, 65], 0.9)] },
      { say: { en: 'The melody is usually the upper note. Press it a little more than the lower one, so the pair sings as a line.', he: 'המנגינה היא בדרך כלל הצליל העליון. לוחצים עליו מעט יותר מהתחתון, כך שהזוג שר כקו.' } },
      { say: { en: 'Read the next pair as a step from the last: the thirds usually move by step. If the lower note rises a step, the upper one does too.', he: 'קוראים את הזוג הבא כצעד מהקודם: הטרצות נעות בדרך כלל בצעדים. אם הצליל התחתון עולה צעד, גם העליון עולה.' } },
      { say: { en: 'Keep the hand shape fixed when the interval repeats. If every pair is a third, the hand moves as one block, and you do not have to place two fingers again each time.', he: 'שומרים על צורת היד קבועה כשהמרווח חוזר. אם כל זוג הוא טרצה, היד זזה כגוש אחד, ולא צריך להניח שתי אצבעות מחדש בכל פעם.' } },
      { say: { en: 'Recap: two notes struck together, read as one shape, thirds on neighbouring lines or spaces, the key signature decides major or minor, fingers 1-3, 2-4, 3-5.', he: `לסיכום: שני צלילים שמוקשים יחד, נקראים כצורה אחת, טרצות על קווים או רווחים סמוכים, סימני ההיתק קובעים גדולה או קטנה, אצבעות ${i('1-3')}, ${i('2-4')}, ${i('3-5')}.` } },
    ],
  },
  {
    id: 'quick-study',
    area: 'play',
    emoji: '',
    title: { en: 'A quick study: thirty seconds to look', he: 'לימוד מהיר: שלושים שניות של הצצה' },
    takeaway: { en: 'Use the look to find the key, the metre, the rhythm of the hardest bar, the accidentals and the last bar. Then play at a pulse you can keep to the end, and do not stop.', he: 'משתמשים בהצצה כדי למצוא את הסולם, המשקל, את הקצב של התיבה הקשה, את סימני השינוי ואת התיבה האחרונה. ואז מנגנים בדופק שאפשר לשמור עד הסוף, ולא עוצרים.' },
    source: { class: 'I', ref: 'graded piano exam practice: a short preparation time for an unseen piece, then one continuous playing' },
    steps: [
      { say: { en: 'A quick study is a piece you have never seen. You get thirty seconds to look, without playing, and then you play it once.', he: 'לימוד מהיר הוא יצירה שמעולם לא ראיתם. מקבלים שלושים שניות להסתכל, בלי לנגן, ואז מנגנים אותה פעם אחת.' } },
      { say: { en: 'Spend the look in an order. First the key signature and the time signature. Then the first note and where each hand sits.', he: 'מנצלים את ההצצה לפי סדר. קודם סימני ההיתק והמשקל. אחר כך הצליל הראשון והמקום של כל יד.' }, play: [notes([62, 64, 66, 67, 69, 71, 73, 74], 0.25)] },
      { say: { en: 'Then find the hard places: a rhythm you do not know yet, an accidental, a jump, a change of position. Tap the rhythm of the hardest bar on your knee and finger it silently.', he: 'אחר כך מחפשים את המקומות הקשים: קצב שעוד לא מכירים, סימן שינוי, קפיצה, החלפת עמדה. מקישים על הברך את הקצב של התיבה הקשה ומאצבעים אותה בשקט.' }, play: [{ kind: 'events', events: CELL_DOTTED, length: 1.2 }] },
      { say: { en: 'Look at the last bar too. A piece nearly always ends on the key note, which confirms the key.', he: 'מסתכלים גם על התיבה האחרונה. יצירה כמעט תמיד נגמרת על צליל הבית, וזה מאשר את הסולם.' }, play: [notes([67, 69, 71, 72], 0.35)] },
      { say: { en: 'Play it: choose a pulse you can keep to the end. If you slip, go on with the beat. A wrong note passes in a moment; a stop breaks the music.', he: 'נגנו: בוחרים דופק שאפשר לשמור עד הסוף. אם טועים, ממשיכים עם הפעמה. צליל שגוי עובר ברגע; עצירה שוברת את המוזיקה.' } },
    ],
    more: [
      { say: { en: 'The count-in sets the pulse. Take the speed of your hardest bar, not of your easiest one, and keep it for the whole piece.', he: 'ההכנה בספירה קובעת את הדופק. לוקחים את המהירות של התיבה הקשה ביותר, לא של הקלה ביותר, ושומרים עליה לאורך כל היצירה.' } },
      { say: { en: 'In 3/4 count three to a bar; in 6/8 feel two big beats, each split in three. Decide which one it is before you play.', he: `ב־${i('3/4')} סופרים שלוש בתיבה; ב־${i('6/8')} מרגישים שתי פעמות גדולות, כל אחת מתחלקת לשלוש. מחליטים מה זה לפני שמנגנים.` }, play: [{ kind: 'events', events: QS_34, length: 1.6 }, rest(0.3), { kind: 'events', events: QS_68, length: 1.6 }] },
      { say: { en: 'Read ahead while you play. Your eyes stay one bar in front of your hands, and a pause to think costs more than a wrong note.', he: 'קוראים קדימה בזמן הנגינה. העיניים נשארות תיבה לפני הידיים, ועצירה לחשיבה עולה יותר מצליל שגוי.' } },
      { say: { en: 'Carry the key signature in your head. Say it in the look, for example two sharps, F and C, and then you will not meet a sharp as a surprise.', he: 'נושאים את סימני ההיתק בראש. אומרים אותם בהצצה, למשל שני דיאזים, פה ודו, ואז לא פוגשים דיאז כהפתעה.' }, play: [notes([66, 61], 0.5)] },
      { say: { en: 'A quick study is for the first reading: what you see in the look, you play once. Train it with many short ones, a little every day, at a level that feels slightly easy.', he: 'לימוד מהיר הוא לקריאה הראשונה: מה שרואים בהצצה, מנגנים פעם אחת. מתאמנים עליו עם הרבה לימודים קצרים, מעט בכל יום, ברמה שמרגישה קלה במקצת.' } },
      { say: { en: 'Recap: key and metre, hardest rhythm, accidentals, last bar, a pulse you can hold, and go on through a slip.', he: 'לסיכום: סולם ומשקל, הקצב הקשה, סימני שינוי, התיבה האחרונה, דופק שאפשר להחזיק, וממשיכים דרך טעות.' } },
    ],
  },
  {
    id: 'read-four-voices',
    area: 'play',
    emoji: '',
    title: { en: 'Reading four voices: a chorale texture', he: 'קריאת ארבעה קולות: מרקם של כוראל' },
    takeaway: { en: 'Soprano and alto are in the right hand, tenor and bass in the left, two voices to a staff: stems up for the upper voice, stems down for the lower. Read each chord down, and each voice along.', he: 'סופרן ואלט ביד ימין, טנור ובס ביד שמאל, שני קולות בכל חמשה: זנבות כלפי מעלה לקול העליון, כלפי מטה לתחתון. קוראים כל אקורד מלמעלה למטה, וכל קול לאורכו.' },
    source: { class: 'T', ref: 'standard keyboard-harmony and chorale texts: four-part writing on two staves, stems by voice, common tones held' },
    steps: [
      { say: { en: 'A chorale has four voices: soprano, alto, tenor and bass. On the piano the right hand takes the two upper voices and the left hand the two lower ones.', he: 'לכוראל ארבעה קולות: סופרן, אלט, טנור ובס. בפסנתר יד ימין לוקחת את שני הקולות העליונים ויד שמאל את שני התחתונים.' }, play: [chord(FOUR_C, 1.4)] },
      { say: { en: 'Two voices share each staff. The upper voice has its stems up and the lower voice has its stems down, so you can tell them apart even when the notes are close.', he: 'שני קולות חולקים כל חמשה. לקול העליון זנבות כלפי מעלה ולקול התחתון זנבות כלפי מטה, ולכן אפשר להבדיל ביניהם גם כשהצלילים קרובים.' } },
      { say: { en: 'Read each chord from the bottom up, four notes, and then follow one voice along. Here C major goes to G major.', he: 'קוראים כל אקורד מלמטה למעלה, ארבעה צלילים, ואז עוקבים אחרי קול אחד לאורכו. כאן דו מז׳ור הולך לסול מז׳ור.' }, play: [chord(FOUR_C, 1.1), chord(FOUR_G, 1.4)] },
      { say: { en: 'The voices move as little as they can. The tenor keeps its G, the common tone. The soprano and the alto each move down a step.', he: 'הקולות זזים כמה שפחות. הטנור שומר על הסול שלו, הצליל המשותף. הסופרן והאלט זזים כל אחד צעד למטה.' }, play: [chord(FOUR_C, 1.0), chord(FOUR_G, 1.4)] },
      { say: { en: 'Play it: four voices, two hands. Hold a note that is common to two chords, and let the others move. The app checks every note of the four voices.', he: 'נגנו: ארבעה קולות, שתי ידיים. מחזיקים צליל שמשותף לשני אקורדים, ונותנים לאחרים לזוז. האפליקציה בודקת כל צליל בארבעת הקולות.' } },
    ],
    more: [
      { say: { en: 'When one voice holds a note while another passes, the stems show it: the held alto has its stem down while the soprano runs on above it.', he: 'כשקול אחד מחזיק צליל וקול אחר עובר, הזנבות מראים זאת: האלט המוחזק עם זנב כלפי מטה בזמן שהסופרן רץ מעליו.' }, play: [{ kind: 'events', events: HELD_ALTO, length: 2.2 }] },
      { say: { en: 'The right hand covers two voices with five fingers. Plan the fingering before you play, because a hand that has to hold one note and move another needs the fingers set in advance.', he: 'יד ימין מכסה שני קולות בחמש אצבעות. מתכננים את האצבוע לפני הנגינה, כי יד שצריכה להחזיק צליל אחד ולהזיז אחר צריכה את האצבעות מוכנות מראש.' } },
      { say: { en: 'Keep the upper three voices close together, within an octave between soprano and alto, and between alto and tenor. The bass may lie further below.', he: 'שומרים על שלושת הקולות העליונים קרובים, בתוך אוקטבה בין סופרן לאלט, ובין אלט לטנור. הבס יכול לשכון רחוק יותר למטה.' }, play: [chord(FOUR_C, 1.3)] },
      { say: { en: 'Listen to the soprano as the tune and the bass as the foundation. The inner voices are quieter; they fill the chord, and you should hear them without hearing them first.', he: 'מקשיבים לסופרן כמנגינה ולבס כבסיס. הקולות הפנימיים שקטים יותר; הם ממלאים את האקורד, ושומעים אותם בלי ששומעים אותם ראשונים.' } },
      { say: { en: 'Practise the voices in pairs first: the soprano with the bass, then the alto with the tenor. The two outer voices carry most of what you hear, so they should be secure before the inner ones.', he: 'מתרגלים את הקולות קודם בזוגות: הסופרן עם הבס, ואחר כך האלט עם הטנור. שני הקולות החיצוניים נושאים את רוב מה ששומעים, ולכן הם צריכים להיות בטוחים לפני הפנימיים.' } },
      { say: { en: 'Recap: soprano and alto in the right hand, tenor and bass in the left; stems up and down by voice; read chords down and voices along; keep common tones.', he: 'לסיכום: סופרן ואלט ביד ימין, טנור ובס ביד שמאל; זנבות למעלה ולמטה לפי הקול; קוראים אקורדים מלמעלה למטה וקולות לאורכם; שומרים על צלילים משותפים.' } },
    ],
  },
  {
    id: 'read-changing-metres',
    area: 'rhythm',
    emoji: '',
    title: { en: 'Changing metres: 4/4, 3/4 and 2/4', he: `משקלים מתחלפים: ${i('4/4')}, ${i('3/4')} ו־${i('2/4')}` },
    takeaway: { en: 'When the time signature changes, the beat stays the same and only the number of beats in the bar changes. Look for the new signature before the bar line and count from 1 again.', he: 'כשהמשקל משתנה, הפעמה נשארת אותה פעמה ורק מספר הפעמות בתיבה משתנה. מחפשים את המשקל החדש לפני קו התיבה וסופרים מ־1 מחדש.' },
    source: { class: 'T', ref: 'standard theory texts: time signatures, a change of signature mid-piece, beat unchanged' },
    steps: [
      { say: { en: 'A piece can change its time signature in the middle. Here the bars have four beats, then three, then two, and the signature is written again at each change.', he: 'יצירה יכולה לשנות משקל באמצע. כאן בתיבות יש ארבע פעמות, אחר כך שלוש, אחר כך שתיים, והמשקל נכתב שוב בכל שינוי.' }, play: [{ kind: 'events', events: CHANGING, length: 6.6 }] },
      { say: { en: 'The quarter note stays the same speed. Only the length of the bar changes, so the pulse does not slow down or speed up when the signature does.', he: 'רבע נשאר באותה מהירות. רק אורך התיבה משתנה, ולכן הדופק לא מאט ולא מאיץ כשהמשקל משתנה.' }, play: [{ kind: 'events', events: M43, length: 3.6 }] },
      { say: { en: 'Each bar starts with its strong beat. Count 1 2 3 4, then 1 2 3, then 1 2, and feel the first beat of every bar a little heavier.', he: 'כל תיבה מתחילה בפעמה החזקה שלה. סופרים 1 2 3 4, אחר כך 1 2 3, אחר כך 1 2, ומרגישים את הפעמה הראשונה בכל תיבה מעט כבדה יותר.' }, play: [{ kind: 'events', events: M32, length: 2.6 }] },
      { say: { en: 'Read ahead. While you play the last beat of a bar, your eyes are already on the next signature, so you know how many beats are coming.', he: 'קוראים קדימה. בזמן שמנגנים את הפעמה האחרונה בתיבה, העיניים כבר על המשקל הבא, וכך יודעים כמה פעמות באות.' } },
      { say: { en: 'Play it: the bars change length through the piece. The app follows the written metres and checks the notes and the timing in each bar.', he: 'נגנו: אורך התיבות משתנה לאורך היצירה. האפליקציה עוקבת אחרי המשקלים הכתובים ובודקת את הצלילים ואת התזמון בכל תיבה.' } },
    ],
    more: [
      { say: { en: 'The usual slip is to keep counting to four after a 3/4 bar has begun, so the next bar is late by a beat. The bar line resets the count.', he: `הטעות הנפוצה היא להמשיך לספור עד ארבע אחרי שתיבת ${i('3/4')} התחילה, כך שהתיבה הבאה מאחרת בפעמה. קו התיבה מאפס את הספירה.` } },
      { say: { en: 'A bar of 2/4 is short. It can feel like a hurry after a long bar; keep the same beat and it comes out right.', he: `תיבה של ${i('2/4')} קצרה. היא יכולה להרגיש כמו מהירות אחרי תיבה ארוכה; שומרים על אותה פעמה והיא יוצאת נכון.` }, play: [{ kind: 'events', events: M42, length: 3.1 }] },
      { say: { en: 'Written as a list the changes are easy to see: 4/4, 4/4, 3/4, 2/4, 4/4. Scan the page for them before you start, as you scan for the key signature.', he: `כשמפרטים אותם קל לראות את השינויים: ${i('4/4')}, ${i('4/4')}, ${i('3/4')}, ${i('2/4')}, ${i('4/4')}. סורקים את הדף אחריהם לפני שמתחילים, כמו שסורקים את סימני ההיתק.` }, play: [{ kind: 'events', events: CHANGING, length: 6.6 }] },
      { say: { en: 'Folk songs, hymns and many modern pieces change metre where the words or the phrase need it. The beat carries on while the bar changes.', he: 'שירי עם, מזמורים ויצירות מודרניות רבות משנים משקל במקום שהמילים או המשפט צריכים. הפעמה ממשיכה בזמן שהתיבה משתנה.' } },
      { say: { en: 'Before you play, tap the pulse and say the count: 1 2 3 4, 1 2 3, 1 2. The count is the map, and the notes sit on it.', he: 'לפני שמנגנים, מקישים את הדופק ואומרים את הספירה: 1 2 3 4, 1 2 3, 1 2. הספירה היא המפה, והצלילים יושבים עליה.' } },
      { say: { en: 'Recap: the beat stays, the bar changes; the signature is rewritten at each change; count from 1 at every bar line; read ahead.', he: 'לסיכום: הפעמה נשארת, התיבה משתנה; המשקל נכתב מחדש בכל שינוי; סופרים מ־1 בכל קו תיבה; קוראים קדימה.' } },
    ],
  },
  {
    id: 'read-lead-hits',
    area: 'jazz',
    emoji: '',
    title: { en: 'A lead sheet with band hits', he: 'דף אקורדים עם מכות להקה' },
    takeaway: { en: 'A lead sheet gives the tune and the chord symbols. A hit is a written rhythm where the whole band plays the chord together. Here the left hand plays a two-note shell on each hit, and the right hand plays the tune.', he: 'דף אקורדים נותן את המנגינה ואת סימני האקורדים. מכה היא קצב כתוב שבו כל הלהקה מנגנת את האקורד יחד. כאן יד שמאל מנגנת שלד של שני צלילים בכל מכה, ויד ימין מנגנת את המנגינה.' },
    source: { class: 'J', ref: 'standard lead-sheet and ensemble-chart reading: chord symbols with written rhythmic figures; shells as root plus 3rd or 7th (Levine, The Jazz Piano Book)' },
    steps: [
      { say: { en: 'A lead sheet has the melody on the staff and a chord symbol over each bar. The band plays the chords; you decide how.', he: 'בדף אקורדים המנגינה על החמשה ומעל כל תיבה סימן אקורד. הלהקה מנגנת את האקורדים; אתם מחליטים איך.' } },
      { say: { en: 'A hit is a figure written in the chart. The band plays the chord together on exactly those beats, and rests between them. Look at where it falls in the bar: on 1, on the and of 2, on 4.', he: 'מכה היא דגם שכתוב בדף. הלהקה מנגנת את האקורד יחד בדיוק בפעמות האלה, ונחה ביניהן. מסתכלים איפה היא נופלת בתיבה: על 1, על ה־וְ של 2, על 4.' }, play: [{ kind: 'events', events: charleston(DM7_SHELL.slice(0, 2), 0), length: 2.6 }] },
      { say: { en: 'The left hand plays a shell on each hit: the root and the 7th, or the root and the 3rd. Here is Dm7, then G7, hit on 1 and the and of 2.', he: `יד שמאל מנגנת שלד בכל מכה: השורש והספטימה, או השורש והטרצה. כאן ${i('Dm7')}, אחר כך ${i('G7')}, מכה על 1 ועל ה־וְ של 2.` }, play: [{ kind: 'events', events: [...charleston(DM7_SHELL.slice(0, 2), 0), ...charleston([43, 53], 1)], length: 5.0 }] },
      { say: { en: 'Each shell rings until the next hit, for at most two beats. The right hand keeps the tune going through them, so keep the tune steady and let the hits land in the gaps.', he: 'כל שלד מצלצל עד המכה הבאה, שתי פעמות לכל היותר. יד ימין ממשיכה את המנגינה דרכן, ולכן שומרים על המנגינה יציבה ונותנים למכות לנחות בפערים.' }, play: [chord([50, 60], 1.0), chord([43, 53], 1.0)] },
      { say: { en: 'Play it: the tune in the right hand, shells on the written hits in the left. The app checks the notes and where the hits land.', he: 'נגנו: המנגינה ביד ימין, שלדים על המכות הכתובות ביד שמאל. האפליקציה בודקת את הצלילים ואת המקום שבו המכות נוחתות.' } },
    ],
    more: [
      { say: { en: 'Read the rhythm of the hits before the notes. Tap it on your knee for one bar: hit, rest, rest, hit. The pitch part is then easy.', he: 'קוראים את הקצב של המכות לפני הצלילים. מקישים אותו על הברך לתיבה אחת: מכה, שקט, שקט, מכה. חלק הגובה אז קל.' } },
      { say: { en: 'A hit on the and of 2 is an off-beat. Count 1 and 2 and, and play on the second and. Keep the beat in your foot so the hit sits where it is written.', he: 'מכה על ה־וְ של 2 היא מכה בחלק החלש. סופרים 1 וְ 2 וְ, ומנגנים על ה־וְ השני. שומרים את הפעמה ברגל כדי שהמכה תשב איפה שכתוב.' }, play: [{ kind: 'events', events: charleston(DM7_SHELL.slice(0, 2), 0), length: 2.6 }] },
      { say: { en: 'The last bar of a chart usually has a single hit on 1, the final chord. The shell rings out for its two beats.', he: 'התיבה האחרונה בדף כוללת בדרך כלל מכה אחת על 1, האקורד האחרון. השלד מצלצל שתי פעמות.' } },
      { say: { en: 'The shell is the root with the 7th or the 3rd. These two notes already say what kind of chord it is; the right hand and the band add the rest.', he: 'השלד הוא השורש עם הספטימה או עם הטרצה. שני הצלילים האלה כבר אומרים איזה אקורד זה; יד ימין והלהקה מוסיפות את השאר.' }, play: [chord([50, 60], 1.0), chord([43, 53], 1.0)] },
      { say: { en: 'If the hit rhythm is hard, play the left hand alone first, then add the tune. The two hands have different rhythms, so each must be secure before they meet.', he: 'אם קצב המכות קשה, מנגנים קודם את יד שמאל לבד, ואז מוסיפים את המנגינה. לשתי הידיים קצבים שונים, ולכן כל אחת צריכה להיות בטוחה לפני שהן נפגשות.' } },
      { say: { en: 'Recap: tune on the staff, chord symbols above, a hit is a written rhythm, a shell on each hit, steady tune through the gaps.', he: 'לסיכום: מנגינה על החמשה, סימני אקורד מעליה, מכה היא קצב כתוב, שלד בכל מכה, מנגינה יציבה דרך הפערים.' } },
    ],
  },
  {
    id: 'modal-comping',
    area: 'jazz',
    emoji: '',
    title: { en: 'Modal comping over a pedal', he: 'ליווי מודאלי מעל פדל' },
    takeaway: { en: 'A modal tune stays in one scale over a held bass. Hold the root and 5th in the left hand; in the right hand play stacked fourths or triads taken from the mode, so every chord fits the pedal.', he: 'שיר מודאלי נשאר בסולם אחד מעל בס מוחזק. מחזיקים שורש וקווינטה ביד שמאל; ביד ימין מנגנים קוורטות מוערמות או משולשים מתוך המודוס, כך שכל אקורד מתאים לפדל.' },
    source: { class: 'J', ref: 'standard jazz piano texts: modal comping, quartal voicings and the dorian mode (Levine, The Jazz Piano Book; Nettles and Graf, The Chord Scale Theory and Jazz Harmony)' },
    steps: [
      { say: { en: 'In a modal tune the harmony stays on one scale for many bars. Comping there colours the scale, rather than moving from chord to chord.', he: 'בשיר מודאלי ההרמוניה נשארת על סולם אחד לאורך תיבות רבות. ליווי כאן צובע את הסולם, במקום לעבור מאקורד לאקורד.' } },
      { say: { en: 'The left hand holds a pedal: the root and the 5th of the mode. Here D and A, and they stay while the right hand changes.', he: 'יד שמאל מחזיקה פדל: השורש והקווינטה של המודוס. כאן רה ולה, והם נשארים בזמן שיד ימין משתנה.' }, play: [chord(PEDAL_D, 1.6)] },
      { say: { en: 'The mode is D dorian: D E F G A B C, the white keys from D. It is a minor scale with a major 6th, which gives it a lighter sound than natural minor.', he: 'המודוס הוא רה דורי: רה מי פה סול לה סי דו, הקלידים הלבנים מרה. זה סולם מינורי עם סקסטה גדולה, וזה נותן לו צליל קל יותר ממינור טבעי.' }, play: [notes(D_DORIAN, 0.3)] },
      { say: { en: 'Right hand, first way: three notes a fourth apart, taken from the scale. D G C, then E A D. Quartal stacks have no pull toward one chord, so they sit well on a modal pedal.', he: 'יד ימין, דרך ראשונה: שלושה צלילים במרחק קוורטה, מתוך הסולם. רה סול דו, ואחר כך מי לה רה. לערימות קוורטליות אין משיכה לאקורד אחד, ולכן הן יושבות היטב על פדל מודאלי.' }, play: [chord(QUARTAL_D, 1.1), chord(QUARTAL_E, 1.1)] },
      { say: { en: 'Play it: the pedal in the left hand, the stacks in the right on 1, the and of 2, and 4. The second way is triads of the mode. The app checks every note.', he: 'נגנו: הפדל ביד שמאל, הערימות ביד ימין על 1, על ה־וְ של 2 ועל 4. הדרך השנייה היא משולשים של המודוס. האפליקציה בודקת כל צליל.' } },
    ],
    more: [
      { say: { en: 'The second way uses the triads of the mode over the same pedal: F, G, A minor, E minor and C, the chords on the 3rd, 4th, 5th, 2nd and 7th degrees of D dorian.', he: `הדרך השנייה משתמשת במשולשים של המודוס מעל אותו פדל: ${i('F')}, ${i('G')}, ${i('Am')}, ${i('Em')} ו־${i('C')}, האקורדים על הדרגות השלישית, הרביעית, החמישית, השנייה והשביעית של רה דורי.` }, play: [chord([65, 69, 72], 0.9), chord([67, 71, 74], 0.9), chord([69, 72, 76], 0.9)] },
      { say: { en: 'Because every note belongs to D dorian, every triad fits the D and A below it. F over D is Dm7, G over D adds the 4th and the 6th above the root.', he: `מכיוון שכל צליל שייך לרה דורי, כל משולש מתאים לרה ולה שמתחתיו. ${i('F')} מעל רה הוא ${i('Dm7')}, ${i('G')} מעל רה מוסיף את הקוורטה ואת הסקסטה מעל השורש.` }, play: [chord([...PEDAL_D, 65, 69, 72], 1.3), chord([...PEDAL_D, 67, 71, 74], 1.3)] },
      { say: { en: 'The comping rhythm leaves room: the beat, the and of 2, and 4. Silence between the chords is part of the sound, so do not fill it.', he: 'קצב הליווי משאיר מקום: הפעמה, ה־וְ של 2, ופעמה 4. השקט בין האקורדים הוא חלק מהצליל, ולכן לא ממלאים אותו.' } },
      { say: { en: 'This is the sound of So What from Kind of Blue (1959), which moves between D dorian and E flat dorian. Play the same level in every key.', he: `זה הצליל של ${i('So What')} מהאלבום ${i('Kind of Blue')} (${i('1959')}), שעובר בין רה דורי למי במול דורי. מנגנים את אותה רמה בכל סולם.` } },
      { say: { en: 'Keep the right hand around middle C and above. Stacks played too low sound muddy against the pedal, and the pedal needs room below them.', he: 'שומרים על יד ימין סביב דו האמצעי ומעלה. ערימות שמנוגנות נמוך מדי נשמעות עכורות מול הפדל, והפדל צריך מקום מתחתיהן.' } },
      { say: { en: 'Recap: one scale, a held root and 5th, quartal stacks or mode triads on a sparse rhythm.', he: 'לסיכום: סולם אחד, שורש וקווינטה מוחזקים, ערימות קוורטליות או משולשים של המודוס בקצב דליל.' } },
    ],
  },
  {
    id: 'solo-bass-roles',
    area: 'jazz',
    emoji: '',
    title: { en: 'Solo piano: three jobs for the left hand', he: 'פסנתר סולו: שלושה תפקידים ליד שמאל' },
    takeaway: { en: 'With no bass player the left hand is the bass. Three ways: a walking line, one note a beat; tenths, the root with the 3rd an octave up; a two-feel, root on 1 and 5th on 3.', he: 'בלי בסיסט יד שמאל היא הבס. שלוש דרכים: קו מהלך, צליל בכל פעמה; דצימות, השורש עם הטרצה אוקטבה למעלה; בשניים, שורש בפעמה 1 וקווינטה בפעמה 3.' },
    source: { class: 'J', ref: 'standard jazz solo-piano texts: walking, tenths and a two-feel in the left hand; guide tones in the right (Levine, The Jazz Piano Book)' },
    steps: [
      { say: { en: 'In solo piano there is no bassist, so the left hand plays the bass and the right hand plays the harmony. The left hand has three common jobs.', he: 'בפסנתר סולו אין בסיסט, ולכן יד שמאל מנגנת את הבס ויד ימין מנגנת את ההרמוניה. ליד שמאל שלושה תפקידים נפוצים.' } },
      { say: { en: 'First, walking: one note on every beat. The root, then chord tones, then a half step into the next root. Over Dm7: D, F, A, F sharp, into G.', he: `ראשון, הליכה: צליל בכל פעמה. השורש, אחר כך צלילי אקורד, ואז חצי טון אל השורש הבא. מעל ${i('Dm7')}: רה, פה, לה, פה דיאז, אל סול.` }, play: [{ kind: 'events', events: WALK_DM7, length: 2.2 }] },
      { say: { en: 'Second, tenths: the root and the 3rd an octave higher, together, on beats 1 and 3. Over Dm7 that is D and F. It is wide and full, and it sounds like a bass and an inner voice at once.', he: `שני, דצימות: השורש והטרצה אוקטבה למעלה, יחד, בפעמות 1 ו־3. מעל ${i('Dm7')} אלה רה ופה. זה רחב ומלא, ונשמע כמו בס וקול פנימי בבת אחת.` }, play: [{ kind: 'events', events: TENTHS_DM7, length: 2.0 }] },
      { say: { en: 'Third, a two-feel: the root on 1 and the 5th on 3, half notes, with the right hand answering on 2 and 4. It is the lightest of the three.', he: 'שלישי, בשניים: השורש בפעמה 1 והקווינטה בפעמה 3, חצאים, כשיד ימין עונה בפעמות 2 ו־4. זה הקל מבין השלושה.' }, play: [{ kind: 'events', events: TWOFEEL_DM7, length: 2.2 }] },
      { say: { en: 'Play it: each job through the same chord progression, the left hand as the bass and the right hand on guide tones or chord tones. The app checks both hands.', he: 'נגנו: כל תפקיד דרך אותו מהלך אקורדים, יד שמאל כבס ויד ימין על צלילים מנחים או צלילי אקורד. האפליקציה בודקת את שתי הידיים.' } },
    ],
    more: [
      { say: { en: 'Walking suits swing and a steady groove. Every beat is a note, so the pulse is clear and the right hand can play sparse guide tones: the 3rd and the 7th.', he: 'הליכה מתאימה לסווינג ולגרוב יציב. כל פעמה היא צליל, ולכן הדופק ברור ויד ימין יכולה לנגן צלילים מנחים דלילים: הטרצה והספטימה.' }, play: [{ kind: 'events', events: WALK_DM7, length: 2.2 }] },
      { say: { en: 'Tenths need a large hand. If you cannot reach a tenth, roll it, playing the root just before the 3rd; the sound is still a bass with its 3rd above.', he: 'דצימות דורשות יד גדולה. אם אי אפשר להגיע לדצימה, מגלגלים אותה ומנגנים את השורש רגע לפני הטרצה; הצליל עדיין בס עם טרצה מעליו.' } },
      { say: { en: 'The two-feel leaves the most room for the right hand. It fits ballads and slower tunes, and it can go into a walk when the music wants to move.', he: 'הצליל בשניים משאיר הכי הרבה מקום ליד ימין. הוא מתאים לבלדות ולשירים איטיים, ויכול לעבור להליכה כשהמוזיקה רוצה לנוע.' }, play: [{ kind: 'events', events: TWOFEEL_DM7, length: 2.2 }] },
      { say: { en: 'Choose a job for a whole chorus, then change at the next one. Switching every bar sounds like three players rather than one.', he: 'בוחרים תפקיד לכל חזרה שלמה, ומחליפים בחזרה הבאה. החלפה בכל תיבה נשמעת כמו שלושה נגנים ולא אחד.' } },
      { say: { en: 'Practise each job on one chord first, say Dm7, before the whole progression. Once the left hand does its job without looking, the right hand can add the guide tones.', he: `מתרגלים כל תפקיד קודם על אקורד אחד, למשל ${i('Dm7')}, לפני המהלך כולו. כשיד שמאל עושה את התפקיד בלי להסתכל, יד ימין יכולה להוסיף את הצלילים המנחים.` } },
      { say: { en: 'Recap: walking, tenths and a two-feel; the left hand is the bass; the right hand keeps guide tones or chord tones; one job for a chorus.', he: 'לסיכום: הליכה, דצימות ובשניים; יד שמאל היא הבס; יד ימין שומרת על צלילים מנחים או צלילי אקורד; תפקיד אחד לחזרה.' } },
    ],
  },
  {
    id: 'rit-a-tempo',
    area: 'rhythm',
    emoji: '',
    title: { en: 'Ritardando and a tempo', he: `${i('rit.')} ו־${i('a tempo')}` },
    takeaway: { en: 'A written rit. slows the beat gradually; a tempo returns to the first speed. The sixteenths stay even with each other: they stretch together with the beat, and snap back together.', he: `${i('rit.')} כתוב מאט את הפעמה בהדרגה; ${i('a tempo')} חוזר למהירות הראשונה. השש־עשריות נשארות אחידות זו לזו: הן מתארכות יחד עם הפעמה, וחוזרות יחד.` },
    source: { class: 'T', ref: 'standard theory and performance texts: ritardando, a tempo, tempo and the subdivision of the beat' },
    steps: [
      { say: { en: 'Ritardando, written rit., means slowing down gradually. A tempo means going back to the speed you had before. Both are written in the score, above the staff.', he: `${i('ritardando')}, שנכתב ${i('rit.')}, פירושו האטה הדרגתית. ${i('a tempo')} פירושו חזרה למהירות שהייתה קודם. שניהם כתובים בתווים, מעל החמשה.` }, play: [{ kind: 'events', events: RIT_SLOW, length: 5.0 }] },
      { say: { en: 'Listen: sixteenth notes, four to a beat, slow down over two bars and then return. The beat gets longer, and every sixteenth gets longer with it.', he: 'הקשיבו: שש־עשריות, ארבע בפעמה, מאטות לאורך שתי תיבות ואז חוזרות. הפעמה מתארכת, וכל שש־עשרית מתארכת איתה.' }, play: [{ kind: 'events', events: RIT_LINE, length: 6.0 }] },
      { say: { en: 'Keep the four notes of a beat even among themselves. A rit. changes the length of the beat, never the evenness inside it.', he: `${i('rit.')} משנה את אורך הפעמה, אף פעם לא את האחידות שבתוכה. שומרים על ארבעת הצלילים של הפעמה אחידים זה לזה.` }, play: [notes([60, 62, 64, 65], 0.15)] },
      { say: { en: 'Slow with the music, not before it. If you slow early, the left hand and the right hand part. At a tempo, return all at once, on the bar the score says.', he: `מאטים עם המוזיקה, לא לפניה. אם מאטים מוקדם, שתי הידיים נפרדות. ב־${i('a tempo')} חוזרים בבת אחת, בתיבה שהתווים אומרים.` }, play: [{ kind: 'events', events: RIT_BACK, length: 1.4 }] },
      { say: { en: 'Play it: sixteenths through a written rit. and the a tempo. The app moves the click with the music, and checks the notes and the evenness against it.', he: `נגנו: שש־עשריות דרך ${i('rit.')} כתוב וה־${i('a tempo')}. האפליקציה מזיזה את הקליק עם המוזיקה, ובודקת את הצלילים ואת האחידות מולו.` } },
    ],
    more: [
      { say: { en: 'A rit. usually sits at the end of a phrase or a piece, where the music relaxes. A word such as molto adds more, and poco a poco means little by little.', he: `${i('rit.')} נמצא בדרך כלל בסוף משפט או יצירה, במקום שבו המוזיקה נרגעת. מילה כמו ${i('molto')} מוסיפה עוד, ו־${i('poco a poco')} פירושו מעט מעט.` } },
      { say: { en: 'The opposite is accelerando, written accel., which speeds the beat up gradually. It is also cancelled by a tempo.', he: `ההפך הוא ${i('accelerando')}, שנכתב ${i('accel.')}, שמאיץ את הפעמה בהדרגה. גם אותו מבטל ${i('a tempo')}.` }, play: [{ kind: 'events', events: ACCEL, length: 3.2 }] },
      { say: { en: 'Do not mix it up with a fermata. A fermata holds one note or rest for longer than written, and the beat then restarts; a rit. stretches a stretch of bars.', he: `לא מתבלבלים עם פרמטה. פרמטה מחזיקה צליל או הפסקה אחת יותר מהכתוב, והפעמה מתחילה מחדש; ${i('rit.')} מותח קטע של תיבות.` } },
      { say: { en: 'To practise, play the passage at the slowest speed first, so the fingers are sure, then add the change of speed.', he: 'כדי לתרגל, מנגנים את הקטע קודם במהירות הנמוכה ביותר, כדי שהאצבעות יהיו בטוחות, ואז מוסיפים את שינוי המהירות.' }, play: [notes([60, 62, 64, 65], 0.3), notes([60, 62, 64, 65], 0.15)] },
      { say: { en: 'Practise the slowing in steps. Play the two bars at the written tempo, then each beat a little longer than the last, and listen that the four notes in a beat stay equal.', he: 'מתרגלים את ההאטה בשלבים. מנגנים את שתי התיבות בקצב הכתוב, ואז כל פעמה מעט ארוכה מקודמתה, ומקשיבים שארבעת הצלילים בפעמה נשארים שווים.' } },
      { say: { en: 'Recap: rit. slows gradually, a tempo goes back, the beat stretches and the notes inside it stay even, slow with the music and return together.', he: `לסיכום: ${i('rit.')} מאט בהדרגה, ${i('a tempo')} חוזר, הפעמה מתארכת והצלילים שבתוכה נשארים אחידים, מאטים עם המוזיקה וחוזרים יחד.` } },
    ],
  },
  {
    id: 'duplets-cut-time',
    area: 'rhythm',
    emoji: '',
    title: { en: 'Duplets, triplets and cut time', he: `דופלות, טריולות ו־${i('2/2')}` },
    takeaway: { en: 'A duplet puts two even notes in the time of three, in a compound metre. A triplet puts three in the time of two, in a simple metre. In 2/2 there are two half-note beats in a bar.', he: `דופלה שמה שני צלילים אחידים בזמן של שלושה, במשקל מורכב. טריולה שמה שלושה בזמן של שניים, במשקל פשוט. ב־${i('2/2')} יש שתי פעמות של חצי בתיבה.` },
    source: { class: 'T', ref: 'standard theory texts: tuplets (duplet in compound time, triplet in simple time), compound metre, 2/2 alla breve' },
    steps: [
      { say: { en: 'In 6/8 every beat is a dotted quarter, split into three eighths. A duplet puts two even notes in the place of those three. First three eighths, then the duplet.', he: `ב־${i('6/8')} כל פעמה היא רבע מנוקד, מחולק לשלוש שמיניות. דופלה שמה שני צלילים אחידים במקום השלושה. קודם שלוש שמיניות, ואז הדופלה.` }, play: [{ kind: 'events', events: THREE_EIGHTHS, length: 0.8 }, rest(0.3), { kind: 'events', events: DUPLET, length: 0.8 }] },
      { say: { en: 'In 2/4 every beat is a quarter, split into two eighths. A triplet puts three even notes in the place of those two. First two eighths, then the triplet.', he: `ב־${i('2/4')} כל פעמה היא רבע, מחולק לשתי שמיניות. טריולה שמה שלושה צלילים אחידים במקום השניים. קודם שתי שמיניות, ואז הטריולה.` }, play: [{ kind: 'events', events: TWO_EIGHTHS, length: 0.6 }, rest(0.3), { kind: 'events', events: TRIPLET, length: 0.6 }] },
      { say: { en: 'They are mirrors. A duplet is two in the time of three, a triplet is three in the time of two. Either way the beat does not move; only its slices change.', he: 'הן הפכים. דופלה היא שניים בזמן של שלושה, טריולה היא שלושה בזמן של שניים. בכל מקרה הפעמה לא זזה; רק החלוקה שלה משתנה.' } },
      { say: { en: 'Two more bars of the level. 12/8 is four beats a bar, each a dotted quarter. 2/2 has two beats a bar, each a half note, and is also called cut time or alla breve.', he: `עוד שני משקלים ברמה. ${i('12/8')} הוא ארבע פעמות בתיבה, כל אחת רבע מנוקד. ל־${i('2/2')} שתי פעמות בתיבה, כל אחת חצי, והוא נקרא גם ${i('cut time')} או ${i('alla breve')}.` }, play: [{ kind: 'events', events: HALF2, length: 2.0 }] },
      { say: { en: 'Play it: duplets and triplets among the straight notes, then 12/8 and 2/2. The app checks that the odd groups are even and fall inside their beat.', he: `נגנו: דופלות וטריולות בין הצלילים הישרים, ואז ${i('12/8')} ו־${i('2/2')}. האפליקציה בודקת שהקבוצות החריגות אחידות ושהן נופלות בתוך הפעמה שלהן.` } },
    ],
    more: [
      { say: { en: 'A tuplet is written with a number over a bracket or a beam: 2 for a duplet, 3 for a triplet. The number says how many notes take the place of the usual group.', he: 'טופלט נכתב עם מספר מעל סוגר או קורה: 2 לדופלה, 3 לטריולה. המספר אומר כמה צלילים תופסים את המקום של הקבוצה הרגילה.' } },
      { say: { en: 'Count a duplet against the three: say 1 2 3 in the left hand and play two notes on 1 and on 2 and a half. The duplet notes fall between the counts.', he: 'סופרים דופלה מול שלוש: אומרים 1 2 3 ביד שמאל ומנגנים שני צלילים על 1 ועל 2 וחצי. צלילי הדופלה נופלים בין הספירות.' }, play: [{ kind: 'events', events: DUPLET_VS, length: 0.8 }] },
      { say: { en: 'The usual slip is to play a duplet as two straight eighths, which is too short, or a triplet as a dotted figure. Hold the left hand steady and fit the notes under it.', he: 'הטעות הנפוצה היא לנגן דופלה כשתי שמיניות ישרות, וזה קצר מדי, או טריולה כדגם מנוקד. מחזיקים את יד שמאל יציבה ומתאימים את הצלילים מתחתיה.' } },
      { say: { en: 'In 2/2 the half note gets the beat, so a bar of 2/2 lasts as long as a bar of 4/4 at the same note speed, but it is felt as two.', he: `ב־${i('2/2')} החצי מקבל את הפעמה, ולכן תיבת ${i('2/2')} נמשכת כמו תיבת ${i('4/4')} באותה מהירות צלילים, אבל מרגישים אותה בשניים.` }, play: [{ kind: 'events', events: HALF2, length: 2.0 }] },
      { say: { en: 'Practise a duplet alone first. Tap three with the left hand, saying 1 2 3, and play two notes with the right: one on the 1 and one midway between 2 and 3.', he: 'מתרגלים דופלה קודם לבד. מקישים שלוש ביד שמאל, אומרים 1 2 3, ומנגנים שני צלילים ביד ימין: אחד על 1 ואחד באמצע בין 2 ל־3.' } },
      { say: { en: 'Recap: duplet is two in the time of three, triplet is three in the time of two, 12/8 is four dotted beats, 2/2 is two half-note beats.', he: `לסיכום: דופלה היא שניים בזמן של שלושה, טריולה היא שלושה בזמן של שניים, ${i('12/8')} הוא ארבע פעמות מנוקדות, ${i('2/2')} הוא שתי פעמות של חצי.` } },
    ],
  },
  {
    id: 'drop-two-four',
    area: 'jazz',
    emoji: '',
    title: { en: 'Drop 2 and 4', he: 'דרופ 2 ו־4' },
    takeaway: { en: 'Number the four notes of a close-position chord from the top. Drop 2 and 4 lowers the second and the fourth voice by an octave. In root position that puts the root and 5th below, the 3rd and 7th above.', he: 'מספרים את ארבעת הצלילים של אקורד במצב צמוד מלמעלה. דרופ 2 ו־4 מוריד את הקול השני והרביעי באוקטבה. במצב יסודי זה שם את השורש והקווינטה למטה, את הטרצה והספטימה למעלה.' },
    source: { class: 'J', ref: 'standard jazz voicing and arranging texts: close position, drop 2, drop 2 and 4 spreads of a four-note chord' },
    steps: [
      { say: { en: 'Start with a four-note chord in close position, all four notes within an octave. Cmaj7: C, E, G, B.', he: `מתחילים באקורד של ארבעה צלילים במצב צמוד, כל הארבעה בתוך אוקטבה. ${i('Cmaj7')}: דו, מי, סול, סי.` }, play: [chord(CMAJ7_CLOSE, 1.4)] },
      { say: { en: 'Number the voices from the top: B is 1, G is 2, E is 3, C is 4. Drop 2 would lower only G by an octave.', he: 'מספרים את הקולות מלמעלה: סי הוא 1, סול הוא 2, מי הוא 3, דו הוא 4. דרופ 2 היה מוריד רק את הסול באוקטבה.' } },
      { say: { en: 'Drop 2 and 4 lowers voice 2 and voice 4: G and C each go down an octave. The chord is now C, G, E, B from the bottom, a wide shape.', he: 'דרופ 2 ו־4 מוריד את קול 2 ואת קול 4: סול ודו יורדים כל אחד אוקטבה. האקורד הוא עכשיו דו, סול, מי, סי מלמטה, צורה רחבה.' }, play: [chord(CMAJ7_D24, 1.6)], show: { notes: CMAJ7_D24, chord: true } },
      { say: { en: 'Split it between the hands. The left hand takes the root and the 5th, the right hand takes the 3rd and the 7th, the notes that say what the chord is.', he: 'מחלקים בין הידיים. יד שמאל לוקחת את השורש ואת הקווינטה, יד ימין לוקחת את הטרצה ואת הספטימה, הצלילים שאומרים איזה אקורד זה.' }, play: [chord([48, 55], 1.0), chord([64, 71], 1.0)] },
      { say: { en: 'Play it: seventh chords in drop 2 and 4, up and down the scales of the level, with the left hand on the two lowest notes. The app checks every note.', he: 'נגנו: ספטאקורדים בדרופ 2 ו־4, למעלה ולמטה על הסולמות של הרמה, כשיד שמאל על שני הצלילים הנמוכים. האפליקציה בודקת כל צליל.' } },
    ],
    more: [
      { say: { en: 'The voicing is the same idea as drop 2, taken one step further. Drop 2 keeps the chord within less than an octave and a half; drop 2 and 4 spreads it over nearly two octaves.', he: 'הפריסה היא אותו רעיון כמו דרופ 2, צעד אחד הלאה. דרופ 2 שומר על האקורד בפחות מאוקטבה וחצי; דרופ 2 ו־4 פורס אותו על כמעט שתי אוקטבות.' } },
      { say: { en: 'The spread leaves room in the middle. With the root and 5th low and the 3rd and 7th above, the chord is clear and not muddy, even low on the keyboard.', he: 'הפריסה משאירה מקום באמצע. כשהשורש והקווינטה נמוכים והטרצה והספטימה מעליהם, האקורד ברור ולא מעורפל, גם נמוך על המקלדת.' }, play: [chord([55, 60, 64, 71], 1.3), chord(CMAJ7_D24, 1.5)] },
      { say: { en: 'Inverted chords are numbered the same way. Start from the close position of the inversion, number from the top, and lower voices 2 and 4.', he: 'אקורדים הפוכים ממוספרים באותה דרך. מתחילים מהמצב הצמוד של ההיפוך, מספרים מלמעלה, ומורידים את קולות 2 ו־4.' }, play: [chord([64, 67, 71, 72], 1.2), chord([52, 59, 67, 72], 1.4)] },
      { say: { en: 'The level uses the chords of the four key scales, so the shape moves with the scale. Learn the shape once and it follows the harmony.', he: 'הרמה משתמשת באקורדים של ארבעת סולמות המפתח, ולכן הצורה זזה עם הסולם. לומדים את הצורה פעם אחת והיא הולכת אחרי ההרמוניה.' } },
      { say: { en: 'Practise with the left hand alone, root and 5th, then the right hand alone, 3rd and 7th, then together. Each hand holds a simple two-note shape and the chord comes out clean.', he: 'מתרגלים עם יד שמאל לבד, שורש וקווינטה, אחר כך יד ימין לבד, טרצה וספטימה, ואז יחד. כל יד מחזיקה צורה פשוטה של שני צלילים והאקורד יוצא נקי.' } },
      { say: { en: 'Recap: close position, number from the top, lower voices 2 and 4 an octave, root and 5th in the left hand, 3rd and 7th in the right.', he: 'לסיכום: מצב צמוד, מספרים מלמעלה, מורידים את קולות 2 ו־4 באוקטבה, שורש וקווינטה ביד שמאל, טרצה וספטימה ביד ימין.' } },
    ],
  },
  {
    id: 'filled-octaves',
    area: 'jazz',
    emoji: '',
    title: { en: 'Filled octaves over a rootless left hand', he: 'אוקטבות ממולאות מעל יד שמאל בלי שורש' },
    takeaway: { en: 'An octave melody doubles a note an octave below with one hand; filled, a chord tone sits between the two. The left hand plays a rootless voicing underneath, so the chord is complete without a bass note.', he: 'מנגינה באוקטבות מכפילה צליל באוקטבה למטה ביד אחת; ממולאת, צליל אקורד יושב בין השניים. יד שמאל מנגנת מתחת פריסה בלי שורש, כך שהאקורד שלם גם בלי צליל בס.' },
    source: { class: 'J', ref: 'standard jazz piano texts: octave melody with chord tones filled between the octave, rootless left-hand voicings (Levine, The Jazz Piano Book)' },
    steps: [
      { say: { en: 'An octave melody is one hand playing a note and the same note an octave below it, thumb and little finger. It makes a line louder and bigger.', he: 'מנגינה באוקטבות היא יד אחת שמנגנת צליל ואת אותו צליל אוקטבה מתחתיו, אגודל וזרת. היא עושה קו חזק וגדול יותר.' }, play: [chord([60, 72], 1.0)] },
      { say: { en: 'To fill it, add a chord tone between the two. On C major: C, E, then C an octave up. The octave is the outline, the inner note gives it the chord.', he: 'כדי למלא אותה, מוסיפים צליל אקורד בין השניים. על דו מז׳ור: דו, מי, ואז דו אוקטבה למעלה. האוקטבה היא המתאר, והצליל הפנימי נותן לה את האקורד.' }, play: [chord([60, 72], 0.9), chord([60, 64, 72], 1.2)] },
      { say: { en: 'Under it the left hand plays a rootless voicing: the 3rd, 5th, 7th and 9th, or the 7th, 9th, 3rd and 5th, with no root. This is Dm7 in the left hand.', he: `מתחת יד שמאל מנגנת פריסה בלי שורש: טרצה, קווינטה, ספטימה ונונה, או ספטימה, נונה, טרצה וקווינטה, בלי שורש. זה ${i('Dm7')} ביד שמאל.` }, play: [chord(FILL_DM7.lh, 1.4)] },
      { say: { en: 'Put them together over ii-V-I. Dm7, G7, Cmaj7: a rootless voicing below, an octave with one chord tone inside above. The left hand moves by step.', he: `מחברים אותם על ${i('ii-V-I')}. ${i('Dm7')}, ${i('G7')}, ${i('Cmaj7')}: פריסה בלי שורש למטה, אוקטבה עם צליל אקורד אחד בפנים למעלה. יד שמאל זזה בצעדים.` }, play: [chord([...FILL_DM7.lh, ...FILL_DM7.rh], 1.4), chord([...FILL_G7.lh, ...FILL_G7.rh], 1.4), chord([...FILL_CMAJ7.lh, ...FILL_CMAJ7.rh], 1.8)] },
      { say: { en: 'Play it: the octave with one inner chord tone in the right hand, the rootless voicing in the left, through ii-V-I. The app checks every note of both hands.', he: `נגנו: האוקטבה עם צליל אקורד אחד בפנים ביד ימין, הפריסה בלי שורש ביד שמאל, דרך ${i('ii-V-I')}. האפליקציה בודקת כל צליל בשתי הידיים.` } },
    ],
    more: [
      { say: { en: 'The octave notes are the strong ones and the inner note is lighter. Press the thumb and little finger, and let the middle finger touch its note softly.', he: 'צלילי האוקטבה חזקים והצליל הפנימי קל יותר. לוחצים באגודל ובזרת, ונותנים לאצבע האמצעית לגעת בצליל שלה ברכות.' } },
      { say: { en: 'Choose the inner tone from the chord: the 3rd, 5th or 7th. Pick the one that keeps the inner voice moving by the smallest step from chord to chord.', he: 'בוחרים את הצליל הפנימי מתוך האקורד: הטרצה, הקווינטה או הספטימה. בוחרים את זה ששומר על הקול הפנימי בצעד הקטן ביותר מאקורד לאקורד.' }, play: [chord([60, 72], 0.9), chord([60, 64, 72], 1.0), chord([60, 67, 72], 1.0)] },
      { say: { en: 'Rootless voicings leave out the root because the bass, or the listener, supplies it. In solo piano the filled octave is a big sound, so use it for a climax, not all through.', he: 'פריסות בלי שורש משמיטות את השורש כי הבס, או המאזין, משלים אותו. בפסנתר סולו האוקטבה הממולאת היא צליל גדול, ולכן משתמשים בה לשיא, לא לאורך כל הדרך.' } },
      { say: { en: 'The two left-hand types alternate: the one with the 3rd at the bottom, then the one with the 7th at the bottom, so the left hand moves little from chord to chord.', he: 'שני סוגי יד שמאל מתחלפים: זה עם הטרצה למטה, ואחר כך זה עם הספטימה למטה, כך שיד שמאל זזה מעט מאקורד לאקורד.' }, play: [chord(FILL_DM7.lh, 1.1), chord(FILL_G7.lh, 1.1), chord(FILL_CMAJ7.lh, 1.4)] },
      { say: { en: 'Keep the wrist loose and the octave relaxed; an octave held with a tight hand tires quickly. Let the hand span the octave and let the fingers rest on the keys.', he: 'שומרים על שורש כף היד רפוי ועל האוקטבה רגועה; אוקטבה שמוחזקת ביד מתוחה מתעייפת מהר. נותנים ליד לפרוש את האוקטבה ולאצבעות לנוח על המקשים.' } },
      { say: { en: 'Recap: octave in the right hand, a chord tone inside, a rootless voicing in the left, move by step through ii-V-I.', he: `לסיכום: אוקטבה ביד ימין, צליל אקורד בפנים, פריסה בלי שורש ביד שמאל, זזים בצעדים דרך ${i('ii-V-I')}.` } },
    ],
  },
  // AUDIT-PIANO-READY S4: the Touch · articulation steps at Levels 1-3 (control-22, -23, -31…34)
  {
    id: 'slurs-and-dots',
    area: 'play',
    emoji: '',
    title: { en: 'Slurs and staccato dots', he: 'קשתות ונקודות סטקטו' },
    takeaway: { en: 'A curved line joins the notes under it; a dot over a note makes it short. The touch stays the same in every key, major or minor.', he: 'קו מעוגל מחבר את הצלילים שמתחתיו; נקודה מעל צליל הופכת אותו לקצר. המגע נשאר זהה בכל סולם, מז׳ור או מינור.' },
    source: { class: 'I', ref: 'standard piano technique and notation texts: slurs, staccato dots, legato and staccato touch over a scale' },
    steps: [
      { say: { en: 'A curved line over notes is a slur: play them joined, each key coming up as the next goes down. A dot over a note is staccato: short and light, and the key comes up at once.', he: 'קו מעוגל מעל צלילים הוא קשת: מנגנים אותם מחוברים, כל קליד עולה כשהבא יורד. נקודה מעל צליל פירושה סטקטו: קצר וקל, והקליד עולה מיד.' }, play: [ev(SLUR_RUN, 2.4), rest(0.3), ev(DOT_RUN, 2.0)], show: { text: { en: 'slur = joined · dot = short', he: 'קשת = מחובר · נקודה = קצר' } } },
      { say: { en: 'A two-note slur joins a pair. Play the first note, join it to the second, and lift gently at the end of the second before the next pair starts.', he: 'קשת של שני צלילים מחברת זוג. מנגנים את הצליל הראשון, מחברים אותו לשני, ומרימים בעדינות בסוף השני לפני שהזוג הבא מתחיל.' }, play: [ev(PAIRS, 2.4)] },
      { say: { en: 'In a group of four the touch can change inside the group: two joined and two with dots, or three joined and one dot. Read the marks before you play.', he: 'בקבוצה של ארבעה המגע יכול להשתנות בתוך הקבוצה: שניים מחוברים ושניים עם נקודות, או שלושה מחוברים ונקודה אחת. קוראים את הסימנים לפני שמנגנים.' }, play: [ev(TWO_TWO, 2.6)] },
      { say: { en: 'One octave is eight notes, with the same touch going up and coming down. In a minor key the notes change and the touch stays the same.', he: 'אוקטבה אחת היא שמונה צלילים, באותו מגע בעלייה ובירידה. בסולם מינורי הצלילים משתנים והמגע נשאר זהה.' }, play: [notes([60, 62, 63, 65, 67, 68, 71, 72], 0.3)] },
      { say: { en: 'Play it: slow first, then on the tempo ladder. A MIDI keyboard measures how long each key is held: joined notes stay down until the next one starts, notes with dots are released quickly.', he: `נגנו: קודם לאט, ואז בסולם הטמפו. מקלדת ${i('MIDI')} מודדת כמה זמן כל קליד מוחזק: צלילים מחוברים נשארים למטה עד שהבא מתחיל, צלילים עם נקודות משתחררים מהר.` } },
    ],
    more: [
      { say: { en: 'The lift at the end of a slur is part of the phrase, like a breath. The last note of the slur is a little lighter than the first.', he: 'ההרמה בסוף קשת היא חלק מהמשפט, כמו נשימה. הצליל האחרון בקשת קל מעט מהראשון.' }, play: [ev(PAIRS, 2.4)] },
      { say: { en: 'The usual slip is a dot played as long as a joined note, or a slur that breaks in the middle. Play the group slowly and listen to where each note ends.', he: 'הטעות הרגילה היא נקודה שמנוגנת ארוכה כמו צליל מחובר, או קשת שנשברת באמצע. מנגנים את הקבוצה לאט ומקשיבים איפה כל צליל נגמר.' } },
      { say: { en: 'For a slur, let the arm weight roll from one key into the next: drop onto the first note, then let the hand float up as the second one sounds. Each joined note should be a little softer than the one before it.', he: 'בקשת, נותנים למשקל הזרוע להתגלגל מקליד אחד לבא: נוחתים על הצליל הראשון, ואז נותנים ליד לצוף למעלה כשהשני נשמע. כל צליל מחובר צריך להיות מעט רך יותר מקודמו.' }, play: [ev(SLUR_RUN, 2.4)] },
      { say: { en: 'A dot does not mean fast. The tempo stays the same; the dot only says how soon the key comes up. Touch the key, bounce off it at once, and let the next note start exactly on its beat.', he: 'נקודה לא אומרת מהר. הקצב נשאר זהה; הנקודה רק אומרת כמה מהר הקליד עולה. נוגעים בקליד, קופצים ממנו מיד, ונותנים לצליל הבא להתחיל בדיוק בפעמה שלו.' }, play: [ev(DOT_RUN, 2.0)] },
      { say: { en: 'Practise the same scale three ways: all joined, all with dots, then two joined and two with dots. Listen for the difference between the three. The notes are the same; only the touch changes.', he: 'מתרגלים את אותו סולם בשלוש דרכים: הכול מחובר, הכול עם נקודות, ואז שניים מחוברים ושניים עם נקודות. מקשיבים להבדל בין השלושה. הצלילים זהים; רק המגע משתנה.' }, play: [ev(TWO_TWO, 2.6)] },
      { say: { en: 'Recap: a curve joins, a dot shortens; a pair is joined and lifted; a group of four can mix both; the touch is the same in major and minor.', he: 'לסיכום: קו מחבר, נקודה מקצרת; זוג מחובר ומורם; קבוצה של ארבעה יכולה לשלב את שניהם; המגע זהה במז׳ור ובמינור.' } },
    ],
  },
];
