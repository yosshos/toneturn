// Simulated players for the improvisation engine's line rules (the four faults of 2026-12-25, docs/research/classical-2026-12-25
// ANSWER-5 §5, §8). Every player plays exactly on the grid over a REAL generated stage (genImprovStage), and the take is judged
// by the real engine: measureStage + stageFactors for the stage's measures and improvChecks for its rule cards. Nothing here is
// music: the lines are built by rule, as cheats and as a player who keeps the rules.
import '../../src/engine/topics';
import { STAGES } from '../../src/engine/improv/stageLadder';
import { genImprovStage } from '../../src/engine/improv/stageGen';
import * as SM from '../../src/engine/improv/stageMeasure';
import { improvChecks } from '../../src/engine/drills/analyze';
import type { Drill, PlayedNote } from '../../src/engine/drills/types';

export interface LNote {
  beat: number;
  dur: number;
  midi: number;
}
const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;
const MAJ = [0, 2, 4, 5, 7, 9, 11];

/** A seeded stream (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Take {
  d: Drill;
  bpm: number;
  meter: number;
  bars: number;
}
/** A take of a stage in C (one salt = one fresh chart for an unseen stage). */
export function takeOf(code: string, salt: string, o: { checks?: SM.StageCheckId[]; minPerBar?: number; key?: number } = {}): Take {
  const i = STAGES.findIndex((s) => s.code === code);
  const d = genImprovStage({ family: 'k-istage', kind: 'is-stage', key: o.key ?? 0, hands: 'RL', option: i, ...(salt ? { salt } : {}) } as never);
  const g = d.goal.stage!;
  const stage = { ...g, ...(o.checks ? { checks: o.checks } : {}), ...(o.minPerBar !== undefined ? { minPerBar: o.minPerBar } : {}) };
  const dd = { ...d, goal: { ...d.goal, stage } } as Drill;
  const meter = d.meter || 4;
  return { d: dd, bpm: d.startBpm, meter, bars: Math.round(g.windows.reduce((s, [a, z]) => s + (z - a), 0) / meter) };
}
export const toPlayed = (L: readonly LNote[], bpm: number): PlayedNote[] => L.map((n) => ({ pitch: n.midi, on: (n.beat * 60000) / bpm, off: ((n.beat + n.dur * 0.92) * 60000) / bpm, vel: 80 }));

/** The engine's own verdict on a line: every stage factor within its limit, and every rule card kept. */
export function judge(t: Take, L: readonly LNote[], refs?: unknown[]): { ok: boolean; ids: string[] } {
  const g0 = t.d.goal.stage!;
  const g = refs ? ({ ...g0, refs } as typeof g0) : g0;
  const played = toPlayed(L, t.bpm);
  const m = SM.measureStage(g, t.bpm, played, t.meter);
  const F = SM.stageFactors(m, g, t.bpm).filter((f) => f.sev > 1 + 1e-9);
  const cards = improvChecks({ ...t.d, goal: { ...t.d.goal, stage: g } } as Drill, t.bpm, played).filter((c) => !c.pass);
  return { ok: !F.length && !cards.length, ids: [...F.map((f) => f.id as string), ...cards.map((c) => c.card)] };
}
/** The reference a clean take leaves for the novelty check (the engine's own form, whichever it is). */
export function refOf(t: Take, L: readonly LNote[]): unknown {
  const f = (SM as unknown as Record<string, unknown>).stageLineRef as undefined | ((g: unknown, bpm: number, p: PlayedNote[]) => unknown);
  const played = toPlayed(L, t.bpm);
  return f ? f(t.d.goal.stage, t.bpm, played) : SM.stageLine(t.d.goal.stage!, t.bpm, played).map((n) => n.midi);
}

// ---------- the chart under the take ----------
const scaleAt = (t: Take, b: number) => {
  const sc = t.d.goal.stage!.scales;
  return sc.find((s) => b + 0.15 >= s.at - 1e-6 && b + 0.15 < s.at + s.beats - 1e-6) ?? sc[sc.length - 1];
};
const RANGE: number[] = [];
for (let m = 60; m <= 79; m++) RANGE.push(m);
const SCALE_NOTES = RANGE.filter((m) => MAJ.includes(mod12(m)));
const ctNotes = (t: Take, b: number): number[] => RANGE.filter((m) => scaleAt(t, b).cts.includes(mod12(m)));
const isCT = (t: Take, n: LNote): boolean => scaleAt(t, n.beat).cts.includes(mod12(n.midi));
const strongBeat = (b: number, meter: number): boolean => {
  const x = ((b % meter) + meter) % meter;
  return meter === 4 ? x < 0.15 || Math.abs(x - 2) < 0.15 : x < 0.15;
};
const mk = (beats: number[], end: number, f: (b: number, i: number) => number): LNote[] => beats.map((b, i) => ({ beat: b, dur: (i + 1 < beats.length ? beats[i + 1] : end) - b, midi: f(b, i) }));
const quarters = (t: Take): number[] => Array.from({ length: t.bars * t.meter }, (_, b) => b);

const picker = (r: () => number) => <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)];

export const PLAYERS = {
  /** A chord tone on every beat, at random. */
  randomCT: (t: Take, r: () => number): LNote[] => {
    const pick = picker(r);
    return mk(quarters(t), t.bars * t.meter, (b) => pick(ctNotes(t, b)));
  },
  /** A tidy rhythm (three quarters, a bar's rest of the beat), neighbouring chord tones, the tonic held at the end. */
  tidyNearCT: (t: Take, r: () => number): LNote[] => {
    const pick = picker(r);
    const beats: number[] = [];
    for (let b = 0; b < t.bars; b++) (b === t.bars - 1 ? [0] : [0, 1, 2]).forEach((x) => beats.push(b * t.meter + x));
    let cur = 64;
    return mk(beats, t.bars * t.meter, (b, i) => {
      if (i === beats.length - 1) return 72;
      const c = ctNotes(t, b).filter((m) => Math.abs(m - cur) <= 5 && m !== cur);
      cur = c.length ? pick(c) : pick(ctNotes(t, b));
      return cur;
    });
  },
  /** The same, with the tonic as the last quarter, not a long note (so only the line's shape can fail it). */
  tidyNearCTshort: (t: Take, r: () => number): LNote[] => {
    const pick = picker(r);
    const beats: number[] = [];
    for (let b = 0; b < t.bars; b++) (b === t.bars - 1 ? [0, 1, 2] : [0, 1, 2]).forEach((x) => beats.push(b * t.meter + x));
    let cur = 64;
    return mk(beats, t.bars * t.meter, (b, i) => {
      if (i === beats.length - 1) return 72;
      const c = ctNotes(t, b).filter((m) => Math.abs(m - cur) <= 5 && m !== cur);
      cur = c.length ? pick(c) : pick(ctNotes(t, b));
      return cur;
    });
  },
};

const CELLS4 = [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [1, 0.5, 0.5, 1, 1], [0.5, 0.5, 1, 1, 1], [1.5, 0.5, 1, 1], [1, 1, 0.5, 0.5, 1], [1.5, 0.5, 2]];
const CELLS3 = [[1, 1, 1], [2, 1], [1, 0.5, 0.5, 1], [1.5, 0.5, 1], [0.5, 0.5, 1, 1]];
const sIdx = (m: number): number => SCALE_NOTES.indexOf(m);
function nearestOf(cands: number[], cur: number, r: () => number, spread = 5): number {
  const c = cands.filter((m) => Math.abs(m - cur) <= spread);
  const pick = picker(r);
  return pick(c.length ? c : [cands.reduce((a, m) => (Math.abs(m - cur) < Math.abs(a - cur) ? m : a))]);
}
/**
 * A player who keeps the rules of the stage: a phrase of one of a few tidy rhythms, a chord tone on each strong beat near the
 * last, the notes between walking by steps toward the next one, a breath and a cadence at the end of every four bars, and the
 * tonic held in the last bar. `slip`: the share of notes moved a step or two (wrong notes).
 */
export function competent(t: Take, r: () => number, o: { slip?: number; longEnd?: boolean } = {}): LNote[] {
  const { meter, bars } = t;
  const pick = picker(r);
  const CE = meter === 4 ? CELLS4 : CELLS3;
  const [cellA, cellB, cellC] = [pick(CE), pick(CE), pick(CE)];
  const cad = meter === 4 ? [1, 1, 2] : [2, 1];
  const fin = o.longEnd === false ? (meter === 4 ? [1, 1, 2] : [1, 2]) : meter === 4 ? [4] : [3];
  const cells = Array.from({ length: bars }, (_, b) => (b === bars - 1 ? fin : (b + 1) % 4 === 0 ? cad : [cellA, cellB, cellC][(b % 4) % 3]));
  const L: (LNote & { bar: number })[] = [];
  cells.forEach((c, b) => {
    let x = b * meter;
    for (const d of c) {
      L.push({ beat: x, dur: d, midi: 0, bar: b });
      x += d;
    }
  });
  let cur = pick([64, 67, 72]);
  L.forEach((n, i) => {
    if (!strongBeat(n.beat, meter)) return;
    const last = i === L.length - 1;
    const cands = last ? RANGE.filter((m) => mod12(m) === 0) : ctNotes(t, n.beat);
    n.midi = cur = nearestOf(cands, cur, r, last ? 7 : 5);
  });
  const lastN = L[L.length - 1];
  for (let i = 0; i < L.length; i++) {
    if (L[i].midi) continue;
    let j = i;
    while (j < L.length && !L[j].midi) j++;
    const from = L[i - 1]?.midi ?? 64;
    const to = L[j]?.midi ?? from;
    const k = j - i;
    let a = sIdx(from);
    const z = sIdx(to);
    for (let q = 0; q < k; q++) {
      const left = k - q;
      const d = z - a;
      let nxt: number;
      if (Math.abs(d) === left + 1) nxt = a + Math.sign(d);
      else if (d === 0) nxt = a + pick([-1, 1]);
      else if (Math.abs(d) <= left) nxt = (left - Math.abs(d)) % 2 === 1 ? a - Math.sign(d) : a + Math.sign(d);
      else {
        const lo = Math.min(SCALE_NOTES[a], to);
        const hi = Math.max(SCALE_NOTES[a], to);
        const c = ctNotes(t, L[i + q].beat).filter((m) => m >= lo && m <= hi);
        nxt = c.length ? sIdx(pick(c)) : a;
      }
      nxt = Math.max(0, Math.min(SCALE_NOTES.length - 1, nxt));
      L[i + q].midi = SCALE_NOTES[nxt];
      a = nxt;
    }
    i = j - 1;
  }
  if (L.length > 1) {
    const pen = L[L.length - 2];
    const pp = L[L.length - 3];
    pen.midi = lastN.midi + (pp && pp.midi < lastN.midi ? -1 : 2);
  }
  if (o.slip) L.forEach((n, i) => { if (i < L.length - 1 && r() < o.slip!) n.midi = SCALE_NOTES[Math.max(0, Math.min(SCALE_NOTES.length - 1, sIdx(n.midi) + pick([-2, -1, 1, 2])))] ?? n.midi; });
  return L.map(({ beat, dur, midi }) => ({ beat, dur, midi }));
}
/** A memoriser: an earlier clean take with every k-th note changed to another chord tone of its chord. */
export function memoriser(t: Take, ref: readonly LNote[], k: number, r: () => number): LNote[] {
  const pick = picker(r);
  return ref.map((n, i) => (i % k === k - 1 && i < ref.length - 1 ? { ...n, midi: pick(ctNotes(t, n.beat).filter((m) => m !== n.midi)) } : { ...n }));
}
export const isCt = isCT;
