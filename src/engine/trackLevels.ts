// SPEC-TRACKS v0.2 §3 (owner 2026-12-15), task T2: a level per track over one shared core. Pure; the one engine API the
// T4 screens will read ("Piano: Classical 5 · Jazz 3", "held by: Scales"). Until T4 every screen shows the first track's
// level (progressView with `src.track` = the first track); this module adds the other track and the S cap.
//
//   • A track's level is the course level over that track's area rows (progressView ranks each row on the track's own
//     exercises and records: tracks.ts itemInTrack; an area of another track's O sub-areas only is not counted). The pass
//     rules are the frozen ones (passByAverage, the D1 key gate, the round); nothing here changes them.
//   • The S level (`sharedLevel`): the level of the shared core — the lowest counted row among the areas made only of S
//     sub-areas (SUB_SCOPE: Technique, Touch). It is the same in every track (an S area ranks the same items in each).
//   • The S cap (§3 "the S level caps both tracks"): a track's level never rises above the S level. It holds back a rise
//     only: a level already shown never drops (§4, memory never-lose-progress), so the stored course high-water stands.
//     `heldBy`: the S sub-area that holds the cap — in the capping area, the gating S sub-area with the lowest level.
//   • The first track reads the stored high-waters (they were earned and are shown today). The second track has no
//     stored high-water yet (T4 stores one per track, §6): it is derived from its records and the round records alone.

import type { CourseId } from './courses';
import { majorityLevel, topOf } from './progressModel';
import { courseView, type AreaRow, type ProgressSources } from './progressView';
import type { AxisStore } from './progressSources';
import { firstLevelOf, SUB_AREAS, SUB_SCOPE, type PianoSubId } from './subAreas';
import type { TrackId } from './styles';
import { hasTracks } from './tracks';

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
  /** In the learner's order (the first is the one every screen shows until T4). */
  tracks: TrackLevel[];
}

/** A store with the high-waters taken away (the second track's, until T4 stores one per track): records stay. */
function recordsOnly(a: AxisStore | null | undefined): AxisStore | null {
  if (!a) return null;
  return { rankHW: () => null, shownHW: () => null, barHW: () => null, courseHW: () => null, placedTier: () => null, passes: (c, ar) => a.passes(c, ar), ...(a.roundRecords ? { roundRecords: (c: CourseId, ar: string) => a.roundRecords!(c, ar) } : {}) };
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
  const views = tracks.map((t, i) => {
    const v = courseView(course, { ...src, track: t, tracks: undefined, ...(i === 0 ? {} : { axis: recordsOnly(src.axis) }) });
    // the first track shows its stored high-water (as today); the second its majority over its own rows
    const counted = v.areas.filter((a) => a.counted).map((a) => a.level);
    const own = i === 0 ? v.level.level ?? v.level.computed : majorityLevel(counted, undefined, topOf(course));
    return { t, v, own, floor: i === 0 ? src.axis?.courseHW(course)?.l ?? null : null };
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
