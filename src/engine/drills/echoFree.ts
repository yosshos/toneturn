// A by-ear echo answered in free time (owner 2026-12-21, memory level-test-order-2026-12-21 "Echo timing"; AUDIT-BY-EAR §4.2
// stage a, "Free: the answer after the call, in your own time"). An echo item (the pianist's ear: one note, three notes, a
// melody, intervals, a library excerpt) is a call in `listen` and the answer in `notes`, in rounds. Its stage a plays each
// call (no click, no count-in), waits for the learner's answer in their own time, then the next call; the answer is graded
// by the one free grader (rubato.ts analyzeFree: the notes, in order, no timing). Pure; the screen (RubatoTake) plays the calls.
import type { Drill, ExpNote } from './types';

/**
 * The pianist's-ear kinds answered by playing back what was heard, as written notes: a call, then the same line (owner
 * 2026-12-21: free first, then a slow click). The bass line (one bass note per chord) and the transpositions (the heard
 * line in the heard or another key) are one written line each, so the one free grader (rubato.ts analyzeFree: the notes,
 * in order, no timing) judges them. The kinds NOT listed (chords, harmonise, two-part, the progressions) are answered with
 * voicings the timed grader reads as pitch-class sets (`goal.chordSets`: any inversion, any octave), which the free
 * grader (exact pitches in order) cannot judge: they stay timed from the engine's own start (VOICED_EAR_KINDS).
 */
const ECHO_KINDS = new Set(['echo-note', 'echo-motif', 'echo-melody', 'echo-tones', 'intervals', 'bass-line', 'transpose', 'transpose-k']);
/** The pianist's-ear kinds answered with voicings: timed from the first take (see ECHO_KINDS). */
export const VOICED_EAR_KINDS: readonly string[] = ['chords', 'harmonise', 'two-part', 'prog-iivi', 'prog-rootless', 'prog-secinv', 'prog-subs', 'prog-altered', 'prog-blues', 'prog-bridge'];

/** An echo item: a piano call in `listen`, its answer in `notes`, in rounds (a call window then the answer). */
export function isEchoCall(d: Drill): boolean {
  if (!d.listen || d.phrase || d.spec.family !== 'k-ear' || d.notes.length === 0 || !d.listen.windows.length) return false;
  return ECHO_KINDS.has(d.spec.kind) || d.spec.kind.startsWith('echo-ee-');
}

/** One round of an echo: the call to play and the answer's onset groups to wait for. */
export interface EchoRound {
  /** The call's notes (indexes into `drill.listen.notes`), the key's cadence included in the first round. */
  call: number[];
  /** The call's first beat (the notes are heard from here) and its end. */
  from: number;
  to: number;
  /** The answer's written onsets: groups of notes struck together. */
  groups: number;
}

/** The rounds of an echo item in order. The answer of a round lies between its call window's end and the next window. */
export function echoRounds(d: Drill): EchoRound[] {
  if (!isEchoCall(d)) return [];
  const w = d.listen!.windows;
  const out: EchoRound[] = [];
  w.forEach(([a, b], r) => {
    const lo = r === 0 ? -Infinity : a;
    const call: number[] = [];
    d.listen!.notes.forEach((n, i) => {
      if (n.beat >= lo - 1e-6 && n.beat < b - 1e-6) call.push(i);
    });
    const next = w[r + 1]?.[0] ?? Infinity;
    const ans = d.notes.filter((n: ExpNote) => n.beat >= b - 1e-6 && n.beat < next - 1e-6);
    const onsets = new Set(ans.map((n) => Math.round(n.beat * 1e4)));
    out.push({ call, from: r === 0 ? 0 : a, to: b, groups: onsets.size });
  });
  return out;
}

/** Every answer onset of the item (the groups the free grader expects), in all rounds. */
export const echoGroups = (d: Drill): number => echoRounds(d).reduce((s, r) => s + r.groups, 0);

/** The item with only round `r`'s call, its beats counted from the round's start (the screen plays it as is). */
export function echoCallOf(d: Drill, r: number): Drill | null {
  const x = echoRounds(d)[r];
  if (!x) return null;
  return { ...d, meter: 0, listen: { ...d.listen!, notes: x.call.map((i) => ({ ...d.listen!.notes[i], beat: d.listen!.notes[i].beat - x.from })) } };
}
