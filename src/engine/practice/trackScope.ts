// How a learner of TWO tracks reads the piano's sub-areas (owner 2026-12-19, docs/AUDIT-TRACK-SUBAREAS-2026-12-19.md
// items 9-13): a sub-area that is one track's alone says so (a track tag on its heading), a sub-area both tracks read has
// one line per track (that track's level, what it needs for its next level), and a sub-area with nothing in a track's
// own tags says so in one line instead of vanishing. One rule for every screen (the By topic tree, the Skills list, the
// area page); a one-track learner never reads any of it (nothing to tell apart). Pure.

import { SUB_AREA, SUB_SCOPE, areaInTrack, subInTrack, type SubId } from '../subAreas';
import type { TrackId } from '../styles';
import { stepInTracks } from '../tracks';
import { areaByTrack, type TrackLevelsView } from '../trackLevels';
import type { AreaRow } from '../progressView';

/** The one track a sub-area belongs to (an O sub-area: Comping, Chord melody, Standards ...); null = both tracks read it. */
export const onlyTrackOf = (sub: string): TrackId | null => {
  const s = (SUB_SCOPE as Partial<Record<string, { kind: string; track?: TrackId }>>)[sub];
  return s?.kind === 'O' ? s.track ?? null : null;
};

/** An area as a both-tracks learner reads it: an area both tracks share once (`shared`), else one row per track that counts
 *  the area (an area of another track's O sub-areas only is not that track's row). */
export function areaRowsByTrack(view: TrackLevelsView, area: string): { shared: AreaRow | null; byTrack: { track: TrackId; row: AreaRow }[] } {
  const a = areaByTrack(view, area);
  return { shared: a.shared, byTrack: a.byTrack.filter((x) => areaInTrack(area, x.track, view.course)) };
}

export interface SubTrackLine {
  track: TrackId;
  /** The sub-area's level in this track (null = none yet: never shown as 0). */
  level: number | null;
  /** The level this track's bar heads to (null: no bar, the area is at the top or not started). */
  next: number | null;
  /** Cells this track still needs in the sub-area for `next` (left + fading; 0 = nothing left). */
  left: number;
  /** The first level the sub-area is required in this track, when `next` is below it ("from Level N"). */
  ahead: number | null;
}

/** One line per track for a sub-area both tracks read (V, or S: the S ones come out the same in each track). */
export function subTrackLines(view: TrackLevelsView, sub: SubId): SubTrackLine[] {
  const area = SUB_AREA[sub]?.area;
  if (!area) return [];
  return view.tracks
    .filter((t) => subInTrack(sub, t.track))
    .map((t) => {
      const row = t.areas.find((r) => r.area === area);
      const bar = row?.levelBar;
      const seg = bar?.segs.find((s) => s.sub === sub);
      return {
        track: t.track,
        level: row?.subs?.[sub] ?? null,
        next: bar?.next ?? null,
        left: seg ? seg.cells.filter((c) => c.mark !== 'ready').length : 0,
        ahead: bar?.ahead.find((a) => a.sub === sub)?.first ?? null,
      };
    });
}

export interface SubTrackNote {
  track: TrackId;
  /** 'none': no step of the sub-area is in this track's own tags (or shared); 'level': it has steps, none at `level` where
   *  another track has some. Neither holds the track's level (SPEC-TRACKS Q15: an empty cell is not required). */
  kind: 'none' | 'level';
  level: number | null;
}

/** The one-line notes of a sub-area for a learner of two or more tracks: a track the sub-area has nothing for. `steps` are the
 *  sub-area's steps as the list shows them (id and level); `now` is the level being worked toward. */
export function subTrackNotes(sub: string, steps: readonly { id: string; level: number | null }[], tracks: readonly TrackId[] | undefined, now: number | null): SubTrackNote[] {
  if (!tracks || tracks.length < 2 || !steps.length) return [];
  const only = onlyTrackOf(sub);
  const mine = tracks.filter((t) => !only || t === only);
  const has = (t: TrackId, level?: number) => steps.some((s) => stepInTracks(s.id, [t]) && (level === undefined || s.level === level));
  return mine.flatMap((t): SubTrackNote[] => {
    if (!has(t)) return [{ track: t, kind: 'none', level: null }];
    if (now !== null && !has(t, now) && mine.some((o) => o !== t && has(o, now))) return [{ track: t, kind: 'level', level: now }];
    return [];
  });
}
