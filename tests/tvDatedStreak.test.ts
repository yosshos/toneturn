// SPEC-TEACHER-VIEW v32.4 §4.2: the dated weekly target, the dated week start (stub weeks), the dated minutes, and the
// streak judged by them. Client halves of the named fixtures.
import { describe, expect, it } from 'vitest';
import {
  appendMinutes, appendWeekly, appendWeekStart, minutesKey, minutesOn, SEED_AT, SEED_DAY, streakInputsOf, stubSessions, targetOn, unionAdds, unionDated,
  weekRangeOf, weekStartOn, type MinutesEntry, type WeeklyEntry, type WeekStartEntry,
} from '../src/engine/datedLog';
import { addDays, streakState } from '../src/engine/streak';

const AT = (d: string) => `${d}T12:00:00.000Z`;
/** Days at the given offsets from each week start, for `weeks` weeks. */
const pattern = (start: string, weeks: number, offsets: number[]) => Array.from({ length: weeks }, (_, w) => offsets.map((o) => addDays(start, 7 * w + o))).flat();

describe('dated values', () => {
  it('targetOn reads the entry in force on its own day; no log → the live value; unset, 0 and 7 are daily', () => {
    const log: WeeklyEntry[] = [{ from: SEED_DAY, target: 3, at: SEED_AT }, { from: '2026-11-10', target: 7, at: AT('2026-11-10') }];
    expect(targetOn(log, '2026-11-09')).toBe(3);
    expect(targetOn(log, '2026-11-10')).toBe(7);
    expect(targetOn(undefined, '2026-11-10', 5)).toBe(5);
    expect(targetOn(undefined, '2026-11-10', 0)).toBe(7);
    expect(targetOn(undefined, '2026-11-10')).toBe(7);
  });
  it('tv-streak-log-seeded: the first append writes the seed with the previous value', () => {
    const log = appendWeekly(undefined, { from: '2026-11-10', target: 7, at: AT('2026-11-10') }, 3);
    expect(log[0]).toEqual({ from: SEED_DAY, target: 3, at: SEED_AT });
    expect(targetOn(log, '2026-01-01')).toBe(3);
    // no previous value: the default is daily
    expect(appendWeekly(undefined, { from: '2026-11-10', target: 5, at: AT('2026-11-10') })[0].target).toBe(7);
  });
  it('tv-streak-log-merge (client half): union by `from`, the later `at` wins, the remote entry on a tie', () => {
    const a: WeeklyEntry[] = [{ from: SEED_DAY, target: 7, at: SEED_AT }, { from: '2026-11-10', target: 3, at: '2026-11-10T08:00:00Z' }];
    const b: WeeklyEntry[] = [{ from: SEED_DAY, target: 7, at: SEED_AT }, { from: '2026-11-10', target: 5, at: '2026-11-10T09:00:00Z' }, { from: '2026-11-12', target: 4, at: '2026-11-12T09:00:00Z' }];
    const u = unionDated(a, b);
    expect(u.map((e) => [e.from, e.target])).toEqual([[SEED_DAY, 7], ['2026-11-10', 5], ['2026-11-12', 4]]);
    expect(unionDated(b, a)).toEqual(u);
    const tieR = [{ from: '2026-11-10', target: 3, at: 'X' }];
    const tieL = [{ from: '2026-11-10', target: 6, at: 'X' }];
    expect(unionDated(tieR, tieL)[0].target).toBe(3);
    // a pull whose union added local entries pushes again
    expect(unionAdds(a, u)).toBe(true);
    expect(unionAdds(u, u)).toBe(false);
  });
  it('tv-p04-minutes-dated (client half): per-course seeds, and same-day changes to two courses on two devices both survive', () => {
    let devA = appendMinutes(undefined, { from: '2026-11-10', course: 'keys', minutes: 30, at: '2026-11-10T08:00:00Z' }, 15);
    let devB = appendMinutes(undefined, { from: '2026-11-10', course: 'guitar', minutes: 25, at: '2026-11-10T08:30:00Z' }, 20);
    devA = unionDated(devB, devA, minutesKey);
    devB = unionDated(devA, devB, minutesKey);
    expect(devA).toEqual(devB);
    expect(minutesOn(devA, 'keys', '2026-11-09', 99)).toBe(15);
    expect(minutesOn(devA, 'keys', '2026-11-10', 99)).toBe(30);
    expect(minutesOn(devA, 'guitar', '2026-11-09', 99)).toBe(20);
    expect(minutesOn(devA, 'guitar', '2026-11-10', 99)).toBe(25);
    expect(minutesOn(devA, 'bass', '2026-11-10', 12)).toBe(12);
    expect(devA.filter((e: MinutesEntry) => e.from === SEED_DAY).map((e) => e.course).sort()).toEqual(['guitar', 'keys']);
  });
  it('tv-streak-global-per-course-pace: one global target, the last explicitly set pace wins whatever its course', () => {
    let log = appendWeekly(undefined, { from: '2026-11-10', target: 5, at: '2026-11-10T08:00:00Z' }); // keys: 3×
    log = appendWeekly(log, { from: '2026-11-11', target: 3, at: '2026-11-11T08:00:00Z' }); // guitar: 1×
    expect(targetOn(log, '2026-11-12')).toBe(3);
  });
});

describe('week ranges and stub weeks', () => {
  // 2026-11-04 is a Wednesday
  it('tv-week-start-stub-week: Monday → Sunday leaves a 6-day stub; Sunday → Monday a 1-day stub', () => {
    const toSun = appendWeekStart(undefined, { from: '2026-11-04', weekStart: 0, at: AT('2026-11-04') }, 1);
    expect(weekRangeOf('2026-11-04', toSun)).toEqual({ start: '2026-11-02', end: '2026-11-08', stub: false, len: 7 });
    expect(weekRangeOf('2026-11-10', toSun)).toEqual({ start: '2026-11-09', end: '2026-11-14', stub: true, len: 6 });
    expect(weekRangeOf('2026-11-15', toSun)).toEqual({ start: '2026-11-15', end: '2026-11-21', stub: false, len: 7 });
    const toMon = appendWeekStart(undefined, { from: '2026-11-04', weekStart: 1, at: AT('2026-11-04') }, 0);
    expect(weekRangeOf('2026-11-04', toMon)).toEqual({ start: '2026-11-01', end: '2026-11-07', stub: false, len: 7 });
    expect(weekRangeOf('2026-11-08', toMon)).toEqual({ start: '2026-11-08', end: '2026-11-08', stub: true, len: 1 });
    expect(weekRangeOf('2026-11-09', toMon)).toEqual({ start: '2026-11-09', end: '2026-11-15', stub: false, len: 7 });
    expect(weekStartOn(toMon, '2026-11-03')).toBe(0);
  });
  it('stubSessions: no practice under 3 days, the rest-day allowance scaled otherwise', () => {
    expect(stubSessions(7, 1)).toBe(0);
    expect(stubSessions(7, 6)).toBe(6);
    expect(stubSessions(1, 6)).toBe(1);
    expect(stubSessions(1, 1)).toBe(0);
    expect(stubSessions(5, 3)).toBe(2);
  });
  it('daily mode: a 1-day stub needs no practice; a 6-day stub needs every day', () => {
    // a daily player from Mon 2026-11-02; Sunday → Monday change: the stub is Sunday 11-08 only (week start Sunday before)
    const ws: WeekStartEntry[] = appendWeekStart(undefined, { from: '2026-11-04', weekStart: 1, at: AT('2026-11-04') }, 0);
    const days = pattern('2026-11-01', 1, [0, 1, 2, 3, 4, 5, 6]).filter((d) => d !== '2026-11-08').concat(['2026-11-09', '2026-11-10']);
    const st = streakState(days, [], '2026-11-10', streakInputsOf({ weekStartLog: ws }));
    expect(st.freezeDays).toEqual([]);
    expect(st.restDays).toEqual(['2026-11-08']);
    // Monday → Sunday: the 6-day stub Mon 9 – Sat 14 needs all 6 days in daily mode — a missed day is a freeze
    const ws2 = appendWeekStart(undefined, { from: '2026-11-04', weekStart: 0, at: AT('2026-11-04') }, 1);
    const days2 = pattern('2026-11-02', 2, [0, 1, 2, 3, 4, 5, 6]).filter((d) => d !== '2026-11-11');
    const st2 = streakState(days2, [], '2026-11-15', streakInputsOf({ weekStartLog: ws2 }));
    expect(st2.freezeDays).toEqual(['2026-11-11']);
  });
  it('1× a week: a 6-day stub needs one session', () => {
    const ws = appendWeekStart(undefined, { from: '2026-11-04', weekStart: 0, at: AT('2026-11-04') }, 1);
    const log = appendWeekly(undefined, { from: '2026-11-01', target: 1, at: AT('2026-11-01') }, 1);
    const days = ['2026-11-02', '2026-11-10', '2026-11-16'];
    const st = streakState(days, [], '2026-11-16', streakInputsOf({ streakWeeklyLog: log, weekStartLog: ws }));
    expect(st.count).toBe(3);
    expect(st.freezeDays).toEqual([]);
    expect(st.restDays).toContain('2026-11-09');
    expect(st.restDays).toContain('2026-11-14');
  });
});

describe('the streak judged by the dated target', () => {
  for (const [name, start, ws] of [['Monday weeks', '2026-09-07', 1], ['Sunday weeks', '2026-09-06', 0]] as const) {
    it(`tv-streak-weekly-dated (${name}): a 1× follower switching to daily on the last day of week 8 keeps the streak`, () => {
      const days = pattern(start, 8, [0, 2, 4]);
      const lastDay = addDays(start, 7 * 7 + 6);
      const log = appendWeekly(undefined, { from: lastDay, target: 7, at: AT(lastDay) }, 3);
      const inputs = streakInputsOf({ streakWeeklyLog: log, weekStart: ws });
      const st = streakState(days, [], lastDay, inputs);
      expect(st.count).toBe(24);
      expect(st.freezeDays).toEqual([]);
      expect(st.repairable).toBeNull();
      // HEAD's single live target (daily) would have broken it
      expect(streakState(days, [], lastDay).count).toBeLessThan(24);
    });
    it(`tv-streak-weekly-dated (${name}, reverse): daily → 3× on the last day; the change week is judged by the lower target`, () => {
      const days = [...pattern(start, 7, [0, 1, 2, 3, 4, 5, 6]), ...[0, 1, 2, 3].map((o) => addDays(start, 49 + o))];
      const lastDay = addDays(start, 55);
      const log = appendWeekly(undefined, { from: lastDay, target: 3, at: AT(lastDay) }, 7);
      const st = streakState(days, [], lastDay, streakInputsOf({ streakWeeklyLog: log, weekStart: ws }));
      expect(st.count).toBe(53);
      expect(st.freezeDays).toEqual([]);
    });
  }
  it('tv-streak-change-week-lowest-target: a mid-week drop costs no freeze; a mid-week rise asks nothing more', () => {
    // Mon 2026-11-02 … Sun 11-08: daily, practised Mon–Wed, drop to 3× on Thursday, then silent
    const drop = appendWeekly(undefined, { from: '2026-11-05', target: 3, at: AT('2026-11-05') }, 7);
    const d1 = ['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04'];
    const s1 = streakState(d1, [], '2026-11-08', streakInputsOf({ streakWeeklyLog: drop }));
    expect(s1.freezeDays).toEqual([]);
    expect(s1.count).toBe(10);
    // 3× follower practising Mon and Wed rises to daily on Thursday: the week still needs only 3
    const rise = appendWeekly(undefined, { from: '2026-11-05', target: 7, at: AT('2026-11-05') }, 3);
    const d2 = ['2026-10-26', '2026-10-28', '2026-10-30', '2026-11-02', '2026-11-04', '2026-11-06'];
    const s2 = streakState(d2, [], '2026-11-08', streakInputsOf({ streakWeeklyLog: rise }));
    expect(s2.freezeDays).toEqual([]);
    expect(s2.restDays).toContain('2026-11-03');
  });
  it('tv-week-start-dated: a week-start change re-scores no past week', () => {
    const days = pattern('2026-10-05', 5, [0, 2, 4]);
    const log = appendWeekly(undefined, { from: '2026-10-01', target: 3, at: AT('2026-10-01') }, 3);
    const before = streakState(days, [], '2026-11-01', streakInputsOf({ streakWeeklyLog: log }));
    const ws = appendWeekStart(undefined, { from: '2026-11-04', weekStart: 0, at: AT('2026-11-04') }, 1);
    const after = streakState(days, [], '2026-11-01', streakInputsOf({ streakWeeklyLog: log, weekStartLog: ws }));
    expect(after).toEqual(before);
  });
  it('tv-streak-week-start-locale: Sunday weeks move the weekly free-freeze refill to Sunday', () => {
    // from Sun 2026-11-01, missing Tue 11-03 and Wed 11-04
    const days = ['2026-11-01', '2026-11-02', '2026-11-05', '2026-11-06'];
    const mon = streakState(days, [], '2026-11-06');
    const sun = streakState(days, [], '2026-11-06', streakInputsOf({ weekStart: 0 }));
    // Monday weeks: Monday 11-02 refilled a second freeze, so both days are held
    expect(mon.freezeDays).toEqual(['2026-11-03', '2026-11-04']);
    expect(mon.count).toBe(4);
    // Sunday weeks: one freeze this week — the second missed day breaks the run
    expect(sun.freezeDays).toEqual(['2026-11-03']);
    expect(sun.count).toBe(2);
  });
  it('with no options the streak is HEAD\'s (Monday weeks, one live target)', () => {
    const days = ['2026-11-02', '2026-11-03', '2026-11-05', '2026-11-06', '2026-11-08', '2026-11-09', '2026-11-11', '2026-11-13'];
    expect(streakState(days, [], '2026-11-13', streakInputsOf({ streakWeekly: 5 }))).toEqual(streakState(days, [], '2026-11-13', { weeklyTarget: 5 }));
  });
});
