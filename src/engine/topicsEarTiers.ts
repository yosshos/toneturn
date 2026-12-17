// Ear content per level (docs/ZOOMOUT-PRODUCT-2026-12-01-A-pedagogy.md gap 1, SPEC-PROGRESS-MODEL §3.4): quick-answer
// exercises for the Ear levels that had fewer than two round-eligible exercises; earTier.ts places every one at its tier.
//
//   odd-chord          (new) Harmony L0–L2: the odd one out — major or minor among three root-position chords; four
//                      chords, broken or inverted; then with the diminished triad
//   sight-read 7–11    Sight-reading L0, L1, L6, L3, L7: read a short line and hear which note was played differently,
//                      in the treble, bass and alto clefs, on ledger lines and in the tenor clef (rated as reading the
//                      staff, notes/staff, so the topic's sight/read ladder 1–6 keeps rising)
//   three-voice 5–6    Melody L7: the lowest of three voices as a quick answer (ABRSM G8 aural A): which bass line, in
//                      scale-degree numbers; root position, then with first inversions (rated as voices, form/voices)
//   call-answer        (new) Improvisation L1–L3, three or four answers (call-response 1–4 are two-choice, so never
//                      round-eligible): which answer lands home; which fits the chord, then the new chord; which
//                      echoes the call's rhythm and shape, then keeps its rhythm and lands home
//   harmonic-rhythm    (new) Harmony L4–L6 (the audit's Ear list, E3): how often the chords change, in block chords and
//                      in a texture, then whether the changes speed up toward the cadence
//   harmonic-sequence  (new) Harmony L6–L8 (the audit's Ear list, E2): root motion by 5ths and 3rds; a two-chord model
//                      moved down or up a step, or repeated in place; the four diatonic sequence types named
//
// Nothing here is a fixed tune: every line, progression and answer is drawn from rules (scale degrees, chord tones,
// the tonic–predominant–dominant phrase, root motion) in a key and register from the seed. Pure and deterministic
// from (topic, level, seed).

import './topicsHarmony2';
import './topicsSkills';
import './topicsStageC';
import type { ChoiceQuestion, NoteEvent, Stimulus } from './lesson';
import type { PitchClass } from './pitch';
import { TOPIC_GEN, rng, pickR, shuffleR, choiceQ, nm, eventsStim, type TopicDef } from './topicKit';
import { TOPIC_TAGS, tg, type Tag } from './taxonomy';
import { threeVoices } from './topicsStageC';
import { qualityWord } from './voicing/qualities';

type Names = ChoiceQuestion['names'];
type Bi = { en: string; he: string };

const mod = (x: number, n: number) => ((x % n) + n) % n;
const MAJ = [0, 2, 4, 5, 7, 9, 11];
/** The diatonic note `i` steps above the tonic T (scale degrees; octaves by 7, negative below). */
const idx = (T: number, i: number) => T + 12 * Math.floor(i / 7) + MAJ[mod(i, 7)];
const rest = (duration: number): Stimulus => ({ kind: 'rest', duration });
const marker = (n: number): Stimulus => ({ kind: 'marker', n });
/** Major keys spelled as their signature writes them, by tonic pitch class. */
const KEY_PC: PitchClass[] = [
  { letter: 'C', acc: 0 }, { letter: 'D', acc: -1 }, { letter: 'D', acc: 0 }, { letter: 'E', acc: -1 }, { letter: 'E', acc: 0 }, { letter: 'F', acc: 0 },
  { letter: 'F', acc: 1 }, { letter: 'G', acc: 0 }, { letter: 'A', acc: -1 }, { letter: 'A', acc: 0 }, { letter: 'B', acc: -1 }, { letter: 'B', acc: 0 },
];
const ORD_EN = ['First', 'Second', 'Third', 'Fourth'];
const ORD_HE_F = ['הראשונה', 'השנייה', 'השלישית', 'הרביעית'];
const ORD_HE_M = ['הראשון', 'השני', 'השלישי', 'הרביעי'];
const SAY = [['one', 'first', 'אחת', 'ראשון'], ['two', 'second', 'שתיים', 'שני'], ['three', 'third', 'שלוש', 'שלישי'], ['four', 'fourth', 'ארבע', 'רביעי']];

/** Append levels to a topic: `gen` gets the full level number and the new level's index from 1. */
function extend(topic: string, more: Bi[], gen: (seed: number, level: number, id: string, k: number) => ReturnType<TopicDef['gen']>) {
  const base = TOPIC_GEN[topic];
  if (!base) throw new Error(`topicsEarTiers: no base topic ${topic}`);
  const baseN = base.levels.length;
  TOPIC_GEN[topic] = { ...base, levels: [...base.levels, ...more], gen: (seed, level, id) => (level <= baseN ? base.gen(seed, level, id) : gen(seed, level, id, level - baseN)) };
  return baseN;
}

// ======================================================================= odd-chord: the odd one out

const TRI = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6] } as const;
type Qual = keyof typeof TRI;
/** A triad in close position (inversion n: its n-th tone in the bass), the bass doubled an octave below. */
function triad(root: number, q: Qual, inv = 0): number[] {
  const iv = TRI[q];
  const notes = [0, 1, 2].map((k) => root + iv[(inv + k) % 3] + (inv + k >= 3 ? 12 : 0));
  return [notes[0] - 12, ...notes];
}
/** `n` distinct roots in a comfortable register, no two neighbours a semitone apart (so each chord stands alone). */
function roots(rnd: () => number, n: number): number[] {
  const out: number[] = [];
  while (out.length < n) {
    const r = 53 + Math.floor(rnd() * 10);
    if (out.includes(r) || (out.length && Math.abs(out[out.length - 1] - r) < 2)) continue;
    out.push(r);
  }
  return out;
}
const ODD_LEVELS: (Bi & { difficulty: number })[] = [
  { en: 'Three chords: one major or minor', he: 'שלושה אקורדים: אחד מז׳ור או מינור', difficulty: 960 },
  { en: 'Four chords, broken or inverted', he: 'ארבעה אקורדים, שבורים או בהיפוך', difficulty: 1010 },
  { en: 'Major, minor or diminished', he: 'מז׳ור, מינור או מוקטן', difficulty: 1060 },
];
const QUAL_NAME: Record<Qual, Bi> = { maj: qualityWord('maj'), min: qualityWord('min'), dim: qualityWord('dim') };

TOPIC_GEN['odd-chord'] = {
  title: { en: 'Odd one out: chord colours', he: 'יוצא הדופן: צבעי אקורדים' },
  skill: 'chords',
  levels: ODD_LEVELS.map(({ en, he }) => ({ en, he })),
  gen(seed, level, id) {
    const k = Math.min(ODD_LEVELS.length, Math.max(1, level));
    const rnd = rng(seed);
    const n = k === 2 ? 4 : 3;
    const quals: Qual[] = k === 3 ? ['maj', 'min', 'dim'] : ['maj', 'min'];
    const common = pickR(rnd, quals);
    const oddQ = pickR(rnd, quals.filter((q) => q !== common));
    const odd = Math.floor(rnd() * n);
    const rs = roots(rnd, n);
    const chords = rs.map((r, i) => {
      const midis = triad(r, i === odd ? oddQ : common, k === 2 ? Math.floor(rnd() * 3) : 0);
      const arp = k === 2 && rnd() < 0.5;
      return { midis, arp };
    });
    const keys = chords.map((_, i) => `c${i + 1}`);
    const names: Names = {};
    const choiceStim: Record<string, Stimulus[]> = {};
    const play = (i: number): Stimulus => ({ kind: 'chord', midis: chords[i].midis, duration: chords[i].arp ? 1.5 : 1.1, ...(chords[i].arp ? { arpeggio: true } : {}) });
    keys.forEach((key, i) => {
      names[key] = nm(`${ORD_EN[i]} chord`, `האקורד ${ORD_HE_M[i]}`, ...SAY[i]);
      choiceStim[key] = [play(i)];
    });
    const stimulus = chords.flatMap((_, i) => [marker(i + 1), rest(0.25), play(i), rest(0.55)]);
    const kinds = quals.map((q) => QUAL_NAME[q]);
    return choiceQ({
      id, topic: 'odd-chord', level, seed, skill: 'chords', difficulty: ODD_LEVELS[k - 1].difficulty,
      ask: {
        en: `${n === 3 ? 'Three' : 'Four'} chords${k === 2 ? ', some broken or inverted' : ''}: all but one are the same kind (${kinds.map((x) => x.en).join(' or ')}). Which one is different?`,
        he: `${n === 3 ? 'שלושה' : 'ארבעה'} אקורדים${k === 2 ? ', חלקם שבורים או בהיפוך' : ''}: כולם מאותו סוג (${kinds.map((x) => x.he).join(' או ')}) חוץ מאחד. איזה שונה?`,
      },
      names, answer: keys[odd], choices: keys, stimulus, choiceStim,
    });
  },
};
TOPIC_TAGS['odd-chord'] = tg(['chords', 'quality', 1]);

// ======================================================================= sight-read 7–11: one clef at a time

type Clef = 'treble' | 'bass' | 'alto' | 'tenor';
/** A reading setting: the clef, the major key (tonic pc) and its tonic note, and the scale-degree span of the line. */
interface ReadSet { clef: Clef; pc: number; tonic: number; lo: number; hi: number }
/** Per new level: the settings it draws from (keys with at most two accidentals; lines that sit where the level reads). */
const READ_SETS: ReadSet[][] = [
  // 7: treble clef, on the staff (C, G, F major)
  [{ clef: 'treble', pc: 0, tonic: 60, lo: 0, hi: 4 }, { clef: 'treble', pc: 7, tonic: 67, lo: 0, hi: 4 }, { clef: 'treble', pc: 5, tonic: 65, lo: 0, hi: 4 }],
  // 8: bass clef, on the staff
  [{ clef: 'bass', pc: 0, tonic: 48, lo: 0, hi: 4 }, { clef: 'bass', pc: 7, tonic: 43, lo: 0, hi: 4 }, { clef: 'bass', pc: 5, tonic: 53, lo: -3, hi: 1 }],
  // 9: alto clef (middle line = middle C)
  [{ clef: 'alto', pc: 0, tonic: 60, lo: -2, hi: 2 }, { clef: 'alto', pc: 2, tonic: 62, lo: -2, hi: 2 }, { clef: 'alto', pc: 7, tonic: 55, lo: 0, hi: 4 }, { clef: 'alto', pc: 10, tonic: 58, lo: 0, hi: 4 }],
  // 10: ledger lines — above the treble staff (G5–D6, F5–C6), below it (G3–D4), above the bass staff (C4–G4), below it (C2–G2)
  [
    { clef: 'treble', pc: 7, tonic: 79, lo: 0, hi: 4 }, { clef: 'treble', pc: 5, tonic: 77, lo: 0, hi: 4 },
    { clef: 'treble', pc: 0, tonic: 60, lo: -3, hi: 1 }, { clef: 'bass', pc: 0, tonic: 60, lo: 0, hi: 4 }, { clef: 'bass', pc: 0, tonic: 36, lo: 0, hi: 4 },
  ],
  // 11: tenor clef (fourth line = middle C)
  [{ clef: 'tenor', pc: 5, tonic: 53, lo: 0, hi: 4 }, { clef: 'tenor', pc: 7, tonic: 55, lo: 0, hi: 4 }, { clef: 'tenor', pc: 2, tonic: 50, lo: 0, hi: 4 }, { clef: 'tenor', pc: 0, tonic: 60, lo: -3, hi: 1 }],
];
const READ_LEVELS: (Bi & { n: number; difficulty: number; clefEn: string; clefHe: string })[] = [
  { en: 'Treble clef: four notes', he: 'מפתח סול: ארבעה צלילים', n: 4, difficulty: 790, clefEn: 'Treble clef', clefHe: 'מפתח סול' },
  { en: 'Bass clef: four notes', he: 'מפתח פה: ארבעה צלילים', n: 4, difficulty: 880, clefEn: 'Bass clef', clefHe: 'מפתח פה' },
  { en: 'Alto clef', he: 'מפתח אלט', n: 5, difficulty: 1100, clefEn: 'Alto clef', clefHe: 'מפתח אלט' },
  { en: 'Ledger lines, above and below', he: 'קווי עזר, מעל ומתחת', n: 5, difficulty: 1320, clefEn: 'Ledger lines', clefHe: 'קווי עזר' },
  { en: 'Tenor clef', he: 'מפתח טנור', n: 5, difficulty: 1560, clefEn: 'Tenor clef', clefHe: 'מפתח טנור' },
];
/** A line of `n` scale degrees inside [lo, hi]: steps and small leaps, never the same note twice in a row. */
function readLine(rnd: () => number, n: number, lo: number, hi: number): number[] {
  const out = [lo + Math.floor(rnd() * (hi - lo + 1))];
  while (out.length < n) {
    const nx = out[out.length - 1] + pickR(rnd, [-2, -1, -1, 1, 1, 2]);
    if (nx < lo || nx > hi) continue;
    out.push(nx);
  }
  return out;
}

extend(
  'sight-read',
  READ_LEVELS.map(({ en, he }) => ({ en, he })),
  (seed, level, id, k) => {
    const L = READ_LEVELS[k - 1];
    const rnd = rng(seed);
    const s = pickR(rnd, READ_SETS[k - 1]);
    const degs = readLine(rnd, L.n, s.lo, s.hi);
    const written = degs.map((d) => idx(s.tonic, d));
    // The changed note moves a scale step (up, or down at the top of the span), so it stays in the key.
    const changed = (pos: number) => written.map((m, i) => (i === pos ? idx(s.tonic, degs[i] + (degs[i] >= s.hi ? -1 : 1)) : m));
    const pos = 1 + Math.floor(rnd() * (L.n - 1));
    const keys = Array.from({ length: L.n - 1 }, (_, i) => `n${i + 2}`);
    const names: Names = {};
    const choiceStim: Record<string, Stimulus[]> = {};
    keys.forEach((kk, i) => {
      names[kk] = nm(`Note ${i + 2}`, `צליל ${i + 2}`, String(i + 2), ['second', 'third', 'fourth', 'fifth'][i]);
      choiceStim[kk] = [{ kind: 'notes', midis: changed(i + 1), each: 0.55 }];
    });
    return choiceQ({
      id, topic: 'sight-read', level, seed, skill: 'notes', difficulty: L.difficulty,
      ask: { en: `${L.clefEn}: read along — which note was played differently?`, he: `${L.clefHe}: קראו יחד — איזה צליל נוגן אחרת?` },
      names, answer: `n${pos + 1}`, choices: keys, stimulus: [{ kind: 'notes', midis: changed(pos), each: 0.55 }], choiceStim,
      show: { midis: written, clef: s.clef, key: KEY_PC[s.pc] },
    });
  },
);

// The clef levels are rated as reading the staff (notes/staff), so the topic's sight/read ladder (1–6) keeps rising.
{
  const prev = TOPIC_TAGS['sight-read'];
  const sightLevels = TOPIC_GEN['sight-read'].levels.length - READ_LEVELS.length;
  TOPIC_TAGS['sight-read'] = (l: number): Tag[] => (l > sightLevels ? tg(['notes', 'staff', 0.6], ['sight', 'read', 0.4]) : typeof prev === 'function' ? prev(l) : prev);
}

// ======================================================================= three-voice 5–6: which bass line?

/** Chords of the phrase by name: [root scale degree (0 = I), inversion (0 root position, 1 first)]. */
const CH: Record<string, [number, number]> = { I: [0, 0], I6: [0, 1], ii: [1, 0], ii6: [1, 1], iii: [2, 0], IV: [3, 0], V: [4, 0], V6: [4, 1], vi: [5, 0] };
/** The bass's scale degree (1–7) of a chord. */
const bassDeg = (c: string) => mod(CH[c][0] + 2 * CH[c][1], 7) + 1;
/**
 * A phrase in the tonic → predominant → dominant → tonic order (the phrase model): I, an optional tonic step (vi; with
 * inversions also I6 or V6–I), a predominant (IV, ii, or IV–ii; with inversions ii6), V, I.
 */
function phrase(rnd: () => number, inversions: boolean): string[] {
  for (;;) {
    const out = ['I'];
    const t = pickR(rnd, inversions ? ['', 'vi', 'I6', 'V6'] : ['', 'vi']);
    if (t === 'V6') out.push('V6', 'I');
    else if (t) out.push(t);
    const pd = pickR(rnd, inversions ? [['ii6'], ['IV', 'ii6'], ['IV'], ['ii']] : [['IV'], ['ii'], ['IV', 'ii']]);
    out.push(...pd, 'V', 'I');
    // With inversions, at least one first-inversion chord (I6, ii6 or V6).
    if (!inversions || out.some((c) => CH[c][1] === 1)) return out;
  }
}
/** Decoys: the same phrase with one inner chord's bass changed to another plausible degree. */
function bassDecoys(rnd: () => number, bass: number[], n: number): number[][] {
  const out: number[][] = [];
  const key = (b: number[]) => b.join(' ');
  const seen = new Set([key(bass)]);
  const inner = bass.map((_, i) => i).filter((i) => i > 0 && i < bass.length - 1);
  for (let tries = 0; tries < 200 && out.length < n; tries++) {
    const i = pickR(rnd, inner);
    const alt = pickR(rnd, [1, 2, 3, 4, 5, 6, 7].filter((d) => d !== bass[i] && d !== bass[i - 1] && d !== bass[i + 1]));
    const b = bass.map((d, j) => (j === i ? alt : d));
    if (seen.has(key(b))) continue;
    seen.add(key(b));
    out.push(b);
  }
  return out;
}
const bassName = (b: number[]) => b.join(' – ');

extend(
  'three-voice',
  [
    { en: 'Quick: which bass line? Root position', he: 'מהיר: איזה קו בס? מצב יסודי' },
    { en: 'Quick: which bass line? With inversions', he: 'מהיר: איזה קו בס? עם היפוכים' },
  ],
  (seed, level, id, k) => {
    const rnd = rng(seed);
    const inv = k === 2;
    const prog = phrase(rnd, inv);
    const pc = mod(seed, 12);
    const T = 60 + mod(pc - 60, 12) - (mod(pc - 60, 12) > 6 ? 12 : 0);
    const v = threeVoices(T, prog.map((c) => CH[c]), MAJ, rnd);
    const bass = prog.map(bassDeg);
    const opts = [bass, ...bassDecoys(rnd, bass, 3)];
    const beat = 60 / 66;
    const ev: NoteEvent[] = [];
    prog.forEach((_, i) => {
      for (const m of [v.up[i], v.mid[i], v.low[i]]) ev.push({ midi: m, start: i * beat, duration: beat * 0.95, velocity: 0.6 });
    });
    const len = prog.length * beat + 0.3;
    // A candidate bass line alone, each note nearest the real bass note at its place.
    const line = (b: number[]): Stimulus => {
      const ms = b.map((d, i) => {
        let best = NaN;
        for (let m = v.low[i] - 6; m <= v.low[i] + 6; m++) if (mod(m - T, 12) === MAJ[d - 1] && !(Math.abs(best - v.low[i]) <= Math.abs(m - v.low[i]))) best = m;
        return best;
      });
      return { kind: 'notes', midis: ms, each: 0.6 };
    };
    const names: Names = {};
    const choiceStim: Record<string, Stimulus[]> = {};
    for (const o of opts) {
      names[bassName(o)] = nm(bassName(o), bassName(o));
      choiceStim[bassName(o)] = [line(o)];
    }
    return choiceQ({
      id, topic: 'three-voice', level, seed, skill: 'form', difficulty: inv ? 1680 : 1600,
      ask: { en: 'Three voices: which is the lowest voice, in scale degrees?', he: 'שלושה קולות: מהו הקול התחתון, בדרגות הסולם?' },
      names, answer: bassName(bass), choices: shuffleR(rnd, opts.map(bassName)),
      stimulus: [{ kind: 'cadence', key: KEY_PC[pc] }, rest(0.4), eventsStim(ev, len)], choiceStim,
    });
  },
);

// The quick levels are rated as voices and texture (form/voices, as two-voice), so the written ladder keeps rising.
{
  const prev = TOPIC_TAGS['three-voice'];
  const writtenLevels = TOPIC_GEN['three-voice'].levels.length - 2;
  TOPIC_TAGS['three-voice'] = (l: number): Tag[] => (l > writtenLevels ? tg(['form', 'voices', 0.6], ['dictation', 'two-part', 0.4]) : typeof prev === 'function' ? prev(l) : prev);
}

// ======================================================================= call-answer: three or four answers

/** A timed line: scale degrees with lengths in beats, at `bpm`, from `at` seconds. */
function lineEvents(T: number, degs: number[], beats: number[], bpm: number, at: number, octave = 12): { ev: NoteEvent[]; end: number } {
  const b = 60 / bpm;
  const ev: NoteEvent[] = [];
  let t = at;
  degs.forEach((d, i) => {
    ev.push({ midi: idx(T, d) + octave, start: t, duration: beats[i] * b * 0.9, velocity: 0.7 });
    t += beats[i] * b;
  });
  return { ev, end: t };
}
/** A walk of `n` scale degrees inside [lo, hi] (steps and thirds), from `start`. */
function walk(rnd: () => number, n: number, start: number, lo = -2, hi = 6): number[] {
  const out = [start];
  while (out.length < n) {
    const nx = out[out.length - 1] + pickR(rnd, [-2, -1, -1, 1, 1, 2]);
    if (nx < lo || nx > hi) continue;
    out.push(nx);
  }
  return out;
}
/** Degrees that sound open (never home): 2, 4, 6, 7 — indices 1, 3, 5, −1 (and their octaves). */
const OPEN = [1, 3, 5, -1, 6];
/** An ending on degree `end`, approached by a step: n − 1 walking notes, then a step into `end`. */
function endingOn(rnd: () => number, n: number, end: number): number[] {
  for (let tries = 0; tries < 100; tries++) {
    const into = end + (rnd() < 0.5 ? 1 : -1);
    const w = walk(rnd, n - 1, pickR(rnd, [0, 1, 2, 3, 4]));
    const last = w[w.length - 1];
    if (Math.abs(last - into) > 2 || last === into) continue;
    return [...w.slice(0, -1), last, into, end].slice(-n);
  }
  return [...walk(rnd, n - 1, 2), end];
}
const RHY_BARS = [[1, 1, 1, 1], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [1.5, 0.5, 1, 1], [0.5, 0.5, 0.5, 0.5, 2], [1, 1, 0.5, 0.5, 1], [2, 0.5, 0.5, 1]];
const sameArr = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);
/** A chord of the key as scale-degree indices (I, IV, V triads). */
const CHORD_DEG: Record<string, number[]> = { I: [0, 2, 4], IV: [3, 5, 0], V: [4, 6, 1] };
const inChord = (d: number, c: number[]) => c.includes(mod(d, 7));

interface Answer { degs: number[]; beats: number[]; good: boolean }
const CR_LEVELS: (Bi & { difficulty: number })[] = [
  { en: 'Three answers: which one lands home?', he: 'שלוש תשובות: איזו נוחתת בבית?', difficulty: 1060 },
  { en: 'Four answers: which one lands home?', he: 'ארבע תשובות: איזו נוחתת בבית?', difficulty: 1130 },
  { en: 'Three answers: which one fits the chord?', he: 'שלוש תשובות: איזו מתאימה לאקורד?', difficulty: 1240 },
  { en: 'The chord changes: which answer fits the new chord?', he: 'האקורד מתחלף: איזו תשובה מתאימה לאקורד החדש?', difficulty: 1310 },
  { en: 'Three answers: which one echoes the call?', he: 'שלוש תשובות: איזו מהדהדת את השאלה?', difficulty: 1380 },
  { en: 'Same rhythm, landing home: which answer?', he: 'אותו קצב, נחיתה בבית: איזו תשובה?', difficulty: 1440 },
];

TOPIC_GEN['call-answer'] = {
  title: { en: 'Call and response: choose the answer', he: 'שאלה ותשובה: לבחור את התשובה' },
  skill: 'improv',
  levels: CR_LEVELS.map(({ en, he }) => ({ en, he })),
  gen(seed, level, id) {
    const k = Math.min(CR_LEVELS.length, Math.max(1, level));
    const rnd = rng(seed);
    const pc = mod(seed * 5 + 3, 12);
    const T = 55 + mod(pc - 55, 12);
    const bpm = 100;
    // The call: four notes that stop open (on 2, 5 or 7), or a rhythmic bar for the echo levels.
    const callBeats = k >= 5 ? pickR(rnd, RHY_BARS) : [0.5, 0.5, 0.5, 1.5];
    const callDegs = endingOn(rnd, callBeats.length, pickR(rnd, [1, 4, -1]));
    let backing: { first: number[]; second: number[] } | null = null;
    let answers: Answer[] = [];
    let ask: Bi = { en: '', he: '' };
    const ansBeats = [0.5, 0.5, 0.5, 1.5];
    const distinct = (xs: Answer[]) => xs.every((a, i) => xs.every((b, j) => i === j || !(sameArr(a.degs, b.degs) && sameArr(a.beats, b.beats))));
    for (let tries = 0; tries < 60; tries++) {
      if (k === 1 || k === 2) {
        // Home = the tonic, reached by a step; the others stop on an unstable degree (2, 4, 6 or 7).
        const n = k === 1 ? 3 : 4;
        const ends = shuffleR(rnd, OPEN).slice(0, n - 1);
        answers = [{ degs: endingOn(rnd, 4, pickR(rnd, [0, 7])), beats: ansBeats, good: true }, ...ends.map((e) => ({ degs: endingOn(rnd, 4, e), beats: ansBeats, good: false }))];
        ask = { en: `A call, then ${n === 3 ? 'three' : 'four'} answers. Which answer sounds finished (lands home)?`, he: `שאלה, ואחריה ${n === 3 ? 'שלוש' : 'ארבע'} תשובות. איזו תשובה נשמעת גמורה (נוחתת בבית)?` };
      } else if (k === 3) {
        // Over one held chord (I, IV or V): one answer of chord tones only; two that lean on and stop on non-chord notes.
        const c = pickR(rnd, ['I', 'IV', 'V']);
        const tones = CHORD_DEG[c];
        backing = { first: tones, second: tones };
        const good = walkIn(rnd, (d) => inChord(d, tones));
        const bad = () => {
          for (let t = 0; t < 100; t++) {
            const w = walk(rnd, 4, pickR(rnd, [0, 1, 2, 3, 4, 5]));
            if (!inChord(w[3], tones) && (!inChord(w[0], tones) || !inChord(w[2], tones))) return w;
          }
          return [1, 3, 1, 3].map((x) => x + tones[0] + 1);
        };
        answers = [{ degs: good, beats: ansBeats, good: true }, { degs: bad(), beats: ansBeats, good: false }, { degs: bad(), beats: ansBeats, good: false }];
        ask = { en: 'Over the chord: which answer fits it (its notes on the beats, ending on one)?', he: 'מעל האקורד: איזו תשובה מתאימה לו (צלילי האקורד על הפעמות, וסיום על אחד מהם)?' };
      } else if (k === 4) {
        // The call over I, the answer over IV or V: the new chord's notes, the old chord's notes, or neither.
        const c = pickR(rnd, ['IV', 'V']);
        const tones = CHORD_DEG[c];
        backing = { first: CHORD_DEG.I, second: tones };
        const onlyOld = (d: number) => inChord(d, CHORD_DEG.I) && !inChord(d, tones);
        // It ends on a note the new chord has and the old one lacks, so it is heard to follow the change.
        const good = walkIn(rnd, (d) => inChord(d, tones), (d) => inChord(d, tones) && !inChord(d, CHORD_DEG.I));
        const old = walkIn(rnd, (d) => inChord(d, CHORD_DEG.I), onlyOld);
        const neither = (() => {
          for (let t = 0; t < 100; t++) {
            const w = walk(rnd, 4, pickR(rnd, [0, 1, 2, 3, 4, 5]));
            if (!inChord(w[3], tones) && !inChord(w[3], CHORD_DEG.I) && w.filter((d) => !inChord(d, tones)).length >= 2) return w;
          }
          return [2, 3, 2, 3];
        })();
        answers = [{ degs: good, beats: ansBeats, good: true }, { degs: old, beats: ansBeats, good: false }, { degs: neither, beats: ansBeats, good: false }];
        ask = { en: 'The chord changes under the answer. Which answer fits the new chord?', he: 'האקורד מתחלף מתחת לתשובה. איזו תשובה מתאימה לאקורד החדש?' };
      } else if (k === 5) {
        // The echo: the call's rhythm and shape moved by a step or a third; a new shape in the same rhythm; the same
        // shape in another rhythm.
        const shift = pickR(rnd, [1, -1, 2]);
        const otherR = pickR(rnd, RHY_BARS.filter((r) => r.length === callBeats.length && !sameArr(r, callBeats)));
        let other = walk(rnd, callBeats.length, pickR(rnd, [0, 2, 4]));
        if (sameArr(other.map((d, i) => d - callDegs[i]), other.map(() => other[0] - callDegs[0]))) other = other.map((d, i) => (i === 1 ? d + 2 : d));
        answers = [
          { degs: callDegs.map((d) => d + shift), beats: callBeats, good: true },
          { degs: other, beats: callBeats, good: false },
          { degs: callDegs.map((d) => d + shift), beats: otherR, good: false },
        ];
        ask = { en: 'Which answer echoes the call: the same rhythm and the same shape, moved?', he: 'איזו תשובה מהדהדת את השאלה: אותו קצב ואותה צורה, במקום אחר?' };
      } else {
        // The call's rhythm and home; its rhythm but an open ending; home but another rhythm.
        const otherR = RHY_BARS.filter((r) => !sameArr(r, callBeats));
        const r2 = pickR(rnd, otherR);
        answers = [
          { degs: endingOn(rnd, callBeats.length, pickR(rnd, [0, 7])), beats: callBeats, good: true },
          { degs: endingOn(rnd, callBeats.length, pickR(rnd, OPEN)), beats: callBeats, good: false },
          { degs: endingOn(rnd, r2.length, pickR(rnd, [0, 7])), beats: r2, good: false },
        ];
        ask = { en: 'Which answer keeps the call’s rhythm and lands home?', he: 'איזו תשובה שומרת על הקצב של השאלה ונוחתת בבית?' };
      }
      if (distinct(answers)) break;
    }
    const order = shuffleR(rnd, answers.map((_, i) => i));
    const keys = order.map((_, i) => `a${i + 1}`);
    const names: Names = {};
    keys.forEach((kk, i) => {
      names[kk] = nm(`${ORD_EN[i]} answer`, `התשובה ${ORD_HE_F[i]}`, ...SAY[i]);
    });
    // The call once (after the home chord), then each answer after its marker; a backing chord holds under each part.
    const ev: NoteEvent[] = [];
    let t = 0;
    const hold = (degs: number[], from: number, to: number) => {
      for (const d of degs) ev.push({ midi: idx(T - 12, d), start: from, duration: to - from, velocity: 0.3 });
    };
    for (const d of CHORD_DEG.I) ev.push({ midi: idx(T - 12, d), start: 0, duration: 0.9, velocity: 0.45 });
    t = 1.2;
    const call = lineEvents(T, callDegs, callBeats, bpm, t);
    ev.push(...call.ev);
    if (backing) hold(backing.first, t, call.end);
    const head: Stimulus[] = [eventsStim(ev, call.end + 0.1), rest(0.8)];
    const one = (a: Answer): Stimulus => {
      const l = lineEvents(T, a.degs, a.beats, bpm, 0);
      const e = l.ev.slice();
      if (backing) for (const d of backing.second) e.push({ midi: idx(T - 12, d), start: 0, duration: l.end, velocity: 0.3 });
      return eventsStim(e, l.end + 0.1);
    };
    const parts = order.flatMap((ai, i) => [marker(i + 1), rest(0.25), one(answers[ai]), rest(0.7)]);
    const choiceStim: Record<string, Stimulus[]> = Object.fromEntries(order.map((ai, i) => [keys[i], [one(answers[ai])]]));
    const answer = keys[order.indexOf(answers.findIndex((a) => a.good))];
    return choiceQ({
      id, topic: 'call-answer', level, seed, skill: 'improv', difficulty: CR_LEVELS[k - 1].difficulty,
      ask, names, answer, choices: keys, stimulus: [...head, ...parts], choiceStim,
    });
  },
};
TOPIC_TAGS['call-answer'] = tg(['improv', 'answer', 0.7], ['sequences', 'melody', 0.3]);
/** Four degrees, all passing `ok`, ending on one that passes `end` (default `ok`): mostly steps between chord tones. */
function walkIn(rnd: () => number, ok: (d: number) => boolean, end: (d: number) => boolean = ok): number[] {
  const pool = [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7].filter(ok);
  for (let tries = 0; tries < 200; tries++) {
    const w = [pickR(rnd, pool)];
    while (w.length < 4) {
      const near = pool.filter((d) => d !== w[w.length - 1] && Math.abs(d - w[w.length - 1]) <= 3);
      if (!near.length) break;
      w.push(pickR(rnd, near));
    }
    if (w.length === 4 && end(w[3])) return w;
  }
  return pool.slice(0, 4);
}

// ======================================================================= harmonic-rhythm: how often the chords change

/** Diatonic triads by root degree index (0 = I): their pitch-class degree indices. */
const triadDegs = (r: number) => [r, r + 2, r + 4];
/** Upper voices led smoothly: each chord's three tones in the voicing nearest the previous one (around middle C). */
function voiceLead(T: number, rootsDeg: number[]): number[][] {
  let prev: number[] | null = null;
  return rootsDeg.map((r) => {
    const pcs = triadDegs(r).map((d) => mod(idx(T, d), 12));
    let best: number[] = [];
    let bestCost = Infinity;
    for (let low = 55; low <= 67; low++) {
      if (!pcs.includes(mod(low, 12))) continue;
      const v = [low];
      for (let m = low + 1; v.length < 3 && m < low + 12; m++) if (pcs.includes(mod(m, 12)) && !v.some((x) => mod(x, 12) === mod(m, 12))) v.push(m);
      if (v.length < 3) continue;
      const cost = prev ? v.reduce((a, m, i) => a + Math.abs(m - prev![i]), 0) : Math.abs(v[0] - 60);
      if (cost < bestCost) {
        bestCost = cost;
        best = v;
      }
    }
    prev = best;
    const bass = 40 + mod(idx(T, r) - 40, 12);
    return [bass, ...best];
  });
}
/** A diatonic run of `n` chords from I (I, ii, IV, V, vi): never the same chord twice in a row, ending V → I. */
function diatonicRun(rnd: () => number, n: number): number[] {
  const NEXT: Record<number, number[]> = { 0: [3, 1, 5, 4], 1: [4], 3: [4, 1, 0], 4: [0, 5], 5: [3, 1] };
  if (n <= 2) return [0, pickR(rnd, [3, 4, 5])];
  for (;;) {
    const out = [0];
    while (out.length < n - 2) out.push(pickR(rnd, NEXT[out[out.length - 1]]));
    const last = out[out.length - 1];
    // The prefix must lead into V (and not be V itself), then V → I.
    if (last === 4 || !NEXT[last].includes(4)) continue;
    out.push(4, 0);
    return out;
  }
}
const RATES: Record<string, { per: number; n: ReturnType<typeof nm> }> = {
  bar: { per: 4, n: nm('Once a bar', 'פעם בתיבה', 'once a bar', 'every bar') },
  half: { per: 2, n: nm('Every two beats', 'כל שתי פעמות', 'every two beats', 'twice a bar') },
  beat: { per: 1, n: nm('Every beat', 'בכל פעמה', 'every beat') },
};
/** Chords per bar over four bars: steady, speeding up into the cadence, or slowing down. */
const SHAPES: Record<string, { perBar: number[]; n: ReturnType<typeof nm> }> = {
  steady: { perBar: [2, 2, 2, 2], n: nm('Steady', 'קבוע', 'steady', 'the same') },
  faster: { perBar: [1, 1, 2, 2], n: nm('Speeds up toward the end', 'מאיץ לקראת הסוף', 'speeds up', 'faster') },
  slower: { perBar: [2, 2, 1, 1], n: nm('Slows down toward the end', 'מאט לקראת הסוף', 'slows down', 'slower') },
};
const HR_LEVELS: (Bi & { difficulty: number })[] = [
  { en: 'Block chords: how often do they change?', he: 'אקורדים גושיים: כמה פעמים הם מתחלפים?', difficulty: 1250 },
  { en: 'In a texture: bass and broken chords', he: 'במרקם: בס ואקורדים שבורים', difficulty: 1330 },
  { en: 'Four bars: steady, speeding up or slowing down?', he: 'ארבע תיבות: קבוע, מאיץ או מאט?', difficulty: 1410 },
];
/** Bars of 4/4 at 92: per chord its start beat and length; block chords on every beat, or bass + broken chord eighths. */
function hrStim(T: number, run: number[], lens: number[], texture: boolean): Stimulus[] {
  const voiced = voiceLead(T, run);
  const b = 60 / 92;
  const ev: NoteEvent[] = [];
  let beat = 0;
  run.forEach((_, i) => {
    const [bass, ...up] = voiced[i];
    for (let k = 0; k < lens[i]; k++) {
      const at = (beat + k) * b;
      const accent = (beat + k) % 4 === 0;
      if (!texture) for (const m of voiced[i]) ev.push({ midi: m, start: at, duration: b * 0.85, velocity: accent ? 0.62 : 0.42 });
      else {
        // The bass on every beat, the right hand's broken chord in eighths (low–high, middle–high).
        ev.push({ midi: bass, start: at, duration: b * 0.9, velocity: accent ? 0.6 : 0.45 });
        const pair = (beat + k) % 2 === 0 ? [up[0], up[2]] : [up[1], up[2]];
        pair.forEach((m, j) => ev.push({ midi: m + 12, start: at + (j * b) / 2, duration: b * 0.45, velocity: 0.38 }));
      }
    }
    beat += lens[i];
  });
  return [eventsStim(ev, beat * b + 0.3)];
}

TOPIC_GEN['harmonic-rhythm'] = {
  title: { en: 'Harmonic rhythm', he: 'קצב הרמוני' },
  skill: 'cadences',
  levels: HR_LEVELS.map(({ en, he }) => ({ en, he })),
  gen(seed, level, id) {
    const k = Math.min(HR_LEVELS.length, Math.max(1, level));
    const rnd = rng(seed);
    const pc = Math.floor(rnd() * 12);
    const T = 60 + pc - (pc > 6 ? 12 : 0);
    if (k <= 2) {
      // Two bars of 4/4: the chords change once a bar, every two beats or every beat.
      const play = (rate: string): Stimulus[] => {
        const per = RATES[rate].per;
        const run = diatonicRun(rng(seed + per), 8 / per);
        return hrStim(T, run, run.map(() => per), k === 2);
      };
      const keys = Object.keys(RATES);
      const ans = pickR(rnd, keys);
      return choiceQ({
        id, topic: 'harmonic-rhythm', level, seed, skill: 'cadences', difficulty: HR_LEVELS[k - 1].difficulty,
        ask: k === 1
          ? { en: 'A chord on every beat, two bars. How often does the harmony change?', he: 'אקורד בכל פעמה, שתי תיבות. כמה פעמים ההרמוניה מתחלפת?' }
          : { en: 'Bass and broken chords, two bars. How often does the harmony change?', he: 'בס ואקורדים שבורים, שתי תיבות. כמה פעמים ההרמוניה מתחלפת?' },
        names: Object.fromEntries(keys.map((kk) => [kk, RATES[kk].n])), answer: ans, choices: keys, stimulus: play(ans),
        choiceStim: Object.fromEntries(keys.map((kk) => [kk, play(kk)])),
      });
    }
    // Four bars ending V → I: the changes stay steady, speed up into the cadence, or slow down.
    const play = (shape: string): Stimulus[] => {
      const lens = SHAPES[shape].perBar.flatMap((n) => Array.from({ length: n }, () => 4 / n));
      return hrStim(T, diatonicRun(rng(seed + lens.length * 7 + shape.length), lens.length), lens, true);
    };
    const keys = Object.keys(SHAPES);
    const ans = pickR(rnd, keys);
    return choiceQ({
      id, topic: 'harmonic-rhythm', level, seed, skill: 'cadences', difficulty: HR_LEVELS[2].difficulty,
      ask: { en: 'Four bars: do the chord changes stay steady, speed up toward the end, or slow down?', he: 'ארבע תיבות: חילופי האקורדים קבועים, מאיצים לקראת הסוף, או מאטים?' },
      names: Object.fromEntries(keys.map((kk) => [kk, SHAPES[kk].n])), answer: ans, choices: keys, stimulus: play(ans),
      choiceStim: Object.fromEntries(keys.map((kk) => [kk, play(kk)])),
    });
  },
};
TOPIC_TAGS['harmonic-rhythm'] = tg(['cadences', 'progression', 1]);

// ======================================================================= harmonic-sequence: patterns that repeat a step away
//
// The four diatonic sequences of common-practice harmony (Aldwell & Schachter, Laitz, Open Music Theory "Diatonic
// sequences"), named by their root motion: descending fifths (−5/+4: I IV vii° iii vi ii), ascending fifths (+5/−4:
// I V ii vi iii vii°), descending thirds (−4/+2: I V vi iii IV I) and ascending 5–6 (−3/+4: I vi ii vii° iii I). Every
// chord is a diatonic root-position triad of a major key from the seed; the bass plays the roots, the upper voices
// move to the nearest chord tones. Level 1 hears the root motion chord to chord (down 5ths, up 5ths, down 3rds);
// level 2 hears a two-chord model moved down a step, up a step, or repeated in place (no sequence); level 3 names the
// sequence type. Rule-generated: only the pattern of root steps is fixed, never a tune.

/** Realised bass steps in scale degrees, cycled: −4 = down a 5th, +3 = up a 4th, −2 = down a 3rd, and so on. */
const SEQ_STEPS: Record<string, number[]> = {
  desc5: [-4, 3],
  asc5: [4, -3],
  down3: [-2],
  desc3: [-3, 1],
  asc56: [-2, 3],
};
/** Root degrees (with register) of `n` chords from I. */
function seqRoots(steps: number[], n: number): number[] {
  const out = [0];
  for (let i = 1; i < n; i++) out.push(out[i - 1] + steps[(i - 1) % steps.length]);
  return out;
}
const SEQ_BPM = 96;
/** Root-position block chords, `beats` each (an optional gap after every pair: the model heard as a unit). */
function seqStim(T: number, rootsDeg: number[], beats: number, pairGap = 0): Stimulus[] {
  const voiced = voiceLead(T, rootsDeg);
  const raw = rootsDeg.map((r) => idx(T - 12, r));
  const mean = raw.reduce((a, m) => a + m, 0) / raw.length;
  const shift = 12 * Math.round((45 - mean) / 12);
  const b = 60 / SEQ_BPM;
  const ev: NoteEvent[] = [];
  let at = 0;
  rootsDeg.forEach((_, i) => {
    const strong = pairGap ? i % 2 === 0 : i === 0;
    const [, ...up] = voiced[i];
    for (const m of [raw[i] + shift, ...up]) ev.push({ midi: m, start: at, duration: beats * b * 0.9, velocity: strong ? 0.6 : 0.48 });
    at += beats * b + (pairGap && i % 2 === 1 ? pairGap : 0);
  });
  return [eventsStim(ev, at + 0.3)];
}
const SEQ_L1: Record<string, ReturnType<typeof nm>> = {
  desc5: nm('Down a 5th each time', 'בכל פעם קווינטה למטה', 'down a fifth', 'falling fifths', 'circle of fifths'),
  asc5: nm('Up a 5th each time', 'בכל פעם קווינטה למעלה', 'up a fifth', 'rising fifths'),
  down3: nm('Down a 3rd each time', 'בכל פעם טרצה למטה', 'down a third', 'falling thirds'),
};
const SEQ_L2: Record<string, ReturnType<typeof nm>> = {
  down: nm('The pair moves down a step', 'הזוג יורד בצעד', 'down a step', 'lower'),
  up: nm('The pair moves up a step', 'הזוג עולה בצעד', 'up a step', 'higher'),
  same: nm('The pair repeats in place (no sequence)', 'הזוג חוזר במקום (לא סקוונצה)', 'repeats', 'the same', 'in place'),
};
const SEQ_L3: Record<string, ReturnType<typeof nm>> = {
  desc5: nm('Descending fifths (down a 5th, up a 4th)', 'קווינטות יורדות (קווינטה למטה, קוורטה למעלה)', 'descending fifths'),
  asc5: nm('Ascending fifths (up a 5th, down a 4th)', 'קווינטות עולות (קווינטה למעלה, קוורטה למטה)', 'ascending fifths'),
  desc3: nm('Descending thirds (down a 4th, up a step)', 'טרצות יורדות (קוורטה למטה, צעד למעלה)', 'descending thirds'),
  asc56: nm('Ascending 5–6 (down a 3rd, up a 4th)', 'עולה 5–6 (טרצה למטה, קוורטה למעלה)', 'ascending five six'),
};
const SEQ_LEVELS: (Bi & { difficulty: number })[] = [
  { en: 'Root motion: down 5ths, up 5ths or down 3rds', he: 'תנועת השורשים: קווינטות למטה, קווינטות למעלה או טרצות למטה', difficulty: 1430 },
  { en: 'By step: the pair moves down, up, or stays', he: 'בצעדים: הזוג יורד, עולה או נשאר', difficulty: 1500 },
  { en: 'Name the sequence', he: 'לזהות את הסקוונצה', difficulty: 1600 },
];

TOPIC_GEN['harmonic-sequence'] = {
  title: { en: 'Harmonic sequences', he: 'סקוונצות הרמוניות' },
  skill: 'cadences',
  levels: SEQ_LEVELS.map(({ en, he }) => ({ en, he })),
  gen(seed, level, id) {
    const k = Math.min(SEQ_LEVELS.length, Math.max(1, level));
    const rnd = rng(seed);
    const pc = Math.floor(rnd() * 12);
    const T = 60 + pc - (pc > 6 ? 12 : 0);
    const base = { id, topic: 'harmonic-sequence', level, seed, skill: 'cadences' as const, difficulty: SEQ_LEVELS[k - 1].difficulty };
    if (k === 1) {
      const play = (p: string): Stimulus[] => seqStim(T, seqRoots(SEQ_STEPS[p], 6), 2);
      const keys = Object.keys(SEQ_L1);
      const ans = pickR(rnd, keys);
      return choiceQ({
        ...base,
        ask: { en: 'Six chords, roots in the bass. How does each root move to the next?', he: 'שישה אקורדים, השורשים בבס. איך כל שורש זז אל הבא?' },
        names: SEQ_L1, answer: ans, choices: keys, stimulus: play(ans),
        choiceStim: Object.fromEntries(keys.map((kk) => [kk, play(kk)])),
      });
    }
    if (k === 2) {
      // A two-chord model, three times: moved down a step (descending fifths), up a step (ascending 5–6 or ascending
      // fifths), or repeated where it is (a repetition is not a sequence).
      const upSteps = rnd() < 0.5 ? SEQ_STEPS.asc56 : SEQ_STEPS.asc5;
      const x = pickR(rnd, [3, -3, -2]);
      const STEPS: Record<string, number[]> = { down: SEQ_STEPS.desc5, up: upSteps, same: [x, -x] };
      const play = (p: string): Stimulus[] => seqStim(T, seqRoots(STEPS[p], 6), 1.5, 0.35);
      const keys = Object.keys(SEQ_L2);
      const ans = pickR(rnd, keys);
      return choiceQ({
        ...base,
        ask: { en: 'A pair of chords, played three times. Where does each repeat go?', he: 'זוג אקורדים, שלוש פעמים. לאן כל חזרה הולכת?' },
        names: SEQ_L2, answer: ans, choices: keys, stimulus: play(ans),
        choiceStim: Object.fromEntries(keys.map((kk) => [kk, play(kk)])),
      });
    }
    const play = (p: string): Stimulus[] => seqStim(T, seqRoots(SEQ_STEPS[p], 6), 1.5, 0.2);
    const keys = Object.keys(SEQ_L3);
    const ans = pickR(rnd, keys);
    return choiceQ({
      ...base,
      ask: { en: 'Which sequence is it?', he: 'איזו סקוונצה זו?' },
      names: SEQ_L3, answer: ans, choices: keys, stimulus: play(ans),
      choiceStim: Object.fromEntries(keys.map((kk) => [kk, play(kk)])),
    });
  },
};
TOPIC_TAGS['harmonic-sequence'] = tg(['cadences', 'progression', 1]);
