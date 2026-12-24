// Owner 2026-12-13 (the Minuet, target ♩140): + jumped ♩138 → ♩144 and the number could not be typed — the target was
// unreachable. The one stepper (challenge.ts ownGrid / ownMarks / ownStepsTo, src/ui/OwnTempo.tsx, every module) stops
// at the target, with fine stops in the last typical clean step under it (window from base tempo + density, tempoRule).
import { describe, expect, it } from 'vitest';
import { ownGrid, ownMarks, ownResolve, ownStepsTo, OWN_GRID } from '../src/engine/challenge';
import { ownView } from '../src/ui/OwnTempo';

const walk = (from: number, n: number, T: number, npb?: number) => Array.from({ length: n }, (_, k) => ownMarks(from, k + 1, T, npb));

describe('the one tempo stepper (owner 2026-12-13)', () => {
  it('the Minuet: from the ♩110 ask, + reaches ♩138 then ♩140 (the target), fine steps of 2 near it', () => {
    expect(walk(110, 9, 140)).toEqual([112, 116, 120, 126, 132, 136, 138, 140, 144]);
    // the resolver and the control show the same stops
    const p = ownResolve({ coach: 110, steps: 8, target: 140, plain: true });
    expect([p.bpm, p.kind]).toEqual([140, 'fast']);
    expect(ownView(p, 110, 8, 'en').bpm).toBe(140);
    // the coach's own ask over the cap (81, cap 79): the top is said, never a lower number beside it
    const over = ownResolve({ coach: 81, steps: 0, target: 66, plain: true });
    expect(over.up).toBe(false);
    expect(ownView(over, 81, 0, 'en').reason).toBe('That is the highest mark.');
    // and down from ♩144: 140, 138
    expect(ownMarks(144, -1, 140)).toBe(140);
    expect(ownMarks(144, -2, 140)).toBe(138);
  });
  it('under ♩100 the fine stops are 1 ♩; the target is always a stop (♩90: 88, 89, 90)', () => {
    expect(ownGrid(90)).toEqual(expect.arrayContaining([86, 87, 88, 89, 90]));
    expect(ownMarks(88, 1, 90)).toBe(89);
    expect(ownMarks(88, 2, 90)).toBe(90);
  });
  it('the window follows the density (tempo-step-inputs: never a flat %): sparser material, a wider fine window', () => {
    const fine = (npb: number) => ownGrid(140, npb).filter((x) => x > 132 && x < 140 && !OWN_GRID.includes(x)).length;
    expect(fine(1)).toBeGreaterThan(fine(4));
    expect(fine(4)).toBeGreaterThanOrEqual(1);
  });
  it('without a target the stops are the metronome marks (unchanged)', () => {
    expect(walk(110, 4, 0)).toEqual([112, 116, 120, 126]);
  });
  it('typed entry lands on the nearest stop: ♩140 typed over a ♩110 ask is the target; over the cap it stops at 120 %', () => {
    const k = ownStepsTo(110, 140, 140);
    expect(ownMarks(110, k, 140)).toBe(140);
    expect(ownMarks(110, ownStepsTo(110, 139, 140), 140)).toBeGreaterThanOrEqual(138);
    expect(ownMarks(110, ownStepsTo(110, 300, 140), 140)).toBeLessThanOrEqual(168);
    expect(ownStepsTo(110, 110, 140)).toBe(0);
    expect(ownMarks(110, ownStepsTo(110, 70, 140), 140)).toBe(69);
  });
});
