// Drills perf (2026-12-04): the drills hub's faster reads give exactly what the plain ones give ג€” the level's "done"
// with its early exit and its families shortcut, the cached level lists, every family's key strip at once, the lick
// pool read in one pass ג€” and the hub's card numbers for a long piano history stay fast.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, firstSpecDrill, firstSpecDrillWarm, itemKinds, itemTargetBpm, LEVEL_DONE_STARS, levelDone, levelDrills, levelPlayed, levelStars, passableKinds, specDrills } from '../src/engine/drills/plan';
import { withItemsSnapshot } from '../src/engine/drills/plan';
import { coachable } from '../src/engine/drills/coach';
import { keyMatrix, matrixShapeReady, matrixShapeSteps } from '../src/engine/drills/keyMatrix';
import { playerTier } from '../src/engine/drills/tiers';
import { CORE_FAMILIES, coreTier } from '../src/ui/todayTech';
import { familyDirect, familyDirectWarm } from '../src/ui/hubCards';
import { FAMILY_LESSON } from '../src/content/mini/guitar';
import { VL_LEVEL_LESSON } from '../src/content/mini/voiceLead';
import { ladderInstOf } from '../src/engine/tuneLadder';
import type { FamilyDef } from '../src/engine/drills/generate';
import { familyLevel, newItem } from '../src/engine/drills/ladder';
import { hubFamilyLevel } from '../src/engine/drills/offerLevel';
import { skillKeysByFamily, skillKeysOf } from '../src/engine/analysis/keyMastery';
import { lickPool, vocabPool } from '../src/engine/vocab';
import { LICKS, lineLicks } from '../src/engine/licks';
import type { DrillSettings, FamilyId, ItemState } from '../src/engine/drills/types';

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
  // (every level against the frozen pre-branch reading: drillsColdOpen.test.ts)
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
    // a library lick and a line lick played CLEAN (a lick is known after one clean take, known.ts: SPEC-CONTENT-PREREQ A.3); an own lick listed as mine
    const lib = LICKS[3];
    const line = lineLicks()[0];
    items[`lick:${lib.id}:5:R`] = { itemId: `lick:${lib.id}:5:R`, family: 'licks', key: 5, takes: 1, cleanBpm: 80 } as unknown as ItemState;
    const lid = line.src!.item.replace('{k}', '7');
    items[lid] = { ...(items[lid] ?? ({ itemId: lid, family: lid.slice(0, lid.indexOf(':')), key: 7 } as ItemState)), takes: 2, cleanBpm: 80 };
    items['k-keylick:kl-2-a:0:R'] = { itemId: 'k-keylick:kl-2-a:0:R', family: 'k-keylick', key: 0, takes: 1, cleanBpm: 80 } as unknown as ItemState;
    // a lick played but never clean is not known: not in the pool
    const unclean = LICKS[7];
    items[`lick:${unclean.id}:2:R`] = { itemId: `lick:${unclean.id}:2:R`, family: 'licks', key: 2, takes: 3, cleanBpm: 0 } as unknown as ItemState;
    const book = { mine: [LICKS[5].id] } as never;
    const ids = lickPool(items, book).map((l) => l.id);
    expect(ids).toContain(lib.id);
    expect(ids).toContain(line.id);
    expect(ids).toContain(LICKS[5].id);
    expect(ids).not.toContain(unclean.id);
    // the reference: one scan of the items per lick (the old reading), a clean take counting
    const played = (id: string) => {
      const ln = id.startsWith('ln-') ? lineLicks().find((l) => l.id === id)?.src : undefined;
      const set = ln ? new Set(Array.from({ length: 12 }, (_, k) => ln.item.replace('{k}', String(k)))) : null;
      return Object.values(items).some((s) => s.takes > 0 && s.cleanBpm > 0 && (s.itemId?.startsWith(`lick:${id}:`) || (!!set && set.has(s.itemId ?? ''))));
    };
    expect(ids).toEqual([...LICKS, ...lineLicks()].filter((l) => played(l.id) || l.id === LICKS[5].id).map((l) => l.id));
    const vocab = vocabPool(items, book).map((l) => l.id);
    expect(vocab.slice(0, ids.length)).toEqual(ids);
    expect(vocab).toContain('ap-2');
  });
});

describe('cold open: the lazy reads give what the full ones give', () => {
  it('firstSpecDrill = specDrills[0] (asked first, then after), every family of every instrument', () => {
    const bad: string[] = [];
    for (const inst of ['piano', 'guitar', 'bass', 'drums'] as const)
      for (const f of families(inst))
        for (const l of f.levels.slice(0, 2)) {
          const first = firstSpecDrill(l, 0, 'fifths-up')?.itemId;
          const all = specDrills(l, 0, 'fifths-up');
          if (first !== all[0]?.itemId || firstSpecDrill(l, 0, 'fifths-up')?.itemId !== all[0]?.itemId) bad.push(`${inst} ${l.id}`);
          if (!firstSpecDrillWarm(l, 0, 'fifths-up')) bad.push(`${inst} ${l.id} not warm`);
        }
    expect(bad).toEqual([]);
  }, 600000);
  it('familyDirect: the cheap tests first change nothing', () => {
    const old = (f: FamilyDef, ds: DrillSettings) => !(ds.instrument === 'drums' || !coachable(f, ds.keyOrder)) && !FAMILY_LESSON[f.id] && !Object.keys(VL_LEVEL_LESSON).some((lv) => lv.startsWith(`${f.id}-`)) && !(f.id === 'k-tune' || f.id === 'g-tune' || f.id === 'b-tune' || ladderInstOf(f.id as FamilyId));
    for (const inst of ['piano', 'guitar', 'bass', 'drums'] as const) {
      const ds = { instrument: inst, keyOrder: 'fifths-up' } as DrillSettings;
      for (const f of families(inst)) {
        expect(familyDirect(f, ds), f.id).toBe(old(f, ds));
        expect(familyDirectWarm(f, ds), f.id).toBe(true);
      }
    }
  }, 600000);
  it('a level with an item of its drills is a played level (levelPlayed over the item kinds)', () => {
    for (const inst of ['piano', 'guitar', 'bass'] as const) {
      const items = history(inst, 3);
      const kinds = itemKinds(items);
      for (const f of families(inst))
        for (const l of f.levels.slice(0, 5)) if (levelDrills(l, 'fifths-up').some((d) => items[d.itemId])) expect(levelPlayed(l, kinds), l.id).toBe(true);
    }
  }, 600000);
  it('coreTier (played core levels only) = playerTier over every core level', () => {
    for (const inst of ['piano', 'guitar', 'bass'] as const) {
      const items = history(inst, 4);
      const all = families(inst).filter((f) => CORE_FAMILIES.includes(f.id)).flatMap((f) => f.levels.flatMap((l) => levelDrills(l, 'fifths-up')));
      expect(coreTier(inst, 'fifths-up', items), inst).toBe(playerTier(all, items));
      expect(coreTier(inst, 'fifths-up', {}), inst).toBe(playerTier(all, {}));
    }
  }, 600000);
  it('the matrix shape built in slices is the one keyMatrix reads', () => {
    const fams = families('piano');
    const opts = { instrument: 'piano' as const, jazz: true };
    for (const s of matrixShapeSteps(fams, 3, opts)) s();
    expect(matrixShapeReady(fams, 3, opts)).toBe(true);
    const items = history('piano', 2);
    const a = keyMatrix(fams, 3, items, opts).map((c) => [c.root, c.group, c.rung, c.level.id, c.minutes]);
    expect(a.length).toBeGreaterThan(0);
  }, 600000);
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

// L-024 (2026-12-08: Drills took 9.9 s to open on a long history): the hub's level of every family re-checked the whole
// items map (a key list and a pass over every item) on each of its thousands of level reads. Inside a snapshot the map is
// checked once: the same answers, many times faster.
describe('the hub level of every family inside an items snapshot (L-024)', () => {
  it('the same levels as the plain reads, and fast', () => {
    const items = history('piano', 6);
    expect(Object.keys(items).length).toBeGreaterThan(2000);
    const fams = families('piano');
    const levels = (snap: Record<string, ItemState>) => fams.map((f) => hubFamilyLevel(f, snap, 'fifths-up', undefined, 'piano').id);
    const plain = levels({ ...items }); // cold: generates the levels once
    const snap = { ...items };
    expect(withItemsSnapshot(snap, () => levels(snap))).toEqual(plain);
    const times: number[] = [];
    for (let i = 0; i < 3; i++) {
      const s2 = { ...items };
      const t0 = performance.now();
      fams.forEach((f) => withItemsSnapshot(s2, () => hubFamilyLevel(f, s2, 'fifths-up', undefined, 'piano')));
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    console.log(`hub levels in snapshots ${times.map((t) => t.toFixed(0)).join(' ')} ms`);
    // a loose bound for a loaded runner (the warm hub opens in about 1 s in the dev build with 13k items)
    expect(times[0]).toBeLessThan(1000);
  }, 600000);
  it('a new map (a take replaces the map) is read on its own, inside or outside a snapshot', () => {
    const items = history('piano', 2);
    const f = families('piano')[0];
    const before = withItemsSnapshot(items, () => hubFamilyLevel(f, items, 'fifths-up', undefined, 'piano').id);
    const next = Object.fromEntries(Object.entries(items).filter(([k]) => !k.startsWith(`${f.id}:`)));
    // a snapshot of the old map is still open: the new map is not trusted through it
    const after = withItemsSnapshot(items, () => hubFamilyLevel(f, next, 'fifths-up', undefined, 'piano').id);
    expect(after).toBe(hubFamilyLevel(f, { ...next }, 'fifths-up', undefined, 'piano').id);
    expect(after).not.toBe(before);
  });
});
