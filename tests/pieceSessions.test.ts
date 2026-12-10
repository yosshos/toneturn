// The piece coach counts sessions, not days (owner 2026-12-09; measure/sessionsAdapter): a session starts ≥ 2 h after the
// piece's last take — the same day too — and counts toward the balancing wait only with ≥ 3 takes or ≥ 5 minutes. A
// 30-minute break is the same session; midnight inside a session only rolls the day.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, nextTask, recordRep, recordSpotFree, startDay, type Chunk, type PlanState, type RepResult, planSeed, type LegacyPlanFields } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps } from '../src/engine/piece/bps';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const DAY = '2026-12-09';
const at = (hm: string) => new Date(`${DAY}T${hm}:00`);
const miss = (t: { from: number; to: number }): RepResult => ({ acc: 0.6, timingOk: true, errorBar: t.from });

/** `n` timed (logged) takes from `start`, `gapSec` apart; misses keep the plan unbalanced. Untimed passes are not logged
 *  takes, so they do not count. */
function play(s0: PlanState, start: Date, n: number, gapSec = 30): PlanState {
  let s = s0;
  const end = s0.log.length + n;
  for (let i = 0; s.log.length < end && i < 50; i++) {
    const t = nextTask(s)!;
    s = t.spot === 'free' ? recordSpotFree(s, { acc: 0.6 }).state : recordRep(s, t, miss(t), new Date(start.getTime() + i * gapSec * 1000)).state;
  }
  expect(s.log.length).toBe(end);
  return s;
}
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSpot-2026-12-08.json', 'utf8')) as { target: number; order: string[]; chunks: Chunk[]; trouble: LegacyPlanFields['trouble']; log07: PlanState['log'] };
/** The owner's Minuet as the classic coach left it on 12-07 (12 parts open, trouble in bars 44–47: unbalanced). */
function plan07(): PlanState & LegacyPlanFields {
  const p = planSeed(minuet, { target: FIX.target }, '2026-12-07');
  return { ...p, chunks: FIX.chunks.map((c) => ({ ...c })), order: [...FIX.order], cursor: 'j0-47', trouble: JSON.parse(JSON.stringify(FIX.trouble)), warm: [], log: [...FIX.log07], totalUps: 59, troubleQueue: [] };
}
const fresh = () => startDay(adoptBalanced(plan07(), minuet, 'piece:minuet'), DAY, { now: at('09:00') });
const balancedNow = (s: PlanState) => Bps.of(cloneBps(s.bps!), BPS_TUNED).balanced();

describe('piece coach: sessions, not days', () => {
  it('a second qualifying session on the same day is a new session and counts toward the wait', () => {
    let s = play(fresh(), at('09:00'), 4);
    expect(Object.keys(s.bps!.sess.visitsToday).length).toBeGreaterThan(0);
    const before = s.bps!.unbalancedSessions;
    const bal = balancedNow(s);
    expect(bal).toBe(false);
    s = startDay(s, DAY, { now: at('11:30') });
    // "played this session" starts over
    expect(s.bps!.sess.visitsToday).toEqual({});
    expect(s.bps!.unbalancedSessions).toBe(bal ? 0 : before + 1);
    // a third session the same afternoon counts again
    s = play(s, at('11:30'), 4);
    const mid = s.bps!.unbalancedSessions;
    const bal2 = balancedNow(s);
    s = startDay(s, DAY, { now: at('14:00') });
    expect(s.bps!.unbalancedSessions).toBe(bal2 ? 0 : mid + 1);
  });

  it('a 30-minute break is the same session', () => {
    const s0 = play(fresh(), at('09:00'), 4);
    const s = startDay(s0, DAY, { now: at('09:32') });
    expect(s).toBe(s0);
    expect(Object.keys(s.bps!.sess.visitsToday).length).toBeGreaterThan(0);
  });

  it('a short session (2 takes, under 5 minutes) does not count toward the wait', () => {
    let s = play(fresh(), at('09:00'), 2);
    const before = s.bps!.unbalancedSessions;
    const bal = balancedNow(s);
    expect(bal).toBe(false);
    s = startDay(s, DAY, { now: at('12:00') });
    expect(s.bps!.sess.visitsToday).toEqual({});
    expect(s.bps!.unbalancedSessions).toBe(bal ? 0 : before);
  });

  it('opening the screen again before playing is not another session', () => {
    let s = play(fresh(), at('09:00'), 4);
    s = startDay(s, DAY, { now: at('12:00') });
    const n = s.bps!.unbalancedSessions;
    expect(startDay(s, DAY, { now: at('12:30') })).toBe(s);
    expect(s.bps!.unbalancedSessions).toBe(n);
  });

  it('midnight inside a session rolls the day, the session goes on', () => {
    let s = startDay(adoptBalanced(initPlan(minuet, { target: 120 }, '2026-12-08'), minuet, 'piece:m'), '2026-12-08', { now: new Date('2026-12-08T23:30:00') });
    s = play(s, new Date('2026-12-08T23:30:00'), 4);
    const visits = s.bps!.sess.visitsToday;
    const r = startDay(s, DAY, { now: new Date(`${DAY}T00:10:00`) });
    expect(r.day).toBe(DAY);
    expect(r.bps!.sess.visitsToday).toEqual(visits);
    expect(r.bps!.unbalancedSessions).toBe(s.bps!.unbalancedSessions);
  });
});
