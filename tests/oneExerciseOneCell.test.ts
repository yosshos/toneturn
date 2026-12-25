// One exercise in one key is one cell of the plan (2026-12-25, found by the repeats simulation): an exercise with no minor form
// of its own (a blues comp, a fretboard exercise, a broken-chord step) stands in the key matrix twice in one key, as its major
// cell and its minor cell with the very same items; a keyless one stands in every key; a relative major's mode is its minor's
// row. The plan could put both in one block: the block's rotation then swapped the exercise with itself (27 takes of one guitar
// item in a 7-minute block). Both planners (the daily workout, daPlan; today's drills, todayTechPlan) read the cells through
// keyMatrix.ts sharedMaterial: the first one picked stands, its twins never join it. A learner placed by the level test practises what the plan serves, day after day.
import { describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { cellItemIds, cellKey, keyMatrix, sharedMaterial } from '../src/engine/drills/keyMatrix';
import { newItem } from '../src/engine/drills/ladder';
import { DEFAULT_DRILL_SETTINGS, type ItemState } from '../src/engine/drills/types';
import { daPlan } from '../src/ui/dailyPlan';
import { ensureDayKey, matrixTierOf } from '../src/ui/todayTech';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import { registerProgressStores } from '../src/ui/courseProgress';
import { SUB_AREAS } from '../src/engine/subAreas';
import { testUnits, unitStarts } from '../src/engine/testUnits';
import { todayTechPlan } from '../src/engine/drills/todayPlan';

vi.setConfig({ testTimeout: 300_000 });
const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
const VIEW = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null };
const material = (c: Parameters<typeof cellItemIds>[0]): string => cellItemIds(c).sort().join('|');

type Course = 'guitar' | 'bass' | 'keys';
/** A learner placed at `L` in every area of the course, on the jazz track. */
function learner(course: Course, L: number) {
  mem.clear();
  const inst = course === 'keys' ? 'piano' : course;
  const units = testUnits(course, { tracks: ['jazz'] } as never) as unknown as { key: string; sub: string; area: string; steps: { level: number; family: string }[] }[];
  const placedTier = Object.fromEntries([...new Set(units.map((u) => u.area))].map((a) => [a, { t: L, src: 'test', at: '2026-11-30T10:00:00.000Z', ...(course === 'keys' ? { subs: Object.fromEntries(SUB_AREAS.filter((s) => s.area === a).map((s) => [s.id, L])) } : {}) }]));
  const rows = mergeAxisRows({}, axisStoreRow(course, { placedTier } as never)) as never;
  const starts = unitStarts(course, { units: units.map((u) => ({ key: u.key, sub: u.sub, area: u.area, level: L, how: 'own', probed: [], families: [...new Set(u.steps.filter((x) => x.level <= L).map((x) => x.family))] })) } as never) ?? {};
  const r = axisReaders(rows);
  registerProgressStores({ axis: r, earTrials: r, earRounds: r, levelUps: r, improv: r, track: 'jazz', tracks: ['jazz'], pieces: [], tunes: null } as never);
  const s = { activeCourse: course, courseStart: { [course]: { report: L >= 4 ? 'well' : 'bit' } }, drillStart: {}, styleFocus: { [course]: { main: 'jazz', also: [] } }, courseTracks: { [course]: { tracks: ['jazz'], electives: [] } } } as never;
  const ds = { ...DEFAULT_DRILL_SETTINGS, instrument: inst, keyOrder: 'fifths-up' } as never;
  return { inst, s, ds, starts: starts as never };
}

/** 21 daily workouts of 30 minutes; every planned cell is played (three takes a day, a little faster each day). Returns the
 *  blocks that hold one exercise in one key twice (its cells and the reserve it goes on to). */
function twinsInPlans(course: Course, L: number): string[] {
  const { inst, s, ds, starts } = learner(course, L);
  const items: Record<string, ItemState> = {};
  const out: string[] = [];
  for (let d = 0; d < 21; d++) {
    const day = new Date(Date.UTC(2026, 11, 1 + d)).toISOString().slice(0, 10);
    ensureDayKey(s, ds, items, day, starts);
    const plan = daPlan({ s, ds, items, course, day, T: 30, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {}, now: `${day}T08:00`, starts } as never);
    const by = new Map(keyMatrix(families(inst as never), matrixTierOf(s, ds, items, starts), items, { instrument: inst } as never).map((c) => [cellKey(c), c]));
    for (const b of plan?.blocks ?? []) {
      const t = b.target as { cells?: string[]; reserve?: string[] };
      const seen = new Map<string, string>();
      for (const k of [...(t.cells ?? []), ...(t.reserve ?? [])]) {
        const c = by.get(k);
        if (!c) continue;
        const m = material(c);
        if (m && seen.has(m)) out.push(`${day} ${b.id}: ${seen.get(m)} = ${k}`);
        else seen.set(m, k);
      }
      for (const k of t.cells ?? []) {
        const c = by.get(k);
        if (!c) continue;
        c.level.specs.forEach((_, q) => {
          const ds0 = specDrills(c.level, q, 'fifths-up');
          for (const dr of ds0.some((x) => x.spec.key === c.root) ? ds0.filter((x) => x.spec.key === c.root) : ds0) {
            const st = items[dr.itemId] ?? newItem(dr);
            const at = `${day}T10:00:00Z`;
            items[dr.itemId] = { ...st, takes: st.takes + 3, last: at, cleanBpm: Math.max(st.cleanBpm, Math.round(dr.startBpm * (1 + 0.05 * d))), history: [...st.history, { at, bpm: dr.startBpm, cv: 0 }] };
          }
        });
      }
    }
  }
  return out;
}

describe('one exercise in one key is one cell of the plan', () => {
  it('sharedMaterial names the cells whose items another cell holds, each with that material', () => {
    const cells = keyMatrix(families('guitar'), 4, {}, { instrument: 'guitar' });
    const shared = sharedMaterial(cells);
    const byKey = new Map(cells.map((c) => [cellKey(c), c]));
    // every cell named has a twin, and its material is its items
    for (const [k, m] of shared) {
      expect(m).toBe(material(byKey.get(k)!));
      expect([...shared.values()].filter((x) => x === m).length, k).toBeGreaterThan(1);
    }
    // a cell with items of its own is not named
    for (const c of cells) if (!shared.has(cellKey(c))) expect(cells.filter((x) => material(x) === material(c)).length).toBe(1);
    const twin = cells.find((c) => c.group === 'minor' && cells.some((x) => x.group === 'major' && x.root === c.root && x.rung === c.rung && material(x) === material(c)));
    expect(twin, "the guitar matrix at Level 4 holds a minor cell with its major cell's items").toBeTruthy();
    expect(shared.get(cellKey(twin!))).toBe(shared.get(`major:${twin!.root}:${twin!.rung}`));
    // a cell with no items is never shared
    const none = { ...cells[0], level: { ...cells[0].level, specs: [] } };
    expect(sharedMaterial([none, { ...none, root: (none.root + 1) % 12 }]).size).toBe(0);
  });
  it("today's drills plan holds no exercise twice in one key", () => {
    const cells = keyMatrix(families('guitar'), 4, {}, { instrument: 'guitar' });
    for (const root of [0, 5, 9]) {
      const plan = todayTechPlan(cells, { minutes: 40, weekRoot: root, weekGroup: 'major', keyOrder: [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5], day: '2026-12-25' });
      const mats = plan.map((p) => material(p.cell)).filter(Boolean);
      expect(new Set(mats).size, `week key ${root}`).toBe(mats.length);
    }
  });
  for (const [course, L] of [['guitar', 2], ['guitar', 4], ['bass', 6], ['keys', 4]] as const)
    it(`the daily workout never puts one exercise in one key twice in a block (${course}, Level ${L}, 21 days)`, () => {
      expect(twinsInPlans(course, L)).toEqual([]);
    });
});
