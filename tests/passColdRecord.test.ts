// 2026-12-09 the cold record (ladder.ts coldRecord): misses of the day's check count against EVERY pass path of the one
// pass definition (itemPass) — the normal 2-day path needs V1's pair of clean checks on two later days (a miss between
// resets it) and ≥ 2/3 of the last ≤ 6 checks clean; a one-day pass (margin, retention) needs the day's check clean and
// a spotless record. Before it, the pass log kept only clean takes, so a learner clean 30 % of the time passed (LIVE
// harness 1.00 at p = 0.3; now 0.36, V1's 0.36).
import { describe, expect, it } from 'vitest';
import { coldRecord, itemPass } from '../src/engine/drills/ladder';
import type { ItemState } from '../src/engine/drills/types';

const T = 100;
const at = (d: number, m = 0) => new Date(Date.UTC(2026, 10, 2 + d, 18, m)).toISOString();
const day = (d: number) => at(d).slice(0, 10);
/** Day `d`: the day's check (cold, `clean`) then clean warm takes at `bpm`. */
function st(days: { d: number; check: boolean; bpm?: number; warm?: number }[], extra: Partial<ItemState> = {}): ItemState {
  const passLog: NonNullable<ItemState['passLog']> = [];
  const cold: NonNullable<ItemState['cold']> = [];
  for (const x of days) {
    const b = x.bpm ?? T;
    cold.push({ at: at(x.d), bpm: b, clean: x.check, gap: null });
    if (x.check) passLog.push({ at: at(x.d), bpm: b, cold: true });
    for (let i = 1; i <= (x.warm ?? 3); i++) passLog.push({ at: at(x.d, i), bpm: T });
  }
  return { itemId: 'scales:scale:0:RL:major:o2', key: 0, history: [], passLog, cold, coldSince: at(days[0].d), firstTargetDay: day(days[0].d), ...extra } as unknown as ItemState;
}
const pass = (s: ItemState) => itemPass(s, 60, T);

describe('the normal path rests on the cold record', () => {
  it('one lucky clean check after misses no longer passes', () => {
    expect(pass(st([{ d: 0, check: false }, { d: 1, check: false }, { d: 2, check: false }, { d: 3, check: true }])).target).toBe(false);
  });
  it('a clean pair passes once the record holds 4 checks, 2/3 of them clean (owner 2026-12-09, sessions rule)', () => {
    // the target's own session (d 0) never counts; 3 later checks are under RECORD_MIN (4)
    expect(pass(st([{ d: 0, check: false }, { d: 1, check: true }, { d: 2, check: true }, { d: 3, check: true }])).target).toBe(false);
    expect(pass(st([{ d: 0, check: false }, { d: 1, check: true }, { d: 2, check: true }, { d: 3, check: true }, { d: 4, check: true }]))).toMatchObject({ target: true, by: 'normal' });
  });
  it('a miss between the two clean checks resets the pair', () => {
    expect(pass(st([{ d: 0, check: false }, { d: 1, check: true }, { d: 2, check: false }, { d: 3, check: true }])).target).toBe(false);
  });
  it('the pair needs the share too: ≥ 2/3 of the last ≤ 6 checks clean', () => {
    const misses = [0, 1, 2, 3].map((d) => ({ d, check: false }));
    expect(pass(st([...misses, { d: 4, check: true }, { d: 5, check: true }])).target).toBe(false);
    expect(pass(st([...misses, { d: 4, check: true }, { d: 5, check: true }, { d: 6, check: true }, { d: 7, check: true }])).target).toBe(true);
  });
  it('an item with no record (never measured cold) keeps the old rule', () => {
    const s = st([{ d: 0, check: true }, { d: 1, check: true }]);
    expect(pass({ ...s, cold: undefined }).target).toBe(true);
    expect(coldRecord({ ...s, cold: undefined }, T)).toBeNull();
  });
  it('the check after one light warm-up is a check (checks[]), a miss too', () => {
    const s = st([{ d: 0, check: false }, { d: 1, check: true }]);
    const checks = [{ at: at(2), bpm: T, clean: false, wu: 80 }, { at: at(3), bpm: T, clean: true, wu: 80 }];
    const s2 = { ...s, checks, passLog: [...s.passLog!, { at: at(3), bpm: T, wu: 80 }, { at: at(3, 1), bpm: T }] };
    expect(coldRecord(s2, T)!.map((c) => c.clean)).toEqual([false, true, false, true]);
    expect(pass(s2).target).toBe(false);
  });
  it('the switch-off of the record (harness ablation) is the old rule', () => {
    const s = st([{ d: 0, check: false }, { d: 1, check: false }, { d: 2, check: false }, { d: 3, check: true }]);
    expect(itemPass(s, 60, T, { coldRecord: false }).target).toBe(true);
  });
});

describe('a one-day pass needs a spotless record', () => {
  it('the margin: the day check clean at ≥ 1.2 × on a clean record passes', () => {
    expect(pass(st([{ d: 0, check: true, bpm: 125 }]))).toMatchObject({ target: true, by: 'margin' });
  });
  it('the margin: a miss in the last checks blocks it', () => {
    expect(pass(st([{ d: 0, check: false, bpm: 125 }, { d: 1, check: true, bpm: 125 }])).target).toBe(false);
  });
  it('the margin: a missed check that day blocks a later 1.2× take', () => {
    const s = st([{ d: 0, check: false }]);
    const s2 = { ...s, passLog: [{ at: at(0, 5), bpm: 125 }, { at: at(0, 6), bpm: T }, { at: at(0, 7), bpm: T }] };
    expect(pass(s2).target).toBe(false);
  });
  it('retention: the day check clean at the target passes; a missed check that day does not', () => {
    const rf = { retainFrom: day(0) };
    expect(pass(st([{ d: 0, check: true }], rf))).toMatchObject({ target: true, by: 'retain' });
    expect(pass(st([{ d: 0, check: false, warm: 5 }], rf)).target).toBe(false);
    expect(pass(st([{ d: 0, check: false }, { d: 1, check: true }], rf)).target).toBe(false);
  });
});
