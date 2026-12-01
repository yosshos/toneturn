import { describe, expect, it } from 'vitest';
import { logKind, logMinutes, logXp, logXpOn, makeLogResult } from '../src/engine/practiceLog';
import { applyResult, emptyProgress, localDay, practiceDays } from '../src/storage/progress';

describe('practice log (SPEC-0.48 §P1)', () => {
  it('a log entry is an ordinary result: minutes as total, no XP (owner 2026-12-01)', () => {
    const r = makeLogResult('piece', 30, 0, new Date('2026-11-08T10:00:00Z'), 'a');
    expect(r.lessonId).toBe('log:piece');
    expect(r.total).toBe(30);
    expect(r.xp).toBe(0);
    expect(logMinutes(r)).toBe(30);
    expect(logKind(r.lessonId)).toBe('piece');
    expect(logXp(60, 0)).toBe(0);
  });
  it('counts toward the day’s practice time (and a streak day: owner 2026-12-01), also when rebuilt without a duration', () => {
    const now = new Date('2026-11-08T10:00:00Z');
    const r = makeLogResult('technique', 20, 0, now, 'b');
    const { durationMs: _d, ...synced } = r;
    void _d;
    const p = applyResult(emptyProgress(), synced, now);
    const day = localDay(now);
    // a lone log with no measured day in the last 7 days does not keep the streak (owner 2026-12-01 cap)
    expect(practiceDays(p).has(day)).toBe(false);
    expect(p.statsDays?.[day]?.ms).toBe(20 * 60000);
    expect(logXpOn(p.history, day, (iso) => localDay(new Date(iso)))).toBe(0);
  });
});

describe('owner 2026-12-01: self-reported days keep the streak within a cap', () => {
  it('at most 2 self days per rolling 7 days, and only with a measured day in those 7 days; causal', async () => {
    const { capSelfDays } = await import('../src/storage/progress');
    const measured = new Set(['2026-11-02']);
    expect(capSelfDays(measured, ['2026-11-03', '2026-11-04', '2026-11-05'])).toEqual(['2026-11-03', '2026-11-04']);
    // no measured day in the 7 days ending on it
    expect(capSelfDays(measured, ['2026-11-10'])).toEqual([]);
    // a later self day never removes an earlier one; the window rolls
    expect(capSelfDays(new Set(['2026-11-02', '2026-11-09']), ['2026-11-03', '2026-11-04', '2026-11-10', '2026-11-11'])).toEqual(['2026-11-03', '2026-11-04', '2026-11-10', '2026-11-11']);
    // a day that is also measured is not a self day
    expect(capSelfDays(measured, ['2026-11-02'])).toEqual([]);
  });
});
