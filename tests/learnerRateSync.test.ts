// The learner-rate records travel with the learner (owner rule never-lose-progress, 2026-12-08): they live in the synced
// settings (Settings.learnerRates), two devices' copies join instead of one replacing the other, and the old device
// store (localStorage) is migrated into the book once.

import { afterEach, describe, expect, it } from 'vitest';
import { bookWithEvents, clearDeviceRates, DEVICE_RATES_KEY, deviceRates, emptyRate, mergeRateBooks, mergeRateRecords, migrateDeviceRates, paceOf, rateResetDay, resetRateBook, RATE_RESET, type RateBook, type RateEvent } from '../src/engine/mastery/learnerRate';
import { bookWithDerived } from '../src/engine/mastery/rateEvents';
import { DEFAULT_SETTINGS, DEVICE_SETTINGS, mergeCloudSettings, withoutDeviceSettings, type Settings } from '../src/storage/progress';

const ev = (item: string, day: string, z: number): RateEvent => ({ item, day, z });
// a fast learner: 8 cold pairs on 4 days over 2 units
const FAST: RateEvent[] = ['2026-11-01', '2026-11-03', '2026-11-05', '2026-11-07'].flatMap((d) => [ev('piece:a:U1', d, 0.6), ev('piece:a:U2', d, 0.6)]);

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
afterEach(() => mem.clear());

describe('the synced book', () => {
  it('lives in the settings that go to the cloud (not a device key)', () => {
    expect(DEVICE_SETTINGS).not.toContain('learnerRates');
    const s: Settings = { ...DEFAULT_SETTINGS, learnerRates: bookWithEvents(undefined, 'piece:piano', FAST) };
    expect(withoutDeviceSettings(s).learnerRates?.['piece:piano'].events.length).toBe(8);
  });
  it('events in, pace out: the step is kept in the book; nothing moved → the same book', () => {
    const b = bookWithEvents(undefined, 'piece:piano', FAST)!;
    expect(bookWithEvents(b, 'piece:piano', [])).toBe(b);
    const r = paceOf(b, 'piece:piano', '2026-11-10');
    expect(r.pace).toBeGreaterThan(1); // up as far as the shrunk estimate supports at once (no weekly cap, 2026-12-08)
    expect(r.book!['piece:piano'].appliedDay).toBe('2026-11-10');
    expect(paceOf(r.book, 'piece:piano', '2026-11-10').book).toBe(r.book);
    expect(paceOf(undefined, 'piece:guitar', '2026-11-24')).toEqual({ pace: 1, book: undefined });
  });
  it('two devices join: the union of the events, the later applied pace (a tie: the slower)', () => {
    const a = { ...emptyRate('x'), events: [ev('u', '2026-11-01', 0.2), ev('v', '2026-11-02', 0.1)], applied: 1.1, appliedDay: '2026-11-20' };
    const b = { ...emptyRate('x'), events: [ev('v', '2026-11-02', 0.1), ev('w', '2026-11-03', -0.3)], applied: 0.9, appliedDay: '2026-11-21' };
    const m = mergeRateRecords(a, b)!;
    expect(m.events.map((e) => e.item)).toEqual(['u', 'v', 'w']);
    expect(m.applied).toBe(0.9);
    expect(mergeRateRecords({ ...a, appliedDay: 'd' }, { ...b, appliedDay: 'd' })!.applied).toBe(0.9);
    const books = mergeRateBooks({ x: a }, { x: b, y: emptyRate('y') })!;
    expect(Object.keys(books).sort()).toEqual(['x', 'y']);
    expect(mergeRateBooks(undefined, { y: emptyRate('y') })).toEqual({ y: emptyRate('y') });
  });
  it('a cloud copy never takes this device\'s events away (mergeCloudSettings joins the books)', () => {
    const local: Settings = { ...DEFAULT_SETTINGS, learnerRates: { x: { ...emptyRate('x'), events: [ev('u', '2026-11-01', 0.2)] } } };
    const remote: Partial<Settings> = { learnerRates: { x: { ...emptyRate('x'), events: [ev('w', '2026-11-03', 0.1)] } } };
    const next = mergeCloudSettings(local, remote, undefined, DEFAULT_SETTINGS.progressEpoch!);
    expect(next.learnerRates!.x.events.map((e) => e.item)).toEqual(['u', 'w']);
    expect(mergeCloudSettings(local, {}, undefined, DEFAULT_SETTINGS.progressEpoch!).learnerRates).toEqual(local.learnerRates);
  });
});

describe('Reset my pace (L-155)', () => {
  const fast = () => paceOf(bookWithEvents(undefined, 'piece:piano', FAST), 'piece:piano', '2026-11-10').book!;
  it('empties the book: the pace is back to 1 and the reset day is kept', () => {
    const b = resetRateBook(fast(), '2026-11-12');
    expect(Object.keys(b)).toEqual([RATE_RESET]);
    expect(rateResetDay(b)).toBe('2026-11-12');
    expect(paceOf(b, 'piece:piano', '2026-11-12').pace).toBe(1);
  });
  it("another device's older copy never brings the old events or pace back", () => {
    const old = fast();
    const b = resetRateBook(old, '2026-11-12');
    for (const m of [mergeRateBooks(b, old)!, mergeRateBooks(old, b)!]) {
      expect(m['piece:piano'].events).toEqual([]);
      expect(m['piece:piano'].applied).toBe(1);
      expect(paceOf(m, 'piece:piano', '2026-11-13').pace).toBe(1);
    }
    // through the cloud settings join as well
    const local: Settings = { ...DEFAULT_SETTINGS, learnerRates: b };
    const next = mergeCloudSettings(local, { learnerRates: old }, undefined, DEFAULT_SETTINGS.progressEpoch!);
    expect(next.learnerRates!['piece:piano'].events).toEqual([]);
  });
  it('events derived again from the logs count only after the reset day; new evidence builds the pace again', () => {
    const b = resetRateBook(fast(), '2026-11-12');
    expect(bookWithDerived(b, 'piece:piano', FAST, '2026-11-13')).toBe(b);
    expect(bookWithEvents(b, 'piece:piano', FAST)).toBe(b);
    const later = ['2026-11-13', '2026-11-15', '2026-11-17', '2026-11-19'].flatMap((d) => [ev('piece:a:U1', d, 0.6), ev('piece:a:U2', d, 0.6)]);
    const nb = bookWithEvents(b, 'piece:piano', later)!;
    expect(nb['piece:piano'].events.length).toBe(8);
    expect(paceOf(nb, 'piece:piano', '2026-11-20').pace).toBeGreaterThan(1);
    // a later reset elsewhere wins; an earlier one never undoes it
    expect(rateResetDay(mergeRateBooks(resetRateBook(undefined, '2026-11-12'), resetRateBook(undefined, '2026-11-20')))).toBe('2026-11-20');
  });
});

describe('the one-time migration from the device store', () => {
  it('the old records join the book, then the device store goes; a second run has nothing to do', () => {
    const old: RateBook = { 'piece:piano': { ...emptyRate('piece:piano'), events: FAST } };
    mem.set(DEVICE_RATES_KEY, JSON.stringify(old));
    const synced: RateBook = { 'piece:piano': { ...emptyRate('piece:piano'), events: [ev('piece:b:U1', '2026-11-09', 0.1)] } };
    const m = migrateDeviceRates(synced)!;
    expect(m['piece:piano'].events.length).toBe(9);
    clearDeviceRates();
    expect(deviceRates()).toBeNull();
    expect(migrateDeviceRates(m)).toBeNull();
  });
  it('a broken device record is no migration', () => {
    mem.set(DEVICE_RATES_KEY, '{oops');
    expect(deviceRates()).toBeNull();
  });
});
