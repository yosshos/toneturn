// Owner question 12 (2026-12-09, default accepted): on the metronome marks a precise drill take (tempoRule's L-150
// definition: every note right, the timing spread well inside its limit, quality >= PRECISE_FROM) rounds UP to the next
// mark when that mark stays within the step cap; every other take keeps the mark at or below the wanted tempo. Pieces keep
// the old rule (their margin-only quality measures no precision: `unmeasured`).
import { describe, expect, it } from 'vitest';
import { MAELZEL, upLimit } from '../src/engine/drills/stages';
import { gradedUp } from '../src/engine/drills/keyCoach';
import { isPreciseTake, PRECISE_FROM, upNps } from '../src/engine/drills/tempoRule';

const npsOf = (bpm: number, per: number) => (bpm * per) / 60;
const bpmOut = (nps: number, per: number) => Math.round((nps * 60) / per);

describe('precise takes round up to the next metronome mark (owner Q12)', () => {
  it('isPreciseTake: from PRECISE_FROM up, never for an unmeasured (piece) quality', () => {
    expect(isPreciseTake(PRECISE_FROM)).toBe(true);
    expect(isPreciseTake(1)).toBe(true);
    expect(isPreciseTake(PRECISE_FROM - 0.01)).toBe(false);
    expect(isPreciseTake(1, { unmeasured: true })).toBe(false);
  });

  it('every mark and note value: precise → the mark at or above the wanted tempo (within the cap); otherwise the mark at or below', () => {
    let roundedUp = 0;
    for (const per of [1, 2, 3, 4])
      for (const m of MAELZEL.slice(0, -2)) {
        const at = npsOf(m, per);
        const cap = (upLimit(at, per) * 60) / per;
        for (const q of [0.3, 0.55, 0.6, 0.8, 1]) {
          const top = (upNps(at, q) * 60) / per;
          const got = bpmOut(gradedUp(at, per, q, {}), per);
          expect(MAELZEL, `♩${m} per ${per} q ${q}`).toContain(got);
          expect(got, `♩${m} per ${per} q ${q}: within the step cap`).toBeLessThanOrEqual(cap + 1e-6);
          expect(got, `♩${m} per ${per} q ${q}: at least one mark up`).toBeGreaterThan(m);
          const below = [...MAELZEL].reverse().find((x) => x <= top + 1e-9 && x > m);
          const above = MAELZEL.find((x) => x >= top - 1e-9);
          if (!isPreciseTake(q)) {
            if (below !== undefined) expect(got, `♩${m} per ${per} q ${q}: sloppy-clean rounds down`).toBe(below);
          } else if (below !== undefined && above !== undefined) {
            const want = above <= cap + 1e-9 ? above : below;
            expect(got, `♩${m} per ${per} q ${q}: precise rounds up (top ♩${top.toFixed(1)})`).toBe(want);
            if (want > below) roundedUp++;
          }
        }
      }
    // the rule bites at many tempi (mid speeds above all), not at one corner
    expect(roundedUp).toBeGreaterThan(20);
  });

  it('at a mid tempo a precise take and a sloppy-clean take land on different marks', () => {
    // eighths at ♩80: the precise take's wanted tempo lies between two marks
    const at = npsOf(80, 2);
    const sloppy = bpmOut(gradedUp(at, 2, 0.55, {}), 2);
    const precise = bpmOut(gradedUp(at, 2, 0.6, {}), 2);
    expect(precise).toBeGreaterThan(sloppy);
  });

  it('never past the target, never past a known ceiling, and an unmeasured quality rounds down', () => {
    for (const m of [60, 72, 80, 96]) {
      const at = npsOf(m, 2);
      const top = (upNps(at, 1) * 60) / 2;
      const above = MAELZEL.find((x) => x >= top - 1e-9)!;
      const below = [...MAELZEL].reverse().find((x) => x <= top + 1e-9)!;
      if (above === below) continue;
      // a target between the two marks: the target, never the mark above it
      const target = npsOf((below + above) / 2, 2);
      expect(gradedUp(at, 2, 1, { target })).toBeLessThanOrEqual(target + 1e-9);
      // a ceiling under the mark above: stays at the mark below
      expect(bpmOut(gradedUp(at, 2, 1, { ceil: npsOf(above - 0.5, 2) }), 2)).toBeLessThanOrEqual(below);
      // the margin-only quality of a piece: the old rule
      expect(bpmOut(gradedUp(at, 2, 1, { unmeasured: true }), 2)).toBe(below > m ? below : MAELZEL.find((x) => x > m));
    }
  });
});
