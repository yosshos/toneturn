// SPEC-JAZZ-FOLD (owner 2026-11-19): the Jazz course is folded into the other courses. Its ear and theory are the top
// levels of Ear & theory, its playing lives in the instrument / voice courses, and jazz content is gated by the 'jazz'
// pack per course. Pure: is the pack open in a course, which courses climbing opens, jazz focus toggling.

import { courseGoal, type CourseId } from './courses';
import { legacyJazzInstrument, type FocusSettings } from './styleFocus';
import { defaultPacks, type Pack } from './path';
import type { CourseSetSettings } from './registry/settings';
import type { TrackId } from './registry';
import type { Track } from './intake';
import type { Ratings } from './rating';

/** The settings this module reads (a Settings subset, so tests need no storage import). */
export interface JazzSettings extends CourseSetSettings {
  track?: Track;
  intake?: { plays?: string[] } | null | unknown;
  instrument?: string;
  midiInput?: boolean;
  jazzOpen?: CourseId[];
  examPrep?: boolean;
  /** SPEC-COURSE-ENTRY §3.4: the Ear course's extras are the path's packs (the old `pathPacks`); its jazz extra is jazz focus. */
  courseTracks?: Partial<Record<CourseId, { tracks?: readonly TrackId[]; extras?: readonly TrackId[] }>>;
  /** SPEC-STYLE-FOCUS: a chosen main style of jazz is an instrument course's jazz focus. */
  styleFocus?: Partial<Record<CourseId, { main: string }>>;
  /** The old instrument settings, read only by the migration (styleFocus.legacyJazzInstrument). */
  drills?: FocusSettings['drills'];
}

/**
 * SPEC-JAZZ-FOLD §3: the course level (courseSocial DYN) at which a beginner's jazz opens by itself — mf, rating 1100:
 * where the student track's path starts (path.ts START.student), i.e. what an intermediate player gets from day one,
 * and the top of the "developing" section, above which jazz harmony is the course's next material.
 */
export const JAZZ_OPEN_DYN = 'mf' as const;
// (A literal, not read from DYN at load: courseSocial sits in an import cycle; tests/jazzFold.test.ts checks they agree.)
export const JAZZ_OPEN_AT = 1100;

const playsOf = (s: JazzSettings): string[] => [
  ...(((s.intake as { plays?: string[] } | null | undefined)?.plays) ?? []),
  ...(s.midiInput ? ['keys'] : []),
  ...(s.instrument && !['voice', 'C', 'Bb', 'Eb', 'F'].includes(s.instrument) ? [s.instrument] : []),
];

/** The course whose extras are the path's packs (the row whose `settings` list exam prep: Ear). */
export const PACK_COURSE: CourseId = 'ear';
/** SPEC-COURSE-ENTRY §3.4: the stored packs — the Ear course's extras (undefined = never chosen). */
export const storedPacks = (s: Pick<JazzSettings, 'courseTracks'>): Pack[] | undefined => s.courseTracks?.[PACK_COURSE]?.extras as Pack[] | undefined;

/** §4 item 6: the background packs — the questionnaire formula with the course's goal (stored chips no longer feed it). */
export const backgroundPacks = (s: JazzSettings, c: CourseId = PACK_COURSE): Pack[] => defaultPacks(s.track ?? 'hobby', playsOf(s), courseGoal(c, false, false, s));

/**
 * Jazz focus (SPEC-JAZZ-FOLD §4, SPEC-COURSE-ENTRY §4 item 6): the Ear course's jazz extra; in another course a CHOSEN
 * main style of jazz (SPEC-STYLE-FOCUS §6). The default track order (nothing chosen) is not "focus".
 */
export const jazzFocusOn = (s: Pick<JazzSettings, 'courseTracks' | 'styleFocus'>, c: CourseId): boolean =>
  c === PACK_COURSE ? !!storedPacks(s)?.includes('jazz') : s.styleFocus?.[c]?.main === 'jazz';

/** Jazz focus on / off for one course: the Ear course's jazz extra, else the course's chosen main style. */
export function jazzFocusPatch(s: Pick<JazzSettings, 'courseTracks' | 'styleFocus'>, c: CourseId, on: boolean): Pick<JazzSettings, 'courseTracks'> | Pick<JazzSettings, 'styleFocus'> {
  if (c === PACK_COURSE) {
    const r = s.courseTracks?.[c] ?? { tracks: [] };
    const ex = (r.extras ?? []).filter((t) => t !== 'jazz');
    return { courseTracks: { ...(s.courseTracks ?? {}), [c]: { ...r, extras: on ? [...ex, 'jazz'] : ex } } };
  }
  const f = { ...(s.styleFocus ?? {}) };
  if (on) f[c] = { ...(f[c] ?? {}), main: 'jazz' };
  else if (f[c]?.main === 'jazz') delete f[c];
  return { styleFocus: f };
}

/**
 * SPEC-STYLE-FOCUS §2, §8.1 (owner 2026-11-22, "I don't believe in locking"): the jazz pack is no longer a lock. What
 * used to open it — the background, climbing to mf, an explicit instrument choice, jazz focus — now only says where a
 * player STARTS in jazz harmony. Why a course starts jazz at the intermediate level (null = from the first steps).
 */
export function jazzStartWhy(s: JazzSettings, c: CourseId): 'background' | 'focus' | 'climbed' | 'instrument' | null {
  if (jazzFocusOn(s, c)) return 'focus';
  if (backgroundPacks(s, c).includes('jazz')) return 'background';
  if (s.jazzOpen?.includes(c)) return 'climbed';
  if (legacyJazzInstrument({ drills: s.drills }, c)) return 'instrument';
  return null;
}
/** The rating a course's jazz harmony starts at: the intermediate start (mf) when the above says so, else none (the beginning). */
export const jazzStartLevel = (s: JazzSettings, c: CourseId): number | undefined => (jazzStartWhy(s, c) ? JAZZ_OPEN_AT : undefined);

/** Every course has jazz from day one (SPEC-STYLE-FOCUS §2): difficulty is set by the level, not by a lock. */
export const jazzOpenIn = (_s: JazzSettings, _c: CourseId): boolean => true;

/** The packs a course's path uses: the Ear course's extras (else the background packs), always with 'jazz' (no lock). */
export function coursePacks(s: JazzSettings, c: CourseId): Pack[] {
  return [...(storedPacks(s) ?? backgroundPacks(s, c)).filter((p) => p !== 'jazz'), 'jazz'];
}

/** @deprecated legacy: the old global jazz-focus list; its last caller (Settings › My path) leaves with SPEC-COURSE-ENTRY §6. */
export function toggleJazzFocus(s: { jazzFocus?: CourseId[] }, c: CourseId, on: boolean): CourseId[] {
  const cur = s.jazzFocus ?? [];
  return on ? Array.from(new Set([...cur, c])) : cur.filter((x) => x !== c);
}

/** Climbing no longer opens anything (nothing is closed); kept so old callers compile. */
export function coursesToOpen(_s: JazzSettings & { courses?: CourseId[] }, _ratings: Ratings): CourseId[] {
  return [];
}

