// A path lesson's 10 minutes: the ledger books them as 'lessons', the synced row reads them as 'ear'. The day total
// must be 10 minutes, not 20.
import { describe, expect, it } from 'vitest';
import { effortByDay } from '../src/engine/progressTime';

describe('effortByDay: lessons and ear are one group', () => {
  it('never counts the same lesson minutes twice', () => {
    const min = 60_000;
    const ledger = { days: { '2026-12-09': { 'ear|lesson|||edge': 10 * min } } } as never;
    const history = [{ sessionId: 'abc-1', lessonId: 'intervals-1', completedAt: '2026-12-09T10:00:00', durationMs: 10 * min, course: 'ear' }] as never;
    const [d] = effortByDay(ledger, history, '2026-12-09', '2026-12-09', { dayOf: (iso) => iso.slice(0, 10) });
    expect(d.byKind.lessons).toBe(10 * min);
    expect(d.inApp).toBe(10 * min);
  });
});
