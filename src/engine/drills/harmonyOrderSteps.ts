// SPEC-HARMONY-ORDER v0.2 §3.1: the six new Harmony stage steps (k-sharm-72 … -77), written voicings on the staff through
// the shared ladder (harmLadder.ts `ladderEvents`, the wave-2 hand split: `lh` = how many of the lowest notes the left
// hand plays). Every chord carries its symbol (Drill.chords). All 12 keys come from the level's key set; the rubato
// stage and the tempo ladder are the drill engine's, as for every step. Pure.
//
// Theory, verified (the spec's sources; no composed material: chord forms only):
//   six    6th chord = triad + major 6th (maj6 1-3-5-6, m6 1-♭3-5-6); in shells the 6 stands for the 7 on a tonic
//          (VOICING-ENGINE Q5, owner 2026-12-17); C6 and Cmaj7 "mean pretty much the same thing" (Levine, JPB intro).
//          The minor plagal iv m6 (k-reharm-13).
//   sus    7sus4: the 4th replaces the 3rd (Levine JPB ch4); the 4 falls to the 3 (sus → V7 → I).
//   ext    natural 9 and 13 added to the 3-note voicings (Levine JPB ch5 "adding notes"; Berklee Harmony 2 lesson 8,
//          "13 replaces the 5th"): ii 3-7-9, V 7-3-13, I 3-7-9 and the other form; into a major target only.
//   g69    6/9 = 6th chord + 9 (Levine JPB intro: C6/9 a major-chord colour); the grips the voicing engine reads as 6/9
//          (classify.ts: 1-3-6-9 and 3-6-9-5, major and minor).
//   alt    the altered dominant (Levine JPB ch8): V7♭9, V7♯9, V7alt (♭9 ♯9 ♭13) in rootless A / B through ii–V–I in
//          major — a variation into major, never the default (owner 2026-12-07).
//   lyd    ♯11: maj7♯11 = Lydian (I, IV: IV is Lydian in the key); 7♯11 = Lydian dominant, the tritone sub ♭II7
//          (Berklee via Nettles & Graf, owner canon 2026-12-07); II7♯11 (V/V, Lydian dominant).

export type OrderStep = 'six' | 'sus' | 'ext' | 'g69' | 'alt' | 'lyd';
export const ORDER_STEPS: readonly OrderStep[] = ['six', 'sus', 'ext', 'g69', 'alt', 'lyd'];

export interface OrderEv {
  ps: number[];
  dur: number;
  /** how many of the lowest notes the left hand plays */
  lh: number;
  chord: { root: number; iv: number[] };
}

const mod = (n: number, m: number): number => ((n % m) + m) % m;
const pitchIn = (pc: number, lo: number): number => lo + mod(pc - lo, 12);
const mean = (ps: readonly number[]) => ps.reduce((a, p) => a + p, 0) / ps.length;

// chord qualities (intervals over the root; the symbol, not the voicing)
const MAJ6 = [0, 4, 7, 9];
const MIN6 = [0, 3, 7, 9];
const SUS = [0, 5, 7, 10];
const DOM = [0, 4, 7, 10];
const MAJ7 = [0, 4, 7, 11];
const MIN7 = [0, 3, 7, 10];
const SIX9 = [0, 2, 4, 7, 9];
const MSIX9 = [0, 2, 3, 7, 9];
const DOM_B9 = [0, 1, 4, 7, 10];
const DOM_S9 = [0, 3, 4, 7, 10];
const DOM_ALT = [0, 1, 3, 4, 8, 10];
const MAJ7_S11 = [0, 4, 6, 7, 11];
const DOM_S11 = [0, 4, 6, 7, 10];

/**
 * The events of one new stage step in a key (`key` = the tonic's pitch class; `minor` = the dorian option: the tonic
 * minor). Voicings are placed by the nearest octave to the chord before (one hand moves the least).
 */
export function orderStepEvents(step: OrderStep, key: number, minor: boolean): OrderEv[] {
  const out: OrderEv[] = [];
  let prevR: number[] | null = null;
  let prevL: number | null = null;
  /** the right-hand (or whole) grip: `rels` over the chord root, the octave nearest the grip before, inside [lo, hi] */
  const grip = (root: number, rels: number[], lo: number, hi: number, prev: number[] | null): number[] => {
    const cands: number[][] = [];
    for (let base = pitchIn(root, lo - 24); base + Math.min(...rels) <= hi; base += 12) {
      const ps = rels.map((x) => base + x);
      if (Math.min(...ps) >= lo && Math.max(...ps) <= hi) cands.push(ps);
    }
    if (!cands.length) return rels.map((x) => pitchIn(root, lo) + x);
    if (!prev) return cands.sort((a, b) => Math.abs(mean(a) - (lo + hi) / 2) - Math.abs(mean(b) - (lo + hi) / 2))[0];
    return cands.sort((a, b) => Math.abs(mean(a) - mean(prev)) - Math.abs(mean(b) - mean(prev)))[0];
  };
  /** the left-hand bass root: E2 … D♯3, the nearer to the root before */
  const bass = (root: number): number => {
    const a = pitchIn(root, 40);
    const p = prevL === null ? a : [a - 12, a, a + 12].filter((x) => x >= 36 && x <= 52).sort((x, y) => Math.abs(x - prevL!) - Math.abs(y - prevL!))[0] ?? a;
    prevL = p;
    return p;
  };
  /** LH root + RH grip */
  const two = (root: number, rels: number[], iv: number[], dur: number) => {
    const r = grip(root, rels, 57, 79, prevR);
    prevR = r;
    out.push({ ps: [bass(root), ...r], dur, lh: 1, chord: { root: mod(root, 12), iv } });
  };
  /** one hand: `lh` = all (left) or 0 (right) */
  const one = (root: number, rels: number[], iv: number[], dur: number, hand: 'L' | 'R') => {
    const [lo, hi] = hand === 'L' ? [40, 64] : [57, 81];
    const ps = grip(root, rels, lo, hi, prevR);
    prevR = ps;
    out.push({ ps, dur, lh: hand === 'L' ? ps.length : 0, chord: { root: mod(root, 12), iv } });
  };
  const I = key, IV = key + 5, ii = key + 2, V = key + 7, bII = key + 1, II = key + 2;
  switch (step) {
    case 'six': {
      // root position and the three inversions, up and back (RH); the LH shells 1-3-6 / 1-6-3 on I and IV; the guide pair
      // 3–6 (m6: ♭3–6) I → IV → I
      const t = minor ? 3 : 4;
      const Q = minor ? MIN6 : MAJ6;
      const invs = [[0, t, 7, 9], [t, 7, 9, 12], [7, 9, 12, 12 + t], [9, 12, 12 + t, 19]];
      prevR = null;
      [0, 1, 2, 3, 2, 1, 0].forEach((i, j) => one(I, invs[i], Q, j === 6 ? 2 : 1, 'R'));
      prevR = null;
      for (const [root, rels, d] of [[I, [0, t, 9], 1], [I, [0, 9, 12 + t], 1], [IV, [0, t, 9], 1], [IV, [0, 9, 12 + t], 1], [I, [0, t, 9], 4]] as [number, number[], number][]) one(root, rels, Q, d, 'L');
      prevR = null;
      for (const [root, d] of [[I, 1], [IV, 1], [I, 2]] as [number, number][]) one(root, [t, 9], Q, d, 'R');
      break;
    }
    case 'sus': {
      // the sus shells on V (1-4-♭7, and 4-♭7-1: the root on top keeps the hand inside a 9th; 1-♭7-4 spans an 11th),
      // then the 4 falls to the 3: V7sus4 → V7 → Imaj7, in both forms
      prevR = null;
      one(V, [0, 5, 10], SUS, 2, 'L');
      one(V, [5, 10, 12], SUS, 2, 'L');
      for (const [s4, s3, i] of [[[0, 5, 10], [0, 4, 10], [0, 4, 11]], [[5, 10, 12], [4, 10, 12], [0, 4, 11]]]) {
        one(V, s4, SUS, 1, 'L');
        one(V, s3, DOM, 1, 'L');
        one(I, i, MAJ7, 2, 'L');
      }
      one(V, [0, 5, 10], SUS, 4, 'L');
      break;
    }
    case 'ext': {
      // ii–V–I with the 9 and the 13 over the LH root: A = 3-7-9 / 7-3-13 / 3-7-9, B = 7-9-3 / 3-13-7 / 7-9-3
      for (const [a, b, c] of [[[3, 10, 14], [10, 16, 21], [4, 11, 14]], [[10, 14, 15], [4, 9, 10], [11, 14, 16]]]) {
        two(ii, a, MIN7, 2);
        two(V, b, DOM, 2);
        two(I, c, MAJ7, 4);
      }
      break;
    }
    case 'g69': {
      const t = minor ? 3 : 4;
      const Q = minor ? MSIX9 : SIX9;
      const lhG = [0, t, 9, 14]; // 1-3-6-9
      const rhG = [t, 9, 14, 19]; // 3-6-9-5
      prevR = null;
      one(I, lhG, Q, 2, 'L');
      one(IV, lhG, Q, 2, 'L');
      prevR = null;
      two(I, rhG, Q, 2);
      two(IV, rhG, Q, 2);
      if (minor) {
        // the tonic minor 6/9 as a vamp, i and the minor plagal iv (the ii–V into minor waits for ♭9 / ♭13, L4)
        prevR = null;
        one(I, lhG, Q, 2, 'L');
        one(IV, lhG, Q, 2, 'L');
        prevR = null;
        two(I, rhG, Q, 4);
      } else {
        // the 6/9 as the target of a ii–V (the ii and V with their 9 and 13)
        two(ii, [3, 10, 14], MIN7, 2);
        two(V, [10, 16, 21], DOM, 2);
        two(I, rhG, Q, 4);
      }
      break;
    }
    case 'alt': {
      // rootless A / B ii–V–I in the left hand, the V altered: ♭9 (B), ♯9 (A), alt (B, then A)
      const A2 = [3, 7, 10, 14], B2 = [10, 14, 15, 19], A1 = [4, 7, 11, 14], B1 = [11, 14, 16, 19];
      const rows: [number[], number[], number[], number[]][] = [
        [A2, [10, 13, 16, 21], DOM_B9, A1],
        [B2, [4, 9, 10, 15], DOM_S9, B1],
        [A2, [10, 13, 16, 20], DOM_ALT, A1],
        [B2, [4, 8, 10, 15], DOM_ALT, B1],
      ];
      prevR = null;
      for (const [a, v, viv, c] of rows) {
        out.push({ ps: grip(ii, a, 48, 69, prevR), dur: 2, lh: 4, chord: { root: mod(ii, 12), iv: MIN7 } });
        prevR = out[out.length - 1].ps;
        out.push({ ps: grip(V, v, 48, 69, prevR), dur: 2, lh: 4, chord: { root: mod(V, 12), iv: viv } });
        prevR = out[out.length - 1].ps;
        out.push({ ps: grip(I, c, 48, 69, prevR), dur: 4, lh: 4, chord: { root: mod(I, 12), iv: MAJ7 } });
        prevR = out[out.length - 1].ps;
      }
      break;
    }
    case 'lyd': {
      // Imaj7♯11 → IVmaj7♯11 → Imaj7♯11; ii → ♭II7♯11 → Imaj7; II7♯11 → V7 → Imaj7 (LH root, RH 3-7-♯11 / 3-♭7-♯11)
      two(I, [4, 11, 18], MAJ7_S11, 2);
      two(IV, [4, 11, 18], MAJ7_S11, 2);
      two(I, [4, 11, 18], MAJ7_S11, 4);
      two(ii, [3, 10, 14], MIN7, 2);
      two(bII, [4, 10, 18], DOM_S11, 2);
      two(I, [4, 11, 14], MAJ7, 4);
      two(II, [4, 10, 18], DOM_S11, 2);
      two(V, [10, 16, 21], DOM, 2);
      two(I, [4, 11, 14], MAJ7, 4);
      break;
    }
  }
  return out;
}
