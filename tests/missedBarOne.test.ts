// One bar named per missed take (hostile classical review, finding 13): the result strip said "Bar 9 needs work" over a button
// for bar 10, and the next task was bar 10: the strip counted the pink notes on the staff, the button and the coach the errors.
// Now the strip, the button and the coach read one pick: engine/piece/judge.ts missedBar.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { missedBar, worstBar } from '../src/engine/piece/judge';

describe('missedBar', () => {
  it('is the coach\'s own bar (errorBar) when it holds an error, else the bar with the most errors, the lowest on a tie', () => {
    expect(missedBar({ errorBar: 10, barErrors: { 9: 2, 10: 3 } })).toBe(10);
    expect(missedBar({ errorBar: null, barErrors: { 9: 2, 10: 2 } })).toBe(9);
    // an error bar that holds none (a stop's bar) is not the pick when another bar holds errors
    expect(missedBar({ errorBar: 4, barErrors: { 9: 1 } })).toBe(9);
    expect(missedBar({ errorBar: 4, barErrors: {} })).toBeNull();
    expect(missedBar({})).toBeNull();
    expect(missedBar({ barErrors: { 3: 1, 5: 4 } })).toBe(worstBar({ 3: 1, 5: 4 }));
  });
});

describe('Pieces.tsx has the one picker', () => {
  const src = readFileSync('src/ui/Pieces.tsx', 'utf-8');
  it('no second sort of bars by count in the screen: the strip and the button both ask missedBar', () => {
    expect(src.match(/b\[1\] - a\[1\] \|\| Number\(a\[0\]\) - Number\(b\[0\]\)/g) ?? []).toEqual([]);
    expect((src.match(/missedBar\(/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
