// SPEC-LEVEL-TEST v2.12 §7 / SPEC-BADGES A-PM-3 steps 1 and 4 (fixture lt-takes-test-only): a level-test take writes no
// ladder state, counters, practice day, stats, snapshot or XP — only the item's test tally and test-flagged events.
import { describe, expect, it } from 'vitest';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';
import { applyTake } from '../src/engine/drills/ladder';
import { mergeItem } from '../src/storage/drillMerge';
import { ProgressStore } from '../src/storage/progress';
import { memoryKV } from '../src/storage/kv';
import type { RatingEvent } from '../src/engine/rating';

const item = (o: Partial<ItemState> = {}): ItemState => ({
  itemId: 'scales:scale:0:RL:parallel:o2', family: 'scales' as ItemState['family'], key: 0, hands: 'RL', cleanBpm: 72, goalBpm: 80, streak: 1, fails: 0,
  ewma: { cv: 0.1, sd: 9, vsd: 0, hands: 0, acc: 0.9 }, takes: 4, last: '2026-11-20T10:00:00Z', history: [{ at: '2026-11-20T10:00:00Z', bpm: 72, cv: 0.1 }], targetBpm: 100, ...o,
});
const clean = (bpm: number): TakeMetrics => ({ verdict: 'clean', bpm, nps: 4, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 5 }) as unknown as TakeMetrics;
const AT = '2026-12-01T10:00:00.000Z';

describe('lt-takes-test-only', () => {
  it('applyTake with `test`: every ladder field unchanged, only ItemState.test', () => {
    const st0 = item();
    let st = st0;
    for (let i = 0; i < 20; i++) st = applyTake(st, clean(100), 100, AT, undefined, { test: true, channel: i % 2 ? 'page-sight' : 'ear-fresh', activeMs: 5000, vary: true }).state;
    const { test, ...rest } = st;
    expect(rest).toEqual(st0);
    expect(test).toEqual({ n: 20, clean: 20, sight: 10, fresh: 10, bestBpm: 100, at: AT });
  });
  it('the test tally merges max per field, the latest `at`', () => {
    const a = item({ test: { n: 3, clean: 1, sight: 0, fresh: 2, bestBpm: 90, at: '2026-12-01T10:00:00Z' } });
    const b = item({ test: { n: 2, clean: 2, sight: 1, fresh: 0, bestBpm: 80, at: '2026-12-02T10:00:00Z' } });
    expect(mergeItem(a, b).test).toEqual({ n: 3, clean: 2, sight: 1, fresh: 2, bestBpm: 90, at: '2026-12-02T10:00:00Z' });
  });
  it('recordDrill with a test take: no XP, stats day, counts, take counts, gains or snapshot; flagged events only', async () => {
    const store = new ProgressStore(memoryKV());
    const before = await store.loadProgress();
    const st = applyTake(item(), clean(100), 100, AT, undefined, { test: true }).state;
    const ev = { id: 'lt:1', skill: 'technique', difficulty: 900, correct: true, at: AT } as RatingEvent;
    const p = await store.recordDrill(st, [ev], 0, { verdict: 'clean', hands: 'RL', cv: 0.02, test: true }, { test: true, takeCounts: { day: '2026-12-01', n: 5 } as never });
    expect(p.xp).toBe(before.xp);
    expect(p.stats?.days ?? []).toEqual(before.stats?.days ?? []);
    expect(p.counts).toEqual(before.counts);
    expect(p.takeCounts).toEqual(before.takeCounts);
    expect(p.weekGains).toEqual(before.weekGains);
    expect(p.snapshots ?? []).toEqual(before.snapshots ?? []);
    expect(p.statsDays).toEqual(before.statsDays);
    expect(p.drillItems?.[st.itemId]?.test?.n).toBe(1);
    expect(p.drillItems?.[st.itemId]?.takes).toBe(4);
    expect(p.ratingEvents?.find((e) => e.id === 'lt:1')?.test).toBe(true);
  });
});
