// Landing marks (owner 2026-12-24, mockup approved the same day): the notes an exercise asks for at a given moment, marked on the
// staff at their beat before they are played, and coloured when the take ends. Data only, the same for every exercise: a mark is a
// beat, how far from it a note still counts (the grader's own window), and the accepted pitches. The shared staff draws them
// (ui/LandingPatches.tsx, through ScoreView's `land`). Its users: improvisation (a chord note, a guide tone, the 3rd as each chord
// starts) and a written scale switch (the first note that changes). Nothing here grades: what is asked and what landed are read from
// the rule cards' own functions (ruleCards.ts landAsk / changeLandings) and from the take's graded notes. Pure.

import type { Drill, NoteResult } from './drills/types';
import { LAND_CARDS, LAND_WINDOW, changeLandings, changesOf, landAsk, type CNote, type CSpan } from './ruleCards';
import { noteName } from './improv/transcript';

export interface LandMark {
  /** The beat it is asked on (the drill's beats). */
  beat: number;
  /** How far from the beat, each way, a note still counts for the grader (beats). */
  win: number;
  /** The accepted pitches, each once, where the staff marks them (`octaves`: any other octave is right too). */
  midis: number[];
  octaves?: true;
  /** The mark is a written note's own (its head is marked), not a place to fill. */
  head?: true;
}
/** What became of a mark: `none` = nothing sounded there, and the grader judges nothing (a rest). */
export interface LandResult {
  beat: number;
  state: 'hit' | 'missed' | 'none';
  /** The note it was landed with (or missed with). */
  played?: number;
}

const EPS = 1e-6;
const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;
const LETTERS = 'CDEFGAB';
/** A note's place on the staff as the key writes it, counted in steps (C♭5 stands on the C line, not on B's). */
export function stepOf(midi: number, fifths: number): number {
  const n = noteName(midi, fifths);
  const acc = n.includes('♯') ? 1 : n.includes('♭') ? -1 : 0;
  return (Math.floor((midi - acc) / 12) - 1) * 7 + LETTERS.indexOf(n[0]);
}
/** The treble staff's top line, F5. */
export const TOP_LINE = 5 * 7 + 3;
/** From middle C to the A over the staff: where a group is looked for. */
const LOW = 60;
const RANGE = 22;

/**
 * Where a group of accepted notes is marked: every note exactly once, on the staff or a step off it, a third or more apart where it
 * can be, and as near as possible to the group before it — the eye sees the smallest move from chord to chord, and a group never
 * grows into a ladder of octaves.
 */
export function placeGroup(pcs: readonly number[], fifths: number, prev: readonly number[] | null): number[] {
  const steps = (ms: readonly number[]) => ms.map((m) => stepOf(m, fifths)).sort((a, b) => a - b);
  const before = prev ? steps(prev) : null;
  const all = [...new Set(pcs.map(mod12))]
    .map((pc) => Array.from({ length: RANGE }, (_, i) => LOW + i).filter((m) => m % 12 === pc))
    .reduce<number[][]>((acc, ms) => acc.flatMap((a) => ms.map((m) => [...a, m])), [[]]);
  const cost = (ms: number[]) => {
    const st = steps(ms);
    const near = st.reduce((c, s, i) => c + (i && s - st[i - 1] < 2 ? 40 : 0), 0);
    const out = st.reduce((c, s) => c + (s < 29 || s > 39 ? 12 : 0), 0);
    const mid = Math.abs(st.reduce((a, b) => a + b, 0) / st.length - 34);
    const move = before ? st.reduce((c, s) => c + Math.min(...before.map((p) => Math.abs(p - s))), 0) : 0;
    return near + out + (st[st.length - 1] - st[0]) * 0.6 + mid * 0.5 + move * 0.8;
  };
  return [...all.reduce((a, b) => (cost(b) < cost(a) ? b : a))].sort((a, b) => a - b);
}

/** The rule cards of a take that ask for a note at each chord change. */
const landCards = (d: Drill): string[] => (d.goal.improv?.cards ?? []).filter((c) => LAND_CARDS[c]);

/** What the take asks to land on over a chord (absolute pitch classes; two rules in force: the notes that keep both); null: nothing. */
export function landPcs(d: Drill, s: Pick<CSpan, 'root' | 'iv'>): number[] | null {
  const cards = landCards(d);
  if (!cards.length) return null;
  const pcs = cards.map((c) => landAsk(c, s)).reduce((a, b) => a.filter((x) => b.includes(x)));
  return pcs.length ? pcs : null;
}

/** The marks of an exercise, before it is played; empty where nothing is asked at a moment of its own. */
export function landMarks(d: Drill, fifths: number): LandMark[] {
  if (landCards(d).length) {
    // (only where the learner improvises: the band's bars and the written ones ask nothing here)
    const wins = d.goal.stage?.windows ?? d.goal.free?.windows ?? null;
    let prev: number[] | null = null;
    return changesOf(d.goal.improv!.spans).flatMap((s) => {
      if (wins && !wins.some(([a, z]) => s.at >= a - EPS && s.at < z - EPS)) return [];
      const pcs = landPcs(d, s);
      if (!pcs) return [];
      prev = placeGroup(pcs, fifths, prev);
      return [{ beat: s.at, win: LAND_WINDOW, midis: prev, octaves: true as const }];
    });
  }
  // a scale switch: the first note where the new scale and the old one part (the generator's tell)
  return d.notes.flatMap((n) => (n.sw?.role === 'tell' ? [{ beat: n.beat, win: LAND_WINDOW, midis: [n.pitch], head: true as const }] : []));
}

/** What an improvised line did at each mark: the rule cards' own reading of the note at each change. `notes`: the line as the cards
 *  read it (improvNotes), in beats with swung eighths straightened. */
export function landResults(d: Drill, marks: readonly LandMark[], notes: readonly CNote[]): LandResult[] {
  const got = changeLandings({ notes: [...notes], spans: d.goal.improv?.spans ?? [], meter: d.meter || 4, bpm: d.startBpm });
  return marks.map((m) => {
    const landed = got.find((x) => Math.abs(x.at - m.beat) < EPS)?.landed;
    if (!landed) return { beat: m.beat, state: 'none' };
    return { beat: m.beat, state: m.midis.some((x) => mod12(x) === mod12(landed.midi)) ? 'hit' : 'missed', played: landed.midi };
  });
}
/** The same for written notes: a right key note played early or late is right (a timing error, not a missed key note). */
export function headResults(marks: readonly LandMark[], notes: readonly NoteResult[]): LandResult[] {
  return marks.flatMap((m) => {
    const r = notes.find((x) => Math.abs(x.exp.beat - m.beat) < EPS && x.exp.pitch === m.midis[0]);
    return r ? [{ beat: m.beat, state: r.ok ? ('hit' as const) : ('missed' as const) }] : [];
  });
}
