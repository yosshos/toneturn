// The `TunesTrack` config (SPEC-STANDARDS-LIBRARY v1.6 §14.2): one tunes repertoire of one course and track, data only, read
// from the course registry (registry/index.ts `tunes`). The Role cards, the tune chip and the Repertoire rank (roles.ts,
// rank.ts) take a TunesTrack and never name an instrument, a course or a Role (test S-R7). Pure.

import { COURSE_DEFS, COURSE_IDS, type CourseId, type TunesRoleDef, type TunesTrackDef } from '../registry';
import { firstLevelOf, scopeTableOf, subAreasOf, type SubId } from '../subAreas';
import type { TrackId } from '../styles';

export type { TunesRoleDef } from '../registry';
export type RoleId = string;

export interface TunesTrack extends TunesTrackDef {
  course: CourseId;
}

/** Every tunes repertoire in the registry, in course order. */
export function tunesTracks(): TunesTrack[] {
  return COURSE_IDS.flatMap((course) => (COURSE_DEFS[course].tunes as readonly TunesTrackDef[]).map((d) => ({ ...d, course })));
}

/** The course's tunes repertoire in a track (null: none). */
export function tunesTrackOf(course: CourseId, track: string): TunesTrack | null {
  return tunesTracks().find((t) => t.course === course && t.track === track) ?? null;
}

export const roleDefOf = (tt: Pick<TunesTrack, 'roles'>, role: RoleId): TunesRoleDef | undefined => tt.roles.find((r) => r.id === role);

/**
 * §13.3 the first level at which a Role is open (required): the first gating level of its area in the track, read from the
 * course's scope table (the lowest first level among the area's sub-areas in that track). A course without a scope table
 * (no tracks) opens every Role at Level 0.
 */
export function roleOpensAt(tt: Pick<TunesTrack, 'course' | 'track'>, role: Pick<TunesRoleDef, 'area'>): number {
  if (!scopeTableOf(tt.course)) return 0;
  const firsts = subAreasOf(tt.course).filter((s) => s.area === role.area)
    .map((s) => firstLevelOf(s.id as SubId, tt.track as TrackId))
    .filter((x): x is number => x !== null);
  return firsts.length ? Math.min(...firsts) : 0;
}

/** §13.3 the Roles required at the learner's level in the track (a Role not yet open is never required, never missing). */
export function openRoles(tt: TunesTrack, level: number | null): RoleId[] {
  const lv = level ?? 0;
  return tt.roles.filter((r) => roleOpensAt(tt, r) <= lv).map((r) => r.id);
}
