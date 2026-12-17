// §3.6: a probe take feeds the passive Time and Touch units with every factor the grader reads (not timing SD alone).
import { describe, expect, it } from 'vitest';
import { passiveSeverity } from '../../src/engine/levelTest/passive';

const base = { timingSD: null, sdLim: 25, handsAbs: null, chordSpread: null, velSD: null, bandHit: null, kdr: null, kot: null };

describe('passive severity (Time + Touch)', () => {
  it('Time: steady notes but hands apart is a Time miss, not clean', () => {
    const s = passiveSeverity({ ...base, timingSD: 10, handsAbs: 50 });
    expect(s.timing).toBeCloseTo(2);
  });
  it('Time: chord onsets spread counts too', () => {
    expect(passiveSeverity({ ...base, timingSD: 5, chordSpread: 30 }).timing).toBeCloseTo(1.2);
  });
  it('Touch: uneven velocity and missed written marks feed velocity', () => {
    expect(passiveSeverity({ ...base, velSD: 5 }).velocity).toBeCloseTo(0.5);
    expect(passiveSeverity({ ...base, velSD: 5, marksSev: 1.8 }).velocity).toBeCloseTo(1.8);
  });
  it('Touch: note length read against the take\'s own articulation goal', () => {
    expect(passiveSeverity({ ...base, kot: -20 }, 'legato').length).toBeCloseTo(2);
    expect(passiveSeverity({ ...base, kdr: 0.4 }, 'staccato').length).toBeCloseTo(0.8);
    expect(passiveSeverity({ ...base, kdr: 0.7 }).length).toBe(0);
  });
  it('nothing measured: no severity (absent, never a guessed clean)', () => {
    expect(passiveSeverity(base)).toEqual({});
  });
});
