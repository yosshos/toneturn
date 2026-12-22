// Measured 2026-12-22 (production build): App's first render generated the exercises of every piano area in one main-thread
// task (2.4–5 s). The start now builds them in small steps first (ui/bootWarm.ts), so the render generates nothing more.
import { describe, expect, it, vi } from 'vitest';
const gens = vi.hoisted(() => ({ n: 0 }));
vi.mock('../src/engine/drills/generate', async (orig) => {
  const m = await orig<typeof import('../src/engine/drills/generate')>();
  return { ...m, generate: (...a: Parameters<typeof m.generate>) => (gens.n++, m.generate(...a)) };
});
import '../src/engine/topics';
import { bootSteps, runBoot } from '../src/ui/bootWarm';
import { matrixInst, matrixTierOf, pianoGatesOf } from '../src/ui/todayTech';
import { drillSettingsOf } from '../src/ui/drillSettings';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { DEFAULT_SETTINGS, type Settings } from '../src/storage/progress';
import type { ItemState } from '../src/engine/drills/types';

const settings = { ...DEFAULT_SETTINGS, courses: ['keys'], activeCourse: 'keys' } as unknown as Settings;
const items = (): Record<string, ItemState> => {
  const out: Record<string, ItemState> = {};
  for (const l of families('piano').find((f) => f.id === 'scales')!.levels.slice(0, 4))
    for (const d of specDrills(l, 0, 'fifths-up')) out[d.itemId] = { ...newItem(d), takes: 4, cleanBpm: itemTargetBpm(d), last: '2026-12-20', passLog: ['2026-12-18', '2026-12-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) } as ItemState;
  return out;
};

describe('the start in slices', () => {
  it('the gates of the first render find everything built, for a new learner and one with a history', async () => {
    for (const its of [{}, items()]) {
      let most = 0;
      let steps = 0;
      for (const step of bootSteps(settings, its, {})) {
        const g = gens.n;
        step();
        steps++;
        most = Math.max(most, gens.n - g);
      }
      expect(steps).toBeGreaterThan(100);
      expect(most, 'drills generated in one step').toBeLessThanOrEqual(60);
      const g0 = gens.n;
      const ds = drillSettingsOf(settings);
      expect(matrixInst(ds.instrument)).toBe('piano');
      pianoGatesOf(settings, ds, { ...its }, {});
      matrixTierOf(settings, ds, { ...its }, {});
      expect(gens.n - g0, 'drills left to the render').toBe(0);
    }
  }, 120_000);
  it('nothing outside an instrument course; the page gets the thread back; a failing step never stops the start', async () => {
    expect([...bootSteps({ ...settings, activeCourse: 'ear' } as Settings, {}, {})]).toEqual([]);
    let pauses = 0;
    let ran = 0;
    const busy = () => { const t = performance.now(); while (performance.now() - t < 25); ran++; };
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await runBoot([busy, busy, () => { throw new Error('one bad step'); }, busy, busy], async () => void pauses++);
    err.mockRestore();
    expect(ran).toBe(4);
    expect(pauses).toBeGreaterThanOrEqual(2);
  });
});
