// SPEC-CROSS-MODULE-CREDIT §2.5: two devices — the log by union (the whole row with the larger ms per key), the plan by
// rev then created; stable block ids; a removed block's credit becomes surplus; the run as a cache of the log.
import { describe, expect, it } from 'vitest';
import { addTake, atOf, creditDay, matchTake, mergeDayCredit, planWins, usedOf, withPlan, type DayCreditDay, type DayPlan, type PlanBlock, type TakeFact } from '../src/engine/dayCredit';
import { mergeAxisRow, cleanAxisRow, type AxisRow } from '../src/storage/axisRows';

const T0 = Date.parse('2026-12-14T17:00:00Z');
const ITEM = 'scales:scale:1:RL:o2';
const blocks: PlanBlock[] = [{ id: 'keys-1', target: { kind: 'keys' }, minutes: 10, items: [ITEM] }, { id: 'im-1', target: { kind: 'improv', mode: 'improv' }, minutes: 5 }];
const plan = (o: Partial<DayPlan> = {}): DayPlan => ({ course: 'keys', created: '2026-12-14T08:00:00Z', device: 'A', rev: 0, total: 15, blocks, cells: [], week: { root: 1, group: 'major' }, at: 0, ...o });
const take = (d: DayCreditDay, p: DayPlan, device: string, sitting: string, n: number, t0 = T0): DayCreditDay => {
  let x = d;
  for (let i = 0; i < n; i++) {
    const f: TakeFact = { course: 'keys', module: 'drills-key', sitting, item: ITEM, activeMs: 30000, soundingMs: 25000 };
    x = addTake(x, device, f, matchTake(p, f), t0 + i * 30000);
  }
  return x;
};

describe('mergeDayCredit', () => {
  it('union of keys; the same key keeps the whole row with the larger ms', () => {
    const p = plan();
    const a = take({ log: {} }, p, 'A', 's1', 4);
    const b = take({ log: {} }, p, 'B', 's9', 2);
    const stale = take({ log: {} }, p, 'A', 's1', 2);
    const m = mergeDayCredit(mergeDayCredit(a, b), stale)!;
    expect(Object.keys(m.log).sort()).toEqual([...Object.keys(a.log), ...Object.keys(b.log)].sort());
    expect(m.log[Object.keys(a.log)[0]]).toEqual(a.log[Object.keys(a.log)[0]]);
    expect(creditDay(p, m.log).blocks[0].credited).toBe(6 * 30000);
  });
  it('a replayed sitting adds nothing, and a second device stops at B', () => {
    const p = plan();
    const a = take({ log: {} }, p, 'A', 's1', 15);
    expect(mergeDayCredit(a, a)).toEqual(a);
    const b = take({ log: {} }, p, 'B', 's2', 15);
    expect(creditDay(p, mergeDayCredit(a, b)!.log).blocks[0].credited).toBe(10 * 60000);
  });
  it('plans: the higher rev wins (a goal change survives an older plan); at equal rev the earlier created', () => {
    const older = plan({ device: 'B', created: '2026-12-14T07:00:00Z' });
    const edited = plan({ rev: 1, total: 20, blocks: [{ ...blocks[0], minutes: 15 }, blocks[1]] });
    expect(planWins(older, edited)).toBe(edited);
    expect(planWins(edited, older)).toBe(edited);
    const early = plan({ device: 'Z', created: '2026-12-14T06:00:00Z' });
    expect(planWins(plan(), early)).toBe(early);
    const m = mergeDayCredit(withPlan(undefined, older), withPlan(undefined, edited))!;
    expect(m.plan).toHaveLength(1);
    expect(m.plan![0].rev).toBe(1);
  });
  it('stable block ids: moving a block keeps its credit; a removed block\'s credit becomes surplus', () => {
    const p = plan();
    const d = take({ log: {} }, p, 'A', 's1', 4);
    const moved = plan({ rev: 1, blocks: [blocks[1], blocks[0]] });
    expect(creditDay(moved, d.log).blocks.find((b) => b.id === 'keys-1')!.credited).toBe(4 * 30000);
    // a workout row on a block that is gone
    const f: TakeFact = { course: 'keys', module: 'workout', sitting: 'w', block: 'gone-1', activeMs: 60000, soundingMs: 60000 };
    const d2 = addTake(d, 'A', f, { kind: 'block', blockKey: 'gone-1' }, T0 + 600000);
    const r = creditDay(p, d2.log);
    expect(r.orphan).toBe(60000);
    expect(r.credited).toBe(4 * 30000);
  });
  it('the run as a cache: used per block and at = the first block with room', () => {
    const p = plan();
    const r = creditDay(p, take({ log: {} }, p, 'A', 's1', 20).log);
    expect(usedOf(r)).toEqual({ 'keys-1': 10 * 60000 });
    expect(atOf(r)).toBe(1);
  });
  it('travels as an `ax:` row: cleaned and merged by the rows\' own merge', () => {
    const p = plan();
    const a: AxisRow = { kind: 'dayc', day: { ...withPlan(undefined, p), ...take({ log: {} }, p, 'A', 's1', 3) } };
    const b: AxisRow = { kind: 'dayc', day: { ...withPlan(undefined, plan({ rev: 2 })), ...take({ log: {} }, p, 'B', 's2', 2) } };
    const clean = cleanAxisRow(JSON.parse(JSON.stringify(a)));
    expect(clean).toEqual(a);
    const m = mergeAxisRow(a, b);
    expect(m?.kind).toBe('dayc');
    if (m?.kind === 'dayc') {
      expect(Object.keys(m.day.log)).toHaveLength(2);
      expect(m.day.plan![0].rev).toBe(2);
    }
  });
});
