// SPEC-COURSE-ENTRY §3.5 (owner 2026-12-18): ONE registry of settings. Every setting card in global Settings and in a
// course's Course settings has one id here and declares its scope: 'app' (one value serves every course) or 'course'
// (stored per course). Global Settings renders only 'app' cards; Course settings renders Tracks and Also (from the course
// row), then every 'course' id the course row's `settings` lists whose `shownWhen` holds, in this order, then Find my level
// and Rebuild the next unit. A new course or a new course setting is data: a row's `settings` entry, or an entry here plus
// its card. Only primitives and ids here (the registry folder's rule); `import type` from outside.
import type { PathMode } from '../workout2';
import { COURSE_DEFS, INSTRUMENT_DEFS, type CourseId, type CourseSettingId } from './index';

export interface SettingDef {
  readonly scope: 'app' | 'course';
  /** Shown only when the course row's list has at least `min` entries (Goal: 2 goals; Ways of answering: 1 mode). */
  readonly shownWhen?: { readonly list: 'goals' | 'answers'; readonly min: number };
}
/** Key order = the order the cards render in. */
export const SETTING_DEFS = {
  examPrep: { scope: 'course' },
  goal: { scope: 'course', shownWhen: { list: 'goals', min: 2 } },
  pathMode: { scope: 'course' },
  answers: { scope: 'course', shownWhen: { list: 'answers', min: 1 } },
  channelSelf: { scope: 'course' },
  fingerCoach: { scope: 'course' },
  language: { scope: 'app' },
  notes: { scope: 'app' },
  narrator: { scope: 'app' },
  display: { scope: 'app' },
  account: { scope: 'app' },
  privacy: { scope: 'app' },
  shareStats: { scope: 'app' },
  sound: { scope: 'app' },
  countIn: { scope: 'app' },
  devices: { scope: 'app' },
  latency: { scope: 'app' },
  practiceTime: { scope: 'app' },
  pace: { scope: 'app' },
  miniLessons: { scope: 'app' },
  aids: { scope: 'app' },
  timedScoring: { scope: 'app' },
  intake: { scope: 'app' },
} as const satisfies { readonly [id: string]: SettingDef };
export type SettingId = keyof typeof SETTING_DEFS;
export const SETTING_IDS = Object.keys(SETTING_DEFS) as SettingId[];
export const settingScope = (id: SettingId): 'app' | 'course' => SETTING_DEFS[id].scope;
export const APP_SETTINGS: readonly SettingId[] = SETTING_IDS.filter((id) => settingScope(id) === 'app');
export const COURSE_SETTINGS: readonly CourseSettingId[] = SETTING_IDS.filter((id): id is CourseSettingId => settingScope(id) === 'course');

/** The rows a Course settings screen reads (a course row slice; tests pass a fake one). */
export interface SettingsRow {
  readonly settings: readonly string[];
  readonly goals: readonly string[];
  readonly answers: readonly string[];
}
/** §3.5 rule 3: the course-scope cards a course shows, in SETTING_DEFS order. */
export function courseSettingCards(row: SettingsRow): CourseSettingId[] {
  return COURSE_SETTINGS.filter((id) => {
    if (!row.settings.includes(id)) return false;
    const w = (SETTING_DEFS[id] as SettingDef).shownWhen;
    return !w || row[w.list].length >= w.min;
  });
}

/** §3.4 a course's own values; unset = the course row's default. */
export interface CourseSet {
  goal?: string;
  pathMode?: PathMode;
  noSing?: boolean;
  noMic?: boolean;
}
export type CourseSetMap = Partial<Record<CourseId, CourseSet>>;
export interface CourseSetSettings {
  courseSet?: CourseSetMap;
}

/** The goal a course's learner picked (when the row offers it), else the row's first goal. Exam prep and Ear's jazz
 *  extra are applied on top by courses.courseGoal. */
export function storedGoal(s: CourseSetSettings, c: CourseId): string {
  const row = COURSE_DEFS[c];
  const g = s.courseSet?.[c]?.goal;
  return g && (row.goals as readonly string[]).includes(g) ? g : row.goals[0];
}
/** "New steps" of a course (Guide me by default). */
export const coursePathMode = (s: CourseSetSettings, c: CourseId): PathMode => s.courseSet?.[c]?.pathMode ?? 'guide';
/**
 * §4 item 8: a left-out answer mode of a course. A mode the row lists: the learner's value (default off). A mode it does not
 * list: the microphone is never left out; singing is left out on an instrument course (no sung content there) and never on
 * a sung course.
 */
export function leftOut(s: CourseSetSettings, c: CourseId, mode: 'sing' | 'mic', fallback = false): boolean {
  const row = COURSE_DEFS[c];
  if ((row.answers as readonly string[]).includes(mode)) return s.courseSet?.[c]?.[mode === 'sing' ? 'noSing' : 'noMic'] ?? fallback;
  if (mode === 'mic') return false;
  const inst = row.modes[0].instrument;
  return !!inst && INSTRUMENT_DEFS[inst].kind !== 'voice';
}
/** The learner's own "leave out" choice in a course (no row rule): what screens read to offer or hide a sing / mic
 *  button outside the path (the path reads leftOut). */
export const optedOut = (s: CourseSetSettings, c: CourseId, mode: 'sing' | 'mic'): boolean => !!s.courseSet?.[c]?.[mode === 'sing' ? 'noSing' : 'noMic'];
/** One course's value set (a patch for Settings.courseSet). */
export const withCourseSet = (s: CourseSetSettings, c: CourseId, p: Partial<CourseSet>): CourseSetMap => ({ ...(s.courseSet ?? {}), [c]: { ...(s.courseSet?.[c] ?? {}), ...p } });
