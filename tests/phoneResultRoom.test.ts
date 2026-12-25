// The level test's result on a phone (390 px, Hebrew, 2026-12-25): two systems were drawn where the row under them (Clear marks, the
// marks' legend) had no room left, and the strip lay over the button. The rows under the music are measured where they stand.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { underMusic } from '../src/ui/TakeStaff';

describe('two systems are kept while a take plays, not on its result', () => {
  it('the level test\'s two-system height leaves the review out', () => {
    const rules = [...readFileSync('src/studio-rest.css', 'utf8').matchAll(/([^{}]+)\{[^{}]*--sys2-h[^{}]*\}/g)].map((m) => m[1]);
    expect(rules.length).toBe(1);
    expect(rules[0]).toContain(":not([data-review='1'] > *)");
  });
});
describe('the room under the music of a result on a phone', () => {
  it('counts every row under the music by where it ends, and the strip and the buttons by their height', () => {
    // the pager's row ends 28 px under the music, Clear marks 56, the legend 84; the strip is 215 high, the row of buttons 34
    expect(underMusic(400, [428, 456, 484], [215, 34])).toBe(84 + 215 + 34);
    // two things on one row count once
    expect(underMusic(400, [428, 430], [215])).toBe(30 + 215);
    // nothing under it but the strip; a row over the music is not under it
    expect(underMusic(400, [], [215])).toBe(215);
    expect(underMusic(400, [120], [215])).toBe(215);
  });
});
