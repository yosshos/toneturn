// The real-recording regression corpus: file schema (docs/CORPUS-RECORDING-GUIDE.md).
//
//   tests/corpus/<instrument>/<case>/
//     <audio>.wav      the take (mono or stereo; 8/16/24/32-bit PCM or 32/64-bit float), or synth.json (placeholders)
//     expected.json    what the grader should output (CorpusExpected)
//     meta.json        who / where / what device (CorpusMeta)
//
// Every file is validated on load; a bad file is a clear error naming the case and the field.

import type { ChordCandidate, ChordQuality } from '../../src/engine/chordRecognize';

export type CorpusInstrument = 'voice' | 'guitar' | 'bass' | 'piano' | 'drums';
export const INSTRUMENTS: CorpusInstrument[] = ['voice', 'guitar', 'bass', 'piano', 'drums'];

export type CaseStatus = 'active' | 'known-fail';

interface ExpectedBase {
  /** "active" (default): a FAIL breaks the test. "known-fail": a known gap, reported but never breaks CI. */
  status?: CaseStatus;
  /** Why it is a known fail (required with status "known-fail"). */
  reason?: string;
  /** The audio file in the case folder (default: the only .wav there). */
  audio?: string;
  /** Free text for the report. */
  comment?: string;
}

/** A sung (or played single-line) note to measure. Times are in the file (ms). */
export interface VoiceNote {
  /** MIDI number (60 = C4) or a name: "C4", "F#3", "Bb4". */
  note: number | string;
  startMs: number;
  endMs: number;
  /** The true deviation in cents, when known (a tuner reading, a synthetic take). Checked within tolCents. */
  cents?: number;
  /** The grade the app should give: evaluateSung's status. */
  status?: 'accurate' | 'sharp' | 'flat' | 'wrong' | 'unclear';
}
export interface VoiceExpected extends ExpectedBase {
  kind: 'voice';
  notes: VoiceNote[];
  /** How close the measured cents must be to `cents` (default 15). */
  tolCents?: number;
  /** Octave matters (default false, as the sing-the-note game). */
  octaveSensitive?: boolean;
}

export interface ChordExpected extends ExpectedBase {
  kind: 'guitar-chord';
  /** The chord actually played on every strum in the file: "C", "Am", "G7", "F#m", "Bbmaj7", "C/E". */
  chord: string;
  /** The chord the question asked for (closed set, judgeStrum), when it differs (a wrong-chord take). Default: chord. */
  target?: string;
  /** Which recognizer to check: open set (findChord: names any chord), closed set (judgeStrum), or both (default). */
  mode?: 'open' | 'closed' | 'both';
  /** "unsure" / "again" is accepted instead of the right answer (never a wrong answer). Default true. */
  allowUnsure?: boolean;
  /** The take is ambiguous / noise: the grader must say unsure, never name a chord. */
  expectUnsure?: boolean;
  /** How many strums are in the file (default: any ≥ 1). */
  strums?: number;
}

export type OnsetDetector = 'guitar' | 'bass' | 'pad' | 'acoustic-drums';
export interface OnsetsExpected extends ExpectedBase {
  kind: 'onsets';
  /** guitar / bass: detectOnsets with the instrument's options; pad: a practice pad (energy onsets); acoustic-drums: band onsets. */
  detector: OnsetDetector;
  /** Hand-labelled onset times in the file (ms). Or `labels`. */
  onsetsMs?: number[];
  /** An Audacity label export (start<TAB>end<TAB>text per line, seconds) in the case folder, instead of onsetsMs. */
  labels?: string;
  /** A detected onset counts as a hit within this many ms of a label (default 30). */
  toleranceMs?: number;
  /** Allowed missed labels / extra detections (default 0 / 0). */
  maxMissed?: number;
  maxExtra?: number;
  /** Allowed mean |error| over the hits (ms), optional. */
  maxMeanAbsMs?: number;
}

/** One expected piano event: a single note or a chord, at a beat (bpm 60 → beat = seconds after beat0Ms). */
export interface PianoEvent {
  beat: number;
  /** MIDI numbers or names. One = a single note (pitch tracker); several = a chord (score-informed chroma). */
  pitches: (number | string)[];
}
export interface PianoExpected extends ExpectedBase {
  kind: 'piano-mic';
  bpm: number;
  /** Where beat 0 is in the file (ms). */
  beat0Ms: number;
  events: PianoEvent[];
  /** What the note reading must show: every note found ("all"), or limits. Omit to skip the note check. */
  notes?: 'all' | { maxMissing?: number; maxExtra?: number; minMissing?: number };
  /** The phone-mic touch measure (micTouch.ts) on a one-hand single-note line, and what it must say. */
  touch?: { goal: 'legato' | 'staccato' | 'cresc'; expect: 'no-claim' | 'measured'; /** no-claim reason: "fast" | "few" | "quiet". */ reason?: 'fast' | 'few' | 'quiet' };
}

export type CorpusExpected = VoiceExpected | ChordExpected | OnsetsExpected | PianoExpected;
export type CorpusKind = CorpusExpected['kind'];

export interface CorpusMeta {
  /** Placeholder generated from synth.json, not a real recording. */
  synthetic?: boolean;
  instrument: CorpusInstrument;
  /** e.g. "acoustic steel-string", "electric (DI amp sim, via phone mic)", "upright piano", "practice pad". */
  instrumentDetail?: string;
  /** Phone / laptop model: "iPhone 13", "Pixel 7", "MacBook Air M2 built-in mic". */
  device: string;
  /** "built-in" or the external mic model. */
  mic: string;
  /** Recording app and its settings ("Voice Memos, lossless", "Audacity 48 kHz 32-bit float"). */
  app?: string;
  room: 'quiet' | 'noisy';
  /** Approximate room level with the player silent, dB(A), from any phone SPL app. */
  roomDb?: number;
  /** The noise source in a noisy room: "TV", "fan", "street", "kitchen". */
  noise?: string;
  /** Distance from the mic to the instrument / mouth (cm), approximate. */
  distanceCm?: number;
  /** Anonymous player id ("P01"); never a name. */
  player: string;
  /** Self-rated level: "beginner" | "intermediate" | "advanced". */
  playerLevel?: string;
  /** Voice type for singers ("baritone", "alto"), optional. */
  voiceType?: string;
  /** YYYY-MM-DD. */
  date: string;
  notes?: string;
  /** Consent: recorded by the owner / a tester for this project, may be kept in the repository. */
  consent: { recordedFor: 'the-7th-sense-corpus'; by: 'owner' | 'tester'; agreed: true };
}

export interface SynthRecipe {
  /** Generator name (tests/corpus/synth.ts). */
  generator: string;
  /** Rate and format of the in-memory WAV the generator's samples are encoded to (exercises the decoder). */
  sampleRate?: number;
  format?: 'pcm16' | 'float32';
  channels?: 1 | 2;
  /** Generator parameters. */
  params?: Record<string, unknown>;
}

// ───────────────────────────── validation ─────────────────────────────

export class CorpusError extends Error {}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

class V {
  errs: string[] = [];
  constructor(private where: string) {}
  fail(path: string, msg: string) {
    this.errs.push(`${path}: ${msg}`);
  }
  num(o: Obj, k: string, req: boolean, min = -Infinity) {
    const v = o[k];
    if (v === undefined) return req ? this.fail(k, 'required number is missing') : undefined;
    if (!isNum(v)) return this.fail(k, `must be a number, got ${JSON.stringify(v)}`);
    if (v < min) this.fail(k, `must be ≥ ${min}, got ${v}`);
  }
  str(o: Obj, k: string, req: boolean, allowed?: readonly string[]) {
    const v = o[k];
    if (v === undefined) return req ? this.fail(k, 'required string is missing') : undefined;
    if (typeof v !== 'string' || !v.trim()) return this.fail(k, `must be a non-empty string, got ${JSON.stringify(v)}`);
    if (allowed && !allowed.includes(v)) this.fail(k, `must be one of ${allowed.join(' | ')}, got "${v}"`);
  }
  bool(o: Obj, k: string) {
    if (o[k] !== undefined && typeof o[k] !== 'boolean') this.fail(k, 'must be true or false');
  }
  noteName(path: string, v: unknown) {
    if (isNum(v) ? v < 0 || v > 127 : typeof v !== 'string' || parseNote(v) === null) this.fail(path, `must be a MIDI number 0–127 or a note name like "C4", "F#3", "Bb2"; got ${JSON.stringify(v)}`);
  }
  unknownKeys(o: Obj, known: string[], path = '') {
    for (const k of Object.keys(o)) if (!known.includes(k)) this.fail(path + k, `unknown field (known: ${known.join(', ')})`);
  }
  done<T>(x: unknown): T {
    if (this.errs.length) throw new CorpusError(`${this.where}:\n  - ${this.errs.join('\n  - ')}`);
    return x as T;
  }
}

const NOTE_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "C4" → 60, "F#3" / "F♯3" → 54, "Bb4" / "B♭4" → 70; null when not a note name. */
export function parseNote(s: string): number | null {
  const m = /^([A-Ga-g])([#♯b♭]*)(-?\d)$/.exec(s.trim());
  if (!m) return null;
  let pc = NOTE_PC[m[1].toUpperCase()];
  for (const c of m[2]) pc += c === '#' || c === '♯' ? 1 : -1;
  return pc + 12 * (Number(m[3]) + 1);
}
export const noteMidi = (n: number | string): number => (typeof n === 'number' ? n : parseNote(n)!);

const BASE_KEYS = ['kind', 'status', 'reason', 'audio', 'comment'];

function base(v: V, o: Obj) {
  v.str(o, 'status', false, ['active', 'known-fail']);
  if (o.status === 'known-fail') v.str(o, 'reason', true);
  v.str(o, 'audio', false);
}

export function validateExpected(x: unknown, where: string): CorpusExpected {
  const v = new V(`${where}/expected.json`);
  if (!isObj(x)) {
    v.fail('(root)', 'must be a JSON object');
    return v.done(x);
  }
  const kinds = ['voice', 'guitar-chord', 'onsets', 'piano-mic'];
  v.str(x, 'kind', true, kinds);
  base(v, x);
  switch (x.kind) {
    case 'voice': {
      v.unknownKeys(x, [...BASE_KEYS, 'notes', 'tolCents', 'octaveSensitive']);
      v.num(x, 'tolCents', false, 0);
      v.bool(x, 'octaveSensitive');
      if (!Array.isArray(x.notes) || !x.notes.length) v.fail('notes', 'must be a non-empty array of { note, startMs, endMs, cents?, status? }');
      else
        x.notes.forEach((n, i) => {
          if (!isObj(n)) return v.fail(`notes[${i}]`, 'must be an object');
          v.noteName(`notes[${i}].note`, n.note);
          if (!isNum(n.startMs) || !isNum(n.endMs) || n.endMs <= n.startMs) v.fail(`notes[${i}]`, 'needs startMs < endMs (numbers, ms in the file)');
          if (n.cents !== undefined && !isNum(n.cents)) v.fail(`notes[${i}].cents`, 'must be a number');
          if (n.status !== undefined && !['accurate', 'sharp', 'flat', 'wrong', 'unclear'].includes(n.status as string)) v.fail(`notes[${i}].status`, 'must be accurate | sharp | flat | wrong | unclear');
          v.unknownKeys(n, ['note', 'startMs', 'endMs', 'cents', 'status'], `notes[${i}].`);
        });
      break;
    }
    case 'guitar-chord': {
      v.unknownKeys(x, [...BASE_KEYS, 'chord', 'target', 'mode', 'allowUnsure', 'expectUnsure', 'strums']);
      v.str(x, 'chord', true);
      if (typeof x.chord === 'string' && parseChord(x.chord) === null) v.fail('chord', `cannot read the chord name "${x.chord}" (e.g. C, Am, G7, F#m, Bbmaj7, Bm7b5, Bdim7, Dsus4, E5, C/E)`);
      v.str(x, 'target', false);
      if (typeof x.target === 'string' && parseChord(x.target) === null) v.fail('target', `cannot read the chord name "${x.target}"`);
      v.str(x, 'mode', false, ['open', 'closed', 'both']);
      v.bool(x, 'allowUnsure');
      v.bool(x, 'expectUnsure');
      v.num(x, 'strums', false, 1);
      break;
    }
    case 'onsets': {
      v.unknownKeys(x, [...BASE_KEYS, 'detector', 'onsetsMs', 'labels', 'toleranceMs', 'maxMissed', 'maxExtra', 'maxMeanAbsMs']);
      v.str(x, 'detector', true, ['guitar', 'bass', 'pad', 'acoustic-drums']);
      if (x.onsetsMs === undefined && x.labels === undefined) v.fail('onsetsMs', 'give onsetsMs (array of ms) or labels (an Audacity label file name)');
      if (x.onsetsMs !== undefined && (!Array.isArray(x.onsetsMs) || !x.onsetsMs.every(isNum))) v.fail('onsetsMs', 'must be an array of numbers (ms in the file)');
      v.str(x, 'labels', false);
      v.num(x, 'toleranceMs', false, 1);
      v.num(x, 'maxMissed', false, 0);
      v.num(x, 'maxExtra', false, 0);
      v.num(x, 'maxMeanAbsMs', false, 0);
      break;
    }
    case 'piano-mic': {
      v.unknownKeys(x, [...BASE_KEYS, 'bpm', 'beat0Ms', 'events', 'notes', 'touch']);
      v.num(x, 'bpm', true, 1);
      v.num(x, 'beat0Ms', true);
      if (!Array.isArray(x.events) || !x.events.length) v.fail('events', 'must be a non-empty array of { beat, pitches }');
      else
        x.events.forEach((e, i) => {
          if (!isObj(e) || !isNum(e.beat) || !Array.isArray(e.pitches) || !e.pitches.length) return v.fail(`events[${i}]`, 'must be { beat: number, pitches: [MIDI or names] }');
          e.pitches.forEach((p, j) => v.noteName(`events[${i}].pitches[${j}]`, p));
        });
      const n = x.notes;
      if (n !== undefined && n !== 'all' && !(isObj(n) && Object.values(n).every(isNum))) v.fail('notes', 'must be "all" or { maxMissing?, maxExtra?, minMissing? }');
      const t = x.touch;
      if (t !== undefined) {
        if (!isObj(t)) v.fail('touch', 'must be { goal, expect, reason? }');
        else {
          v.str(t, 'goal', true, ['legato', 'staccato', 'cresc']);
          v.str(t, 'expect', true, ['no-claim', 'measured']);
          v.str(t, 'reason', false, ['fast', 'few', 'quiet']);
        }
      }
      if (n === undefined && t === undefined) v.fail('notes', 'give notes and / or touch (otherwise nothing is checked)');
      break;
    }
  }
  return v.done(x);
}

export function validateMeta(x: unknown, where: string): CorpusMeta {
  const v = new V(`${where}/meta.json`);
  if (!isObj(x)) {
    v.fail('(root)', 'must be a JSON object');
    return v.done(x);
  }
  v.unknownKeys(x, ['synthetic', 'instrument', 'instrumentDetail', 'device', 'mic', 'app', 'room', 'roomDb', 'noise', 'distanceCm', 'player', 'playerLevel', 'voiceType', 'date', 'notes', 'consent']);
  v.bool(x, 'synthetic');
  v.str(x, 'instrument', true, INSTRUMENTS);
  v.str(x, 'device', true);
  v.str(x, 'mic', true);
  v.str(x, 'room', true, ['quiet', 'noisy']);
  v.num(x, 'roomDb', false, 0);
  v.num(x, 'distanceCm', false, 0);
  v.str(x, 'player', true);
  if (typeof x.player === 'string' && /\s/.test(x.player.trim())) v.fail('player', 'use an anonymous id such as "P01", not a name');
  v.str(x, 'date', true);
  if (typeof x.date === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) v.fail('date', 'must be YYYY-MM-DD');
  const c = x.consent;
  if (!isObj(c) || c.recordedFor !== 'the-7th-sense-corpus' || (c.by !== 'owner' && c.by !== 'tester') || c.agreed !== true)
    v.fail('consent', 'must be { "recordedFor": "the-7th-sense-corpus", "by": "owner" | "tester", "agreed": true }');
  return v.done(x);
}

export function validateSynth(x: unknown, where: string): SynthRecipe {
  const v = new V(`${where}/synth.json`);
  if (!isObj(x)) {
    v.fail('(root)', 'must be a JSON object');
    return v.done(x);
  }
  v.unknownKeys(x, ['generator', 'sampleRate', 'format', 'channels', 'params']);
  v.str(x, 'generator', true);
  v.num(x, 'sampleRate', false, 4000);
  v.str(x, 'format', false, ['pcm16', 'float32']);
  if (x.channels !== undefined && x.channels !== 1 && x.channels !== 2) v.fail('channels', 'must be 1 or 2');
  if (x.params !== undefined && !isObj(x.params)) v.fail('params', 'must be an object');
  return v.done(x);
}

// ───────────────────────────── chord names ─────────────────────────────

const QUALITY_SUFFIX: [string, ChordQuality][] = [
  ['maj7', 'maj7'],
  ['M7', 'maj7'],
  ['m7b5', 'm7b5'],
  ['m7♭5', 'm7b5'],
  ['ø', 'm7b5'],
  ['dim7', 'dim7'],
  ['°7', 'dim7'],
  ['o7', 'dim7'],
  ['sus2', 'sus2'],
  ['sus4', 'sus4'],
  ['add9', 'add9'],
  ['m7', 'm7'],
  ['min', 'm'],
  ['m', 'm'],
  ['maj', 'M'],
  ['7', '7'],
  ['9', '9'],
  ['5', '5'],
  ['', 'M'],
];

function parsePc(s: string): { pc: number; rest: string } | null {
  const m = /^([A-G])([#♯b♭]?)(.*)$/.exec(s);
  if (!m) return null;
  const pc = (NOTE_PC[m[1]] + (m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0) + 12) % 12;
  return { pc, rest: m[3] };
}

/** "Am7" → { root 9, quality m7 }; "C/E" → bass 4; null when unreadable. */
export function parseChord(name: string): ChordCandidate | null {
  const [main, slash] = name.trim().split('/');
  const r = parsePc(main);
  if (!r) return null;
  const q = QUALITY_SUFFIX.find(([s]) => r.rest === s);
  if (!q) return null;
  if (slash === undefined) return { root: r.pc, quality: q[1] };
  const b = parsePc(slash);
  if (!b || b.rest) return null;
  return { root: r.pc, quality: q[1], ...(b.pc !== r.pc ? { bass: b.pc } : {}) };
}
