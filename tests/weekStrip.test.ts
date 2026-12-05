// DA §9.7 / §10 / §10.1 / DA-ZERO-1 / DA-STREAK-1: the week strip's state table, the dose line's every row, and no 0.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { VOICE_DA_ON, doseQuota, type CoverLog } from '../src/engine/dailyAllocation';
import { blockAxis, daOn, daPlan } from '../src/ui/dailyPlan';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { lastWeekDose, skillAreaOf, stripTarget, weekStripOf, type DoseLine, type StripInput } from '../src/engine/weekStrip';
import { weekRangeOf } from '../src/engine/datedLog';
import { axisAria, axisRowText, doseText, stripHead } from '../src/ui/weekStripText';

// a Monday week: 2026-11-30 (Mon) … 2026-12-06 (Sun); today Thursday 2026-12-03
const WEEK = weekRangeOf('2026-12-03', undefined, 1);
const base = (over: Partial<StripInput> = {}): StripInput => ({
  log: {},
  course: 'keys',
  today: '2026-12-03',
  week: WEEK,
  sessions: 5,
  axes: ['technique', 'harmony', 'comping'],
  weekly: 3,
  plan: { technique: 6, harmony: 5 },
  dose: { quota: doseQuota('keys', 'jazz', 7, 30), on: { time: true, touch: true } },
  ...over,
});
const cover = (days: Record<string, string[]>): CoverLog => ({ keys: days });
const D = (kind: 'time' | 'touch', state: DoseLine['state'], k: number, n: number): DoseLine => ({ kind, state, k, n });
const ZERO = /(^|[^\d.])0(?![\d.])/;

describe('§9.7 dose line — every row of the state table', () => {
  const t = (d: DoseLine, lang: 'en' | 'he', scope: 'current' | 'last' = 'current') => doseText(d, lang, scope, 'Time');
  it('current week, n = 2, k = 1', () => {
    expect(t(D('time', 'count', 1, 2), 'en')).toBe('Time: 1 of 2 doses this week');
    expect(t(D('time', 'count', 1, 2), 'he')).toBe('Time: מנה 1 מתוך 2 השבוע');
  });
  it('current week, k = n (1 or 2): done, never "1 of 1"', () => {
    expect(t(D('time', 'done', 1, 1), 'en')).toBe("Time: this week's dose is done");
    expect(t(D('time', 'done', 2, 2), 'en')).toBe('Time: both doses done this week');
    expect(t(D('time', 'done', 1, 1), 'he')).toBe('Time: מנת השבוע בוצעה');
    expect(t(D('time', 'done', 2, 2), 'he')).toBe('Time: שתי המנות בוצעו השבוע');
    expect(t(D('time', 'count', 1, 1), 'en')).toBeNull();
  });
  it('current week, none fed yet: "next" (singular / plural)', () => {
    expect(t(D('time', 'next', 0, 1), 'en')).toBe("Time: this week's dose is next");
    expect(t(D('time', 'next', 0, 2), 'en')).toBe("Time: this week's doses are next");
    expect(t(D('time', 'next', 0, 1), 'he')).toBe('Time: מנת השבוע הבאה בתור');
    expect(t(D('time', 'next', 0, 2), 'he')).toBe('Time: מנות השבוע הבאות בתור');
  });
  it('zoom-out, the week that ended, k ≥ 1', () => {
    expect(t(lastWeekDose('time', 1, 2)!, 'en', 'last')).toBe('Last week, Time: 1 of 2 doses');
    expect(t(lastWeekDose('time', 1, 1)!, 'en', 'last')).toBe('Last week, Time: dose done');
    expect(t(lastWeekDose('time', 2, 2)!, 'en', 'last')).toBe('Last week, Time: both doses done');
    expect(t(lastWeekDose('time', 1, 2)!, 'he', 'last')).toBe('בשבוע שעבר, Time: מנה 1 מתוך 2');
    expect(t(lastWeekDose('time', 1, 1)!, 'he', 'last')).toBe('בשבוע שעבר, Time: המנה בוצעה');
    expect(t(lastWeekDose('time', 2, 2)!, 'he', 'last')).toBe('בשבוע שעבר, Time: שתי המנות בוצעו');
  });
  it('zoom-out, the week ended with none fed: no line about last week', () => {
    expect(lastWeekDose('time', 0, 2)).toBeNull();
    expect(t(D('time', 'next', 0, 2), 'en', 'last')).toBeNull();
  });
  it("1× class, the other dose's week: next week's dose", () => {
    expect(doseText(D('touch', 'nextWeek', 0, 0), 'en', 'current', 'Touch')).toBe("Touch: next week's dose");
    expect(doseText(D('touch', 'nextWeek', 0, 0), 'he', 'current', 'Touch')).toBe('Touch: המנה בשבוע הבא');
  });
  it('below Level 3, or Touch without MIDI: no dose line', () => {
    const s = weekStripOf(base({ dose: { quota: doseQuota('keys', 'jazz', 7, 30), on: { time: false, touch: false } } }));
    expect(s.doses).toEqual([]);
    const noMidi = weekStripOf(base({ dose: { quota: doseQuota('keys', 'jazz', 7, 30), on: { time: true, touch: false } } }));
    expect(noMidi.doses.map((d) => d.kind)).toEqual(['time']);
    expect(weekStripOf(base({ dose: null })).doses).toEqual([]);
  });
});

describe('dose states from the course week (§3.1 quota)', () => {
  it('daily class 2 + 2: none, one, both fed', () => {
    expect(weekStripOf(base()).doses).toEqual([D('time', 'next', 0, 2), D('touch', 'next', 0, 2)]);
    const one = weekStripOf(base({ log: cover({ '2026-12-01': ['dose-time', 'technique'] }) }));
    expect(one.doses[0]).toEqual(D('time', 'count', 1, 2));
    const both = weekStripOf(base({ log: cover({ '2026-12-01': ['dose-time'], '2026-12-03': ['dose-time', 'dose-touch'] }) }));
    expect(both.doses).toEqual([D('time', 'done', 2, 2), D('touch', 'count', 1, 2)]);
  });
  it('last week’s doses do not count this week', () => {
    expect(weekStripOf(base({ log: cover({ '2026-11-29': ['dose-time'] }) })).doses[0].state).toBe('next');
  });
  it('3× class: one each; 1× class: alternating, the other next week', () => {
    const x3 = weekStripOf(base({ dose: { quota: doseQuota('keys', 'jazz', 5, 20), on: { time: true, touch: true } }, log: cover({ '2026-12-02': ['dose-time'] }) }));
    expect(x3.doses).toEqual([D('time', 'done', 1, 1), D('touch', 'next', 0, 1)]);
    const x1 = weekStripOf(base({ dose: { quota: doseQuota('keys', 'jazz', 3, 15, 0), on: { time: true, touch: true } } }));
    expect(x1.doses).toEqual([D('time', 'next', 0, 1), D('touch', 'nextWeek', 0, 0)]);
  });
});

describe('§10 strip and §10.1 sheet rows', () => {
  it('k = 0: "This week: first session today", never 0', () => {
    const s = weekStripOf(base());
    expect(s.k).toBe(0);
    expect(stripHead(s, 'en')).toBe('This week: first session today');
    expect(stripHead(s, 'he')).toBe('השבוע: האימון הראשון היום');
  });
  it('sessions this week against the pace, today included once practised', () => {
    const s = weekStripOf(base({ log: cover({ '2026-11-30': ['technique'], '2026-12-02': ['harmony'], '2026-12-03': ['technique'], '2026-11-28': ['comping'] }) }));
    expect([s.k, s.t]).toEqual([3, 5]);
    expect(stripHead(s, 'en')).toBe('This week: 3 of 5');
    expect(stripHead(s, 'he')).toBe('השבוע: 3 מתוך 5');
    expect(s.days.filter((d) => d.done).map((d) => d.day)).toEqual(['2026-11-30', '2026-12-02', '2026-12-03']);
    expect(s.days).toHaveLength(7);
  });
  it('area rows: k of t with today\'s minutes; k = 0 today; k = 0 next on a weekday', () => {
    const s = weekStripOf(base({ log: cover({ '2026-12-01': ['technique'] }) }));
    const [tech, harm, comp] = s.axes;
    expect(axisRowText(tech, 'en')).toBe("This week: 1 of 3 · in today's plan, 6 min");
    expect(axisRowText(tech, 'he')).toBe('השבוע: 1 מתוך 3 · בתוכנית של היום, 6 דק׳');
    expect(axisRowText(harm, 'en')).toBe("This week: today · in today's plan, 5 min");
    expect(axisRowText(harm, 'he')).toBe('השבוע: היום · בתוכנית של היום, 5 דק׳');
    expect(comp.next).toBe('2026-12-04');
    expect(axisRowText(comp, 'en')).toBe('This week: next on Friday');
    expect(axisRowText(comp, 'he')).toBe('השבוע: הבא ביום שישי');
    expect(axisAria(tech, 'Technique', 'en')).toBe('Technique: 1 of 3 this week');
    expect(axisAria(harm, 'Harmony', 'en')).toBe('Harmony: today');
    expect(axisAria(comp, 'Comping', 'he')).toBe('Comping: הבא ביום שישי');
  });
  it('the week met: the next one is next week', () => {
    const days = Object.fromEntries(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-11-29'].map((d) => [d, ['technique']]));
    const s = weekStripOf(base({ sessions: 3, log: cover(days) }));
    expect([s.k, s.t]).toEqual([3, 3]);
    expect(s.axes.find((a) => a.id === 'comping')!.next).toBe('2026-12-07');
  });
  it('DA-STREAK-1: the change week is judged by its lowest target (both directions)', () => {
    // daily (7) until Wednesday, then 3× (5): this week needs 5
    expect(stripTarget({ week: WEEK, sessions: 5, targetOn: () => 7, changedOn: '2026-12-02' })).toBe(5);
    // 3× (5) until Wednesday, then daily: still 5 this week; 7 from next week
    expect(stripTarget({ week: WEEK, sessions: 7, targetOn: (d) => (d < '2026-12-02' ? 5 : 7), changedOn: '2026-12-02' })).toBe(5);
    expect(stripTarget({ week: weekRangeOf('2026-12-08', undefined, 1), sessions: 7, targetOn: (d) => (d < '2026-12-02' ? 5 : 7), changedOn: '2026-12-02' })).toBe(7);
    // no change this week: the course's own pace, whatever the global target
    expect(stripTarget({ week: WEEK, sessions: 7, targetOn: () => 3, changedOn: '2026-11-20' })).toBe(7);
  });
  it('a stub week (week-start change) uses stubSessions and never shows 0', () => {
    expect(stripTarget({ week: { start: '2026-12-06', end: '2026-12-06', stub: true, len: 1 }, sessions: 5 })).toBe(1);
    expect(stripTarget({ week: { start: '2026-12-01', end: '2026-12-06', stub: true, len: 6 }, sessions: 5 })).toBe(4);
  });
  it('DA-ZERO-1: no rendered string or aria line holds a 0, in any state', () => {
    const logs = [{}, cover({ '2026-12-01': ['technique', 'dose-time'] }), cover({ '2026-12-03': ['harmony', 'dose-touch', 'dose-time'] })];
    const quotas = [doseQuota('keys', 'jazz', 7, 30), doseQuota('keys', 'jazz', 5, 20), doseQuota('keys', 'jazz', 3, 15, 0), doseQuota('keys', 'jazz', 3, 15, 1)];
    for (const log of logs)
      for (const quota of quotas)
        for (const lang of ['en', 'he'] as const) {
          const s = weekStripOf(base({ log, dose: { quota, on: { time: true, touch: true } } }));
          const texts = [stripHead(s, lang), ...s.axes.flatMap((a) => [axisRowText(a, lang), axisAria(a, 'X', lang)]), ...s.doses.map((d) => doseText(d, lang, 'current', 'Time') ?? '')];
          for (const x of texts) expect(x, x).not.toMatch(ZERO);
        }
  });
});

describe('voice (SPEC-VOICE-2 §4.4): the strip on the voice plan — areas only, no Time / Touch dose line', () => {
  const emptyView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null } as unknown as PathView;
  const voicePlan = (T: number) => {
    const s = { courseStart: { voice: { report: 'bit' } }, drillStart: {}, styleFocus: { voice: { main: 'jazz', also: [] } }, pace: { voice: { label: 'custom', sessions: 7, minutes: T } }, dailyMinutes: T, practiceDays: 7 } as unknown as Settings;
    const c = { s, ds: { instrument: 'piano', keyOrder: 'fifths-up' } as never, items: {}, course: 'voice', day: '2026-12-03', T, reviewsDue: 0, view: emptyView, midi: true, input: true, cover: {}, voice: { vocal: { best: {}, passed: [], takes: [] }, axisRows: {}, mic: true } } as Parameters<typeof daPlan>[0];
    return daPlan(c)!;
  };
  it('the voice dose quota is empty and nothing is owed: no dose line, whatever the pace (Time is an area of its own)', () => {
    for (const [n, T] of [[7, 25], [5, 15], [3, 12]] as const) {
      const q = doseQuota('voice', 'jazz', n, T);
      expect([q.time, q.touch], `${n}x${T}`).toEqual([0, 0]);
    }
    for (const T of [15, 25, 45]) {
      const plan = voicePlan(T);
      expect(plan.dose.on).toEqual({ time: false, touch: false });
      const minutes: Record<string, number> = {};
      for (const b of plan.blocks) {
        const a = blockAxis(b);
        if (a) minutes[a] = (minutes[a] ?? 0) + b.minutes;
      }
      const s = weekStripOf({ log: { voice: { '2026-12-01': ['pitch', 'warm'] } }, course: 'voice', today: '2026-12-03', week: WEEK, sessions: 7, axes: [...plan.axes, ...plan.waiting, 'warm'], weekly: 7, plan: minutes, dose: plan.dose });
      expect(s.doses, `T ${T}`).toEqual([]);
      // the warm-up is a mark, never an area row; voice Time, when planned, is an area row (not a dose)
      expect(s.axes.some((a) => a.id === 'warm')).toBe(false);
      for (const a of s.axes) expect(['pitch', 'time', 'range', 'expression', 'harmony', 'reading', 'improv', 'repertoire']).toContain(a.id);
      expect(s.k).toBe(1);
      for (const lang of ['en', 'he'] as const) for (const x of [stripHead(s, lang), ...s.axes.map((a) => axisRowText(a, lang))]) expect(x, x).not.toMatch(ZERO);
    }
  });
  it('another course\'s week never shows on voice (its own cover row only)', () => {
    const s = weekStripOf({ log: { keys: { '2026-12-01': ['technique'], '2026-12-02': ['harmony'] } }, course: 'voice', today: '2026-12-03', week: WEEK, sessions: 5, axes: ['pitch', 'range'], weekly: 3, plan: { pitch: 4 }, dose: null });
    expect(s.k).toBe(0);
    expect(s.axes.map((a) => a.k)).toEqual([0, 0]);
  });
  it('the strip shows only where the plan runs: voice follows the release gate (VOICE_DA_ON)', () => {
    expect(daOn({}, 'voice')).toBe(VOICE_DA_ON);
    expect(daOn({}, 'voice', true)).toBe(true);
  });
  it('skill-map rows of the voice areas are the voice axes themselves', () => {
    for (const a of ['pitch', 'time', 'range', 'expression', 'harmony', 'reading', 'improv']) expect(skillAreaOf('voice', a)).toBe(a);
  });
});

describe('the skill-map row of a plan area', () => {
  it('same id, or the axis sharing the most families', () => {
    expect(skillAreaOf('keys', 'technique')).toBe('technique');
    expect(skillAreaOf('keys', 'tone')).toBe('touch');
    expect(skillAreaOf('bass', 'groove')).toBe('time');
    expect(skillAreaOf('guitar', 'rhythm')).toBe('comping');
  });
});
