// Load speed 2: the shared catalogues and the first-render fast paths give exactly what the uncached builders give.
import { describe, expect, it } from 'vitest';
import { buildCatalog, catalog } from '../src/engine/drills/generate';
import { buildGuitarCatalog, guitarCatalog } from '../src/engine/drills/guitar';
import { harmGoal, harmPlan } from '../src/engine/drills/headDrills';
import { itemFamilies, levelDrills, levelStars } from '../src/engine/drills/plan';
import type { ItemState } from '../src/engine/drills/types';

describe('shared catalogues', () => {
  it('catalog() is built once and equals a fresh build', () => {
    expect(catalog()).toBe(catalog());
    expect(catalog()).toEqual(buildCatalog());
  });
  it('guitarCatalog() is built once and equals a fresh build', () => {
    expect(guitarCatalog()).toBe(guitarCatalog());
    expect(guitarCatalog()).toEqual(buildGuitarCatalog());
  });
});

describe('harmable without the model path', () => {
  it('every k-harm item the catalogue keeps sets in all 12 keys with its full plan', () => {
    const fam = catalog().find((f) => f.id === 'k-harm')!;
    const specs = fam.levels.flatMap((l) => l.specs).filter((s) => s.kind !== 'hm-mel');
    expect(specs.length).toBeGreaterThan(10);
    for (const s of specs)
      for (let key = 0; key < 12; key++) {
        const full = harmPlan({ ...s, key });
        expect(harmGoal({ ...s, key }).goal).toEqual(full.goal);
      }
  }, 120000);
});

describe('levelStars fast path', () => {
  it('every item of every level starts with one of its specs\' families (the fast path is exact)', () => {
    const bad: string[] = [];
    for (const f of [...catalog(), ...guitarCatalog()])
      for (const lv of f.levels) {
        const fams = new Set(lv.specs.map((s) => s.family as string));
        // drills perf (passableKinds): every item also starts "family:kind:" of one of the level's specs
        const kinds = lv.specs.map((s) => `${s.family}:${String(s.kind)}:`);
        for (const d of levelDrills(lv, 'fifths-up')) if (!fams.has(d.itemId.slice(0, d.itemId.indexOf(':'))) || !kinds.some((k) => d.itemId.startsWith(k))) bad.push(`${lv.id} ${d.itemId}`);
      }
    expect(bad).toEqual([]);
  }, 600000);
  it('no items: 0 stars; an item of the family: the level is read', () => {
    const lv = catalog().find((f) => f.id === 'scales')!.levels[0];
    expect(levelStars(lv, {}, 'fifths-up')).toBe(0);
    const d = levelDrills(lv, 'fifths-up')[0];
    const day = (n: number) => `2026-11-0${n}T10:00:00.000Z`;
    const st = { itemId: d.itemId, family: 'scales', key: d.spec.key, hands: 'R', cleanBpm: 200, goalBpm: 200, streak: 3, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 3, last: day(3), history: [1, 2, 3].map((n) => ({ at: day(n), bpm: 200, cv: 0 })) } as ItemState;
    expect(levelStars(lv, { [d.itemId]: st }, 'fifths-up')).toBeGreaterThan(0);
  });
  it('itemFamilies follows a map that gained a key', () => {
    const items: Record<string, ItemState> = { 'scales:scale:0:R': {} as ItemState };
    expect([...itemFamilies(items)]).toEqual(['scales']);
    items['g-scales:penta:0:R'] = {} as ItemState;
    expect([...itemFamilies(items)].sort()).toEqual(['g-scales', 'scales']);
  });
});
