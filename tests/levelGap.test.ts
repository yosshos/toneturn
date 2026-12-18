// The level-gap term (owner 2026-12-17 late; SPEC-PRESENTATION-MODES "Owner decisions 2026-12-17 (late)" item 2,
// SPEC-WORKOUT-SUBAREA last section): one term in the variation engine (variation/rank.ts), read by every pick of an area or
// a sub-area — the variation selector (rankAxes `gap`), the key session's and list runs' slots (select.ts pickSet), the
// daily workout's area minutes (dailyAllocation.ts allocate) and the promotion round's order (roundPlan.ts). The target
// profile is even; the term is capped at about a third of a session; an even profile adds nothing.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GAP_CAP, GAP_PER_LEVEL, gapCarriers, gapShares, gapSlots, levelGaps, rankAxes } from '../src/engine/variation/rank';
import { nextVisit, pickBudget, pickSet, type BudgetCand, type SelectCand, type VisitCand } from '../src/engine/drills/select';
import { gapVisitOpen } from '../src/engine/variation/rank';
import { allocate, areaGapShares, axesOf, type AllocInput } from '../src/engine/dailyAllocation';
import { subGapShares, subGatesFrom } from '../src/engine/practice/subGate';
import { axisGaps } from '../src/engine/drills/variationAxes';

const sum = (r: Record<string, number>) => Object.values(r).reduce((a, x) => a + x, 0);
const piano = axesOf('keys', ['jazz']).filter((a) => !a.dose);
const allocOf = (tiers: Record<string, number | null>, T = 60) => {
  const gap = areaGapShares(axesOf('keys', ['jazz']), tiers);
  const inp: AllocInput = { T, axes: piano.map((a) => ({ id: a.id, share: a.share, floor: a.floor, coverable: true, gap: gap[a.id] ?? 0 })), weeklyCount: 7, sessionsLeft: 7, reviewsDue: 0, concept: false, doses: { time: false, touch: false, reserved: false } };
  return allocate(inp);
};
const mins = (a: ReturnType<typeof allocate>, id: string) => a.segments.find((s) => s.axis === id)?.minutes ?? 0;
const even = (L: number): Record<string, number> => Object.fromEntries(axesOf('keys', ['jazz']).map((a) => [a.id, L]));

describe('the pure term', () => {
  it('an even profile adds nothing (areas and sub-areas)', () => {
    expect(Object.values(levelGaps([{ id: 'a', level: 3 }, { id: 'b', level: 3 }, { id: 'c', level: 3 }])).every((x) => x === 0)).toBe(true);
    expect(sum(gapShares([{ id: 'a', level: 5 }, { id: 'b', level: 5 }]))).toBe(0);
    const g = subGatesFrom({ subLevel: () => 4, areaLevel: () => 4 });
    expect(subGapShares(g)).toEqual({});
  });
  it('the gap is read against the OTHER areas, weighted; an unmeasured unit has none and weighs nothing', () => {
    const g = levelGaps([{ id: 'harmony', level: 6, weight: 2 }, { id: 'reading', level: 1, weight: 1 }, { id: 'technique', level: 3, weight: 1 }, { id: 'byear', level: null }]);
    // reading against (2·6 + 3) / 3 = 5 → 4 levels
    expect(g.reading).toBeCloseTo(4);
    expect(g.harmony).toBe(0);
    expect(g.byear).toBe(0);
    // a sub-area is read against the other AREAS only (its own area's sub-areas are not its reference)
    const s = levelGaps([{ id: 'build', level: 2, group: 'harmony' }, { id: 'connect', level: 6, group: 'harmony' }, { id: 'scales', level: 2, group: 'technique' }]);
    expect(s.build).toBe(0);
    expect(s.scales).toBeCloseTo(2);
  });
  it('GAP_PER_LEVEL a level; the cap holds: all shares together never pass a third of a session', () => {
    expect(gapShares([{ id: 'a', level: 4 }, { id: 'b', level: 3 }]).b).toBeCloseTo(GAP_PER_LEVEL);
    for (const spread of [[8, 0], [8, 0, 0, 0], [8, 8, 8, 0, 1, 2], [8, 7, 6, 5, 4, 3, 2, 1, 0]]) {
      const sh = gapShares(spread.map((level, i) => ({ id: `u${i}`, level })));
      expect(sum(sh)).toBeLessThanOrEqual(GAP_CAP + 1e-9);
      expect(Object.values(sh).every((x) => x >= 0)).toBe(true);
    }
  });
  it('the cap on a slot pick: at most a third of the slots carry the term, one per sub-area', () => {
    expect([1, 2, 3, 4, 6].map(gapSlots)).toEqual([1, 1, 1, 1, 2]);
    const cs = [{ id: 'a', levelGap: 0.3, group: 'reading' }, { id: 'b', levelGap: 0.2, group: 'reading' }, { id: 'c', levelGap: 0.1, group: 'melodic' }, { id: 'd' }];
    expect([...gapCarriers(cs, 3)]).toEqual(['a']);
    expect([...gapCarriers(cs, 6)]).toEqual(['a', 'c']);
  });
});

describe('the daily workout: the area minutes', () => {
  it('a weak reader with a high Harmony level gets more Reading', () => {
    const base = allocOf(even(5));
    const weak = allocOf({ ...even(5), reading: 1 });
    expect(mins(weak, 'reading')).toBeGreaterThan(mins(base, 'reading'));
  });
  it('a strong player weak at ear gets more Ear (By ear)', () => {
    const base = allocOf(even(6));
    const weak = allocOf({ ...even(6), byear: 2 });
    expect(mins(weak, 'byear')).toBeGreaterThan(mins(base, 'byear'));
  });
  it('an even profile adds nothing: the plan is the same at every even level', () => {
    expect(allocOf(even(2)).segments).toEqual(allocOf(even(7)).segments);
  });
  it('the cap holds: the gap minutes stay within a third of the session, however far behind', () => {
    for (const T of [20, 30, 45, 60, 90, 120]) {
      const base = allocOf(even(8), T);
      const lag = allocOf({ ...even(8), reading: 0, byear: 0, improv: 0 }, T);
      const gained = ['reading', 'byear', 'improv'].reduce((a, id) => a + Math.max(0, mins(lag, id) - mins(base, id)), 0);
      expect(gained, `T ${T}`).toBeLessThanOrEqual(Math.floor(T * GAP_CAP));
      expect(gained, `T ${T}`).toBeGreaterThan(0);
    }
  });
});

describe('the key session and list runs: the slots (select.ts pickSet)', () => {
  const cand = (id: string, group: string, gap: number, levelGap?: number): SelectCand => ({ id, order: Number(id.slice(1)), gap, last: '2026-12-10', week: 1, ready: true, group, ...(levelGap ? { levelGap } : {}) });
  const today = '2026-12-17';
  it('a lagging sub-area wins a slot it would not have had', () => {
    const cs = [cand('c1', 'connect', 0.6), cand('c2', 'scales', 0.6), cand('c3', 'comping', 0.6), cand('c4', 'reading', 0.3)];
    expect(pickSet(cs, 3, today).set).not.toContain('c4');
    const lagging = cs.map((c) => (c.id === 'c4' ? { ...c, levelGap: 0.3 } : c));
    expect(pickSet(lagging, 3, today).set).toContain('c4');
  });
  it('the cap: only a third of the slots move for the gap; an even profile leaves the set as it was', () => {
    // (without the cap both lagging sub-areas would beat the three: 0.045 + 1.2 × ~0.2 > 0.45 × 0.5)
    const cs = [cand('c1', 'connect', 0.5), cand('c2', 'scales', 0.5), cand('c3', 'comping', 0.5), cand('c4', 'reading', 0.1, 0.2), cand('c5', 'melodic', 0.1, 0.19)];
    const set = pickSet(cs, 3, today).set;
    expect(set.filter((id) => id === 'c4' || id === 'c5').length).toBe(1);
    const flat = cs.map(({ levelGap: _l, ...c }) => c);
    expect(pickSet(flat, 3, today)).toEqual(pickSet(flat.map((c) => ({ ...c, levelGap: 0 })), 3, today));
  });
});

describe('the variation selector (rankAxes)', () => {
  it('the axis of a lagging sub-area comes first; no gap: the order of before', () => {
    const ev = { use: { a: 2, b: 2 }, weak: { a: 0.6, b: 0.6 } };
    expect(rankAxes(['a', 'b'], ev, { axisOf: (x) => x })[0].c).toBe('a');
    expect(rankAxes(['a', 'b'], { ...ev, gap: { b: 0.1 } }, { axisOf: (x) => x })[0].c).toBe('b');
  });
  it('axisGaps maps each axis to the share of the sub-area it credits', () => {
    const g = axisGaps({ dynamics: 0.2, build: 0.1, vocabulary: 0.05 }, [{ axis: 'dyn', value: 'p' } as never], [{ kind: 'split', lh: 2 }], 'build', true);
    expect(g['hand-split']).toBeCloseTo(0.1);
    expect(g.licks).toBeCloseTo(0.05);
  });
});

describe('one term, no second layer', () => {
  it('the daily workout, the round planner and the key session read the term from rank.ts; the old lag is gone', () => {
    const da = readFileSync(new URL('../src/engine/dailyAllocation.ts', import.meta.url), 'utf8');
    const rp = readFileSync(new URL('../src/engine/roundPlan.ts', import.meta.url), 'utf8');
    expect(da).not.toMatch(/export function lagOf|edge share:/);
    expect(da).toMatch(/from '\.\/variation\/rank'/);
    expect(rp).toMatch(/levelGaps/);
    expect(rp).not.toMatch(/lagOf/);
  });
});

describe('the level-gap term in the minutes budget and the next-visit choice (select.ts pickBudget, nextVisit)', () => {
  const D = '2026-12-17';
  const b = (id: string, group: string, levelGap?: number, minutes = 5): BudgetCand => ({ id, group, order: 0, gap: 0.5, last: '2026-12-15', week: 1, ready: true, minutes, ...(levelGap ? { levelGap, gapGroup: group } : {}) });
  it('a lagging sub-area enters the block; an even profile leaves the pick as it was', () => {
    const base = [b('h1', 'connect'), b('h2', 'build'), b('h3', 'comping'), b('r1', 'reading')].map((c, i) => ({ ...c, order: i }));
    const even = pickBudget(base, 15, D);
    expect(even).not.toContain('r1');
    const lag = pickBudget(base.map((c) => (c.id === 'r1' ? { ...c, levelGap: 0.3, gapGroup: 'reading' } : c)), 15, D);
    expect(lag).toContain('r1');
    expect(pickBudget(base.map((c) => ({ ...c })), 15, D)).toEqual(even);
  });
  it('the cap: the carriers\' minutes stay within a third of the budget (the first always)', () => {
    const cs = [0, 1, 2, 3, 4, 5].map((i) => ({ ...b(`c${i}`, `g${i}`, i >= 3 ? 0.3 : undefined), order: i }));
    const got = pickBudget(cs, 15, D);
    // 15 minutes: room for one 5-minute carrier; the other two lagging ones stay behind the plain need
    expect(got.filter((id) => ['c3', 'c4', 'c5'].includes(id)).length).toBe(1);
    expect(gapCarriers(cs, 0, { size: (c) => c.minutes, budget: 30 }).size).toBe(2);
  });
  it('next visit: the lagging candidate leads while the carried visits stay within a third', () => {
    const v = (id: string, levelGap?: number, order = 0): VisitCand => ({ id, order, gap: 0.5, last: '2026-12-15', week: 1, ready: true, since: 5, ...(levelGap ? { levelGap } : {}) });
    const cs = [v('a', undefined, 0), v('b', undefined, 1), v('lag', 0.3, 2)];
    expect(nextVisit(cs, '', D)).toBe('a');
    expect(nextVisit(cs, '', D, undefined, { visits: 0, carried: 0 })).toBe('lag');
    expect(nextVisit(cs, '', D, undefined, { visits: 2, carried: 1 })).toBe('a');
    expect(gapVisitOpen({ visits: 5, carried: 1 })).toBe(true);
    expect(gapVisitOpen({ visits: 5, carried: 2 })).toBe(false);
    // an even profile: no candidate carries a gap, the order is the plain need's
    expect(nextVisit([v('a'), v('b', undefined, 1)], '', D, undefined, { visits: 0, carried: 0 })).toBe('a');
  });
});
