// SPEC-CHART-PLAYER T2 (guard, partial): the coached chart take runs on the one take clock (useTakeClock: the drill
// take's playTimeline count-in and click) and draws through the one notation engine (ScoreView layout 'chart'), with no
// timer of its own. The older chart screens still own timers (chunk 2 moves them onto the clock): their counts may only
// go down.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const timers = (s: string) => (s.match(/setInterval\(|requestAnimationFrame\(/g) ?? []).length;

describe('one clock, one renderer for the chart take (T2)', () => {
  it('ChartTake owns no timer, plays on useTakeClock and draws through ScoreView', () => {
    const s = src('src/ui/ChartTake.tsx');
    expect(timers(s)).toBe(0);
    expect(s).toMatch(/useTakeClock\(\)/);
    expect(s).toMatch(/<ScoreView\b/);
    expect(s).not.toMatch(/<ChordChart\b/);
    expect(s).toMatch(/gradeChartComp\(/);
  });
  it('the take clock is the drill take path: playTimeline with the one count-in', () => {
    const s = src('src/ui/useTakeClock.ts');
    expect(s).toMatch(/piano\.playTimeline\(/);
    expect(s).toMatch(/countInAt\(/);
    expect(s).toMatch(/frameLead\(\)/);
  });
  it('ScoreView draws a chart piece with ChordChart and its legend', () => {
    const s = src('src/ui/ScoreView.tsx');
    expect(s).toMatch(/props\.piece\.layout === 'chart' \? <ChartScore/);
    expect(s).toMatch(/<ChartLegend\b/);
  });
  it('the older chart screens hold no more timers than at the split (a ratchet until chunk 2)', () => {
    const DEBT: Record<string, number> = { 'src/ui/Charts.tsx': 4, 'src/ui/ScaleRotation.tsx': 2, 'src/ui/CompCaller.tsx': 1, 'src/ui/ImprovStudio.tsx': 0 };
    for (const [f, n] of Object.entries(DEBT)) expect(timers(src(f)), f).toBeLessThanOrEqual(n);
  });
});
