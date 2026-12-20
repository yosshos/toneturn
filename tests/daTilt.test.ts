// The coach's accepted weekly tilt in the new daily plan (owner 2026-12-11; BUILD-DA-SLICE-1 had it out of scope):
// it moves share between Technique and Improvisation within bounds, carries its measured reason, and expires with its week.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { allocate, axesOf, daTiltLine, daTiltOf, daTiltPlan, daTiltShareLine } from '../src/engine/dailyAllocation';
import { TILT_MAX } from '../src/engine/aiTilt';
import { isoWeekLabel as isoWeek } from '../src/engine/streak';
import { daPlan } from '../src/ui/dailyPlan';

const DAY = '2026-11-30';
const WEEK = isoWeek(DAY);
const LAST_WEEK = isoWeek('2026-11-23');
const REASON = { en: 'In 14 days the drills closed 4 items and improvisation none.', he: 'ב־14 יום התרגילים סגרו 4 פריטים והאלתור אף אחד.' };

describe('the tilt shifts the Technique / Improvisation time within bounds', () => {
  const jazz = axesOf('keys', ['jazz']).filter((a) => !a.dose);
  const alloc = (ax: typeof jazz, T: number, tilt?: { gain: string; give: string; frac: number } | null, o: { weekDone?: Record<string, number> } = {}) =>
    allocate({ T, axes: ax.map((a) => ({ id: a.id, share: a.share, floor: a.floor, coverable: true, gap: 0, weekDone: o.weekDone?.[a.id] ?? 0 })), weeklyCount: 7, sessionsLeft: 7, reviewsDue: 0, concept: false, doses: { time: false, touch: false, reserved: false }, tilt });
  const m = (a: ReturnType<typeof alloc>, id: string) => a.segments.find((s) => s.axis === id)?.minutes ?? 0;
  const sum = (a: ReturnType<typeof alloc>) => a.segments.reduce((n, s) => n + s.minutes, 0) + a.review + a.concept + a.doses.time + a.doses.touch + (a.warm?.minutes ?? 0);

  it('the plan: +5 points to Improvisation from Technique, with the pair\'s shares before → after', () => {
    const p = daTiltPlan(jazz, 0.05, REASON)!;
    expect(p).toMatchObject({ gain: 'improv', give: 'technique', frac: 0.05 });
    // keys jazz (owner 2026-12-20, Repertoire 15 rebalanced the column): Improvisation 17 of Technique 16 + Improvisation 17 = 52 %
    expect(p.tilt).toMatchObject({ area: 'improv', from: 'technique', points: 5, share: { before: 52, after: 57 }, reason: REASON });
    expect(daTiltPlan(jazz, -0.1)!.tilt).toMatchObject({ area: 'technique', from: 'improv', points: 10, share: { before: 48, after: 58 } });
  });
  it('allocated: the gaining area gets the minutes, the giving area loses the same, the total stays T', () => {
    // (at 20 minutes Technique sits at its floor: nothing to give — the bounds test covers short plans)
    for (const T of [30, 45, 60, 90]) {
      const base = alloc(jazz, T);
      const up = alloc(jazz, T, { gain: 'improv', give: 'technique', frac: 0.1 });
      expect((up.tilted ?? 0), `T ${T}`).toBeGreaterThan(0);
      expect(m(up, 'improv') - m(base, 'improv')).toBe((up.tilted ?? 0));
      expect(m(base, 'technique') - m(up, 'technique')).toBe((up.tilted ?? 0));
      expect(sum(up)).toBe(T);
      for (const a of jazz) if (a.id !== 'improv' && a.id !== 'technique') expect(m(up, a.id)).toBe(m(base, a.id));
    }
  });
  it('bounds: at most TILT_MAX of the pair\'s minutes (rounded), and the giving area keeps its floor', () => {
    for (const course of ['keys', 'guitar', 'bass'] as const)
      for (const g of [['jazz'], ['classical']]) {
        const ax = axesOf(course, g).filter((a) => !a.dose);
        for (const T of [10, 15, 20, 30, 45, 90])
          for (const t of [-1, -0.1, -0.05, 0.05, 0.1, 1]) {
            const p = daTiltPlan(ax, t);
            if (!p) continue;
            const base = alloc(ax, T);
            const r = alloc(ax, T, p);
            const pair = m(base, p.gain) + m(base, p.give);
            expect(r.tilted ?? 0, `${course} ${g} T${T} ${t}`).toBeLessThanOrEqual(Math.floor(TILT_MAX * pair + 0.5));
            if (r.tilted) expect(m(r, p.give)).toBeGreaterThanOrEqual(ax.find((a) => a.id === p.give)!.floor);
            expect(p.tilt.points).toBeLessThanOrEqual(TILT_MAX * 100);
            expect(sum(r)).toBe(T);
          }
      }
  });
  it('a giving area not planned today is never pulled in, and nothing moves', () => {
    // a 1× pace: Technique already got its one session this week, so it waits
    const short = (tilt: { gain: string; give: string; frac: number } | null) =>
      allocate({ T: 10, axes: jazz.map((a) => ({ id: a.id, share: a.share, floor: a.floor, coverable: true, gap: 0, weekDone: a.id === 'technique' ? 1 : 0 })), weeklyCount: 1, sessionsLeft: 3, reviewsDue: 0, concept: false, doses: { time: false, touch: false, reserved: false }, tilt });
    const base = short(null);
    expect(base.segments.some((s) => s.axis === 'technique')).toBe(false);
    const r = short({ gain: 'improv', give: 'technique', frac: 0.1 });
    expect(r.tilted ?? 0).toBe(0);
    expect(r.segments).toEqual(base.segments);
  });
  it('no tilt, or no Technique / Improvisation pair (classical piano): nothing to tilt, the allocation unchanged', () => {
    expect(daTiltPlan(jazz, 0)).toBeNull();
    const classical = axesOf('keys', ['classical']).filter((a) => !a.dose);
    expect(classical.some((a) => a.id === 'improv')).toBe(false);
    expect(daTiltPlan(classical, 0.1)).toBeNull();
    expect(alloc(jazz, 30, null)).toEqual(alloc(jazz, 30));
    expect(alloc(jazz, 30, null).tilted ?? 0).toBe(0);
  });
  it('the lines: the share change on the card; the points, today\'s minutes and the measured fact on the plan; English area names', () => {
    const p = daTiltPlan(jazz, 0.05, REASON)!;
    expect(daTiltShareLine(p.tilt).en).toBe('This week: Improvisation 52% → 57% of the Technique and Improvisation time');
    expect(daTiltShareLine(p.tilt).he).toContain('Improvisation');
    const l = daTiltLine({ ...p.tilt, minutes: 2 });
    expect(l.en).toBe(`The coach's suggestion this week: Improvisation +5 points (+2 min today). ${REASON.en}`);
    expect(l.he).toContain('Improvisation');
    expect(l.he).toContain(REASON.he);
    expect(daTiltLine({ ...p.tilt, minutes: 0 }).en).not.toContain('today');
  });
});

describe('daTiltOf: an accepted tilt lasts its week', () => {
  it('this week, accepted: the tilt and its reason', () => {
    expect(daTiltOf({ week: WEEK, improv: 0.05, answer: 'yes', reasons: [REASON] }, DAY)).toEqual({ tilt: 0.05, reason: REASON });
  });
  it('expired (last week), declined, or absent: no tilt', () => {
    expect(daTiltOf({ week: LAST_WEEK, improv: 0.05, answer: 'yes', reasons: [REASON] }, DAY)).toEqual({ tilt: 0, reason: null });
    expect(daTiltOf({ week: WEEK, improv: 0.05, answer: 'no' }, DAY)).toEqual({ tilt: 0, reason: null });
    expect(daTiltOf(undefined, DAY)).toEqual({ tilt: 0, reason: null });
  });
});

describe('daPlan with the coach tilt (piano, jazz)', () => {
  const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
  const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
  const settings = (o: Partial<Settings> = {}) => ({ courseStart: { keys: { report: 'well' } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } }, ...o }) as unknown as Settings;
  const plan = (s: Settings, T = 45) => daPlan({ s, ds, items: {}, course: 'keys', day: DAY, T, reviewsDue: 0, view, midi: true, input: true, cover: {} })!;
  const mins = (p: ReturnType<typeof plan>, id: string) => p.blocks.filter((b) => b.id.startsWith(`da-${id}`)).reduce((n, b) => n + b.minutes, 0);

  it('no tilt: the plan carries none', () => {
    expect(plan(settings()).tilt ?? null).toBeNull();
  });
  it('accepted this week: the minutes shift, the reason rides along, the plan still sums to T', () => {
    const base = plan(settings());
    const p = plan(settings({ aiTilt: { week: WEEK, improv: 0.1, answer: 'yes', reasons: [REASON] } }));
    expect(p.tilt).toMatchObject({ area: 'improv', from: 'technique', points: 10, reason: REASON });
    expect(p.tilt!.minutes).toBeGreaterThan(0);
    expect(p.blocks.reduce((n, b) => n + b.minutes, 0)).toBe(45);
    expect(mins(p, 'improv')).toBeGreaterThan(mins(base, 'improv'));
    expect(mins(p, 'improv') - mins(p, 'technique')).toBeGreaterThan(mins(base, 'improv') - mins(base, 'technique'));
  });
  it('expired: last week\'s accepted tilt changes nothing', () => {
    const base = plan(settings());
    const p = plan(settings({ aiTilt: { week: LAST_WEEK, improv: 0.1, answer: 'yes', reasons: [REASON] } }));
    expect(p.tilt ?? null).toBeNull();
    expect(p.blocks).toEqual(base.blocks);
  });
  it('declined this week: nothing changes', () => {
    const p = plan(settings({ aiTilt: { week: WEEK, improv: 0.1, answer: 'no' } }));
    expect(p.tilt ?? null).toBeNull();
    expect(p.blocks).toEqual(plan(settings()).blocks);
  });
});
