// The course opener (~50 s, six scenes) and the unit opener (~18 s, three scenes): docs/openers-prototype.html, owner
// 2026-11-18 ("הדוגמה לפתיח מהממת"). This file is the copy and the sounds, per course and per unit theme; the film
// itself is src/ui/Opener.tsx. Rules: few words a line, Hebrew first, a mature tone, no emoji, only theory that is
// certainly true. Stations are the course's real path structure (unit themes for Ear, technique / vocal families
// and jazz topics for the others) — tests/openers.test.ts checks every reference exists.
//
// Seen flags live in Settings.openers (synced with the rest of the settings): an opener never shows twice on its own.
import type { CourseId } from '../engine/courses';
import type { PercKind, NoteEvent } from '../engine/lesson';
import type { Section } from '../engine/path';
import { ladderOf, entryRow, type SelfReport } from '../engine/courseStart';
import type { TrackId } from '../engine/styles';
import { pdNotes, pdPiece } from './classicalPD';
import type { GlyphKind } from '../ui/Glyph';
import { TOPIC_GROUPS } from '../engine/topicGroups';
import { countNoun } from '../engine/plural';
import { COURSE_DEFS } from '../engine/registry';

export type T2 = { he: string; en: string };

// ---------------------------------------------------------------- sounds (played by the app's piano / kit engine)

/** A note: midi, start (s), duration (s), velocity (0..1). */
export type Ev = [number, number, number, number?];
/** A drum hit: kind, start (s), velocity. */
export type Hit = [PercKind, number, number?];
/** A short sound: notes on the piano (or hummed: a sung answer), hits on the kit. */
export interface Snd {
  n?: Ev[];
  p?: Hit[];
  hum?: boolean;
  bass?: boolean;
}

/** A chord, lightly rolled. */
export const ch = (ms: number[], t = 0, d = 0.8, v = 0.55, roll = 0.012): Ev[] => ms.map((m, i) => [m, t + i * roll, d, v * (i === 0 ? 0.9 : 0.75)]);
/** A line of notes, `step` seconds apart. */
export const line = (ms: number[], step = 0.3, d = 0.3, v = 0.62, t0 = 0): Ev[] => ms.map((m, i) => [m, t0 + i * step, d, v]);
const hits = (pattern: [PercKind, number][], step: number, v = 0.85): Hit[] => pattern.map(([k, i]) => [k, i * step, v]);
const snd = (...parts: (Ev[] | Snd)[]): Snd => {
  const out: Snd = { n: [] };
  for (const p of parts) {
    if (Array.isArray(p)) out.n!.push(...p);
    else {
      if (p.n) out.n!.push(...p.n);
      if (p.p) out.p = [...(out.p ?? []), ...p.p];
      if (p.hum) out.hum = true;
      if (p.bass) out.bass = true;
    }
  }
  return out;
};

/** The events and length of a sound, for PianoEngine.play. */
export function sndEvents(s: Snd): { events: NoteEvent[]; length: number } {
  const events: NoteEvent[] = [];
  for (const [midi, start, duration, velocity] of s.n ?? []) events.push({ midi, start, duration, velocity: velocity ?? 0.6, ...(s.hum ? { inst: 'hum' as const } : s.bass ? { inst: 'bass' as const } : {}) });
  for (const [perc, start, velocity] of s.p ?? []) events.push({ midi: 60, start, duration: 0.2, velocity: velocity ?? 0.85, perc });
  const length = events.reduce((a, e) => Math.max(a, e.start + e.duration), 0) + 0.4;
  return { events, length };
}

// ---------------------------------------------------------------- the course opener

export interface Station {
  /** What on the real path it stands for: an Ear unit theme, a technique / vocal family, or a topic. */
  ref: { theme?: string; family?: string; topic?: string };
  /** The symbol (else the family's / topic's own path symbol). */
  glyph?: GlyphKind;
  name: T2;
  desc: T2;
  say: T2;
  snd: Snd;
}

export interface HookCard {
  label: T2;
  badge?: string;
  snd: Snd;
}

export interface HowDemo {
  title: T2;
  lead: T2;
  /** 'choice': two answers, one lights as each sound plays; 'play': the notes / hits you play light up as you play them. */
  kind: 'choice' | 'play';
  prompt: T2;
  opts?: [T2, T2];
  /** Choice: the right option (0 / 1). */
  answer?: number;
  /** Choice: the small "say …" line under each option. */
  sayOpt?: [T2, T2];
  /** Play: the chips that light up in turn. */
  chips?: T2[];
  /** The demo, in order: which option / chip lights (null = none), the sound, how long it lasts (ms). */
  steps: { light: number | null; snd: Snd; ms: number }[];
  /** What the player said / played, shown before the feedback (choice). */
  said?: T2;
  fb: T2;
  says: [T2, T2, T2];
}

export interface CourseOpenerDef {
  hook: { eyebrow: T2; ask: T2; promise: T2; lead: T2; cards: HookCard[]; say1: T2; say2: T2 };
  road: { title: T2; lead: T2; say: T2; then: T2; thenSay: T2; stations: Station[] };
  how: HowDemo;
  /** One short line under each rung of the course's ladder (courseStart.ts LADDER). */
  rungs: [T2, T2, T2, T2];
}

const EAR_THEME_GLYPH: Record<string, GlyphKind> = { basics: 'contour', home: 'tune', steps: 'intervals', colour: 'features', pulse: 'pulse', chords: 'chords', memory: 'memory', harmony: 'prog', groove: 'groove', read: 'sight', sound: 'eq', symmetry: 'tonnetz', posttonal: 'intervals', barry: 'sixdim', reharm: 'reharm', jazz: 'prog', world: 'scales' };
export const themeGlyph = (theme: string | undefined): GlyphKind => EAR_THEME_GLYPH[theme ?? ''] ?? 'ear';

// Shared demo sounds
const C4 = 60;
/** The riff of Low Road Blues (our own tune, songbook 'low-road-blues'), swung: C, E–G on a swung 8th pair, A, G. */
const LOW_ROAD_RIFF: Ev[] = [[60, 0, 0.32, 0.55], [64, 0.36, 0.2, 0.5], [67, 0.6, 0.1, 0.5], [69, 0.72, 0.3, 0.55], [67, 1.08, 0.5, 0.55]];
const NOTE_HIGHER: HowDemo = {
  title: { he: 'מקשיבים. עונים. יודעים.', en: 'Listen. Answer. Know.' },
  lead: { he: 'תשובה בקול או בלחיצה. בלי להקליד.', en: 'Answer out loud or with a tap. No typing.' },
  kind: 'choice',
  prompt: { he: 'איזה צליל גבוה יותר?', en: 'Which note is higher?' },
  opts: [{ he: 'הראשון', en: 'First' }, { he: 'השני', en: 'Second' }],
  sayOpt: [{ he: 'אמרו ״ראשון״', en: 'say “first”' }, { he: 'אמרו ״שני״', en: 'say “second”' }],
  answer: 1,
  steps: [
    { light: 0, snd: { n: line([C4], 0.3, 0.6, 0.75) }, ms: 700 },
    { light: 1, snd: { n: line([67], 0.3, 0.7, 0.75) }, ms: 800 },
  ],
  said: { he: '״השני״', en: '“Second”' },
  fb: { he: 'נכון. קפיצה של קווינטה למעלה.', en: 'Right. It leapt up a fifth.' },
  says: [{ he: 'מקשיבים,', en: 'You listen,' }, { he: 'עונים בקול או בלחיצה,', en: 'answer out loud or with a tap,' }, { he: 'ומיד יודעים אם צדקתם.', en: 'and know right away if you were right.' }],
};
const PLAY_SAYS = (what: T2): [T2, T2, T2] => [{ he: 'מקשיבים,', en: 'You listen,' }, what, { he: 'והאפליקציה שומעת אם זה נקי ובזמן.', en: 'and the app hears if it was clean and in time.' }];

export const COURSE_OPENERS: Record<CourseId, CourseOpenerDef> = {
  ear: {
    hook: {
      eyebrow: { he: 'קורס שמיעה ותיאוריה', en: 'Ear & theory course' },
      ask: { he: 'מה מוזיקאי שומע?', en: 'What does a musician hear?' },
      promise: { he: 'בסוף הקורס, גם אתם.', en: 'By the end of this course, so will you.' },
      lead: { he: 'אקורדים, כיוון המנגינה, והבית. הכול מהאוזן.', en: 'The chords, where the tune goes, and home. All by ear.' },
      cards: [
        { label: { he: 'C', en: 'C' }, badge: '1', snd: { n: ch([48, 60, 64, 67, 72]) } },
        { label: { he: 'G', en: 'G' }, badge: '5', snd: { n: ch([43, 59, 62, 67, 71]) } },
        { label: { he: 'Am', en: 'Am' }, badge: '6', snd: { n: ch([45, 60, 64, 69, 72]) } },
        { label: { he: 'F', en: 'F' }, badge: '4', snd: { n: ch([41, 60, 65, 69, 72]) } },
      ],
      say1: { he: 'מוזיקאי שומע שיר, ויודע מה קורה בו: אילו אקורדים, לאן המנגינה הולכת, ואיפה הבית.', en: 'A musician hears a song and knows what is going on: which chords, where the tune goes, and where home is.' },
      say2: { he: 'בקורס הזה, גם אתם תשמעו את זה.', en: 'In this course, you will learn to hear it too.' },
    },
    road: {
      title: { he: 'חמש תחנות, ואז רחוק יותר', en: 'Five stops, then further' },
      lead: { he: 'כל יחידה מוסיפה שכבה למה שהאוזן כבר יודעת.', en: 'Each unit adds a layer to what your ear already knows.' },
      say: { he: 'הדרך בנויה מתחנות.', en: 'The road is built from stops.' },
      then: { he: 'ומשם: זיכרון, גרוב, קריאה, ועד הרמוניה של ג׳אז', en: 'Then memory, groove, reading, and on to jazz harmony' },
      thenSay: { he: 'ומשם, עד ההרמוניה של ג׳אז.', en: 'And from there, all the way to jazz harmony.' },
      stations: [
        { ref: { topic: 'basics-highlow' }, glyph: 'contour', name: { he: 'צעדים ראשונים', en: 'First steps' }, desc: { he: 'גבוה ונמוך, חזק וחלש, דופק', en: 'High and low, loud and soft, pulse' }, say: { he: 'מתחילים מהבסיס: גבוה ונמוך, חזק וחלש, ודופק.', en: 'You start with the basics: high and low, loud and soft, and the pulse.' }, snd: snd(line([60, 64, 67, 72], 0.17, 0.25)) },
        { ref: { theme: 'steps' }, glyph: 'intervals', name: { he: 'צעדים וקפיצות', en: 'Steps & leaps' }, desc: { he: 'המרחק בין שני צלילים', en: 'The distance between two notes' }, say: { he: 'צעדים וקפיצות.', en: 'Steps and leaps.' }, snd: snd([[60, 0, 0.35, 0.6], [62, 0.3, 0.35, 0.6], [67, 0.62, 0.6, 0.7]]) },
        { ref: { theme: 'chords' }, glyph: 'chords', name: { he: 'מה זה אקורד', en: 'What a chord is' }, desc: { he: 'כמה צלילים ביחד', en: 'Several notes together' }, say: { he: 'אקורד הוא כמה צלילים ביחד.', en: 'A chord is several notes together.' }, snd: snd(line([48, 52, 55], 0.17, 0.35), ch([48, 52, 55], 0.55, 0.8, 0.5)) },
        // Curriculum flow (2026-11-19): major / minor is the next new idea after "What is a chord?" (one idea per unit).
        { ref: { theme: 'colour' }, glyph: 'features', name: { he: 'מז׳ור ומינור', en: 'Major & minor' }, desc: { he: 'אקורד בהיר או כהה', en: 'A bright chord or a dark one' }, say: { he: 'יש אקורדים בהירים, ויש כהים.', en: 'Some chords sound bright, some dark.' }, snd: snd(ch([48, 60, 64, 67], 0, 0.55, 0.5), ch([48, 60, 63, 67], 0.62, 0.7, 0.5)) },
        { ref: { theme: 'harmony' }, glyph: 'prog', name: { he: 'הרמוניה בתנועה', en: 'Harmony moves' }, desc: { he: 'המהלכים של שירים אמיתיים', en: 'The changes in real songs' }, say: { he: 'ובסוף, ההרמוניה של שירים אמיתיים.', en: 'And then the harmony of real songs.' }, snd: snd(ch([50, 60, 65, 69], 0, 0.45, 0.5), ch([43, 59, 65, 71], 0.42, 0.42, 0.5), ch([48, 59, 64, 67], 0.84, 0.7, 0.5)) },
      ],
    },
    how: NOTE_HIGHER,
    rungs: [
      { he: 'גבוה ונמוך, חזק וחלש, דופק', en: 'High and low, loud and soft, pulse' },
      { he: 'מרווחים, מז׳ור ומינור', en: 'Intervals, major and minor' },
      { he: 'מהלכים, הכתבה, ספטאקורדים', en: 'Progressions, dictation, sevenths' },
      { he: 'ii–V–I, מודולציות, שמיעה פנימית', en: 'ii–V–I, modulation, inner hearing' },
    ],
  },
  keys: {
    hook: {
      eyebrow: { he: 'קורס פסנתר וקלידים', en: 'Piano & keys course' },
      ask: { he: 'מה הידיים של פסנתרן יודעות?', en: 'What do a pianist’s hands know?' },
      promise: { he: 'בסוף הקורס, גם שלכם.', en: 'By the end of this course, so will yours.' },
      lead: { he: 'בלוז ג׳אז, מהאוזן ומהיד, עם להקה.', en: 'A jazz blues, by ear and by hand, with a band.' },
      cards: [
        { label: { he: 'F7', en: 'F7' }, badge: 'I', snd: { n: ch([41, 57, 63]) } },
        { label: { he: 'B♭7', en: 'B♭7' }, badge: 'IV', snd: { n: ch([46, 56, 62]) } },
        { label: { he: 'F7', en: 'F7' }, badge: 'I', snd: { n: ch([41, 57, 63]) } },
        { label: { he: 'C7', en: 'C7' }, badge: 'V', snd: { n: ch([48, 58, 64]) } },
      ],
      say1: { he: 'פסנתרן מנגן בלוז עם להקה, ושלושה צלילים ביד שמאל מספיקים לו.', en: 'A pianist plays a blues with the band, and three notes in the left hand are enough.' },
      say2: { he: 'בקורס הזה, גם אתם תנגנו את זה.', en: 'In this course, you will play it too.' },
    },
    road: {
      title: { he: 'חמש תחנות, ואז רחוק יותר', en: 'Five stops, then further' },
      lead: { he: 'כל יחידה: טכניקה, אוזן וקריאה, קצת מכל אחד.', en: 'Every unit: technique, ear and reading, a little of each.' },
      say: { he: 'הדרך בנויה מתחנות.', en: 'The road is built from stops.' },
      // SPEC-SCALE-SWITCHING §6.6: the advanced goal "switch scales mid-line, in time, in all 12 keys"
      then: { he: 'ומשם: סטנדרטים, מעבר בין סולמות באמצע קו בכל 12 הסולמות, הרמוניית האריס בפסגה וקווים בטמפו', en: 'Then standards, switching scales mid-line in all 12 keys, Harris harmony at the top and lines at tempo' },
      thenSay: { he: 'ומשם, לעבור בין סולמות באמצע קו, בזמן, בכל 12 הסולמות, ועד הרמוניית האריס וקווים בטמפו.', en: 'And from there, switching scales mid-line, in time, in all 12 keys, up to Harris harmony and lines at tempo.' },
      stations: [
        { ref: { family: 'k-first' }, name: { he: 'צעדים ראשונים', en: 'First steps' }, desc: { he: 'ישיבה, אצבעות, חמש אצבעות בדו', en: 'Posture and five fingers in C' }, say: { he: 'מתחילים בצעדים ראשונים ליד הפסנתר.', en: 'You start with first steps at the piano.' }, snd: { n: line([60, 62, 64, 65, 67], 0.16, 0.25) } },
        { ref: { family: 'fingers' }, name: { he: 'עצמאות אצבעות', en: 'Finger independence' }, desc: { he: 'כל אצבע לבד', en: 'Every finger on its own' }, say: { he: 'עצמאות אצבעות.', en: 'Finger independence.' }, snd: { n: line([60, 64, 62, 65, 64, 67], 0.13, 0.2) } },
        { ref: { family: 'k-ear' }, name: { he: 'אוזן של פסנתרן', en: 'Pianist’s ear' }, desc: { he: 'לשמוע ולנגן בחזרה', en: 'Hear it, play it back' }, say: { he: 'אוזן של פסנתרן.', en: 'A pianist’s ear.' }, snd: { n: line([67, 64, 60], 0.3, 0.4) } },
        // SPEC-JAZZ-FOLD: the left hand's accompaniment (Alberti, pop, boogie) — open to every player; the jazz shells
        // (k-lh) come with the jazz station.
        { ref: { family: 'accomp' }, name: { he: 'יד שמאל', en: 'The left hand' }, desc: { he: 'בס וליווי', en: 'Bass and accompaniment' }, say: { he: 'יד שמאל: בס וליווי.', en: 'The left hand: bass and accompaniment.' }, snd: snd(line([41], 0.3, 0.8, 0.6), ch([45, 52], 0.4, 0.8, 0.5)) },
        { ref: { family: 'scales' }, name: { he: 'סולמות וארפג׳ים', en: 'Scales & arpeggios' }, desc: { he: 'בכל שנים־עשר הסולמות', en: 'In all twelve keys' }, say: { he: 'וסולמות, בכל שנים־עשר הסולמות.', en: 'And scales, in all twelve keys.' }, snd: { n: line([60, 62, 64, 65, 67, 69, 71, 72], 0.1, 0.18) } },
      ],
    },
    how: {
      title: { he: 'מקשיבים. מנגנים. יודעים.', en: 'Listen. Play. Know.' },
      lead: { he: 'מקלדת MIDI או המיקרופון שומעים כל צליל.', en: 'A MIDI keyboard or the microphone hears every note.' },
      kind: 'play',
      prompt: { he: 'נגנו דו, מי, סול', en: 'Play C, E, G' },
      chips: [{ he: 'דו', en: 'C' }, { he: 'מי', en: 'E' }, { he: 'סול', en: 'G' }],
      steps: [
        { light: 0, snd: { n: line([60], 0.3, 0.5) }, ms: 450 },
        { light: 1, snd: { n: line([64], 0.3, 0.5) }, ms: 450 },
        { light: 2, snd: { n: line([67], 0.3, 0.7) }, ms: 650 },
      ],
      fb: { he: 'נקי ובזמן. שלושה מתוך שלושה.', en: 'Clean and in time. Three of three.' },
      says: PLAY_SAYS({ he: 'מנגנים על הפסנתר,', en: 'play it on the piano,' }),
    },
    rungs: [
      { he: 'ידיים, אצבעות, קריאה', en: 'Hands, fingers, reading' },
      { he: 'קולות שלד ובלוז', en: 'Shells and the blues' },
      { he: 'סטנדרטים עם להקה', en: 'Standards with a band' },
      { he: 'ריהרמוניזציה ובארי האריס', en: 'Reharmonization, Barry Harris' },
    ],
  },
  guitar: {
    hook: {
      eyebrow: { he: 'קורס גיטרה', en: 'Guitar course' },
      ask: { he: 'מה גיטריסט עושה בלהקה?', en: 'What does a guitarist do in a band?' },
      promise: { he: 'בסוף הקורס, גם אתם.', en: 'By the end of this course, so will you.' },
      lead: { he: 'אקורדים בזמן, ריפים, ואז ליווי ג׳אז.', en: 'Chords in time, riffs, then jazz comping.' },
      cards: [
        { label: { he: 'A', en: 'A' }, badge: 'I', snd: { n: ch([45, 52, 57, 61, 64], 0, 0.8, 0.55, 0.02) } },
        { label: { he: 'D', en: 'D' }, badge: 'IV', snd: { n: ch([50, 57, 62, 66], 0, 0.8, 0.55, 0.02) } },
        { label: { he: 'E', en: 'E' }, badge: 'V', snd: { n: ch([40, 47, 52, 56, 59, 64], 0, 0.8, 0.55, 0.02) } },
        { label: { he: 'A', en: 'A' }, badge: 'I', snd: { n: ch([45, 52, 57, 61, 64], 0, 0.8, 0.55, 0.02) } },
      ],
      say1: { he: 'גיטריסט מחזיק את הלהקה: אקורד נכון, בדיוק בזמן.', en: 'A guitarist holds the band together: the right chord, right on time.' },
      say2: { he: 'בקורס הזה, גם אתם תנגנו ככה.', en: 'In this course, you will play like that too.' },
    },
    road: {
      title: { he: 'חמש תחנות, ואז רחוק יותר', en: 'Five stops, then further' },
      lead: { he: 'כל יחידה: טכניקה, צוואר הגיטרה והאוזן.', en: 'Every unit: technique, the neck and your ear.' },
      say: { he: 'הדרך בנויה מתחנות.', en: 'The road is built from stops.' },
      then: { he: 'ומשם: סקוונסים, הרמוניית האריס בפסגה וקווים בטמפו', en: 'Then sequences, Harris harmony at the top and lines at tempo' },
      thenSay: { he: 'ומשם, עד הרמוניית האריס וקווים בטמפו.', en: 'And from there, up to Harris harmony and lines at tempo on the neck.' },
      stations: [
        { ref: { family: 'g-first' }, name: { he: 'צעדים ראשונים', en: 'First steps' }, desc: { he: 'כיוון, אחיזה, מיתרים פתוחים', en: 'Tuning, holding, open strings' }, say: { he: 'מתחילים בצעדים ראשונים.', en: 'You start with first steps.' }, snd: { n: line([40, 45, 50, 55, 59, 64], 0.14, 0.5, 0.5) } },
        { ref: { family: 'g-chords' }, name: { he: 'אקורדים והחלפות', en: 'Chords & changes' }, desc: { he: 'אקורדים פתוחים, החלפות בזמן', en: 'Open chords, changes in time' }, say: { he: 'אקורדים והחלפות.', en: 'Chords and changes.' }, snd: snd(ch([45, 52, 57, 61, 64], 0, 0.5, 0.5, 0.02), ch([50, 57, 62, 66], 0.55, 0.7, 0.5, 0.02)) },
        { ref: { family: 'g-rhythm' }, name: { he: 'גיטרה קצבית', en: 'Rhythm guitar' }, desc: { he: 'פריטה למטה ולמעלה', en: 'Down and up strums' }, say: { he: 'גיטרה קצבית.', en: 'Rhythm guitar.' }, snd: snd(ch([45, 52, 57, 61, 64], 0, 0.2, 0.5, 0.01), ch([57, 61, 64], 0.25, 0.15, 0.35, 0.01), ch([45, 52, 57, 61, 64], 0.5, 0.2, 0.5, 0.01), ch([57, 61, 64], 0.75, 0.3, 0.35, 0.01)) },
        { ref: { family: 'g-riff' }, name: { he: 'ריפים', en: 'Riffs' }, desc: { he: 'צלילים בודדים ואקורדי פאוור', en: 'Single notes and power chords' }, say: { he: 'ריפים.', en: 'Riffs.' }, snd: { n: line([40, 40, 43, 45, 40, 47, 45], 0.14, 0.14, 0.6) } },
        { ref: { family: 'g-scales' }, name: { he: 'סולמות על הצוואר', en: 'Scales on the neck' }, desc: { he: 'פנטטוני ועוד', en: 'Pentatonic and more' }, say: { he: 'וסולמות על הצוואר.', en: 'And scales on the neck.' }, snd: { n: line([45, 48, 50, 52, 55, 57], 0.13, 0.2) } },
      ],
    },
    how: {
      title: { he: 'מקשיבים. מנגנים. יודעים.', en: 'Listen. Play. Know.' },
      lead: { he: 'המיקרופון שומע את הגיטרה, בלי כבלים.', en: 'The microphone hears your guitar. No cables.' },
      kind: 'play',
      prompt: { he: 'פרטו לה, ואז רה', en: 'Strum A, then D' },
      chips: [{ he: 'A', en: 'A' }, { he: 'D', en: 'D' }],
      steps: [
        { light: 0, snd: { n: ch([45, 52, 57, 61, 64], 0, 0.7, 0.55, 0.02) }, ms: 700 },
        { light: 1, snd: { n: ch([50, 57, 62, 66], 0, 0.8, 0.55, 0.02) }, ms: 800 },
      ],
      fb: { he: 'בזמן עם הלהקה.', en: 'In time with the band.' },
      says: PLAY_SAYS({ he: 'מנגנים על הגיטרה,', en: 'play it on the guitar,' }),
    },
    rungs: [
      { he: 'אקורדים פתוחים ופריטה', en: 'Open chords and strumming' },
      { he: 'ריפים, פאוור ובלוז', en: 'Riffs, power chords, blues' },
      { he: 'דרופ 2 ו־ii–V–I', en: 'Drop-2 and ii–V–I' },
      { he: 'אלתור והרמוניה מתקדמת', en: 'Improvising, advanced harmony' },
    ],
  },
  bass: {
    hook: {
      eyebrow: { he: 'קורס בס', en: 'Bass course' },
      ask: { he: 'מה הבסיסט מחזיק?', en: 'What does the bassist hold?' },
      promise: { he: 'את הזמן ואת ההרמוניה. בסוף הקורס, גם אתם.', en: 'The time and the harmony. By the end, so will you.' },
      lead: { he: 'נעולים עם המתופף, ואז בס מהלך על בלוז.', en: 'Locked with the drummer, then walking a blues.' },
      cards: [
        { label: { he: 'C', en: 'C' }, badge: '1', snd: { n: [[36, 0, 0.5, 0.75]], p: [['kick', 0, 0.8]], bass: true } },
        { label: { he: 'F', en: 'F' }, badge: '4', snd: { n: [[41, 0, 0.5, 0.75]], p: [['kick', 0, 0.8]], bass: true } },
        { label: { he: 'G', en: 'G' }, badge: '5', snd: { n: [[43, 0, 0.5, 0.75]], p: [['kick', 0, 0.8]], bass: true } },
        { label: { he: 'C', en: 'C' }, badge: '1', snd: { n: [[36, 0, 0.8, 0.75]], p: [['kick', 0, 0.8]], bass: true } },
      ],
      say1: { he: 'הבסיסט מחבר בין התופים להרמוניה: צליל אחד, בדיוק עם הקיק.', en: 'The bassist joins the drums to the harmony: one note, right with the kick.' },
      say2: { he: 'בקורס הזה, גם אתם תחזיקו את הלהקה.', en: 'In this course, you will hold the band too.' },
    },
    road: {
      title: { he: 'חמש תחנות, ואז רחוק יותר', en: 'Five stops, then further' },
      lead: { he: 'כל יחידה: זמן, צוואר הבס והאוזן.', en: 'Every unit: time, the neck and your ear.' },
      say: { he: 'הדרך בנויה מתחנות.', en: 'The road is built from stops.' },
      then: { he: 'ומשם: גרובים, בס מהלך בפסגה וקו הדואו', en: 'Then grooves, walking at the top and the duo line' },
      thenSay: { he: 'ומשם, עד בס מהלך בפסגה וקו הדואו.', en: 'And from there, up to walking at the top and the duo line.' },
      stations: [
        { ref: { family: 'b-first' }, name: { he: 'צעדים ראשונים', en: 'First steps' }, desc: { he: 'אחיזה, כיוון, פריטה', en: 'Holding, tuning, plucking' }, say: { he: 'מתחילים בצעדים ראשונים.', en: 'You start with first steps.' }, snd: { n: line([28, 33, 38, 43], 0.25, 0.5, 0.7), bass: true } },
        { ref: { family: 'b-time' }, name: { he: 'זמן וחלוקות', en: 'Time & subdivision' }, desc: { he: 'דופק יציב עם הקליק', en: 'A steady pulse with the click' }, say: { he: 'זמן וחלוקות.', en: 'Time and subdivision.' }, snd: { n: line([36, 36, 36, 36], 0.3, 0.25, 0.7), p: hits([['click', 0], ['click', 1], ['click', 2], ['click', 3]], 0.3, 0.6), bass: true } },
        { ref: { family: 'b-chord' }, name: { he: 'שורש וקווינטה', en: 'Root and fifth' }, desc: { he: 'צלילי האקורד', en: 'The chord tones' }, say: { he: 'שורש, קווינטה וצלילי אקורד.', en: 'Root, fifth and chord tones.' }, snd: { n: line([36, 43, 41, 48], 0.3, 0.3, 0.7), bass: true } },
        { ref: { family: 'b-pocket' }, name: { he: 'הכיס', en: 'The pocket' }, desc: { he: 'נעולים עם התופים', en: 'Locked with the drums' }, say: { he: 'הכיס: נעולים עם התופים.', en: 'The pocket: locked with the drums.' }, snd: { n: [[36, 0, 0.25, 0.75], [36, 0.6, 0.25, 0.7], [43, 0.9, 0.25, 0.7]], p: hits([['kick', 0], ['snare', 1], ['kick', 2], ['kick', 3], ['snare', 4]], 0.3), bass: true } },
        { ref: { family: 'b-walk' }, name: { he: 'בס מהלך', en: 'Walking' }, desc: { he: 'צליל בכל פעמה, על בלוז', en: 'A note a beat, over a blues' }, say: { he: 'בס מהלך, צליל בכל פעמה.', en: 'Walking: a note on every beat.' }, snd: { n: line([36, 40, 43, 45, 46, 45], 0.22, 0.24, 0.7), p: hits([['ride', 0], ['ride', 2], ['ride', 4]], 0.22, 0.5), bass: true } },
      ],
    },
    how: {
      title: { he: 'מקשיבים. מנגנים. יודעים.', en: 'Listen. Play. Know.' },
      lead: { he: 'המיקרופון שומע כל צליל, ומודד את הזמן.', en: 'The microphone hears every note and measures your time.' },
      kind: 'play',
      prompt: { he: 'שורש וקווינטה: דו וסול', en: 'Root and fifth: C and G' },
      chips: [{ he: 'דו', en: 'C' }, { he: 'סול', en: 'G' }],
      steps: [
        { light: 0, snd: { n: [[36, 0, 0.45, 0.75]], p: [['kick', 0]], bass: true }, ms: 600 },
        { light: 1, snd: { n: [[43, 0, 0.6, 0.75]], p: [['snare', 0]], bass: true }, ms: 700 },
      ],
      fb: { he: 'בדיוק עם הקיק.', en: 'Right with the kick.' },
      says: PLAY_SAYS({ he: 'מנגנים על הבס,', en: 'play it on the bass,' }),
    },
    rungs: [
      { he: 'שורשים, זמן, כיס', en: 'Roots, time, pocket' },
      { he: 'גרובים ובלוז לאורך הסבב', en: 'Grooves and the blues' },
      { he: 'בס מהלך על מהלכים', en: 'Walking through changes' },
      { he: 'סולו, מעברים, סטנדרטים', en: 'Solos, fills, standards' },
    ],
  },
  drums: {
    hook: {
      eyebrow: { he: 'קורס תופים', en: 'Drums course' },
      ask: { he: 'מה מחזיק להקה ביחד?', en: 'What holds a band together?' },
      promise: { he: 'הגרוב. בסוף הקורס, הוא אצלכם.', en: 'The groove. By the end, it is in your hands.' },
      lead: { he: 'גרוב יציב, ואז מעברים, תחושות ומשקלים.', en: 'A steady groove, then fills, feels and meters.' },
      cards: [
        { label: { he: 'קיק', en: 'Kick' }, snd: { p: [['kick', 0, 0.9]] } },
        { label: { he: 'סנר', en: 'Snare' }, snd: { p: [['snare', 0, 0.9]] } },
        { label: { he: 'היי־האט', en: 'Hi-hat' }, snd: { p: [['hat', 0, 0.8], ['hat', 0.2, 0.6]] } },
        { label: { he: 'גרוב', en: 'Groove' }, snd: { p: hits([['kick', 0], ['hat', 0], ['hat', 1], ['snare', 2], ['hat', 2], ['hat', 3]], 0.2) } },
      ],
      say1: { he: 'קיק, סנר והיי־האט. ביחד, הם הגרוב שכל הלהקה נשענת עליו.', en: 'Kick, snare and hi-hat. Together they are the groove the whole band leans on.' },
      say2: { he: 'בקורס הזה, הגרוב יהיה אצלכם.', en: 'In this course, the groove will be yours.' },
    },
    road: {
      title: { he: 'חמש תחנות, ואז רחוק יותר', en: 'Five stops, then further' },
      lead: { he: 'נמדד על תופים אלקטרוניים ב־MIDI.', en: 'Measured on an e-kit by MIDI.' },
      say: { he: 'הדרך בנויה מתחנות.', en: 'The road is built from stops.' },
      then: { he: 'ומשם: מעברים, שאפל, פאנק ומשקלים אי־זוגיים', en: 'Then fills, shuffle, funk and odd meters' },
      thenSay: { he: 'ומשם, עד משקלים אי־זוגיים.', en: 'And from there, all the way to odd meters.' },
      stations: [
        { ref: { family: 'd-first' }, name: { he: 'צעדים ראשונים', en: 'First steps' }, desc: { he: 'אחיזה ומכות שוות', en: 'Grip and even strokes' }, say: { he: 'מתחילים בצעדים ראשונים.', en: 'You start with first steps.' }, snd: { p: hits([['snare-soft', 0], ['snare-soft', 1], ['snare-soft', 2], ['snare-soft', 3]], 0.25, 0.6) } },
        { ref: { family: 'd-time' }, name: { he: 'זמן וחלוקה', en: 'Time & subdivision' }, desc: { he: 'רבעים, שמיניות, עם הקליק', en: 'Quarters and eighths with the click' }, say: { he: 'זמן וחלוקה.', en: 'Time and subdivision.' }, snd: { p: hits([['click', 0], ['snare-soft', 0], ['snare-soft', 1], ['click', 2], ['snare-soft', 2], ['snare-soft', 3]], 0.2, 0.6) } },
        { ref: { family: 'd-rock' }, name: { he: 'גרובים של רוק ופופ', en: 'Rock & pop grooves' }, desc: { he: 'הקצב הבסיסי, ואז וריאציות', en: 'The basic beat, then variations' }, say: { he: 'גרובים של רוק ופופ.', en: 'Rock and pop grooves.' }, snd: { p: hits([['kick', 0], ['hat', 0], ['hat', 1], ['snare', 2], ['hat', 2], ['hat', 3], ['kick', 4], ['hat', 4], ['kick', 5], ['hat', 5], ['snare', 6], ['hat', 6], ['hat', 7]], 0.18) } },
        { ref: { family: 'd-strokes' }, name: { he: 'מכות ודינמיקה', en: 'Strokes & dynamics' }, desc: { he: 'חלש, בינוני, חזק', en: 'Soft, medium, loud' }, say: { he: 'מכות ודינמיקה.', en: 'Strokes and dynamics.' }, snd: { p: [['snare', 0, 0.3], ['snare', 0.25, 0.3], ['snare', 0.5, 0.6], ['snare', 0.75, 0.6], ['snare', 1, 1], ['snare', 1.25, 1]] } },
        { ref: { family: 'd-ear' }, name: { he: 'שמיעה למתופפים', en: 'Drummer’s ear' }, desc: { he: 'לשמוע מקצב ולנגן בחזרה', en: 'Hear a rhythm, play it back' }, say: { he: 'ושמיעה של מתופף.', en: 'And a drummer’s ear.' }, snd: { p: [['snare', 0], ['snare', 0.2], ['snare', 0.6], ['snare', 0.8], ['snare', 1.0]] } },
      ],
    },
    how: {
      title: { he: 'מקשיבים. מנגנים. יודעים.', en: 'Listen. Play. Know.' },
      lead: { he: 'תופים אלקטרוניים ב־MIDI: כל מכה נמדדת.', en: 'An e-kit by MIDI: every hit is measured.' },
      kind: 'play',
      prompt: { he: 'קיק, סנר, קיק, סנר', en: 'Kick, snare, kick, snare' },
      chips: [{ he: 'קיק', en: 'Kick' }, { he: 'סנר', en: 'Snare' }, { he: 'קיק', en: 'Kick' }, { he: 'סנר', en: 'Snare' }],
      steps: [
        { light: 0, snd: { p: [['kick', 0]] }, ms: 380 },
        { light: 1, snd: { p: [['snare', 0]] }, ms: 380 },
        { light: 2, snd: { p: [['kick', 0]] }, ms: 380 },
        { light: 3, snd: { p: [['snare', 0]] }, ms: 500 },
      ],
      fb: { he: 'בדיוק על הפעמה.', en: 'Right on the beat.' },
      says: PLAY_SAYS({ he: 'מנגנים על התופים,', en: 'play it on the kit,' }),
    },
    rungs: [
      { he: 'אחיזה, זמן, הקצב הבסיסי', en: 'Grip, time, the basic beat' },
      { he: 'מעברים, שאפל, פאנק', en: 'Fills, shuffle, funk' },
      { he: 'שבע, חמש ותיבות מעורבות', en: 'Sevens, fives and mixed bars' },
      { he: 'ג׳אז, פולי־ריתם, סולו', en: 'Jazz, polyrhythm, solos' },
    ],
  },
  voice: {
    hook: {
      eyebrow: { he: 'קורס שירה', en: 'Singing course' },
      ask: { he: 'מה זמר שומע לפני שהוא שר?', en: 'What does a singer hear before singing?' },
      promise: { he: 'את הצליל הבא. בסוף הקורס, גם אתם.', en: 'The next note. By the end, so will you.' },
      lead: { he: 'לשיר מדויק, עם להקה, משירים ועד סקאט.', en: 'Sing in tune with a band, from songs to scat.' },
      cards: [
        { label: { he: 'דו', en: 'Do' }, badge: '1', snd: { n: [[60, 0, 0.6, 0.6]] } },
        { label: { he: 'מי', en: 'Mi' }, badge: '3', snd: { n: [[64, 0, 0.6, 0.6]] } },
        { label: { he: 'סול', en: 'Sol' }, badge: '5', snd: { n: [[67, 0, 0.6, 0.6]] } },
        { label: { he: 'דו', en: 'Do' }, badge: '8', snd: { n: [[72, 0, 0.6, 0.6]] } },
      ],
      say1: { he: 'זמר שומע את הצליל בראש, ורק אז שר אותו.', en: 'A singer hears the note in their head, and only then sings it.' },
      say2: { he: 'בקורס הזה, גם אתם תשמעו ככה.', en: 'In this course, you will hear like that too.' },
    },
    road: {
      title: { he: 'חמש תחנות, ואז רחוק יותר', en: 'Five stops, then further' },
      lead: { he: 'המיקרופון שומע כל צליל שאתם שרים.', en: 'The microphone hears every note you sing.' },
      say: { he: 'הדרך בנויה מתחנות.', en: 'The road is built from stops.' },
      then: { he: 'ומשם: סטנדרטים, הרמוניה, סקאט ואלתור', en: 'Then standards, harmony, scat and improvising' },
      thenSay: { he: 'ומשם, עד סקאט.', en: 'And from there, all the way to scat.' },
      stations: [
        { ref: { family: 'v-first' }, name: { he: 'צעדים ראשונים', en: 'First steps' }, desc: { he: 'צליל אחד, מדויק', en: 'One note, in tune' }, say: { he: 'מתחילים בצליל אחד, מדויק.', en: 'You start with one note, in tune.' }, snd: snd(line([60], 0.3, 0.6, 0.6), { n: [[60, 0.8, 0.8, 0.55]], hum: true }) },
        { ref: { family: 'v-breath' }, name: { he: 'נשימה והחזקה', en: 'Breath & sustain' }, desc: { he: 'צליל ארוך ויציב', en: 'A long, steady note' }, say: { he: 'נשימה והחזקה.', en: 'Breath and sustain.' }, snd: { n: [[64, 0, 1.4, 0.55]], hum: true } },
        { ref: { family: 'v-pitch' }, name: { he: 'גובה ואינטונציה', en: 'Pitch & intonation' }, desc: { he: 'לשמוע ולתקן', en: 'Hear it, correct it' }, say: { he: 'גובה ואינטונציה.', en: 'Pitch and intonation.' }, snd: { n: line([60, 62, 64], 0.35, 0.4, 0.55), hum: true } },
        { ref: { family: 'v-songs' }, name: { he: 'שירים עם להקה', en: 'Songs with the band' }, desc: { he: 'שירים בנחלת הכלל', en: 'Public-domain songs' }, say: { he: 'שירים עם להקה.', en: 'Songs with the band.' }, snd: snd(ch([48, 58, 64], 0, 1.4, 0.35), { n: LOW_ROAD_RIFF, hum: true }) },
        { ref: { family: 'v-scat' }, name: { he: 'סקאט ואלתור', en: 'Scat & improvising' }, desc: { he: 'לאלתר בקול', en: 'Improvise with your voice' }, say: { he: 'ובסוף, סקאט.', en: 'And then, scat.' }, snd: { n: [[67, 0, 0.18, 0.55], [70, 0.24, 0.12, 0.5], [69, 0.36, 0.18, 0.55], [67, 0.6, 0.18, 0.5], [64, 0.84, 0.4, 0.55]], hum: true } },
      ],
    },
    how: {
      title: { he: 'מקשיבים. שרים. יודעים.', en: 'Listen. Sing. Know.' },
      lead: { he: 'המיקרופון שומע כל צליל, באוזניות או בלי.', en: 'The microphone hears every note, with or without headphones.' },
      kind: 'play',
      prompt: { he: 'שירו בחזרה: דו, רה, מי', en: 'Sing it back: Do, Re, Mi' },
      chips: [{ he: 'דו', en: 'Do' }, { he: 'רה', en: 'Re' }, { he: 'מי', en: 'Mi' }],
      steps: [
        { light: null, snd: { n: line([60, 62, 64], 0.35, 0.35) }, ms: 1300 },
        { light: 0, snd: { n: [[60, 0, 0.35, 0.55]], hum: true }, ms: 380 },
        { light: 1, snd: { n: [[62, 0, 0.35, 0.55]], hum: true }, ms: 380 },
        { light: 2, snd: { n: [[64, 0, 0.5, 0.55]], hum: true }, ms: 600 },
      ],
      fb: { he: 'מדויק. שלושה מתוך שלושה.', en: 'In tune. Three of three.' },
      says: PLAY_SAYS({ he: 'שרים בחזרה,', en: 'sing it back,' }),
    },
    rungs: [
      { he: 'צליל מדויק, נשימה', en: 'In tune, breath' },
      { he: 'שירים עם להקה', en: 'Songs with a band' },
      { he: 'סטנדרטים וההרמוניה שמאחוריהם', en: 'Standards and harmony' },
      { he: 'סקאט ואלתור בקול', en: 'Scat and improvising' },
    ],
  },
};

/**
 * SPEC-JAZZ-FOLD (owner 2026-11-19): the Jazz course's opener folded into the others. While the jazz pack is open in a
 * course (an intermediate / advanced background, jazz focus, or opened by climbing), its road ends at a jazz station —
 * the advanced goal the course leads to. With the pack closed the road is the course's own five stops (the "then" line
 * may still name jazz as where it leads, later). The road has room for five stops (Opener GEO), so the jazz station
 * takes the fifth place and the course's fifth stop moves into the "then" line.
 */
export interface JazzLeg {
  station: Station;
  /** The "then" line under the road while the jazz station is on it (else the course's own). */
  then?: T2;
  thenSay?: T2;
}
const BH_SND: Snd = snd(ch([48, 60, 64, 67, 69], 0, 0.42, 0.45), ch([47, 59, 62, 65, 68], 0.45, 0.42, 0.45), ch([48, 60, 64, 67, 69], 0.9, 0.7, 0.45));
const COMP_SND: Snd = snd(ch([53, 59, 64], 0, 0.2, 0.5), ch([53, 59, 64], 0.53, 0.3, 0.5), { p: [['ride', 0], ['ride', 0.4], ['ride', 0.53], ['ride', 0.8]] });
const SWING_SND: Snd = { p: [['ride', 0], ['ride', 0.4], ['ride', 0.667], ['ride', 0.8], ['ride', 1.2], ['ride', 1.467]] };
export const JAZZ_LEG: Record<CourseId, JazzLeg> = {
  ear: {
    station: { ref: { topic: 'bh-convert' }, glyph: 'sixdim', name: { he: 'הרמוניה של ג׳אז', en: 'Jazz harmony' }, desc: { he: 'בארי האריס, ריהרמוניזציה', en: 'Barry Harris, reharmonizing' }, say: { he: 'ובסוף, ההרמוניה של ג׳אז: בארי האריס וריהרמוניזציה.', en: 'And at the top, jazz harmony: Barry Harris and reharmonizing.' }, snd: BH_SND },
    then: { he: 'בדרך: הרמוניה בתנועה, זיכרון, גרוב וקריאה', en: 'On the way: harmony moves, memory, groove and reading' },
    thenSay: { he: 'ובדרך, הרמוניה בתנועה, זיכרון, גרוב וקריאה.', en: 'And on the way, harmony moves, memory, groove and reading.' },
  },
  keys: {
    station: { ref: { family: 'k-comp' }, glyph: 'compvoc', name: { he: 'ליווי ואלתור בג׳אז', en: 'Jazz comping & improvising' }, desc: { he: 'ליווי, קווי בארי האריס', en: 'Comping, Barry Harris lines' }, say: { he: 'ובסוף, ג׳אז: ליווי, קווים ואלתור.', en: 'And at the top, jazz: comping, lines and improvising.' }, snd: COMP_SND },
  },
  guitar: {
    station: { ref: { family: 'g-jazz' }, glyph: 'compvoc', name: { he: 'ליווי ג׳אז ואלתור', en: 'Jazz comping & improvising' }, desc: { he: 'קולות ג׳אז, צלילים מנחים', en: 'Jazz voicings, guide tones' }, say: { he: 'ובסוף, ג׳אז: ליווי ואלתור על המהלכים.', en: 'And at the top, jazz: comping and improvising on the changes.' }, snd: COMP_SND },
  },
  bass: {
    station: { ref: { family: 'b-walk' }, name: { he: 'בס מהלך', en: 'Walking bass' }, desc: { he: 'בלוז וסטנדרטים בסווינג', en: 'Blues and standards in swing' }, say: { he: 'ובסוף, ג׳אז: בס מהלך בסטנדרטים.', en: 'And at the top, jazz: walking through the standards.' }, snd: { n: line([41, 45, 48, 50, 46, 50, 53, 52], 0.3, 0.32, 0.6) } },
  },
  voice: {
    station: { ref: { family: 'v-scat' }, name: { he: 'סקאט וסטנדרטים', en: 'Scat & standards' }, desc: { he: 'אלתור בקול על המהלכים', en: 'Improvising with your voice' }, say: { he: 'ובסוף, ג׳אז: סקאט וסטנדרטים.', en: 'And at the top, jazz: scat and the standards.' }, snd: { n: [...line([67, 69, 72], 0.2, 0.25), ...line([72, 69, 67], 0.2, 0.25, 0.6, 0.9)] } },
  },
  drums: {
    station: { ref: { family: 'd-jazz' }, glyph: 'swingtime', name: { he: 'סווינג על הרייד', en: 'Swing on the ride' }, desc: { he: 'ליווי וחילופי ארבע', en: 'Comping and trading fours' }, say: { he: 'ובסוף, ג׳אז: סווינג וחילופי ארבע.', en: 'And at the top, jazz: swing and trading fours.' }, snd: SWING_SND },
  },
};

/**
 * The opener of a course for a learner of one track whose own text is not the course's default (owner 2026-12-19: the
 * classical-only pianist was shown the jazz blues hook and the jazz ladder). Same shape as the default opener; the road,
 * the hook and the rung lines are the track's, the ladder NAMES are `ladderOf(course, track)` (courseStart TRACK_ENTRY,
 * the one source), and the jazz leg never applies (it is the jazz track's own station). The classical hook is the real
 * theme of Beethoven's Ode to Joy, read from the app's own public-domain score (classicalPD), never a composed tune.
 */
const ODE = (): Ev[] => {
  const p = pdPiece('ode-to-joy');
  const rh = p ? pdNotes(p).filter((n) => n.hand === 'R').slice(0, 4) : [];
  return rh.map((n, i): Ev => [n.midi, 0, 0.6, 0.62 - i * 0.02]);
};
const CLASSIC_CARDS = (): HookCard[] => {
  const names: [T2, string][] = [[{ he: 'מי', en: 'E' }, '3'], [{ he: 'מי', en: 'E' }, '3'], [{ he: 'פה', en: 'F' }, '4'], [{ he: 'סול', en: 'G' }, '5']];
  return ODE().map((e, i) => ({ label: names[i][0], badge: names[i][1], snd: { n: [e] } }));
};
export const TRACK_OPENERS: Readonly<Record<string, Partial<Record<TrackId, Pick<CourseOpenerDef, 'road' | 'rungs'> & { hook: Omit<CourseOpenerDef['hook'], 'cards'>; cards: () => HookCard[] }>>>> = {
  keys: {
    classical: {
      cards: CLASSIC_CARDS,
      hook: {
        eyebrow: { he: 'קורס פסנתר וקלידים', en: 'Piano & keys course' },
        ask: { he: 'מה הידיים של פסנתרן יודעות?', en: 'What do a pianist’s hands know?' },
        promise: { he: 'בסוף הקורס, גם שלכם.', en: 'By the end of this course, so will yours.' },
        lead: { he: 'מנגינה אמיתית של בטהובן, בשתי ידיים ובזמן.', en: 'A real melody by Beethoven, with clean hands and in time.' },
        say1: { he: 'פסנתרן מנגן את הנושא של אודה לשמחה: ארבעה צלילים שכולם מכירים, נקיים ובזמן.', en: 'A pianist plays the theme of Ode to Joy: four notes everyone knows, clean and in time.' },
        say2: { he: 'בקורס הזה, גם אתם תנגנו יצירות כאלה.', en: 'In this course, you will play pieces like it too.' },
      },
      road: {
        title: { he: 'חמש תחנות, ואז רחוק יותר', en: 'Five stops, then further' },
        lead: { he: 'כל יחידה: טכניקה, קריאה ויצירה, קצת מכל אחד.', en: 'Every unit: technique, reading and a piece, a little of each.' },
        say: { he: 'הדרך בנויה מתחנות.', en: 'The road is built from stops.' },
        then: { he: 'ומשם: סולמות בכל 12 הסולמות, מגע ודוושה, וקטעים מהספרייה הקלאסית עד רפרטואר מתקדם', en: 'Then scales in all 12 keys, touch and pedal, and pieces from the classical library up to advanced repertoire' },
        thenSay: { he: 'ומשם, סולמות בכל שנים־עשר הסולמות, מגע ודוושה, וקטעים מהספרייה הקלאסית עד רפרטואר מתקדם.', en: 'And from there, scales in all twelve keys, touch and pedal, and pieces from the classical library up to advanced repertoire.' },
        stations: [
          { ref: { family: 'k-first' }, name: { he: 'צעדים ראשונים', en: 'First steps' }, desc: { he: 'ישיבה, אצבעות, חמש אצבעות בדו', en: 'Posture and five fingers in C' }, say: { he: 'מתחילים בצעדים ראשונים ליד הפסנתר.', en: 'You start with first steps at the piano.' }, snd: { n: line([60, 62, 64, 65, 67], 0.16, 0.25) } },
          { ref: { family: 'fingers' }, name: { he: 'עצמאות אצבעות', en: 'Finger independence' }, desc: { he: 'כל אצבע לבד', en: 'Every finger on its own' }, say: { he: 'עצמאות אצבעות.', en: 'Finger independence.' }, snd: { n: line([60, 64, 62, 65, 64, 67], 0.13, 0.2) } },
          { ref: { family: 'scales' }, name: { he: 'סולמות וארפג׳ים', en: 'Scales & arpeggios' }, desc: { he: 'בכל שנים־עשר הסולמות', en: 'In all twelve keys' }, say: { he: 'סולמות, בכל שנים־עשר הסולמות.', en: 'Scales, in all twelve keys.' }, snd: { n: line([60, 62, 64, 65, 67, 69, 71, 72], 0.1, 0.18) } },
          { ref: { family: 'k-read' }, name: { he: 'קריאת תווים', en: 'Reading the page' }, desc: { he: 'מהתו אל המקש', en: 'From the note to the key' }, say: { he: 'קריאת תווים.', en: 'Reading the page.' }, snd: { n: line([64, 62, 60, 62, 64, 64, 64], 0.2, 0.25) } },
          { ref: { family: 'k-classic' }, name: { he: 'יצירות', en: 'Pieces' }, desc: { he: 'יצירות קלאסיות מהספרייה', en: 'Classical pieces from the library' }, say: { he: 'וביצירות קלאסיות מהספרייה.', en: 'And classical pieces from the library.' }, snd: { n: ODE() } },
        ],
      },
      rungs: [
        { he: 'ידיים, אצבעות, קריאה', en: 'Hands, fingers, reading' },
        { he: 'סולמות וטכניקה בכל הסולמות', en: 'Scales and technique in every key' },
        { he: 'יצירות מהספרייה הקלאסית', en: 'Pieces from the classical library' },
        { he: 'יצירות ארוכות יותר, רמה אחרי רמה', en: 'Longer pieces, level by level' },
      ],
    },
  },
};

/**
 * A course's opener for this player. A track with its own opener row (`TRACK_OPENERS`: the classical pianist) reads that,
 * with the jazz pack never on its road; the course's default track reads the course's own: with the jazz pack open, the
 * road ends at the course's jazz station.
 */
export function courseOpener(c: CourseId, jazz = false, track?: TrackId | null): CourseOpenerDef {
  const d = COURSE_OPENERS[c];
  const own = track ? TRACK_OPENERS[c]?.[track] : undefined;
  if (own && entryRow(c, track)) return { ...d, hook: { ...own.hook, cards: own.cards() }, road: own.road, rungs: own.rungs };
  const leg = jazz ? JAZZ_LEG[c] : undefined;
  if (!leg) return d;
  return { ...d, road: { ...d.road, stations: [...d.road.stations.slice(0, 4), leg.station], ...(leg.then ? { then: leg.then } : {}), ...(leg.thenSay ? { thenSay: leg.thenSay } : {}) } };
}

/** The destination ladder an opener shows (the track's rung names: courseStart ladderOf, the one source). */
export const openerLadder = (c: CourseId, track?: TrackId | null): T2[] => ladderOf(c, track);

// ---------------------------------------------------------------- shared scenes: the day, where you start, the start

/** The day scene's title: the learner's own daily minutes (one setting, dailyAllocation paceOf), not a number of its own. */
export const dayTitle = (minutes: number): T2 => ({ he: `${countNoun(minutes, 'דקות', 'he')} ביום`, en: `${countNoun(minutes, 'minutes', 'en')} a day` });
export const DAY = {
  eyebrow: { he: 'הקצב שלכם', en: 'Your pace' },
  lead: { he: 'קצר מספיק כדי לא לוותר. ארוך מספיק כדי להשתפר.', en: 'Short enough to keep going. Long enough to get better.' },
  goal: { he: 'היעד היומי', en: 'Daily goal' },
  goalSub: { he: 'אפשר לשנות בכל עת במסך היום', en: 'Change it any time on Today' },
  streak: { he: 'רצף', en: 'Streak' },
  streakSub: { he: 'יום אחרי יום', en: 'Day after day' },
  league: { he: 'הליגה השבועית', en: 'Weekly league' },
  names: [{ he: 'נועה', en: 'Noa' }, { he: 'איתי', en: 'Itai' }, { he: 'אתם', en: 'You' }, { he: 'מאיה', en: 'Maya' }],
  says: [
    { he: 'הרצף נבנה מיום ליום,', en: 'Your streak grows day by day,' },
    { he: 'ובליגה השבועית מתחרים עם חברים.', en: 'and in the weekly league you play against friends.' },
  ] as T2[],
};

/** What the player answered on the course-start screen ("Where are you?"). */
export function reportLabel(c: CourseId, r: SelfReport): T2 {
  if (r === 'new') return { he: 'חדשים בזה', en: 'New to this' };
  const { verb } = COURSE_DEFS[c].entry;
  const listening = verb === 'know';
  const he = listening ? ['יודעים קצת', 'יודעים טוב'] : verb === 'sing' ? ['שרים קצת', 'שרים טוב'] : ['מנגנים קצת', 'מנגנים טוב'];
  const en = listening ? ['I know a bit', 'I know it well'] : verb === 'sing' ? ['I sing a bit', 'I sing well'] : ['I play a bit', 'I play well'];
  const i = r === 'bit' ? 0 : 1;
  return { he: he[i], en: en[i] };
}

/** The rung the "you are here" pin stands on, from the self-report (the path and the level test place you exactly). */
export const rungOfReport = (r: SelfReport): number => (r === 'new' ? 0 : r === 'bit' ? 1 : 2);

export const START = {
  eyebrow: (c: CourseId, r: SelfReport): T2 => {
    const l = reportLabel(c, r);
    return { he: `בחרתם: ${l.he}`, en: `You chose: ${l.en}` };
  },
  title: { new: { he: 'מתחילים מהבסיס', en: 'You start from the ground up' }, bit: { he: 'להתחיל מההתחלה, או בדיקת רמה', en: 'Start from the beginning, or take a level test' }, well: { he: 'בדיקת רמה, או להתחיל מההתחלה', en: 'A level test, or start from the beginning' } } as Record<SelfReport, T2>,
  pin: { new: { he: 'אתם כאן', en: 'You are here' }, bit: { he: 'בערך כאן', en: 'About here' }, well: { he: 'בערך כאן', en: 'About here' } } as Record<SelfReport, T2>,
  skip: { he: 'מה שכבר תדעו, הדרך תדלג עליו לבד', en: 'What you already know, the road skips for you' },
  say: {
    new: { he: 'סיפרתם שאתם חדשים בזה, אז מתחילים מהבסיס.', en: 'You told us you are new to this, so you start from the ground up.' },
    bit: { he: 'סיפרתם שאתם יודעים קצת, אז עכשיו בוחרים: להתחיל מההתחלה, או בדיקת רמה.', en: 'You told us you know a bit, so next you choose: start from the beginning, or take a level test.' },
    well: { he: 'סיפרתם שאתם יודעים טוב, אז עכשיו בוחרים: בדיקת רמה, או להתחיל מההתחלה.', en: 'You told us you know it well, so next you choose: a level test, or start from the beginning.' },
  } as Record<SelfReport, T2>,
  skipSay: { he: 'ומה שכבר תדעו, הדרך תדלג עליו לבד.', en: 'And whatever you already know, the road skips on its own.' },
};

export const GO = {
  eyebrow: { he: 'השיעור הראשון', en: 'Lesson one' },
  start: { he: 'מתחילים', en: 'Start' },
  close: { he: 'חזרה לקורס', en: 'Back to the course' },
  again: { he: 'אפשר לצפות שוב בכל זמן מעמוד הקורס', en: 'Watch again any time from the course page' },
  say: (title: T2): T2 => ({ he: `מוכנים? השיעור הראשון: ${title.he}.`, en: `Ready? Your first lesson: ${title.en}.` }),
  sayReplay: { he: 'נתראה בדרך.', en: 'See you on the road.' },
};

export const FILM = {
  skip: { he: 'דילוג', en: 'Skip' },
  pause: { he: 'השהיה', en: 'Pause' },
  resume: { he: 'המשך', en: 'Resume' },
  back: { he: 'הסצנה הקודמת', en: 'Previous scene' },
  watch: { he: 'צפייה עם קול', en: 'Watch with sound' },
  scene: { he: 'סצנה', en: 'Scene' },
  courseScenes: [
    { he: 'מה תשמעו', en: 'The promise' },
    { he: 'הדרך', en: 'The road' },
    { he: 'איך תרגיל נראה', en: 'How a question works' },
    { he: 'הקצב שלכם', en: 'Your pace' },
    { he: 'איפה מתחילים', en: 'Where you start' },
    { he: 'מתחילים', en: 'Start' },
  ] as T2[],
  unitScenes: [
    { he: 'מה', en: 'What' },
    { he: 'למה זה חשוב', en: 'Why it matters' },
    { he: 'מה ביחידה', en: 'What’s in the unit' },
  ] as T2[],
  watchIntro: { he: 'על הקורס', en: 'About this course' },
  aboutUnit: { he: 'על היחידה', en: 'About this unit' },
};

// ---------------------------------------------------------------- the unit opener

/** A demo pass on the time lanes (music runs left to right in every language): notes by pitch, hits by drum. */
export interface LanePass {
  cap: T2;
  /** One column per event: notes (stacked = a chord) or a drum hit; `t` = its start (s). */
  ev: { m?: number[]; p?: PercKind; t: number; d?: number }[];
  /** How the pass ends: 'home' lights the last dot (and the home band), 'hang' marks it unresolved. */
  end?: 'home' | 'hang';
  /** A chord under the last event. */
  under?: number[];
}

export interface UnitThemeCopy {
  /** A name for a copy that has no path THEMES entry (the beginner first unit). */
  name?: T2;
  what: T2;
  whatSay: T2;
  why: T2;
  whySay: T2;
  /** Three things it feeds (glyph + one or two words). */
  feeds: [{ g: GlyphKind; t: T2 }, { g: GlyphKind; t: T2 }, { g: GlyphKind; t: T2 }];
  goal: T2;
  goalSay: T2;
  demo: [LanePass, LanePass];
  /** The pitch at the bottom lane (notes), and where the home band sits (a midi), if any. */
  base: number;
  home?: number;
}

const ev = (ms: number[], step = 0.34, d = 0.3): LanePass['ev'] => ms.map((m, i) => ({ m: [m], t: i * step, d }));
const pev = (ps: PercKind[], step = 0.2): LanePass['ev'] => ps.map((p, i) => ({ p, t: i * step }));
/** A swung line: [midi, beat position, beats]; an 8th on the "and" sounds two thirds into the beat. */
const sev = (ns: [number, number, number][], beat = 0.4): LanePass['ev'] => {
  const at = (b: number) => (Math.abs(b - Math.floor(b) - 0.5) < 1e-6 ? Math.floor(b) + 2 / 3 : b);
  return ns.map(([m, b, len]) => ({ m: [m], t: at(b) * beat, d: Math.max(0.1, (at(b + len) - at(b)) * beat - 0.04) }));
};
/** The riff of Rooftop Riff (our own tune, songbook 'rooftop-riff'), in C: E G · E G A G, swung. */
const ROOFTOP_RIFF = sev([[64, 0, 0.5], [67, 0.5, 0.5], [64, 1.5, 0.5], [67, 2, 1], [69, 3, 0.5], [67, 3.5, 0.5]]);
const swung = (n: number, beat = 0.4): LanePass['ev'] => Array.from({ length: n }, (_, i) => ({ p: 'ride' as PercKind, t: Math.floor(i / 2) * beat + (i % 2 ? beat * (2 / 3) : 0) }));

/** Unit themes (path.ts THEMES): what, why and a sound demo. Used by the Ear and Jazz courses. */
export const UNIT_THEMES: Record<string, UnitThemeCopy> = {
  // The beginner's first unit (tester 2026-11-18: high / low, loud / soft and the pulse come before anything that names notes).
  basics: {
    name: { he: 'צעדים ראשונים לאוזן', en: 'First steps for the ear' },
    what: { he: 'צליל יכול להיות גבוה או נמוך, חזק או חלש.', en: 'A note can be high or low, loud or soft.' },
    whatSay: { he: 'מתחילים מהבסיס: גבוה ונמוך.', en: 'You start with the basics: high and low.' },
    why: { he: 'על זה נבנה כל השאר', en: 'Everything else builds on this' },
    whySay: { he: 'מי ששומע לאן הצליל זז, יוכל לשמוע מרווחים, מנגינות ואקורדים.', en: 'Hear which way a note moves, and you can hear intervals, tunes and chords.' },
    feeds: [{ g: 'intervals', t: { he: 'מרווחים', en: 'Intervals' } }, { g: 'contour', t: { he: 'מנגינות', en: 'Melodies' } }, { g: 'pulse', t: { he: 'קצב', en: 'Rhythm' } }],
    goal: { he: 'בסוף: תשמעו לאן הצליל זז', en: 'By the end: hear which way a note moves' },
    goalSay: { he: 'בסוף היחידה תשמעו לאן הצליל זז.', en: 'By the end, you will hear which way a note moves.' },
    demo: [
      { cap: { he: 'עולה', en: 'Going up' }, ev: ev([60, 62, 64, 65, 67], 0.34, 0.3) },
      { cap: { he: 'יורד', en: 'Going down' }, ev: ev([67, 65, 64, 62, 60], 0.34, 0.3) },
    ],
    base: 60,
  },
  home: {
    what: { he: 'לכל מנגינה יש צליל אחד שהיא רוצה לחזור אליו.', en: 'Every tune has one note it wants to come back to.' },
    whatSay: { he: 'לכל מנגינה יש בית.', en: 'Every tune has a home.' },
    why: { he: 'הכול נמדד מהבית', en: 'Everything is measured from home' },
    whySay: { he: 'מרווחים, אקורדים ומהלכים, כולם נשמעים ביחס לבית.', en: 'Intervals, chords and progressions are all heard from home.' },
    feeds: [{ g: 'intervals', t: { he: 'מרווחים', en: 'Intervals' } }, { g: 'chords', t: { he: 'אקורדים', en: 'Chords' } }, { g: 'prog', t: { he: 'מהלכים', en: 'Progressions' } }],
    goal: { he: 'בסוף: תמצאו את הבית בכל מנגינה', en: 'By the end: find home in any tune' },
    goalSay: { he: 'בסוף היחידה תמצאו את הבית בכל מנגינה.', en: 'By the end, you will find home in any tune.' },
    demo: [
      { cap: { he: 'נעצרת באמצע…', en: 'Stops halfway…' }, ev: ev([60, 62, 64, 65, 67, 65, 64, 62]), end: 'hang', under: [43, 55, 59, 62] },
      { cap: { he: '…וחוזרת הביתה', en: '…and comes home' }, ev: ev([60, 62, 64, 65, 67, 65, 64, 62, 60]), end: 'home', under: [48, 55, 64] },
    ],
    base: 60,
    home: 60,
  },
  steps: {
    what: { he: 'צלילים זזים בצעדים קטנים או בקפיצות.', en: 'Notes move by small steps or by leaps.' },
    whatSay: { he: 'צלילים זזים בצעדים, או בקפיצות.', en: 'Notes move by steps, or by leaps.' },
    why: { he: 'כך נבנית צורה של מנגינה', en: 'That is the shape of a melody' },
    whySay: { he: 'צעדים וקפיצות הם מה שנותן למנגינה את הצורה שלה.', en: 'Steps and leaps are what give a melody its shape.' },
    feeds: [{ g: 'contour', t: { he: 'מנגינות', en: 'Melodies' } }, { g: 'sing', t: { he: 'שירה', en: 'Singing' } }, { g: 'sight', t: { he: 'קריאה', en: 'Reading' } }],
    goal: { he: 'בסוף: תשמעו כמה רחוק המנגינה זזה', en: 'By the end: hear how far a tune moves' },
    goalSay: { he: 'בסוף היחידה תשמעו כמה רחוק המנגינה זזה.', en: 'By the end, you will hear how far a tune moves.' },
    demo: [
      { cap: { he: 'בצעדים', en: 'By step' }, ev: ev([60, 62, 64, 65, 67]) },
      { cap: { he: 'בקפיצות', en: 'By leap' }, ev: ev([60, 67, 64, 72, 60], 0.4, 0.35) },
    ],
    base: 60,
  },
  colour: {
    what: { he: 'אקורד מז׳ור נשמע בהיר, ומינור נשמע כהה.', en: 'A major chord sounds bright, a minor one dark.' },
    whatSay: { he: 'יש אקורדים בהירים, ויש כהים.', en: 'Some chords sound bright, some dark.' },
    why: { he: 'הצבע קובע את מצב הרוח', en: 'Color sets the mood' },
    whySay: { he: 'הצבע של האקורד קובע את מצב הרוח של המוזיקה.', en: 'The color of a chord sets the mood of the music.' },
    feeds: [{ g: 'chords', t: { he: 'אקורדים', en: 'Chords' } }, { g: 'scales', t: { he: 'סולמות', en: 'Scales' } }, { g: 'features', t: { he: 'אופי', en: 'Character' } }],
    goal: { he: 'בסוף: תבחינו בין מז׳ור למינור', en: 'By the end: tell major from minor' },
    goalSay: { he: 'בסוף היחידה תבחינו בין מז׳ור למינור.', en: 'By the end, you will tell major from minor.' },
    demo: [
      { cap: { he: 'מז׳ור: בהיר', en: 'Major: bright' }, ev: [...ev([60, 64, 67], 0.3), { m: [60, 64, 67], t: 1.0, d: 1 }] },
      { cap: { he: 'מינור: כהה', en: 'Minor: dark' }, ev: [...ev([60, 63, 67], 0.3), { m: [60, 63, 67], t: 1.0, d: 1 }] },
    ],
    base: 60,
  },
  pulse: {
    what: { he: 'למוזיקה יש פעמה יציבה, בקבוצות של שתיים, שלוש או ארבע.', en: 'Music has a steady beat, in groups of two, three or four.' },
    whatSay: { he: 'למוזיקה יש פעמה יציבה.', en: 'Music has a steady beat.' },
    why: { he: 'לנגן ביחד מתחיל בפעמה', en: 'Playing together starts with the beat' },
    whySay: { he: 'כדי לנגן ביחד, כולם מרגישים את אותה פעמה.', en: 'To play together, everyone feels the same beat.' },
    feeds: [{ g: 'rhythm', t: { he: 'קצב', en: 'Rhythm' } }, { g: 'groove', t: { he: 'גרוב', en: 'Groove' } }, { g: 'drums', t: { he: 'נגינה עם להקה', en: 'Band playing' } }],
    goal: { he: 'בסוף: תרגישו את הפעמה ואת המשקל', en: 'By the end: feel the beat and the meter' },
    goalSay: { he: 'בסוף היחידה תרגישו את הפעמה ואת המשקל.', en: 'By the end, you will feel the beat and the meter.' },
    demo: [
      { cap: { he: 'בארבע', en: 'In four' }, ev: pev(['kick', 'hat', 'snare', 'hat', 'kick', 'hat', 'snare', 'hat'], 0.3) },
      { cap: { he: 'בשלוש', en: 'In three' }, ev: pev(['kick', 'hat', 'hat', 'kick', 'hat', 'hat', 'kick', 'hat', 'hat'], 0.3) },
    ],
    base: 60,
  },
  chords: {
    what: { he: 'רוב האקורדים בנויים מצלילים בטרצות, אחד מעל השני.', en: 'Most chords are notes stacked in thirds.' },
    whatSay: { he: 'אקורד הוא כמה צלילים ביחד.', en: 'A chord is several notes together.' },
    why: { he: 'מי שיודע מה בפנים, שומע ומנגן', en: 'Know what is inside, and you can hear it and play it' },
    whySay: { he: 'מי שיודע מה יש בתוך אקורד, יכול לשמוע אותו ולנגן אותו.', en: 'Know what is inside a chord, and you can hear it and play it.' },
    feeds: [{ g: 'keys', t: { he: 'נגינה', en: 'Playing' } }, { g: 'voicing', t: { he: 'קולות', en: 'Voicings' } }, { g: 'prog', t: { he: 'מהלכים', en: 'Progressions' } }],
    goal: { he: 'בסוף: תשמעו שורש, טרצה וקווינטה', en: 'By the end: hear root, third and fifth' },
    goalSay: { he: 'בסוף היחידה תשמעו את השורש, הטרצה והקווינטה.', en: 'By the end, you will hear the root, the third and the fifth.' },
    demo: [
      { cap: { he: 'צליל אחרי צליל', en: 'One note at a time' }, ev: ev([60, 64, 67, 71], 0.4, 0.6) },
      { cap: { he: 'ביחד: אקורד', en: 'Together: a chord' }, ev: [{ m: [60, 64, 67, 71], t: 0, d: 1.4 }] },
    ],
    base: 60,
  },
  memory: {
    what: { he: 'לשמוע משפט, לזכור אותו, ולכתוב אותו.', en: 'Hear a phrase, keep it, write it down.' },
    whatSay: { he: 'שומעים משפט, וזוכרים אותו.', en: 'You hear a phrase, and keep it.' },
    why: { he: 'כך לומדים שירים מהאוזן', en: 'That is how songs are learned by ear' },
    whySay: { he: 'לזכור את מה ששומעים, כך לומדים שירים מהאוזן.', en: 'Remembering what you hear is how you learn songs by ear.' },
    feeds: [{ g: 'echo', t: { he: 'לנגן בחזרה', en: 'Play back' } }, { g: 'transcribe', t: { he: 'תמלול', en: 'Transcribing' } }, { g: 'sight', t: { he: 'הכתבה', en: 'Dictation' } }],
    goal: { he: 'בסוף: תזכרו ותכתבו משפטים קצרים', en: 'By the end: remember and write short phrases' },
    goalSay: { he: 'בסוף היחידה תזכרו ותכתבו משפטים קצרים.', en: 'By the end, you will remember and write short phrases.' },
    demo: [
      { cap: { he: 'מקשיבים…', en: 'Listen…' }, ev: ROOFTOP_RIFF },
      { cap: { he: '…ומנגנים בחזרה', en: '…and play it back' }, ev: ROOFTOP_RIFF, end: 'home' },
    ],
    base: 60,
  },
  harmony: {
    what: { he: 'אקורדים נעים בדפוסים שחוזרים.', en: 'Chords move in patterns that come back.' },
    whatSay: { he: 'אקורדים נעים בדפוסים קבועים.', en: 'Chords move in set patterns.' },
    why: { he: 'אותם מהלכים, באלפי שירים', en: 'The same moves, in thousands of songs' },
    whySay: { he: 'אותם מהלכים חוזרים באלפי שירים.', en: 'The same moves come back in thousands of songs.' },
    feeds: [{ g: 'prog', t: { he: 'מהלכים', en: 'Progressions' } }, { g: 'standard', t: { he: 'שירים', en: 'Songs' } }, { g: 'improv', t: { he: 'אלתור', en: 'Improvising' } }],
    goal: { he: 'בסוף: תשמעו לאן ההרמוניה הולכת', en: 'By the end: hear where the harmony goes' },
    goalSay: { he: 'בסוף היחידה תשמעו לאן ההרמוניה הולכת.', en: 'By the end, you will hear where the harmony is going.' },
    demo: [
      { cap: { he: 'I – IV – V – I', en: 'I – IV – V – I' }, ev: [{ m: [48, 60, 64, 67], t: 0, d: 0.6 }, { m: [53, 60, 65, 69], t: 0.6, d: 0.6 }, { m: [55, 59, 62, 67], t: 1.2, d: 0.6 }, { m: [48, 60, 64, 67], t: 1.8, d: 0.9 }], end: 'home' },
      { cap: { he: 'ii – V – I', en: 'ii – V – I' }, ev: [{ m: [50, 60, 65, 69], t: 0, d: 0.7 }, { m: [43, 53, 59, 62], t: 0.7, d: 0.7 }, { m: [48, 59, 64, 67], t: 1.4, d: 1 }], end: 'home' },
    ],
    base: 48,
  },
  groove: {
    what: { he: 'גרוב הוא איך הקצב מרגיש, לא רק איפה הוא נופל.', en: 'Groove is how rhythm feels, not just where it falls.' },
    whatSay: { he: 'גרוב הוא איך שהקצב מרגיש.', en: 'Groove is how the rhythm feels.' },
    why: { he: 'אותם צלילים, יבשים או חיים', en: 'The same notes, stiff or alive' },
    whySay: { he: 'אותם צלילים יכולים להישמע יבשים, או חיים.', en: 'The same notes can sound stiff, or alive.' },
    feeds: [{ g: 'rhythm', t: { he: 'קצב', en: 'Rhythm' } }, { g: 'swingtime', t: { he: 'סווינג', en: 'Swing' } }, { g: 'drumread', t: { he: 'קריאת קצב', en: 'Reading rhythm' } }],
    goal: { he: 'בסוף: תשמעו ותכתבו מקצבים', en: 'By the end: hear and write rhythms' },
    goalSay: { he: 'בסוף היחידה תשמעו ותכתבו מקצבים.', en: 'By the end, you will hear and write rhythms.' },
    demo: [
      { cap: { he: 'ישר', en: 'Straight' }, ev: pev(['ride', 'ride', 'ride', 'ride', 'ride', 'ride', 'ride', 'ride'], 0.2) },
      { cap: { he: 'בסווינג', en: 'Swung' }, ev: swung(8) },
    ],
    base: 60,
  },
  read: {
    what: { he: 'תווים על הדף, והעברה לסולם אחר.', en: 'Notes on the page, and moving them to a new key.' },
    whatSay: { he: 'קוראים תווים, ומעבירים אותם לסולם אחר.', en: 'You read notes, and move them to a new key.' },
    why: { he: 'קריאה פותחת כל מוזיקה', en: 'Reading opens any music' },
    whySay: { he: 'מי שקורא, יכול ללמוד מוזיקה עוד לפני ששמע אותה.', en: 'If you can read, you can learn music before you hear it.' },
    feeds: [{ g: 'sight', t: { he: 'קריאה', en: 'Reading' } }, { g: 'theory', t: { he: 'תיאוריה', en: 'Theory' } }, { g: 'keychord', t: { he: 'סולמות', en: 'Keys' } }],
    goal: { he: 'בסוף: תקראו ותעבירו מנגינות קצרות', en: 'By the end: read and transpose short tunes' },
    goalSay: { he: 'בסוף היחידה תקראו ותעבירו מנגינות קצרות.', en: 'By the end, you will read and transpose short tunes.' },
    demo: [
      { cap: { he: 'בדו', en: 'In C' }, ev: ev([60, 64, 67, 64, 60]) },
      { cap: { he: 'אותה מנגינה, בסול', en: 'Same tune, in G' }, ev: ev([67, 71, 74, 71, 67]) },
    ],
    base: 60,
  },
  sound: {
    what: { he: 'צבע, צורה והצליל של כלים.', en: 'Color, form and the sound of instruments.' },
    whatSay: { he: 'צבע, צורה וצליל.', en: 'Color, form and sound.' },
    why: { he: 'כך המוזיקה מרגישה כמו שהיא מרגישה', en: 'That is why music feels the way it does' },
    whySay: { he: 'הצליל והצורה הם מה שגורם למוזיקה להרגיש כמו שהיא מרגישה.', en: 'Sound and form are what make music feel the way it does.' },
    feeds: [{ g: 'eq', t: { he: 'צליל', en: 'Sound' } }, { g: 'voicing', t: { he: 'קולות', en: 'Voicings' } }, { g: 'features', t: { he: 'הבעה', en: 'Expression' } }],
    goal: { he: 'בסוף: תשמעו צבע, צליל וצורה', en: 'By the end: hear color, sound and form' },
    goalSay: { he: 'בסוף היחידה תשמעו צבע, צליל וצורה.', en: 'By the end, you will hear color, sound and form.' },
    demo: [
      { cap: { he: 'צפוף', en: 'Close' }, ev: [{ m: [60, 64, 67], t: 0, d: 1.2 }] },
      { cap: { he: 'פתוח', en: 'Open' }, ev: [{ m: [48, 55, 64, 72], t: 0, d: 1.4 }] },
    ],
    base: 48,
  },
  // Advanced units (2026-11-19, owner: every unit opener, the new ones too, says what that unit is for).
  symmetry: {
    name: { he: 'סימטריה', en: 'Symmetry' },
    what: { he: 'מחלקים את האוקטבה לחלקים שווים, ועוברים בין אקורדים בצעד אחד.', en: 'Split the octave into equal parts, and move between chords one step at a time.' },
    whatSay: { he: 'מחלקים את האוקטבה לחלקים שווים.', en: 'You split the octave into equal parts.' },
    why: { he: 'כך עובדים מוקטן, מוגדל ומעגלי קולטריין', en: 'How diminished, augmented and Coltrane cycles work' },
    whySay: { he: 'מכאן באים המוקטן, המוגדל, מעגלי קולטריין והמדיאנטות של מוזיקת סרטים.', en: 'This is where diminished, augmented, Coltrane cycles and film-score mediants come from.' },
    feeds: [{ g: 'tonnetz', t: { he: 'P L R', en: 'P L R' } }, { g: 'chords', t: { he: 'אקורדים', en: 'Chords' } }, { g: 'scales', t: { he: 'סולמות', en: 'Scales' } }],
    goal: { he: 'בסוף: תשמעו חלוקה שווה ותנועה בצעד אחד', en: 'By the end: hear equal divisions and one-step moves' },
    goalSay: { he: 'בסוף היחידה תשמעו לכמה חלקים האוקטבה מתחלקת, ואיזה צליל זז בין שני אקורדים.', en: 'By the end, you will hear how the octave is split, and which note moves between two chords.' },
    demo: [
      { cap: { he: 'לשלושה: טרצות גדולות', en: 'In three: major thirds' }, ev: ev([60, 64, 68, 72]) },
      { cap: { he: 'לארבעה: טרצות קטנות', en: 'In four: minor thirds' }, ev: ev([60, 63, 66, 69, 72]) },
    ],
    base: 60,
  },
  posttonal: {
    name: { he: 'מוזיקה של המאה ה־20', en: '20th-century music' },
    what: { he: 'סטים, המודוסים של מסיאן ושורת 12 הטונים.', en: 'Sets, the modes of Messiaen and the twelve-tone row.' },
    whatSay: { he: 'מוזיקה בלי בית: סטים, מסיאן ושורות.', en: 'Music without a home key: sets, Messiaen and rows.' },
    why: { he: 'שפה של מוזיקה קלאסית מודרנית וקולנוע', en: 'The language of modern concert and film music' },
    whySay: { he: 'כך כתבו שנברג, מסיאן ווברן, וכך כותבים הרבה מוזיקה לסרטים.', en: 'This is how Schoenberg, Messiaen and Webern wrote, and much film music too.' },
    feeds: [{ g: 'intervals', t: { he: 'מרווחים', en: 'Intervals' } }, { g: 'scales', t: { he: 'מודוסים', en: 'Modes' } }, { g: 'sight', t: { he: 'שורות', en: 'Rows' } }],
    goal: { he: 'בסוף: תזהו סט, מודוס ושורה', en: 'By the end: name a set, a mode and a row form' },
    goalSay: { he: 'בסוף היחידה תזהו סט, מודוס של מסיאן וצורה של שורה.', en: 'By the end, you will name a set, a Messiaen mode and a row form.' },
    demo: [
      { cap: { he: 'שורה', en: 'A row' }, ev: ev([60, 61, 65, 63, 66, 62]) },
      { cap: { he: 'ההיפוך שלה', en: 'Its inversion' }, ev: ev([60, 59, 55, 57, 54, 58]) },
    ],
    base: 54,
  },
  barry: {
    name: { he: 'בארי האריס', en: 'Barry Harris' },
    what: { he: 'אקורד שישית ומוקטן מתחלפים, וכל הרמוניה נבנית מהם.', en: 'A sixth chord and a diminished chord take turns, and harmony grows from them.' },
    whatSay: { he: 'שישית ומוקטן מתחלפים.', en: 'Sixth and diminished take turns.' },
    why: { he: 'הבסיס לשפת הביבופ', en: 'The ground of the bebop language' },
    whySay: { he: 'מכאן באים הקווים, הקולות והתנועה של הביבופ.', en: 'Bebop lines, voicings and movement grow from this.' },
    feeds: [{ g: 'sixdim', t: { he: 'שישית-מוקטן', en: 'Sixth-dim' } }, { g: 'voicing', t: { he: 'קולות', en: 'Voicings' } }, { g: 'prog', t: { he: 'מהלכים', en: 'Changes' } }],
    goal: { he: 'בסוף: תשמעו את השישית והמוקטן בתוך המוזיקה', en: 'By the end: hear the sixth and the diminished inside the music' },
    goalSay: { he: 'בסוף היחידה תשמעו איפה השישית ואיפה המוקטן.', en: 'By the end, you will hear where the sixth is and where the diminished is.' },
    demo: [
      { cap: { he: 'סולם שישית-מוקטן', en: 'The sixth-diminished scale' }, ev: ev([60, 62, 64, 65, 67, 68, 69, 71, 72], 0.26, 0.24) },
      { cap: { he: 'C6 · B°7 · C6', en: 'C6 · B°7 · C6' }, ev: [{ m: [48, 60, 64, 67, 69], t: 0, d: 0.6 }, { m: [47, 59, 62, 65, 68], t: 0.6, d: 0.6 }, { m: [48, 60, 64, 67, 69], t: 1.2, d: 0.9 }], end: 'home' },
    ],
    base: 47,
  },
  reharm: {
    name: { he: 'הרמון מחדש וצבע', en: 'Reharmonizing and color' },
    what: { he: 'אותה מנגינה, אקורדים אחרים.', en: 'The same melody, other chords.' },
    whatSay: { he: 'אותה מנגינה, עם אקורדים אחרים.', en: 'The same melody, with other chords.' },
    why: { he: 'כך עיבוד הופך שיר מוכר לחדש', en: 'How an arrangement makes a known song new' },
    whySay: { he: 'כך מעבדים ונגני ג׳אז הופכים שיר מוכר למשהו חדש.', en: 'This is how arrangers and jazz players make a known song new.' },
    feeds: [{ g: 'reharm', t: { he: 'הרמון', en: 'Reharm' } }, { g: 'mirror', t: { he: 'מראה', en: 'Mirror' } }, { g: 'prog', t: { he: 'מהלכים', en: 'Changes' } }],
    goal: { he: 'בסוף: תשמעו איזה אקורד הוחלף, ובמה', en: 'By the end: hear which chord was replaced, and with what' },
    goalSay: { he: 'בסוף היחידה תשמעו איזה אקורד הוחלף, ובמה.', en: 'By the end, you will hear which chord was replaced, and with what.' },
    demo: [
      { cap: { he: 'צליל אחד, שלושה אקורדים', en: 'One note, three chords' }, ev: [{ m: [48, 64, 67, 72], t: 0, d: 0.7 }, { m: [44, 60, 63, 67, 72], t: 0.7, d: 0.7 }, { m: [41, 56, 65, 72], t: 1.4, d: 0.9 }] },
      { cap: { he: 'G7 ואז המראה שלו, Fm6', en: 'G7, then its mirror Fm6' }, ev: [{ m: [43, 59, 62, 65], t: 0, d: 0.6 }, { m: [48, 60, 64, 67], t: 0.6, d: 0.7 }, { m: [41, 56, 60, 62], t: 1.4, d: 0.6 }, { m: [48, 60, 64, 67], t: 2, d: 0.9 }], end: 'home' },
    ],
    base: 41,
  },
  jazz: {
    name: { he: 'אוזן של ג׳אז', en: 'A jazz ear' },
    what: { he: 'ii–V–I, צלילים מנחים, טרנאראונדים וסווינג.', en: 'ii–V–I, guide tones, turnarounds and swing.' },
    whatSay: { he: 'שומעים את המהלכים של הג׳אז.', en: 'You hear the moves of jazz.' },
    why: { he: 'כדי לנגן סטנדרטים מהאוזן', en: 'To play standards by ear' },
    whySay: { he: 'מי ששומע את המהלכים, יכול ללוות ולאלתר על סטנדרטים.', en: 'Hear the changes, and you can comp and improvise on standards.' },
    feeds: [{ g: 'prog', t: { he: 'מהלכים', en: 'Changes' } }, { g: 'standard', t: { he: 'סטנדרטים', en: 'Standards' } }, { g: 'voicing', t: { he: 'קולות', en: 'Voicings' } }],
    goal: { he: 'בסוף: תשמעו את המהלך של סטנדרט', en: 'By the end: hear the changes of a standard' },
    goalSay: { he: 'בסוף היחידה תשמעו את המהלך של סטנדרט.', en: 'By the end, you will hear the changes of a standard.' },
    demo: [
      { cap: { he: 'ii – V – I', en: 'ii – V – I' }, ev: [{ m: [50, 60, 65, 69], t: 0, d: 0.7 }, { m: [43, 59, 65, 69], t: 0.7, d: 0.7 }, { m: [48, 59, 64, 69], t: 1.4, d: 1 }], end: 'home' },
      { cap: { he: 'בסווינג', en: 'Swung' }, ev: swung(8) },
    ],
    base: 43,
  },
  world: {
    name: { he: 'מקאמים ומקצבים מזרחיים', en: 'Maqamat and Middle-Eastern rhythm' },
    what: { he: 'סולמות ומקצבים של המוזיקה הערבית והמזרחית.', en: 'The scales and rhythms of Arabic and Middle-Eastern music.' },
    whatSay: { he: 'סולמות ומקצבים מזרחיים.', en: 'Middle-Eastern scales and rhythms.' },
    why: { he: 'צבעים שאין בסולם המערבי', en: 'Colors the Western scale does not have' },
    whySay: { he: 'כל מקאם הוא צבע ודרך מלודית משלו.', en: 'Each maqam is its own color and melodic path.' },
    feeds: [{ g: 'scales', t: { he: 'מקאמים', en: 'Maqamat' } }, { g: 'rhythm', t: { he: 'מקצבים', en: 'Rhythms' } }, { g: 'intervals', t: { he: 'מרווחים', en: 'Intervals' } }],
    goal: { he: 'בסוף: תזהו מקאם ומקצב', en: 'By the end: name a maqam and a rhythm' },
    goalSay: { he: 'בסוף היחידה תזהו מקאם ומקצב.', en: 'By the end, you will name a maqam and a rhythm.' },
    demo: [
      { cap: { he: 'חיג׳אז, עולה', en: 'Hijaz, up' }, ev: ev([62, 63, 66, 67, 69]) },
      { cap: { he: 'חיג׳אז, יורד', en: 'Hijaz, down' }, ev: ev([69, 67, 66, 63, 62]), end: 'home' },
    ],
    base: 60,
    home: 62,
  },
};

/** Courses whose units are mostly playing (technique / vocal families): a course-level what and a why per section. */
export const COURSE_UNIT: Record<CourseId, { what: T2; whatSay: T2; why: Record<Section, T2> } | null> = {
  keys: {
    what: { he: 'ליד הפסנתר: טכניקה, אוזן וקריאה, קצת מכל אחד.', en: 'At the piano: technique, ear and reading, a little of each.' },
    whatSay: { he: 'ביחידה הזאת, טכניקה, אוזן וקריאה ליד הפסנתר.', en: 'This unit: technique, ear and reading at the piano.' },
    why: {
      beginner: { he: 'הרגלים טובים עכשיו מקלים על כל צעד אחר כך.', en: 'Good habits now make every later step easier.' },
      developing: { he: 'כשהצורות בידיים, האוזן פנויה להקשיב.', en: 'With the shapes in your hands, your ear is free to listen.' },
      solid: { he: 'קולות וזמן הם מה שהלהקה שומעת מכם.', en: 'Voicings and time are what the band hears from you.' },
      advanced: { he: 'שליטה בכל הסולמות הופכת ידע למוזיקה.', en: 'Fluency in every key turns knowledge into music.' },
    },
  },
  guitar: {
    what: { he: 'על הגיטרה: טכניקה, צוואר ואוזן, קצת מכל אחד.', en: 'On the guitar: technique, the neck and your ear.' },
    whatSay: { he: 'ביחידה הזאת, טכניקה, צוואר ואוזן על הגיטרה.', en: 'This unit: technique, the neck and your ear on the guitar.' },
    why: {
      beginner: { he: 'ידיים רגועות וזמן יציב, ואז הכול נשמע טוב יותר.', en: 'Relaxed hands and steady time make everything sound better.' },
      developing: { he: 'צורות על הצוואר פותחות כל סולם.', en: 'Shapes on the neck open every key.' },
      solid: { he: 'ליווי טוב הוא מה שהופך גיטריסט לחבר להקה.', en: 'Good comping is what makes a guitarist a band member.' },
      advanced: { he: 'חופש על הצוואר הופך רעיונות לנגינה.', en: 'Freedom on the neck turns ideas into playing.' },
    },
  },
  bass: {
    what: { he: 'על הבס: זמן, צוואר ואוזן, קצת מכל אחד.', en: 'On the bass: time, the neck and your ear.' },
    whatSay: { he: 'ביחידה הזאת, זמן, צוואר ואוזן על הבס.', en: 'This unit: time, the neck and your ear on the bass.' },
    why: {
      beginner: { he: 'הלהקה נשענת על הזמן של הבסיסט.', en: 'The band leans on the bassist’s time.' },
      developing: { he: 'צלילי האקורד הם מה שהבס מוסיף להרמוניה.', en: 'Chord tones are what the bass adds to the harmony.' },
      solid: { he: 'בס מהלך טוב נושא את כל הלהקה.', en: 'A good walking line carries the whole band.' },
      advanced: { he: 'שליטה בכל הסולמות משחררת אתכם לנגן.', en: 'Fluency in every key frees you to play.' },
    },
  },
  drums: {
    what: { he: 'על התופים: זמן, מכות וגרוב, קצת מכל אחד.', en: 'On the kit: time, strokes and groove.' },
    whatSay: { he: 'ביחידה הזאת, זמן, מכות וגרוב על התופים.', en: 'This unit: time, strokes and groove on the kit.' },
    why: {
      beginner: { he: 'זמן יציב הוא הדבר הראשון שהלהקה צריכה.', en: 'Steady time is the first thing a band needs.' },
      developing: { he: 'שליטה בדינמיקה הופכת קצב לגרוב.', en: 'Control of dynamics turns a beat into a groove.' },
      solid: { he: 'תחושות שונות פותחות סגנונות חדשים.', en: 'New feels open new styles.' },
      advanced: { he: 'חופש בזמן הוא מה שמאפשר לשוחח עם הלהקה.', en: 'Freedom in time lets you talk with the band.' },
    },
  },
  voice: {
    what: { he: 'בקול: דיוק, נשימה ושירים, קצת מכל אחד.', en: 'With your voice: pitch, breath and songs.' },
    whatSay: { he: 'ביחידה הזאת, דיוק, נשימה ושירים.', en: 'This unit: pitch, breath and songs.' },
    why: {
      beginner: { he: 'צליל מדויק ונשימה יציבה הם הבסיס של כל שיר.', en: 'An in-tune note and steady breath are the base of every song.' },
      developing: { he: 'לשמוע לפני שמשמיעים, זה מה שעושה זמר מדויק.', en: 'Hearing before you sing is what makes a singer in tune.' },
      solid: { he: 'הרמוניה וזמן הם מה שמחבר אתכם ללהקה.', en: 'Harmony and time connect you to the band.' },
      advanced: { he: 'שליטה בקול משחררת אתכם לאלתר.', en: 'Control of your voice frees you to improvise.' },
    },
  },
  ear: null,
};

/**
 * Which theme copy describes a unit. A unit's path theme rotates with its number, but its steps follow the prerequisite
 * order, so for Ear / Jazz the unit is described by its lead lesson (the first "lesson:" step) when one maps to a copy,
 * else by the theme most of its steps belong to, else by the path theme.
 */
export const LEAD_LESSON_THEME: Record<string, string> = {
  'lesson:basics-pitch': 'basics',
  'lesson:basics-beat': 'basics',
  'lesson:intervals': 'steps',
  'lesson:chord-intro': 'chords',
  'lesson:major-minor': 'colour',
  'lesson:degrees-135': 'home',
  'lesson:bflat-two-homes': 'home',
  'lesson:cadences': 'harmony',
  'lesson:rhythm-r1': 'pulse',
  // The shared theory lessons (2026-11-19).
  'lesson:chord-numbers': 'harmony',
  'lesson:sevenths': 'chords',
  'lesson:six-dim': 'chords',
  'lesson:scales-mm': 'steps',
  'lesson:mode-colours': 'colour',
};
/** Topics of the advanced units -> their unit copy (via the topic groups, plus the post-tonal pack). */
const GROUP_THEME: Record<string, string> = { symmetry: 'symmetry', barry: 'barry', 'barry-2': 'barry', 'reharm-color': 'reharm', jazz: 'jazz', world: 'world' };
const ADVANCED_TOPIC_THEME: Record<string, string> = {
  ...Object.fromEntries(TOPIC_GROUPS.flatMap((g) => (GROUP_THEME[g.id] ? g.topics.map((tp) => [tp, GROUP_THEME[g.id]]) : []))),
  'set-classes': 'posttonal',
  'messiaen-modes': 'posttonal',
  'twelve-tone': 'posttonal',
  'negative-harmony': 'reharm',
};
export function unitThemeOf(course: CourseId, pathTheme: string | undefined, steps: readonly { id: string; sub?: string }[], themes: readonly { id: string; subs: string[] }[]): string | undefined {
  if (course !== 'ear') return pathTheme;
  // An advanced unit (Symmetry, post-tonal, Barry Harris, reharm, jazz ear, maqamat) is described by what most of its
  // topic steps are, before the lead lesson (2026-11-19: the new units fell back to a generic copy).
  const adv = new Map<string, number>();
  const topics = steps.map((x) => /^topic:([a-z0-9-]+):/.exec(x.id)?.[1]).filter((x): x is string => !!x);
  for (const tp of topics) {
    const th = ADVANCED_TOPIC_THEME[tp];
    if (th) adv.set(th, (adv.get(th) ?? 0) + 1);
  }
  const top = [...adv].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] * 2 >= topics.length) return top[0];
  const lead = steps.find((x) => x.id.startsWith('lesson:') && LEAD_LESSON_THEME[x.id]);
  if (lead) return LEAD_LESSON_THEME[lead.id];
  const inT = (sub: string, t: { subs: string[] }) => t.subs.some((x) => (x.endsWith('/') ? sub.startsWith(x) : sub === x));
  let best = pathTheme, n = 0;
  for (const t of themes) {
    const k = steps.filter((x) => x.sub && inT(x.sub, t)).length;
    if (k > n || (k === n && t.id === pathTheme)) [best, n] = [t.id, k];
  }
  return best;
}

/**
 * RESEARCH-TOP-TIERS §7 "Openers": the new top units of the playing courses get their own what / why — piano and guitar
 * "Harris harmony at the top" and "Lines at tempo", bass "Walking at the top" and "The duo line", guitar "Sequences".
 */
export type TopUnit = 'harris-top' | 'lines-tempo' | 'walk-top' | 'duo' | 'sequences' | 'switching';
export const TOP_UNIT_COPY: Record<TopUnit, { title: T2; what: T2; whatSay: T2; why: T2 }> = {
  'harris-top': {
    title: { he: 'הרמוניית האריס בפסגה', en: 'Harris harmony at the top' },
    what: { he: 'השאלה, שמונה הביטויים, ואז בתוך שיר.', en: 'Borrowing, the eight expressions, then in a tune.' },
    whatSay: { he: 'ביחידה הזאת, ההרמוניה של בארי האריס בפסגה.', en: 'This unit: Barry Harris harmony at the top.' },
    why: { he: 'כך כל אקורד נע, וההרמוניה שרה.', en: 'Every chord moves, and the harmony sings.' },
  },
  'lines-tempo': {
    title: { he: 'קווים בטמפו', en: 'Lines at tempo' },
    what: { he: 'החוקים והמתארים של האריס, בטמפו ביבופ.', en: 'Harris rules and outlines at bebop tempo.' },
    whatSay: { he: 'ביחידה הזאת, קווי האריס בטמפו ביבופ.', en: 'This unit: Harris lines at bebop tempo.' },
    why: { he: 'בטמפו, השפה צריכה להיות באצבעות.', en: 'At tempo, the language has to be in your fingers.' },
  },
  'walk-top': {
    title: { he: 'בס מהלך בפסגה', en: 'Walking at the top' },
    what: { he: 'הליכה חופשית על תחליפים וצורות ארוכות.', en: 'Free walking over substitutes and long forms.' },
    whatSay: { he: 'ביחידה הזאת, בס מהלך בפסגה.', en: 'This unit: walking at the top.' },
    why: { he: 'קו חופשי ובטוח נושא את הלהקה בכל מהלך.', en: 'A free, sure line carries the band through any changes.' },
  },
  duo: {
    title: { he: 'קו הדואו', en: 'The duo line' },
    what: { he: 'בלי ליווי: כל אקורד נשמע בקו שלכם.', en: 'No comping: every chord sounds in your line.' },
    whatSay: { he: 'ביחידה הזאת, קו הדואו.', en: 'This unit: the duo line.' },
    why: { he: 'בדואו, הבס הוא כל ההרמוניה.', en: 'In a duo, the bass is the whole harmony.' },
  },
  // SPEC-SCALE-SWITCHING §6.4, §6.6: the piano's "Switching scales" unit (SW0–SW4)
  switching: {
    title: { he: 'מעבר בין סולמות', en: 'Switching scales' },
    what: { he: 'סולם מכל דרגה, ואז מעבר לסולם השכן באמצע קו.', en: 'A scale from any degree, then on into the next key mid-line.' },
    whatSay: { he: 'ביחידה הזאת, עוברים בין סולמות באמצע קו, בלי להתחיל מחדש.', en: 'This unit: switching scales mid-line, without restarting.' },
    why: { he: 'כך עוברים בין אקורדים ומפתחות בלי לעצור את הקו.', en: 'That is how a line moves through chords and keys without stopping.' },
  },
  sequences: {
    title: { he: 'סקוונסים', en: 'Sequences' },
    what: { he: 'פריטה ולגאטו בקבוצות של שלושה וארבעה.', en: 'Picked and legato sequences in groups of three and four.' },
    whatSay: { he: 'ביחידה הזאת, סקוונסים בפריטה ובלגאטו.', en: 'This unit: picked and legato sequences.' },
    why: { he: 'סקוונסים מחברים מהירות ושליטה.', en: 'Sequences join speed and control.' },
  },
};
/** The families that make a unit a top unit of its course (most of its technique steps in them). */
const TOP_UNIT_FAMILIES: Record<CourseId, [TopUnit, RegExp][] | null> = {
  keys: [['switching', /^k-switch-[1-5]$/], ['lines-tempo', /^(k-hlfast)-/], ['harris-top', /^(k-sharm-(2[1-9]|3\d|4[0-2])|harris-(1[5-9]|2\d))$/]],
  guitar: [['lines-tempo', /^(g-hlfast)-/], ['harris-top', /^g-harris-(1[0-3]|[7-9])$/], ['sequences', /^g-(picking-1[1-3]|legato-(9|10))$/]],
  bass: [['duo', /^b-walk-2[23]$/], ['walk-top', /^(b-cadlib-[56]|b-walk-1[1368])$/]],
  ear: null,
  voice: null,
  drums: null,
};
/** The top unit a playing course's unit is (its steps' level ids), else undefined: half or more of its level steps. */
export function topUnitOf(course: CourseId, levelIds: readonly string[]): TopUnit | undefined {
  const rules = TOP_UNIT_FAMILIES[course];
  if (!rules || !levelIds.length) return undefined;
  for (const [u, re] of rules) if (levelIds.filter((id) => re.test(id)).length * 2 >= levelIds.length) return u;
  return undefined;
}

/** The unit opener's copy for a course and a unit (theme copy for Ear / Jazz, course copy for the playing courses). */
export function unitCopy(course: CourseId, theme: string | undefined, section: Section, top?: TopUnit): { what: T2; whatSay: T2; why: T2; whySay: T2; theme: UnitThemeCopy } {
  const th = UNIT_THEMES[theme ?? ''] ?? UNIT_THEMES.home;
  const cu = COURSE_UNIT[course];
  const tu = top && cu ? TOP_UNIT_COPY[top] : undefined;
  if (tu) return { what: tu.what, whatSay: tu.whatSay, why: tu.why, whySay: tu.why, theme: th };
  if (!cu) return { what: th.what, whatSay: th.whatSay, why: th.why, whySay: th.whySay, theme: th };
  return { what: cu.what, whatSay: cu.whatSay, why: cu.why[section], whySay: cu.why[section], theme: th };
}

export const UNIT_TX = {
  unit: { he: 'יחידה {n}', en: 'Unit {n}' },
  why: { he: 'למה זה חשוב', en: 'Why it matters' },
  inUnit: { he: 'ביחידה הזאת', en: 'In this unit' },
  steps: { he: '{n} צעדים', en: '{n} steps' },
  minutes: { he: 'כ־{m} דקות', en: 'About {m} min' },
  stepsSay: { he: 'ביחידה הזאת {n} צעדים קצרים, בערך {m} דקות.', en: 'This unit has {n} short steps, about {m} minutes.' },
  start: { he: 'מתחילים', en: 'Start' },
  close: { he: 'סגירה', en: 'Close' },
};
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

/** Rough minutes for a unit: about a minute and a half a step, to the nearest 5 (never under 5). */
export const unitMinutes = (steps: number): number => Math.max(5, Math.round((steps * 1.5) / 5) * 5);

// ---------------------------------------------------------------- seen flags (Settings.openers)

export interface OpenersSeen {
  /** Course openers seen (course → when). */
  course?: Partial<Record<CourseId, string>>;
  /** Unit openers seen ("<course>:<unit id>" → when). */
  unit?: Record<string, string>;
}
export const unitKey = (course: CourseId, unitId: string) => `${course}:${unitId}`;
export const courseOpenerSeen = (o: OpenersSeen | undefined, c: CourseId): boolean => !!o?.course?.[c];
export const unitOpenerSeen = (o: OpenersSeen | undefined, c: CourseId, unitId: string): boolean => !!o?.unit?.[unitKey(c, unitId)];
export const markCourseOpener = (o: OpenersSeen | undefined, c: CourseId, now: string): OpenersSeen => (o?.course?.[c] ? (o ?? {}) : { ...(o ?? {}), course: { ...(o?.course ?? {}), [c]: now } });
export const markUnitOpener = (o: OpenersSeen | undefined, c: CourseId, unitId: string, now: string): OpenersSeen => (o?.unit?.[unitKey(c, unitId)] ? (o ?? {}) : { ...(o ?? {}), unit: { ...(o?.unit ?? {}), [unitKey(c, unitId)]: now } });

/**
 * Does entering this unit show its opener on its own? Only the first entry into the current unit: never once seen, and
 * never for a unit already started (a step with stars — an existing player's unit counts as entered).
 */
export function unitOpenerDue(o: OpenersSeen | undefined, c: CourseId, unit: { id: string; status: string; steps: { state: string; stars?: number }[] }): boolean {
  if (unit.status !== 'current' || unitOpenerSeen(o, c, unit.id)) return false;
  return !unit.steps.some((x) => (x.stars ?? 0) > 0 || x.state === 'done' || x.state === 'mastered');
}

// ---------------------------------------------------------------- every narrated line (the voice inventory)

/** Every line the openers say, per language (English ones are pre-recorded: scripts/voice/inventory.ts). */
export function openerLines(lang: 'he' | 'en', tasteTitles: T2[]): string[] {
  const out: T2[] = [];
  for (const d of Object.values(COURSE_OPENERS)) {
    out.push(d.hook.say1, d.hook.say2, d.road.say, d.road.thenSay, ...d.road.stations.map((s) => s.say), ...d.how.says);
  }
  for (const row of Object.values(TRACK_OPENERS)) for (const o of Object.values(row)) if (o) out.push(o.hook.say1, o.hook.say2, o.road.say, o.road.thenSay, ...o.road.stations.map((x) => x.say));
  for (const leg of Object.values(JAZZ_LEG)) if (leg) out.push(leg.station.say, ...(leg.thenSay ? [leg.thenSay] : []));
  out.push(...DAY.says, ...Object.values(START.say), START.skipSay, GO.sayReplay, ...tasteTitles.map(GO.say));
  for (const t of Object.values(UNIT_THEMES)) out.push(t.whatSay, t.whySay, t.goalSay);
  for (const cu of Object.values(COURSE_UNIT)) if (cu) out.push(cu.whatSay, ...Object.values(cu.why));
  for (const tu of Object.values(TOP_UNIT_COPY)) out.push(tu.whatSay, tu.why);
  for (let n = 1; n <= 14; n++) out.push({ he: fill(UNIT_TX.stepsSay.he, { n, m: unitMinutes(n) }), en: fill(UNIT_TX.stepsSay.en, { n, m: unitMinutes(n) }) });
  return [...new Set(out.map((t) => t[lang]))];
}
