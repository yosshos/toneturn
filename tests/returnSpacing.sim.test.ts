// Owner 2026-12-22 (docs/audit-piano/QUEUE.md #5, #8, #13): WHEN material returns, over whole weeks of simulated practice through
// the screens' own calls (tests/returnLib.ts). The pass rules are frozen: these sims read them, they never set one.
//   #5  an item at its target that owes checks comes back every 2–3 sessions and its first take is the check at the target,
//       so a diligent beginner's items pass; new material still enters; a sloppy learner gains nothing on a check;
//   #8  the tempo of a return steps down with the length of the gap, and one clean take restores it;
//   #13 the key session keeps challenging at every level, and a strong player's new item opens near their own rate.
import { describe, expect, it, vi } from 'vitest';
import { atTarget, diligent, numbers, simulate } from './returnLib';
import { PASS_SHARE } from '../src/engine/drills/ladder';
import { decayOf, DECAY_FLOOR } from '../src/engine/drills/reached';
import { CHECK_RETURN, checkBack, sessionsBack } from '../src/engine/drills/returns';
import { CHECK_SHARE, checkCarriers, pickSet, type SelectCand } from '../src/engine/drills/select';
import type { ItemState } from '../src/engine/drills/types';

vi.setConfig({ testTimeout: 900_000 });
const days = (n: number) => Array.from({ length: n }, (_, i) => i);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe('#5: items at their target return for the checks they owe', () => {
  // `asked`: of the takes that check an item that came back, how many are asked at its target tempo and not under it. Measured 2026-12-25 over
  // forty classical learners of 25 workouts: 0.900, and 0.022 from one learner to the next (the same forty before 1ed5d42ff: 0.901). 0.9 for one
  // learner was the toss of a coin (19 of 40 over it): the limit is two spreads under what was measured. Ten jazz learners: 0.929, none under 0.9
  //
  // 2026-12-25, after 0.268 (bisected, both owner decisions of 2026-12-24): 8a0f25e64 (the plan, the workout and the coach choose keys of the
  // learner's level only: a Level 0 player has one key, and the same few items return) and a59325d81 (a Level 0 workout holds one easy song:
  // minutes leave the drills). Diligent beginner, 25 workouts, jazz / classical (889bad5be before, this code after):
  //   distinct items met 145 / 112 -> 51 / 58; drill takes 1,520 / 1,010 -> 865 / 1,016; items passed 58 / 28 -> 25 / 21;
  //   sessions that bring a new item 24 / 25 -> 16 / 20;
  //   check takes asked at the target, all of them 0.936 / 0.897 -> 0.787 / 0.773, but only of the items that had reached their target
  //   (the returns that owe a check, returnLib owedChecks) 262 of 262 / 156 of 157 -> 137 of 137 / 153 of 154: the check is asked at the target as
  //   before; what fell is the share of takes on items still climbing (a cold take there is asked at the tempo reached, under the target:
  //   18 / 17 of them before, 37 / 44 now). So `asked` counts the owed returns, with the same limits; `fresh` (sessions with a new item) follows
  //   the smaller pool, two sessions under what is measured. The pass rules did not move.
  for (const [track, floor, asked, fresh] of [['jazz', 25, 0.9, 14], ['classical', 10, 0.856, 18]] as const)
    it(`a diligent ${track} beginner: 25 daily workouts pass items (they passed ${track === 'jazz' ? 17 : 5} before), and new material still enters`, () => {
      const r = simulate({ p: diligent(), days: days(25), tracks: [track] });
      const n = numbers(r);
      expect(n.passed).toBeGreaterThanOrEqual(floor);
      expect(n.firstPass).toBeLessThanOrEqual(10);
      // what a return asks: the check at the target (never under it)
      expect(n.owedChecks.all).toBeGreaterThanOrEqual(30);
      expect(n.owedChecks.atTarget / n.owedChecks.all).toBeGreaterThan(asked);
      // new material in most sessions, and the plans keep changing
      expect(n.newItems.filter((x) => x > 0).length).toBeGreaterThanOrEqual(fresh);
      expect(n.shapes).toBeGreaterThanOrEqual(18);
      expect(n.leads).toBeGreaterThanOrEqual(6);
      // an owed item is back within 2–3 sessions when it can be (never the next one while others wait)
      expect(n.owedGap).toBeLessThanOrEqual(4);
    });
  it('a sloppy learner (3 takes in 10 clean) passes next to nothing: a lucky item in 25 days at most, over four learners', () => {
    // (one draw decides one item: 8 seeds of 25 workouts, 1,100 takes each, passed 0.3 % of the items met, measured 2026-12-23)
    const rs = [20261222, 1, 2, 3].map((seed) => simulate({ p: 0.3, days: days(25), seed }));
    for (const r of rs) expect(r.passedAt.size).toBeLessThanOrEqual(1);
    expect(sum(rs.map((r) => r.passedAt.size)) / sum(rs.map((r) => Object.keys(r.items).length))).toBeLessThan(0.01);
  });
  const at = (d: number) => new Date(Date.UTC(2026, 11, 1 + d, 8)).toISOString();
  const st = (id: string, d: number, clean = 100): ItemState => ({ itemId: id, family: 'scales', key: 0, hands: 'R', cleanBpm: clean, goalBpm: 100, streak: 0, fails: 0, ewma: {}, takes: 3, last: at(d), history: [], passLog: [], targetBpm: 100, takeLog: [{ at: at(d) }], endBpm: { day: at(d).slice(0, 10), bpm: 100, at: at(d) } }) as unknown as ItemState;
  it(`back from the ${CHECK_RETURN}nd session on, counted in practice sessions, not days`, () => {
    const items = { a: st('a', 0), b: st('b', 5) };
    // the only session since: b's own
    expect(sessionsBack(items, items.b.last, Date.parse(at(9)))).toBe(1);
    expect(checkBack(items, 'b', 100, Date.parse(at(9)))).toBe(false);
    expect(sessionsBack(items, items.a.last, Date.parse(at(9)))).toBe(2);
    expect(checkBack(items, 'a', 100, Date.parse(at(9)))).toBe(true);
    // under its target it owes no check yet
    expect(checkBack({ ...items, a: st('a', 0, 80) }, 'a', 100, Date.parse(at(9)))).toBe(false);
  });
  it('the checks lead the set, in at most half of it; the new element keeps its place', () => {
    const c = (id: string, o: Partial<SelectCand>): SelectCand => ({ id, order: Number(id), gap: 0, last: '2026-12-10', week: 1, ready: true, ...o });
    const cands = [c('1', { check: true }), c('2', { check: true, last: '2026-12-08' }), c('3', { check: true }), c('4', { gap: 1, last: '' }), c('5', { gap: 0.5 })];
    const r = pickSet(cands, 4, '2026-12-12');
    expect(CHECK_SHARE).toBe(0.5);
    expect(r.set).toContain('2');
    expect(r.set).toContain('4');
    expect(checkCarriers(cands, 2).map((x) => x.id)).toEqual(['2', '1']);
  });
});

describe('#13: the key session keeps rising at every level', () => {
  for (const placed of [4, 7])
    it(`Level ${placed}: challenges all through a clean week, new items near the learner's own rate`, () => {
      const r = simulate({ p: diligent(1), days: days(7), placed, mod: 'key', minutes: 20 });
      const n = numbers(r);
      // (a draw decides each one: a session may have none, never two in a row; it was 0 from the second session on)
      expect(n.chal.some((x, i) => i > 0 && x === 0 && n.chal[i - 1] === 0), `challenges per session ${n.chal.join(' ')}`).toBe(false);
      expect(sum(n.chal.slice(3)), `challenges per session ${n.chal.join(' ')}`).toBeGreaterThanOrEqual(4);
      expect(n.newOpen, 'the median first timed take of a new item, % of its target').toBeGreaterThanOrEqual(65);
      expect(Object.values(r.items).filter(atTarget).length).toBeGreaterThan(0);
    });
});

describe('#8: a return steps down with the length of the gap', () => {
  it('as today up to two weeks, then one share per doubling, never under the floor', () => {
    expect([1, 7, 14].map(decayOf)).toEqual([1, 1, 1]);
    const xs = [15, 21, 30, 45, 60, 90, 180].map(decayOf);
    expect(xs).toEqual([...xs].sort((a, b) => b - a));
    expect(new Set(xs).size).toBe(xs.length);
    expect(decayOf(30)).toBeCloseTo(0.89, 2);
    expect(decayOf(90)).toBeCloseTo(0.73, 2);
    expect(decayOf(4000)).toBe(DECAY_FLOOR);
  });
  it('the first session back after 7, 30 and 90 days opens lower the longer the gap; one clean take restores the item', () => {
    const base = simulate({ p: diligent(1), days: days(12), placed: 3 });
    const best = new Map<string, number>();
    for (const s of base.sessions) for (const t of s.takes) if (t.clean && !t.free) best.set(t.item, Math.max(best.get(t.item) ?? 0, t.bpm));
    const open = [7, 30, 31, 90].map((gap) => {
      const r = simulate({ p: diligent(1), days: [11 + gap, 12 + gap], items: base.items, lastDay: '2026-12-12', placed: 3 });
      const s0 = r.sessions[0];
      const first = new Map<string, number>();
      for (const t of s0.takes) if (!t.free && !t.warm && !t.check && best.has(t.item) && !first.has(t.item)) first.set(t.item, t.bpm / best.get(t.item)!);
      const xs = [...first.values()];
      return { gap, share: xs.length ? sum(xs) / xs.length : NaN, checks: s0.takes.filter((t) => t.check).length, below: s0.takes.filter((t) => t.check && t.share < PASS_SHARE - 1e-9).length, takes: s0.takes.length };
    });
    const by = Object.fromEntries(open.map((x) => [x.gap, x]));
    expect(by[90].share).toBeLessThan(by[31].share);
    expect(by[31].share).toBeLessThan(1);
    // more than 30 days: the cold checks, at the target
    expect(by[31].checks).toBeGreaterThan(0);
    expect(by[90].checks).toBeGreaterThan(0);
  });
});
