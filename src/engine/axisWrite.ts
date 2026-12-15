// The session-end writer of the per-course axis store and the level-up log (docs/SPEC-PROGRESS-MODEL.md v12.18 §2.2,
// §2.3, §2.8, §10.1 steps 3–4; SPEC-SKILL-MAP §4.8). Pure: one course's view over the synced stores → the `ax:` rows to
// merge (`ax:<course>:store`: shownHW, rankHW, barHW, courseHW, the sticky Stage A passes; `ax:<course>:log:level`) and
// the new LevelUp records with their XP. Every value only rises (merge max / union), so a repeat writes nothing new.
//
// Rules:
//   • shownHW per area = the shown level (never falls: the view already reads max(shownHW, rank));
//   • courseHW rises only in a write in which some area's shownHW rose (§2.3 `nextCourseHW`); the first write seeds it
//     silently with N_last = the current N (§10.1 step 3);
//   • a level-up = a rise of an area's shownHW or of courseHW (§2.8); the first write is silent (§10.1 step 4), and so is
//     a write the caller marks `silent` (a sync that brought a whole history in at once is not this session's work);
//   • +100 XP per area moment (Level ≥ 1), paid once per record id; a course rise pays nothing (D5, M9).
// Interim courses (Ear without its stores) write nothing. Voice is live since SPEC-VOICE-2 stage 3 (§4.3): its first
// write is the silent seed like any course's (the one-time legacy records are merged before it, ui/voiceLegacy.ts).

import { axisReaders, axisStoreRow, axisStoreRowId, levelUpRow, type AxisRow, type AxisStoreRow } from '../storage/axisRows';
import { isCounted, LEVEL_UP_XP, levelUpRewards, levelUpsFor, nextCourseHW, seedCourseHW, topOf, type CourseHW, type LevelUp } from './progressModel';
import { courseView, trackRowsOf, type AreaRow, type ProgressSources } from './progressView';
import { capByShared, sharedLevel } from './trackLevels';
import { hasTracks } from './tracks';
import type { AxisPass } from './axisRank';
import type { CourseId } from './courses';
import type { ItemState } from './drills/types';
import type { VoiceTakeLike } from './voicePasses';

export interface AxisWriteInput {
  course: CourseId;
  rows: Record<string, AxisRow> | undefined;
  items?: Record<string, ItemState>;
  vocalPassed?: readonly number[];
  /** Voice: the saved takes (the warm evidence, SPEC-VOICE-2 §4.3). */
  vocalTakes?: readonly VoiceTakeLike[];
  improvGated?: boolean;
  /** SPEC-SKILLS-FIX §3.1 rule 6: this device can play block takes that count (keys with a MIDI input). */
  blockRoute?: boolean;
  /** The stored pieces (the Repertoire area's evidence, SPEC-REPERTOIRE-READING §2.6). */
  pieces?: ProgressSources['pieces'];
  deviceId: string;
  now: Date;
  /** The learner's local date at `now`. */
  day: string;
  /** Treat this write as a silent seed (no level-ups, no XP). */
  silent?: boolean;
  /** SPEC-TRACKS T2: the piano track whose rows are stored (the learner's first; T4 stores one per track). */
  track?: ProgressSources['track'];
  /** The interim higher-of display rule (progressView `tracks`): the stored levels follow what the screens show. */
  tracks?: ProgressSources['tracks'];
}

export interface AxisWriteResult {
  /** The rows to merge (empty when nothing would change). */
  rows: Record<string, AxisRow>;
  /** New level-up records (already in `rows`). */
  ups: LevelUp[];
  /** Bonus XP to pay once per key (`levelup:<id>`). */
  xp: { key: string; xp: number }[];
  /** True when this was the silent first derivation of the course. */
  seeded: boolean;
}

const EMPTY: AxisWriteResult = { rows: {}, ups: [], xp: [], seeded: false };

/** The sources of one course from the stored rows (the screens get the same through courseProgress.ts). */
export function sourcesFromRows(i: Pick<AxisWriteInput, 'rows' | 'items' | 'vocalPassed' | 'vocalTakes' | 'improvGated' | 'deviceId' | 'now' | 'pieces' | 'blockRoute' | 'track' | 'tracks'>): ProgressSources {
  const r = axisReaders(i.rows);
  return { items: i.items ?? {}, vocalPassed: i.vocalPassed ?? [], vocalTakes: i.vocalTakes ?? [], improvGated: i.improvGated, pieces: i.pieces ?? null, axis: r, earTrials: r, earRounds: r, levelUps: r, improv: r, ...(i.blockRoute ? { blockRoute: true } : {}), ...(i.track ? { track: i.track } : {}), ...(i.tracks ? { tracks: i.tracks } : {}), deviceId: i.deviceId, now: i.now.getTime() };
}

/** §2.8 / §10.1: what one course's session end stores. */
export function axisSessionWrite(i: AxisWriteInput): AxisWriteResult {
  const src = sourcesFromRows(i);
  const view = courseView(i.course, src);
  if (view.interim) return EMPTY;
  const stored = i.rows?.[axisStoreRowId(i.course)];
  const store = stored && stored.kind === 'store' ? (stored as AxisStoreRow) : null;
  const first = !store || (!store.shownHW && !store.courseHW);
  const silent = first || !!i.silent;

  const shownHW: Record<string, number> = {};
  const rankHW: Record<string, number> = {};
  const barHW: Record<string, { next: number; into: number }> = {};
  const passes: Record<string, AxisPass[]> = {};
  const before: Record<string, number | null> = {};
  const after: Record<string, number | null> = {};
  let rose = false;
  for (const a of view.areas) {
    const prev = store?.shownHW?.[a.area] ?? null;
    before[a.area] = prev;
    // the level to store: the row's, or its own `persist.shown` (Repertoire without a teacher's live mark, §2.10)
    const lvl = a.persist && a.persist.shown !== undefined ? a.persist.shown : a.level;
    after[a.area] = lvl;
    if (lvl !== null) {
      shownHW[a.area] = lvl;
      if (prev === null || lvl > prev) rose = true;
    }
    if (a.persist?.rankHW != null) rankHW[a.area] = a.persist.rankHW;
    if (a.persist?.passes.length) passes[a.area] = a.persist.passes;
    if (a.bar) barHW[a.area] = { next: a.bar.next, into: a.bar.into };
  }
  const gated = !!i.improvGated;
  const countedIn = (rows: readonly AreaRow[]) => rows.filter((a) => isCounted({ area: a.area, status: a.status, gated: a.area === 'improv' && gated, course: i.course, outOfTrack: !!a.outOfTrack })).map((a) => a.level);
  const counted = countedIn(view.areas);
  const prevHW: CourseHW | null = store?.courseHW ?? null;
  const top = topOf(i.course);
  // SPEC-TRACKS interim display rule: with two tracks the course level is the higher of the tracks' own majorities
  const lists = trackRowsOf(view.areas)?.map(countedIn) ?? [counted];
  let next = lists
    .map((c) => (first ? { hw: seedCourseHW(c, top), rose: false, from: null } : nextCourseHW(prevHW, c, rose, top)))
    .reduce((a, b) => ((b.hw.l ?? -1) > (a.hw.l ?? -1) ? b : a));
  // SPEC-TRACKS §3: the S level caps the track — a rise above it is held there (trackLevels.ts capByShared); a course
  // level already stored never drops
  if (hasTracks(i.course) && next.hw.l !== null) {
    const capped = capByShared(next.hw.l, sharedLevel(view.areas).level, prevHW?.l ?? null);
    if (capped !== next.hw.l) next = capped !== null && capped > (prevHW?.l ?? -1) ? { hw: { l: capped, nLast: counted.length }, rose: !first, from: prevHW?.l ?? null } : { hw: prevHW ?? { l: capped, nLast: counted.length }, rose: false, from: prevHW?.l ?? null };
  }
  const ups = silent ? [] : levelUpsFor({ course: i.course, before, after, courseBefore: prevHW?.l ?? null, courseAfter: next.rose ? next.hw.l : (prevHW?.l ?? null), at: i.now.toISOString(), day: i.day });
  const storeRow: Omit<AxisStoreRow, 'kind'> = {
    ...(Object.keys(shownHW).length ? { shownHW } : {}),
    ...(Object.keys(rankHW).length ? { rankHW } : {}),
    ...(Object.keys(barHW).length ? { barHW } : {}),
    ...(Object.keys(passes).length ? { passes } : {}),
    courseHW: next.hw,
  };
  const rows: Record<string, AxisRow> = { ...axisStoreRow(i.course, storeRow), ...(ups.length ? levelUpRow(i.course, ups) : {}) };
  const rw = levelUpRewards(ups);
  return { rows, ups, xp: rw.moments.map((r) => ({ key: `levelup:${r.id}`, xp: LEVEL_UP_XP })), seeded: first };
}

/** More drill takes than this since this device's last write = a history that arrived (a sync), not one session. */
export const SILENT_JUMP = 400;
/** The silence rule by takes (ui/axisWriters.ts keeps the per-device marker): no marker yet, or a bigger jump. */
export const silentByTakes = (mark: number | undefined, takes: number): boolean => mark === undefined || takes - mark > SILENT_JUMP;
