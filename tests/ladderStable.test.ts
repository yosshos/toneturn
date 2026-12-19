// A level's path rating is its own: adding a level to a family moves no other level (2026-12-19). Before, an index-placed
// level's rating depended on the family's live level count, so appending a level re-spaced every level before it:
// fingers-3 fell from 840 to 826 (under PAST_FIRST_STEPS) when tremolo was added, and arpeggios, accomp and scales were
// squeezed by their canon-gap levels. The pins below are the ratings and tiers the four families had before those merges
// (commit 251cbc217, the parent of the canon-gap merge 2634b9c8d). Re-pinned 2026-12-19 (docs/AUDIT-RATING-TIER.md): the 47
// levels whose rating lay outside their content tier's band now sit in it (path.ts pianoRating); every tier is unchanged.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { catalog } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { DRUM_LATER, indexRating, KEYS_LATER, PATH_CAP, stepCatalogue } from '../src/engine/path';
import { DRUM_STAGGER, LEVEL_PLACEMENT, tierBase } from '../src/engine/levelPlacement';
import { KEYS_LEVEL_DIFF } from '../src/engine/path';
import { contentTierOf } from '../src/engine/contentTier';
import { familyInstrumentOf } from '../src/engine/registry/owner';
import { tierOfRating } from '../src/engine/drills/tiers';
import PRE from './fixtures/ladderPre1219.json';

const catalogIds = new Set(catalog().flatMap((f) => f.levels.map((l) => l.id)));
const ratings = (): Record<string, number> => Object.fromEntries(stepCatalogue().filter((s) => s.ladder).map((s) => [s.id, s.difficulty]));

describe('a level\'s rating does not depend on the levels added after it', () => {
  afterEach(() => { vi.doUnmock('../src/engine/drills/generate'); vi.doUnmock('../src/engine/drills/guitar'); vi.resetModules(); });

  it('appending a level to every family (piano, bass, drums, guitar) changes no existing level', async () => {
    const before = ratings();
    vi.resetModules();
    const extra = <T extends { levels: { id: string; level: number }[]; id: string }>(f: T): T => {
      const last = f.levels[f.levels.length - 1];
      return { ...f, levels: [...f.levels, { ...last, id: `${f.id}-999`, level: 999 }] };
    };
    vi.doMock('../src/engine/drills/generate', async (orig) => { const a = await orig<typeof import('../src/engine/drills/generate')>(); return { ...a, catalog: () => a.catalog().map(extra) }; });
    vi.doMock('../src/engine/drills/guitar', async (orig) => { const a = await orig<typeof import('../src/engine/drills/guitar')>(); return { ...a, guitarCatalog: () => a.guitarCatalog().map(extra) }; });
    const { stepCatalogue: grown } = await import('../src/engine/path');
    const after = Object.fromEntries(grown().filter((s) => s.ladder).map((s) => [s.id, s.difficulty]));
    expect(Object.keys(after).filter((id) => id.endsWith('-999')).length).toBeGreaterThan(40);
    const moved = Object.keys(before).filter((id) => after[id] !== before[id]).map((id) => `${id} ${before[id]} -> ${after[id]}`);
    expect(moved).toEqual([]);
  }, 60000);

  it('no level is placed by its index past the cap: a level that would be gets its own rating (its tier band)', () => {
    const over: string[] = [];
    const check = (id: string, family: string, i: number, later: number, stagger: number, guitarGrade: boolean) => {
      if (LEVEL_PLACEMENT[id] !== undefined || KEYS_LEVEL_DIFF[id] !== undefined || guitarGrade) return;
      // a piano level with a spec tier is placed by that tier (path.ts pianoRating; an index past the cap is no place there)
      if (catalogIds.has(id) && contentTierOf(id)?.source !== 'derived') return;
      const raw = indexRating(family, i, later) + stagger;
      if (raw > PATH_CAP) over.push(`${id} (${raw})`);
    };
    for (const f of catalog()) f.levels.forEach((lv, i) => check(lv.id, f.id, i, KEYS_LATER[f.id] ?? 0, 0, false));
    for (const f of guitarCatalog()) {
      const inst = familyInstrumentOf(f.instruments);
      f.levels.forEach((lv, i) => check(lv.id, f.id, i, DRUM_LATER[f.id] ?? 0, inst === 'drums' ? DRUM_STAGGER[f.id] ?? 0 : 0, inst === 'guitar' && (lv as { grade?: number }).grade !== undefined));
    }
    expect(over).toEqual([]);
  });
});

describe('the scales, arpeggios, accompaniment and fingers levels keep their pre-canon-gaps rating and tier', () => {
  const now = ratings();
  const pre = PRE as unknown as Record<string, [number, number]>;
  it('every pre-existing level of the four families: same rating, same tier', () => {
    const changed: string[] = [];
    for (const [id, [r, t]] of Object.entries(pre)) {
      const ref = id.slice(5);
      const tier = contentTierOf(ref)?.tier;
      if (now[id] !== r || tier !== t) changed.push(`${id}: rating ${r} -> ${now[id]}, tier ${t} -> ${tier}`);
    }
    expect(changed).toEqual([]);
    expect(Object.keys(pre).length).toBeGreaterThan(80);
  });
  it('the new levels of today sit in their declared tier band', () => {
    const fresh = Object.keys(now).filter((id) => /^tech:(arpeggios-(2[4-9]|3[01])|scales-4[12]|accomp-(2[1-9]|3[0-7])|fingers-(19|20))$/.test(id));
    expect(fresh.length).toBe(8 + 2 + 17 + 2);
    for (const id of fresh) {
      const tier = contentTierOf(id.slice(5))!.tier;
      expect(tierOfRating(now[id]), id).toBe(tier);
      expect(now[id], id).toBeGreaterThanOrEqual(tierBase(tier));
    }
  });
});
