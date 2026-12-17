// The closed index answers "does any item of this level hold a clean take" from the clean ids alone (drills freeze, cold open):
// it relies on every item id starting with "<spec family>:<spec kind>:". This pins the convention over every catalogue level.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';

describe('item ids start with "family:kind:" of their spec', () => {
  it('every spec of every level of every instrument catalogue (first key)', () => {
    const bad: string[] = [];
    let n = 0;
    for (const inst of ['piano', 'guitar', 'bass', 'drums', 'voice'] as const) {
      let fams;
      try { fams = families(inst as never); } catch { continue; }
      for (const f of fams)
        for (const l of f.levels)
          l.specs.forEach((sp, k) => {
            const d = specDrills(l, k, 'fifths-up')[0];
            if (!d) return;
            n++;
            const s = sp as { family: string; kind?: string };
            if (!d.itemId.startsWith(`${s.family}:${s.kind}:`)) bad.push(`${l.id}: ${d.itemId}`);
          });
    }
    expect(n).toBeGreaterThan(5000);
    expect(bad.slice(0, 10)).toEqual([]);
  }, 300000);
});
