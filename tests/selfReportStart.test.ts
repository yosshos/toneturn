// Owner 2026-12-23: a keys learner who answers "I play well" and skips the level test must not start Technique at Level 0
// (the first steps: minor triads, one octave). The self-report is a PRIOR start (engine/selfPrior.ts): the same hollow
// placement a level test or a teacher gives — where practice enters, never a level reached, never a pass, stored nowhere.
import { afterEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { courseView } from '../src/engine/progressView';
import { selfPriorsOf } from '../src/engine/selfPrior';
import { SELF_REPORT_WELL_TIER } from '../src/engine/testPlacement';
import { axisReaders } from '../src/storage/axisRows';
import { progressStores, registerProgressStores, sourcesOf } from '../src/ui/courseProgress';
import type { CourseStartMap } from '../src/engine/courseStart';

const cs = (report: 'new' | 'bit' | 'well'): CourseStartMap => ({ keys: { report } }) as unknown as CourseStartMap;
const techniqueOf = (prior: Record<string, number>) => {
  registerProgressStores({ axis: axisReaders(undefined), selfPrior: prior });
  return courseView('keys', sourcesOf({ drillItems: {}, vocal: undefined })).areas.find((a) => a.def.id === 'technique')!;
};
afterEach(() => registerProgressStores({ axis: null, selfPrior: undefined }));

describe('the "I play well" start without a level test', () => {
  it('only "well", on a course with no level test, gives a prior start (the level test uses the same tier)', () => {
    const never = () => false;
    expect(selfPriorsOf(cs('well'), never)).toEqual({ keys: SELF_REPORT_WELL_TIER });
    expect(selfPriorsOf(cs('bit'), never)).toEqual({});
    expect(selfPriorsOf(cs('new'), never)).toEqual({});
    expect(selfPriorsOf(undefined, never)).toEqual({});
    // after the test the placement is the test's, not the self-report's
    expect(selfPriorsOf(cs('well'), () => true)).toEqual({});
  });

  it('Technique starts at the prior: a hollow placement, no level earned, nothing passed', () => {
    const before = techniqueOf({});
    expect(before.placed).toBeNull();
    const area = techniqueOf(selfPriorsOf(cs('well'), () => false));
    expect(area.placed).toBe(SELF_REPORT_WELL_TIER);
    expect(area.level).toBeNull();
    expect(area.status).toBe('not-started');
    expect(area.passed).toBe(0);
    expect(area.persist?.passes ?? []).toEqual([]);
  });

  it('"new" and "bit" stay as they were', () => {
    for (const r of ['new', 'bit'] as const) {
      const area = techniqueOf(selfPriorsOf(cs(r), () => false));
      expect(area.placed).toBeNull();
    }
  });

  it('a stored placement of the area is never replaced by the prior', () => {
    const rows = { 'ax:keys:store': { kind: 'store', placedTier: { technique: { t: 5, src: 'test', at: '2026-12-01T10:00:00Z' } } } } as never;
    registerProgressStores({ axis: axisReaders(rows), selfPrior: { keys: SELF_REPORT_WELL_TIER } });
    const area = courseView('keys', sourcesOf({ drillItems: {}, vocal: undefined })).areas.find((a) => a.def.id === 'technique')!;
    expect(area.placed).toBe(5);
    expect(progressStores().axis?.placedTier('keys', 'technique')).toBe(5);
  });
});
