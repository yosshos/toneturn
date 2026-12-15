// SPEC-TRACKS v0.2 §3 (owner 2026-12-15), task T2, and SPEC-MULTI-TRACK v0.2 §0, §4.1 (MT1): a level per track over one
// shared core. Pure; THE one engine call every surface reads ("Piano: Classical 5 · Jazz 3", "held by: Scales"): per
// person (every track, in the learner's order: main first), per item (`itemLevel`: the item's track, or the S level for
// an S item) and per area (`areaByTrack`: the area's row in each track; an S area once).
//
//   • A track's level is the course level over that track's area rows (progressView ranks each row on the track's own
//     exercises and records: tracks.ts itemInTrack; an area of another track's O sub-areas only is not counted). The pass
//     rules are the frozen ones (passByAverage, the D1 key gate, the round); nothing here changes them.
//   • The S level (`sharedLevel`): the level of the shared core — the lowest counted row among the areas made only of S
//     sub-areas (SUB_SCOPE: Technique, Touch). It is the same in every track (an S area ranks the same items in each).
//   • The S cap (§3 "the S level caps both tracks"): a track's level never rises above the S level. It holds back a rise
//     only: a level already shown never drops (§4, memory never-lose-progress), so the stored course high-water stands.
//     `heldBy`: the S sub-area that holds the cap — in the capping area, the gating S sub-area with the lowest level.
//   • Every track reads its own stored high-waters (MT1, trackStore.ts axisForTrack): its shown level never drops. A
//     track with none yet (added later) starts from its records (SPEC-MULTI-TRACK §3.3).
//   • N tracks, every course: a course without tracks is one entry with no S line (`shared.level` null), so a surface
//     draws a list of 1, 2 or 3 entries the same way. No course literal: the tracks come from the registry (styles.ts
//     TRACK_COURSES) and the learner's record (tracksOf).

import type { CourseId } from './courses';
import { majorityLevel, topOf } from './progressModel';
import { courseView, type AreaRow, type ProgressSources } from './progressView';
import { firstLevelOf, SUB_AREAS, SUB_SCOPE, type PianoSubId } from './subAreas';
import type { TrackId } from './styles';
import { hasTracks, itemTrack } from './tracks';
import { axisForTrack } from './trackStore';

/** The areas whose every sub-area is S (§2): their row is the same in every track. */
export const sharedAreas = (): string[] => {
  const areas = [...new Set(SUB_AREAS.map((s) => s.area))];
  return areas.filter((a) => SUB_AREAS.filter((s) => s.area === a).every((s) => SUB_SCOPE[s.id].kind === 'S'));
};

export interface SharedLevel {
  /** The S level (null: no level in the shared core yet). */
  level: number | null;
  /** The S area that sets it (its lowest counted row). */
  area: string | null;
  /** The S sub-area that holds it: the capping area's gating sub-area with the lowest sub-area level. */
  heldBy: PianoSubId | null;
}

/** §3 the S level from a track's rows (any track: the S rows are the same in each). */
export function sharedLevel(rows: readonly AreaRow[]): SharedLevel {
  const s = new Set(sharedAreas());
  const cand = rows.filter((r) => s.has(r.area) && r.counted && r.status !== 'not-measured');
  if (!cand.length) return { level: null, area: null, heldBy: null };
  const lv = (r: AreaRow) => r.level ?? -1;
  const low = cand.reduce((a, b) => (lv(b) < lv(a) ? b : a));
  const next = lv(low) + 1;
  const subs = Object.entries(low.subs ?? {}) as [PianoSubId, number | null][];
  const gating = subs.filter(([sub]) => {
    const f = firstLevelOf(sub);
    return f !== null && f <= next;
  });
  const held = gating.length ? gating.reduce((a, b) => ((b[1] ?? -1) < (a[1] ?? -1) ? b : a))[0] : null;
  return { level: low.level, area: low.area, heldBy: held };
}

export interface TrackLevel {
  track: TrackId;
  /** The level shown for the track (the S cap applied to a rise; never below a stored high-water). */
  level: number | null;
  /** The track's own course level before the cap (the majority over its counted rows, or its stored high-water). */
  uncapped: number | null;
  /** The S sub-area holding the track below its uncapped level (null: not held). */
  heldBy: PianoSubId | null;
  areas: AreaRow[];
}
export interface TrackLevelsView {
  course: CourseId;
  shared: SharedLevel;
  /** In the learner's order: the main track first, then the secondary tracks in pick order (§2.0 rule 1). */
  tracks: TrackLevel[];
}

/** The S cap on a course level: a rise above the S level is held at it; a level already shown (`floor`) never drops. */
export const capByShared = (level: number | null, shared: number | null, floor: number | null = null): number | null => {
  if (level === null) return null;
  const cap = Math.max(shared ?? -1, floor ?? -1);
  const out = Math.min(level, cap);
  return out < 0 ? (floor ?? null) : out;
};

/** §3: both track levels of a course (one entry for a one-track learner), the S level and what holds each track. */
export function trackLevels(course: CourseId, src: ProgressSources, tracks: readonly TrackId[]): TrackLevelsView {
  if (!hasTracks(course) || !tracks.length) {
    const v = courseView(course, src);
    return { course, shared: { level: null, area: null, heldBy: null }, tracks: v.level.level === null && !tracks.length ? [] : [{ track: tracks[0] ?? 'jazz', level: v.level.level, uncapped: v.level.level, heldBy: null, areas: v.areas }] };
  }
  const views = [...new Set(tracks)].map((t) => {
    const v = courseView(course, { ...src, track: t });
    // the track's own level before the cap: the higher of its stored high-water and its majority over its counted rows
    const counted = v.areas.filter((a) => a.counted).map((a) => a.level);
    const floor = axisForTrack(src.axis, course, t)?.courseHW(course)?.l ?? null;
    const maj = majorityLevel(counted, undefined, topOf(course));
    const own = floor === null ? maj : maj === null ? floor : Math.max(floor, maj);
    return { t, v, own, floor };
  });
  const shared = sharedLevel(views[0].v.areas);
  return {
    course,
    shared,
    tracks: views.map(({ t, v, own, floor }) => {
      const level = capByShared(own, shared.level, floor);
      return { track: t, level, uncapped: own, heldBy: own !== null && level !== null && level < own ? shared.heldBy : null, areas: v.areas };
    }),
  };
}

/** §0 per item: the level an item counts toward — its own track's (a V or O item), the S level (an S or `shared` item: the
 *  shared core), or, in a course without tracks, the one level. Null: no level yet. */
export function itemLevel(view: TrackLevelsView, exerciseId: string): { track: TrackId | null; level: number | null } {
  if (!hasTracks(view.course)) return { track: null, level: view.tracks[0]?.level ?? null };
  const t = itemTrack(exerciseId);
  if (t === null) return { track: null, level: view.shared.level };
  return { track: t, level: view.tracks.find((x) => x.track === t)?.level ?? null };
}

/** §0 per area: the area's row in each chosen track, in track order; an S area (every sub-area shared) once, as `shared`. */
export function areaByTrack(view: TrackLevelsView, area: string): { shared: AreaRow | null; byTrack: { track: TrackId; row: AreaRow }[] } {
  const rows = view.tracks.map((x) => ({ track: x.track, row: x.areas.find((r) => r.area === area) })).filter((x): x is { track: TrackId; row: AreaRow } => !!x.row);
  if (hasTracks(view.course) && sharedAreas().includes(area)) return { shared: rows[0]?.row ?? null, byTrack: [] };
  return { shared: null, byTrack: rows };
}
