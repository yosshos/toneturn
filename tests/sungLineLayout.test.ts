// Phone fit (owner 2026-11-07: an exercise fits one screen, no vertical or sideways scroll): the sung staff lays a
// line out so that the whole drawing stands inside the staff's height budget. Before, a two-bar line on a 320 px phone
// took two systems, taller than the box, which cut the second bar off and scrolled (sight-modulate, overflow.spec).
import { describe, expect, it } from 'vitest';
import { sungLineLayout, sungMaxHeight } from '../src/ui/sungStaffView';

type L = { perLine: number; units: number };
/** The drawn height (px) of a layout at a width (ScoreView.drawScore: 130 units a system + 20). */
const height = (width: number, bars: number, l: L) => (width * (Math.ceil(bars / l.perLine) * 130 + 20)) / (l.perLine * l.units);
const space = (width: number, l: L) => (width * 10) / (l.perLine * l.units);

describe('sungMaxHeight', () => {
  it('mirrors the stylesheet: --sung-max = max(150px, min(44vh, 100vh - 550px))', () => {
    expect(sungMaxHeight(720)).toBe(170);
    expect(sungMaxHeight(667)).toBe(150);
    expect(sungMaxHeight(900)).toBe(350);
    expect(sungMaxHeight(1200)).toBeCloseTo(528);
  });
});

describe('sungLineLayout', () => {
  it('a two-bar line of 4 notes a bar on a 320 px phone (288 px staff): one system, inside the budget', () => {
    const l = sungLineLayout(288, [4, 4], 170);
    expect(l.perLine).toBe(2);
    expect(height(288, 2, l)).toBeLessThanOrEqual(170);
    expect(space(288, l)).toBeGreaterThan(9);
  });

  it('every line (1–6 bars, 1–16 notes a bar) stands inside the budget, at 320 / 390 / 720 px and several heights', () => {
    for (const w of [288, 358, 688]) {
      for (const vh of [667, 720, 900]) {
        for (let bars = 1; bars <= 6; bars++) {
          for (let k = 1; k <= 16; k++) {
            const l = sungLineLayout(w, Array(bars).fill(k), sungMaxHeight(vh));
            expect(height(w, bars, l), `${w}px ${vh}vh ${bars}×${k}`).toBeLessThanOrEqual(sungMaxHeight(vh) + 0.01);
            expect(l.perLine).toBeLessThanOrEqual(bars);
          }
        }
      }
    }
  });

  it('short phone lines stay readable: a staff space of at least 6.5 px for up to 2 bars of 8 notes', () => {
    for (const w of [288, 358]) for (let bars = 1; bars <= 2; bars++) for (let k = 1; k <= 8; k++) expect(space(w, sungLineLayout(w, Array(bars).fill(k), sungMaxHeight(720)))).toBeGreaterThanOrEqual(6.5);
  });

  it('keeps the target size where it already fits: ~13 px on a phone with room, ~15 px and two bars a system wide', () => {
    expect(space(288, sungLineLayout(288, [4], 400))).toBeCloseTo(13, 0);
    const wide = sungLineLayout(688, [4, 4], sungMaxHeight(900));
    expect(wide.perLine).toBe(2);
    expect(space(688, wide)).toBeCloseTo(15, 0);
  });
});
