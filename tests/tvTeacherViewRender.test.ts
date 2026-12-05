// A render smoke check of the teacher view (phase 1): the overview with the dev mock's class, and the Week /
// Calendar zooms with the mock's student page — no throw, no zero counts, the routes' markers present.
import { describe, expect, it, beforeAll } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { STRINGS } from '../src/i18n/strings';
import { classesFromRaw } from '../src/cloud/classes';
import { mockTeacherRpc } from '../src/cloud/teacherMock';
import { teacherStudentFromRaw, tvRowFromRaw, overviewWindow } from '../src/engine/teacherView';

const store: Record<string, string> = {};
beforeAll(() => {
  const g = globalThis as Record<string, unknown>;
  g.localStorage ??= { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => (store[k] = v), removeItem: (k: string) => delete store[k] };
  g.sessionStorage ??= g.localStorage;
  g.location ??= { hash: '#/classes' };
});

describe('tv render smoke', () => {
  it('the overview renders ordered rows with status words, chips and lines (he and en)', async () => {
    const { TeacherView } = await import('../src/ui/TeacherView');
    const data = classesFromRaw((await mockTeacherRpc('toneturn_my_classes', {})) as Parameters<typeof classesFromRaw>[0]);
    for (const lang of ['he', 'en'] as const) {
      const html = renderToStaticMarkup(h(TeacherView, { t: STRINGS[lang], lang, classes: data.teaching, weekStart: 0, settingsFor: () => null, reload: () => {} }));
      expect(html).toContain('data-tv-route="today"');
      expect((html.match(/data-tv-row=/g) ?? []).length).toBe(4);
      expect(html).toMatch(/data-tv-status="(paused|new|noPractice|stuck|climbing|practising)"/);
      expect(html).not.toMatch(/>0 (min|דק)/);
    }
  });
  it('Week and Calendar render the mock student page', async () => {
    const { WeekZoom, CalendarZoom } = await import('../src/ui/TeacherView');
    const raw = (await mockTeacherRpc('toneturn_teacher_student', { p_student: 's1' })) as Record<string, unknown>;
    const ts = teacherStudentFromRaw(raw);
    const row = tvRowFromRaw((((await mockTeacherRpc('toneturn_my_classes', {})) as { teaching: { students: Record<string, unknown>[] }[] }).teaching[0].students[1]));
    const today = new Date().toISOString().slice(0, 10);
    const w = overviewWindow(today, row.lessonDow);
    const week = renderToStaticMarkup(h(WeekZoom, { data: ts, row, w, lang: 'he', t: STRINGS.he, onAssign: () => {} }));
    expect(week).toContain('data-tv-zoom-panel="week"');
    expect(week).toMatch(/ימי אימון|יום אימון אחד|אין אימון/);
    const cal = renderToStaticMarkup(h(CalendarZoom, { data: ts, row, today, weekStart: 0, lang: 'en' }));
    expect((cal.match(/role="gridcell"/g) ?? []).length).toBe(84);
    expect(cal).toMatch(/Practised on \d+ of the last \d+ days|No practice since/);
  });
});
