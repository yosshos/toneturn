import { describe, expect, it } from 'vitest';
import { otherHandKeys, waitGroups } from '../src/ui/WaitMode';
import type { Piece } from '../src/engine/piece/score';

// Owner 2026-12-03 (Minuet in G, right hand alone, both hands played): the left hand's written B was taken for a wrong
// key and drawn on the right hand's staff. The other hand playing its own notes along is right.
const piece: Piece = {
  title: 't',
  fifths: 1,
  source: 'midi',
  bars: [
    { number: '1', start: 0, beats: 3, sig: [3, 4] },
    { number: '2', start: 3, beats: 3, sig: [3, 4] },
  ],
  notes: [
    { midi: 74, start: 0, dur: 1, bar: 0, hand: 'R' },
    { midi: 67, start: 1, dur: 0.5, bar: 0, hand: 'R' },
    { midi: 69, start: 1.5, dur: 0.5, bar: 0, hand: 'R' },
    { midi: 71, start: 2, dur: 1, bar: 0, hand: 'R' },
    { midi: 55, start: 0, dur: 2, bar: 0, hand: 'L' },
    { midi: 57, start: 2, dur: 1, bar: 0, hand: 'L' },
    { midi: 59, start: 3, dur: 3, bar: 1, hand: 'L' },
    { midi: 72, start: 3, dur: 3, bar: 1, hand: 'R' },
  ],
};

describe('wait mode, one hand: the other hand’s written notes are not wrong keys', () => {
  it('right hand alone: the left hand’s notes around each group are accepted', () => {
    const g = waitGroups(piece, 0, 1, 'R');
    expect(g.map((x) => x.midis)).toEqual([[74], [67], [69], [71], [72]]);
    const ok = otherHandKeys(piece, 0, 1, 'R', g);
    expect([...ok[0]]).toContain(55); // struck with the first right-hand note
    expect([...ok[1]]).toContain(55); // still held
    expect([...ok[3]]).toContain(57); // starts with the B
    expect([...ok[4]]).toContain(59); // the next bar's bass B
    // a key the left hand does not play there is still wrong
    expect(ok[0].has(60)).toBe(false);
    expect(ok[4].has(55)).toBe(false);
  });
  it('both hands: nothing is excused', () => {
    const g = waitGroups(piece, 0, 1);
    expect(otherHandKeys(piece, 0, 1, undefined, g).every((s) => s.size === 0)).toBe(true);
  });
});
