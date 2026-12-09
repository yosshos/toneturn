// 2026-12-09 the cold record (ladder.ts coldRecord): misses of the day's check count against EVERY pass path of the one
// pass definition (itemPass) — the normal 2-day path needs V1's pair (RECORD_PAIR) of clean checks on two later days (a
// miss between resets it) and ≥ RECORD_SHARE of the last ≤ RECORD_WINDOW checks clean, at ≥ RECORD_MIN checks (owner
// 2026-12-09: 3; the numbers below come from the constants, so a rule change is a one-line change); a one-day pass (margin, retention) needs the day's check clean and
// a spotless record. Before it, the pass log kept only clean takes, so a learner clean 30 % of the time passed (LIVE
// harness 1.00 at p = 0.3; now 0.36, V1's 0.36).
import { describe, expect, it } from 'vitest';
import { RECORD_MIN, RECORD_PAIR, RECORD_SHARE, RECORD_WINDOW, coldRecord, itemPass } from '../src/engine/drills/ladder';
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
/** Days 0..n-1 (day 0 = the target's own session, never a counting check). */
const days = (n: number, check: (d: number) => boolean) => Array.from({ length: n }, (_, d) => ({ d, check: check(d) }));
/** The fewest clean checks after `misses` counting misses that pass: a clean pair, ≥ RECORD_MIN checks, ≥ RECORD_SHARE of
 *  the last ≤ RECORD_WINDOW clean. */
function cleanNeeded(misses: number): number {
  for (let c = RECORD_PAIR; ; c++) {
    const w = Math.min(RECORD_WINDOW, misses + c);
    if (misses + c >= RECORD_MIN && Math.min(c, w) / w >= RECORD_SHARE - 1e-9) return c;
  }
}

describe('the normal path rests on the cold record', () => {
  it('one lucky clean check after misses no longer passes', () => {
    expect(pass(st(days(RECORD_MIN + 1, (d) => d === RECORD_MIN))).target).toBe(false);
  });
  it('a clean pair passes once the record holds RECORD_MIN checks, RECORD_SHARE of them clean (owner 2026-12-09, sessions rule)', () => {
    // the target's own session (d 0) never counts; RECORD_MIN - 1 later checks are under RECORD_MIN
    expect(pass(st(days(RECORD_MIN, (d) => d > 0))).target).toBe(false);
    expect(pass(st(days(RECORD_MIN + 1, (d) => d > 0)))).toMatchObject({ target: true, by: 'normal' });
  });
  it('with RECORD_MIN = 3: miss, clean, clean passes; clean, miss, clean does not (no clean pair)', () => {
    const run = (checks: boolean[]) => pass(st([{ d: 0, check: false }, ...checks.map((check, i) => ({ d: i + 1, check }))])).target;
    const pairAtEnd = [...Array(RECORD_MIN - RECORD_PAIR).fill(false), ...Array(RECORD_PAIR).fill(true)];
    expect(run(pairAtEnd)).toBe(pairAtEnd.filter(Boolean).length / pairAtEnd.length >= RECORD_SHARE - 1e-9);
    expect(run(Array.from({ length: RECORD_MIN }, (_, i) => i % 2 === 0))).toBe(false);
  });
  it('a miss between the two clean checks resets the pair', () => {
    expect(pass(st([{ d: 0, check: false }, { d: 1, check: true }, { d: 2, check: false }, { d: 3, check: true }])).target).toBe(false);
  });
  it('the pair needs the share too: ≥ RECORD_SHARE of the last ≤ RECORD_WINDOW checks clean', () => {
    const M = RECORD_MIN; // counting misses (days 1..M) before the clean run
    const c = cleanNeeded(M);
    expect(c, 'a pair alone behind the misses must fall short of the share').toBeGreaterThan(RECORD_PAIR);
    const rec = (n: number) => st(days(M + 1 + n, (d) => d > M));
    expect(pass(rec(c - 1)).target).toBe(false);
    expect(pass(rec(c)).target).toBe(true);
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
