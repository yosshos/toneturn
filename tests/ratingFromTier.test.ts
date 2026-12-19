// The piano path rating is derived from the content tier (docs/AUDIT-RATING-TIER.md, 2026-12-19; owner rule
// one-source-derived; SPEC-HARMONY-ORDER D1 / R5: the order of record is (level, rating)). Every piano level's rating sits
// in its tier's band, no placement table holds a rating outside it, and the frozen in-tier offsets (inTierOffset.ts) only
// cover levels with a spec tier, inside their band's width.
import { describe, expect, it } from 'vitest';
import { catalog } from '../src/engine/drills/generate';
import { contentTierOf } from '../src/engine/contentTier';
import { tierOfRating } from '../src/engine/drills/tiers';
import { KEYS_LEVEL_DIFF, PATH_CAP, pianoRating, placedPianoRating, stepCatalogue } from '../src/engine/path';
import { LEVEL_PLACEMENT, tierBase } from '../src/engine/levelPlacement';
import { IN_TIER_OFFSET } from '../src/engine/inTierOffset';
import { techDifficulty } from '../src/engine/ladderFacts';

const PIANO = catalog().flatMap((f) => f.levels.map((l) => l.id));
const width = (t: number) => (t >= 9 ? PATH_CAP - tierBase(9) : tierBase(t + 1) - tierBase(t));

describe('the piano path rating is derived from the content tier', () => {
  it('every piano level is rated in its content tier\'s band (beyond Level 8 in the Level 8 band)', () => {
    const off: string[] = [];
    for (const id of PIANO) {
      const c = contentTierOf(id);
      const r = pianoRating(id)!;
      if (!c || tierOfRating(r) !== Math.min(8, c.tier)) off.push(`${id} T${c?.tier} ${r}`);
    }
    expect(off).toEqual([]);
  });
  it('the path and the level test read that rating', () => {
    const steps = new Map(stepCatalogue().map((s) => [s.id, s.difficulty] as const));
    for (const id of PIANO) {
      expect(steps.get(`tech:${id}`), id).toBe(pianoRating(id));
      expect(techDifficulty(id), id).toBe(pianoRating(id));
    }
  });
  it('no placement table rates a piano level with a spec tier outside its band (the old layer is gone)', () => {
    const off: string[] = [];
    for (const id of PIANO) {
      const c = contentTierOf(id);
      if (!c || c.source === 'derived') continue;
      for (const [name, r] of [['LEVEL_PLACEMENT', LEVEL_PLACEMENT[id]], ['KEYS_LEVEL_DIFF', KEYS_LEVEL_DIFF[id]]] as const)
        if (r !== undefined && tierOfRating(Math.min(PATH_CAP, r)) !== Math.min(8, c.tier)) off.push(`${name} ${id} ${r} T${c.tier}`);
      if (IN_TIER_OFFSET[id] === undefined && tierOfRating(placedPianoRating(id)!) !== Math.min(8, c.tier)) off.push(`index ${id}`);
    }
    expect(off).toEqual([]);
  });
  it('the frozen in-tier offsets: spec-tier piano levels only, inside the band, never a table entry beside them', () => {
    const piano = new Set(PIANO);
    for (const [id, o] of Object.entries(IN_TIER_OFFSET)) {
      const c = contentTierOf(id);
      expect(piano.has(id), id).toBe(true);
      expect(c && c.source !== 'derived', id).toBe(true);
      expect(o >= 0 && o < width(Math.min(9, c!.tier)), id).toBe(true);
      expect(LEVEL_PLACEMENT[id], id).toBeUndefined();
      expect(KEYS_LEVEL_DIFF[id], id).toBeUndefined();
    }
  });
});
