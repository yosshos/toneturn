// SPEC-FINGERING §5 (F4): the fingering structures and what MIDI verifies in each. Each turns the position map into
// something MIDI can see (RF2 §3); none verifies the finger at speed.
//   A  Blocks: each hand position as one chord — MIDI verifies the grouping (≤ 40 ms, the exact pitch set, nothing extra).
//   B  Position rhythm: written even, the player makes the last note of each position long — MIDI verifies where the
//      long notes fall (the map match).
//   C  Vanishing pause: the note before each crossing lengthened by a whole number of twelfths (P1 12, P2 6, P3 3; triplet
//      items P2 8, P3 4), the click subdivided — MIDI verifies the pause placement and the segments' evenness.
//   G  Crossing cell: 2 notes before to 2 after one crossing, as 4 bursts with a one-beat rest — the burst goal.
// Pure. The derived drills carry an item id with a `~fg:` suffix; F6 keeps them off every item record.

import type { Drill, ExpNote } from '../drills/types';
import { afterCrossing } from '../drills/touch';
import { notesPerBeat } from '../drills/analyze';

export type Structure = 'A' | 'B' | 'C' | 'G' | 'O';
export type Rung = 1 | 2 | 3 | 0;

/** §5 table: what MIDI verifies, how it is graded, and whether the structure runs on a microphone. */
export const VERIFIES: Record<Exclude<Structure, 'O'>, { verifies: string; graded: string; mic: 'no' | 'hs' | 'yes' }> = {
  A: { verifies: 'grouping: notes within 40 ms, the exact pitch set, nothing extra', graded: 'grouping', mic: 'no' },
  B: { verifies: 'where the long notes fall', graded: 'map match', mic: 'no' },
  C: { verifies: 'the pause placement', graded: 'segment evenness + pause placement', mic: 'hs' },
  G: { verifies: 'burst evenness and landing', graded: 'the burst goal', mic: 'yes' },
};

/** One note of a hand's single line, with its index in the drill and its expected finger (0 = none). */
export interface LineNote {
  i: number;
  n: ExpNote;
  finger: number;
}

/** The expected finger (§1.2): the player's own number where entered, else (not marked own) the suggestion. */
export const expectedFinger = (d: Drill, i: number, own: number[] | null | undefined): number => (Array.isArray(own) ? (own[i] ?? 0) : (d.notes[i].finger ?? 0));

/** A hand's single line (no other written note of the hand at the same beat), in beat order. */
export function handLine(d: Drill, hand: 'R' | 'L', own?: number[] | null): LineNote[] {
  const idx = d.notes.map((_, i) => i).filter((i) => d.notes[i].hand === hand);
  const solo = idx.filter((i) => !idx.some((j) => j !== i && Math.abs(d.notes[j].beat - d.notes[i].beat) < 1e-4));
  return solo.sort((a, b) => d.notes[a].beat - d.notes[b].beat).map((i) => ({ i, n: d.notes[i], finger: expectedFinger(d, i, own) }));
}

/** Crossing positions in a line (k = index in the line of the note AFTER the crossing): no crossing where a finger is missing. */
export function crossings(line: LineNote[]): number[] {
  const out: number[] = [];
  for (let k = 1; k < line.length; k++) {
    const a = line[k - 1];
    const b = line[k];
    if (!a.finger || !b.finger) continue;
    if (afterCrossing({ ...a.n, finger: a.finger }, { ...b.n, finger: b.finger })) out.push(k);
  }
  return out;
}

/** The hand positions: the line cut at each crossing and at each turn (up, then down with the descending map). */
export function positions(line: LineNote[]): LineNote[][] {
  const cuts = new Set(crossings(line));
  const segs: LineNote[][] = [];
  let cur: LineNote[] = [];
  for (let k = 0; k < line.length; k++) {
    const dir = k > 0 ? Math.sign(line[k].n.pitch - line[k - 1].n.pitch) : 0;
    const prevDir = k > 1 ? Math.sign(line[k - 1].n.pitch - line[k - 2].n.pitch) : dir;
    if (cuts.has(k) && cur.length) {
      segs.push(cur);
      cur = [];
    } else if (k > 1 && dir && prevDir && dir !== prevDir && cur.length) {
      // a turn: the turn note starts the way back too (the same hand position, seen from the other side)
      segs.push(cur);
      cur = [line[k - 1]];
    }
    cur.push(line[k]);
  }
  if (cur.length) segs.push(cur);
  return segs;
}

const fgDrill = (d: Drill, s: Structure, tag: string, notes: ExpNote[], beats: number, extra: Partial<Drill> = {}): Drill => ({
  ...d,
  itemId: `${d.itemId}~fg:${s}:${tag}`,
  notes,
  beats,
  click: 'all',
  ...extra,
});

/** A: blocks (§5.1): one chord per hand position, one per beat. Returns the drill and the expected pitch sets. */
export function positionBlocks(d: Drill, hand: 'R' | 'L', own?: number[] | null): { drill: Drill; chords: number[][] } {
  const segs = positions(handLine(d, hand, own));
  const chords = segs.map((s) => [...new Set(s.map((x) => x.n.pitch))].sort((a, b) => a - b));
  const notes: ExpNote[] = [];
  chords.forEach((ps, k) => {
    for (const p of ps) {
      const src = segs[k].find((x) => x.n.pitch === p)!;
      notes.push({ pitch: p, beat: k, dur: 1, hand, chordId: k + 1, ...(src.finger ? { finger: src.finger } : {}) });
    }
  });
  return { drill: fgDrill(d, 'A', hand, notes, chords.length), chords };
}

/** B: position rhythm (§5.2): written even (the score marks nothing); the expected long notes = the last note of each
 *  position before a crossing (indices into the line). */
export function positionRhythm(d: Drill, hand: 'R' | 'L', own?: number[] | null): { drill: Drill; line: LineNote[]; long: number[] } {
  const line = handLine(d, hand, own);
  const long = crossings(line).map((k) => k - 1);
  const notes = line.map((x) => ({ ...x.n }));
  return { drill: fgDrill(d, 'B', hand, notes, d.beats), line, long };
}

/** The pause of a rung in twelfths of a beat (Q1, Q9). */
export function rungTwelfths(rung: Rung, triplet: boolean): number {
  if (rung === 1) return 12;
  if (rung === 2) return triplet ? 8 : 6;
  if (rung === 3) return triplet ? 4 : 3;
  return 0;
}
/** The click's subdivision on a C take (notes per beat): eighths at P2, sixteenths at P3; triplet eighths for triplet items. */
export function rungClick(rung: Rung, triplet: boolean): number {
  if (rung === 0 || rung === 1) return 1;
  if (triplet) return 3;
  return rung === 2 ? 2 : 4;
}
export const isTripletDrill = (d: Drill): boolean => Math.abs(notesPerBeat(d) - 3) < 0.01;

/** C: the vanishing pause (§5.3). The note before each crossing of the trained hand(s) gets its real lengthened value;
 *  on HT items both hands hold. Returns the drill, the pause points (beats of the lengthened notes, in the original
 *  score) and the click subdivision. */
export function pauseAtCrossings(d: Drill, hands: ('R' | 'L')[], rung: Rung, own?: number[] | null): { drill: Drill; pauseAt: number[]; twelfths: number; click: number } {
  const triplet = isTripletDrill(d);
  const p = rungTwelfths(rung, triplet);
  const at = new Set<number>();
  for (const h of hands) {
    const line = handLine(d, h, own);
    for (const k of crossings(line)) at.add(Math.round(line[k - 1].n.beat * 12));
  }
  const pauseAt = [...at].sort((a, b) => a - b);
  const shiftOf = (bTw: number) => pauseAt.filter((x) => x < bTw).length * p;
  const notes = d.notes.map((n) => {
    const bTw = Math.round(n.beat * 12);
    // the lengthened note; on a hands-together item both hands hold
    const longer = at.has(bTw);
    return { ...n, beat: (bTw + shiftOf(bTw)) / 12, dur: n.dur + (longer ? p / 12 : 0) };
  });
  const beats = d.beats + (pauseAt.length * p) / 12;
  return { drill: fgDrill(d, 'C', `${hands.join('')}:${rung}`, notes, beats), pauseAt: pauseAt.map((x) => x / 12), twelfths: p, click: rungClick(rung, triplet) };
}

/** G: the crossing cell (§5.4): 2 notes before to 2 after one crossing (k = the line index after the crossing), as 4
 *  bursts, each followed by a one-beat rest with the click going on. */
export function crossingCell(d: Drill, hand: 'R' | 'L', k: number, own?: number[] | null): { drill: Drill; cell: LineNote[] } | null {
  const line = handLine(d, hand, own);
  if (k < 1 || k >= line.length) return null;
  const cell = line.slice(Math.max(0, k - 2), Math.min(line.length, k + 2));
  const step = cell.length > 1 ? cell[1].n.beat - cell[0].n.beat : 0.5;
  const len = cell.length * step + 1;
  const notes: ExpNote[] = [];
  for (let r = 0; r < 4; r++) cell.forEach((x, j) => notes.push({ ...x.n, beat: r * len + j * step, dur: step }));
  return { drill: fgDrill(d, 'G', `${hand}:${cell[0].n.pitch}`, notes, 4 * len), cell };
}

// ───────────────────────────── grading (§5.1–§5.3) ─────────────────────────────

/** A played note (onset in ms). */
export interface Played {
  pitch: number;
  on: number;
}

/** A: each chord's onset spread ≤ 40 ms, the exact pitch set, nothing extra. A miss names the group (its index). */
export function gradeBlocks(chords: number[][], played: Played[], spreadMs = 40): { ok: boolean; fails: { k: number; why: 'roll' | 'pitches' | 'missing' | 'extra' }[] } {
  const ps = [...played].sort((a, b) => a.on - b.on);
  const groups: Played[][] = [];
  for (const x of ps) {
    const g = groups[groups.length - 1];
    if (g && x.on - g[0].on <= 150) g.push(x);
    else groups.push([x]);
  }
  const fails: { k: number; why: 'roll' | 'pitches' | 'missing' | 'extra' }[] = [];
  chords.forEach((c, k) => {
    const g = groups[k];
    if (!g) return void fails.push({ k, why: 'missing' });
    const set = [...new Set(g.map((x) => x.pitch))].sort((a, b) => a - b);
    if (set.length > c.length && c.every((p) => set.includes(p))) fails.push({ k, why: 'extra' });
    else if (set.join() !== c.join()) fails.push({ k, why: 'pitches' });
    else if (g.length > c.length) fails.push({ k, why: 'extra' });
    else if (Math.max(...g.map((x) => x.on)) - Math.min(...g.map((x) => x.on)) > spreadMs) fails.push({ k, why: 'roll' });
  });
  for (let k = chords.length; k < groups.length; k++) fails.push({ k, why: 'extra' });
  return { ok: fails.length === 0, fails };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};
const sd = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};

/** B: long notes = IOI ≥ 1.5 × the take's median IOI; the map match = the long set equals the notes just before a
 *  crossing. Onsets per line note (null = missed). */
export function gradeRhythm(expectedLong: number[], onsets: (number | null)[]): { match: boolean; long: number[]; missing: number[]; extra: number[] } {
  const iois: { k: number; v: number }[] = [];
  for (let k = 0; k + 1 < onsets.length; k++) {
    const a = onsets[k];
    const b = onsets[k + 1];
    if (a !== null && b !== null) iois.push({ k, v: b - a });
  }
  const med = iois.length ? median(iois.map((x) => x.v)) : 0;
  const long = iois.filter((x) => x.v >= 1.5 * med).map((x) => x.k);
  const exp = new Set(expectedLong);
  const missing = expectedLong.filter((k) => !long.includes(k));
  const extra = long.filter((k) => !exp.has(k));
  return { match: missing.length === 0 && extra.length === 0, long, missing, extra };
}

/**
 * C: one IOI (the written grid) with one offset per segment between pauses; evenness = the SD of the onsets against that
 * grid after each segment's offset (no cumulative offset). Each pause's length must be within ±max(25 ms, 25 % of p).
 * Placement verified when each crossing's IOI ≥ IOI + 0.5 p and every other IOI < IOI + 0.5 p — only when the floor
 * holds: 0.5 p ≥ max(20 ms, 3 × sdl) on MIDI, ≥ 60 ms on a microphone.
 * `beats` = the written onsets of the line in the ORIGINAL score (beats); `pauseAfter` = line indices of the lengthened
 * notes; `onsets` = played onsets (ms, null = missed); `msPerBeat` = the take's tempo; `pMs` = the pause length (ms).
 */
export function gradePause(o: { beats: number[]; pauseAfter: number[]; onsets: (number | null)[]; msPerBeat: number; pMs: number; sdl?: number; mic?: boolean }): { evenSd: number; pauseOk: boolean; verifiable: boolean; placed: boolean; early: number[] } {
  const seg: number[] = [];
  let s = 0;
  const after = new Set(o.pauseAfter);
  for (let k = 0; k < o.beats.length; k++) {
    seg.push(s);
    if (after.has(k)) s++;
  }
  // per segment, the offset that best fits the grid
  const res: number[] = [];
  const offsets = new Map<number, number>();
  for (let g = 0; g <= s; g++) {
    const ks = o.beats.map((_, k) => k).filter((k) => seg[k] === g && o.onsets[k] !== null);
    if (!ks.length) continue;
    const off = ks.reduce((a, k) => a + ((o.onsets[k] as number) - o.beats[k] * o.msPerBeat), 0) / ks.length;
    offsets.set(g, off);
    for (const k of ks) res.push((o.onsets[k] as number) - o.beats[k] * o.msPerBeat - off);
  }
  const evenSd = Math.round(sd(res) * 10) / 10;
  // each pause = the jump of the segment offset
  const tol = Math.max(25, 0.25 * o.pMs);
  let pauseOk = true;
  for (let g = 1; g <= s; g++) {
    const a = offsets.get(g - 1);
    const b = offsets.get(g);
    if (a === undefined || b === undefined) continue;
    if (Math.abs(b - a - o.pMs) > tol) pauseOk = false;
  }
  const floor = o.mic ? 60 : Math.max(20, 3 * (o.sdl ?? 0));
  const verifiable = 0.5 * o.pMs >= floor;
  // placement from the raw IOIs
  const early: number[] = [];
  let placed = verifiable;
  for (let k = 0; k + 1 < o.beats.length; k++) {
    const a = o.onsets[k];
    const b = o.onsets[k + 1];
    if (a === null || b === null) continue;
    const written = (o.beats[k + 1] - o.beats[k]) * o.msPerBeat;
    const long = b - a >= written + 0.5 * o.pMs;
    if (after.has(k) && !long) placed = false;
    if (!after.has(k) && long) {
      placed = false;
      early.push(k);
    }
  }
  return { evenSd, pauseOk, verifiable, placed: verifiable && placed, early };
}
