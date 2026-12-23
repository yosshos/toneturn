// Owner 2026-12-22: "triads on every degree" (triplets) at ♩30 sounded like 3 over 4: the soft click under a slow beat was
// in eighths. Every piano drill: the click between two beats never falls where the notes of that beat do not.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { beatParts, clickPlan, hasTimeline } from '../src/engine/drills/timeline';
import { STEP_SUB } from '../src/engine/subAreas';
import type { Drill } from '../src/engine/drills/types';

const near = (a: number, b: number) => Math.abs(a - b) < 0.03;
describe('the soft click of a slow beat follows the notes', () => {
  it('his exercise: thirds, in the count-in too', () => {
    const d = generate({ family: 'k-sharm', kind: 'hl-ta', key: 0, hands: 'R', option: 0 } as never);
    const p = clickPlan(d, 30, {});
    expect(p.sub.slice(0, 4).map((t) => Math.round(t * 100) / 100)).toEqual([0.67, 1.33, 2.67, 3.33]);
    expect(clickPlan(d, 66, {}).sub).toEqual([]);
  });
  it('eighths keep halves; both at once: no click between; swung eighths: thirds', () => {
    const n = (...b: number[]) => ({ notes: b.map((beat) => ({ beat })) });
    expect(beatParts(n(0, 0.5, 1, 1.5))(0)).toBe(2);
    expect(beatParts(n(0, 1, 2))(1)).toBe(2);
    expect(beatParts(n(0, 1 / 3, 0.5, 2 / 3))(0)).toBe(1);
    expect(beatParts({ ...n(0, 0.5), spec: { swing: true } })(0)).toBe(3);
  });
  it('no piano drill has eighths clicked under its triplets, or thirds under its straight eighths', () => {
    const bad = new Set<string>();
    for (const f of catalog())
      for (const l of f.levels) {
        if (!STEP_SUB[l.id]) continue;
        for (const s of l.specs) {
          let d: Drill;
          try {
            d = generate({ ...s, key: 0 } as never);
          } catch {
            continue;
          }
          if (hasTimeline(d) || d.groups || d.spec.swing) continue;
          const p = clickPlan(d, 30, {});
          for (const t of p.sub) {
            const beat = t / 2 - p.countIn;
            if (beat < 0) continue;
            const b = Math.floor(beat);
            const inside = d.notes.map((x) => x.beat - b).filter((x) => x > 0.03 && x < 0.97);
            const f1 = beat - b;
            if (near(f1, 0.5) && inside.some((x) => near(x, 1 / 3) || near(x, 2 / 3))) bad.add(l.id);
            if (!near(f1, 0.5) && inside.some((x) => near(x, 0.5) || near(x, 0.25))) bad.add(l.id);
          }
        }
      }
    expect([...bad]).toEqual([]);
  });
});
