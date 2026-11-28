// SPEC-FINGERING §1.3, §2.2 (F1b): per-take crossing residuals from a per-note log — R_g per group, the hand's local SD
// `sdl`, the break flag, the largest |r| and the three strongest sites. Computed from the FULL log of the take (before
// the stored log is truncated), with the trace's own side rule (tendency.ts `sidePredict`). The same function recomputes
// `xs` from a stored v3 log (G5b: `bd` from `e`, the line's first pitch class). Pure.

import type { NoteLog } from '../drills/tendency';

/** One group of a hand: [R_g (ms), n crossing notes, break (1/0), max |r| (ms), up to 3 sites [pc, mean r]]. */
export type XsGroup = [number, number, 0 | 1, number, [number, number][]];
export interface XsHand {
  /** The hand's local SD (§1.3): the SD of the reference notes' side-0 residuals (ms). */
  sdl: number;
  /** Groups by key: hand + class ('u' | 'o') + direction ('u' up | 'd' down) + 'b' for a boundary crossing. */
  g: Record<string, XsGroup>;
}
export type Xs = Partial<Record<'R' | 'L', XsHand>>;

/** §3.3: a break needs |r| ≥ max(BREAK_MS, BREAK_SD × sdl). */
export const BREAK_MS = 30;
export const BREAK_SD = 3.5;

const r1 = (x: number) => Math.round(x * 10) / 10;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};
const sdOf = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};
const pcOf = (p: number) => ((p % 12) + 12) % 12;

/** The group key of a crossing note. */
export const groupKey = (h: 'R' | 'L', cls: 'u' | 'o', down: boolean, boundary: boolean): string => `${h}${cls}${down ? 'd' : 'u'}${boundary ? 'b' : ''}`;
/** A boundary-crossing group (logged apart, excluded from R_g, T1 and T2 by default). */
export const isBoundaryGroup = (g: string): boolean => g.endsWith('b');

interface LineNote {
  /** Index in the log. */
  k: number;
  beat: number;
  pitch: number;
  x: string;
  ok: boolean;
  d: number;
}

/** Least squares over notes js: one level per place in the beat and one shared slope (the trace's `solve`). */
function solve(line: LineNote[], js: number[], b0: number, place: (j: number) => number): Map<number, number> | null {
  const places = [...new Set(js.map(place))];
  const P = places.length;
  const K = P + 1;
  if (js.length < K + 1) return null;
  const A: number[][] = Array.from({ length: K }, () => new Array(K + 1).fill(0));
  for (const j of js) {
    const row = new Array(K).fill(0);
    row[places.indexOf(place(j))] = 1;
    row[P] = line[j].beat - b0;
    for (let r = 0; r < K; r++) {
      for (let c = 0; c < K; c++) A[r][c] += row[r] * row[c];
      A[r][K] += row[r] * line[j].d;
    }
  }
  for (let c = 0; c < K; c++) {
    let q = c;
    for (let r = c + 1; r < K; r++) if (Math.abs(A[r][c]) > Math.abs(A[q][c])) q = r;
    if (Math.abs(A[q][c]) < 1e-9) return null;
    [A[c], A[q]] = [A[q], A[c]];
    for (let r = 0; r < K; r++)
      if (r !== c) {
        const f = A[r][c] / A[c][c];
        for (let k = c; k <= K; k++) A[r][k] -= f * A[c][k];
      }
  }
  return new Map(places.map((pl, k) => [pl, A[k][K] / A[k][k]]));
}

/**
 * `xs` of one take from its full per-note log. Null when no hand has a usable line. `notesPerBeat` sets the end edge
 * (max(5, 2 × notes per beat)); by default it is read from the busiest hand's written steps, as the trace does.
 */
export function crossingXs(nl: NoteLog, o: { notesPerBeat?: number } = {}): Xs | null {
  const n = nl.h.length;
  const lines: Record<'R' | 'L', LineNote[]> = { R: [], L: [] };
  for (let k = 0; k < n; k++) {
    const h = nl.h[k] as 'R' | 'L';
    if (h !== 'R' && h !== 'L') continue;
    const x = nl.x[k];
    if (x === '-') continue; // a chord note is not in a single line
    const d = nl.d[k];
    lines[h].push({ k, beat: nl.b[k] / 12, pitch: nl.e[k], x, ok: nl.p[k] === 0 && d !== null && Number.isFinite(d), d: d ?? 0 });
  }
  for (const h of ['R', 'L'] as const) lines[h].sort((a, b) => a.beat - b.beat || a.k - b.k);
  const busy = lines.R.length >= lines.L.length ? lines.R : lines.L;
  const steps = busy.slice(1).map((p, i) => p.beat - busy[i].beat).filter((s) => s > 1e-4);
  const npb = o.notesPerBeat ?? (steps.length ? 1 / median(steps) : 2);
  const EDGE_START = 2;
  const EDGE_END = Math.max(5, Math.round(2 * npb));
  const out: Xs = {};
  for (const h of ['R', 'L'] as const) {
    const line = lines[h];
    const N = line.length;
    if (N < 6) continue;
    const edge = (i: number) => i < EDGE_START || i >= N - EDGE_END;
    const boundary = pcOf(line[0].pitch);
    const place = (i: number) => {
      const f = line[i].beat - Math.floor(line[i].beat + 1e-6);
      return Math.round(f * 12) % 12;
    };
    // monotone runs of the written line (a turn note ends one run and starts the next), as the trace builds them
    const runOf: number[] = new Array(N).fill(-1);
    const runs: number[][] = [];
    const runDir: number[] = [];
    for (let i = 1; i < N; i++) {
      const dd = Math.sign(line[i].pitch - line[i - 1].pitch);
      if (!dd) continue;
      if (!runs.length || runDir[runDir.length - 1] !== dd) {
        runs.push([i - 1]);
        runDir.push(dd);
      }
      runs[runs.length - 1].push(i);
      runOf[i] = runs.length - 1;
    }
    if (!runs.length) continue;
    const isRef = (i: number) => line[i].x === '.' && !edge(i) && line[i].ok;
    const side = (run: number, i: number, s: -1 | 0 | 1): number | null => {
      const near = runs[run]
        .filter((j) => j !== i && isRef(j) && (s === 0 || Math.sign(j - i) === s))
        .sort((a, b) => Math.abs(a - i) - Math.abs(b - i))
        .slice(0, s === 0 ? 8 : 6);
      if (near.filter((j) => place(j) === place(i)).length < 2) return null;
      const lv = solve(line, near, line[i].beat, place);
      return lv ? (lv.get(place(i)) ?? null) : null;
    };
    // r_j of every non-edge right-key note: both sides agree in sign, or one side alone; the mean of the sides
    const r: (number | null)[] = line.map((nt, i) => {
      if (edge(i) || !nt.ok || runOf[i] < 0) return null;
      const run = runOf[i];
      const sides = [side(run, i, -1), side(run, i, 1)].filter((x): x is number => x !== null).map((pr) => nt.d - pr);
      if (!sides.length) return null;
      if (sides.length === 2 && Math.sign(sides[0]) !== Math.sign(sides[1])) return null;
      return mean(sides);
    });
    // sdl: the reference notes' side-0 residuals (no sign filter)
    const res0: number[] = [];
    for (let i = 0; i < N; i++) {
      if (!isRef(i) || runOf[i] < 0) continue;
      const pr = side(runOf[i], i, 0);
      if (pr !== null) res0.push(line[i].d - pr);
    }
    const sdl = r1(sdOf(res0));
    // groups of crossing notes
    const groups = new Map<string, { idx: number[] }>();
    for (let i = 1; i < N; i++) {
      const x = line[i].x;
      if (x !== 'u' && x !== 'o') continue;
      if (edge(i)) continue;
      const g = groupKey(h, x, line[i].pitch < line[i - 1].pitch, pcOf(line[i].pitch) === boundary);
      (groups.get(g) ?? groups.set(g, { idx: [] }).get(g)!).idx.push(i);
    }
    // the hand's largest |r| over all non-edge right-key notes (the break test's place)
    let maxI = -1;
    for (let i = 0; i < N; i++) if (r[i] !== null && (maxI < 0 || Math.abs(r[i]!) > Math.abs(r[maxI]!))) maxI = i;
    const brkMin = Math.max(BREAK_MS, BREAK_SD * sdl);
    const g: Record<string, XsGroup> = {};
    for (const [key, { idx }] of groups) {
      const withR = idx.filter((i) => r[i] !== null);
      if (!withR.length) continue;
      const rs = withR.map((i) => r[i]!);
      const brk: 0 | 1 = maxI >= 0 && withR.includes(maxI) && Math.abs(r[maxI]!) >= brkMin ? 1 : 0;
      const byPc = new Map<number, number[]>();
      for (const i of withR) (byPc.get(pcOf(line[i].pitch)) ?? byPc.set(pcOf(line[i].pitch), []).get(pcOf(line[i].pitch))!).push(r[i]!);
      const sites = [...byPc]
        .map(([pc, xs]) => [pc, r1(mean(xs))] as [number, number])
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
        .slice(0, 3);
      g[key] = [r1(mean(rs)), rs.length, brk, r1(Math.max(...rs.map(Math.abs))), sites];
    }
    out[h] = { sdl, g };
  }
  return Object.keys(out).length ? out : null;
}

/** Whether every matched note is the right key and nothing was missed (§2.2 `to`, read on a failed take). */
export function timingOnly(nl: Pick<NoteLog, 'p'>): boolean {
  return nl.p.length > 0 && nl.p.every((p) => p === 0);
}
