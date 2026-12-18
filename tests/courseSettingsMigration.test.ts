// SPEC-COURSE-ENTRY v0.2 §3.4, §8 T4/T5/T6/T8 (migration part): the old global goal, path mode, left-out modes, packs and
// jazz-focus list become each course's own values once, keeping today's effective behaviour; the cloud merge joins the
// course-entry records without going back.
import { describe, expect, it } from 'vitest';
import { buildPath } from '../src/engine/path';
import { coursePacks, jazzFocusOn, jazzStartWhy } from '../src/engine/jazzFold';
import { courseGoal } from '../src/engine/courses';
import { coursePathMode, leftOut } from '../src/engine/registry/settings';
import { DEFAULT_SETTINGS, emptyProgress, mergeCloudSettings, migrateCourseSettings, migrateSettings, PROGRESS_EPOCH, type Settings } from '../src/storage/progress';
import { pathInputFrom } from '../src/ui/Path';

const NOW = new Date('2026-12-18T10:00:00Z');
const legacy = (p: Record<string, unknown>): Settings => ({ ...DEFAULT_SETTINGS, courses: ['ear', 'keys', 'voice', 'guitar', 'drums'], activeCourse: 'keys', ...p }) as unknown as Settings;
const LEGACY_KEYS = ['goal', 'pathMode', 'noSing', 'noMic', 'pathPacks', 'jazzFocus'];
const noLegacy = (m: Settings) => LEGACY_KEYS.filter((k) => k in (m as object));
const ids = (s: Settings) => buildPath(pathInputFrom(s, emptyProgress(), NOW)).units.flatMap((u) => u.steps.map((x) => x.step.id));

describe('§3.4 the global fields move into each course, once', () => {
  it('a new learner is untouched (nothing to migrate)', () => {
    const s = { ...DEFAULT_SETTINGS, courses: ['keys'], activeCourse: 'keys' } as Settings;
    expect(migrateCourseSettings(s)).toBe(s);
    const m = migrateSettings(s);
    expect(m.courseSet).toBeUndefined();
    expect(noLegacy(m)).toEqual([]);
  });

  it('goal: exam → Ear exam prep; jazz / maqam / producer → that Ear extra; sing → voice; another → each course that lists it', () => {
    const exam = migrateSettings(legacy({ goal: 'exam' }));
    expect(exam.examPrep).toBe(true);
    expect(courseGoal('ear', !!exam.examPrep, jazzFocusOn(exam, 'ear'), exam)).toBe('exam');
    // an explicit exam prep "off" stays off (the goal had no effect then either)
    expect(migrateCourseSettings(legacy({ goal: 'exam', examPrep: false })).examPrep).toBe(false);
    const jazz = migrateSettings(legacy({ goal: 'jazz' }));
    expect(jazz.courseTracks?.ear?.extras).toContain('jazz');
    expect(jazzFocusOn(jazz, 'ear')).toBe(true);
    expect(courseGoal('ear', false, jazzFocusOn(jazz, 'ear'), jazz)).toBe('jazz');
    expect(migrateSettings(legacy({ goal: 'maqam' })).courseTracks?.ear?.extras).toContain('maqam');
    expect(migrateSettings(legacy({ goal: 'producer' })).courseTracks?.ear?.extras).toContain('production');
    // sing is the voice course's first goal: nothing to write
    expect(migrateSettings(legacy({ goal: 'sing' })).courseSet?.voice?.goal).toBeUndefined();
    const read = migrateSettings(legacy({ goal: 'read' }));
    for (const c of ['ear', 'keys', 'voice', 'guitar'] as const) expect(courseGoal(c, false, false, read), c).toBe('read');
    // drums does not list 'read': its first goal
    expect(courseGoal('drums', false, false, read)).toBe('general');
    expect(read.courseSet?.drums?.goal).toBeUndefined();
    for (const m of [exam, jazz, read]) expect(noLegacy(m)).toEqual([]);
  });

  it('pathMode → each of my courses; noSing / noMic → each of my courses whose row lists the mode', () => {
    const m = migrateSettings(legacy({ pathMode: 'choose', noSing: true, noMic: true }));
    for (const c of ['ear', 'keys', 'voice', 'guitar', 'drums'] as const) expect(coursePathMode(m, c), c).toBe('choose');
    expect(coursePathMode(m, 'bass')).toBe('guide'); // not my course
    expect(m.courseSet?.ear).toMatchObject({ noSing: true, noMic: true });
    expect(m.courseSet?.keys?.noMic).toBe(true);
    expect(m.courseSet?.keys?.noSing).toBeUndefined(); // the piano row does not list singing
    expect(m.courseSet?.guitar?.noMic).toBeUndefined(); // nor does the guitar row the microphone
    expect(leftOut(m, 'ear', 'sing')).toBe(true);
    expect(leftOut(m, 'keys', 'mic')).toBe(true);
    expect(leftOut(m, 'voice', 'sing')).toBe(false); // singing is the voice course itself
  });

  it('pathPacks → the Ear extras (the jazz pack, never a lock, is not carried); the path packs stay', () => {
    const m = migrateSettings(legacy({ pathPacks: ['maqam', 'jazz', 'post-tonal'] }));
    expect(m.courseTracks?.ear?.extras).toEqual(['maqam', 'post-tonal']);
    expect(jazzFocusOn(m, 'ear')).toBe(false);
    for (const c of ['ear', 'keys'] as const) expect([...coursePacks(m, c)].sort(), c).toEqual(['jazz', 'maqam', 'post-tonal']);
    // an empty choice stays empty (not the background defaults)
    const none = migrateSettings(legacy({ pathPacks: [], track: 'pro' }));
    expect(none.courseTracks?.ear?.extras).toEqual([]);
    expect(coursePacks(none, 'keys')).toEqual(['jazz']);
  });

  it('a goal that adds an extra keeps the old background packs (the extras start from them)', () => {
    const before = legacy({ track: 'pro', goal: 'maqam' });
    const m = migrateSettings(before);
    expect([...coursePacks(m, 'keys')].sort()).toEqual(['jazz', 'maqam', 'post-tonal']);
  });

  it('the jazz-focus list: Ear → its jazz extra; an instrument course → jazz as its chosen main style, first among its tracks', () => {
    const m = migrateSettings(legacy({ jazzFocus: ['ear', 'keys'], courseTracks: { keys: { tracks: ['classical', 'jazz'], electives: [] } } }));
    expect(jazzFocusOn(m, 'ear')).toBe(true);
    expect(jazzFocusOn(m, 'keys')).toBe(true);
    expect(jazzStartWhy(m, 'keys')).toBe('focus');
    expect(m.courseTracks?.keys?.tracks).toEqual(['jazz', 'classical']);
    // a chosen main style is never overwritten (as before: a stored focus won over the list)
    const kept = migrateSettings(legacy({ jazzFocus: ['keys'], styleFocus: { keys: { main: 'classical', also: [] } } }));
    expect(jazzFocusOn(kept, 'keys')).toBe(false);
    // the Ear's old style focus of jazz is its jazz extra now
    const earStyle = migrateSettings(legacy({ styleFocus: { ear: { main: 'jazz', also: [] } } }));
    expect(jazzFocusOn(earStyle, 'ear')).toBe(true);
    expect(earStyle.styleFocus?.ear).toBeUndefined();
  });

  it('idempotent, and a value a course already holds is never overwritten', () => {
    const m = migrateSettings(legacy({ goal: 'read', pathMode: 'choose', noMic: true, pathPacks: ['maqam'], jazzFocus: ['ear'] }));
    expect(migrateSettings(m)).toEqual(m);
    expect(migrateCourseSettings(m)).toBe(m);
    const own = migrateSettings(legacy({ goal: 'read', courseSet: { keys: { goal: 'general', pathMode: 'guide' } }, pathMode: 'choose' }));
    expect(own.courseSet?.keys).toEqual({ goal: 'general', pathMode: 'guide' });
  });

  it('T6 delta 0: a learner with the defaults stored globally gets the same path per course as a new learner', () => {
    for (const c of ['ear', 'keys', 'guitar', 'voice', 'drums'] as const) {
      const fresh = { ...DEFAULT_SETTINGS, courses: [c], activeCourse: c } as Settings;
      const old = migrateSettings({ ...fresh, goal: 'general', pathMode: 'guide', noSing: false, noMic: false } as unknown as Settings);
      expect(ids(old), c).toEqual(ids(migrateSettings(fresh)));
      expect(ids(old).length, c).toBeGreaterThan(0);
    }
  });
});

describe('§2.5 the cloud merge', () => {
  const at = (d: string) => `2026-12-${d}T10:00:00.000Z`;
  const local = (): Settings => ({ ...DEFAULT_SETTINGS, courses: ['keys'], activeCourse: 'keys', courseStart: { keys: { welcomeAt: at('10') } } }) as unknown as Settings;
  it('a course start moves forward only (a stale copy never erases a stamp); course values join field by field', () => {
    const remote = { courseStart: { keys: { setupAt: at('11') } }, courseSet: { keys: { pathMode: 'choose' } } } as unknown as Partial<Settings>;
    const m = mergeCloudSettings({ ...local(), courseSet: { keys: { goal: 'read' } } } as Settings, remote, undefined, PROGRESS_EPOCH);
    expect(m.courseStart?.keys).toMatchObject({ welcomeAt: at('10'), setupAt: at('11') });
    expect(m.courseSet?.keys).toEqual({ goal: 'read', pathMode: 'choose' });
  });
  it('the pending entry goes by time; an expired one, or one whose course is already added, is dropped', () => {
    const fresh = { kind: 'add', course: 'guitar', tracks: null, at: new Date(Date.now() - 3600_000).toISOString() };
    const older = { ...fresh, course: 'bass', at: new Date(Date.now() - 7200_000).toISOString() };
    const m = mergeCloudSettings({ ...local(), courseEntry: older } as unknown as Settings, { courseEntry: fresh } as unknown as Partial<Settings>, undefined, PROGRESS_EPOCH);
    expect(m.courseEntry?.course).toBe('guitar');
    const added = mergeCloudSettings(local(), { courseEntry: { ...fresh, course: 'keys' } } as unknown as Partial<Settings>, undefined, PROGRESS_EPOCH);
    expect(added.courseEntry).toBeNull();
    const old = { ...fresh, at: '2026-11-01T10:00:00.000Z' };
    expect(mergeCloudSettings(local(), { courseEntry: old } as unknown as Partial<Settings>, undefined, PROGRESS_EPOCH).courseEntry).toBeNull();
  });
  it('an old device pushing the global fields lands them per course and never overwrites a course value', () => {
    const m = mergeCloudSettings({ ...local(), courseSet: { keys: { noMic: false } } } as Settings, { goal: 'read', noMic: true } as unknown as Partial<Settings>, undefined, PROGRESS_EPOCH);
    expect(noLegacy(m)).toEqual([]);
    expect(courseGoal('keys', false, false, m)).toBe('read');
    expect(m.courseSet?.keys?.noMic).toBe(false);
  });
});
