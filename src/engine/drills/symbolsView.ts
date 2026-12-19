// A step played from chord symbols (SPEC-LH-FOUNDATIONS Q3, owner 2026-12-18: mock-from-symbols.html and
// mock-voicing-marks.html approved with their defaults, plus the Extensions switch). Pure: which steps are played from
// the chart, the Show notes default, the chart's chord names with the voicing's extensions, and the per-chord marks —
// every name and verdict from the voicing engine (extendedSymbol, the engine's span marks); nothing judged here.

import { TEACHER_OF } from '../harmonyOrder';
import type { Drill, ItemState, TakeMetrics } from './types';
import { families, levelOfDrill } from './plan';
import { extendedSymbol } from '../voicing';
import { drillCells, type ChartCell, type ChordTab } from './chartCells';
import { chartSpans, fromSymbolsAt, voicingClassOf } from './typeInstruction';

export { TAB_GLYPH, type ChordTab } from './chartCells';
export { chartSpans, voicingClassOf } from './typeInstruction';

/** The step (level id) a drill belongs to, when it has one. */
export const stepOfDrill = (d: Drill): string | undefined => levelOfDrill(d)?.id;

/**
 * A piano step played from chord symbols: a chart, homed in a Solo or Comping sub-area, every onset a voicing (two
 * notes or more: no written melody, no bass line, no improvised hand), and not a part item (LH-FOUNDATIONS S1–S7, S11
 * are written parts).
 */
const FROM = new WeakMap<Drill, boolean>();
export function isFromSymbols(d: Drill): boolean {
  let v = FROM.get(d);
  if (v === undefined) FROM.set(d, (v = fromSymbols(d)));
  return v;
}
const fromSymbols = (d: Drill): boolean => fromSymbolsAt(d, stepOfDrill(d));

/** A free role today: graded by the voicing engine's free-role verdicts (free comping, soloPiano freeCompCheck). */
export const isFreeRole = (d: Drill): boolean => !!d.goal.freeComp;

// ───────────────────────────── the Show notes default ─────────────────────────────

/**
 * The written Harmony steps of each voicing class (LH-FOUNDATIONS §4.1 / §4.3, the "1 H-written" column): the step whose
 * clean take turns the notes off by default. The class's teaching step comes first, from the one teaching map
 * (SPEC-HARMONY-ORDER HARMONY_TEACHES, §18 R6); the other written steps of the class follow.
 */
const ALSO_WRITTEN: Readonly<Record<string, readonly string[]>> = {
  shell: ['voicings-3', 'k-sharm-66'],
  rootless: ['voicings-4'],
  'six-nine': ['k-sharm-67'],
  drop2: ['k-sharm-15'],
  'two-hand': ['k-sharm-61'],
  tenth: [],
  'filled-octave': [],
  locked: [],
};
export const HARMONY_STEPS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.entries(ALSO_WRITTEN).map(([c, xs]) => [c, [...new Set([TEACHER_OF[`voicing:${c}`], ...xs].filter((x): x is string => !!x))]]),
);


let LEVEL_SPECS: Map<string, { family: string; kind?: string; option?: number }[]> | null = null;
const specsOfStep = (id: string) => (LEVEL_SPECS ??= new Map(families('piano').flatMap((f) => f.levels.map((l) => [l.id, l.specs.map((s) => ({ family: s.family, kind: s.kind, option: s.option }))] as const)))).get(id);

/** Has any item of a step a clean take (its spec templates by family, kind and option, in any key)? */
export function stepClean(step: string, items: Readonly<Record<string, ItemState>>): boolean {
  const specs = specsOfStep(step);
  if (!specs?.length) return false;
  return Object.values(items).some((it) => {
    if (!(it.cleanBpm > 0)) return false;
    const [fam, kind, , , ...rest] = it.itemId.split(':');
    return specs.some((s) => s.family === fam && (s.kind === undefined || s.kind === kind) && (s.option === undefined || rest.includes(`op${s.option}`)));
  });
}

/**
 * The Show notes default (mockup choice 1): off once the step's voicing type has a clean written Harmony step, on before.
 * Only a free-role step starts with the notes off: a written role still grades the exact notes, so they stay shown until
 * the step itself is graded as free (listed in the build report).
 */
export function showNotesDefault(d: Drill, items: Readonly<Record<string, ItemState>>): boolean {
  if (!isFreeRole(d)) return true;
  const cls = voicingClassOf(d);
  if (!cls) return true;
  return !(HARMONY_STEPS[cls] ?? []).some((s) => stepClean(s, items));
}

// ───────────────────────────── the chart: names and marks ─────────────────────────────

/** The take's free-role marks (goal.freeComp): span index → the chart chord it falls on. */
function freeSpanToChart(d: Drill, spans: ReturnType<typeof chartSpans>): (number | undefined)[] {
  return (d.goal.freeComp?.chords ?? []).map((c) => {
    const i = spans.findIndex((s) => c.beat >= s.start - 1e-6 && c.beat < s.end - 1e-6);
    return i >= 0 ? i : undefined;
  });
}

/**
 * The chart's cells for a step from chord symbols: with `ext` each chord named with the extensions of the voicing asked
 * or played (written items: the written voicing; a free take after it: what was played; before it: the model of the
 * step's voicing type), and after a take one tab per chord (written: ✓ / ✕; free: the engine's class).
 */
export function symbolCells(d: Drill, result: Pick<TakeMetrics, 'perNote' | 'extras' | 'vx'> | null | undefined, ext: boolean): ChartCell[] {
  const cells = drillCells(d, null);
  const spans = chartSpans(d);
  const free = isFreeRole(d) && !!result?.vx;
  const toChart = free ? freeSpanToChart(d, spans) : [];
  const names: string[] = spans.map((s, i) => {
    if (!ext || !s.chord) return s.sym;
    const next = spans.slice(i + 1).find((x) => x.chord)?.chord ?? undefined;
    const ps = free
      ? result!.vx!.hits.filter((h) => toChart[h.span] === i).flatMap((h) => h.notes.filter((n) => n.mark !== 'bad').map((n) => n.pitch))
      : d.notes.filter((n) => n.beat >= s.start - 1e-6 && n.beat < s.end - 1e-6).map((n) => n.pitch);
    return extendedSymbol(s.sym, s.chord, ps, next ? { next } : {});
  });
  const tabs: (ChordTab | undefined)[] = spans.map(() => undefined);
  if (free)
    result!.vx!.spans.forEach((m, k) => {
      const i = toChart[k];
      if (m && i !== undefined) tabs[i] = m;
    });
  else if (result?.perNote?.length)
    spans.forEach((s, i) => {
      const inSpan = (b: number) => b >= s.start - 1e-6 && b < s.end - 1e-6;
      const ns = result.perNote.filter((r) => inSpan(r.exp.beat));
      if (!ns.length) return;
      tabs[i] = ns.every((r) => r.ok) && !(result.extras ?? []).some((e) => inSpan(e.beat)) ? 'ok' : 'no';
    });
  // Q8 exact level (owner 2026-12-19): the form tagged over each chord (the drill's instruction, read in generate())
  const forms = d.instruction?.mode === 'exact' ? (d.instruction.forms ?? []) : [];
  const formOf = (s: (typeof spans)[number]) => forms.find((f) => f.beat >= s.start - 1e-6 && f.beat < s.end - 1e-6)?.form ?? null;
  return cells.map((c, bar) => {
    const mine = spans.map((s, i) => ({ s, i })).filter(({ s }) => s.bar === bar);
    if (!mine.length) return c;
    const shown = mine.map(({ i }) => names[i]);
    const marks = mine.map(({ i }) => tabs[i] ?? null);
    const fs = mine.map(({ s }) => formOf(s));
    return { ...c, chord: shown.join(' '), ...(marks.some(Boolean) ? { marks } : {}), ...(fs.some(Boolean) ? { forms: fs } : {}) };
  });
}
