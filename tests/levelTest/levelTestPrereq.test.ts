// SPEC-CONTENT-PREREQ B.1 and the result's capped mark (coordinator 2026-12-22): a partial test asks a prerequisite unit
// first only through an edge into a step its probes can reach (an anchor family's); that prerequisite's result names the
// unit it was bounded for (never an empty "capped by …").

import { describe, expect, it } from 'vitest';
import { nextProbe, openLevelTest, recordTake, resultsOf, type TestCtx, type TestState } from '../../src/engine/levelTest/run';
import type { Outcome, StepEdge } from '../../src/engine/levelTest/types';
import { fakeCatalogue, fakeUnit } from './fakeCatalogue';
import { ctxOf } from './simHarness';

function drive(st0: TestState, ctx: TestCtx, take: (unit: string, level: number) => Outcome): TestState {
  let st = st0;
  for (let g = 0; g < 200; g++) {
    const nx = nextProbe(st, ctx);
    st = nx.state;
    if (nx.kind === 'done') break;
    if (nx.kind === 'sitting-end') { st = { ...st, sitting: { n: st.sitting.n + 1, usedSec: 0, ended: false } }; continue; }
    st = recordTake(st, ctx, take(nx.probe.unit, nx.probe.level));
  }
  return st;
}

describe('a prerequisite asked first in a partial test', () => {
  it('is bounded for its dependent, and its result names that dependent (pre + with)', () => {
    const { units, edges } = fakeCatalogue();
    const ctx = ctxOf(units, edges, { selfLevel: 3 });
    const st0 = openLevelTest({ kind: 'area', areas: ['comp'] }, ctx, { seed: 's', catalogue: 'c' });
    expect(st0.queue).toEqual(['chords', 'comping']);
    const r = resultsOf(drive(st0, ctx, () => 'clean'));
    expect(r.chords).toMatchObject({ capped: true, pre: true, with: ['comping'] });
  });
  it('an edge into a family the unit never probes asks no prerequisite', () => {
    // comping probes only its a-family: the edges into comping-b ask nothing of chords
    const { units } = fakeCatalogue();
    const us = units.map((u) => (u.key === 'comping' ? fakeUnit('comping', 'comp', 4, { anchors: [{ id: 'a1', families: ['comping-a'] }] }) : u));
    const intoB: StepEdge[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((L) => ({ to: `comping-b-${L}`, from: [`chords-b-${L}`] }));
    const ctx = ctxOf(us, intoB);
    expect(openLevelTest({ kind: 'area', areas: ['comp'] }, ctx, { seed: 's', catalogue: 'c' }).queue).toEqual(['comping']);
    const intoA: StepEdge[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((L) => ({ to: `comping-a-${L}`, from: [`chords-a-${L}`] }));
    expect(openLevelTest({ kind: 'area', areas: ['comp'] }, ctxOf(us, intoA), { seed: 's', catalogue: 'c' }).queue).toEqual(['chords', 'comping']);
  });
});
