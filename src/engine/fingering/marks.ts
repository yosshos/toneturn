// SPEC-FINGERING §1.4, §9.2.2 (R15-2): one mark (SP §1: one Maelzel mark, at least 2 ♩, on the played ♩), tempi in notes
// per second, and the 2 ♩ distinctness rule (a mark x in note value `per` counts as played when a played take's nps lies
// within 2 ♩ of x converted into that note value). Pure.

import { MAELZEL } from '../drills/stages';

/** ♩ at note value `per` (notes per beat) ↔ notes per second. */
export const npsOf = (bpm: number, per: number): number => (bpm * per) / 60;
export const bpmOf = (nps: number, per: number): number => Math.round(((nps * 60) / per) * 1e6) / 1e6;

/** The highest Maelzel mark at least 2 ♩ below `bpm` (one mark below; for a mark itself, the previous mark). */
export function markBelow(bpm: number): number | undefined {
  let best: number | undefined;
  for (const m of MAELZEL) if (m <= bpm - 2 + 1e-9) best = m;
  return best;
}
/** The lowest Maelzel mark at least 2 ♩ above `bpm`. */
export function markAboveBy2(bpm: number): number | undefined {
  return MAELZEL.find((m) => m >= bpm + 2 - 1e-9);
}
/** One mark below / above in nps at note value `per`. */
export const npsMarkBelow = (nps: number, per: number): number | undefined => {
  const m = markBelow(bpmOf(nps, per));
  return m === undefined ? undefined : npsOf(m, per);
};
export const npsMarkAbove = (nps: number, per: number): number | undefined => {
  const m = markAboveBy2(bpmOf(nps, per));
  return m === undefined ? undefined : npsOf(m, per);
};
/** Shift by k marks (k may be negative), in nps at note value `per`; undefined past the metronome's ends. */
export function shiftMarks(nps: number, k: number, per: number): number | undefined {
  let x: number | undefined = nps;
  for (let i = 0; i < Math.abs(k) && x !== undefined; i++) x = k > 0 ? npsMarkAbove(x, per) : npsMarkBelow(x, per);
  return x;
}

/** R15-2: is the mark `bpm` (in note value `per`) blocked by a played take at `playedNps`? Within 2 ♩ in `per`. */
export const within2 = (bpm: number, per: number, playedNps: number): boolean => Math.abs(playedNps - npsOf(bpm, per)) < (2 * per) / 60 - 1e-9;
export const isPlayed = (bpm: number, per: number, played: number[]): boolean => played.some((p) => within2(bpm, per, p));
/** "At least 2 ♩ above `prevNps`" in the candidate's note value. */
export const above2 = (bpm: number, per: number, prevNps: number): boolean => npsOf(bpm, per) >= prevNps + (2 * per) / 60 - 1e-9;
export const below2 = (bpm: number, per: number, refNps: number): boolean => npsOf(bpm, per) <= refNps - (2 * per) / 60 + 1e-9;

/** The Maelzel marks in [lo, hi] ♩. */
export const marksIn = (lo: number, hi: number): number[] => MAELZEL.filter((m) => m >= lo - 1e-9 && m <= hi + 1e-9);
