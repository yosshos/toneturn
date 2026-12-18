// SPEC-PRESENTATION-MODES §7: the keyboard diagram's timeline on a static instrument. One pure function turns a drill's
// notes into steps (onset groups: a chord = one step, a line = one step per note group), the marks of a moment (play now,
// next, keep = a common tone of now and next, sounding during the demonstration) and the item's shape for the mode rule
// (presentationMode.ts diagrammable / strongestMode). Instrument-free: the view maps pitch to place.

import type { Drill } from './types';
import { chartSpans } from './symbolsView';

export interface DiagramNote {
  m: number;
  hand: 'L' | 'R';
  finger?: number;
}
export interface DiagramStep {
  /** The step's onset in beats and its length (to the next onset, or the last note's end). */
  beat: number;
  beats: number;
  notes: DiagramNote[];
  /** The chart's chord over this step, when the drill has a chart. */
  label?: string;
}

const EPS = 1e-6;

/** The drill's notes as steps, in time order. */
export function diagramSteps(d: Pick<Drill, 'notes'> & Partial<Pick<Drill, 'chart' | 'meter'>>): DiagramStep[] {
  const by = new Map<number, DiagramNote[]>();
  const ends = new Map<number, number>();
  for (const n of d.notes) {
    const k = Math.round(n.beat * 1e3);
    const row = by.get(k) ?? [];
    if (!row.some((x) => x.m === n.pitch)) row.push({ m: n.pitch, hand: n.hand === 'L' ? 'L' : 'R', ...(n.finger ? { finger: n.finger } : {}) });
    by.set(k, row);
    ends.set(k, Math.max(ends.get(k) ?? 0, n.beat + (n.dur ?? 1)));
  }
  const keys = [...by.keys()].sort((a, b) => a - b);
  const spans = d.chart?.length ? chartSpans(d as Drill) : [];
  return keys.map((k, i) => {
    const beat = k / 1e3;
    const next = keys[i + 1];
    const beats = next !== undefined ? next / 1e3 - beat : Math.max(EPS, (ends.get(k) ?? beat + 1) - beat);
    const sp = spans.find((s) => beat >= s.start - EPS && beat < s.end - EPS);
    return { beat, beats, notes: by.get(k)!.sort((a, b) => a.m - b.m), ...(sp && sp.sym !== '%' ? { label: sp.sym } : {}) };
  });
}

/** The step sounding / to be played at `beat` (the last step whose onset has come; before the first: -1). */
export function stepAt(steps: readonly DiagramStep[], beat: number): number {
  let at = -1;
  for (let i = 0; i < steps.length; i++) if (steps[i].beat <= beat + 0.05) at = i;
  return at;
}

export type MarkKind = 'now' | 'next' | 'keep' | 'sound' | 'wrong';
export interface DiagramMark {
  m: number;
  kind: MarkKind;
  hand: 'L' | 'R';
  finger?: number;
}

/**
 * The marks of step `i` (mockup choice 4): the current step solid (finger in the dot until the pattern is clean, mockup
 * question 3), the next ghosted, a key in both = keep. `sound`: the demonstration (what sounds now). A line (one-note
 * steps) ghosts the next LINE_AHEAD notes.
 */
export const LINE_AHEAD = 2;
export function marksAt(steps: readonly DiagramStep[], i: number, o: { next?: boolean; sound?: boolean; fingers?: boolean } = {}): DiagramMark[] {
  const cur = steps[i];
  if (!cur) return o.next && steps[0] ? steps[0].notes.map((n) => ({ m: n.m, hand: n.hand, kind: 'next' as const })) : [];
  const fing = (n: DiagramNote) => (o.fingers !== false && n.finger ? { finger: n.finger } : {});
  if (o.sound) return cur.notes.map((n) => ({ m: n.m, hand: n.hand, kind: 'sound' as const, ...fing(n) }));
  const line = cur.notes.length === 1;
  const ahead = o.next ? steps.slice(i + 1, i + 1 + (line ? LINE_AHEAD : 1)) : [];
  const nextKeys = new Set(ahead.flatMap((s) => s.notes.map((n) => n.m)));
  const out: DiagramMark[] = cur.notes.map((n) => ({ m: n.m, hand: n.hand, kind: !line && nextKeys.has(n.m) ? 'keep' : 'now', ...fing(n) }));
  const seen = new Set(cur.notes.map((n) => n.m));
  for (const s of ahead)
    for (const n of s.notes)
      if (!seen.has(n.m)) {
        seen.add(n.m);
        out.push({ m: n.m, hand: n.hand, kind: 'next' });
      }
  return out;
}

const BLACK = [1, 3, 6, 8, 10];
export const isBlackKey = (m: number) => BLACK.includes(((m % 12) + 12) % 12);

/** §7.3: the keyboard's range, the item's span rounded out to whole octaves (C to B). */
export function diagramRange(steps: readonly DiagramStep[]): [number, number] {
  const ps = steps.flatMap((s) => s.notes.map((n) => n.m));
  if (!ps.length) return [48, 71];
  const lo = Math.floor(Math.min(...ps) / 12) * 12;
  const hi = Math.floor(Math.max(...ps) / 12) * 12 + 11;
  return [lo, Math.max(hi, lo + 23)];
}

/** The item's shape for the mode rule: steps, octaves shown and note groups a second at `bpm` (null: untimed). */
export function drillShape(d: Pick<Drill, 'notes'> & Partial<Pick<Drill, 'untimed' | 'chart' | 'meter'>>, bpm: number | null): { notes: number; octaves: number; nps: number | null } {
  const steps = diagramSteps(d);
  const [lo, hi] = diagramRange(steps);
  const total = steps.length ? steps[steps.length - 1].beat + steps[steps.length - 1].beats - steps[0].beat : 0;
  // the densest stretch: the shortest gap between onsets sets the speed to follow (a run of sixteenths at ♩80 = 5.3/s)
  const gaps = steps.slice(1).map((s, i) => s.beat - steps[i].beat).filter((g) => g > EPS);
  const minGap = gaps.length ? Math.min(...gaps) : total || 1;
  const nps = d.untimed || !bpm ? null : bpm / 60 / minGap;
  return { notes: steps.length, octaves: Math.round((hi - lo + 1) / 12), nps };
}
