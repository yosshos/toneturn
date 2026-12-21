// SPEC-CHART-PLAYER T2 (guard): the chart screens run on the one take clock (useTakeClock: the drill take's playTimeline
// count-in and click, or a band with its own count-in on the same t0) and own no timer; the coached take draws through the
// one notation engine (ScoreView layout 'chart').
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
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
    expect(s).toMatch(/countInBeats\(/);
    expect(s).toMatch(/frameLead\(\)/);
  });
  it('ScoreView draws a chart piece with ChordChart and its legend', () => {
    const s = src('src/ui/ScoreView.tsx');
    expect(s).toMatch(/props\.piece\.layout === 'chart' \? <ChartScore/);
    expect(s).toMatch(/<ChartLegend\b/);
  });
  it('Charts, ScaleRotation, CompCaller and ImprovStudio own no timer and no t0: they run on the one take clock', () => {
    for (const f of ['src/ui/Charts.tsx', 'src/ui/ScaleRotation.tsx', 'src/ui/CompCaller.tsx', 'src/ui/ImprovStudio.tsx']) {
      const s = src(f);
      expect(timers(s), f).toBe(0);
      expect(s, f).toMatch(/useTakeClock\(\)/);
      // no own beat 0 from "now + a lead": the clock sets it (onZero / zeroNow)
      expect(s, f).not.toMatch(/performance\.now\(\) \+ (60|120)\b/);
    }
  });
  it('a chart is drawn only through ScoreView: no ChordChart render in a chart screen (the drill frame and the reharm studio are the listed rest)', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : n.endsWith('.tsx') ? [join(dir, n).replace(/\\/g, '/')] : []));
    // SPEC-CHART-PLAYER §1.9 row 1: ScoreView is the chart's renderer; these draw a drill's card, not a chart screen
    const REST = new Set(['src/ui/ScoreView.tsx', 'src/ui/ChordChart.tsx', 'src/ui/Drills.tsx', 'src/ui/DrillTake.tsx', 'src/ui/ReharmStudio.tsx']);
    const left = files('src/ui').filter((f) => !REST.has(f) && /<ChordChart\b/.test(src(f)));
    expect(left).toEqual([]);
  });
  it('a recorded / chart key is moved by the one helper (references keyAt / keyUp): no hand-rolled appKey.pc arithmetic', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : /\.tsx?$/.test(n) ? [join(dir, n).replace(/\\/g, '/')] : []));
    const left = files('src').filter((f) => /appKey\.pc\s*[-+]|appKey,\s*pc:/.test(src(f)));
    expect(left).toEqual([]);
    expect(src('src/engine/drills/standardRef.ts')).toMatch(/keyUp\(ref\.appKey/);
    expect(src('src/ui/Charts.tsx')).toMatch(/keyUp\(stdRef\.appKey/);
  });
  it('no two layers (§1.9): the rotation lead sheet, the id key table, Jam credit and the free stepper on a credited chart are gone', () => {
    const rot = src('src/ui/ScaleRotation.tsx');
    expect(rot).not.toMatch(/function LeadSheet|function sheetPage|setBpm\(\(x\) => Math\.(max|min)/);
    expect(src('src/engine/stdKey.ts')).not.toMatch(/standardHome/);
    const charts = src('src/ui/Charts.tsx');
    expect(charts).not.toMatch(/onComp\b/);
    // the stepper is Jam's only (a level's chart plays at its tempo)
    expect(charts).toMatch(/chart\.level \? \(\s*<span className="ch-step" data-chart-tempo/);
    const app = src('src/ui/App.tsx');
    expect(app).not.toMatch(/lessonId: 'chart-comp'/);
    // SPEC-IMPROV-FOLD §4 (2026-12-20): the chart player is Play-along: its onImprov credits nothing (no block take, best or XP)
    const onImprov = app.slice(app.indexOf('onImprov={(score, bpm)'), app.indexOf('onImprov={(score, bpm)') + 900);
    expect(onImprov).not.toMatch(/writeBlockTake|improvBest|challengeBest|noteChannel/);
  });
});
