// Owner 2026-12-18 (EAR-UNIFY-AUDIT item 4): the Ear promotion round runs on the shared round runner. The planner places
// it under the shared session rules (one a session, Later = next session), the shared runner hosts it as its `external`
// step and the shared end card closes it; its record is read as a shared round record (old area ids aliased, never
// rewritten). The SPRT rule itself is frozen (pmEar.test.ts).
import { describe, it, expect } from 'vitest';
import { roundKindOf, roundPending, type RoundRecord } from '../../src/engine/promotion';
import { nextRound, type RoundCtx, type SessionRounds } from '../../src/engine/roundPlan';
import { runExternalEnd, runStart, runStep, startRun } from '../../src/engine/roundRun';
import { newRound, roundRowId, type EarRound } from '../../src/engine/earLevel';
import { axisReaders, type AxisRow } from '../../src/storage/axisRows';
import { sessionsWithLater } from '../../src/engine/roundRun';

const T0 = Date.UTC(2026, 11, 10, 9);
const H = 3_600_000;
const ctx = (earOffer: RoundCtx['earOffer']): RoundCtx => ({ course: 'ear', items: {}, sessions: [], now: T0, route: { midi: false, mic: false, blockRoute: false }, deviceId: 'A', earOffer }) as unknown as RoundCtx;
const session = (o: Partial<SessionRounds> = {}): SessionRounds => ({ records: [], deferred: new Set(), minutes: 20, ...o });

describe('the Ear round on the shared runner', () => {
  it('Ear rounds are live, not pending, and are SPRT rounds by the registry', () => {
    expect(roundKindOf('ear', '')).toBe('ear-sprt');
    expect(roundPending('ear', 'harmony')).toBeNull();
  });
  it('the planner serves the offer once a session; Later keeps it out for the rest of the session', () => {
    const offer = { area: 'harmony', t: 3, retry: false };
    const c = nextRound([], ctx(offer), session())!;
    expect(c).toMatchObject({ kind: 'ear-sprt', area: 'harmony', t: 3, items: [{ kind: 'ear-sprt' }] });
    expect(nextRound([], ctx(offer), session({ deferred: new Set(['harmony']) }))).toBeNull();
    const done = { id: 'x', course: 'ear', area: 'pitch', t: 2, kind: 'ear-sprt', deviceId: 'A', startedAt: T0 - H, status: 'failed', retry: false, takes: [], shown: true } as RoundRecord;
    expect(nextRound([], ctx(offer), session({ records: [done] }))).toBeNull();
    expect(nextRound([], ctx(null), session())).toBeNull();
  });
  it('Later is the next session: a mark from this session opens the next one (the shared Later rule)', () => {
    const later = [{ course: 'ear' as const, area: 'harmony', at: T0 }];
    const sessions = [{ id: 's', start: T0 - 10 * 60_000, end: T0, n: 5 }];
    expect(sessionsWithLater(sessions, later, 'ear').length).toBeGreaterThanOrEqual(1);
  });
  it('the runner hosts the round as its external step and ends it with the SPRT status', () => {
    const cand = nextRound([], ctx({ area: 'harmony', t: 3, retry: true }), session())!;
    const run = runStart(startRun(cand, { deviceId: 'A', items: {}, now: T0 }), T0);
    expect(runStep(run).kind).toBe('external');
    const out = runExternalEnd(run, 'failed');
    expect(out.run.phase).toBe('done');
    expect(out.run.status).toBe('failed');
    expect(out.deferred).toBe(false);
    expect(runExternalEnd(run, null).deferred).toBe(true);
  });
  it('the Ear record is the shared record: roundRecords reads Ear rounds, old area rows aliased, never rewritten', () => {
    const r: EarRound = { ...newRound({ area: 'pitch', t: 2, deviceId: 'A', startedAt: T0, localDay: '2026-12-10', retry: false }), status: 'failed', closedAt: T0 };
    const old = { ...r, id: 'ear:melody:1:A:1', area: 'melody' as never, t: 1, startedAt: T0 - 5 * H };
    const rows: Record<string, AxisRow> = { [roundRowId('melody' as never)]: { kind: 'rounds', rounds: [old] }, [roundRowId('pitch')]: { kind: 'rounds', rounds: [r] } };
    const recs = axisReaders(rows).roundRecords('ear', 'pitch');
    expect(recs.map((x) => [x.id, x.area, x.kind, x.course, x.status])).toEqual(
      expect.arrayContaining([
        [r.id, 'pitch', 'ear-sprt', 'ear', 'failed'],
        [old.id, 'pitch', 'ear-sprt', 'ear', 'failed'],
      ]),
    );
    expect(Object.keys(rows)).toEqual([roundRowId('melody' as never), roundRowId('pitch')]);
    // only the old row stored: still read under its area today
    expect(axisReaders({ [roundRowId('melody' as never)]: { kind: 'rounds', rounds: [old] } }).roundRecords('ear', 'pitch')).toHaveLength(1);
  });
});
