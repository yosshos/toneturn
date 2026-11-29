import { describe, expect, it } from 'vitest';
import { emptyProgress, type Progress } from '../src/storage/progress';
import { rebuildProgress } from '../src/storage/sync';

// A sync rebuilds progress from the server's results. Data that exists only on this device must survive it
// (REVIEW-TEACHER-VIEW round 6, minor 15: the singer's vocal progress was dropped on every sync).
describe('rebuildProgress keeps device-only data', () => {
  it('keeps vocal bests, passed levels, takes and the range map', () => {
    const local: Progress = {
      ...emptyProgress(),
      vocal: { best: { 'v-sustain-1': 0.92 }, passed: [1, 2], takes: [], rangeMap: { C4: 0.9 } },
    };
    const out = rebuildProgress([], local);
    expect(out.vocal).toEqual(local.vocal);
  });
  it('without a local copy the rebuild has no vocal data (nothing invented)', () => {
    expect(rebuildProgress([]).vocal).toBeUndefined();
  });
});
