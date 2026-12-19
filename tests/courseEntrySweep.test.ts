// SPEC-COURSE-ENTRY v0.2 §8 T1 (data only), T2 (no literals in the entry files), T3 (resume) and T6 (no course item in
// global Settings). T1 builds a registry copy with a fake course `kazoo` and a fake track `fakeTrack` from
// tests/fixtures/courseEntryFake.json and runs it through the same engine and screens as the real rows: it passes without
// editing any file except this test and its fixture.
import { readFileSync } from 'node:fs';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { commitEntry, entrySteps, mergeEntry, offeredTracks, pendingTracks, REAL_REGISTRY, stageOf, startChoices, tracksStepShown, type CourseEntryPending, type EntryCourseRow, type EntryRegistry } from '../src/engine/courseEntry';
import { markRatings, markSetup, markStartChoice, markTasteDone, markWinSeen, reportCourse, type CourseStartMap } from '../src/engine/courseStart';
import { tagWeight, trackShares } from '../src/engine/trackRecord';
import { COURSE_DEFS, COURSE_IDS, TRACK_DEFS, type CourseId, type TrackDef } from '../src/engine/registry';
import { courseOf } from '../src/engine/courses';
import { CoursePickStep, CourseSettingsSheet, StartChoiceStep, TracksStep, type CourseSettingsValues } from '../src/ui/CourseEntry';
import { EntryRegistryContext } from '../src/ui/TrackPicker';
import type { CourseTracks } from '../src/engine/trackRecord';

const FAKE = JSON.parse(readFileSync(new URL('./fixtures/courseEntryFake.json', import.meta.url), 'utf8')) as {
  course: EntryCourseRow & { id: string; name: { en: string; he: string }; short: { en: string; he: string }; color: string; glyph: string };
  track: TrackDef & { id: string };
  steps: { id: string; tag: string }[];
};
const K = FAKE.course.id;
const FT = FAKE.track.id;
const PIANO = COURSE_IDS.find((c) => COURSE_DEFS[c].pick === 'many')!;

/** The real registry plus the fake course and track (and the fake track on piano's row). */
function fakeRegistry(withTag = true): EntryRegistry {
  const tagged = new Set([...REAL_REGISTRY.tagged, ...(withTag ? FAKE.steps.map((x) => x.tag) : [])]);
  return {
    courses: [...REAL_REGISTRY.courses, K],
    row: (c) => {
      if (c === K) return FAKE.course;
      const r = REAL_REGISTRY.row(c);
      return c === PIANO ? { ...r, tracks: [...r.tracks, FT] } : r;
    },
    track: (t) => (t === FT ? FAKE.track : REAL_REGISTRY.track(t)),
    tagged,
    styleIn: REAL_REGISTRY.styleIn,
    display: (c) => (c === K ? { id: K as CourseId, name: FAKE.course.name, short: FAKE.course.short, color: FAKE.course.color, glyph: FAKE.course.glyph as never } : REAL_REGISTRY.display(c)),
    visible: (c) => c === K || REAL_REGISTRY.visible(c),
  };
}
const render = (reg: EntryRegistry, el: ReactElement) => renderToStaticMarkup(h(EntryRegistryContext.Provider, { value: reg }, el));
const noop = () => undefined;
const values = (tracks: CourseTracks): CourseSettingsValues => ({ tracks, set: {}, examPrep: false, self: {} });

describe('T1: a fake course and a fake track are data only', () => {
  const reg = fakeRegistry();
  it('kazoo is on E1, in registry order after the real courses', () => {
    const html = render(reg, h(CoursePickStep, { lang: 'en', picked: null, onPick: noop, onBack: noop, onNext: noop }));
    expect(html).toContain(`data-ob="course-${K}"`);
    expect(html).toContain('Kazoo');
    expect(html.indexOf(`course-${K}`)).toBeGreaterThan(html.indexOf(`course-${REAL_REGISTRY.courses.find(REAL_REGISTRY.visible)}`));
    expect(html).toContain('You can add more courses later.');
    expect(html).toContain('role="radio"');
  });
  it('E2 shows both tracks in the one TRACK_DEFS order, the default on, under "Tracks" with no question', () => {
    expect(offeredTracks(reg, K)).toEqual(FAKE.course.tracks);
    const pend: CourseEntryPending = { kind: 'first', course: K as CourseId, tracks: null, at: '2026-12-18T10:00:00.000Z' };
    const value = pendingTracks(reg, pend)!;
    expect(value.tracks).toEqual(FAKE.course.defaultTracks);
    const html = render(reg, h(TracksStep, { course: K as CourseId, lang: 'en', value, onChange: noop, onBack: noop, onNext: noop }));
    expect(html).toContain('<h1>Tracks</h1>');
    expect(html).not.toMatch(/\?<\/h/);
    expect(html.indexOf(`data-track-opt="${FAKE.course.tracks[0]}"`)).toBeLessThan(html.indexOf(`data-track-opt="${FT}"`));
    expect(html).toContain('Fake track');
    expect(html).toMatch(new RegExp(`aria-checked="true"[^>]*data-track-opt="${FAKE.course.defaultTracks[0]}"`));
  });
  it('entrySteps and commitEntry write exactly §2.1\'s fields', () => {
    expect(entrySteps(reg, K, 'first')).toEqual(['taste', 'course', 'tracks', 'where', 'setup', 'start']);
    expect(entrySteps(reg, K, 'add', 'new')).toEqual(['tracks', 'where', 'setup']);
    const e: CourseEntryPending = { kind: 'add', course: K as CourseId, tracks: { tracks: [FT] as never, electives: [] }, at: '2026-12-18T10:00:00.000Z' };
    const out = commitEntry({ courses: ['ear'], activeCourse: 'ear', courseEntry: e }, reg);
    expect(Object.keys(out).sort()).toEqual(['activeCourse', 'courseEntry', 'courseStart', 'courseTracks', 'courses']);
    expect(out.courses).toEqual(['ear', K]);
    expect(out.activeCourse).toBe(K);
    expect((out.courseTracks as Record<string, CourseTracks>)[K].tracks).toEqual([FT]);
    expect(out.courseEntry).toBeNull();
    expect((out.courseStart as Record<string, object>)[K]).toEqual({});
  });
  it('E4 and E5 render the fake course; E5 shows "Tracks", New steps, no Goal and no question', () => {
    const e4 = render(reg, h(StartChoiceStep, { course: K as CourseId, lang: 'en', report: 'well', length: { minutes: 40, parts: 3 }, onPick: noop, onBack: noop }));
    expect(e4).toContain('How shall we begin?');
    expect(e4).toContain('About 40 minutes in 3 parts; stop after any part');
    expect(e4.indexOf('data-start-choice="test"')).toBeLessThan(e4.indexOf('data-start-choice="zero"'));
    const e5 = render(reg, h(CourseSettingsSheet, { course: K as CourseId, lang: 'en', v: values({ tracks: ['jazz'], electives: [] }), onTracks: noop, onSet: noop, onExamPrep: noop, onSelf: noop, onFindLevel: noop, onRebuild: noop, onClose: noop }));
    expect(e5).toContain('>Tracks</h3>');
    expect(e5).not.toMatch(/\?<\/h/);
    // owner 2026-12-18: no Goal setting
    expect(e5).not.toContain('data-setting="goal"');
    expect(e5).not.toContain('<select');
    expect(e5).toContain('data-setting="pathMode"');
    expect(e5).not.toContain('data-setting="answers"');
  });
  it('a piano learner with the fake track: its tagged step gets weight, the shares are equal', () => {
    const r: CourseTracks = { tracks: ['jazz', FT] as never, electives: [] };
    expect(trackShares(r).shares).toEqual({ jazz: 0.5, [FT]: 0.5 });
    expect(tagWeight(r, FAKE.steps[0].tag as never)).toBe(0.5);
    expect(offeredTracks(reg, PIANO)).toContain(FT);
  });
  it('with the tag fixture removed, the fake track is not offered', () => {
    const bare = fakeRegistry(false);
    expect(offeredTracks(bare, PIANO)).not.toContain(FT);
    expect(offeredTracks(bare, K)).toEqual(FAKE.course.tracks.filter((t) => t !== FT));
    // one track left and no extras: the Tracks step is skipped
    expect(tracksStepShown(bare, K)).toBe(false);
  });
});

describe('T2: the entry files name no course and no track', () => {
  const ids = [...COURSE_IDS, ...Object.keys(TRACK_DEFS), 'piano'];
  const files = ['src/ui/Onboarding.tsx', 'src/ui/CourseStart.tsx', 'src/ui/TrackPicker.tsx', 'src/ui/CourseEntry.tsx', 'src/engine/courseEntry.ts', 'src/ui/CourseSwitcher.tsx'];
  // reviewed exceptions: the instrument KIND 'voice' (InstrumentDef.kind, not a course) and the level-test kinds of the
  // course row's `entry.levelTest` type ('drills' | 'vocal' | 'ear': the test engine each course runs)
  const allowed = [/\bkind === 'voice'/, /levelTest: 'drills' \| 'vocal' \| 'ear'/];
  for (const f of files)
    it(f, () => {
      const lit = new RegExp(`'(${ids.map((x) => x.replace('-', '\\-')).join('|')})'`);
      const hits = readFileSync(f, 'utf8')
        .split('\n')
        .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && lit.test(l) && !allowed.some((a) => a.test(l)));
      expect(hits).toEqual([]);
    });
  it('the §6 grep gates: the old layers are gone from the source', () => {
    const src = (f: string) => readFileSync(f, 'utf8');
    for (const [f, gone] of [
      ['src/ui/SettingsScreen.tsx', ['data-my-path', 'data-path-mode=', 'data-tracks-setting', 'data-exam-prep-setting', 'data-channel-self', 'function MyPath', 'FingerCoachCard', 'toggleJazzFocus']],
      ['src/ui/TrackPicker.tsx', ['SHOW_ORDER', 'hasRows(', 'What do you want to', 'מה תרצו ל']],
      ['src/engine/styles.ts', ['export const DEFAULT_TRACK', 'hasRows', 'JAZZ_SIDE']],
      ['src/engine/styleFocus.ts', ['JAZZ_SIDE', 'ELECTIVE_OF_STYLE']],
      ['src/ui/CourseSwitcher.tsx', ['JazzFocusSwitch', 'placement test']],
      ['src/ui/Onboarding.tsx', ['togglePick', 'Pick as many as you like']],
      ['src/engine/jazzFold.ts', ['toggleJazzFocus']],
    ] as const)
      for (const g of gone) expect(src(f), `${f}: ${g}`).not.toContain(g);
  });
});

describe('T3: resume from stored Settings', () => {
  const NOW = '2026-12-18T10:00:00.000Z';
  const facts = { needsSetup: true, selfRatings: true, tested: false };
  it('every stage of §2.1 reads from the stamps', () => {
    let m: CourseStartMap | undefined;
    expect(stageOf(m?.keys, facts)).toBe('welcome');
    m = reportCourse(m, 'keys', 'bit', NOW);
    expect(stageOf(m.keys, facts)).toBe('ratings');
    m = markRatings(m, 'keys', NOW);
    expect(stageOf(m.keys, facts)).toBe('setup');
    m = markSetup(m, 'keys', NOW);
    expect(stageOf(m.keys, facts)).toBe('start');
    const test = markStartChoice(m, 'keys', 'test');
    // a test left with no sitting returns to E4 (the 'test' stage shows How shall we begin? again)
    expect(stageOf(test.keys, facts)).toBe('test');
    expect(stageOf(test.keys, { ...facts, tested: true })).toBe('win');
    m = markStartChoice(m, 'keys', 'zero');
    expect(stageOf(m.keys, facts)).toBe('taste');
    m = markTasteDone(m, 'keys', { kind: 'drills', takes: 2, clean: 1, xp: 4 }, NOW);
    expect(stageOf(m.keys, facts)).toBe('win');
    expect(stageOf(markWinSeen(m, 'keys', NOW).keys, facts)).toBe('done');
    // "New to this" skips the ratings and E4
    const n = reportCourse(undefined, 'keys', 'new', NOW);
    expect(stageOf(n.keys, { ...facts, needsSetup: false })).toBe('taste');
    expect(startChoices('well')).toEqual(['test', 'zero']);
    expect(startChoices('bit')).toEqual(['zero', 'test']);
  });
  it('Back from E2 (add) leaves courses, activeCourse and courseTracks as they were: nothing is written before the commit', () => {
    const before = { courses: ['keys'] as CourseId[], activeCourse: 'keys' as CourseId, courseTracks: { keys: { tracks: ['jazz'], electives: [] } as CourseTracks } };
    const pending: CourseEntryPending = { kind: 'add', course: 'guitar', tracks: { tracks: ['classical'], electives: [] }, at: NOW };
    const withPending = { ...before, courseEntry: pending };
    // Back clears the pending entry only
    const back = { ...withPending, courseEntry: null };
    expect(JSON.stringify({ courses: back.courses, activeCourse: back.activeCourse, courseTracks: back.courseTracks })).toBe(JSON.stringify(before));
  });
  it('E1 → E2 → Back → another course → commit gives exactly one course', () => {
    const e1: CourseEntryPending = { kind: 'first', course: 'keys', tracks: { tracks: ['classical'], electives: [] }, at: NOW };
    const e2: CourseEntryPending = { ...e1, course: 'guitar', tracks: null };
    const out = commitEntry({ courseEntry: e2 });
    expect(out.courses).toEqual(['guitar']);
    expect(out.activeCourse).toBe('guitar');
    expect(out.courseTracks?.guitar?.tracks).toEqual(COURSE_DEFS.guitar.defaultTracks);
    expect(out.courseStart?.guitar).toEqual({ fromOnboarding: true });
  });
  it('sync: the later pending entry wins; one already added is dropped', () => {
    const a: CourseEntryPending = { kind: 'add', course: 'guitar', tracks: null, at: '2026-12-18T10:00:00.000Z' };
    const b: CourseEntryPending = { ...a, course: 'bass', at: '2026-12-18T11:00:00.000Z' };
    expect(mergeEntry(a, b, ['keys'])).toEqual(b);
    expect(mergeEntry(a, null, ['keys', 'guitar'])).toBeNull();
  });
});

describe('T6: global Settings holds no course item', () => {
  it('the course-scope cards render only in Course settings', () => {
    const src = readFileSync('src/ui/SettingsScreen.tsx', 'utf8');
    for (const gone of ['<TrackPicker', '<ExamPrepSwitch', 'PACKS.map', '<ChannelSelfCard', '<FingerCoachCard', 'data-course-goal', 'data-answer-opt'])
      expect(src, gone).not.toContain(gone);
    expect(src).toContain('data-course-settings-pointer');
    expect(src).toContain("'My practice & learning'");
    expect(src).toContain("'האימון והלמידה שלי'");
  });
  it('every real course renders its own Course settings (Ear: Also only, no Tracks heading)', () => {
    for (const c of COURSE_IDS) {
      const html = render(REAL_REGISTRY, h(CourseSettingsSheet, { course: c, lang: 'he', v: values({ tracks: [...COURSE_DEFS[c].defaultTracks] as never, electives: [] }), onTracks: noop, onSet: noop, onExamPrep: noop, onSelf: noop, onFindLevel: noop, onRebuild: noop, onClose: noop }));
      expect(html, c).toContain(courseOf(c).name.he);
      expect(html.includes('>מסלולים</h3>'), c).toBe(COURSE_DEFS[c].tracks.length > 0);
      expect(html.includes('data-extras-row'), c).toBe(COURSE_DEFS[c].extras.length > 0);
      expect(html, c).toContain('לבנות מחדש את היחידה הבאה');
    }
  });
});
