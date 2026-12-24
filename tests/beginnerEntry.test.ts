// Owner 2026-12-24 (SPEC-COURSE-ENTRY D2 amended): for "New to this" no track is preselected (a player who plays keeps the
// preselected one), the daily goal is asked and not set to 30 minutes silently, and the first lesson shows a keyboard with the
// note names.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { commitEntry, entrySteps, pendingTracks, REAL_REGISTRY, type CourseEntryPending } from '../src/engine/courseEntry';
import { COURSE_DEFS } from '../src/engine/registry';
import { promiseOf, reportCourse } from '../src/engine/courseStart';
import { TracksStep } from '../src/ui/CourseEntry';
import { CourseWelcome, FirstWin } from '../src/ui/CourseStart';
import { DrillScore } from '../src/ui/Drills';
import { melodyDrill } from '../src/engine/tasteLessons';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';

const AT = '2026-12-24T10:00:00.000Z';
const noop = () => undefined;
const entry = (report: 'new' | 'bit' | 'well' | undefined): CourseEntryPending => ({ kind: 'first', course: 'keys', tracks: null, ...(report ? { report } : {}), at: AT });
const tracksHtml = (e: CourseEntryPending) => renderToStaticMarkup(h(TracksStep, { course: 'keys', lang: 'en', value: pendingTracks(REAL_REGISTRY, e)!, onChange: noop, onBack: noop, onNext: noop }));

describe('the tracks of someone new are his own pick', () => {
  it('"Where are you?" comes before the tracks', () => {
    for (const kind of ['first', 'add'] as const) {
      const s = entrySteps(REAL_REGISTRY, 'keys', kind, 'new');
      expect(s.indexOf('where')).toBeLessThan(s.indexOf('tracks'));
    }
  });
  it('new: nothing on, Continue waits; a player: the row\'s default on, as before', () => {
    expect(pendingTracks(REAL_REGISTRY, entry('new'))!.tracks).toEqual([]);
    const html = tracksHtml(entry('new'));
    expect(html).not.toMatch(/aria-pressed="true"/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-tracks-next/);
    for (const r of ['bit', 'well', undefined] as const) {
      expect(pendingTracks(REAL_REGISTRY, entry(r))!.tracks).toEqual(COURSE_DEFS.keys.defaultTracks);
      expect(tracksHtml(entry(r))).not.toMatch(/<button[^>]*disabled=""[^>]*data-tracks-next/);
    }
    // his pick is kept and committed
    const e = { ...entry('new'), tracks: { tracks: ['classical'], electives: [] } } as CourseEntryPending;
    expect(pendingTracks(REAL_REGISTRY, e)!.tracks).toEqual(['classical']);
    expect(commitEntry({ courseEntry: e }).courseTracks?.keys?.tracks).toEqual(['classical']);
  });
  it('asked before the tracks, the question stands alone: no track\'s promise or ladder', () => {
    const html = renderToStaticMarkup(h(CourseWelcome, { course: 'keys', lang: 'en', undecided: true, onReport: noop, onBack: noop }));
    expect(html).toMatch(/Where are you in Piano/);
    expect(html).not.toContain('cs-ladder');
    for (const t of ['jazz', 'classical', null] as const) expect(html).not.toContain(promiseOf('keys', t).en);
  });
});

describe('the daily goal is asked', () => {
  const win = (report: 'new' | 'bit', dailyMinutes?: number, lang: 'en' | 'he' = 'en') => {
    const cs = { ...reportCourse(undefined, 'keys', report, AT).keys!, tasteDoneAt: AT };
    return renderToStaticMarkup(h(FirstWin, { course: 'keys', lang, cs, streak: 1, reminderHour: 18, testLength: { minutes: 10, parts: 1 }, ...(dailyMinutes ? { dailyMinutes } : {}), onPath: noop, onFindLevel: noop, onDailyGoal: noop, onReminder: async () => 'on' as const, onPersonalGoal: noop } as never));
  };
  it('new and no goal yet: the goal sheet is open with nothing chosen, Save waits', () => {
    for (const lang of ['en', 'he'] as const) {
      const html = win('new', undefined, lang);
      expect(html).toContain('data-daily-sheet');
      expect(html).not.toMatch(/aria-checked="true"[^>]*data-goal-min/);
      expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-daily-save/);
    }
  });
  it('a goal already set, or a player: the screen as before', () => {
    expect(win('new', 20)).not.toContain('data-daily-sheet');
    expect(win('bit')).not.toContain('data-daily-sheet');
  });
});

describe('the first lesson', () => {
  it('shows the app\'s keyboard with the note names under the staff, and the note to play', () => {
    const d = melodyDrill();
    const at = (lang: 'en' | 'he') => renderToStaticMarkup(h(DrillScore, { drill: d, ds: DEFAULT_DRILL_SETTINGS, result: null, lang } as never));
    const en = at('en');
    expect(en).toContain('data-named-keys');
    for (const n of ['C', 'D', 'E', 'G']) expect(en).toMatch(new RegExp(`key-label">${n}<`));
    expect(en).toContain('data-dot="now"');
    expect(at('he')).toMatch(/key-label">דו</);
    // display only: the same item
    expect(d.itemId).toBe('fingers:taste-melody:0:R');
  });
  it('the app asks in this order and takes the answer up once', () => {
    const ob = readFileSync('src/ui/Onboarding.tsx', 'utf8');
    expect(ob).toMatch(/'course', 'where', 'tracks'\]/);
    expect(readFileSync('src/ui/App.tsx', 'utf8')).toMatch(/onCourseReport\(e\.report\)/);
  });
});
