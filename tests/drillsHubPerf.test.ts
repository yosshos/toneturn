// Drills perf (2026-12-04): the drills hub's faster reads give exactly what the plain ones give ג€” the level's "done"
// with its early exit and its families shortcut, the cached level lists, every family's key strip at once, the lick
// pool read in one pass ג€” and the hub's card numbers for a long piano history stay fast.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, LEVEL_DONE_STARS, levelDone, levelDrills, levelStars, passableKinds, specDrills } from '../src/engine/drills/plan';
import { familyLevel, newItem } from '../src/engine/drills/ladder';
import { hubFamilyLevel } from '../src/engine/drills/offerLevel';
import { skillKeysByFamily, skillKeysOf } from '../src/engine/analysis/keyMastery';
import { lickPool, vocabPool } from '../src/engine/vocab';
import { LICKS, lineLicks } from '../src/engine/licks';
import type { ItemState } from '../src/engine/drills/types';

const DAYS = ['2026-11-18', '2026-11-19', '2026-11-20'];

/** A history over every piano family: the first levels, every third key; a third of the items passed at the target on
 *  two days, a third with clean takes below it, a third with one take only. */
function history(inst: 'piano' | 'guitar' | 'bass' = 'piano', levels = 4): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  let n = 0;
  for (const f of families(inst))
    for (const l of f.levels.slice(0, levels))
      l.specs.forEach((_, k) => {
        for (const d of specDrills(l, k, 'fifths-up').filter((_, j) => j % 3 === 0)) {
          const tb = itemTargetBpm(d);
          const kind = n++ % 3;
          const log = kind === 0 ? DAYS.map((at) => ({ at, bpm: tb })) : kind === 1 ? DAYS.map((at) => ({ at, bpm: Math.round(tb * 0.8) })) : [{ at: DAYS[2], bpm: tb }];
          items[d.itemId] = { ...newItem(d), takes: log.length + 2, cleanBpm: Math.max(...log.map((x) => x.bpm)), goalBpm: tb, last: DAYS[2], history: log.map((x) => ({ ...x, cv: 0.05 })), passLog: log };
        }
      });
  return items;
}

describe('levelDone = levelStars ג‰¥ 3, with or without the families shortcut', () => {
  it('every piano, guitar and bass level on a mixed history', () => {
    for (const inst of ['piano', 'guitar', 'bass'] as const) {
      const items = history(inst, 3);
      const passable = passableKinds(items);
      const bad: string[] = [];
      for (const f of families(inst))
        for (const l of f.levels.slice(0, 5)) {
          const want = levelStars(l, items, 'fifths-up') >= LEVEL_DONE_STARS;
          if (levelDone(l, items, 'fifths-up') !== want || levelDone(l, items, 'fifths-up', passable) !== want) bad.push(`${inst} ${l.id}`);
        }
      expect(bad).toEqual([]);
    }
  }, 300000);
  it('a level with 1, 2 or 3 items passed (its size decides)', () => {
    const lv = families('piano').find((f) => f.id === 'scales')!.levels[0];
    const ds = levelDrills(lv, 'fifths-up');
    for (let passed = 0; passed <= Math.min(4, ds.length); passed++) {
      const items: Record<string, ItemState> = {};
      ds.slice(0, passed).forEach((d) => (items[d.itemId] = { ...newItem(d), takes: 3, cleanBpm: itemTargetBpm(d), last: DAYS[2], history: [], passLog: DAYS.map((at) => ({ at, bpm: itemTargetBpm(d) })) }));
      expect(levelDone(lv, items, 'fifths-up')).toBe(levelStars(lv, items, 'fifths-up') >= LEVEL_DONE_STARS);
      expect(levelDone(lv, items, 'fifths-up', passableKinds(items))).toBe(levelStars(lv, items, 'fifths-up') >= LEVEL_DONE_STARS);
    }
  });
});

describe('cached level lists', () => {
  it('the same drills each call, in a fresh array the caller may change', () => {
    const lv = families('piano').find((f) => f.id === 'arpeggios')!.levels[1];
    const a = levelDrills(lv, 'fifths-up');
    const b = levelDrills(lv, 'fifths-up');
    expect(a).not.toBe(b);
    expect(a.map((d) => d.itemId)).toEqual(b.map((d) => d.itemId));
    a.pop();
    expect(levelDrills(lv, 'fifths-up').length).toBe(b.length);
    expect(specDrills(lv, 0, 'fifths-up').map((d) => d.itemId)).toEqual(specDrills(lv, 0, 'fifths-up').map((d) => d.itemId));
    // a narrowed copy of the level (the gate's) has its own list
    const narrow = { ...lv, specs: lv.specs.slice(0, 1) };
    expect(levelDrills(narrow, 'fifths-up').length).toBeLessThanOrEqual(b.length);
  });
});

describe('the hub card reads in one pass', () => {
  it('skillKeysByFamily = skillKeysOf for every family', () => {
    const items = history();
    const now = Date.parse('2026-11-21T12:00:00Z');
    const all = skillKeysByFamily(items, now);
    for (const f of families('piano')) expect(all.get(f.id) ?? null).toEqual(skillKeysOf(f.id, items, now));
  }, 120000);
  it('familyLevel over the family\'s own items = over all items', () => {
    const items = history();
    for (const f of families('piano')) expect(familyLevel(Object.values(items).filter((s) => s.family === f.id), f.id)).toBe(familyLevel(items, f.id));
  }, 120000);
});

describe('the lick pool in one pass', () => {
  it('the same licks as a scan per lick', () => {
    const items = history();
    // a library lick and a line lick played; an own lick listed as mine
    const lib = LICKS[3];
    const line = lineLicks()[0];
    items[`lick:${lib.id}:5:R`] = { itemId: `lick:${lib.id}:5:R`, family: 'licks', key: 5, takes: 1 } as unknown as ItemState;
    const lid = line.src!.item.replace('{k}', '7');
    items[lid] = { ...(items[lid] ?? ({ itemId: lid, family: lid.slice(0, lid.indexOf(':')), key: 7 } as ItemState)), takes: 2 };
    items['k-keylick:kl-2-a:0:R'] = { itemId: 'k-keylick:kl-2-a:0:R', family: 'k-keylick', key: 0, takes: 1 } as unknown as ItemState;
    const book = { mine: [LICKS[5].id] } as never;
    const ids = lickPool(items, book).map((l) => l.id);
    expect(ids).toContain(lib.id);
    expect(ids).toContain(line.id);
    expect(ids).toContain(LICKS[5].id);
    // the reference: one scan of the items per lick (the old reading)
    const played = (id: string) => {
      const ln = id.startsWith('ln-') ? lineLicks().find((l) => l.id === id)?.src : undefined;
      const set = ln ? new Set(Array.from({ length: 12 }, (_, k) => ln.item.replace('{k}', String(k)))) : null;
      return Object.values(items).some((s) => s.takes > 0 && (s.itemId?.startsWith(`lick:${id}:`) || (!!set && set.has(s.itemId ?? ''))));
    };
    expect(ids).toEqual([...LICKS, ...lineLicks()].filter((l) => played(l.id) || l.id === LICKS[5].id).map((l) => l.id));
    const vocab = vocabPool(items, book).map((l) => l.id);
    expect(vocab.slice(0, ids.length)).toEqual(ids);
    expect(vocab).toContain('ap-2');
  });
});

describe('the hub cards on a long piano history', () => {
  it('every card (level, pips, key strip) warm under a regression bound', () => {
    const items = history('piano', 5);
    expect(Object.keys(items).length).toBeGreaterThan(1500);
    const fams = families('piano');
    const cards = (snap: Record<string, ItemState>) => {
      const passable = passableKinds(snap);
      const keys = skillKeysByFamily(snap);
      return fams.map((f) => [hubFamilyLevel(f, snap, 'fifths-up', undefined, 'piano').id, f.levels.map((l) => levelDone(l, snap, 'fifths-up', passable)), keys.get(f.id)?.cells.length ?? 0]);
    };
    cards({ ...items }); // cold: generates the levels once
    const times: number[] = [];
    for (let i = 0; i < 3; i++) {
      const t0 = performance.now();
      cards({ ...items });
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    console.log(`warm hub cards ${times.map((t) => t.toFixed(0)).join(' ')} ms`);
    // measured ג‰ˆ 150 ms idle on the dev machine (2.5 s before); a loose bound for a loaded runner
    expect(times[0]).toBeLessThan(1500);
  }, 600000);
});
