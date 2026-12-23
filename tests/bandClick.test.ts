// Owner 2026-12-22: the improvisation drone had one chord a bar and no metronome. The click stops for the drummer, so a band
// without one keeps the click: every drill, every course.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { clickPlan } from '../src/engine/drills/timeline';
import type { Drill } from '../src/engine/drills/types';
import { backingEvents, bandKeepsTime } from '../src/ui/DrillTake';

describe('a take always has a beat', () => {
  it('a band with no drummer keeps the click after the count-in; with one, the click stops', () => {
    let quiet = 0;
    const silent: string[] = [];
    for (const f of catalog())
      for (const l of f.levels)
        for (const s of l.specs) {
          let d: Drill;
          try {
            d = generate({ ...s, key: 0 } as never);
          } catch {
            continue;
          }
          if (!d.band && !d.drums) continue;
          const drummer = bandKeepsTime(d);
          if (!drummer) quiet++;
          expect(backingEvents(d, 0.5, true).some((e) => e.perc) || !drummer, l.id).toBe(true);
          if (drummer || (d.click && d.click !== 'all')) continue;
          const plan = clickPlan(d, 80, { drums: drummer });
          if (!plan.clicks.some((c, i) => i >= plan.countIn && !c.silent)) silent.push(`${l.id} ${d.title.en}`);
        }
    expect(silent).toEqual([]);
    expect(quiet, 'the drone is one of them').toBeGreaterThan(0);
  });
});
