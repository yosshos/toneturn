// SPEC-LH-FOUNDATIONS v0.2 §14.3 (coverage) and §12.3 (`Drill.chords`): the chord symbol under every chord group of an
// item, one field for both readers. `Drill.chords` is the item's chord timeline (beat, length, root, intervals). It is
// data, never graded: the graded symbol stays `chordSets[].chord` (the voicing engine's contradiction check), so filling
// the timeline changes no verdict and no pass.
//
// Filled once, in generate(), after the whole pipeline, in this order (the first source that names a group wins):
//   1. the generator's own timeline (`d.chords`, set where the generator holds its chords: roots and qualities);
//   2. the graded symbols the generator already wrote (`chordSets[].chord`);
//   3. the item's chord chart (`d.chart`, the chart engine, the heads, the styles);
//   4. a written block chord that is a complete chord by itself (every tone of one triad, 6th or 7th chord, nothing
//      else): its own name. Only for the written Harmony blocks (all chord tones on the staff); a rootless or shell grip
//      is never complete, so it is never named from its notes (that was the §14.3 R1 misreading).

import type { Drill, ExpNote } from './types';
import { parseChart } from '../charts';
import { spansOfChart } from '../ruleCards';

export type HarmonySpan = { beat: number; beats: number; root: number; iv: number[] };

const mod12 = (n: number): number => ((n % 12) + 12) % 12;

/** Complete chords by intervals, in reading order (a 6th chord before its relative minor 7th: C6, not Am7/C). */
const COMPLETE: number[][] = [
  [0, 4, 7], [0, 3, 7], [0, 3, 6], [0, 4, 8],
  [0, 4, 7, 11], [0, 4, 7, 10], [0, 4, 7, 9], [0, 3, 7, 10], [0, 3, 7, 9], [0, 3, 6, 10], [0, 3, 6, 9], [0, 3, 7, 11], [0, 4, 8, 10], [0, 4, 8, 11],
];
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The name of a complete chord (rule 4): the bass's reading first, then the first in reading order. */
export function completeChordOf(pitches: readonly number[]): { root: number; iv: number[] } | undefined {
  if (pitches.length < 3) return undefined;
  const pcs = [...new Set(pitches.map(mod12))].sort((a, b) => a - b);
  if (pcs.length < 3 || pcs.length > 4) return undefined;
  const bass = mod12(Math.min(...pitches));
  const readings: { root: number; iv: number[]; order: number }[] = [];
  for (const r of pcs) {
    const iv = pcs.map((p) => mod12(p - r)).sort((a, b) => a - b);
    const k = COMPLETE.findIndex((c) => same(c, iv));
    if (k >= 0) readings.push({ root: r, iv, order: k });
  }
  if (!readings.length) return undefined;
  const pick = readings.find((x) => x.root === bass) ?? readings.sort((a, b) => a.order - b.order)[0];
  return { root: pick.root, iv: pick.iv };
}

/** The chart's chord timeline (rule 3). */
export function chartHarmony(d: Pick<Drill, 'chart' | 'meter' | 'beats'>): HarmonySpan[] | undefined {
  if (!d.chart?.length) return undefined;
  try {
    const meter = d.meter || 4;
    const parsed = parseChart(d.chart.join(' | '), meter);
    const spans = spansOfChart(parsed, meter, Math.max(1, Math.ceil(d.beats / meter)));
    return spans.length ? spans.map((x) => ({ beat: x.at, beats: x.beats, root: mod12(x.root), iv: [...x.iv] })) : undefined;
  } catch {
    return undefined;
  }
}

/** The span sounding at a beat. */
export function harmonyAt(h: readonly HarmonySpan[] | undefined, beat: number): HarmonySpan | undefined {
  if (!h) return undefined;
  for (let i = h.length - 1; i >= 0; i--) if (beat >= h[i].beat - 1e-6 && beat < h[i].beat + h[i].beats - 1e-6) return h[i];
  return undefined;
}

/** The chord groups of an item: the notes struck together (two or more), by onset. */
export function chordGroupsOf(d: Pick<Drill, 'notes'>): { beat: number; notes: ExpNote[] }[] {
  const m = new Map<number, ExpNote[]>();
  for (const n of d.notes) {
    const k = Math.round(n.beat * 1e4) / 1e4;
    m.set(k, [...(m.get(k) ?? []), n]);
  }
  return [...m].filter(([, ns]) => ns.length >= 2).sort((a, b) => a[0] - b[0]).map(([beat, notes]) => ({ beat, notes }));
}

/**
 * Rule 4's writers: the Harmony families whose blocks are whole chords on the staff (the cadences, the ladder's triads
 * and 7th chords, the Harris 6th / diminished blocks, the triads and 7th chords of the voicings). A rootless, shell,
 * quartal or comping generator names its chords itself (rule 1) or by its chart (rule 3).
 */
const WHOLE_CHORD_WRITERS = new Set(['cadences', 'k-sixdim', 'harris', 'k-sharm', 'jazz:locked', 'voicings:v-triads', 'voicings:v-sevenths', 'voicings:drop2']);
const wholeChords = (d: Drill): boolean => WHOLE_CHORD_WRITERS.has(d.spec.family) || WHOLE_CHORD_WRITERS.has(`${d.spec.family}:${d.spec.kind}`);

/** Rule 1–4: the item's timeline, every chord group named where a source names it. */
export function withHarmony(d: Drill): Drill {
  const own = d.chords?.length ? d.chords : undefined;
  const chart = chartHarmony(d);
  const groups = chordGroupsOf(d);
  if (!groups.length) return own || !chart ? d : { ...d, chords: chart };
  const setChord = new Map<number, { root: number; iv: number[] }>();
  for (const c of d.goal.chordSets ?? []) if (c.chord) setChord.set(c.chordId, c.chord);
  const spans: HarmonySpan[] = own ? [...own] : [];
  let added = false;
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (harmonyAt(spans, g.beat)) continue;
    const next = groups[i + 1]?.beat ?? Math.max(d.beats, g.beat + Math.max(...g.notes.map((n) => n.dur)));
    const beats = Math.max(1e-3, next - g.beat);
    const id = g.notes.find((n) => n.chordId !== undefined && setChord.has(n.chordId))?.chordId;
    const named = id !== undefined ? setChord.get(id) : (harmonyAt(chart, g.beat) ?? (wholeChords(d) ? completeChordOf(g.notes.map((n) => n.pitch)) : undefined));
    if (!named) continue;
    spans.push({ beat: g.beat, beats, root: mod12(named.root), iv: [...named.iv] });
    added = true;
  }
  if (!added && own) return d;
  if (!spans.length) return d;
  // the chart's spans fill the gaps between groups (a held chord, a rest), so a rung reads the whole timeline
  if (!own && chart) for (const c of chart) if (!spans.some((s) => Math.abs(s.beat - c.beat) < 1e-6)) spans.push(c);
  return { ...d, chords: timeline(spans) };
}
/** One chord at a time: each span ends where the next begins, and the same chord struck again stays one span. */
function timeline(spans: HarmonySpan[]): HarmonySpan[] {
  const s = [...spans].sort((a, b) => a.beat - b.beat);
  const out: HarmonySpan[] = [];
  s.forEach((c, i) => {
    const end = Math.min(c.beat + c.beats, s[i + 1]?.beat ?? Infinity);
    if (end - c.beat < 1e-6) return;
    const last = out[out.length - 1];
    const same = last && last.root === c.root && last.iv.length === c.iv.length && last.iv.every((x, k) => x === c.iv[k]);
    if (same && Math.abs(last.beat + last.beats - c.beat) < 1e-6) last.beats = end - last.beat;
    else out.push({ ...c, iv: [...c.iv], beats: end - c.beat });
  });
  return out;
}

/** The share of an item's chord groups that carry a symbol (LF8's coverage measure). */
export function harmonyCoverage(d: Drill): { named: number; groups: number } {
  const groups = chordGroupsOf(d);
  return { named: groups.filter((g) => harmonyAt(d.chords, g.beat)).length, groups: groups.length };
}

/** A chord symbol in the generator's own terms (rule 1): a root and intervals from it. */
export const span = (beat: number, beats: number, root: number, iv: readonly number[]): HarmonySpan => ({ beat, beats, root: mod12(root), iv: [...iv] });
