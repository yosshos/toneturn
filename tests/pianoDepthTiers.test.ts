// SPEC-PIANO-DEPTH (owner 2026-12-14): the level moves. Ids never change; only the level a step counts at moves, and a
// moved step never makes an earlier family step later than the step that builds on it (scope is monotone, A §12).
import { describe, expect, it } from 'vitest';
import { contentTier } from '../src/engine/contentTier';

describe('SPEC-PIANO-DEPTH level moves', () => {
  it('16ths (k-rhythm-1 option 2) sit at Level 3; the 8ths and triplets keep their levels (Q9)', () => {
    expect([0, 1, 2].map((o) => contentTier('k-rhythm-1', o))).toEqual([2, 5, 3]);
  });
  it('C major hands together and contrary, 1 octave (scales-16 options 0, 1) are Level 1; the minors stay at Level 2 (Q2)', () => {
    expect([0, 1, 2, 3].map((o) => contentTier('scales-16', o))).toEqual([1, 1, 2, 2]);
  });
  it('the six tier anomalies of A §12 are corrected', () => {
    // A1: Dorian each hand no later than Dorian hands together
    expect(contentTier('scales-19')!).toBeLessThanOrEqual(contentTier('scales-20')!);
    // A2: Aeolian = natural minor
    expect([contentTier('k-modes-1'), contentTier('k-modes-2')]).toEqual([3, 3]);
    // A3: Lydian / Phrygian / Locrian hands together one level after each hand
    expect([22, 24, 26].map((n) => contentTier(`scales-${n}`)! + 1)).toEqual([23, 25, 27].map((n) => contentTier(`scales-${n}`)));
    // A4: the 6th-diminished: major with harris-1, minor after the major
    expect(contentTier('scales-30')).toBe(contentTier('harris-1'));
    expect(contentTier('harris-25')).toBe(contentTier('scales-31'));
    // A6: the bebop dominant hands together one level after each hand
    expect(contentTier('k-modes-4')).toBe(contentTier('k-modes-3')! + 1);
    expect(contentTier('scales-34')).toBe(6);
    // A5: scales-14 already splits by option (3rds L7, 6ths L8, the rest L6)
    expect([0, 1, 2].map((o) => contentTier('scales-14', o))).toEqual([7, 8, 6]);
  });
});
