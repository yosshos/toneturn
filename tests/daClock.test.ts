// The daily plan is a function of its inputs: `day` is the caller's clock. A guitar classical case of the DA golden
// (T75, 20 reviews due) read the real date through the cell minutes (keyMatrix → reachedOf's idle decay) and drifted
// with no code change. Same inputs, different real clock → the same plan.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import type { LevelDef } from '../src/engine/drills/generate';
import type { ItemState } from '../src/engine/drills/types';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { daPlan } from '../src/ui/dailyPlan';
import { matrixTierOf } from '../src/ui/todayTech';
import { keySubGates } from '../src/ui/courseProgress';

const DAY = '2026-11-30';
const emptyView: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };

/** Items closed before DAY, the last take slower than the best: the reached tempo is the best less the idle decay, so it
 *  moves with whatever clock the code reads (a last take at the best would hide the decay). */
const closeLevel = (l: LevelDef, items: Record<string, ItemState>) => {
  l.specs.forEach((_, k) => {
    for (const d of specDrills(l, k, 'fifths-up')) {
      const bpm = itemTargetBpm(d);
      items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: bpm, last: '2026-11-20', history: [{ at: '2026-11-10', bpm }, { at: '2026-11-20', bpm: Math.round(bpm * 0.7) }], passLog: ['2026-11-18', '2026-11-19', '2026-11-20'].map((at) => ({ at, bpm })) } as ItemState;
    }
  });
};

describe('the daily plan does not read the wall clock', () => {
  afterEach(() => vi.useRealTimers());
  const at = (iso: string) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(iso));
  };

  for (const [course, inst, main] of [
    ['guitar', 'guitar', 'classical'],
    ['keys', 'piano', 'jazz'],
  ] as const) {
    it(`${course} ${main}: the same day and inputs give the same plan under two real clocks`, () => {
      const fams = families(inst);
      const items: Record<string, ItemState> = {};
      const s = { courseStart: { [course]: { report: 'bit' } }, drillStart: {}, styleFocus: { [course]: { main, also: [] } } } as unknown as Settings;
      const ds = { instrument: inst, keyOrder: 'fifths-up' } as never;
      // a played learner: every 12th cell of the beginner's matrix closed (the golden's generated learner, deterministic)
      keyMatrix(fams, matrixTierOf(s, ds, {}, {}), {}, { day: DAY, instrument: inst, jazz: inJazz(s, course), tracks: planRecordOf(s, course) }).forEach((c, i) => {
        if (i % 12 === 0) closeLevel(c.level, items);
      });
      expect(Object.keys(items).length).toBeGreaterThan(0);
      const plan = () => JSON.stringify(daPlan({ s, ds, items, course, day: DAY, T: 75, reviewsDue: 20, view: emptyView, midi: true, input: true, cover: {} }));
      at('2026-12-01T12:00:00Z');
      const a = plan();
      at('2027-09-01T12:00:00Z');
      const b = plan();
      expect(b).toBe(a);
    }, 120_000);
  }

  it('keyMatrix: the cells minutes at a given day do not move with the real clock', () => {
    const fams = families('guitar');
    const items: Record<string, ItemState> = {};
    for (const f of fams) for (const l of f.levels.slice(0, 3)) closeLevel(l, items);
    const minutes = () => JSON.stringify(keyMatrix(fams, 3, items, { day: DAY, instrument: 'guitar' }).map((c) => [c.root, c.level.id, c.minutes]));
    at('2026-12-01T12:00:00Z');
    const a = minutes();
    at('2027-09-01T12:00:00Z');
    expect(minutes()).toBe(a);
  });

  it('keySubGates: the piano gates at a given now do not move with the real clock', () => {
    const fams = families('piano');
    const items: Record<string, ItemState> = {};
    for (const f of fams) for (const l of f.levels.slice(0, 3)) closeLevel(l, items);
    const now = Date.parse(`${DAY}T12:00:00Z`);
    at('2026-12-01T12:00:00Z');
    const a = JSON.stringify(keySubGates(items, 2, now));
    at('2027-09-01T12:00:00Z');
    // a fresh items object: the memo is keyed on the items' identity
    expect(JSON.stringify(keySubGates({ ...items }, 2, now))).toBe(a);
    expect(a).toBeTruthy();
  }, 120_000);
});
