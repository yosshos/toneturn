// Owner 2026-12-20 (area-level-min-rule §1): an area's level is the MINIMUM over its required, shown sub-areas — one more
// condition of the one tier test (axisRank.ts TierChecks.subs, wired at progressView.ts subMinChecks). A required sub-area the
// learner never touched counts as unmet; earned ranks (the high-water) never drop.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { courseAreas } from '../src/engine/progressView';
import { PIANO_AXIS } from './pmFixtures';
import { earnedItems } from './frontierLib';

const T0 = Date.UTC(2026, 11, 1, 9);
const ex: AxisExercise[] = ['a', 'b', 'c'].map((id) => ({ id, tier: 2, available: true, keys: 0 }));
const ps: AxisPass[] = ['a', 'b', 'c'].map((id, i) => ({ exerciseId: id, tier: 2, key: null, at: T0 + i }));
const base = { rankHW: null, placedTier: null, courseTop: 8, started: true, exercises: ex, passes: ps, conditions: ['subs' as const] };
const subs = (met: boolean, source = true) => ({ subs: { source: () => source, met: () => met } });

describe('the one tier test: the sub-areas condition', () => {
  it('every required sub-area at t: the area reaches t; one short: it does not, and the bar names the sub-area', () => {
    expect(axisRankStageA({ ...base, tierChecks: subs(true) }).rank).toBe(2);
    const r = axisRankStageA({ ...base, tierChecks: subs(false) });
    expect(r.rank).toBeNull();
    expect(r.bar?.missing).toContain('subarea');
  });
  it('waived where no sub-area asks at t (no source)', () => {
    expect(axisRankStageA({ ...base, tierChecks: subs(false, false) }).rank).toBe(2);
  });
  it('an earned rank never drops: a high-water of 3 stays with a sub-area unmet', () => {
    const r = axisRankStageA({ ...base, rankHW: 3, tierChecks: subs(false) });
    expect(r.rankHW).toBe(3);
    expect(r.shownRank).toBe(3);
  });
});

describe('the area row (Time: Pulse from L0, Subdivision from L2)', () => {
  const time = (items: ReturnType<typeof earnedItems>) => courseAreas('keys', { items, axis: PIANO_AXIS }).find((a) => a.area === 'time')!;
  it('a neglected required sub-area holds the area: Subdivision alone, Pulse never touched, no Time level', () => {
    const r = time(earnedItems('subdivision', 3));
    expect(r.level).toBeNull();
    expect((r as { bar?: { missing: string[] } }).bar?.missing).toContain('subarea');
  });
  it('Pulse alone stops where Subdivision starts to be required: no rise past Level 1', () => {
    const r = time(earnedItems('pulse', 3));
    expect((r as { bar?: { next: number } }).bar?.next ?? 1).toBeLessThanOrEqual(1);
  });
  it('both sub-areas earned: the area asks for Level 2', () => {
    const r = time({ ...earnedItems('pulse', 3), ...earnedItems('subdivision', 3) });
    expect((r as { bar?: { next: number } }).bar?.next).toBe(2);
    expect((r as { bar?: { missing: string[] } }).bar?.missing ?? []).not.toContain('subarea');
  });
});
