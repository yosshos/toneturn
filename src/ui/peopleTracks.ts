// SPEC-MULTI-TRACK v0.4 §2.7, §2.8 (MT3): another person's tracks from their `course_levels` v3 record (friends, the
// league row, Compare, the teacher's student card). Pure. The record's `t` (one LevelRec per track) and `o` (that
// person's track order, main first: the server's jsonb keeps no key order) become the same `TrackLevelsView` the
// learner's own screens draw (TrackParts `TrackPairs`), so a friend's tracks read exactly like mine. A v2 record (no
// `t`) gives null: the row shows its one level as before. No course literal: the tracks are the registry's.

import type { CourseId } from '../engine/courses';
import { courseTrackIds, hasTracks, type TrackId } from '../engine/styles';
import type { TrackLevelsView } from '../engine/trackLevels';

const lvl = (x: unknown, top = 8): number | null => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= top ? x : null);

/** A person's tracks of one course from their v3 record, in their own order; null for a v2 record or a course without
 *  tracks. The view has no area rows (the payload carries the track level only for these surfaces). */
export function payloadTrackView(cl: Record<string, unknown> | null | undefined, course: CourseId): TrackLevelsView | null {
  if (!hasTracks(course)) return null;
  const rec = cl?.[course] as { t?: unknown; o?: unknown; s?: unknown } | undefined;
  if (!rec || typeof rec !== 'object' || !rec.t || typeof rec.t !== 'object') return null;
  const t = rec.t as Record<string, { l?: unknown } | null>;
  const known = courseTrackIds(course);
  const order = Array.isArray(rec.o) ? (rec.o.filter((x) => typeof x === 'string') as string[]) : [];
  const ids = [...new Set([...order, ...known])].filter((k): k is TrackId => (known as readonly string[]).includes(k) && !!t[k] && typeof t[k] === 'object');
  if (!ids.length) return null;
  return {
    course,
    shared: { level: lvl(rec.s), area: null, heldBy: null },
    tracks: ids.map((k) => {
      const level = lvl(t[k]?.l);
      return { track: k, level, uncapped: level, heldBy: null, areas: [] };
    }),
  };
}
