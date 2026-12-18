// SPEC-WORKOUT-SUBAREA §5 S7 (wo-challenge-rises; §4.6, memory challenge-rises-without-rank): a simulated learner who
// improves at a fixed rate while the shown rank stays frozen still gets harder work — the offered tier (the sub-area
// gates follow the measured items, not the rank) and the offered tempo (startBpm follows the tempo reached) rise every
// window.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { contentTier } from '../src/engine/contentTier';
import { SUB_AREAS } from '../src/engine/subAreas';
import { stepsOfSub } from '../src/engine/subAreaLevels';
import { GATE_STRETCH } from '../src/engine/practice/subGate';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import { startBpm } from '../src/engine/tempo/firstTempo';
import type { LevelDef } from '../src/engine/drills/generate';
import type { ItemState } from '../src/engine/drills/types';
import type { Settings } from '../src/storage/progress';
import { matrixTierOf, pianoGatesOf } from '../src/ui/todayTech';
import { drillStartOf } from '../src/storage/drillStarts';

const DAY = '2026-12-01';
const closeLevel = (l: LevelDef, items: Record<string, ItemState>) => {
  l.specs.forEach((_, k) => {
    for (const d of specDrills(l, k, 'fifths-up'))
      items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-30', passLog: ['2026-11-29', '2026-11-30', '2026-11-30'].map((at) => ({ at, bpm: itemTargetBpm(d) })) } as ItemState;
  });
};

describe('wo-challenge-rises (§5 S7)', () => {
  it('the rank frozen, the learner mastering the steps at its working edge each window: the offered levels rise every window', () => {
    const s = { courseStart: { keys: { report: 'bit' } }, drillStart: {}, courseTracks: { keys: { tracks: ['jazz'], electives: [] } } } as unknown as Settings;
    const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
    const fams = families('piano');
    const byId = new Map(fams.flatMap((f) => f.levels).map((l) => [l.id, l]));
    let items: Record<string, ItemState> = {};
    // the shown rank: read once and held (the formal rank does not move in this simulation)
    const rank = matrixTierOf(s, ds, {}, {});
    const tops: number[] = [];
    const top: number[] = [];
    const done = new Set<string>();
    for (let w = 0; w < 3; w++) {
      // (a new items object each window: the gates are memoised on the items, as the app writes a new map per take)
      items = { ...items };
      const gates = pianoGatesOf(s, ds, items, drillStartOf(null, s));
      const cells = keyMatrix(fams, rank, items, { day: DAY, instrument: 'piano', jazz: inJazz(s, 'keys'), tracks: planRecordOf(s, 'keys'), ...(gates ? { gates } : {}) });
      const tierOf = (c: { rung: string }) => contentTier(c.rung) ?? 0;
      // the offer: the sum of the sub-areas' gates (each opens its levels up to gate + 1, subWindow)
      const g = (gates ?? {}) as Record<string, number>;
      tops.push(SUB_AREAS.reduce((n, x) => n + (typeof g[x.id] === 'number' ? g[x.id] : 0), 0));
      top.push(Math.max(...cells.map((c) => tierOf(c))));
      // a fixed rate: each window the learner masters every step of each sub-area up to its stretch level (gate + 1,
      // GATE_STRETCH: the working edge), the whole catalogue's steps, not only the ones the matrix showed
      for (const x of SUB_AREAS)
        for (let L = 0; L <= (g[x.id] ?? 0) + GATE_STRETCH; L++)
          for (const id of stepsOfSub(x.id, L)) {
            const l = byId.get(id);
            if (l && !done.has(id)) (closeLevel(l, items), done.add(id));
          }
    }
    expect(matrixTierOf(s, ds, {}, {})).toBe(rank);
    for (let w = 1; w < tops.length; w++) {
      expect(tops[w], `gates, window ${w}: ${tops.join(' → ')}`).toBeGreaterThan(tops[w - 1]);
      expect(top[w], `highest offered level, window ${w}: ${top.join(' → ')}`).toBeGreaterThanOrEqual(top[w - 1]);
    }
  }, 180_000);

  it('the tempo reached rising at a fixed rate: the offered start tempo rises every window', () => {
    const lvl = families('piano').find((f) => f.id === 'scales')!.levels[2];
    const d = specDrills(lvl, 0, 'fifths-up')[0];
    const target = itemTargetBpm(d);
    const items: Record<string, ItemState> = {};
    const offered: number[] = [];
    for (let w = 0; w < 4; w++) {
      const reached = Math.round(target * (0.55 + 0.1 * w));
      items[d.itemId] = { ...newItem(d), takes: 4 + w, cleanBpm: reached, last: `2026-11-2${w}`, passLog: [{ at: `2026-11-2${w}`, bpm: reached }] } as ItemState;
      offered.push(startBpm(items, d, target, Date.parse('2026-12-01T09:00:00Z')));
    }
    for (let w = 1; w < offered.length; w++) expect(offered[w], offered.join(' → ')).toBeGreaterThan(offered[w - 1]);
  });
});
