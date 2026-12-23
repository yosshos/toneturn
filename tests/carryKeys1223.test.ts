// Owner's played run of 2026-12-23 (0.262 candidate): improvisation stage 0a (written ♩60, target 72) played clean in key after key
// opened at ♩60, 51, 46, 39, 35: each key at 0.85 of the last one's opening, a carry of a carry. And triads on every degree
// (k-sharm-7, written ♩50), known by one clean take at ♩30, opened at a ♩30 warm-up and then at ♩30 again.
//   K1 a carry is read from the best of the other keys, never from the newest one: clean takes never let it fall from key to key;
//   K2 after clean takes no key opens under the written start; it holds for every timed item of the keyboard, not only these stages;
//   K3 a learner whom misses took lower opens lower, and that does not compound either;
//   K4 an item known by a slow clean take opens as for a learner who never played it; its warm-up played, the take after it too.
// CARRY_PRINT=1 prints the openings.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, levelDrills, targetBpmOf } from '../src/engine/drills/plan';
import { startBpm } from '../src/engine/tempo/firstTempo';
import { MIN_BPM } from '../src/engine/tempo/step';
import { newItem } from '../src/engine/drills/ladder';
import { stepStart } from '../src/engine/drills/stepSession';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { withStageTake } from '../src/engine/drills/rubato';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf } from '../src/engine/drills/coach';
import { SUB_AREAS } from '../src/engine/subAreas';
import { comfortKey, comfortOfId } from '../src/engine/drills/stages';
import { isEchoCall } from '../src/engine/drills/echoFree';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { LevelDef } from '../src/engine/drills/generate';

const PRINT = !!process.env.CARRY_PRINT;
const T = Date.parse('2026-12-23T05:00:00Z');
const P = families('piano');
const LEVELS = P.flatMap((f) => f.levels);
const stage = (id: string) => LEVELS.find((l) => l.id === id)!;
const cleanAt = (d: Drill, bpm: number, ms: number, more: Partial<ItemState> = {}): ItemState => {
  const at = new Date(ms).toISOString();
  return { ...newItem(d), takes: 1, cleanBpm: bpm, last: at, history: [{ at, bpm, cv: 0.03 }], ...more };
};
/** One clean take in each key in turn, as a list run opens them: the openings. */
function keyRun(ds: Drill[], level: number | undefined, more: Partial<ItemState> = {}, first?: number): number[] {
  const items: Record<string, ItemState> = {};
  return ds.map((d, i) => {
    const b = i === 0 && first ? first : startBpm(items, d, itemTargetBpm(d), undefined, level === undefined ? undefined : { level });
    items[d.itemId] = cleanAt(d, b, Date.now() - 3_600_000 + i * 60_000, i === 0 ? more : {});
    return b;
  });
}
const drillsOf = (l: LevelDef): Drill[] => {
  try {
    return levelDrills(l, 'fifths-up').filter((d) => !d.untimed && !d.rubatoOnly && !isEchoCall(d));
  } catch {
    return [];
  }
};

describe('a clean run through the keys', () => {
  it('K1, K2: the improvisation stages of the played run keep their written start in every key', () => {
    for (const id of ['k-istage-1', 'k-istage-10', 'k-istage-11', 'k-istage-52']) {
      const ds = drillsOf(stage(id)).slice(0, 8);
      const run = keyRun(ds, 2);
      if (PRINT) console.log(`${id} ${stage(id).title.en}, written ♩${ds[0].startBpm}: ${run.join(' ')}`);
      for (const [i, b] of run.entries()) expect(b, `${id} ${ds[i].itemId}: ${run.join(' ')}`).toBeGreaterThanOrEqual(ds[i].startBpm);
    }
  });
  it('K2: every timed step of the keyboard, for a learner with and without a level', () => {
    const bad: string[] = [];
    let n = 0;
    for (const l of LEVELS)
      for (const level of [undefined, 2]) {
        const ds = drillsOf(l).slice(0, 6);
        if (ds.length < 2) continue;
        n++;
        const run = keyRun(ds, level);
        // (the first contact with a key's accidentals or a thumb crossing eases a start no clean take speaks for: never a share of a share)
        ds.forEach((d, i) => {
          const known = ds.slice(0, i).some((e, j) => run[j] >= e.startBpm - 0.5 && comfortOfId(e.itemId) === comfortKey(d));
          if (run[i] < Math.min(d.startBpm, itemTargetBpm(d)) * (known ? 0.99 : 0.8) - 1) bad.push(`${l.id} level ${level}: ${d.itemId} ♩${run[i]}, written ♩${d.startBpm} (${run.join(' ')})`);
        });
      }
    expect(n).toBeGreaterThan(200);
    expect(bad).toEqual([]);
  }, 300_000);
  it('K3: misses took the first key lower: the next keys open lower too, once', () => {
    const ds = drillsOf(stage('k-istage-1')).filter((d) => !d.spec.minor).slice(0, 5);
    const run = keyRun(ds, 2, { missedAt: 60 }, 44);
    expect(run[1]).toBe(Math.round(0.85 * 44));
    for (const b of run.slice(1)) expect(b, run.join(' ')).toBeGreaterThanOrEqual(run[1]);
    // the item's own misses stay below the written start as well
    const d = ds[1];
    const items = { [ds[0].itemId]: cleanAt(ds[0], 60, Date.now() - 60_000), [d.itemId]: { ...newItem(d), takes: 1, fails: 1, failsAt: { day: '2026-12-23', bpm: 60 }, last: new Date().toISOString() } as ItemState };
    expect(startBpm(items, d, itemTargetBpm(d))).toBe(51);
  });
});

describe('K4: triads on every degree from a named gap (k-sharm-7), as the screen opens it and writes its takes', () => {
  const fam = P.find((f) => f.levels.some((l) => l.id === 'k-sharm-7'))!;
  const l = stage('k-sharm-7');
  const d0 = levelDrills({ ...l, keys: [0] }, 'fifths-up')[0];
  /** The record of the played run: clean at ♩30, days ago. */
  const at30 = { ...cleanAt(d0, 30, Date.parse('2026-12-20T09:31:41Z')), takes: 4, last: '2026-12-20T09:33:24.469Z' };
  /** The step's own session (Drills.tsx stepView), every take written by the app's one writer with the coach's own options. */
  function session(items: Record<string, ItemState>, level: number | undefined, takes: number, miss: number[] = []) {
    const s = stepStart(l, { levelId: l.id, key: 0, minor: false, hand: 'R', itemId: d0.itemId }, 'fifths-up')!;
    let now = T;
    let c = coachStart(fam, items, 'fifths-up', now, { skilled: true, gate: 'piano', spiral: true, noVary: true, startKey: s.key, startStep: s.levelId, startSpec: s.spec, ...(level === undefined ? {} : { subW: Object.fromEntries(SUB_AREAS.map((x) => [x.id, level])) }) } as never);
    const out: { bpm: number; warm: boolean; stage: string | null }[] = [];
    for (let n = 0; n < takes; n++) {
      const t = coachTake(fam, c, items, 'fifths-up');
      const ok = !miss.includes(n);
      const m = { verdict: ok ? 'clean' : 'not', bpm: t.bpm, nps: (t.bpm * notesPerBeat(t.drill)) / 60, accuracy: ok ? 1 : 0.8, wrong: ok ? 0 : 4, missing: 0, hesitations: 0, timingSD: 15 } as unknown as TakeMetrics;
      out.push({ bpm: t.bpm, warm: !!t.warm, stage: t.stage });
      const st0 = items[t.drill.itemId] ?? newItem(t.drill);
      const at = new Date(now).toISOString();
      items = { ...items, [t.drill.itemId]: t.stage === 'free' || t.stage === 'quarters' ? withStageTake(st0, t.stage, m, at) : applyDrillTake(items, st0, m, t.bpm, at, DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t) ? { coldOk: true } : {}) } as never).state };
      now += 40_000;
      c = coachAfter(fam, c, t, m, items, 'fifths-up', now).state;
    }
    return out;
  }
  it('known by a clean ♩30 only: a warm-up over ♩30, then the written start, at every level', () => {
    for (const level of [0, 2, 3, 4]) {
      const run = session({ [d0.itemId]: at30 }, level, 4);
      if (PRINT) console.log(`k-sharm-7, clean ♩30 before, level ${level}: ${run.map((r) => `${r.warm ? 'warm-up ' : ''}♩${r.bpm}`).join(', ')}`);
      expect(run[0].warm).toBe(true);
      expect(run[0].bpm).toBeGreaterThan(30);
      expect(run[1].bpm).toBeGreaterThanOrEqual(d0.startBpm);
      for (let i = 2; i < run.length; i++) expect(run[i].bpm).toBeGreaterThanOrEqual(run[i - 1].bpm);
    }
  });
  it('missed at the written start, then clean under it: where the misses left it, in this key and the next', () => {
    const at44 = { ...at30, cleanBpm: 44, history: [{ at: at30.last, bpm: 44, cv: 0.03 }], missedAt: 50 } as ItemState;
    expect(startBpm({ [d0.itemId]: at44 }, d0, targetBpmOf(l, d0), T, { level: 3 })).toBeLessThan(50);
    const g = levelDrills({ ...l, keys: [7] }, 'fifths-up')[0];
    expect(startBpm({ [d0.itemId]: at44 }, g, targetBpmOf(l, g), T, { level: 3 })).toBe(37);
    // the one ladder keeps the mark until that tempo is clean
    const take = (st: ItemState, bpm: number, ok: boolean) => applyDrillTake({}, st, { verdict: ok ? 'clean' : 'not', bpm, nps: (bpm * 3) / 60, accuracy: ok ? 1 : 0.8, wrong: ok ? 0 : 4, missing: 0, hesitations: 0, timingSD: 15, worst: 2 } as unknown as TakeMetrics, bpm, new Date(T).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: 90 } as never).state;
    let st = take(newItem(d0), 50, false);
    expect(st.missedAt).toBe(50);
    st = take(st, 44, true);
    expect([st.missedAt, st.failsAt]).toEqual([50, undefined]);
    expect(take(st, 52, true).missedAt).toBeUndefined();
  });
  it('never played: its free take, then the written start', () => {
    for (const level of [2, 3, 4]) {
      const run = session({}, level, 3);
      if (PRINT) console.log(`k-sharm-7, never played, level ${level}: ${run.map((r) => `${r.stage ?? ''} ♩${r.bpm}`).join(', ')}`);
      expect(run[0].stage).toBe('free');
      expect(run[1].bpm).toBeGreaterThanOrEqual(d0.startBpm);
    }
  });
  it('a miss at the opening goes a step down from it, never back to the old ♩30', () => {
    const run = session({ [d0.itemId]: at30 }, 3, 3, [1]);
    expect(run[2].bpm).toBeLessThan(run[1].bpm);
    expect(run[2].bpm).toBeGreaterThan(40);
  });
  it('a goal lowered by misses, a miss not answered yet: still the notch under', () => {
    const tgt = targetBpmOf(l, d0);
    expect(startBpm({ [d0.itemId]: { ...at30, goalBpm: 36 } }, d0, tgt, T, { level: 3 })).toBe(MIN_BPM);
    expect(startBpm({ [d0.itemId]: { ...at30, fails: 1, failsAt: { day: '2026-12-22', bpm: 34 } } }, d0, tgt, T, { level: 3 })).toBe(MIN_BPM);
  });
});
