// Clearing the marks from the staff (owner 2026-12-18): the Clear button and Pause. Cleared marks stay hidden; the next
// ones show.
import { describe, expect, it } from 'vitest';
import { clearNow, visibleMarks, visiblePlayed } from '../src/engine/piece/markClear';

const marks = new Map<number, string>([[0, 'right'], [1, 'wrong'], [2, 'late']]);
const played = new Map<number, number[]>([[1, [62]]]);

describe('markClear', () => {
  it('shows everything until something is cleared', () => {
    expect(visibleMarks(marks, null)).toBe(marks);
    expect(visiblePlayed(played, null)).toBe(played);
  });
  it('clearing hides what is on the staff, and the wrong-note heads with it', () => {
    const c = clearNow(null, { marks, played });
    expect(visibleMarks(marks, c)!.size).toBe(0);
    expect(visiblePlayed(played, c)!.size).toBe(0);
  });
  it('a later mark shows: a new note, or the same note with a different result', () => {
    const c = clearNow(null, { marks });
    const next = new Map(marks).set(3, 'right').set(0, 'early');
    expect([...visibleMarks(next, c)!]).toEqual([[0, 'early'], [3, 'right']]);
    const wrongAgain = new Map([[1, [64]]]);
    expect(visiblePlayed(wrongAgain, clearNow(null, { played }))!.size).toBe(1);
  });
  it('clearing twice keeps both; live marks clear with the rest (Pause during a take)', () => {
    const a = clearNow(null, { marks: new Map([[0, 'right']]) });
    const b = clearNow(a, { live: new Map([[5, 'wrong']]) });
    expect(visibleMarks(new Map([[0, 'right'], [5, 'wrong'], [6, 'right']]), b)!.size).toBe(1);
  });
});
