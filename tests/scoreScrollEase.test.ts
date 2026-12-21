import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { scrollEase, scrollEaseMs, SCROLL_MS } from '../src/ui/ScoreView';

// Coordinator 2026-12-21 (scoreFollow at 390 px: the browser's smooth scroll moved the score box 86 px between two samples
// 40 ms apart): the shared staff still moves one system at a time, the next line in view below, in a calm ease of its own.
describe('the score box follows the take in a calm ease (one system at a time)', () => {
  const ease = scrollEase;
  it('never moves more than ~60 px in 40 ms, for a phone system or a tall desktop one', () => {
    for (const dist of [60, 120, 180, 240, 320, 420, 560]) {
      const ms = scrollEaseMs(dist);
      expect(ms).toBeGreaterThanOrEqual(SCROLL_MS);
      let worst = 0;
      for (let t = 0; t + 40 <= ms; t += 4) worst = Math.max(worst, dist * (ease((t + 40) / ms) - ease(t / ms)));
      expect(worst, `${dist} px in ${ms} ms`).toBeLessThanOrEqual(45);
    }
  });
  it('a phone system (~200 px) takes about a third of a second', () => {
    expect(scrollEaseMs(200)).toBeGreaterThanOrEqual(300);
    expect(scrollEaseMs(200)).toBeLessThanOrEqual(400);
    // starts and ends at rest, continuous, never backwards
    expect(scrollEase(0)).toBe(0);
    expect(scrollEase(1)).toBeCloseTo(1, 9);
    for (let k = 0; k < 1; k += 0.01) expect(scrollEase(k + 0.01)).toBeGreaterThanOrEqual(scrollEase(k));
  });
  it('the box is moved by its own ease (never the browser smooth scroll), at once on reduced motion or a jump', () => {
    const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(sv).not.toMatch(/behavior: instant \? 'instant' : 'smooth'/);
    expect(sv).toMatch(/prefers-reduced-motion: reduce/);
    expect(sv).toMatch(/box\.scrollTop = from \+ \(top - from\) \* scrollEase\(k\);/);
  });
});
