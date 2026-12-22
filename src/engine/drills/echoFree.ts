// A by-ear echo answered in free time (owner 2026-12-21, memory level-test-order-2026-12-21 "Echo timing"; AUDIT-BY-EAR §4.2
// stage a, "Free: the answer after the call, in your own time"). An echo item (the pianist's ear: one note, three notes, a
// melody, intervals, a library excerpt) is a call in `listen` and the answer in `notes`, in rounds. Its stage a plays each
// call (no click, no count-in), waits for the learner's answer in their own time, then the next call; the answer is graded
// by the one free grader (rubato.ts analyzeFree: the notes, in order, no timing). Pure; the screen (RubatoTake) plays the calls.
import type { Drill, ExpNote, PlayedNote } from './types';
import { playedGroups } from './rubato';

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
  /** The call's notes (indexes into `drill.listen.notes`), each round's own key lead-in included (generate.ts keyLeadIn). */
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

/** Show notes on a call-and-response item (coordinator 2026-12-22): only the notes to be played, round after round —
 *  the key lead-in and the listening bars are not drawn as bars of rests. Each round's answer keeps its own rhythm and
 *  starts on the bar after the previous answer; the item's listen part goes (nothing is heard in this view). */
const ANSWER_LINE = new WeakMap<Drill, Drill>();
export function answerLine(d: Drill): Drill {
  const hit = ANSWER_LINE.get(d);
  if (hit) return hit;
  const v = answerLineOf(d);
  ANSWER_LINE.set(d, v);
  return v;
}

function answerLineOf(d: Drill): Drill {
  const w = d.listen?.windows ?? [];
  if (!w.length || !d.notes.length) return d;
  const M = d.meter || 4;
  const out: ExpNote[] = [];
  let at = 0;
  w.forEach(([, b], r) => {
    const next = w[r + 1]?.[0] ?? Infinity;
    const ans = d.notes.filter((n) => n.beat >= b - 1e-6 && n.beat < next - 1e-6);
    if (!ans.length) return;
    const lo = Math.floor(Math.min(...ans.map((n) => n.beat)) / M + 1e-6) * M;
    const hi = Math.max(...ans.map((n) => n.beat + n.dur));
    for (const n of ans) out.push({ ...n, beat: n.beat - lo + at });
    at += Math.max(M, Math.ceil((hi - lo) / M - 1e-6) * M);
  });
  if (!out.length) return d;
  const { listen: _l, ...rest } = d;
  return { ...rest, notes: out, beats: at };
}

/** Every answer onset of the item (the groups the free grader expects), in all rounds. */
export const echoGroups = (d: Drill): number => echoRounds(d).reduce((s, r) => s + r.groups, 0);

/** The item with only round `r`'s call, its beats counted from the round's start (the screen plays it as is). */
export function echoCallOf(d: Drill, r: number): Drill | null {
  const x = echoRounds(d)[r];
  if (!x) return null;
  return { ...d, meter: 0, listen: { ...d.listen!, notes: x.call.map((i) => ({ ...d.listen!.notes[i], beat: d.listen!.notes[i].beat - x.from })) } };
}

/** Owner 2026-12-22: the pause after a round's answer, its result on screen, before the next round's lead-in (ms). */
export const ECHO_ROUND_PAUSE_MS = 1600;

/**
 * Owner 2026-12-22 (level test, Melody by ear: "after a miss a new excerpt starts at once, with no result"): round `r`'s
 * answer judged on its own the moment it is in, for the line shown before the next round. The played onset groups of the
 * round (`played` = every note of the take so far; the rounds before it took `before` groups) against the written ones, by
 * pitch class, in order. Only a display: the take's grade stays the one free grader over every round (rubato.ts analyzeFree).
 */
export function echoRoundOk(d: Drill, r: number, played: PlayedNote[]): boolean {
  const rounds = echoRounds(d);
  const x = rounds[r];
  if (!x) return false;
  const before = rounds.slice(0, r).reduce((s, y) => s + y.groups, 0);
  const w = d.listen!.windows;
  const lo = w[r][1];
  const hi = w[r + 1]?.[0] ?? Infinity;
  const want = new Map<number, Set<number>>();
  for (const n of d.notes) if (n.beat >= lo - 1e-6 && n.beat < hi - 1e-6) want.set(Math.round(n.beat * 1e4), (want.get(Math.round(n.beat * 1e4)) ?? new Set()).add(((n.pitch % 12) + 12) % 12));
  const exp = [...want.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  const got = playedGroups(played).slice(before, before + exp.length).map((g) => new Set(g.map((i) => ((played[i].pitch % 12) + 12) % 12)));
  return got.length === exp.length && exp.every((e, i) => e.size === got[i].size && [...e].every((pc) => got[i].has(pc)));
}
