// Owner 2026-12-20: the timing calibration counted its 16 clicks with no count-in, so the player did not know when to come in.
// It now counts in like every timed take (the shared count-in: timeline.ts countInBeats, a woodblock), then the 16 clicks;
// the offsets are read from the run's first click, so keys pressed during the count-in never count.
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { CAL_BPM, CAL_CLICKS, CAL_WARMUP, latencyFrom, latencyPlan } from '../src/engine/latency';
import { countInBeats, setCountInPref } from '../src/engine/drills/timeline';
import { GateBody } from '../src/ui/LatencyCalibrate';

afterEach(() => setCountInPref('auto'));
const beat = 60 / CAL_BPM;

describe('the calibration counts in', () => {
  it('a count-in of the app’s standard length (the device setting too), a woodblock, then the 16 clicks', () => {
    for (const pref of ['auto', 1, 2] as const) {
      setCountInPref(pref);
      const p = latencyPlan();
      expect(p.countIn).toBe(countInBeats(4));
      expect(p.clicks).toHaveLength(p.countIn + CAL_CLICKS);
      expect(p.clicks.slice(0, p.countIn).every((c) => c.count)).toBe(true);
      expect(p.clicks.slice(p.countIn).some((c) => c.count)).toBe(false);
      // the first count-in click is the accent, the run's first click too (a bar of four)
      expect(p.clicks[0].accent).toBe(true);
      expect(p.clicks[p.countIn].accent).toBe(true);
      // on the beat grid, the run's first click at responseAt, nothing soft or silent (the player must hear every click)
      expect(p.clicks[p.countIn].t).toBeCloseTo(p.responseAt, 9);
      expect(p.clicks.every((c, i) => Math.abs(c.t - i * beat) < 1e-9)).toBe(true);
      expect(p.clicks.some((c) => (c as { soft?: boolean }).soft || (c as { silent?: boolean }).silent)).toBe(false);
      expect(p.responseEnd).toBeGreaterThan(p.clicks.at(-1)!.t);
    }
  });

  it('the old run started its first measured click at once: there is a count-in before it now', () => {
    expect(latencyPlan().countIn).toBeGreaterThanOrEqual(4);
    expect(latencyPlan().responseAt).toBeGreaterThanOrEqual(4 * beat - 1e-9);
  });

  it('keys pressed during the count-in never count; the run’s own clicks give the delay', () => {
    const p = latencyPlan();
    const first = 5000; // the heard time of the run's first click (what playTimeline resolves with)
    const run = Array.from({ length: CAL_CLICKS }, (_, i) => first + i * beat * 1000);
    const early = Array.from({ length: p.countIn }, (_, k) => first - (p.countIn - k) * beat * 1000 + 300); // a key at the wrong moment in the count-in
    const r = latencyFrom(first, [...early, ...run.map((t) => t + 40)], CAL_BPM, p.skip)!;
    expect(r.ok).toBe(true);
    expect(r.ms).toBe(40);
    expect(r.n).toBe(CAL_CLICKS - CAL_WARMUP);
    // only count-in keys: nothing measured
    expect(latencyFrom(first, early, CAL_BPM, p.skip)).toBeNull();
  });

  it('the screen says so: the count-in line first, the clicks’ count only once the run itself is on', () => {
    const run = (beatNow: number, lang: 'en' | 'he' = 'en') => renderToStaticMarkup(h(GateBody, { lang, src: 'midi', state: 'run', beat: beatNow, countIn: 4, res: null, late: false, onRun: () => {}, onTap: () => {}, onSkip: () => {} }));
    const c = run(1);
    expect(c).toContain('Count-in. Come in after it');
    expect(c).not.toContain('data-lat-count');
    expect(c).toContain('data-lat-pad="1"');
    const w = run(5);
    expect(w).toContain('first 4 clicks are a warm-up');
    expect(w).toContain('2 / 16');
    expect(run(12)).toContain('Keep going, right on the click.');
    expect(run(1, 'he')).toContain('ספירה. נכנסים אחריה');
    expect(renderToStaticMarkup(h(GateBody, { lang: 'en', src: 'mic', state: 'idle', beat: -1, res: null, late: false, onRun: () => {}, onTap: () => {}, onSkip: () => {} }))).toContain('A count-in, then 16 clicks');
  });

  it('source guard: the run is built from the plan (no loop of its own), and no old calibration styles remain', () => {
    const s = readFileSync('src/ui/LatencyCalibrate.tsx', 'utf8');
    expect(s).toMatch(/latencyPlan\(BPM\)/);
    expect(s).not.toMatch(/Array\.from\(\{ length: N \}/);
    expect(s).not.toMatch(/<button|<input|<select/);
    for (const f of ['features.css', 'kit.css', 'v2.css', 'studio.css', 'themes.css', 'games.css']) {
      const css = readFileSync(`src/${f}`, 'utf8');
      expect(css, f).not.toMatch(/\.latency-cal|\.latency-gate|\.lg-count|\.lg-done|\.lat-current|\.lat-result/);
    }
  });
});
