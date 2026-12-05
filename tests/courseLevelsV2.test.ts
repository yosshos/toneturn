// 0.179 spec gap 5 (SPEC-PROGRESS-MODEL §2.10, §6.13–6.14): friends, Compare and the teacher read PM course levels.
// The profile upload sends `course_levels` v2 `{ l?, u?, a }`, never the Elo pp–ff names; the readers stay backward
// compatible (an old pp–ff row reads as "no level", never a crash and never a 0).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { courseLevelOf } from '../src/cloud/social';
import { v2CourseLevel } from '../src/engine/courseSocial';
import { courseLevelsPayload, type AreaLevel } from '../src/engine/progressModel';
import { courseLevelsOf, courseLevelsPayloadOf } from '../src/ui/courseProgress';
import { friendCourseView } from '../src/ui/Compare';

const area = (p: Partial<AreaLevel>): AreaLevel => ({ course: 'keys', area: 'technique', level: 3, top: 8, status: 'measured' as AreaLevel['status'], placed: null, provisional: false, bar: null, counted: true, basis: 'warm', lastUp: null, ...p });

describe('course_levels v2 on the profile upload', () => {
  it('the app sends the PM payload, not courseLevels(…ratings)', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toContain('courseLevelsPayloadOf(settings.courses');
    expect(app).not.toMatch(/courseLevels\(settings\.courses[^)]*ratingsOf/);
  });

  it('every course entry is an object with an area map; the shown level matches the learner’s own screens', () => {
    const progress = { drillItems: {}, vocal: undefined } as Parameters<typeof courseLevelsPayloadOf>[1];
    const courses = ['keys', 'guitar', 'bass', 'drums', 'voice', 'ear'] as const;
    const pay = courseLevelsPayloadOf([...courses], progress);
    const mine = courseLevelsOf([...courses], progress);
    for (const [c, rec] of Object.entries(pay)) {
      expect(typeof rec).toBe('object');
      expect(typeof rec.a).toBe('object');
      expect(courseLevelOf(pay, c)).toBe(mine[c] ?? null);
    }
    // a course with no level source (Ear interim, §3.6) is omitted, never sent as a level
    if (mine.ear === null) expect(courseLevelOf(pay, 'ear')).toBeNull();
  });

  it('a v2 record round-trips through every reader (Friends, Course friends, Compare)', () => {
    const pay = courseLevelsPayload([{ course: 'keys', level: 3, lastUp: '2026-12-01T10:00:00Z', areas: [area({}), area({ area: 'reading', level: null, placed: 2 })] }]);
    expect(pay.keys).toEqual({ l: 3, u: '2026-12-01', a: { technique: { l: 3 }, reading: { p: 2 } } });
    expect(courseLevelOf(pay, 'keys')).toBe(3);
    expect(v2CourseLevel(pay, 'keys')).toBe(3);
    expect(friendCourseView({ course_levels: pay }, 'keys')?.level).toBe(3);
  });

  it('an old pp–ff row reads as no level everywhere (backward compatible), never 0', () => {
    const old = { keys: 'mf', ear: 'ff' };
    expect(courseLevelOf(old, 'keys')).toBeNull();
    expect(v2CourseLevel(old, 'keys')).toBeNull();
    expect(friendCourseView({ course_levels: old }, 'keys')?.level ?? null).toBeNull();
  });

  it('the server migration exists, is not applied by the app, and accepts the v2 shape', () => {
    const sql = readFileSync('supabase/migrations/20270109000000_toneturn_course_levels_v2.sql', 'utf8');
    expect(sql).toContain('NOT APPLIED');
    expect(sql).toMatch(/pg_column_size\(course_levels\) <= 16384/);
    expect(sql).toContain("'ear', 'voice', 'keys', 'guitar', 'bass', 'drums'");
    expect(sql).toContain('exception when data_exception or check_violation');
  });
});
