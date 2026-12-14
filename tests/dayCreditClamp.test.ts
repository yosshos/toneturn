// SPEC-CROSS-MODULE-CREDIT §2.4: credited time — the clamp, surplus, the wall-clock idle guard, the sounding minimum and
// the per-cell cap. Constants are read from the module, never hardcoded.
import { describe, expect, it } from 'vitest';
import { addTake, CELL_CAP_SHARE, creditDay, IDLE_GUARD, matchTake, SOUND_MIN_MS, SOUND_MIN_SHARE, takeSounds, type DayCreditDay, type DayPlan, type PlanBlock, type TakeFact } from '../src/engine/dayCredit';

const T0 = Date.parse('2026-12-14T17:00:00Z');
const plan = (blocks: PlanBlock[]): DayPlan => ({ course: 'keys', created: '2026-12-14T08:00:00Z', device: 'A', rev: 0, total: 0, blocks, cells: [], week: { root: 1, group: 'major' }, at: 0 });
const DB = (k: number) => `scales:scale:1:RL:o${k}`;
/** n takes of `ms` active / `e` sounding each, `gap` apart, in one sitting. */
function play(day: DayCreditDay, p: DayPlan, f: Partial<TakeFact>, n: number, o: { ms: number; e: number; gap: number; t0?: number; device?: string }): DayCreditDay {
  let d = day;
  for (let i = 0; i < n; i++) {
    const fact: TakeFact = { course: 'keys', module: 'drills-key', sitting: 's1', activeMs: o.ms, soundingMs: o.e, ...f };
    d = addTake(d, o.device ?? 'A', fact, matchTake(p, fact), (o.t0 ?? T0) + i * o.gap);
  }
  return d;
}
const empty = (): DayCreditDay => ({ log: {} });

describe('creditDay', () => {
  it('the clamp: min(B, Σ) per block; surplus never fills another block or shortens the rest', () => {
    const p = plan([{ id: 'sc', target: { kind: 'keys' }, minutes: 15, items: [DB(1), DB(2), DB(3), DB(4), DB(5), DB(6)] }, { id: 'im', target: { kind: 'improv', mode: 'improv' }, minutes: 5 }]);
    let d = empty();
    for (let k = 1; k <= 6; k++) d = play(d, p, { item: DB(k), sitting: `s${k}` }, 25, { ms: 10000, e: 9000, gap: 10000, t0: T0 + k * 3600000 });
    const r = creditDay(p, d.log);
    const sc = r.blocks.find((b) => b.id === 'sc')!;
    expect(sc.credited).toBe(15 * 60000);
    expect(sc.state).toBe('done');
    expect(sc.surplus).toBe(25 * 60000 - 15 * 60000);
    expect(r.blocks.find((b) => b.id === 'im')!.credited).toBe(0);
    expect(r.blocks.find((b) => b.id === 'im')!.b).toBe(5 * 60000);
  });
  it('the idle guard: a sitting whose sounding time is under the guard share of its wall time is capped at E ÷ guard', () => {
    const p = plan([{ id: 'sc', target: { kind: 'keys' }, minutes: 30, items: [DB(1)] }]);
    // 10 takes, 60 s active, 5 s sounding, 60 s apart: E = 50 s, wall ≈ 9 min
    const d = play(empty(), p, { item: DB(1) }, 10, { ms: 60000, e: 5000, gap: 60000 });
    const r = creditDay(p, d.log);
    expect(r.blocks[0].credited).toBeCloseTo(50000 / IDLE_GUARD, 0);
  });
  it('the sounding minimum: a take under the floor or under its share of its own expected length credits nothing', () => {
    expect(takeSounds({ soundingMs: SOUND_MIN_MS - 1 })).toBe(false);
    expect(takeSounds({ soundingMs: SOUND_MIN_MS })).toBe(true);
    expect(takeSounds({ soundingMs: 4000, expectedMs: 4000 / SOUND_MIN_SHARE + 100 })).toBe(false);
    expect(takeSounds({ soundingMs: 4000, expectedMs: 4000 / SOUND_MIN_SHARE })).toBe(true);
    const p = plan([{ id: 'sc', target: { kind: 'keys' }, minutes: 10, items: [DB(1)] }]);
    const d = play(empty(), p, { item: DB(1), expectedMs: 10000 }, 5, { ms: 15000, e: 2000, gap: 15000 });
    expect(creditDay(p, d.log).blocks[0].credited).toBe(0);
    expect(Object.values(d.log)[0].takes).toBe(5);
  });
  it('a short seam (its own expected length) still credits', () => {
    const p = plan([{ id: 'rep', target: { kind: 'improv', mode: 'repertoire', piece: 'lib:m' }, minutes: 10 }]);
    const d = play(empty(), p, { module: 'piece', piece: 'lib:m', expectedMs: 2400 }, 1, { ms: 2500, e: 2500, gap: 0 });
    expect(creditDay(p, d.log).blocks[0].credited).toBe(2500);
  });
  it('no farming: one cell gives a block of n cells at most CELL_CAP_SHARE × B ÷ n', () => {
    const n = 6;
    const p = plan([{ id: 'sc', target: { kind: 'keys' }, minutes: 15, items: Array.from({ length: n }, (_, k) => DB(k + 1)) }]);
    const d = play(empty(), p, { item: DB(1) }, 200, { ms: 10000, e: 9000, gap: 10000 });
    const r = creditDay(p, d.log);
    expect(r.blocks[0].credited).toBeCloseTo((CELL_CAP_SHARE * 15 * 60000) / n, 0);
    expect(r.blocks[0].state).toBe('part');
    expect(r.blocks[0].surplus).toBeGreaterThan(0);
  });
  it('off-plan time is grouped with the plan\'s target and never credits a block', () => {
    const p = plan([{ id: 'sc', target: { kind: 'keys' }, minutes: 15, items: [DB(1)] }]);
    const d = play(empty(), p, { item: 'scales:scale:0:RL:o1' }, 12, { ms: 30000, e: 25000, gap: 30000 });
    const r = creditDay(p, d.log);
    expect(r.credited).toBe(0);
    expect(r.off).toHaveLength(1);
    expect(r.off[0].reason).toBe('key');
    expect(r.off[0].planTarget).toEqual({ kind: 'key', root: 1, group: 'major' });
    expect(r.off[0].ms).toBe(12 * 30000);
  });
});
