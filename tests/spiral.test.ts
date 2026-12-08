// The spiral's visit logic (owner 2026-12-05, one engine, two axes; spiral.ts): blocked until 2 clean, then 3-take visits
// over a set of 3–4 slots, a return a notch under where it left, a passed slot replaced, symmetric material rotating only
// among its distinct transpositions.
import { describe, expect, it } from 'vitest';
import { ACQUIRE_CLEAN, distinctKeys, returnBpm, SPIRAL_MARKS, spiralDone, spiralStart, spiralTake, VISIT_EXTRA, VISIT_TAKES, type Spiral } from '../src/engine/drills/spiral';

const ids = ['8', '0', '7', '2', '9', '4'];
function play(s0: Spiral, script: boolean[], bpm = 100): { s: Spiral; seq: string[]; moves: { to: string; at?: number }[] } {
  let s = s0;
  const seq: string[] = [];
  const moves: { to: string; at?: number }[] = [];
  for (const clean of script) {
    seq.push(s.cur);
    const r = spiralTake(s, clean, true, bpm, 2, 0);
    s = r.s;
    if (r.move) moves.push({ to: r.move, at: r.at });
  }
  return { s, seq, moves };
}

describe('spiral visits', () => {
  it('a new slot is blocked until 2 clean takes, then the rotation runs in 3-take visits over the set', () => {
    const s = spiralStart('topic', ids, () => false, 3);
    const { seq } = play(s, [false, true, true, true, true, true, true, true, true, true, true, true]);
    // 8 until 2 clean (3 takes with the miss), then 0 blocked 2, 7 blocked 2, then 8 for a 3-take visit …
    expect(seq.slice(0, 3)).toEqual(['8', '8', '8']);
    expect(seq.slice(3, 5)).toEqual(['0', '0']);
    expect(seq.slice(5, 7)).toEqual(['7', '7']);
    expect(seq.slice(7, 7 + VISIT_TAKES)).toEqual(['8', '8', '8']);
    // only the set's slots
    expect(new Set(seq)).toEqual(new Set(['8', '0', '7']));
    expect(ACQUIRE_CLEAN).toBe(2);
  });
  it('slots known from earlier days rotate at once; a visit runs longer (≤ 2) to end on a clean take; never the same slot twice in a row across a move', () => {
    const s = spiralStart('key', ['scale', 'thirds', 'arp'], () => true, 3);
    const { seq } = play(s, [true, true, false, false, true, true, true, true]);
    expect(seq.slice(0, 5)).toEqual(['scale', 'scale', 'scale', 'scale', 'scale']);
    expect(seq[5]).toBe('thirds');
    const r = play(spiralStart('key', ['a', 'b'], () => true, 2), Array(VISIT_TAKES + VISIT_EXTRA).fill(false));
    expect(r.moves[0]?.to).toBe('b');
  });
  it('a return starts a notch under where the slot left', () => {
    const s = spiralStart('topic', ['8', '0'], () => true, 2);
    const { moves } = play(s, Array(VISIT_TAKES * 2).fill(true), 120);
    const back = moves[1];
    expect(back.to).toBe('8');
    expect(back.at).toBe(returnBpm(120, 2));
    expect(back.at!).toBeLessThan(120);
    expect(back.at!).toBeGreaterThan(110);
  });
  it('a passed slot leaves the set and the next waiting one comes in', () => {
    let s = spiralStart('topic', ids, () => true, 3);
    const r = spiralDone(s, '8');
    s = r.s;
    expect(s.set).toEqual(['0', '7', '2']);
    expect(r.move).toBe('0');
  });
  it('symmetric material: whole-tone 2, diminished 3, augmented 4 distinct transpositions, chromatic 1; major 12', () => {
    const keys = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
    const tr = (ints: number[]) => (k: number) => ints.map((i) => i + k);
    expect(distinctKeys(keys, tr([0, 2, 4, 6, 8, 10]))).toHaveLength(2);
    expect(distinctKeys(keys, tr([0, 2, 3, 5, 6, 8, 9, 11]))).toHaveLength(3);
    expect(distinctKeys(keys, tr([0, 3, 4, 7, 8, 11]))).toHaveLength(4);
    expect(distinctKeys(keys, tr([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]))).toHaveLength(1);
    expect(distinctKeys(keys, tr([0, 2, 4, 5, 7, 9, 11]))).toHaveLength(12);
    // the order is kept: the first key of each transposition
    expect(distinctKeys([8, 0, 2], tr([0, 2, 4, 6, 8, 10]))).toEqual([8]);
  });
});

// S-019 (SPEC-SPIRAL-PRACTICE §2.5): a re-entered slot starts one metronome mark under where it left, like the key session.
describe('a return re-enters one metronome mark under', () => {
  it('♩69 → ♩66, ♩68 → ♩66, ♩120 → ♩116, below the marks 2 ♩ down', () => {
    expect(returnBpm(69, 1)).toBe(66);
    expect(returnBpm(68, 1)).toBe(66);
    expect(returnBpm(120, 2)).toBe(116);
    expect(returnBpm(41, 1)).toBe(39);
  });
  it('the marks are the speed stage Maelzel marks', async () => {
    const { MAELZEL } = await import('../src/engine/drills/stages');
    expect(SPIRAL_MARKS).toEqual(MAELZEL);
  });
});
