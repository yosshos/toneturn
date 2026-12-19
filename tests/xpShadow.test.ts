// SPEC-XP §1.8 / §9 (owner Q6): the one take writer in shadow — the repeat counter, the rate clock, the device log beside
// the old XP and the detail rows' d.xp2. Nothing here is shown or booked while the switch is off.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookTake, loadXp2, mergeXp2Counts, nextRepeat, passageBand, resetXp2, xp2DetailSink, XP2_HOLD_MS, XP2_KEEP } from '../src/storage/xpShadow';
import { repeatKey, XP_FLOOR, xpV2Live } from '../src/engine/xp';
import type { TakeDetail } from '../src/engine/takeDetail';

class Mem {
  m = new Map<string, string>();
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}
const T0 = Date.parse('2026-12-21T10:00:00');
const key = repeatKey({ kind: 'item', itemId: 'scale:C' });
const book = (o: Partial<Parameters<typeof bookTake>[0]> = {}) => bookTake({ playMs: 60_000, verdict: 'clean', acc: 1, graded: 16, ended: true, band: 'work', key, module: 'drill', old: 9, at: T0, ...o });

beforeEach(() => {
  (globalThis as { localStorage?: unknown }).localStorage = new Mem();
  resetXp2();
});

describe('bookTake: the one writer, in shadow', () => {
  it('the switch is off: the shadow never books', () => {
    expect(xpV2Live()).toBe(false);
  });
  it('a real take is logged beside the old XP and counted on its repeat key', () => {
    const r = book();
    expect(r.xp).toBe(23);
    const s = loadXp2();
    expect(s.takes).toHaveLength(1);
    expect(s.takes[0]).toMatchObject({ m: 'drill', xp: 23, old: 9, n: 1, band: 'work' });
    expect(Object.values(s.days)[0]).toEqual({ xp: 23, old: 9, takes: 1 });
  });
  it('a take that is not real playing earns nothing and moves no counter', () => {
    expect(book({ ended: false }).xp).toBe(0);
    expect(loadXp2().takes).toHaveLength(0);
    expect(nextRepeat(key, T0)).toBe('full');
  });
  it('the repeat rule: the 7th take is half, the 16th the floor', () => {
    let last = 0;
    for (let i = 0; i < 16; i++) last = book({ at: T0 + i * 200_000 }).xp;
    const s = loadXp2();
    expect(s.takes[6].xp).toBe(Math.round(22.5 / 2)); // round(raw / 2), raw = 5 × 2 × 1.5 × 1.5
    expect(last).toBe(XP_FLOOR);
  });
  it('a new local day starts the count afresh', () => {
    for (let i = 0; i < 7; i++) book({ at: T0 + i * 200_000 });
    expect(book({ at: T0 + 86_400_000 }).repeat).toBe('full');
  });
  it('the rate ceiling reads the gap since the last booked take', () => {
    book({ at: T0 });
    const r = book({ at: T0 + 5_000, playMs: 30_000, band: 'stretch' });
    expect(r.rateCut).toBe(true);
    expect(r.xp).toBe(3);
  });
  it('two devices: the counter merges by the larger count', () => {
    book();
    mergeXp2Counts({ day: '2026-12-21', n: { [key]: 9 } });
    expect(nextRepeat(key, T0)).toBe('half');
  });
  it('the log keeps its newest takes', () => {
    for (let i = 0; i < XP2_KEEP + 5; i++) book({ key: `k${i}`, at: T0 + i * 200_000 });
    expect(loadXp2().takes).toHaveLength(XP2_KEEP);
  });
});

describe('passageBand: the tempo rules on a passage', () => {
  const pk = repeatKey({ kind: 'piece', pieceId: 'minuet', fromBar: 1 });
  it('a first clean take is stretch; under the working tempo is comfort; the untimed stage is work', () => {
    expect(passageBand(pk, 80, true)).toBe('stretch');
    expect(passageBand(pk, 60, false)).toBe('comfort');
    expect(passageBand(pk, 60, false, 'rubato')).toBe('work');
    expect(passageBand(pk, 80, false)).toBe('stretch'); // at the last clean tempo: push
  });
});

describe('d.xp2 on the detail rows', () => {
  const det = (k: TakeDetail['k'], id: string): TakeDetail => ({ k, id, at: new Date(T0).toISOString(), verdict: 'clean', tempo: 90, acc: 1, d: {} });
  it('a row emitted after its booking is stamped at once', () => {
    const out: TakeDetail[] = [];
    const sink = xp2DetailSink((t) => out.push(t));
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    book({ detailId: 'piece-1' });
    sink(det('piece', 'piece-1'));
    vi.useRealTimers();
    expect(out[0].d.xp2).toMatchObject({ xp: 23, n: 1 });
  });
  it('a drill row emitted before its booking waits for it, and goes on unstamped when none comes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const out: TakeDetail[] = [];
    const sink = xp2DetailSink((t) => out.push(t));
    sink(det('drill', 'scale:C'));
    expect(out).toHaveLength(0);
    book({ detailId: 'scale:C' });
    expect(out).toHaveLength(1);
    expect(out[0].d.xp2).toMatchObject({ xp: 23 });
    sink(det('drill', 'other'));
    vi.advanceTimersByTime(XP2_HOLD_MS + 1);
    expect(out).toHaveLength(2);
    expect(out[1].d.xp2).toBeUndefined();
    vi.useRealTimers();
  });
});
