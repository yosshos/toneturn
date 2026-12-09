// SPEC-DESIGN-PASS §5: one number per fact (the week's minutes agree between This week and the session end's ledger
// totals where both apply), What changed shows gains only, and the Progress tabs never show a discouraging zero.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { bucketKey, weekTotals, type PracticeLedger } from '../src/engine/practiceTime';
import { levelChanges, weekMinutes } from '../src/engine/progressTime';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { ProgressOverview } from '../src/ui/ProgressOverview';
import { ProgressTime } from '../src/ui/ProgressTime';
import { STRINGS } from '../src/i18n/strings';
import type { Progress } from '../src/storage/progress';

const MIN = 60_000;
const ledger = (days: Record<string, [string, number][]>): PracticeLedger =>
  ({ v: 1, since: '2026-11-01', days: Object.fromEntries(Object.entries(days).map(([d, bs]) => [d, Object.fromEntries(bs.map(([kind, m]) => [bucketKey({ course: 'keys', kind: kind as never, q: 'edge' as never }), m * MIN]))])), items: {}, notes: [], booked: [] }) as unknown as PracticeLedger;

describe('one number per fact', () => {
  it("This week (weekMinutes) and the session end's ledger week (weekTotals) agree on a Monday week of in-app practice", () => {
    const l = ledger({ '2026-12-07': [['technique', 30], ['piece', 12]], '2026-12-08': [['improv', 9]], '2026-12-01': [['technique', 50]] });
    const w = weekMinutes(l, [], '2026-12-08', 1, { course: 'keys' });
    const t = weekTotals(l, '2026-12-08', 1, 'keys')[0];
    expect(Math.round(w.ms / MIN)).toBe(51);
    expect(Math.round(t.ms / MIN)).toBe(Math.round(w.ms / MIN));
  });
});

describe('What changed (§5.7)', () => {
  const up = (area: string, from: number, to: number, day: string) => ({ course: 'keys' as const, area, from, to, day });
  it('gains only, highest level in the range, the course rise left to the hero', () => {
    const c = levelChanges([up('technique', 2, 3, '2026-12-02'), up('technique', 3, 4, '2026-12-05'), up('time', 1, 2, '2026-11-01'), up('*', 2, 3, '2026-12-05')], '2026-12-01', '2026-12-08');
    expect(c).toEqual([{ course: 'keys', area: 'technique', from: 2, to: 4 }]);
  });
});

describe('no discouraging zeros on the new tabs', () => {
  const ctx: CourseCtx = { active: 'keys', mine: ['keys'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false, setJazzFocus: () => {} };
  const progress = { lessons: {}, history: [], drillItems: {} } as unknown as Progress;
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: an empty Overview and Time read as one friendly line, never 0 min / 0 days`, () => {
      const html = renderToStaticMarkup(h(CourseContext.Provider, { value: ctx }, h(ProgressOverview, { lang, progress, onTab: () => {} }), h(ProgressTime, { t: STRINGS[lang], lang, progress })));
      expect(html).toMatch(lang === 'en' ? /Your next practice shows here/ : /האימון הבא יופיע כאן/);
      expect(html).not.toMatch(/>0<\/bdi>|\b0 min\b|0 דק׳|\b0 of\b/);
    });
  }
});
