// SPEC-FINGERING G3 (the harness simulation before F6): R2 vs passes, on vs off, p 0.5 / 0.7, preTop and not, with the
// attempts placed as the attempts-only window and the real k per planner; the bound (preTop, p ≥ 0.6: median pass delay
// ≤ 1 practice day) and the invariants. The full numbers go to docs/REPORT-FINGERING-G3.md (npm run measure-fingering-g3).
import { describe, expect, it } from 'vitest';
import { crn, g3, runLearner } from '../src/engine/measure/sim/fingeringG3';

describe('G3', () => {
  it('common random numbers: the same draw in both arms, a different one per index', () => {
    expect(crn(1, 2, 3)).toBe(crn(1, 2, 3));
    expect(crn(1, 2, 3)).not.toBe(crn(1, 2, 4));
  });
  it('the bound: preTop cells at p = 0.7, median pass delay ≤ 1 practice day (MIDI)', () => {
    const s = g3({ learners: 600, days: 28, p: 0.7, preTop: true });
    expect(s.medianDelay).not.toBeNull();
    expect(s.medianDelay!).toBeLessThanOrEqual(1);
  });
  it('the attempts run in every held session they are allowed in, at most 2, k from the real grids (0, 1 or 2)', () => {
    const s = g3({ learners: 200, days: 28, p: 0.5, preTop: true });
    for (const k of Object.keys(s.kDist)) expect(['0', '1', '2']).toContain(k);
    expect(s.attemptsPerSession).toBeLessThanOrEqual(2);
    expect(s.attemptsPerSession).toBeGreaterThan(0);
  });
  it('off arms never hold, attempt or withhold; a non-preTop on arm reports its delay rather than bounding it', () => {
    const r = runLearner({ learners: 1, days: 28, p: 0.5, preTop: false }, 3, false);
    expect(r.heldDays).toBe(0);
    expect(r.attempts).toBe(0);
    expect(r.withheldDays).toBe(0);
    const s = g3({ learners: 300, days: 28, p: 0.5, preTop: false });
    expect(s.passBy.every((x) => x.on >= 0 && x.on <= 1)).toBe(true);
  });
});
