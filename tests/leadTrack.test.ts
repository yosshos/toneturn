// SPEC-MULTI-TRACK v0.2 §3.1, §3.6 (owner Q3, Q8 2026-12-15), MT7 engine: the lead track rotation and the per-track ledger.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { dayRowsOf, leadShareOf, leadTrackOf, leadWeights, ledgerFromDays, ledgerMinutes, logTrackMinutes, minutesByTrack, neglectedTrack, leadPicked, weekTrackMinutes, trackFilterChips, trackChoiceOf, withTrackChoice, nextTrackChoice, sessionTrackWeights, type LeadState, type TrackMinutes } from '../src/engine/leadTrack';
import { axesOf } from '../src/engine/dailyAllocation';
import { sharedAreaIds } from '../src/engine/subAreas';
import type { DayCreditDay } from '../src/engine/dayCredit';

const T2 = ['jazz', 'classical'] as const;
const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
/** A session played as planned: the lead 70 % of 20 V/O minutes. */
const played = (ledger: TrackMinutes[], d: number, lead: 'jazz' | 'classical', other: 'jazz' | 'classical', leadMin = 14, otherMin = 6): TrackMinutes[] =>
  logTrackMinutes(logTrackMinutes(ledger, { c: 'keys', t: lead, s: day(d), d: day(d), m: leadMin }), { c: 'keys', t: other, s: day(d), d: day(d), m: otherMin });

describe('MT7: the lead share', () => {
  it('70 % with two tracks, 60 / 20 / 20 with three, all with one', () => {
    expect(leadShareOf(1)).toBe(1);
    expect(leadWeights(['jazz', 'classical'], 'classical')).toEqual({ classical: 0.7, jazz: expect.closeTo(0.3, 9) });
    const w3 = leadWeights(['jazz', 'classical', 'rock' as 'jazz'], 'jazz');
    expect(w3.jazz).toBe(0.6);
    expect(Object.values(w3).reduce((a, b) => a! + b!, 0)).toBeCloseTo(1, 9);
  });
});

describe('MT7: who leads', () => {
  it('one track: no rotation', () => {
    expect(leadTrackOf({ course: 'keys', tracks: ['classical'], session: day(1) })).toEqual({ lead: 'classical', reason: 'single' });
  });
  it('the rotation opens with the main track (the first), then alternates over balanced sessions', () => {
    let ledger: TrackMinutes[] = [];
    const leads: string[] = [];
    for (let d = 1; d <= 6; d++) {
      const { lead } = leadTrackOf({ course: 'keys', tracks: T2, session: day(d), ledger });
      leads.push(lead);
      ledger = played(ledger, d, lead as 'classical' | 'jazz', lead === 'jazz' ? 'classical' : 'jazz');
    }
    expect(leads[0]).toBe('jazz');
    expect(leads).toEqual(['jazz', 'classical', 'jazz', 'classical', 'jazz', 'classical']);
    // the main is the first in the record: Classical first opens with Classical
    expect(leadTrackOf({ course: 'keys', tracks: ['classical', 'jazz'], session: day(1) }).lead).toBe('classical');
  });
  it('the week stays equal: over the rotation each track gets about half the V and O minutes', () => {
    let ledger: TrackMinutes[] = [];
    for (let d = 1; d <= 14; d++) {
      const { lead } = leadTrackOf({ course: 'keys', tracks: T2, session: day(d), ledger });
      ledger = played(ledger, d, lead as 'classical' | 'jazz', lead === 'jazz' ? 'classical' : 'jazz');
    }
    const m = ledgerMinutes(ledger, 'keys');
    expect(Math.abs((m.jazz ?? 0) - (m.classical ?? 0))).toBeLessThanOrEqual(8);
  });
  it('a neglected track leads again and again until its share recovers (never a prompt, never removed)', () => {
    let ledger: TrackMinutes[] = [];
    // three sessions where Classical's segments were skipped
    for (let d = 1; d <= 3; d++) ledger = logTrackMinutes(ledger, { c: 'keys', t: 'jazz', s: day(d), d: day(d), m: 14 });
    expect(neglectedTrack(T2, ledgerMinutes(ledger, 'keys'))).toBe('classical');
    const next = leadTrackOf({ course: 'keys', tracks: T2, session: day(4), ledger });
    expect(next).toEqual({ lead: 'classical', reason: 'ledger' });
    ledger = played(ledger, 4, 'classical', 'jazz');
    expect(leadTrackOf({ course: 'keys', tracks: T2, session: day(5), ledger }).lead).toBe('classical');
  });
  it("today's lead is fixed for the session: the ledger is read without today's own minutes", () => {
    let ledger = played([], 1, 'jazz', 'classical');
    const before = leadTrackOf({ course: 'keys', tracks: T2, session: day(2), ledger }).lead;
    ledger = logTrackMinutes(ledger, { c: 'keys', t: before, s: day(2), d: day(2), m: 30 });
    expect(leadTrackOf({ course: 'keys', tracks: T2, session: day(2), ledger }).lead).toBe(before);
  });
  it('§12.1 one track chosen for today: it leads (all its V and O minutes); the ledger catches up the next session', () => {
    const ledger = played([], 1, 'jazz', 'classical');
    const today = leadTrackOf({ course: 'keys', tracks: T2, session: day(2), ledger });
    expect(today.lead).toBe('classical');
    const st = withTrackChoice(null, T2, day(2), 'jazz');
    expect(leadTrackOf({ course: 'keys', tracks: T2, session: day(2), ledger, state: st })).toEqual({ lead: 'jazz', reason: 'only' });
    // the learner played Jazz only (minutes as played); Classical is now behind and leads the next session (today only)
    const l2 = played(ledger, 2, 'jazz', 'classical', 20, 0);
    expect(leadTrackOf({ course: 'keys', tracks: T2, session: day(3), ledger: l2, state: st })).toEqual({ lead: 'classical', reason: 'ledger' });
  });
  it('a change of main reopens the rotation with the new main', () => {
    const ledger = played(played([], 1, 'jazz', 'classical'), 2, 'classical', 'jazz');
    const st = leadPicked(null, ['jazz', 'classical'], day(2), 'classical');
    expect(leadTrackOf({ course: 'keys', tracks: ['classical', 'jazz'], session: day(3), ledger, state: st })).toEqual({ lead: 'classical', reason: 'main-opens' });
  });
});

describe('MT7: the ledger', () => {
  it('derived from the day credit log: V and O items by their track, S items in none', () => {
    const row = (level: string, ms: number) => ({ ms, e: ms, wall: ms, takes: 1, at: '2026-12-02T10:00:00Z', match: { kind: 'off' as const, reason: 'none' as const, planTarget: { kind: 'none' as const } }, f: { course: 'keys' as const, module: 'drills-key' as const, level } });
    const days: Record<string, DayCreditDay> = { [day(2)]: { log: { a: row('cadences-1', 6 * 60000), b: row('scales-1', 5 * 60000) } } };
    const l = ledgerFromDays(days, 'keys');
    expect(l).toEqual([{ c: 'keys', t: 'classical', s: day(2), d: day(2), m: 6 }]);
    expect(dayRowsOf({ [`ax:all:dayc:${day(2)}`]: { kind: 'dayc', day: days[day(2)] }, 'ax:keys:store': { kind: 'store' } })).toEqual(days);
  });
  it('minutes by track from takes; the week summary lists every track, with its minutes (information only)', () => {
    expect(minutesByTrack([{ exerciseId: 'cadences-1', minutes: 3 }, { exerciseId: 'scales-1', minutes: 4 }])).toEqual({ classical: 3 });
    const w = weekTrackMinutes(played([], 3, 'jazz', 'classical'), 'keys', T2, day(1));
    expect(w).toEqual([{ track: 'jazz', minutes: 14 }, { track: 'classical', minutes: 6 }]);
  });
});

describe('MT7: the plan weighs the areas by the lead', () => {
  it('the lead track weighs the V and O areas; the S-only areas keep the equal mean', () => {
    const eq = axesOf('keys', ['jazz', 'classical']);
    const jz = axesOf('keys', ['jazz', 'classical'], undefined, leadWeights(T2, 'jazz'));
    const cl = axesOf('keys', ['jazz', 'classical'], undefined, leadWeights(T2, 'classical'));
    const sh = (xs: typeof eq, id: string) => xs.find((a) => a.id === id)?.share ?? 0;
    expect(sh(jz, 'technique')).toBe(sh(eq, 'technique'));
    expect(sh(cl, 'technique')).toBe(sh(eq, 'technique'));
    expect(sh(jz, 'comping')).toBeGreaterThan(sh(cl, 'comping'));
    expect(sh(cl, 'repertoire')).toBeGreaterThan(sh(jz, 'repertoire'));
  });
});

describe('SPEC-WORKOUT-PICKER §12.1: the track filter for today', () => {
  const T3 = ['jazz', 'classical', 'pop'] as const;
  it('the chips come from the track record: All + one per track, in order; none with one track', () => {
    expect(trackFilterChips(T2)).toEqual(['all', 'jazz', 'classical']);
    expect(trackFilterChips(T3)).toEqual(['all', 'jazz', 'classical', 'pop']);
    expect(trackFilterChips(['classical'])).toEqual([]);
    expect(trackFilterChips([])).toEqual([]);
    expect(trackFilterChips(['jazz', 'jazz'])).toEqual([]);
  });
  it('the choice lasts today only, and a track no longer in the record reads as All', () => {
    const st = withTrackChoice(null, T3, day(5), 'pop');
    expect(trackChoiceOf(st, T3, day(5))).toBe('pop');
    expect(trackChoiceOf(st, T3, day(6))).toBe('all');
    expect(trackChoiceOf(st, T2, day(5))).toBe('all');
    expect(trackChoiceOf(null, T3, day(5))).toBe('all');
    // a track outside the record is never stored; one track: nothing to filter
    expect(withTrackChoice(null, T2, day(5), 'pop')).toEqual({});
    expect(withTrackChoice(null, ['jazz'], day(5), 'jazz')).toEqual({});
  });
  it('All is the lead rule unchanged: same lead and weights as with no state at all', () => {
    const ledger = played(played([], 1, 'jazz', 'classical'), 2, 'classical', 'jazz', 20, 2);
    const plain = leadTrackOf({ course: 'keys', tracks: T2, session: day(3), ledger });
    const st = withTrackChoice(withTrackChoice(null, T2, day(3), 'classical'), T2, day(3), 'all');
    expect(leadTrackOf({ course: 'keys', tracks: T2, session: day(3), ledger, state: st })).toEqual(plain);
    expect(sessionTrackWeights(T2, plain)).toEqual(leadWeights(T2, plain.lead));
    // a pre-§12.1 stored swap is ignored (it never named a session in the future)
    const old = { swap: { s: day(3), to: 'jazz' } } as unknown as LeadState;
    expect(leadTrackOf({ course: 'keys', tracks: T2, session: day(3), ledger, state: old })).toEqual(plain);
    expect(withTrackChoice(old, T2, day(3), 'all')).toEqual({});
  });
  it('All again gives back the lead picked before the filter (the lead memory is kept)', () => {
    const st0 = leadPicked(null, T2, day(4), 'classical');
    const st1 = withTrackChoice(st0, T2, day(4), 'jazz');
    expect(leadTrackOf({ course: 'keys', tracks: T2, session: day(4), state: st1 }).lead).toBe('jazz');
    expect(leadPicked(st1, T2, day(4), 'jazz')).toEqual(st1);
    const st2 = withTrackChoice(st1, T2, day(4), 'all');
    expect(leadTrackOf({ course: 'keys', tracks: T2, session: day(4), state: st2 })).toEqual({ lead: 'classical', reason: 'rotation' });
  });
  it('one track takes all the V and O minutes; the S areas keep their share', () => {
    const eq = axesOf('keys', ['jazz', 'classical']);
    const w = sessionTrackWeights(T2, { lead: 'jazz', reason: 'only' });
    expect(w).toEqual({ jazz: 1, classical: 0 });
    const jz = axesOf('keys', ['jazz', 'classical'], undefined, w);
    const solo = axesOf('keys', ['jazz']);
    const sh = (xs: typeof eq, id: string) => xs.find((a) => a.id === id)?.share ?? 0;
    expect(sh(jz, 'technique')).toBe(sh(eq, 'technique'));
    // every V and O area gets the chosen track's own share (as if it were the only track); the S areas the equal mean
    const S = new Set(sharedAreaIds());
    for (const a of jz) expect(a.share).toBeCloseTo(S.has(a.id) ? sh(eq, a.id) : sh(solo, a.id), 9);
    // the other track's own areas drop out today
    const clOnly = axesOf('keys', ['classical']).filter((a) => !solo.some((b) => b.id === a.id)).map((a) => a.id);
    for (const id of clOnly) expect(sh(jz, id)).toBe(0);
  });
  it('the one-tap next track: from All the track after the lead, then the next chip, the last back to All', () => {
    expect(nextTrackChoice(null, T3, day(7), 'classical')).toBe('pop');
    expect(nextTrackChoice(null, T3, day(7), 'pop')).toBe('jazz');
    let st: LeadState = withTrackChoice(null, T3, day(7), 'classical');
    expect(nextTrackChoice(st, T3, day(7), 'classical')).toBe('pop');
    st = withTrackChoice(st, T3, day(7), 'pop');
    expect(nextTrackChoice(st, T3, day(7), 'pop')).toBe('all');
    expect(nextTrackChoice(null, ['jazz'], day(7), 'jazz')).toBe('all');
  });
});
