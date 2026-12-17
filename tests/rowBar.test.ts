// The topic row's practice bar (src/engine/practice/rowBar.ts, owner 2026-12-17/18; display only, the pass rules are frozen):
// partial credit per step, steps above the learner's current level out of the denominator, a visible minimum once a take
// exists (no discouraging zeros), and the "played, not passed" part with its legend.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { newItem } from '../src/engine/drills/ladder';
import type { ItemState } from '../src/engine/drills/types';
import { familyById, levelDrills, levelProgress, shownFamilies, type LevelProgress } from '../src/engine/drills/plan';
import { BAR_MIN, BAR_MAX, countedSteps, rowBar } from '../src/engine/practice/rowBar';
import { subTree } from '../src/engine/practice/subTree';
import { TopicTree } from '../src/ui/TopicTree';

const P = (passed: number, played = 0, need = 3, n = 12): LevelProgress => ({ need, passed, played, n });
const NONE: LevelProgress = { need: 1, passed: 0, played: 0, n: 0 };
const steps = (n: number, prog: (i: number) => LevelProgress) => Array.from({ length: n }, (_, i) => ({ level: 1 + (i >> 1), prog: prog(i) }));

describe('rowBar', () => {
  it('only the steps up to the learner level are the denominator', () => {
    const s = steps(40, (i) => (i < 4 ? P(3) : NONE)); // levels 1-2 done (4 steps), 40 steps over levels 1-20
    expect(countedSteps(s, 2)).toHaveLength(4);
    expect(rowBar(s, 2).solid).toBeCloseTo(BAR_MAX, 5); // all counted steps done (capped; never a full bar)
    expect(rowBar(s, 8).solid).toBeCloseTo(4 / 16, 5);
    expect(rowBar(s, null).solid).toBeLessThanOrEqual(BAR_MAX); // unknown level: the lowest steps
  });

  it('partial credit: items passed count toward a step, items played-not-passed make the light part', () => {
    const half = rowBar([{ level: 1, prog: P(1) }, { level: 1, prog: NONE }], 1);
    expect(half.solid).toBeCloseTo(1 / 3 / 2, 5);
    const played = rowBar(steps(10, (i) => (i === 0 ? P(0, 6) : NONE)), 5);
    expect(played.solid).toBe(0);
    expect(played.played).toBeGreaterThan(0);
    expect(played.started).toBe(true);
  });

  it('a started row shows a visible minimum; an untouched row stays empty', () => {
    const tiny = rowBar(steps(40, (i) => (i === 0 ? P(0, 1) : NONE)), 8);
    expect(tiny.solid + tiny.played).toBeGreaterThanOrEqual(BAR_MIN - 1e-9);
    const one = rowBar(steps(40, (i) => (i === 0 ? P(1) : NONE)), 8);
    expect(one.solid).toBeGreaterThanOrEqual(BAR_MIN - 1e-9);
    expect(rowBar(steps(40, () => NONE), 8)).toEqual({ solid: 0, played: 0, started: false });
  });

  it('owner-like row (40 steps, level 4, a few steps passed, one played-not-passed) is far above 1 percent', () => {
    const s = steps(40, (i) => (i < 3 ? P(3) : i === 3 ? P(0, 4) : NONE));
    const b = rowBar(s, 4); // counted: levels 1-4 = 8 steps
    expect(b.solid).toBeCloseTo(3 / 8, 5);
    expect(b.played).toBeGreaterThan(0.02);
  });
});

describe('levelProgress on the real catalogue', () => {
  const level = familyById('scales')!.levels[0];
  const ds = levelDrills(level, 'fifths-up');
  const st = (id: string, passed: boolean): ItemState => ({
    ...newItem({ itemId: id, spec: { family: 'scales', key: 0, hands: 'R' }, startBpm: 60 } as never),
    takes: 3,
    cleanBpm: passed ? 400 : 20,
    last: '2026-11-20T18:00:00.000Z',
    passLog: passed ? ['2026-11-20T18:00:00.000Z', '2026-11-20T18:05:00.000Z', '2026-11-21T18:00:00.000Z'].map((at) => ({ at, bpm: 400 })) : [{ at: '2026-11-20T18:00:00.000Z', bpm: 20 }],
  });
  it('passed and played-not-passed items are counted apart', () => {
    const items: Record<string, ItemState> = { [ds[0].itemId]: st(ds[0].itemId, true), [ds[1].itemId]: st(ds[1].itemId, false) };
    const p = levelProgress(level, items, 'fifths-up');
    expect(p.n).toBe(ds.length);
    expect(p.passed).toBe(1);
    expect(p.played).toBe(1);
    expect(levelProgress(level, {}, 'fifths-up')).toMatchObject({ passed: 0, played: 0 });
  });
});

describe('the bar in the tree has its legend', () => {
  it('a row with a played-not-passed part draws the light segment and the legend in both languages', () => {
    const tree = subTree(shownFamilies({ emphasis: 'both', instrument: 'piano' }))!;
    const row = tree.areas.flatMap((a) => a.subs).flatMap((s) => s.exercises)[0];
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(TopicTree, { tree, lang, topic: 'all', items: {}, areaLevel: () => 5, progressOf: (s) => (s === row.steps[0] ? P(0, 4) : undefined), directOf: () => false, openSubs: [], onOpenSub: () => {}, onRow: () => {}, onExtra: () => {} }));
      expect(html).toContain('c2-played');
      expect(html).toMatch(/data-tree-legend="[^"]*played/);
      expect(html).toContain(lang === 'he' ? 'ניגנת, עוד לא עברת' : 'played, not passed yet');
    }
  });
});
