// The learner-rate backfill (owner 2026-12-08): drill rate evidence read from the pass log learners already have
// (timestamps and clean bpm per item and day), so existing practice counts at once.
import { describe, expect, it } from 'vitest';
import type { ItemState } from '../src/engine/drills/types';
import { KNOB_FROM } from '../src/engine/mastery/learnerRate';
import { CLIMB_W, DAY_GAIN_W, drillLogEvents, drillPaceOf } from '../src/engine/mastery/rateEvents';

const TARGET = 83;

/** An item first played on `day`, its clean takes 40 s apart climbing from `from` to `to` (♩), plus later days' takes. */
function item(i: number, day: string, from: number, to: number, later: { day: string; bpm: number }[] = []): ItemState {
  const passLog: { at: string; bpm: number }[] = [];
  const t0 = Date.parse(`${day}T18:00:00Z`);
  const steps = 10;
  for (let k = 0; k <= steps; k++) passLog.push({ at: new Date(t0 + k * 40_000).toISOString(), bpm: Math.round(from * (to / from) ** (k / steps)) });
  for (const l of later) passLog.push({ at: `${l.day}T18:00:00.000Z`, bpm: l.bpm });
  return {
    itemId: `maj:k${i}`,
    family: 'sim' as ItemState['family'],
    key: i,
    hands: 'RL',
    cleanBpm: Math.max(to, ...later.map((l) => l.bpm)),
    goalBpm: TARGET,
    targetBpm: TARGET,
    streak: 0,
    fails: 0,
    ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 },
    takes: passLog.length,
    last: passLog[passLog.length - 1].at,
    history: [],
    passLog,
  } as ItemState;
}
const dayOf = (d: number) => new Date(Date.parse('2026-11-20T00:00:00Z') + d * 86_400_000).toISOString().slice(0, 10);
const paceOfItems = (items: ItemState[], today: string) =>
  drillPaceOf(undefined, Object.fromEntries(items.map((x) => [x.itemId, x])), 'drill:technique', today, () => 'technique').pace;

describe('learner-rate backfill from the pass log', () => {
  it('9 keys over 9 days, each to a clean ♩133 on a target of ♩83 within its first day: the pace comes out above 1.05', () => {
    const items = [...Array(9).keys()].map((i) => item(i, dayOf(i), 66, 133));
    const pace = paceOfItems(items, dayOf(9));
    expect(pace).toBeGreaterThan(KNOB_FROM);
  });

  it('a learner whose first days end below the target is not sped up', () => {
    const items = [...Array(9).keys()].map((i) => item(i, dayOf(i), 55, 66));
    expect(paceOfItems(items, dayOf(9))).toBeLessThanOrEqual(1);
  });

  it('the events: a first-day climb (weight CLIMB_W) and day-to-day gains without minutes (weight DAY_GAIN_W)', () => {
    const st = item(0, dayOf(0), 60, 75, [
      { day: dayOf(1), bpm: 78 },
      { day: dayOf(2), bpm: 82 },
    ]);
    const evs = drillLogEvents(st);
    const climb = evs.filter((e) => e.item.startsWith('climb:'));
    const day = evs.filter((e) => e.item.startsWith('day:'));
    expect(climb).toHaveLength(1);
    expect(climb[0].w).toBe(CLIMB_W);
    expect(day.length).toBeGreaterThan(0);
    for (const e of day) expect(e.w).toBe(DAY_GAIN_W);
    // a day already covered by a cold pair with minutes gets no day-based event
    expect(drillLogEvents(st, new Set([dayOf(1), dayOf(2)])).filter((e) => e.item.startsWith('day:'))).toHaveLength(0);
  });

  it('no climb event when the log does not start with the item (its first play is older than the log)', () => {
    const st = { ...item(0, dayOf(3), 60, 75), history: [{ at: `${dayOf(0)}T18:00:00.000Z`, bpm: 50 }] } as ItemState;
    expect(drillLogEvents(st).filter((e) => e.item.startsWith('climb:'))).toHaveLength(0);
  });
});
