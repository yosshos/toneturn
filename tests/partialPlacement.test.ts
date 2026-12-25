// Reviewer 3, 2026-12-25 (item 21): after part 1 of the level test had placed five areas at 4 to 8, Progress said "Level 0, First
// steps, placed by the test". An area not tested yet is not a zero: the screen says how many areas are placed and how many wait.
// Display only: the level's own rule (a strict majority of the counted areas, repertoire among them) is untouched.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { courseView } from '../src/engine/progressView';
import { partialLabel } from '../src/engine/levelLabel';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';

const at = '2026-12-25T10:00:00.000Z';
const view = (levels: Record<string, number>, track: 'jazz' | 'classical' = 'jazz') => {
  const rows = mergeAxisRows({}, axisStoreRow('keys', { placedTier: Object.fromEntries(Object.entries(levels).map(([a, t]) => [a, { t, src: 'test', at }])) } as never)) as never;
  const axis = axisReaders(rows);
  return courseView('keys', { axis, earTrials: axis, earRounds: axis, levelUps: axis, improv: axis, items: {}, track, now: Date.parse(at) } as never);
};
const PART1 = { technique: 8, touch: 0, time: 6, harmony: 4, byear: 8, reading: 6 };

describe('a level test not finished', () => {
  it("the reviewer's part 1: no level, no zero; six areas placed, three still to test", () => {
    const v = view(PART1);
    expect(v.placed).toBeUndefined();
    expect(v.partial).toEqual({ placed: 6, left: 3 });
    expect(partialLabel(v.partial!, 'en')).toBe('6 areas placed, 3 still to test');
    expect(partialLabel(v.partial!, 'he')).toBe('6 תחומים שובצו, עוד 3 לבדיקה');
    expect(partialLabel({ placed: 1, left: 1 }, 'he')).toBe('תחום אחד שובץ, עוד אחד לבדיקה');
    for (const l of ['en', 'he'] as const) expect(partialLabel(v.partial!, l)).not.toMatch(/\b0\b/);
  });
  it('one area tested alone says so too; a finished test shows its level, a finished low one its first steps', () => {
    expect(view({ technique: 5 }).partial).toEqual({ placed: 1, left: 8 });
    const all = (n: number) => Object.fromEntries(['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv', 'byear', 'reading'].map((a) => [a, n]));
    expect(view(all(6))).toMatchObject({ placed: 6 });
    expect(view(all(6)).partial).toBeUndefined();
    expect(view(all(0)).partial).toBeUndefined();
    expect(view(all(0)).placed).toBe(0);
  });
  it('enough areas for a level: the level is said, though some wait', () => {
    const v = view({ technique: 5, touch: 4, time: 5, harmony: 5, byear: 4, reading: 6 });
    expect(v.placed).toBe(4);
    expect(v.partial).toBeUndefined();
  });
});
