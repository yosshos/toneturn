import { describe, expect, it } from 'vitest';
import { barChartText, parseChart } from '../src/engine/charts';

// A bar written back as chart text keeps its chord lengths: 2 + 1 + 1 is "A / B C", never "A B C" (1.33 beats each).
describe('barChartText', () => {
  it('keeps unequal chord lengths and round-trips through the parser', () => {
    for (const bar of ['Eb6 / D7 G7', 'C / / F', 'C F', 'C F G', 'C D / E', 'C']) {
      const p = parseChart(bar);
      expect(barChartText(p.chords.map((c) => ({ sym: c.sym, beats: c.beats })))).toBe(bar);
    }
  });
  it('an empty bar is %', () => expect(barChartText([])).toBe('%'));
});
