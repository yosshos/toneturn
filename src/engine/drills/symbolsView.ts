// A step played from chord symbols (SPEC-LH-FOUNDATIONS Q3, owner 2026-12-18: mock-from-symbols.html and
// mock-voicing-marks.html approved with their defaults, plus the Extensions switch). Pure: which steps are played from
// the chart, the Show notes default, the chart's chord names with the voicing's extensions, and the per-chord marks —
// every name and verdict from the voicing engine (extendedSymbol, the engine's span marks); nothing judged here.

import type { Drill, ItemState, TakeMetrics } from './types';
import { families, levelOfDrill } from './plan';
import { isGuitarDrill } from './events';
import { STEP_SUB } from '../subAreas';
import { parseChord } from '../charts';
import { classifyVoicing, extendedSymbol, vchord, type VChord, type VType } from '../voicing';
import { drillCells, type ChartCell, type ChordTab } from './chartCells';

export type { ChordTab } from './chartCells';
export const TAB_GLYPH: Readonly<Record<ChordTab, string>> = { ok: '✓', no: '✕', col: '+', avoid: '!', out: '×', miss: '−', clash: '≠' };

/** The Solo and Comping sub-areas whose chart steps are played from chord symbols (LH-FOUNDATIONS §6.1). */
const SYMBOL_SUBS = new Set(['lhharmony', 'comping', 'chordmelody']);

/** The step (level id) a drill belongs to, when it has one. */
export const stepOfDrill = (d: Drill): string | undefined => levelOfDrill(d)?.id;

/**
 * A piano step played from chord symbols: a chart, homed in a Solo or Comping sub-area, every onset a voicing (two
 * notes or more: no written melody, no bass line, no improvised hand), and not a part item (LH-FOUNDATIONS S1–S7, S11
 * are written parts).
 */
export function isFromSymbols(d: Drill): boolean {
  if (isGuitarDrill(d) || !d.chart?.length || d.spec.part || d.freeAbove !== undefined || d.goal.improv || d.goal.free || d.goal.vl) return false;
  const step = stepOfDrill(d);
  if (!step || !SYMBOL_SUBS.has(STEP_SUB[step] ?? '')) return false;
  const at = new Map<number, number>();
  for (const n of d.notes) at.set(Math.round(n.beat * 1e3), (at.get(Math.round(n.beat * 1e3)) ?? 0) + 1);
  return at.size > 0 && [...at.values()].every((k) => k >= 2);
}

/** A free role today: graded by the voicing engine's free-role verdicts (free comping, soloPiano freeCompCheck). */
export const isFreeRole = (d: Drill): boolean => !!d.goal.freeComp;

// ───────────────────────────── the Show notes default ─────────────────────────────

/** The voicing class a step's model plays (the A / B forms merged), from the engine's classifier. */
const CLASS: Partial<Record<VType, string>> = {
  'shell-137': 'shell', 'shell-173': 'shell', 'shell-13': 'shell', 'shell-17': 'shell', 'rootless-A': 'rootless', 'rootless-B': 'rootless',
  'two-hand-A': 'two-hand', 'two-hand-B': 'two-hand', drop2: 'drop2', quartal: 'six-nine', 'six-nine': 'six-nine', tenth: 'tenth',
  'filled-octave': 'filled-octave', locked: 'locked',
};
/**
 * The written Harmony steps of each voicing class (LH-FOUNDATIONS §4.1 / §4.3, the "1 H-written" column): the step whose
 * clean take turns the notes off by default.
 */
export const HARMONY_STEPS: Readonly<Record<string, readonly string[]>> = {
  shell: ['voicings-3', 'k-sharm-66'],
  rootless: ['voicings-18', 'voicings-4'],
  'six-nine': ['k-sharm-67'],
  drop2: ['k-cadlib-42', 'k-sharm-15'],
  'two-hand': ['k-sharm-61', 'voicings-9'],
  tenth: ['k-sharm-65'],
  'filled-octave': ['k-sharm-68'],
  locked: ['k-sharm-69'],
};

/** The chord of a chart symbol (the engine's VChord), or null. */
export function chordOfSym(sym: string): VChord | null {
  const p = parseChord(sym.replace(/♭/g, 'b').replace(/♯/g, '#'));
  return p ? vchord(p.root, p.iv, p.bass) : null;
}

/** The chart's chords with their beats (a bar's chords split it evenly, as the chart draws them). */
export function chartSpans(d: Drill): { bar: number; k: number; sym: string; start: number; end: number; chord: VChord | null }[] {
  const m = d.meter || 4;
  const out: { bar: number; k: number; sym: string; start: number; end: number; chord: VChord | null }[] = [];
  (d.chart ?? []).forEach((bar, i) => {
    const toks = (bar ?? '').split(/\s+/).filter(Boolean);
    toks.forEach((sym, k) => out.push({ bar: i, k, sym, start: i * m + (k * m) / toks.length, end: i * m + ((k + 1) * m) / toks.length, chord: sym === '%' ? null : chordOfSym(sym) }));
  });
  return out;
}

/** The voicing class of a step's model: the most common class of its chords. */
export function voicingClassOf(d: Drill): string | undefined {
  const count = new Map<string, number>();
  for (const s of chartSpans(d)) {
    if (!s.chord) continue;
    const ps = d.notes.filter((n) => n.beat >= s.start - 1e-6 && n.beat < s.end - 1e-6);
    const first = ps.length ? ps.filter((n) => Math.abs(n.beat - ps[0].beat) < 1e-6).map((n) => n.pitch) : [];
    const c = first.length >= 2 ? CLASS[classifyVoicing(first, s.chord).type] : undefined;
    if (c) count.set(c, (count.get(c) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
}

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
  return cells.map((c, bar) => {
    const mine = spans.map((s, i) => ({ s, i })).filter(({ s }) => s.bar === bar);
    if (!mine.length) return c;
    const shown = mine.map(({ i }) => names[i]);
    const marks = mine.map(({ i }) => tabs[i] ?? null);
    return { ...c, chord: shown.join(' '), ...(marks.some(Boolean) ? { marks } : {}) };
  });
}
