// SPEC-MULTI-TRACK v0.2 §4.1 item 1 (MT1): the stored high-waters one track reads. Pure.
//
// A course with tracks keeps each track's own high-waters (`ax:<course>:store.tracks[track]`: shownHW, rankHW, barHW and
// courseHW), so every track's shown level never drops, the second one included. The course-wide high-waters stay the
// higher track's, for old app versions only (§4.3). `axisForTrack` gives the store a track's rows read through:
//   • the track's own section, once the store has sections (passes, placements and round records stay course-wide:
//     they are records, filtered by `itemInTrack` where the rows rank them);
//   • a track with no section while others have one (a track added later, §3.3): records only, no high-water;
//   • a store with no section at all (written before MT1): the course-wide high-waters, unchanged, until the next
//     session-end write migrates them (axisWrite.ts, §4.2).
// Courses without tracks, and a store without the reader, are returned as they are.

import type { CourseId } from './courses';
import type { AxisStore, TrackHW } from './progressSources';
import { hasTracks, type TrackId } from './styles';

const SCOPED = new WeakSet<AxisStore>();

/** The store a track's rows read (idempotent: a scoped store is returned as it is). */
export function axisForTrack(a: AxisStore | null | undefined, course: CourseId, track: TrackId | null | undefined): AxisStore | null {
  if (!a) return null;
  if (!track || !hasTracks(course) || !a.trackHW || SCOPED.has(a)) return a;
  const sec = a.trackHW(course, track);
  if (sec === undefined) return a;
  return axisWithHW(a, course, sec ?? {});
}

/** The same store with every high-water taken away (records stay): what a track with no stored level reads (§3.3). */
export function recordsOnly(a: AxisStore | null | undefined): AxisStore | null {
  if (!a) return null;
  const out: AxisStore = { rankHW: () => null, shownHW: () => null, barHW: () => null, courseHW: () => null, placedTier: (c, ar) => a.placedTier(c, ar), ...(a.placedSubs ? { placedSubs: (c: CourseId, ar: string) => a.placedSubs!(c, ar) } : {}), ...(a.placedOpen ? { placedOpen: (c: CourseId, ar: string) => a.placedOpen!(c, ar) } : {}), ...(a.placedJust ? { placedJust: (c: CourseId, ar: string) => a.placedJust!(c, ar) } : {}), passes: (c, ar) => a.passes(c, ar), ...(a.roundRecords ? { roundRecords: (c: CourseId, ar: string) => a.roundRecords!(c, ar) } : {}) };
  SCOPED.add(out);
  return out;
}

/** The store read through a given track section (the session writer's own view of one track while it migrates, §4.2). */
export function axisWithHW(a: AxisStore | null | undefined, course: CourseId, sec: TrackHW): AxisStore | null {
  if (!a) return null;
  const out: AxisStore = {
    rankHW: (c, ar) => (c === course ? (sec.rankHW?.[ar] ?? null) : a.rankHW(c, ar)),
    shownHW: (c, ar) => (c === course ? (sec.shownHW?.[ar] ?? null) : a.shownHW(c, ar)),
    barHW: (c, ar) => (c === course ? (sec.barHW?.[ar] ?? null) : a.barHW(c, ar)),
    courseHW: (c) => (c === course ? (sec.courseHW ?? null) : a.courseHW(c)),
    placedTier: (c, ar) => a.placedTier(c, ar),
    ...(a.placedSubs ? { placedSubs: (c: CourseId, ar: string) => a.placedSubs!(c, ar) } : {}), ...(a.placedOpen ? { placedOpen: (c: CourseId, ar: string) => a.placedOpen!(c, ar) } : {}), ...(a.placedJust ? { placedJust: (c: CourseId, ar: string) => a.placedJust!(c, ar) } : {}),
    passes: (c, ar) => a.passes(c, ar),
    ...(a.roundRecords ? { roundRecords: (c: CourseId, ar: string) => a.roundRecords!(c, ar) } : {}),
  };
  SCOPED.add(out);
  return out;
}
