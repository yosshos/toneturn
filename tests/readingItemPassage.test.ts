// The excerpt selection step wired into the reading items (engine/reading/itemPassage.ts): the item keeps its identity,
// tempo ladder and target; only the passage changes, to an excerpt in its key when one is left, else its own.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { DEFAULT_DRILL_SETTINGS, type DrillSpec } from '../src/engine/drills/types';
import { readingItemPassage, readingLevelOfKind, stageOfLength } from '../src/engine/reading/itemPassage';
import { stageBars } from '../src/engine/reading/ladder';

const levels = familyById('k-read')!.levels;
const pool = levels.slice(0, 6).flatMap((lv) => levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder)).filter((d) => d.beats >= 4 * (d.meter || 4));
const item = (levelIdx: number, key: number, salt?: string, spec = 0) => generate({ ...levels[levelIdx].specs[spec], key, ...(salt ? { salt } : {}) } as DrillSpec);

describe('reading item passage', () => {
  it('the graded reading kinds map to their level', () => {
    expect(readingLevelOfKind('kr-five')).toBe(1);
    expect(readingLevelOfKind('kr-acc')).toBe(3);
    expect(readingLevelOfKind('echo-note')).toBeNull();
  });

  it('the stage is the longest that fits the item passage', () => {
    expect(stageOfLength(3, stageBars(3, 'c'))).toBe('c');
    expect(stageOfLength(3, 1)).toBe('a');
  });

  it('a salted take shows an excerpt in its key; id, spec, start tempo and target stay', () => {
    const d = item(1, 2, 's1');
    const target = itemTargetBpm(d);
    const r = readingItemPassage(d, { exercises: pool, own: new Set(), seen: new Set() });
    expect(r.source).not.toBeNull();
    expect(r.drill.itemId).toBe(d.itemId);
    expect(r.drill.spec).toEqual(d.spec);
    expect(r.drill.startBpm).toBe(d.startBpm);
    expect(itemTargetBpm(r.drill)).toBe(target);
    expect(r.drill.keySig).toBe('D');
    expect(r.drill.goal.marks).toBe(false);
  });

  it('every reading step in every key: the served passage keeps the item\'s key signature and mode (audit 2026-12-22)', () => {
    const all = levels.flatMap((lv) => levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder)).filter((d) => d.beats >= 4 * (d.meter || 4));
    const byId = new Map(all.map((d) => [d.itemId, d]));
    let minors = 0;
    const bad: string[] = [];
    for (const lv of levels)
      for (const spec of lv.specs)
        for (let key = 0; key < 12; key++)
          for (const salt of ['a', 'b', 'c']) {
            const d = generate({ ...spec, key, salt } as DrillSpec);
            const r = readingItemPassage(d, { exercises: all, own: new Set(), seen: new Set() });
            if (r.source === null) continue;
            if (d.spec.minor) minors++;
            if (r.drill.keySig !== d.keySig) bad.push(`${d.itemId} ${salt}: ${r.drill.keySig}, wants ${d.keySig}`);
            if (!!byId.get(r.source.slice(3))?.spec.minor !== !!d.spec.minor) bad.push(`${d.itemId} ${salt}: other mode (${r.source})`);
            if (d.spec.minor && !r.drill.sharps?.includes((key + 11) % 12)) bad.push(`${d.itemId} ${salt}: leading tone not raised`);
          }
    expect(minors).toBeGreaterThan(0);
    expect(bad.slice(0, 8)).toEqual([]);
  });

  it('an unsalted item, or none left (own / seen), keeps its own passage', () => {
    const plain = item(1, 2);
    expect(readingItemPassage(plain, { exercises: pool, own: new Set(), seen: new Set() }).drill).toBe(plain);
    const d = item(1, 2, 's2');
    const seen = new Set(pool.map((x) => `ex:${x.itemId}`));
    expect(readingItemPassage(d, { exercises: pool, own: new Set(), seen }).drill).toBe(d);
    const own = new Set(pool.map((x) => x.itemId));
    expect(readingItemPassage(d, { exercises: pool, own, seen: new Set() }).drill).toBe(d);
  });

  it('a one-hand item reads only its hand of the excerpt', () => {
    const lv = levels[0];
    const ri = lv.specs.findIndex((s) => s.hands === 'R');
    if (ri < 0) return;
    const d = item(0, 7, 's3', ri);
    const r = readingItemPassage(d, { exercises: pool, own: new Set(), seen: new Set() });
    expect(r.drill.notes.every((n) => n.hand === 'R')).toBe(true);
  });
});
