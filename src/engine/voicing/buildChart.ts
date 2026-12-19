// The chart drills' voicings (moved from drills/chartDrills.ts into the voicing engine, SPEC-VOICING-ENGINE: one builder
// per concern): the chord's roles, its four-note form and defining tones, and every voicing a chart drill writes - shells
// (planned over the whole form, the low interval limits kept), guide tones, rootless A / B, close 4, drop 2 / 3, open,
// two-handed A / B, quartal, upper structures, So What, Barron, block chords, root / inversions - led from the chord before
// (owner 2026-12-07, minimal motion). Re-exported by voicing/build.ts; callers import from there. Pure.

import type { ChartChordEv } from '../charts';
import type { ChartVoicing } from '../drills/chartDrills';
import type { RouteForm } from '../drills/voicingRoutes';
import { MODE_STEPS } from '../modes';
import { lowIntervalsOk, motion as planMotion, pcOptimum, planAll } from '../drills/voicePlan';
import { chordScales } from './tensions';

/** Pitch classes `root + offs` stacked upward in the given order: the first at or above `from`, each next above the last. */
export function stackUp(root: number, offs: readonly number[], from: number): number[] {
  const out: number[] = [];
  let at = from;
  for (const o of offs) {
    const p = at + mod(root + o - at);
    out.push(p);
    at = p + 1;
  }
  return out;
}

// ---------------------------------------------------------------- chord roles

const mod = (n: number, m = 12) => ((n % m) + m) % m;
interface Roles {
  third: number;
  fifth: number;
  seventh: number;
  ninth: number;
  /** 5th, or the 13th on a dominant (rootless voicings). */
  color: number;
  dom: boolean;
  alt: boolean;
}
export function roles(c: { iv: number[] }): Roles {
  const iv = c.iv;
  const has = (x: number) => iv.includes(x);
  // an "11" chord (1-5-♭7-9-11, no 3rd) is a sus chord
  const third = has(3) ? 3 : has(4) ? 4 : has(5) || has(17) ? 5 : has(2) ? 2 : 4;
  const fifth = has(6) && !has(7) ? 6 : has(8) && !has(7) ? 8 : 7;
  const seventh = has(10) ? 10 : has(11) ? 11 : has(9) ? 9 : third === 3 ? 10 : 9; // triads become 6 / m7 sounds
  const dom = third === 4 && seventh === 10;
  // altered: a ♯9 or ♭13, or a ♭9 without the natural 13 (a 13♭9 keeps its 13)
  const alt = dom && (has(15) || has(20) || (has(13) && !has(21)));
  // a 7♭9♯9♭13 (the optional ♯9 colour on V7/iii, V7/vi: owner 2026-12-08) puts the ♯9 in the 9th's slot, so it sounds
  const ninth = has(13) ? (has(15) && has(7) ? 15 : 13) : has(15) ? 15 : third === 3 && fifth === 6 ? 12 /* m7♭5: the root */ : seventh === 9 && fifth === 6 ? 12 /* dim7 */ : 14;
  // The colour tone (rootless voicings' 5th slot): the chord's own 13 / ♭13 / ♯11 / 11 when the symbol has one; else
  // the 13th on a dominant (♭13 on an altered one) and the 5th on the rest.
  // (a 13♯11, the Lydian dominant, puts its ♯11 in the slot: it is the colour that names the chord, owner 2026-12-08)
  const color = dom
    ? has(18) && has(21) ? 6 : has(21) ? 9 : has(20) ? 8 : has(18) ? 6 : alt ? 8 : 9
    : has(21) && seventh !== 9 ? 9 : has(18) && fifth === 7 ? 6 : has(17) && third === 3 ? 5 : fifth;
  return { third, fifth, seventh, ninth, color, dom, alt };
}

/**
 * The four tones (offsets from the root, inside an octave, rising) of a chord's 4-note form — four-way close, drop 2,
 * drop 3, block: 1-3-5-7 with the symbol's own tensions in place, so none is dropped. A 9th of the symbol (♭9, 9, ♯9)
 * replaces the root (a 7♭9 is 3-5-♭7-♭9, the diminished 7th on its 3rd); a ♯11, ♭13, 13 (or a m11's 11) replaces a
 * perfect 5th (a 7alt is 3-♭13-♭7-♭9). A m7♭5's ♭5 and a dim7's ♭5 and 𝄫7 are chord tones and stay.
 */
export function fourTones(c: { iv: number[] }): number[] {
  const R = roles(c);
  const has = (x: number) => c.iv.includes(x);
  const low = has(13) || has(14) || has(15) ? R.ninth : 0;
  const five = R.fifth !== 7 ? R.fifth : has(20) ? 8 : has(18) ? 6 : has(21) && R.seventh !== 9 ? 9 : has(17) && R.third === 3 ? 5 : 7;
  return [...new Set([low, R.third, five, R.seventh].map((x) => mod(x)))].sort((a, b) => a - b);
}

/** The pitch classes (offsets from the root) a chord's symbol defines beyond its triad and 7th: its altered 9ths,
 * ♯11, ♭13, 13, a m7♭5's / dim7's ♭5 and a dim7's 𝄫7 — no voicing type may leave them out (the shell and guide tones,
 * 1-3-7 and 3-7 by definition, aside). Each entry is a set of alternatives: a 7alt names no particular altered 9th,
 * so its ♭9 or its ♯9 will do (and its ♭13). */
export function definingTones(c: { iv: number[] }): number[][] {
  const R = roles(c);
  const altChord = c.iv.includes(13) && c.iv.includes(15);
  const out: number[][] = c.iv.filter((x) => (x === 13 || x === 15 ? !altChord : x === 18 || x === 20 || x === 21)).map((x) => [mod(x)]);
  if (altChord) out.push([1, 3]);
  if (R.fifth !== 7) out.push([R.fifth]);
  if (R.seventh === 9 && R.fifth === 6) out.push([9]);
  return out;
}
/** Does a set of offsets from the root hold every tone the chord's symbol defines? */
export const keepsDefining = (c: { iv: number[] }, offs: number[]): boolean => definingTones(c).every((g) => g.some((d) => offs.some((x) => mod(x) === d)));

/** Lay pitch offsets (relative to the root pc) into a register: the lowest note lands in [lo, lo + 12). */
export function place(root: number, offs: number[], lo: number): number[] {
  const base = offs.map((o) => root + o);
  const low = Math.min(...base);
  const shift = Math.ceil((lo - low) / 12) * 12;
  return base.map((m) => m + shift).sort((a, b) => a - b);
}
/**
 * How far a voicing moves from the previous one, plus half the bass's move. Same number of notes: voice by voice in
 * pitch order (the real voice leading: two voices cannot both settle on one held note — owner 2026-12-07, minimal
 * motion); otherwise each note's nearest move.
 */
const moveCost = (v: number[], prev: number[]): number => {
  const a = v.slice().sort((x, y) => x - y);
  const b = prev.slice().sort((x, y) => x - y);
  const voices = a.length === b.length ? a.reduce((s, m, i) => s + Math.abs(m - b[i]), 0) : v.reduce((s, m) => s + Math.min(...prev.map((p) => Math.abs(p - m))), 0);
  return voices + Math.abs(a[0] - b[0]) * 0.5;
};
/** Of several candidate voicings, the one closest to the previous (sum of nearest-note moves); first when none. */
function nearest(cands: number[][], prev: number[] | null): number[] {
  if (!cands.length) return [];
  if (!prev?.length) return cands[0];
  return cands.slice().sort((a, b) => moveCost(a, prev) - moveCost(b, prev))[0];
}
/**
 * The A / B voicings' register: of a form's placements, the one leading best from the previous chord (each note's move
 * plus twice the top voice's, so the melody on top moves by step); with nothing before, the one whose top is nearest
 * `topRef` (a central register, not the lowest that fits).
 */
function abPlace(cands: number[][], prev: number[] | null, topRef: number): number[] {
  const hi = (v: number[]) => Math.max(...v);
  const cost = (v: number[]) => (prev?.length ? moveCost(v, prev) + 2 * Math.abs(hi(v) - hi(prev)) : Math.abs(hi(v) - topRef));
  return cands.slice().sort((a, b) => cost(a) - cost(b))[0] ?? [];
}
/**
 * Which of a voicing's two forms (A / B) a chord takes (owner 2026-12-07): where the root moves by a 4th or a 5th (ii–V–I,
 * turnarounds, cycles) the forms ALTERNATE (ii = A, V = B, I = A, or the other way round), never the same form twice;
 * otherwise the smoother of the two. The first chord takes the start form when the voicing names one (rootless starting
 * on A / B), else the smoother (A when there is nothing to lead from).
 */
function pickForm(prev: Voiced | null, root: number, start: 'A' | 'B' | null, cost: (f: 'A' | 'B') => number): 'A' | 'B' {
  if (prev?.form && prev.root !== undefined && [5, 7].includes(mod(root - prev.root))) return prev.form === 'A' ? 'B' : 'A';
  if (!prev?.form && start) return start;
  return cost('A') <= cost('B') ? 'A' : 'B';
}
/** The same offsets one octave down / up as extra candidates (keeps a voicing in range while it moves smoothly). */
const octaves = (v: number[], lo: number, hi: number) => {
  const xs = [v, v.map((m) => m - 12), v.map((m) => m + 12)].filter((x) => x[0] >= lo - 2 && x[x.length - 1] <= hi + 2);
  return xs.length ? xs : [v];
};

/** A register window for planned rootless voicings: the bottom at `lo` or above, the top at `hi` or below, the first
 * chord's top nearest `ref`. */
export interface VoiceWindow {
  lo: number;
  hi: number;
  ref?: number;
  /** Shells under a melody: per chord, the top of the voicing stays below this pitch (the melody's lowest note over the chord). */
  caps?: number[];
  /** Shells: per chord, a register change (a leap) is allowed on arriving at it (the chord opens a phrase; owner 2026-12-18). */
  leapAt?: boolean[];
}

export interface Voiced {
  lh: number[];
  rh: number[];
  /** A / B voicings (rootless, two-handed): the form this chord took, and its root, so the next chord can alternate. */
  form?: 'A' | 'B';
  root?: number;
}

const isQ = (c: { iv: number[] }, q: number[]) => c.iv.length === q.length && q.every((x, i) => c.iv[i] === x);
const M7 = [0, 3, 7, 10];
const DOM7 = [0, 4, 7, 10];
const MAJ7 = [0, 4, 7, 11];
const M11 = [0, 3, 7, 10, 14, 17];

/**
 * The So What chord (Wikipedia "So What chord"; thejazzpianosite.com, So What chord lesson): bottom to top three perfect
 * 4ths and a major 3rd, two notes in the left hand and three in the right — on D: D-G / C-F-A, Dm11. In the major
 * ii–V–I (offsets from each chord's root, so it runs in every key):
 *  - variation 1: ii7 = the So What on its root; V7 = the same shape (on the V's 5th), read as V9sus; Imaj7 = the So
 *    What on its 3rd (E-A / D-G-B in C, Cmaj13) — both hands up a step;
 *  - variation 2: ii7 the same; V7 = the open V9 (5-1 / 3-♭7-9: D-G / B-F-A); Imaj7 = the So What on its 7th
 *    (B-E / A-D-F♯, Cmaj13♯11).
 * Only m7, 7 and maj7 have a stated mapping (null for the rest: no minor ii–V, m7♭5 or altered So What is invented).
 */
export function soWhatOffsets(c: { iv: number[] }, variation: 1 | 2): number[] | null {
  if (isQ(c, M7)) return [0, 5, 10, 15, 19];
  if (isQ(c, DOM7)) return variation === 1 ? [7, 12, 17, 22, 26] : [7, 12, 16, 22, 26];
  if (isQ(c, MAJ7)) return variation === 1 ? [4, 9, 14, 19, 23] : [11, 16, 21, 26, 30];
  return null;
}

/**
 * The Kenny Barron voicing (thejazzpianosite.com, jazztutorial.com, learnjazzpiano.com, pianowithjonny.com): a stack of
 * fifths in each hand, six notes — LH root, 5th, 9th; RH ♭3, ♭7, 11, starting a half step above the LH's top note
 * (Cm11: C-G-D / E♭-B♭-F), on m7 / m11 chords. The major variant keeps the LH and builds the RH from the major 3rd:
 * maj7♯11 (C-G-D / E-B-F♯), used here on a maj7. Null on any other chord (the sources cover no other).
 */
export function barronOffsets(c: { iv: number[] }): number[] | null {
  if (isQ(c, M7) || isQ(c, M11)) return [0, 7, 14, 15, 22, 29];
  if (isQ(c, MAJ7)) return [0, 7, 14, 16, 23, 30];
  return null;
}

/** One chord as a voicing (absolute MIDI), led smoothly from the previous one. */
export function voice(c: ChartChordEv, v: ChartVoicing, prev: Voiced | null): Voiced {
  const R = roles(c);
  const r = c.root;
  const { third: T, seventh: S, ninth: N, color: X, fifth: F } = R;
  const lhOnly = (cands: number[][]): Voiced => ({ lh: nearest(cands.flatMap((x) => octaves(x, 48, 67)), prev?.lh ?? null), rh: [] });
  switch (v) {
    case 'shell': {
      // 1-3-7 (A) / 1-7-3 (B), led from the previous chord (owner 2026-12-07, minimal motion); a whole progression is
      // planned at once by voiceAll (the 7th falls to the next 3rd, the 3rd holds as the next 7th through a ii–V–I)
      const pv = prev?.lh.length ? prev : null;
      return shellCands(c).sort((x, y) => shellStep(pv, x) - shellStep(pv, y))[0];
    }
    case 'guide':
      return lhOnly([place(r, [T, S], 52), place(r, [S, T + 12], 52)]);
    case 'rootless-a':
    case 'rootless-b':
    case 'rootless': {
      // A = 3-5-7-9, B = 7-9-3-5 (the colour tone in the 5th's slot); 'rootless-a' / '-b' start on that form, then
      // alternate on 4th / 5th root motion like 'rootless' (pickForm)
      // the first chord's top nearest F♯4, high in the range: the voices drift down through a cycle of 4ths
      const all = rootlessCands(c);
      const at = (f: 'A' | 'B') => abPlace(all.filter((x) => x.form === f).map((x) => x.lh), prev?.lh.length ? prev.lh : null, 66);
      const cost = (f: 'A' | 'B') => (prev?.lh.length ? moveCost(at(f), prev.lh) + 2 * Math.abs(Math.max(...at(f)) - Math.max(...prev.lh)) : 0);
      const form = pickForm(prev, r, v === 'rootless-a' ? 'A' : v === 'rootless-b' ? 'B' : null, cost);
      return { lh: at(form), rh: [], form, root: r };
    }
    case 'quartal': {
      // stacked fourths inside the chord-scale, from the first of 9, 3, 5, 1 (then the scale's other tones) that gives
      // perfect fourths holding every tone the symbol defines (a m7♭5's ♭5, a 7♭9's ♭9); else rootless A
      const scale = MODE_STEPS[chordScales(c.iv)[0]].map((x) => x % 12);
      for (const start of [...new Set([N % 12, T, F, 0, ...scale])]) {
        const notes = [start];
        let ok = true;
        for (let k = 0; k < 3 && ok; k++) {
          const next = notes[notes.length - 1] + 5;
          if (scale.includes(mod(next))) notes.push(next);
          else ok = false;
        }
        if (ok && keepsDefining(c, notes)) return lhOnly([place(r, notes, 50)]);
      }
      return lhOnly([place(r, [T, X, S, N], 50)]);
    }
    case 'close4': {
      const pcs = fourTones(c);
      const inv = [0, 1, 2, 3].map((k) => place(r, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], 57));
      return { lh: [], rh: nearest(inv.flatMap((x) => octaves(x, 55, 79)), prev?.rh ?? null) };
    }
    case 'drop2':
    case 'drop3': {
      const pcs = fourTones(c);
      const inv = [0, 1, 2, 3].map((k) => place(r, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], 60));
      const dropped = inv.map((cl) => {
        const top = cl.slice().sort((a, b) => b - a);
        const d = v === 'drop2' ? top[1] : top[2];
        return cl.map((m) => (m === d ? m - 12 : m)).sort((a, b) => a - b);
      });
      const pick = nearest(dropped.flatMap((x) => octaves(x, 48, 79)), prev ? [...prev.lh, ...prev.rh] : null);
      return { lh: [pick[0]], rh: pick.slice(1) };
    }
    case 'open': {
      const lh = nearest([place(r, [0, S], 40), place(r, [0, S], 40).map((m) => m + 12)].filter((x) => x[0] <= 52), prev?.lh ?? null);
      const rh = nearest(octaves(place(r, [T, X > 12 ? X - 12 : X, N], 60), 58, 79), prev?.rh ?? null);
      return { lh, rh };
    }
    case 'two-hand': {
      // The owner's two-handed pair (2026-12-07). maj7 / dominant: A = LH 3-7 / RH 9-5-1, B = LH 7-3 / RH 13-9-5 (a
      // dominant whose symbol names its colour - ♭13, ♯11, alt - takes it in the 5th's place: A = RH 9-♭13-1, B = RH 9-♭13).
      // m7 / m7♭5: A = LH 3-7-9 / RH 5-1, B = LH 7-3-5 / RH 1-11 (a ♭9 or a ø7's 9th: the 11; a ø7's 5 is its ♭5).
      // Any tone the symbol defines that a form leaves out goes on top of the right hand. A and B alternate on 4th motion.
      const cs = twoHandCands(c);
      const build = (f: 'A' | 'B'): Voiced => {
        const mine = cs.filter((x) => x.form === f);
        const pick = abPlace(mine.map((x) => [...x.lh, ...x.rh]), pv, 74);
        const nL = mine[0].lh.length;
        return { lh: pick.slice(0, nL), rh: pick.slice(nL) };
      };
      const pv = prev && prev.lh.length + prev.rh.length ? [...prev.lh, ...prev.rh] : null;
      const all = (x: Voiced) => [...x.lh, ...x.rh];
      const cost = (f: 'A' | 'B') => (pv ? moveCost(all(build(f)), pv) + 2 * Math.abs(Math.max(...all(build(f))) - Math.max(...pv)) : 0);
      const form = pickForm(prev, r, null, cost);
      return { ...build(form), form, root: r };
    }
    case 'upper': {
      // LH guide tones; RH a triad that colours the chord: II (9, ♯11, 13) on dominants, ♭VI (♭13, 1, ♯9) on altered,
      // II on maj7 (lydian), IV on m7 (dorian 11-13-1), ♭III on m7♭5; VI (13, ♭9, 3) on a 13♭9, ♭V (♯11, ♭7, ♭9) on a
      // 7♭9, the diminished triad on the ♭3 of a dim7. A chord whose tones these leave out is voiced two-handed.
      const u = upperParts(c);
      if (!u) return voice(c, 'two-hand', prev);
      return { lh: nearest(u.lh, prev?.lh ?? null), rh: nearest(u.rh, prev?.rh ?? null) };
    }
    case 'sowhat1':
    case 'sowhat2':
    case 'barron': {
      // a fixed two-handed shape (So What: 2 + 3 notes; Barron: 3 + 3), moved whole by octaves to lead smoothly
      const offs = v === 'barron' ? barronOffsets(c) : soWhatOffsets(c, v === 'sowhat1' ? 1 : 2);
      // a chord the shape has no stated form for: the dominant of a Barron ii–V–I in two hands (LH 3-7, RH 9-5-3)
      if (!offs) return voice(c, v === 'barron' ? 'two-hand' : 'rootless', prev);
      const nL = v === 'barron' ? 3 : 2;
      const base = place(r, offs, v === 'barron' ? 41 : 45);
      const cands = [base, base.map((m) => m - 12), base.map((m) => m + 12)].filter((x) => x[0] >= 40 && x[x.length - 1] <= 86);
      const pick = nearest(cands.length ? cands : [base], prev ? [...prev.lh, ...prev.rh] : null);
      return { lh: pick.slice(0, nL), rh: pick.slice(nL) };
    }
    case 'root':
    case 'inv': {
      // AUDIT-KEY-SESSION-FLOW #5: the plain forms - the chord's own tones (a triad stays a triad) close in the RH over its
      // root in the LH: in root position, or (inv) the inversion nearest the previous chord (smooth voice leading)
      const pcs = [...new Set(c.iv.filter((x) => x < 12))].sort((a, b) => a - b);
      const lh = nearest([place(r, [0], 40), place(r, [0], 40).map((m) => m + 12)].filter((x) => x[0] <= 52), prev?.lh ?? null);
      if (v === 'root') return { lh, rh: nearest(octaves(place(r, pcs, 57), 55, 79), prev?.rh ?? null) };
      const inv = pcs.map((_, k) => place(r, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], 57));
      return { lh, rh: nearest(inv.flatMap((x) => octaves(x, 55, 79)), prev?.rh ?? null) };
    }
    case 'block': {
      // locked hands: a close 4-note chord in the RH with its top note doubled an octave lower in the LH
      const pcs = fourTones(c);
      const inv = [0, 1, 2, 3].map((k) => place(r, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], 64));
      const rh = nearest(inv.flatMap((x) => octaves(x, 62, 84)), prev?.rh ?? null);
      return { lh: [rh[rh.length - 1] - 12], rh };
    }
    default:
      return lhOnly([place(r, [0, T, S], 40)]);
  }
}

/**
 * Shell voicings (owner 2026-12-07, minimal motion): the root from E1 to E3 (a 1-7-3 on a low root, A1-G2-C♯3, is the classic
 * Bud Powell left hand) and the 3rd and 7th (from C2 up) each in every octave that keeps the hand's grip: the pair within an octave, the
 * lower one a minor 3rd to a 10th above the root, the whole shape inside SHELL_REACH, the top at `cap` or below.
 * A = the 3rd under the 7th (1-3-7), B = the 7th under the 3rd (1-7-3). A progression drifts about a semitone a chord down a
 * cycle of 4ths, so the planner needs the whole register to place a form that never has to reset (see planShells).
 */
const SHELL_TOP = 74;
/** The lowest root (E1, the bass's open string) and the lowest 3rd / 7th (C2) of a shell: the register a planned path may use. */
export const SHELL_ROOT_LO = 28;
const SHELL_PAIR_LO = 36;
/** The most a shell may span from its root to its top note: a 10th and an octave (the shared pass, voicePlan.leadNotes, allows the same). */
const SHELL_REACH = 28;
function shellCands(c: ChartChordEv, cap = SHELL_TOP, limits = true): Voiced[] {
  const R = roles(c);
  const out: Voiced[] = [];
  for (let r = SHELL_ROOT_LO; r <= 52; r++) {
    if (mod(r - c.root) !== 0) continue;
    const at = (off: number): number[] => [r + mod(off), r + mod(off) + 12, r + mod(off) + 24].filter((p) => p >= Math.max(r + 3, SHELL_PAIR_LO) && p <= Math.min(cap, SHELL_TOP) && p - r <= SHELL_REACH);
    for (const t of at(R.third)) for (const s of at(R.seventh)) {
      if (Math.abs(t - s) > 12) continue;
      // the low interval limits between adjacent voices (the root-7th / root-10th idiom may sit low, a 3rd right above a low root may not)
      if (limits && !lowIntervalsOk([r, Math.min(t, s), Math.max(t, s)])) continue;
      out.push({ lh: [r, Math.min(t, s), Math.max(t, s)], rh: [], form: t < s ? 'A' : 'B', root: c.root });
    }
  }
  // the nearest placements first: on a tie the plan keeps the register the voicing has always had (3rd / 7th within an octave of the root)
  return out.sort((x, y) => x.lh[2] - x.lh[0] - (y.lh[2] - y.lh[0]) || x.lh[0] - y.lh[0]);
}
/** The cost of one shell step: the upper voices' motion (a leap as the sweep measures it, a 4th or more where the chord's own
 * notes lie nearer, priced heavily), the root kept near B2 (both forms stay in reach), the forms alternating on 4th / 5th root motion. */
const SHELL_LEAP = 40;
function shellStep(prev: Voiced | null, x: Voiced, leapOk = false): number {
  const pull = Math.abs(x.lh[0] - 47) * 0.1;
  if (!prev?.lh.length) return pull;
  const same = prev.form && prev.root !== undefined && [5, 7].includes(mod((x.root ?? 0) - prev.root)) && x.form === prev.form ? 3 : 0;
  const a = prev.lh.slice(1);
  const b = x.lh.slice(1);
  const moves = b.map((m, i) => Math.abs(m - a[i]));
  const up = moves.reduce((t, d) => t + d, 0);
  const mx = Math.max(...moves);
  return up + (!leapOk && mx >= 5 && mx > pcOptimum(a, b) ? SHELL_LEAP : 0) + Math.abs(x.lh[0] - prev.lh[0]) * 0.3 + pull + same;
}
/** The leaps of a planned shell path as the voice-leading sweep measures them: an upper voice that moves a 4th or more where the chord's own notes lie nearer. */
export function shellLeaps(path: Voiced[], leapAt?: boolean[]): number {
  let n = 0;
  for (let i = 1; i < path.length; i++) {
    if (leapAt?.[i]) continue; // a phrase opens here: a register change is allowed
    const a = path[i - 1].lh.slice(1);
    const b = path[i].lh.slice(1);
    const mx = Math.max(...b.map((m, j) => Math.abs(m - a[j])));
    if (mx >= 5 && mx > pcOptimum(a, b)) n++;
  }
  return n;
}
const SHELL_PLANS = new Map<string, Voiced[]>();
/**
 * The shells of a whole progression (owner 2026-12-07, minimal motion): the cheapest path over every placement of every
 * chord, with the form's own loop priced in. The upper voices drift down a semitone a chord through a cycle of 4ths, so a
 * chord-by-chord pick (or a path that starts low) runs out of register and resets by an octave mid-form; the path is
 * planned from the first chord to the last AND back to the first (half price), so it starts where the whole form fits
 * and the loop to bar 1 is as smooth as the changes allow. `caps`: a melody over the chords keeps each chord's top below
 * the melody's lowest note there (a chord with no placement under its cap is planned without it).
 */
function planShells(chords: ChartChordEv[], prev0: Voiced | null, caps?: number[], limits = true, leapAt?: boolean[]): Voiced[] {
  const key = prev0 ? '' : chords.map((c, i) => `${c.root}:${c.iv.join(',')}:${caps?.[i] ?? ''}${leapAt?.[i] ? '^' : ''}`).join('|') + (limits ? '' : '|free');
  const hit = key ? SHELL_PLANS.get(key) : undefined;
  if (hit) return hit.map((v) => ({ ...v, lh: [...v.lh], rh: [...v.rh] }));
  const cands = chords.map((c, i) => {
    const under = caps?.[i] !== undefined ? shellCands(c, caps[i], limits) : [];
    return under.length ? under : shellCands(c, SHELL_TOP, limits);
  });
  // (each step's price is the same in every one of the solves below, which differ only in their first row and the loop's
  // closing step: a price is found once, by chord, previous placement and placement)
  const prices: (Float64Array | undefined)[] = [];
  const priceOf = (i: number, q: number, k: number): number => {
    const n = cands[i].length;
    const t = (prices[i] ??= new Float64Array(cands[i - 1].length * n).fill(NaN));
    let v = t[q * n + k];
    if (Number.isNaN(v)) t[q * n + k] = v = shellStep(cands[i - 1][q], cands[i][k], !!leapAt?.[i]);
    return v;
  };
  const solve = (only: number | null): { cost: number; path: number[] } => {
    let cost = cands[0].map((x, k) => (only !== null && k !== only ? Infinity : shellStep(prev0?.lh.length ? prev0 : null, x, !!leapAt?.[0])));
    const back: number[][] = [];
    for (let i = 1; i < chords.length; i++) {
      const step = cands[i].map((_x, k) => {
        let c = Infinity;
        let j = 0;
        cands[i - 1].forEach((_p, q) => {
          const t = cost[q] + priceOf(i, q, k);
          if (t < c) [c, j] = [t, q];
        });
        return { c, j };
      });
      back.push(step.map((x) => x.j));
      cost = step.map((x) => x.c);
    }
    let best = Infinity;
    let k = 0;
    cost.forEach((c, q) => {
      const t = c + (only !== null ? 0.5 * (shellStep(cands[chords.length - 1][q], cands[0][only], !!leapAt?.[0]) - Math.abs(cands[0][only].lh[0] - 47) * 0.1) : 0);
      if (t < best) [best, k] = [t, q];
    });
    const path: number[] = [];
    for (let i = chords.length - 1; i >= 0; i--) {
      path.unshift(k);
      if (i > 0) k = back[i - 1][k];
    }
    return { cost: best, path };
  };
  let pick = solve(null);
  // a form that loops (planned from nothing, two chords or more): the best start for the whole round
  if (!prev0 && chords.length > 1) {
    let best = Infinity;
    for (let k = 0; k < cands[0].length; k++) {
      const r = solve(k);
      if (r.cost < best - 1e-9) [best, pick] = [r.cost, r];
    }
  }
  const out = pick.path.map((k, i) => cands[i][k]);
  if (key) SHELL_PLANS.set(key, out.map((v) => ({ ...v, lh: [...v.lh], rh: [...v.rh] })));
  return out;
}
/** Rootless A (3-5-7-9) and B (7-9-3-5): every octave placement with the bottom at A2 or above and the top at C5 or
 * below (two for every form: room to lead; the V's B keeps the ii's A bottom note, so its wider top needs C5). A caller
 * may narrow the window (`win`: an improvisation stage keeps the voicings under its soloing right hand). */
function rootlessCands(c: ChartChordEv, win?: VoiceWindow): Voiced[] {
  const { third: T, seventh: S, ninth: N, color: X } = roles(c);
  const r = c.root;
  const shape = { A: place(r, [T, X, S, N], 50), B: place(r, [S, N, T + 12, X + 12], 50) };
  const fits = (x: number[]) => [-24, -12, 0, 12, 24].map((d) => x.map((m) => m + d)).filter((y) => y[0] >= (win?.lo ?? 45) && y[y.length - 1] <= (win?.hi ?? 72));
  return (['A', 'B'] as const).flatMap((form) => fits(shape[form]).map((lh) => ({ lh, rh: [], form, root: r })));
}
/** The two-hand A / B grips of a chord given as root + intervals (SPEC-LH-FOUNDATIONS §4.3 C1: k-comp's comp rhythms use
 *  the grip Harmony writes, not a second copy of its rules). */
export function twoHandGrips(root: number, iv: number[]): { lh: number[]; rh: number[] }[] {
  return twoHandCands({ root, iv, bass: root, sym: '', beats: 4, bar: 0, at: 0 }).map((v) => ({ lh: v.lh, rh: v.rh }));
}
/** The two-handed pair's placements (see voice 'two-hand'): the LH bottom >= E2, LH top <= A4, the RH stacked above. */
function twoHandCands(c: ChartChordEv): Voiced[] {
  const R = roles(c);
  const r = c.root;
  const { third: T, seventh: S, ninth: N, color: X, fifth: F } = R;
  const minor = T === 3 && S === 10;
  const named = R.dom && X !== 9;
  // the Lydian dominant (13♯11, the backdoor ♭VII7; owner 2026-12-08): A = LH 3-7 / RH 9-♯11-13, B = LH 7-3 / RH 13-9-♯11
  const lyd = R.dom && c.iv.includes(18) && c.iv.includes(21);
  const forms: Record<'A' | 'B', [number[], number[]]> = minor
    ? { A: [[T, S, N === 13 || N === 12 ? 17 : N], [F, 12]], B: [[S, T, F], [0, 17]] }
    : lyd
    ? { A: [[T, S], [N, 18, 21]], B: [[S, T], [21, N, 18]] }
    : {
        A: [[T, S], named ? [N, X, 12] : [N, R.dom ? F : X, 12]],
        B: [[S, T], named ? [N, X] : [R.dom ? X : X !== F ? X : 9, N, F]],
      };
  return (['A', 'B'] as const).flatMap((form) => {
    const [lo, hiRaw] = forms[form];
    const hi = [...hiRaw];
    for (const g of definingTones(c)) if (!g.some((d) => [...lo, ...hi].some((x) => mod(x) === d))) hi.push(g[0]);
    // no pitch class twice (owner 2026-12-07): a right-hand tone the left hand already holds is left out
    const hiPcs = hi.filter((x, i) => hi.findIndex((y) => mod(y) === mod(x)) === i && !lo.some((y) => mod(y) === mod(x)));
    const lhs = [41, 47, 53].map((from) => stackUp(r, lo, from)).filter((x) => x[0] >= 40 && x[x.length - 1] <= 69);
    return (lhs.length ? lhs : [stackUp(r, lo, 47)]).map((lh) => ({ lh, rh: stackUp(r, hiPcs, lh[lh.length - 1] + 1), form, root: r }));
  });
}
/** Upper-structure placements (see voice 'upper'), null when the triad leaves out a tone the symbol defines. The ♭V
 * triad of a 7♭9 holds the ♭7, so its LH plays the 3rd alone (no pitch class twice, owner 2026-12-07). */
function upperParts(c: ChartChordEv): { lh: number[][]; rh: number[][] } | null {
  const R = roles(c);
  const r = c.root;
  const { third: T, seventh: S, fifth: F } = R;
  const has = (x: number) => c.iv.includes(x);
  const tri =
    R.dom && has(13) && has(21) ? [9, 13, 16]
    : R.dom && has(13) && !has(15) && !has(20) ? [6, 10, 13]
    : R.alt ? [8, 12, 15] : R.dom ? [2, 6, 9] : T === 4 ? [2, 6, 9] : F === 6 && S === 9 ? [3, 6, 9] : F === 6 ? [3, 6, 10] : [5, 9, 12];
  if (!keepsDefining(c, [T, S, ...tri])) return null;
  const triHolds = (x: number) => tri.some((y) => mod(y) === mod(x));
  // the guide tones in every octave from about C3 to G4 (room to lead without a jump)
  const lh = (triHolds(S) ? [place(r, [T], 50)] : [place(r, [T, S], 50), place(r, [S, T + 12], 50)]).flatMap((x) => [-12, 0, 12].map((d) => x.map((m) => m + d))).filter((x) => x[0] >= 46 && x[x.length - 1] <= 67);
  // the triad in any inversion (Levine, The Jazz Piano Book: upper structures are voiced in whichever inversion leads
  // best), every octave from about C4 to B♭5
  const invs = [0, 1, 2].map((k) => place(r, [...tri.slice(k), ...tri.slice(0, k).map((x) => x + 12)], 60));
  const rh = invs.flatMap((x) => [-12, 0, 12].map((d) => x.map((m) => m + d))).filter((x) => x[0] >= 60 && x[2] <= 82);
  return { lh, rh };
}
/** Every placement a voicing offers for a chord, for planning a progression at once; null = voiced chord by chord. */
function voiceCands(c: ChartChordEv, v: ChartVoicing, win?: VoiceWindow): Voiced[] | null {
  if (v === 'rootless' || v === 'rootless-a' || v === 'rootless-b') return rootlessCands(c, win);
  if (v === 'two-hand') return twoHandCands(c);
  if (v === 'close4' || v === 'drop2' || v === 'drop3') {
    // the four inversions of the chord's own four tones, in every octave that fits: planned over the progression like the other
    // voicings (a chord-by-chord pick of the nearest inversion boxes the next chord in and leaves a leap)
    const pcs = fourTones(c);
    const inv = [0, 1, 2, 3].map((k) => place(c.root, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], v === 'close4' ? 57 : 60));
    if (v === 'close4') return inv.flatMap((x) => octaves(x, 55, 79)).map((rh) => ({ lh: [], rh }));
    const dropped = inv.map((cl) => {
      const top = cl.slice().sort((x, y) => y - x);
      const d = v === 'drop2' ? top[1] : top[2];
      return cl.map((m) => (m === d ? m - 12 : m)).sort((x, y) => x - y);
    });
    return dropped.flatMap((x) => octaves(x, 48, 79)).map((pick) => ({ lh: [pick[0]], rh: pick.slice(1) }));
  }
  if (v === 'upper') {
    const u = upperParts(c);
    if (!u) return twoHandCands(c);
    return u.lh.flatMap((lh) => u.rh.filter((rh) => rh[0] > lh[lh.length - 1]).map((rh) => ({ lh, rh })));
  }
  if (v === 'open') {
    const { third: T, seventh: S, ninth: N, color: X } = roles(c);
    const r = c.root;
    // the root from E2 to G3 (a root moving by a 4th, not a 5th down), the RH above the LH
    const lhs = [place(r, [0, S], 40), place(r, [0, S], 40).map((m) => m + 12)].filter((x) => x[0] <= 55);
    const rhs = octaves(place(r, [T, X > 12 ? X - 12 : X, N], 60), 58, 79);
    return lhs.flatMap((lh) => rhs.filter((rh) => rh[0] > lh[lh.length - 1]).map((rh) => ({ lh, rh })));
  }
  return null;
}
/** One planned step: each hand's motion (a voice leaping a 4th or more priced heavily), the top voice twice, and the A / B
 * forms never the same twice on 4th / 5th root motion. */
function plannedStep(a: Voiced, b: Voiced, rule?: RouteForm): number {
  // a voicing route (voicingRoutes.ts): one form throughout never alternates; an alternating route alternates on every
  // diatonic 4th, the tritone one (IV–vii) included — the same step (the 7th falls to the next 3rd)
  const alt = rule === 'alt' ? [5, 6, 7] : rule ? [] : [5, 7];
  if (a.form && b.form && a.root !== undefined && b.root !== undefined && alt.includes(mod(b.root - a.root)) && a.form === b.form) return 1e6;
  const hand = (x: number[], y: number[]) => (x.length && y.length ? planMotion(x, y) : 0);
  const top = (x: Voiced) => Math.max(...x.lh, ...x.rh);
  return hand(a.lh, b.lh) + hand(a.rh, b.rh) + 2 * Math.abs(top(a) - top(b));
}
/**
 * A whole progression voiced at once: shells, rootless, two-handed, open and upper-structure voicings planned over the
 * progression (the smoothest path through every placement and form, so no chord boxes the next one in at the edge of
 * the range); every other voicing chord by chord, each led from the one before.
 */
export function voiceAll(chords: ChartChordEv[], v: ChartVoicing, prev0: Voiced | null = null, win?: VoiceWindow, rule?: RouteForm): Voiced[] {
  // a one-form route (A only / B only): that form's placements alone
  const planned = chords.map((c) => voiceCands(c, v, win)?.filter((x) => rule !== 'A' && rule !== 'B' ? true : x.form === rule) ?? null);
  if (v !== 'shell' && chords.length && planned.every((x) => !!x && x.length > 0)) {
    const p0 = prev0 && prev0.lh.length + prev0.rh.length ? prev0 : null;
    const startForm = v === 'rootless-a' ? 'A' : v === 'rootless-b' ? 'B' : null;
    const ref = win?.ref ?? (v === 'two-hand' ? 74 : 66);
    const first = (planned as Voiced[][])[0][0];
    return planAll(planned as Voiced[][], (a, b) => plannedStep(a, b, rule), (x) => {
      if (p0) return plannedStep(p0, x, rule);
      if (startForm && x.form !== startForm) return 1e6;
      const top = Math.max(...x.lh, ...x.rh);
      return x.form ? Math.abs(top - ref) : Math.abs(top - Math.max(...first.lh, ...first.rh));
    });
  }
  if (v !== 'shell' || !chords.length) {
    let prev = prev0;
    return chords.map((c) => (prev = voice(c, v, prev)));
  }
  // The low interval limits (voicePlan.LOW_INTERVAL_LIMIT) are a hard constraint of the plan; where no path keeps them AND avoids a leap
  // (a long cycle of 4ths in a narrow register), the leap-free path wins: the sweep's rule comes first, the limits wherever a path allows.
  const kept = planShells(chords, prev0, win?.caps, true, win?.leapAt);
  if (!shellLeaps(kept, win?.leapAt)) return kept;
  const free = planShells(chords, prev0, win?.caps, false, win?.leapAt);
  return shellLeaps(free, win?.leapAt) < shellLeaps(kept, win?.leapAt) ? free : kept;
}


/** The stride chord: 3-5-7 between G3 and E4, close — with the symbol's tensions in place (fourTones less the root): a 9th
 *  pushes the 5th out (a 7♭9 is 3-♭7-♭9), a ♭13 / ♯11 replaces it. */
export function strideChord(c: { root: number; iv: number[] }): number[] {
  const ft = fourTones(c).filter((x) => x !== 0);
  return place(c.root, ft.length > 3 && ft.includes(7) ? ft.filter((x) => x !== 7) : ft, 52);
}
