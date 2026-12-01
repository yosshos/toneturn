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
    expect(practiceDays(p).has(day)).toBe(true);
    expect(p.statsDays?.[day]?.ms).toBe(20 * 60000);
    expect(logXpOn(p.history, day, (iso) => localDay(new Date(iso)))).toBe(0);
  });
});
