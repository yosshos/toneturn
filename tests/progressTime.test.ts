// SPEC-DESIGN-PASS §5.2, §4.9, §5.6: one source of week numbers (the learner's own week, ledger + synced results, the
// larger per day and kind), the ranges, and the kinds taxonomy with the plan's split.
import { describe, expect, it } from 'vitest';
import { bucketKey, type PracticeLedger } from '../src/engine/practiceTime';
import { effortByDay, legacyFirstDay, snapshotChanges, withLegacyDays, kindsByWeek, kindTotals, plannedSplit, rangeDays, rangeEnabled, shownMinutes, weekMinutes } from '../src/engine/progressTime';

const MIN = 60_000;
const ledger = (days: Record<string, [string, string, number][]>): PracticeLedger => ({
  v: 1,
  since: '2026-11-01',
  days: Object.fromEntries(Object.entries(days).map(([d, bs]) => [d, Object.fromEntries(bs.map(([kind, q, m]) => [bucketKey({ course: 'keys', kind: kind as never, q: q as never }), m * MIN]))])),
  items: {},
  notes: [],
} as unknown as PracticeLedger);
const dayOf = (iso: string) => iso.slice(0, 10);

describe('weekMinutes (§5.2)', () => {
  // 2026-12-08 is a Tuesday
  const l = ledger({
    '2026-12-06': [['technique', 'edge', 20]], // Sunday
    '2026-12-07': [['technique', 'edge', 30], ['piece', 'run', 10]], // Monday
    '2026-12-08': [['offapp', 'offapp', 15], ['tool', 'run', 40]], // tool time is never practice
    '2026-11-30': [['improv', 'run', 25]], // last Monday
  });
  const history = [{ sessionId: 'tech-keys-1', lessonId: 'technique', completedAt: '2026-12-07T10:00:00Z', durationMs: 45 * MIN }];
  it('a Monday week: Mon + Tue, the larger of ledger and results per kind, no tool time', () => {
    const w = weekMinutes(l, history, '2026-12-08', 1, { dayOf });
    expect(w.start).toBe('2026-12-07');
    // Monday: drills max(30, 45) = 45 + pieces 10; Tuesday: away 15
    expect(Math.round(w.ms / MIN)).toBe(70);
    expect(w.days).toBe(2);
    expect(Math.round(w.lastWeekMs / MIN)).toBe(45); // 25 improv on Mon 30 Nov + 20 drills on Sun 6 Dec
  });
  it('a Sunday week (he / IL) starts on Sunday and counts it', () => {
    const w = weekMinutes(l, history, '2026-12-08', 0, { dayOf });
    expect(w.start).toBe('2026-12-06');
    expect(Math.round(w.ms / MIN)).toBe(90);
    expect(w.perDay).toHaveLength(7);
  });
  it('never shows 0 after real practice', () => {
    expect(shownMinutes(20_000)).toBe(1);
    expect(shownMinutes(0)).toBe(0);
  });
});

describe('effort by kind (§5.6)', () => {
  const l = ledger({ '2026-12-01': [['technique', 'edge', 30], ['vocal', 'edge', 5], ['song', 'run', 10], ['game', 'run', 8], ['lesson', 'edge', 12], ['test', 'run', 9]] });
  it('rows: drills (technique + vocal), pieces (song), games, lessons; tests not counted', () => {
    const t = kindTotals(effortByDay(l, [], '2026-12-01', '2026-12-01'));
    expect(Math.round((t.drills ?? 0) / MIN)).toBe(35);
    expect(Math.round((t.pieces ?? 0) / MIN)).toBe(10);
    expect(Math.round((t.games ?? 0) / MIN)).toBe(8);
    expect(Math.round((t.lessons ?? 0) / MIN)).toBe(12);
    expect(Object.keys(t)).not.toContain('other');
  });
  it('weeks group on the week start', () => {
    const w = kindsByWeek(effortByDay(l, [], '2026-11-24', '2026-12-07'), 1);
    expect(w.map((x) => x.week)).toEqual(['2026-11-23', '2026-11-30', '2026-12-07']);
    expect(w[1].by.drills).toBeCloseTo(35, 5);
  });
});

describe('ranges (§4.9)', () => {
  it('week, month, custom and All', () => {
    expect(rangeDays({ preset: 'week' }, '2026-12-08', 1, null)).toEqual({ from: '2026-12-07', to: '2026-12-08' });
    expect(rangeDays({ preset: 'month' }, '2026-12-08', 1, null).from).toBe('2026-11-09');
    expect(rangeDays({ preset: 'range', from: '2026-12-01', to: '2026-12-05' }, '2026-12-08', 1, null)).toEqual({ from: '2026-12-01', to: '2026-12-05' });
    expect(rangeDays({ preset: 'all' }, '2026-12-08', 1, '2026-10-01').from).toBe('2026-10-01');
  });
  it('a range the tenure does not reach is disabled (not hidden)', () => {
    expect(rangeEnabled('week', 0)).toBe(true);
    expect(rangeEnabled('year', 40)).toBe(false);
    expect(rangeEnabled('quarter', 40)).toBe(true);
  });
});

describe('the plan by kind (§5.5)', () => {
  it('piano jazz: drills, improvising, ear and lessons; the shares sum to 1; every course has a plan', () => {
    const p = plannedSplit('keys', ['jazz'])!;
    const sum = Object.values(p).reduce((a, b) => a + (b ?? 0), 0);
    expect(sum).toBeCloseTo(1, 5);
    expect(p.improv).toBeGreaterThan(0);
    expect(p.lessons).toBeCloseTo(0.1, 5);
    // the one planner (owner 2026-12-20, planner part 1): Ear and drums are on the daily plan too, so every course has a split
    for (const c of ['ear', 'drums', 'voice'] as const) {
      const q = plannedSplit(c)!;
      expect(q, c).not.toBeNull();
      expect(Object.values(q).reduce((n, x) => n + (x ?? 0), 0), c).toBeCloseTo(1, 5);
      expect(q.lessons, c).toBeCloseTo(0.1, 5);
    }
    expect(plannedSplit('ear')!.improv).toBeGreaterThan(0); // the Ear course's improvisation area
    expect(plannedSplit('keys', ['classical'])!.pieces).toBeGreaterThan(0);
  });
});

describe('What changed from the snapshots (§5.7)', () => {
  const all = {
    '2026-11-28': { day: '2026-11-28', status: { 'keys:technique': { learning: 4, closed: 3 }, 'keys:harmony': { learning: 2, closed: 5 }, 'keys:reading': { learning: 1 } } },
    '2026-12-05': { day: '2026-12-05', status: { 'keys:technique': { learning: 2, almost: 1, closed: 7 }, 'keys:harmony': { learning: 4, closed: 4 }, 'keys:reading': { learning: 1 }, 'ear:intervals': { learning: 1 } }, tempo: {} },
  };
  it('"+N closed" against the last snapshot before the range, "practised" when only effort moved, drops never', () => {
    const r = snapshotChanges(all, '2026-12-01', '2026-12-08', (a) => a.startsWith('keys:'));
    expect(r.map((x) => [x.area, x.closed - x.wasClosed, x.practised])).toEqual([
      ['keys:technique', 4, false],
      ['keys:harmony', -1, true],
    ]);
  });
  it('nothing in the range: no rows', () => {
    expect(snapshotChanges(all, '2026-12-06', '2026-12-08')).toEqual([]);
  });
});

describe('the old per-day stats on Time (§5.5)', () => {
  it('a day before the ledger with only old stats shows their minutes as Other; ledger days are untouched', () => {
    const days = [
      { day: '2026-10-01', inApp: 0, away: 0, byKind: {} },
      { day: '2026-11-02', inApp: 0, away: 0, byKind: {} },
      { day: '2026-11-03', inApp: 5 * MIN, away: 0, byKind: { drills: 5 * MIN } },
    ];
    const legacy = { '2026-10-01': { ms: 12 * MIN }, '2026-11-02': { ms: 9 * MIN }, '2026-11-03': { ms: 30 * MIN } };
    const out = withLegacyDays(days, legacy, '2026-11-01');
    expect(out[0]).toMatchObject({ inApp: 12 * MIN, byKind: { other: 12 * MIN } });
    expect(out[1].inApp).toBe(0);
    expect(out[2].inApp).toBe(5 * MIN);
    expect(legacyFirstDay(legacy)).toBe('2026-10-01');
  });
});
