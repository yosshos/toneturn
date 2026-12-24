// SPEC-COURSE-ENTRY v0.2 (owner 2026-12-18): ONE course-entry flow for the first entry, adding a course and changing a
// course's tracks. Pure. Every step reads the registry, passed in as a parameter (the test seam, §8 T1: a fake course and
// a fake track run through the same code); the real registry is the default. Nothing here names a course or a track.
//
//   pending:   course (E1) → where (E3) → tracks (E2)                      [Settings.courseEntry]
//   committed: ratings → setup → start (E4) → taste | test → win → done   [Settings.courseStart[c]]

import { courseOf, type CourseDef } from './courses';
import { visibleCourses } from '../partner';
import { COURSE_DEFS, COURSE_IDS, INSTRUMENT_DEFS, TRACK_DEFS, type CourseId, type CourseSettingId, type InstrumentId, type TrackDef } from './registry';
import { STYLE_COURSES, TRACK_OF_FAMILY, TRACK_OF_LEVEL, TRACK_OF_STYLE, trackOfTag, type StyleId } from './styles';
import { normTracks, type CourseTracks, type CourseTracksMap } from './trackRecord';
import type { CourseStartMap, CourseStartState, SelfReport } from './courseStart';

/** One course row as the entry flow reads it (registry `COURSE_DEFS` + the main mode's instrument). */
export interface EntryCourseRow {
  readonly tracks: readonly string[];
  readonly pick: 'many' | 'one';
  readonly extras: readonly string[];
  readonly defaultTracks: readonly string[];
  readonly settings: readonly CourseSettingId[];
  readonly answers: readonly ('sing' | 'mic')[];
  readonly entry: { readonly verb: 'play' | 'sing' | 'know'; readonly selfRatings: boolean; readonly levelTest: 'drills' | 'vocal' | 'ear' };
  readonly instrument: string | null;
}
/** The registry the flow and its screens read (§8 T1: tests pass a copy with a fake course and a fake track). */
export interface EntryRegistry {
  readonly courses: readonly string[];
  readonly row: (c: string) => EntryCourseRow;
  readonly track: (t: string) => TrackDef | undefined;
  /** The tracks some step, piece or standard carries the tag of (TR §6 content tags). */
  readonly tagged: ReadonlySet<string>;
  /** A style has content in a course (STYLE_COURSES). */
  readonly styleIn: (style: string, course: string) => boolean;
  /** The course's name, glyph and card note (COURSE_DISPLAY for a real course). */
  readonly display: (c: string) => Pick<CourseDef, 'id' | 'name' | 'short' | 'color' | 'glyph' | 'note'>;
  /** The course is offered in this build (the partner's list for a real course). */
  readonly visible: (c: string) => boolean;
}

const TAGGED: ReadonlySet<string> = new Set(
  [...Object.values(TRACK_OF_FAMILY), ...Object.values(TRACK_OF_LEVEL), ...Object.values(TRACK_OF_STYLE)].map((t) => (t ? trackOfTag(t) : null)).filter((t): t is NonNullable<typeof t> => !!t),
);
export const REAL_REGISTRY: EntryRegistry = {
  courses: COURSE_IDS,
  row: (c) => {
    const r = COURSE_DEFS[c as CourseId];
    return { tracks: r.tracks, pick: r.pick, extras: r.extras, defaultTracks: r.defaultTracks, settings: r.settings, answers: r.answers, entry: r.entry, instrument: r.modes[0].instrument };
  },
  track: (t) => (TRACK_DEFS as Record<string, TrackDef>)[t],
  tagged: TAGGED,
  styleIn: (style, course) => !!(STYLE_COURSES as Partial<Record<string, readonly string[]>>)[style as StyleId]?.includes(course),
  display: (c) => courseOf(c as CourseId),
  visible: (c) => visibleCourses().some((x) => x.id === c),
};

/** §3: a track is offered only when it has content — a content tag, or one of its styles has content in the course. Derived,
 *  never stored: a half-added track is never an empty path. */
export function trackOffered(reg: EntryRegistry, course: string, t: string): boolean {
  const d = reg.track(t);
  if (!d) return false;
  return reg.tagged.has(t) || d.styles.some((s) => reg.styleIn(s, course));
}
/** The course's tracks on offer, in the one display order (the track rows' key order). */
export function offeredTracks(reg: EntryRegistry, course: string): string[] {
  return reg.row(course).tracks.filter((t) => trackOffered(reg, course, t));
}
/** The course's extras (the "Also" row): every listed extra. */
export const offeredExtras = (reg: EntryRegistry, course: string): string[] => [...reg.row(course).extras].filter((t) => !!reg.track(t));

/** §3.2: the Tracks step is skipped when the course offers at most one track and no extras (drums today). */
export const tracksStepShown = (reg: EntryRegistry, course: string): boolean => offeredTracks(reg, course).length > 1 || offeredExtras(reg, course).length > 0;

export type EntryKind = 'first' | 'add';
/** §2.1 the one pending entry before a course is committed. */
export interface CourseEntryPending {
  kind: EntryKind;
  course: CourseId | null;
  tracks: CourseTracks | null;
  /** "Where are you?", asked before the tracks (owner 2026-12-24, D2): "New to this" gets no preselected track. */
  report?: SelfReport;
  at: string;
}
/** §7 item 17: a pending entry older than this is dropped (as the questionnaire draft, intakeDraft.ts). */
export const ENTRY_EXPIRY_DAYS = 7;
export const entryExpired = (e: CourseEntryPending | null | undefined, now: Date): boolean => !!e && now.getTime() - Date.parse(e.at) > ENTRY_EXPIRY_DAYS * 86400000;

export type EntryStep = 'taste' | 'course' | 'tracks' | 'where' | 'setup' | 'start';
/**
 * The steps of the entry for a course, in order (the progress dots: one each, the ratings share the "where" dot). The
 * first entry has the taste and the course step; adding a course starts at Tracks. Tracks is skipped when there is
 * nothing to pick; the check when the course has no input and no sound check; the start step for "New to this".
 */
export function entrySteps(reg: EntryRegistry, course: string | null, kind: EntryKind, report?: SelfReport): EntryStep[] {
  const out: EntryStep[] = kind === 'first' ? ['taste', 'course'] : [];
  out.push('where');
  if (!course || tracksStepShown(reg, course)) out.push('tracks');
  out.push('setup');
  if (report !== 'new') out.push('start');
  return out;
}

/** Where a committed course's entry stands (derived from the stamps, never stored as a name; §2.1). */
export type Stage = 'welcome' | 'ratings' | 'setup' | 'start' | 'taste' | 'test' | 'win' | 'done';
export interface StageFacts {
  /** The course still has its instrument to check (courseStart.setupNeeded). */
  needsSetup: boolean;
  /** The course row asks the 1-5 self-ratings (`entry.selfRatings`). */
  selfRatings?: boolean;
  /** The course's level test has a result (courseStart.levelTested). */
  tested?: boolean;
}
export function stageOf(cs: CourseStartState | undefined, f: StageFacts | boolean): Stage {
  const x: StageFacts = typeof f === 'boolean' ? { needsSetup: f } : f;
  if (!cs) return 'welcome';
  if (cs.legacy) return 'done';
  if (!cs.report) return 'welcome';
  const begun = !!(cs.tasteAt || cs.tasteDoneAt || cs.winSeenAt);
  if (x.selfRatings && cs.report !== 'new' && !cs.ratingsAt && !cs.setupAt && !begun) return 'ratings';
  if (!cs.tasteDoneAt && !cs.winSeenAt && x.needsSetup && !cs.setupAt) return 'setup';
  // E4 (§5): "New to this" goes straight to the taste; a course begun before E4 existed keeps its old stage
  const choice = cs.startChoice ?? (cs.report === 'new' || begun ? 'zero' : undefined);
  if (!choice) return 'start';
  if (choice === 'test') return x.tested || cs.winSeenAt ? (cs.winSeenAt ? 'done' : 'win') : 'test';
  if (!cs.tasteDoneAt) return 'taste';
  if (!cs.winSeenAt) return 'win';
  return 'done';
}

/** The order of E4's two rows: "I play well" lists the level test first, the rest start from the beginning first (D9). */
export const startChoices = (report: SelfReport | undefined): ('test' | 'zero')[] => (report === 'well' ? ['test', 'zero'] : ['zero', 'test']);

/** The instrument a course's technique follows (its main mode's stored instrument; null: none). */
export function instrumentOfCourse(reg: EntryRegistry, course: string): string | null {
  const inst = reg.row(course).instrument;
  if (!inst) return null;
  const d = (INSTRUMENT_DEFS as Record<string, { storedAs: string | null; kind: string } | undefined>)[inst as InstrumentId];
  // the drills' instrument: a stored instrument that has Drill items (the voice has none)
  return d?.storedAs ?? null;
}

/** The settings a commit writes (a Settings slice; the caller merges the course switch itself). */
export interface EntrySettings {
  courses?: CourseId[];
  activeCourse?: CourseId;
  courseTracks?: CourseTracksMap;
  courseStart?: CourseStartMap;
  courseEntry?: CourseEntryPending | null;
}
/**
 * §2.1 commit: Continue on Tracks (or on Where when Tracks is skipped). In one write: the course joins `courses` (the
 * first entry: the only one), becomes active, gets its tracks (the pending pick, else the row's defaults) and its start
 * stamp; the pending entry is cleared. Nothing outside `courseEntry` changed before this.
 */
export function commitEntry(s: EntrySettings, reg: EntryRegistry = REAL_REGISTRY): EntrySettings {
  const e = s.courseEntry;
  if (!e?.course) return {};
  const c = e.course;
  const row = reg.row(c);
  const tracks = row.tracks.length || row.extras.length ? normTrackRecord(reg, c, e.tracks) : null;
  const mine = e.kind === 'first' ? [c] : [...new Set([...(s.courses ?? []), c])];
  return {
    courses: mine,
    activeCourse: c,
    ...(tracks ? { courseTracks: { ...(s.courseTracks ?? {}), [c]: tracks } } : {}),
    courseStart: { ...(s.courseStart ?? {}), [c]: { ...(s.courseStart?.[c] ?? {}), ...(e.kind === 'first' ? { fromOnboarding: true } : {}) } },
    courseEntry: null,
  };
}

/** A pending or stored pick made valid for the course: its offered tracks only (one on a pick-one course), the row's
 *  defaults when none, its extras only. Through the real `normTracks` for a real course. */
export function normTrackRecord(reg: EntryRegistry, course: string, r: Partial<CourseTracks> | null | undefined): CourseTracks {
  if (reg === REAL_REGISTRY) return normTracks(r, course as CourseId);
  const row = reg.row(course);
  const own = offeredTracks(reg, course);
  let tracks: string[] = [...new Set((r?.tracks ?? []).filter((t) => own.includes(t)))];
  if (row.pick === 'one') tracks = tracks.slice(0, 1);
  if (!tracks.length) tracks = row.defaultTracks.filter((t) => own.includes(t)) as typeof tracks;
  const extras = [...new Set((r?.extras ?? []).filter((t) => row.extras.includes(t)))];
  return { tracks: tracks as CourseTracks['tracks'], ...(extras.length ? { extras: extras as CourseTracks['tracks'] } : {}), electives: r?.electives ?? [] };
}

/** The pending entry's tracks, else the row's defaults (E2's chips when it opens). D2 (owner 2026-12-24): someone new to the course
 *  picks the track himself — nothing is preselected for him; a player who plays gets the row's default. */
export function pendingTracks(reg: EntryRegistry, e: CourseEntryPending | null | undefined): CourseTracks | null {
  if (!e?.course) return null;
  const r = normTrackRecord(reg, e.course, e.tracks);
  return e.report === 'new' && !e.tracks?.tracks.length ? { ...r, tracks: [] } : r;
}

/** §2.5 sync: the later pending entry wins; one already committed on this device is dropped. */
export function mergeEntry(mine: CourseEntryPending | null | undefined, theirs: CourseEntryPending | null | undefined, courses: readonly string[] | undefined): CourseEntryPending | null {
  const later = !mine ? theirs : !theirs ? mine : mine.at >= theirs.at ? mine : theirs;
  if (!later) return null;
  return later.kind === 'add' && later.course && courses?.includes(later.course) ? null : later;
}

/** §2.5 sync: a course's start stamps only move forward — field by field, a set stamp wins over an unset one. */
export function mergeCourseStart(a: CourseStartMap | undefined, b: CourseStartMap | undefined): CourseStartMap | undefined {
  if (!a) return b;
  if (!b) return a;
  const out: CourseStartMap = {};
  for (const c of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<CourseId>) {
    const x = a[c];
    const y = b[c];
    if (!x || !y) {
      out[c] = x ?? y;
      continue;
    }
    const m: Record<string, unknown> = { ...y };
    for (const [k, v] of Object.entries(x)) {
      const w = (y as Record<string, unknown>)[k];
      if (w === undefined || w === null) m[k] = v;
      else if (typeof v === 'string' && typeof w === 'string' && /^\d{4}-/.test(v) && /^\d{4}-/.test(w)) m[k] = v > w ? v : w;
    }
    out[c] = m as CourseStartState;
  }
  return out;
}
