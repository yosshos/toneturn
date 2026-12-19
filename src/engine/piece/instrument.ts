// The piece coach's instrument adapter (owner 2026-12-02: ONE coach for piano and guitar, no double work). Pure.
//
// The coach — chunks, the tempo ladder, stages, the judge, rubato, feedback, Toni, scrolling, Continue, the library —
// lives in coach.ts / stages.ts / judge.ts / rubato.ts / take.ts and knows nothing about the instrument. Everything
// that differs between instruments is here, behind this small interface, and nowhere else:
//   (a) input + per-take grading: which input the take listens to, and the take's metrics as the shared judge reads
//       them (piano: as the take engine measured them; guitar by microphone: re-read against the score, guitarMic.ts);
//   (b) notation: the score as drawn (guitar: one treble staff an octave above the sound, voices up / down) and tab;
//   (c) metadata: range, what the coach's two "parts" are called (hands, or melody and bass), whether the music layer
//       (dynamics, touch, pedal) can be graded, whether the untimed stages can wait for each note.
// A change to the coach therefore reaches every instrument by itself. tests/pieceInstrument.test.ts guards it: the
// adapters import no coach logic, and the same take stream gives the same ladder decisions on both instruments.

import type { Drill, DrillCalibration, PlayedNote, TakeMetrics } from '../drills/types';
import { analyzeTake } from '../drills/analyze';
import type { GFrame } from '../drills/guitarAnalyze';
import type { PartInfo, Piece, PieceHand } from './score';
import { guitarScoreNotes } from './guitarMic';
import type { PieceInstrumentId as RegistryPieceInstrumentId } from '../registry';

type Bi = { en: string; he: string };
export type PieceInstrumentId = RegistryPieceInstrumentId;
export type TakeSrc = 'midi' | 'mic';

export interface PieceInstrument {
  id: PieceInstrumentId;
  /** Shown with a Beta label until the real-recording corpus validates the grading. */
  beta: boolean;
  /** Sounding range (MIDI). */
  range: [number, number];
  /** The coach's two parts ('R' / 'L' in the piece model): the hands, or the guitar's melody and bass. */
  parts: Record<PieceHand, Bi>;
  /** The "parts separate" stage's name. */
  partsStage: Bi;
  /** The music layer (written dynamics, touch, pedal) can be graded on this input. */
  musicGraded(src: TakeSrc): boolean;
  /** What the music layer covers on this instrument (one line). */
  musicWords: Bi;
  /** SPEC-LEVELS-BY-COMBINATION §6: a learned piece offers variants (its axes open by the keys sub-areas; piano only). */
  variants: boolean;
  /** The two parts are two hands on one keyboard (a one-hand passage shows the other hand greyed; the guitar's melody and bass are no hands). */
  hands: boolean;
  /** The untimed stages wait for each note (wait mode) on this input. */
  waitMode(src: TakeSrc): boolean;
  /** The input a take will most likely use (the take itself reports the real one, TakeMetrics.src). */
  srcOf(hasMidi: boolean, guitarPref: TakeSrc): TakeSrc;
  /** An imported or library piece, made ready for this instrument's coach (the parts, the sounding pitch). */
  prepare(p: Piece): Piece;
  /** A chunk drill (piece/toDrill.ts) for this instrument's take engine. */
  drill(d: Drill): Drill;
  /** The take as the shared judge reads it. `frames`: the take's raw microphone frames (absent on MIDI). */
  grade(drill: Drill, bpm: number, m: TakeMetrics, played: PlayedNote[], frames: readonly unknown[] | undefined, cal: DrillCalibration): { m: TakeMetrics; played: PlayedNote[] };
  notation: {
    /** Semitones from the sounding pitch to where it is written (guitar: +12). */
    written: number;
    /** The treble clef carries an 8 below (guitar). */
    octaveClef: boolean;
    /** A tab can be shown under the staff. */
    tab: boolean;
  };
  /** SPEC-MYSONG-IMPORT P3: the kind of part a score import reads when the learner picks none. */
  importPart: PartInfo['kind'];
  /** The score as drawn: one note per piece note, in the same order (marks index Piece.notes). */
  view(p: Piece): Piece;
}

// ---------------------------------------------------------------- piano

export const PIANO: PieceInstrument = {
  id: 'piano',
  beta: false,
  range: [21, 108],
  parts: { R: { en: 'right hand', he: 'יד ימין' }, L: { en: 'left hand', he: 'יד שמאל' } },
  partsStage: { en: 'Hands separate', he: 'ידיים בנפרד' },
  musicGraded: (src) => src === 'midi',
  variants: true,
  hands: true,
  musicWords: { en: 'the written dynamics, articulation and pedal', he: 'הדינמיקה, הארטיקולציה והפדל הכתובים' },
  waitMode: (src) => src === 'midi',
  srcOf: (hasMidi) => (hasMidi ? 'midi' : 'mic'),
  prepare: (p) => p,
  drill: (d) => d,
  grade: (_d, _b, m, played) => ({ m, played }),
  notation: { written: 0, octaveClef: false, tab: false },
  importPart: 'keys',
  view: (p) => p,
};

// ---------------------------------------------------------------- guitar

/**
 * The guitar's parts: voice 1 (stems up, the melody) is 'R', voice 2 (stems down, the bass) is 'L'. A piece already on
 * two staves keeps its hands; one staff (the parser's middle-C split, `oneStaff`) is split again by its voices. A single
 * line without voices (a MIDI file) puts the lowest note of each onset with two or more notes in the bass, the rest in
 * the melody.
 */
export function guitarParts(piece: Piece): Piece {
  const { oneStaff, ...p } = piece;
  if (!oneStaff && p.notes.some((n) => n.hand === 'L')) return piece;
  const voiced = p.notes.some((n) => n.voice === 2);
  if (voiced) return { ...p, notes: p.notes.map((n) => ({ ...n, hand: n.voice === 2 ? 'L' : 'R', voice: undefined })) };
  const lowest = new Map<number, number>();
  const count = new Map<number, number>();
  for (const n of p.notes) {
    const k = Math.round(n.start * 48);
    count.set(k, (count.get(k) ?? 0) + 1);
    lowest.set(k, Math.min(lowest.get(k) ?? Infinity, n.midi));
  }
  return { ...p, notes: p.notes.map((n) => {
    const k = Math.round(n.start * 48);
    return { ...n, hand: (count.get(k) ?? 0) > 1 && n.midi === lowest.get(k) ? ('L' as const) : ('R' as const) };
  }) };
}

export const GUITAR: PieceInstrument = {
  id: 'guitar',
  beta: true,
  // standard tuning, 19 frets (classical guitar): E2 … B5
  range: [40, 83],
  parts: { R: { en: 'melody', he: 'המנגינה' }, L: { en: 'bass', he: 'הבס' } },
  partsStage: { en: 'Melody and bass apart', he: 'מנגינה ובס בנפרד' },
  // the microphone hears notes and time; dynamics and touch on a guitar are not measured yet ("not measured", honestly)
  musicGraded: () => false,
  variants: false,
  hands: false,
  musicWords: { en: 'the written dynamics and phrasing (not measured on guitar yet)', he: 'הדינמיקה והפיסוק הכתובים (עוד לא נמדדים בגיטרה)' },
  waitMode: () => false,
  srcOf: (hasMidi, pref) => (hasMidi && pref === 'midi' ? 'midi' : 'mic'),
  prepare: guitarParts,
  // the take engine's guitar path: guitar capture (chroma on two-voice passages), the input chip, the route gate
  drill: (d) => ({ ...d, spec: { ...d.spec, instrument: 'guitar' }, goal: { ...d.goal, pedal: undefined } }),
  grade(drill, bpm, m, played, frames, cal) {
    // a MIDI guitar: its notes as played; the microphone: re-read against the score (guitarMic.ts)
    if (m.src === 'midi' || !frames?.length) return { m, played };
    const heard = guitarScoreNotes(drill, bpm, frames as GFrame[]);
    const g = analyzeTake(drill, bpm, heard, cal, { mic: true });
    return { m: { ...g, ...(m.src ? { src: m.src } : {}), ...(m.latUncal ? { latUncal: true } : {}), ...(m.nc ? { nc: true } : {}) }, played: heard };
  },
  notation: { written: 12, octaveClef: true, tab: true },
  importPart: 'guitar',
  // one treble staff: the melody stems up, the bass stems down, an octave above the sound
  view: (p) => {
    const two = p.notes.some((n) => n.hand === 'L') && p.notes.some((n) => n.hand === 'R');
    return { ...p, notes: p.notes.map((n) => ({ ...n, midi: n.midi + 12, hand: 'R' as const, ...(two ? { voice: n.hand === 'L' ? (2 as const) : (1 as const) } : {}) })), ...(p.ornaments ? { ornaments: p.ornaments.map((o) => ({ ...o, pitch: o.pitch + 12, hand: 'R' as const })) } : {}) };
  },
};

export const PIECE_INSTRUMENTS: Record<PieceInstrumentId, PieceInstrument> = { piano: PIANO, guitar: GUITAR };
export const pieceInstrument = (id: PieceInstrumentId | undefined | null): PieceInstrument => PIECE_INSTRUMENTS[id ?? 'piano'] ?? PIANO;
