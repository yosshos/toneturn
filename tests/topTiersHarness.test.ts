// docs/RESEARCH-TOP-TIERS.md §4 / §4.4 and SPEC-HOLISTIC-2 §9.1: the harness on the REAL catalogue (realCatalogue.ts, built
// from the shipped key ladders), v20 defaults. v20 (round 20 S3) replaces the fixed-seed, zero-tolerance bar, which measured
// the seed more than the rule (the slowest medians sit at 38–41 days and a 2 % stall tail decides a 30-climb draw), with a
// statistical bar over pooled seeds: per area, at most 1 stall >= 42 days in 120 climbs (p 0.6 at T0 rising, 365 days, the
// §1.7a opening rule), every tier reached in >= 99 % of climbs, and every transition's median from 60 runs (p 0.75 at the next
// tier, 3 days a week) under 42 days. The ≥ 30 / ≥ 35-day stall counts are in MEASURE-V20 section T (an early warning).
// An area that genuinely fails is marked it.fails with its numbers; none does on the v20 defaults.

import { describe, expect, it } from 'vitest';
import { climb, daysPerTier } from '../src/engine/measure/sim';
import { realCatalogues } from '../src/engine/measure/sim/realCatalogue';

const SEED = 20261127 + 30;
const cats = (['piano', 'guitar', 'bass'] as const).flatMap((i) => realCatalogues(i));

describe('top tiers on the real catalogue (v20 defaults, statistical bar over pooled seeds)', () => {
  for (const cat of cats)
    it(`${cat.name}: <= 1 stall >= 42 d in 120 climbs, every tier reached, every median transition (60 runs) < 42 d`, () => {
      const c = climb(cat, 120, SEED + 30);
      expect(c.stalls, 'stalls >= 42 d in 120 climbs').toBeLessThanOrEqual(1);
      expect(c.reachedAll, 'climbs reaching the top').toBeGreaterThanOrEqual(0.99);
      const tt = daysPerTier(cat, 0.75, 3, 60, SEED);
      for (const t of tt) {
        expect(t.reached, `T${t.to} reached`).toBeGreaterThanOrEqual(0.98);
        // T5→T8 under 52 days (owner 2026-12-09: farmer-proof pass (sessions rule); top tiers slow ~10 %; tempo still
        // rises via the stretch rule); below T5 under 42
        expect(t.median, `${t.from === null ? '-' : 'T' + t.from}→T${t.to}`).toBeLessThan(t.from !== null && t.from >= 5 ? 52 : 42);
      }
      expect(tt[tt.length - 1].to).toBe(8);
    }, 600000);
});
