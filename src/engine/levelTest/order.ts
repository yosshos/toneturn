// Hierarchical order (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §2.2): the unit graph derived on read from the hard step
// edges (`unitEdges`), its strongly connected blocks condensed, the queue a topological order with ties (and the inside
// of a block) in registry order; the cap of a dependent unit (`capOf`): a step is a probe candidate only when each of its
// hard prerequisites is proven. Generic: units and edges in, an order out. Pure.

import type { StepEdge, TestUnit } from './types';

/** Step id → unit key (the first unit holding the step; a step of a V sub-area sits in each track's unit: same sub). */
export function stepUnitIndex(units: readonly TestUnit[]): Map<string, TestUnit[]> {
  const m = new Map<string, TestUnit[]>();
  for (const u of units) for (const s of u.steps) {
    const xs = m.get(s.id);
    if (xs) xs.push(u);
    else m.set(s.id, [u]);
  }
  return m;
}

/** Same track or shared: a step of unit A counts for unit B when A is shared or on B's track. */
const sameLane = (a: TestUnit, b: TestUnit): boolean => a.track === null || b.track === null || a.track === b.track;

/** §2.2: unit A → unit B when an edge's target step is in B and EVERY alternative of its `from` is in A (an OR edge
 *  spanning several units orders nothing); edges inside one unit and steps with no unit are ignored. */
export function unitEdges(units: readonly TestUnit[], edges: readonly StepEdge[]): Map<string, Set<string>> {
  const idx = stepUnitIndex(units);
  const out = new Map<string, Set<string>>();
  for (const e of edges) {
    const tos = idx.get(e.to);
    if (!tos || !e.from.length) continue;
    for (const b of tos) {
      let a: TestUnit | null = null;
      let ok = true;
      for (const f of e.from) {
        const us = (idx.get(f) ?? []).filter((x) => sameLane(x, b));
        if (us.length !== 1 || (a && a.key !== us[0].key)) {
          ok = false;
          break;
        }
        a = us[0];
      }
      if (!ok || !a || a.key === b.key) continue;
      if (!out.has(a.key)) out.set(a.key, new Set());
      out.get(a.key)!.add(b.key);
    }
  }
  return out;
}

/** §2.2: the units in topological order of the unit graph (Tarjan's blocks, ties by registry order). */
export function unitOrder(units: readonly TestUnit[], edges: readonly StepEdge[]): TestUnit[] {
  const g = unitEdges(units, edges);
  const byKey = new Map(units.map((u) => [u.key, u]));
  // strongly connected components (Tarjan)
  let index = 0;
  const idx = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const on = new Set<string>();
  const comp = new Map<string, number>();
  const comps: string[][] = [];
  const strong = (v: string): void => {
    idx.set(v, index);
    low.set(v, index);
    index++;
    stack.push(v);
    on.add(v);
    for (const w of g.get(v) ?? []) {
      if (!byKey.has(w)) continue;
      if (!idx.has(w)) {
        strong(w);
        low.set(v, Math.min(low.get(v)!, low.get(w)!));
      } else if (on.has(w)) low.set(v, Math.min(low.get(v)!, idx.get(w)!));
    }
    if (low.get(v) === idx.get(v)) {
      const c: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        on.delete(w);
        comp.set(w, comps.length);
        c.push(w);
      } while (w !== v);
      comps.push(c);
    }
  };
  for (const u of [...units].sort((a, b) => a.order - b.order)) if (!idx.has(u.key)) strong(u.key);
  // the block graph, Kahn's order by the block's first registry order
  const ord = (c: number): number => Math.min(...comps[c].map((k) => byKey.get(k)!.order));
  const indeg = new Map<number, number>(comps.map((_, i) => [i, 0]));
  const next = new Map<number, Set<number>>();
  for (const [a, bs] of g) for (const b of bs) {
    if (!comp.has(a) || !comp.has(b)) continue;
    const ca = comp.get(a)!;
    const cb = comp.get(b)!;
    if (ca === cb) continue;
    if (!next.has(ca)) next.set(ca, new Set());
    if (!next.get(ca)!.has(cb)) {
      next.get(ca)!.add(cb);
      indeg.set(cb, indeg.get(cb)! + 1);
    }
  }
  const ready = [...indeg].filter(([, d]) => d === 0).map(([c]) => c);
  const out: TestUnit[] = [];
  while (ready.length) {
    ready.sort((a, b) => ord(a) - ord(b));
    const c = ready.shift()!;
    out.push(...comps[c].map((k) => byKey.get(k)!).sort((a, b) => a.order - b.order));
    for (const d of next.get(c) ?? []) {
      indeg.set(d, indeg.get(d)! - 1);
      if (indeg.get(d) === 0) ready.push(d);
    }
  }
  return out;
}

/** The prerequisite units of a unit (direct, from the unit graph). */
export function prereqUnits(units: readonly TestUnit[], edges: readonly StepEdge[], key: string): string[] {
  const g = unitEdges(units, edges);
  return [...g].filter(([, bs]) => bs.has(key)).map(([a]) => a);
}

/** §2.2 cap: is a step a probe candidate? Each hard edge into it (from another unit) is met by one alternative: a clean
 *  take of that step, or its unit's proven level at or above the step's level. */
export function candidateOf(units: readonly TestUnit[], edges: readonly StepEdge[], proven: (unitKey: string) => number | null, cleanSteps: ReadonlySet<string>): (u: TestUnit, stepId: string) => boolean {
  const idx = stepUnitIndex(units);
  const into = new Map<string, StepEdge[]>();
  for (const e of edges) {
    const xs = into.get(e.to);
    if (xs) xs.push(e);
    else into.set(e.to, [e]);
  }
  const levelIn = (u: TestUnit, id: string): number | null => u.steps.find((s) => s.id === id)?.level ?? null;
  return (u, stepId) => {
    for (const e of into.get(stepId) ?? []) {
      const alts = e.from.map((f) => ({ f, us: (idx.get(f) ?? []).filter((x) => sameLane(x, u)) }));
      // an edge whose sources are all outside the units (or inside this unit) holds nothing back here
      if (alts.every((x) => !x.us.length || x.us.some((y) => y.key === u.key))) continue;
      const met = alts.some(({ f, us }) => cleanSteps.has(f) || !us.length || us.some((y) => y.key === u.key) || us.some((y) => {
        const p = proven(y.key);
        const lv = levelIn(y, f);
        return p !== null && lv !== null && p >= lv;
      }));
      if (!met) return false;
    }
    return true;
  };
}
