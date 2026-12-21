// A by-ear echo answered in free time (owner 2026-12-21, memory level-test-order-2026-12-21 "Echo timing"; AUDIT-BY-EAR §4.2
// stage a, "Free: the answer after the call, in your own time"). An echo item (the pianist's ear: one note, three notes, a
// melody, intervals, a library excerpt) is a call in `listen` and the answer in `notes`, in rounds. Its stage a plays each
// call (no click, no count-in), waits for the learner's answer in their own time, then the next call; the answer is graded
// by the one free grader (rubato.ts analyzeFree: the notes, in order, no timing). Pure; the screen (RubatoTake) plays the calls.
import type { Drill, ExpNote } from './types';

/** The pianist's-ear kinds that are a call and its echo (the rest — chords, progressions, harmonise, transpose — stay timed). */
const ECHO_KINDS = new Set(['echo-note', 'echo-motif', 'echo-melody', 'echo-tones', 'intervals']);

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
