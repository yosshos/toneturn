// The dev fake take (window.__fakeTake = 'clean', e2e and screenshots) is truly clean on the bass shift items: it used
// to release each note 40 ms early, which read as "silence before the shifts" (shiftGap 40 / 60 ms).
import { describe, expect, it } from 'vitest';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { fakeTake } from '../src/ui/fakeTake';
import type { GuitarTakeMetrics } from '../src/engine/drills/guitarAnalyze';

const CAL = { latencyMs: 0, velMin: 20, velMax: 120 };

describe('the clean fake take on the bass shift items', () => {
  it('reports no silence before the shifts', () => {
    let n = 0;
    for (const f of families('bass'))
      for (const lv of f.levels)
        for (const spec of lv.specs) {
          const d = generate({ ...spec, key: Array.isArray(lv.keys) ? lv.keys[0] : 0 } as never);
          if (!d.goal?.bass?.shiftGap) continue;
          n++;
          // at the target tempo and down the tempo ladder
          for (const bpm of [itemTargetBpm(d), Math.round(itemTargetBpm(d) * 0.6)]) {
            const m = fakeTake(d, bpm, CAL, 'clean').m as GuitarTakeMetrics;
            expect(m.guitar?.bass?.shiftGap, `${lv.id} at ${bpm}`).not.toBeUndefined();
            const gap = (m.guitar?.factors ?? []).filter((x) => /shifts/.test(x.en)).map((x) => x.en);
            expect(gap, `${lv.id} at ${bpm}`).toEqual([]);
          }
        }
    expect(n).toBeGreaterThan(5);
  });
});
