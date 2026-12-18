// Drills freeze (2026-12-05): opening the drills hub froze the owner's piano course on a SMALL real history (≈ 60 items,
// mostly scales, one item passed on two days). The hub's cards and the idle warm-up generated every level a spec kind
// with a colon of its own could hold ("chart~cad:…", the cadence library and the voicings: always "played"), and every
// played level even when no item of it could have passed — ≈ 7,500 drills, single steps up to a second; the key
// matrix's shape read a spec through all 12 keys in one step. This history is synthetic, shaped like the owner's (sizes
// and distributions only): the same families, item counts, takes and pass logs.
import { describe, expect, it, vi } from 'vitest';
// every drill generated through the shared generator (plan's cache, the tonality classes) is counted
const gens = vi.hoisted(() => ({ n: 0 }));
vi.mock('../src/engine/drills/generate', async (orig) => {
  const m = await orig<typeof import('../src/engine/drills/generate')>();
  return { ...m, generate: (...a: Parameters<typeof m.generate>) => (gens.n++, m.generate(...a)) };
});
import '../src/engine/topics';
import { families, itemKinds, itemTargetBpm, levelDone, levelMaybeDone, levelPlayed, levelStars, LEVEL_DONE_STARS, currentLevel, passableKinds, shownFamilies, specDrills, specWarmSteps, levelWarmSteps, levelKeys } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { matrixShapeSteps } from '../src/engine/drills/keyMatrix';
import { drillSettingsOf } from '../src/ui/drillSettings';
import { familyDirect } from '../src/ui/hubCards';
import { hubFamilyLevel, specRowOf } from '../src/engine/drills/offerLevel';
import { coreTierJob, priorTier } from '../src/ui/todayTech';
import { lineLicksSteps } from '../src/engine/licks';
import { lickPool } from '../src/engine/vocab';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import { drillWarmSteps } from '../src/ui/drillWarm';
import { DEFAULT_SETTINGS, type Settings } from '../src/storage/progress';
import type { ItemState } from '../src/engine/drills/types';
import type { LevelDef } from '../src/engine/drills/generate';

const ORDER = 'fifths-up' as const;
const settings: Settings = {
  ...DEFAULT_SETTINGS,
  activeCourse: 'keys',
  instrument: 'keys',
  courses: ['ear', 'keys', 'voice'],
  drills: { ...DEFAULT_SETTINGS.drills, instrument: 'piano', keyOrder: ORDER, emphasis: 'both' },
  styleFocus: { keys: { main: 'jazz', also: ['classical', 'brazil'] } },
} as Settings;
const ds = drillSettingsOf(settings);

/** The owner's shape: 40 scale items (one passed on two days, a few long single-day logs), 12 harmonised-scale, two
 *  each of key crossings and independence, one arpeggio, finger and cadence item; a sixth never played. */
function ownerShapedHistory(): Record<string, ItemState> {
  const want: [string, number][] = [['scales', 40], ['k-sharm', 12], ['k-keyx', 2], ['k-indep', 2], ['arpeggios', 1], ['fingers', 1], ['cadences', 1]];
  const items: Record<string, ItemState> = {};
  let n = 0;
  for (const [fid, count] of want) {
    const f = families('piano').find((x) => x.id === fid)!;
    const ds0 = f.levels.slice(0, 6).flatMap((l) => l.specs.flatMap((_, k) => specDrills(l, k, ORDER).filter((_, j) => j % 3 === 0)));
    for (let i = 0; i < count; i++) {
      const d = ds0[(i * 7) % ds0.length];
      const k = n++;
      const takes = k % 6 === 0 ? 0 : k % 9 === 0 ? 26 : 1 + (k % 4);
      const day = (x: number) => `2026-12-0${x}T10:00:00.000Z`;
      // one item passed on two days; a few long logs on one day; the rest one entry or none
      const passLog = k === 0 ? [day(1), day(1), day(2)].map((at) => ({ at, bpm: itemTargetBpm(d) })) : takes > 20 ? Array.from({ length: 20 }, () => ({ at: day(3), bpm: itemTargetBpm(d) })) : takes ? [{ at: day(3), bpm: d.startBpm }] : [];
      items[d.itemId] = { ...newItem(d), takes, cleanBpm: takes ? d.startBpm : 0, last: takes ? day(3) : '', history: takes ? [{ at: day(3), bpm: d.startBpm, cv: 0.05 }] : [], passLog };
    }
  }
  return items;
}

const colonLevels = (): LevelDef[] => families('piano').flatMap((f) => f.levels.filter((l) => l.specs.some((sp) => String((sp as { kind?: unknown }).kind).includes(':'))));

describe('drills freeze: the hub reads only what it shows', () => {
  // first in the file: the generation caches are cold, as on the owner's first open after a start
  it('cold open on an owner-shaped history: few drills generated, no long step', () => {
    const items = ownerShapedHistory();
    expect(Object.keys(items).length).toBeGreaterThanOrEqual(55);
    const fams = shownFamilies(ds);
    const passable = passableKinds(items);
    // the hub's cards (hubCards.ts): each family's "starts practice" test, its readable levels' drills, its level and pips
    const cards: (() => void)[] = [];
    for (const f of fams) {
      cards.push(() => void familyDirect(f, ds));
      for (const l of f.levels.filter((x) => levelMaybeDone(x, passable))) cards.push(...levelWarmSteps(l, ORDER));
      for (const sp of currentLevel(f, items, ORDER).specs) cards.push(() => void specRowOf(f.id, sp));
      cards.push(() => void hubFamilyLevel(f, items, ORDER, undefined, 'piano'));
      cards.push(() => void f.levels.map((l) => levelDone(l, items, ORDER, passable)));
    }
    const times: number[] = [];
    let most = 0;
    const runAll = (xs: Iterable<() => void>) => {
      for (const s of xs) {
        const g0 = gens.n;
        const t0 = performance.now();
        s();
        times.push(performance.now() - t0);
        most = Math.max(most, gens.n - g0);
      }
    };
    const g0 = gens.n;
    runAll(cards);
    const cardGens = gens.n - g0;
    // the hub's plan (Drills.tsx): the tier level by level, the line licks, then the matrix's shape
    let tier = -1;
    runAll(coreTierJob('piano', ORDER, items, (t) => void (tier = t)));
    runAll(lineLicksSteps());
    const opts = { jazz: inJazz(settings, 'keys'), instrument: 'piano' as const, licks: lickPool(items, settings.lickBook), tracks: planRecordOf(settings, 'keys') };
    const m0 = gens.n;
    let matrixMost = 0;
    for (const s of matrixShapeSteps(families('piano'), tier >= 0 ? tier : priorTier(settings, ds, {}), opts)) {
      const a = gens.n;
      const t0 = performance.now();
      s();
      times.push(performance.now() - t0);
      matrixMost = Math.max(matrixMost, gens.n - a);
    }
    times.sort((a, b) => b - a);
    const total = times.reduce((a, b) => a + b, 0);
    console.log(`drills freeze: cards generate ${cardGens} drills (${cards.length} steps), the matrix ${gens.n - m0}; ${times.length} steps, ${total.toFixed(0)} ms in all, longest ${times.slice(0, 5).map((t) => t.toFixed(0)).join(' ')} ms; most drills in one step: cards/plan ${most}, matrix ${matrixMost}`);
    // ≈ 7,500 drills before (every played level and every colon kind); the one passed scale item reads the scales only
    expect(cardGens).toBeLessThan(2500);
    // no main-thread task over 50 ms: one step is one generated drill (a card's level: its gate's few tonality classes),
    // never a level or a key row (the matrix read a spec through 12 keys in one step: 700 ms on the owner's machine)
    expect(matrixMost).toBeLessThanOrEqual(1);
    expect(most).toBeLessThanOrEqual(8);
    // measured ≤ 21 ms idle (980 ms before); a loose bound for a loaded runner (GC pauses land on single steps)
    expect(times[0]).toBeLessThan(1500);
  }, 600000);

  it('the hub is interactive within 300 ms: what the first render reads on that history', () => {
    const items = ownerShapedHistory();
    const best: number[] = [];
    for (let i = 0; i < 3; i++) {
      const snap = { ...items };
      const t0 = performance.now();
      const fams = shownFamilies(ds);
      const passable = passableKinds(snap);
      itemKinds(snap);
      // the render's warm cards (their levels read above) and their pips
      for (const f of fams) if (f.levels.every((l) => !levelMaybeDone(l, passable))) f.levels.forEach((l) => levelDone(l, snap, ORDER, passable));
      best.push(performance.now() - t0);
    }
    best.sort((a, b) => a - b);
    expect(best[0]).toBeLessThan(300);
  }, 600000);

  it('a colon kind is matched exactly: no item of it, the level is not played (and not generated)', () => {
    const items = ownerShapedHistory();
    const kinds = itemKinds(items);
    const lv = colonLevels();
    expect(lv.length).toBeGreaterThan(20);
    for (const l of lv) expect(levelPlayed(l, kinds), l.id).toBe(false);
    // one item of a colon kind: its level is played again (and could pass once its log holds)
    const cad = lv.find((l) => l.id.startsWith('k-cadlib'))!;
    const d = specDrills(cad, 0, ORDER)[0];
    const day = (x: number) => `2026-12-0${x}T10:00:00.000Z`;
    const more = { ...items, [d.itemId]: { ...newItem(d), takes: 3, cleanBpm: itemTargetBpm(d), last: day(2), history: [], passLog: [day(1), day(1), day(2)].map((at) => ({ at, bpm: itemTargetBpm(d) })) } };
    expect(levelPlayed(cad, itemKinds(more))).toBe(true);
    expect(levelMaybeDone(cad, passableKinds(more))).toBe(true);
    expect(levelMaybeDone(cad, passableKinds(items))).toBe(false);
  }, 600000);

  it('levelDone and currentLevel give what levelStars gives (with or without the passable kinds)', () => {
    const items = ownerShapedHistory();
    const passable = passableKinds(items);
    for (const f of shownFamilies(ds).filter((x) => ['scales', 'k-sharm', 'arpeggios', 'k-cadlib', 'voicings'].includes(x.id))) {
      for (const l of f.levels.slice(0, 8)) {
        const ref = levelStars(l, items, ORDER) >= LEVEL_DONE_STARS;
        expect(levelDone(l, items, ORDER), l.id).toBe(ref);
        expect(levelDone(l, items, ORDER, passable), l.id).toBe(ref);
      }
      const ref = f.levels.find((l) => !(levelStars(l, items, ORDER) >= LEVEL_DONE_STARS)) ?? f.levels[f.levels.length - 1];
      expect(currentLevel(f, items, ORDER).id).toBe(ref.id);
    }
    // a take replaces the item state: the kept passable kinds are read again
    const id = Object.keys(items).find((k) => k.startsWith('k-sharm:'))!;
    const st = items[id];
    const day = (x: number) => `2026-12-0${x}T10:00:00.000Z`;
    const after = { ...items, [id]: { ...st, passLog: [day(1), day(2), day(3)].map((at) => ({ at, bpm: 300 })) } };
    expect(passableKinds(after).size).toBeGreaterThan(passable.size);
  }, 600000);

  it('the key matrix warms a spec one drill a step', () => {
    const lv = families('piano').find((f) => f.id === 'k-cadlib')!.levels[5];
    const keys = levelKeys(lv, ORDER).length;
    const st = specWarmSteps(lv, 0, ORDER);
    // one generated drill, then its target tempo, a step each; the list last
    expect(st.length).toBe(keys * 2 + 1);
    for (const s of st) s();
    expect(specWarmSteps(lv, 0, ORDER)).toEqual([]);
  }, 600000);

  it('the idle warm-up reads the same levels as the cards', () => {
    const items = ownerShapedHistory();
    // (settings: the piano course; no long step either)
    let longest = 0;
    for (const s of drillWarmSteps(settings, items, {})) {
      const t0 = performance.now();
      s();
      longest = Math.max(longest, performance.now() - t0);
    }
    expect(longest).toBeLessThan(250);
  }, 600000);
});
