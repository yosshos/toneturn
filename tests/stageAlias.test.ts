// Owner 2026-12-17: broken thirds showed as never practised — 19 of 26 takes carried key-session stage ids (the left hand,
// one octave, both hands: `k-sharm:hl-3b:8:L:op0`) that no catalogue level read. practice/stageAlias.ts reads a staged id
// as its level's item for played-ness (read time; stored ids never rewritten; the pass stays the item's own).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, levelDrills, levelProgress, specDrills } from '../src/engine/drills/plan';
import { keySessionLadder } from '../src/engine/drills/stages';
import { catalogueIdOf, isCatalogueId } from '../src/engine/practice/stageAlias';
import { newItem } from '../src/engine/drills/ladder';
import type { ItemState } from '../src/engine/drills/types';

const P = families('piano');
const play = (id: string): ItemState => ({ ...newItem({ itemId: id, spec: { family: id.split(':')[0], key: Number(id.split(':')[2]), hands: 'L' }, startBpm: 40 } as never), takes: 2, cleanBpm: 30, last: '2026-12-10T10:00:00.000Z' });

describe('stage ids resolve to catalogue levels', () => {
  it('every id the key-session planner emits (piano, guitar, bass, every tier, major and minor) resolves to a catalogue item', () => {
    const bad: string[] = [];
    let n = 0;
    for (const inst of ['piano', 'guitar', 'bass'] as const)
    for (const group of ['major', 'minor'] as const)
      for (let tier = 0; tier <= 8; tier++)
        for (const root of [0, 5]) {
          const lad = keySessionLadder(families(inst), root, group, tier, {}, { instrument: inst, now: Date.UTC(2026, 11, 10, 12) });
          for (const l of lad?.levels ?? [])
            for (let k = 0; k < l.specs.length; k++)
              for (const d of specDrills(l, k, 'fifths-up')) {
                n++;
                const c = catalogueIdOf(d.itemId);
                if (!c) bad.push(d.itemId);
                else expect(c.split(':')[2], d.itemId).toBe(d.itemId.split(':')[2]); // the same key
              }
        }
    expect(n).toBeGreaterThan(100);
    expect([...new Set(bad)]).toEqual([]);
  });

  it('the owner forms: the 3rds level reads left-hand, both-hands and one-octave takes as played', () => {
    const lvl = P.find((f) => f.id === 'k-sharm')!.levels.find((l) => l.id === 'k-sharm-3')!;
    const cat = levelDrills(lvl, 'fifths-up').find((d) => d.spec.key === 4 && (d.spec as { option?: number }).option === 0)!.itemId;
    expect(cat).toBe('k-sharm:hl-3b:4:R:op0');
    for (const id of ['k-sharm:hl-3b:4:L:op0', 'k-sharm:hl-3b:4:RL:op0', 'k-sharm:hl-3b:4:R:o1:op0']) {
      expect(isCatalogueId(id), id).toBe(false);
      expect(catalogueIdOf(id), id).toBe(cat);
      const p = levelProgress(lvl, { [id]: play(id) }, 'fifths-up');
      expect(p.played, id).toBe(1);
      expect(p.passed).toBe(0);
    }
    expect(levelProgress(lvl, {}, 'fifths-up').played).toBe(0);
    // the thirds-together level (hl-3t) reads its own staged forms, never the 3rds level's
    expect(catalogueIdOf('k-sharm:hl-3t:4:L:op0')!.startsWith('k-sharm:hl-3t:4:')).toBe(true);
  });
});
