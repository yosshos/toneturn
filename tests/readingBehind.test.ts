// Reviewer 2, 2026-12-24 (item 14): the level test's result said "Sight-reading is behind: Level 5; the other areas reach Level 8" when
// one area was at 8 and five were lower than reading.
import { describe, expect, it } from 'vitest';
import { readingBehind } from '../src/engine/levelTest/result';

describe('"behind" is said only when it is so', () => {
  it('one area at Level 8 and five lower ones: reading at 5 is not behind', () => {
    // his result: Comping 8, Time 6, Solo 6, Technique 3, By ear 2, Harmony 1
    expect(readingBehind(5, [8, 6, 6, 3, 2, 1])).toBeNull();
  });
  it('under most, under all, and level with the rest', () => {
    expect(readingBehind(2, [4, 4, 3, 2])).toBe('most');
    expect(readingBehind(2, [4, 4, 3])).toBe('all');
    expect(readingBehind(3, [3, 3, 3])).toBeNull();
    expect(readingBehind(null, [1, 2])).toBe('all');
    expect(readingBehind(null, [0, 0])).toBeNull();
    expect(readingBehind(4, [])).toBeNull();
  });
});
