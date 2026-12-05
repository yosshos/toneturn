// Owner Q32 (2026-12-05): Progress → Activity (totals, session list, calendar) and the month in review show only the
// active course, with a small "All courses" switch kept per device. Rows whose course cannot be derived count only
// under "All courses". No discouraging zeros: an empty course (other courses not) reads as one friendly line.
import { beforeEach, describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size;
  },
};
(globalThis as { sessionStorage?: unknown }).sessionStorage = (globalThis as { localStorage?: unknown }).localStorage;

import { courseStatsDays, emptyKind, ledgerMsOfCourse, readScope, rowCourseOf, rowsOfScope, SCOPE_KEY, sessionsOfScope, writeScope, type ActivityRow } from '../src/engine/activityByCourse';
import { frameTotals, localDay, monthReview } from '../src/engine/stats';
import { bucketKey, emptyLedger } from '../src/engine/practiceTime';
import { ActivityView, MonthReviewSheet, SX } from '../src/ui/Stats';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { STRINGS } from '../src/i18n/strings';
import type { CourseId } from '../src/engine/courses';
import type { Progress } from '../src/storage/progress';

const now = new Date();
const dayOf = (iso: string) => localDay(new Date(iso));
const at = (daysAgo: number, h = 10) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, h);
  return d.toISOString();
};
let n = 0;
const row = (o: Partial<ActivityRow> & { lessonId: string }): ActivityRow => ({
  sessionId: `s${++n}`,
  completedAt: at(0),
  xp: 10,
  durationMs: 5 * 60_000,
  items: [
    { id: `i${n}a`, tag: 'x', skill: 'intervals', correct: true },
    { id: `i${n}b`, tag: 'x', skill: 'intervals', correct: false },
  ],
  ...o,
});

beforeEach(() => {
  mem.clear();
  n = 0;
});

describe('the course of a history row', () => {
  it('reads the stored course, then the session id; else null (counted only under All courses)', () => {
    expect(rowCourseOf(row({ lessonId: 'technique', course: 'guitar' }))).toBe('guitar');
    expect(rowCourseOf(row({ lessonId: 'technique', sessionId: 'tech-bass-1764000000000' }))).toBe('bass');
    expect(rowCourseOf(row({ lessonId: 'technique', sessionId: 'tech-1764000000000' }))).toBeNull();
    expect(rowCourseOf(row({ lessonId: 'momentum-bonus' }))).toBeNull();
    // the old Exams course is Ear's
    expect(rowCourseOf(row({ lessonId: 'technique', course: 'exam' as CourseId }))).toBe('ear');
  });

  it('the scope keeps one course, or every row under All courses', () => {
    const h = [row({ lessonId: 'technique', course: 'guitar' }), row({ lessonId: 'technique', course: 'keys' }), row({ lessonId: 'technique', sessionId: 'x-1' })];
    expect(rowsOfScope(h, 'guitar', 'course').map((r) => r.course)).toEqual(['guitar']);
    expect(rowsOfScope(h, 'voice', 'course')).toEqual([]);
    expect(rowsOfScope(h, 'voice', 'all')).toHaveLength(3);
    const ss = [{ course: 'keys' as CourseId, id: 'a' }, { course: 'ear' as CourseId, id: 'b' }];
    expect(sessionsOfScope(ss, 'ear', 'course')?.map((s) => s.id)).toEqual(['b']);
    expect(sessionsOfScope(ss, 'ear', 'all')).toHaveLength(2);
  });
});

describe('one course\'s days', () => {
  it('counts its rows (answers, sessions, XP, measured time) and its practice-clock time, never another course\'s', () => {
    const h = [
      row({ lessonId: 'technique', course: 'keys' }),
      row({ lessonId: 'technique', course: 'keys', completedAt: at(1) }),
      row({ lessonId: 'technique', course: 'guitar' }),
      row({ lessonId: 'momentum-bonus', course: 'keys', xp: 5, items: [], durationMs: 0 }),
      row({ lessonId: 'technique', sessionId: 'tech-1' }), // unknown course
    ];
    const l = emptyLedger(dayOf(at(0)));
    l.days[dayOf(at(0))] = { [bucketKey({ course: 'keys', kind: 'technique', q: 'edge' })]: 20 * 60_000, [bucketKey({ course: 'guitar', kind: 'technique', q: 'edge' })]: 60 * 60_000, [bucketKey({ kind: 'tool', q: 'run' })]: 9 * 60_000 };
    expect(ledgerMsOfCourse(l, 'keys')).toEqual({ [dayOf(at(0))]: 20 * 60_000 });
    const keys = courseStatsDays(h, l, 'keys', dayOf);
    const t0 = keys[dayOf(at(0))];
    expect(t0.sessions).toBe(1); // the bonus is XP, never a session
    expect(t0.xp).toBe(15);
    expect(t0.items).toBe(2);
    expect(t0.correct).toBe(1);
    expect(t0.ms).toBe(20 * 60_000); // the clock's 20 min beat the row's 5
    expect(keys[dayOf(at(1))].ms).toBe(5 * 60_000);
    const tot = frameTotals(keys, 'all', dayOf(at(0)));
    expect(tot.sessions).toBe(2);
    expect(tot.days).toBe(2);
    expect(courseStatsDays(h, l, 'voice', dayOf)).toEqual({});
  });

  it('the month in review of a course reads only its days and its practice sessions', () => {
    const month = dayOf(at(0)).slice(0, 7);
    // three practice days this month (fall back into the month's first days when today is early in it)
    const days = [0, 1, 2].map((i) => `${month}-${String(i + 1).padStart(2, '0')}T10:00:00`);
    const h = [...days.map((d) => row({ lessonId: 'technique', course: 'drums', completedAt: new Date(d).toISOString() })), row({ lessonId: 'technique', course: 'ear', completedAt: new Date(days[0]).toISOString() })];
    const drums = courseStatsDays(h, null, 'drums', dayOf);
    const m = monthReview(drums, month, sessionsOfScope([{ course: 'drums' as CourseId, day: `${month}-01`, activeMs: 600_000, finished: true }, { course: 'ear' as CourseId, day: `${month}-01`, activeMs: 3_600_000, finished: true }], 'drums', 'course'));
    expect(m?.days).toBe(3);
    expect(m?.practice.longestMin).toBe(10);
    expect(monthReview(courseStatsDays(h, null, 'ear', dayOf), month)).toBeNull(); // one day: under the month's minimum
  });
});

describe('no discouraging zeros (owner 2026-11-29)', () => {
  const r = { start: null, end: dayOf(at(0)) };
  it('an empty course beside a busy one is "course" (friendly line), nothing anywhere is "none", activity is null', () => {
    const h = [row({ lessonId: 'technique', course: 'guitar' })];
    const all = courseStatsDays(h, null, 'guitar', dayOf);
    expect(emptyKind(courseStatsDays(h, null, 'keys', dayOf), all, r)).toBe('course');
    expect(emptyKind(all, all, r)).toBeNull();
    expect(emptyKind({}, {}, r)).toBe('none');
  });

  const ctx = (active: CourseId): CourseCtx => ({ active, mine: [active], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false, setJazzFocus: () => {} });
  const progress = (history: ActivityRow[]): Progress => {
    const sd: Record<string, { items: number; correct: number; ms: number; xp: number; sessions: number; byArea: object }> = {};
    for (const x of history) {
      const d = (sd[dayOf(x.completedAt)] ??= { items: 0, correct: 0, ms: 0, xp: 0, sessions: 0, byArea: {} });
      d.sessions++;
      d.xp += x.xp;
      d.ms += x.durationMs ?? 0;
      d.items += x.items?.length ?? 0;
    }
    return { history, statsDays: sd, sessions: [], badges: undefined } as unknown as Progress;
  };
  const render = (active: CourseId, p: Progress, lang: 'he' | 'en' = 'en') =>
    renderToStaticMarkup(h(CourseContext.Provider, { value: ctx(active) }, h(ActivityView, { t: STRINGS[lang], lang, progress: p })));
  const zero = /(>|\s)0\s*(min|דק׳|sessions|אימונים|s\b)|>0</;
  /** The text around a discouraging zero, or null (a readable failure). */
  const zeroAt = (html: string) => {
    const m = zero.exec(html);
    return m ? html.slice(Math.max(0, m.index - 60), m.index + 30) : null;
  };

  it('Activity in a course with no practice shows the friendly line, never a 0, while another course has practice', () => {
    const p = progress([row({ lessonId: 'technique', course: 'guitar' }), row({ lessonId: 'technique', course: 'guitar', completedAt: at(1) })]);
    for (const lang of ['en', 'he'] as const) {
      const html = render('keys', p, lang);
      expect(html).toContain(SX.emptyCourse[lang]);
      expect(html).toContain('data-activity-empty="course"');
      expect(zeroAt(html)).toBeNull();
      expect(html).toContain('role="switch"');
      expect(html).toContain('aria-checked="false"');
    }
    const own = render('guitar', p);
    expect(own).not.toContain(SX.emptyCourse.en);
    expect(own).toContain('10 min');
    expect(zeroAt(own)).toBeNull();
  });

  it('the switch persists per device and All courses shows every course\'s totals', () => {
    const p = progress([row({ lessonId: 'technique', course: 'guitar' })]);
    expect(readScope()).toBe('course');
    writeScope('all');
    expect(mem.get(SCOPE_KEY)).toBe('all');
    expect(readScope()).toBe('all');
    const html = render('keys', p);
    expect(html).not.toContain(SX.emptyCourse.en);
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('5 min');
  });

  it('the month in review of an empty course says so in words', () => {
    const month = dayOf(at(0)).slice(0, 7);
    const p = progress([0, 1, 2].map((i) => row({ lessonId: 'technique', course: 'ear', completedAt: new Date(`${month}-0${i + 1}T10:00:00`).toISOString() })));
    const html = renderToStaticMarkup(h(CourseContext.Provider, { value: ctx('bass') }, h(MonthReviewSheet, { t: STRINGS.en, lang: 'en', progress: p, month, onClose: () => {} })));
    expect(html).toContain(SX.emptyCourseMonth.en);
    expect(zeroAt(html)).toBeNull();
    const ear = renderToStaticMarkup(h(CourseContext.Provider, { value: ctx('ear') }, h(MonthReviewSheet, { t: STRINGS.en, lang: 'en', progress: p, month, onClose: () => {} })));
    expect(ear).toContain('data-month-practice');
  });
});
