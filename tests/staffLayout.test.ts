import { describe, expect, it } from 'vitest';
import { barColumns, noteY, staffUnitsFor, evenBars, fitBars, lineUnits, stackSystem, staffBox, widestLine, PLAIN_BOX, STAFF_BOTTOM, STAFF_TOP, WIDE_FIT_SS, WIDE_MAX_BARS, WIDE_MAX_SS } from '../src/engine/staffLayout';
import { marksFitPx, staffSpaceForHeight } from '../src/ui/DrillTake';

// Owner 2026-12-01: on a wide screen the staff was a narrow centred strip (two bars a line, a height cap). The fit puts
// as many bars on a line as read at a comfortable staff space, fills the width, and keeps the lines in one screen.

const SP = 40;
const quarters = (bars: number) => Array.from({ length: bars }, () => 4);
const eighths = (bars: number) => Array.from({ length: bars }, () => 8);

describe('fitBars: more bars a line, not giant notes', () => {
  it('a 4-bar quarter-note piece fills a 1400 px line in one line at a readable size', () => {
    const f = fitBars({ width: 1400, barCols: quarters(4), spacing: SP });
    expect(f.bars).toBe(4);
    expect(f.ss).toBeGreaterThanOrEqual(WIDE_FIT_SS);
    expect(f.ss).toBeLessThanOrEqual(WIDE_MAX_SS);
  });
  it('never wider apart than the max staff space: a sparse line is drawn at maxSS, not stretched', () => {
    const f = fitBars({ width: 1900, barCols: [1, 1], spacing: SP });
    expect(f.ss).toBe(WIDE_MAX_SS);
    expect((f.units * f.ss) / 10).toBeLessThanOrEqual(1900);
  });
  it('the drawn line never overflows the width', () => {
    for (const w of [700, 856, 1000, 1400, 1650])
      for (const cols of [quarters(8), eighths(8), [16, 16, 16, 16], [4, 8, 2, 12, 6, 6, 4, 8]]) {
        const f = fitBars({ width: w, barCols: cols, spacing: SP });
        expect((f.units * f.ss) / 10).toBeLessThanOrEqual(w + 1e-6);
      }
  });
  it('more room → at least as many bars a line', () => {
    let prev = 0;
    for (const w of [600, 800, 1000, 1200, 1400, 1600]) {
      const f = fitBars({ width: w, barCols: eighths(12), spacing: SP });
      expect(f.bars).toBeGreaterThanOrEqual(prev);
      prev = f.bars;
    }
  });
  it('lines are balanced: 4 bars that fit 3 a line come as 2 + 2', () => {
    // width for exactly 3 bars of 8 columns at fitSS
    const w = (lineUnits(24, SP) * WIDE_FIT_SS) / 10 + 1;
    const f = fitBars({ width: w, barCols: eighths(4), spacing: SP });
    expect(f.bars).toBe(2);
  });
  it('caps the bars a line', () => {
    expect(fitBars({ width: 5000, barCols: quarters(16), spacing: SP }).bars).toBeLessThanOrEqual(WIDE_MAX_BARS);
  });
  it('a dense bar that does not fit at fitSS: one bar a line, drawn smaller, never cut', () => {
    const f = fitBars({ width: 500, barCols: [32, 32], spacing: SP });
    expect(f.bars).toBe(1);
    expect(f.ss).toBeLessThan(WIDE_FIT_SS);
    expect((f.units * f.ss) / 10).toBeLessThanOrEqual(500 + 1e-6);
  });
  it('the height caps the staff space; with fewer lines (more bars a line) the cap rises', () => {
    const f = fitBars({ width: 1400, barCols: quarters(4), spacing: SP, heightSS: 8 });
    expect(f.ss).toBeLessThanOrEqual(8);
    const g = fitBars({ width: 1400, barCols: quarters(8), spacing: SP, heightSS: (b) => (b >= 4 ? 11 : 6) });
    expect(g.bars).toBeGreaterThanOrEqual(4);
    expect(g.ss).toBeLessThanOrEqual(11);
  });
  it('widestLine takes the fullest line', () => {
    expect(widestLine([4, 12, 4, 4], 2, SP)).toBe(lineUnits(16, SP));
  });
});

describe('barColumns', () => {
  it('counts onsets, rests, tied continuations and graces', () => {
    // bar 1: q q (rest) h held into bar 2; bar 2: continuation, then a q with one grace
    const ns = [
      { beat: 0, dur: 1 },
      { beat: 1, dur: 1 },
      { beat: 3, dur: 2 },
      { beat: 5, dur: 1, graces: [{ pitch: 60 }] },
    ] as Parameters<typeof barColumns>[0];
    expect(barColumns(ns, evenBars(4, 2))).toEqual([4, 4]); // q q r h | cont q+grace r
  });
  it('a chord is one column', () => {
    expect(barColumns([{ beat: 0, dur: 4 }, { beat: 0, dur: 4 }] as Parameters<typeof barColumns>[0], evenBars(4, 1))).toEqual([1]);
  });
  it('an empty bar is one column (a whole rest)', () => {
    expect(barColumns([], evenBars(4, 2))).toEqual([1, 1]);
  });
});

describe('staffUnitsFor: the cropped staff grows with ledger notes', () => {
  it('note positions: treble top line F5 at the top line, middle C one ledger below the treble staff', () => {
    expect(noteY(77, 'treble')).toBe(STAFF_TOP);
    expect(noteY(64, 'treble')).toBe(STAFF_BOTTOM);
    expect(noteY(60, 'treble')).toBe(STAFF_BOTTOM + 10);
    expect(noteY(57, 'bass')).toBe(STAFF_TOP);
    expect(noteY(60, 'bass')).toBe(STAFF_TOP - 10);
  });
  it('a low RH / high LH range is taller than an in-staff one; labels add a row', () => {
    expect(staffUnitsFor([48, 72], 'treble')).toBeGreaterThan(staffUnitsFor([64, 77], 'treble'));
    expect(staffUnitsFor([43, 84], 'bass')).toBeGreaterThan(staffUnitsFor([43, 57], 'bass'));
    expect(staffUnitsFor([64, 77], 'treble', true)).toBeGreaterThan(staffUnitsFor([64, 77], 'treble'));
  });
});

describe('staffSpaceForHeight', () => {
  it('more staves in view → smaller staff space; never negative', () => {
    expect(staffSpaceForHeight(400, [80, 80], 1)).toBeGreaterThan(staffSpaceForHeight(400, [80, 80], 2));
    expect(staffSpaceForHeight(400, [80], 1)).toBeGreaterThan(staffSpaceForHeight(400, [120], 1));
    expect(staffSpaceForHeight(10, [80, 80], 2)).toBe(0);
  });
  it('the lines in view at that staff space fit the height', () => {
    const ss = staffSpaceForHeight(500, [90, 110], 2);
    expect(2 * (90 + 110) * (ss / 10)).toBeLessThanOrEqual(500);
  });
});

// Owner 2026-12-01: on the grand staff a low right-hand note (ledger lines below the treble staff) was cut off / hidden
// behind the left-hand staff, and a high left-hand note the same above the bass staff. Each staff's box now grows to its
// drawn music, so the next staff of the system starts below it.
describe('staffBox: the gap between the staves grows with the music', () => {
  /** A staff's drawn extent (SVG units) for its lowest and highest heads in staff steps from the top line (5 units a step), stems 35. */
  const extent = (topSteps: number, bottomSteps: number, stemUp: boolean, stemDown: boolean) => {
    const top = Math.min(STAFF_TOP, STAFF_TOP + topSteps * 5 - 5 - (stemUp ? 35 : 0));
    const bottom = Math.max(STAFF_BOTTOM, STAFF_TOP + bottomSteps * 5 + 5 + (stemDown ? 35 : 0));
    return { y: top, height: bottom - top };
  };
  it('a plain staff keeps the plain box', () => {
    expect(staffBox({ y: 48, height: 44 }, false)).toEqual({ y: PLAIN_BOX[0], height: PLAIN_BOX[1] - PLAIN_BOX[0] });
  });
  for (const fit of [false, true]) {
    it(`low RH (F3, 4 ledger lines below, stem down) over high LH (E4 above the bass staff, stem up): no overlap (${fit ? 'cropped' : 'plain'})`, () => {
      // treble: F3 is 13 steps below the top line F5 → step 13 + … ; bass: E4 is 3 steps above the top line A3 → step −3
      const rh = extent(0, 19, false, true);
      const lh = extent(-4, 8, true, false);
      expect(rh.y + rh.height).toBeGreaterThan(PLAIN_BOX[1]); // would have been cut by the old 0–120 box
      expect(lh.y).toBeLessThan(PLAIN_BOX[0]);
      const b = staffBox(rh, fit);
      expect(b.y).toBeLessThanOrEqual(rh.y);
      expect(b.y + b.height).toBeGreaterThanOrEqual(rh.y + rh.height);
      const s = stackSystem(rh, lh, fit);
      expect(s.rhMusic[1]).toBeLessThan(s.lhMusic[0]);
      expect(s.rhMusic[0]).toBeGreaterThanOrEqual(0);
      expect(s.lhMusic[1]).toBeLessThanOrEqual(s.height);
    });
  }
  it('a cropped staff keeps room above the top line for the marks', () => {
    const b = staffBox({ y: 50, height: 40 }, true);
    expect(b.y).toBeLessThanOrEqual(STAFF_TOP - 14);
    expect(b.y + b.height).toBeGreaterThanOrEqual(STAFF_BOTTOM + 6);
  });
});

describe('marksFitPx: performance marks count in the one-screen fit (busy L7-8 items never scroll)', () => {
  it('no marks add nothing; words, pedal and slurs each add room, per staff where they are per staff', () => {
    expect(marksFitPx([], 2)).toBe(0);
    expect(marksFitPx(['stac', 'accent'], 2)).toBe(0);
    expect(marksFitPx(['mf'], 2)).toBeGreaterThan(marksFitPx(['mf'], 1));
    expect(marksFitPx(['mf', 'ped', 'slur'], 2)).toBeGreaterThan(marksFitPx(['mf'], 2));
    // the fit shrinks the staff for the room the marks take
    expect(staffSpaceForHeight(400 - marksFitPx(['f', 'ped', '8va'], 2), [80, 80], 2)).toBeLessThan(staffSpaceForHeight(400, [80, 80], 2));
  });
});
