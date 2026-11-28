// docs/RESEARCH-TOP-TIERS.md §4 / §4.4: the §9.1 harness on the REAL catalogue (realCatalogue.ts, built from the shipped
// key ladders), v16 defaults (the tier guard at P >= 0.9): every area climbs to T8 with no stall >= 42 days, and no
// median transition reaches 42 days (p 0.75, 3 days a week). The report's seed.

import { describe, expect, it } from 'vitest';
import { climb, daysPerTier } from '../src/engine/measure/sim';
import { realCatalogues } from '../src/engine/measure/sim/realCatalogue';

const SEED = 20261127 + 30;
const cats = (['piano', 'guitar', 'bass'] as const).flatMap((i) => realCatalogues(i));

describe('top tiers on the v16 harness (real catalogue)', () => {
  for (const cat of cats)
    it(`${cat.name}: every tier reached within 365 days, no stall >= 42 d, every median transition < 42 d`, () => {
      const c = climb(cat, 30, SEED + 30);
      expect(c.stalls, 'stalls').toBe(0);
      expect(c.reachedAll, 'reached all').toBe(1);
      expect(c.worstStall).toBeLessThan(42);
      const tt = daysPerTier(cat, 0.75, 3, 20, SEED);
      for (const t of tt) {
        expect(t.reached, `T${t.to} reached`).toBe(1);
        expect(t.median, `${t.from === null ? '-' : 'T' + t.from}→T${t.to}`).toBeLessThan(42);
      }
      expect(tt[tt.length - 1].to).toBe(8);
    }, 120000);
});
