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
//   • a SUB-AREA's level-up (§2.8a, subRise.ts) is written here too, in its own log: once per sub-area and level, silent for what was
//     there before; it moves no level and pays nothing (SPEC-XP X4 waits for the XP switch);
//   • +100 XP per area moment (Level ≥ 1), paid once per record id; a course rise pays nothing (D5, M9).
// Interim courses (Ear without its stores) write nothing. Voice is live since SPEC-VOICE-2 stage 3 (§4.3): its first
// write is the silent seed like any course's (the one-time legacy records are merged before it, ui/voiceLegacy.ts).

import { axisReaders, axisStoreRow, axisStoreRowId, levelUpRow, subUpRow, type AxisRow, type AxisStoreRow } from '../storage/axisRows';
import { isCounted, LEVEL_UP_XP, levelUpRewards, levelUpsFor, mergeCourseHW, mergeLevelUps, nextCourseHW, seedCourseHW, topOf, type CourseHW, type LevelUp } from './progressModel';
import { courseView, type CourseViewModel, type ProgressSources } from './progressView';
import { capByShared, sharedAreas, sharedLevel } from './trackLevels';
import { hasTracks } from './tracks';
import { axisWithHW, recordsOnly } from './trackStore';
import { FIRST_DEFAULT_TRACK, type TrackId } from './styles';
import type { TrackHW } from './progressSources';
import { mergePassRecords, type AxisPass } from './axisRank';
import { areaLeft, subRises, type AreaLeft } from './subRise';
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
  /** SPEC-TRACKS T2: the learner's track when `tracks` is absent (one track). */
  track?: ProgressSources['track'];
  /** SPEC-MULTI-TRACK §4.1: the learner's tracks in their order (main first); each gets its own stored high-waters. */
  tracks?: readonly TrackId[];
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
  /** §2.8a the new sub-area records (already in `rows`; the quiet ones too). */
  subUps: LevelUp[];
  /** What each area with sub-areas still waits for (the level-up card's line). */
  left: Record<string, AreaLeft>;
}

const EMPTY: AxisWriteResult = { rows: {}, ups: [], xp: [], seeded: false, subUps: [], left: {} };

/** The sources of one course from the stored rows (the screens get the same through courseProgress.ts). */
export function sourcesFromRows(i: Pick<AxisWriteInput, 'rows' | 'items' | 'vocalPassed' | 'vocalTakes' | 'improvGated' | 'deviceId' | 'now' | 'pieces' | 'blockRoute' | 'track'>): ProgressSources {
  const r = axisReaders(i.rows);
  return { items: i.items ?? {}, vocalPassed: i.vocalPassed ?? [], vocalTakes: i.vocalTakes ?? [], improvGated: i.improvGated, pieces: i.pieces ?? null, axis: r, earTrials: r, earRounds: r, levelUps: r, improv: r, ...(i.blockRoute ? { blockRoute: true } : {}), ...(i.track ? { track: i.track } : {}), deviceId: i.deviceId, now: i.now.getTime() };
}

/** One track's (or a course without tracks') derivation over its view and its previous high-waters. */
interface Derived {
  shownHW: Record<string, number>;
  rankHW: Record<string, number>;
  barHW: Record<string, { next: number; into: number }>;
  passes: Record<string, AxisPass[]>;
  courseHW: CourseHW;
  ups: LevelUp[];
}
function derive(i: AxisWriteInput, view: CourseViewModel, prevShown: Record<string, number> | undefined, prevHW: CourseHW | null, o: { first: boolean; silent: boolean; track?: TrackId }): Derived {
  const shownHW: Record<string, number> = {};
  const rankHW: Record<string, number> = {};
  const barHW: Record<string, { next: number; into: number }> = {};
  const passes: Record<string, AxisPass[]> = {};
  const before: Record<string, number | null> = {};
  const after: Record<string, number | null> = {};
  let rose = false;
  for (const a of view.areas) {
    const prev = prevShown?.[a.area] ?? null;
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
  const counted = view.areas.filter((a) => isCounted({ area: a.area, status: a.status, gated: a.area === 'improv' && gated, course: i.course, outOfTrack: !!a.outOfTrack })).map((a) => a.level);
  const top = topOf(i.course);
  let next = o.first ? { hw: seedCourseHW(counted, top), rose: false, from: null } : nextCourseHW(prevHW, counted, rose, top);
  // SPEC-TRACKS §3: the S level caps the track — a rise above it is held there (trackLevels.ts capByShared); a level
  // already stored never drops
  if (hasTracks(i.course) && next.hw.l !== null) {
    const capped = capByShared(next.hw.l, sharedLevel(view.areas, i.course).level, prevHW?.l ?? null);
    if (capped !== next.hw.l) next = capped !== null && capped > (prevHW?.l ?? -1) ? { hw: { l: capped, nLast: counted.length }, rose: !o.first, from: prevHW?.l ?? null } : { hw: prevHW ?? { l: capped, nLast: counted.length }, rose: false, from: prevHW?.l ?? null };
  }
  const ups = o.silent ? [] : levelUpsFor({ course: i.course, before, after, courseBefore: prevHW?.l ?? null, courseAfter: next.rose ? next.hw.l : (prevHW?.l ?? null), at: i.now.toISOString(), day: i.day, ...(o.track ? { track: o.track, sharedAreas: sharedAreas(i.course) } : {}) });
  return { shownHW, rankHW, barHW, passes, courseHW: next.hw, ups };
}

const nonEmpty = <T,>(m: Record<string, T> | undefined): Record<string, T> | undefined => (m && Object.keys(m).length ? m : undefined);
const sectionOf = (d: Derived): TrackHW => ({ ...(nonEmpty(d.shownHW) ? { shownHW: d.shownHW } : {}), ...(nonEmpty(d.rankHW) ? { rankHW: d.rankHW } : {}), ...(nonEmpty(d.barHW) ? { barHW: d.barHW } : {}), courseHW: d.courseHW });
const pick = <T,>(m: Record<string, T> | undefined, keys: ReadonlySet<string>): Record<string, T> | undefined => nonEmpty(Object.fromEntries(Object.entries(m ?? {}).filter(([k]) => keys.has(k))));

/**
 * SPEC-MULTI-TRACK §4.2: the track a store written before MT1 gives its course-wide high-waters to — the track whose own
 * majority over its records is the highest (the arg-max the interim higher-of rule stored; a tie keeps the learner's
 * order). The other tracks keep the shared (S) areas' high-waters only and seed the rest from their records, silently.
 */
export function migrationOwner(course: CourseId, src: ProgressSources, tracks: readonly TrackId[]): TrackId {
  let best = tracks[0];
  let bestL = -Infinity;
  for (const t of tracks) {
    const l = courseView(course, { ...src, track: t, axis: recordsOnly(src.axis) }).level.computed ?? -1;
    if (l > bestL) {
      best = t;
      bestL = l;
    }
  }
  return best;
}

/** §2.8 / §10.1: what one course's session end stores. A course with tracks stores each track's own high-waters
 *  (SPEC-MULTI-TRACK §4.1): one derivation per track, its level-ups carrying the track (the S areas' once). */
export function axisSessionWrite(i: AxisWriteInput): AxisWriteResult {
  const src = sourcesFromRows(i);
  const stored = i.rows?.[axisStoreRowId(i.course)];
  const store = stored && stored.kind === 'store' ? (stored as AxisStoreRow) : null;
  const first = !store || (!store.shownHW && !store.courseHW && !store.tracks);
  if (!hasTracks(i.course)) {
    const view = courseView(i.course, src);
    if (view.interim) return EMPTY;
    const d = derive(i, view, store?.shownHW, store?.courseHW ?? null, { first, silent: first || !!i.silent });
    return withSubs(i, src, [[null, view]], finish(i, { shownHW: d.shownHW, rankHW: d.rankHW, barHW: d.barHW, passes: d.passes, courseHW: d.courseHW }, d.ups, first));
  }
  const tracks: TrackId[] = i.tracks?.length ? [...new Set(i.tracks)] : [i.track ?? FIRST_DEFAULT_TRACK];
  const legacy = !first && !Object.keys(store?.tracks ?? {}).length;
  const owner = legacy ? migrationOwner(i.course, src, tracks) : null;
  const shared = new Set(sharedAreas(i.course));
  const ds: [TrackId, Derived][] = [];
  const views: [TrackId, CourseViewModel][] = [];
  for (const t of tracks) {
    const own = store?.tracks?.[t];
    // the track's previous high-waters: its own section; at the migration the course-wide ones (the owner) or their S
    // areas (the others); a track added later starts from its records (§3.3)
    const prev: TrackHW = own ?? (legacy && store ? (t === owner ? { shownHW: store.shownHW, rankHW: store.rankHW, barHW: store.barHW, courseHW: store.courseHW } : { shownHW: pick(store.shownHW, shared), rankHW: pick(store.rankHW, shared), barHW: pick(store.barHW, shared) }) : {});
    const view = courseView(i.course, { ...src, track: t, axis: axisWithHW(src.axis, i.course, prev) });
    if (view.interim) return EMPTY;
    views.push([t, view]);
    const firstT = !nonEmpty(prev.shownHW) && !prev.courseHW;
    // a track's first own write is silent (the seed), except the migration owner's, whose high-waters were shown
    const silentT = !!i.silent || first || (!own && !(legacy && t === owner));
    ds.push([t, derive(i, view, prev.shownHW, prev.courseHW ?? null, { first: firstT, silent: silentT, track: t })]);
  }
  // the course-wide high-waters: the higher track's, for old app versions only (§4.3); the store merges by max
  const maxOf = (k: 'shownHW' | 'rankHW'): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [, d] of ds) for (const [a, v] of Object.entries(d[k])) out[a] = Math.max(out[a] ?? -Infinity, v);
    return out;
  };
  const barHW: Record<string, { next: number; into: number }> = {};
  for (const [, d] of ds) for (const [a, v] of Object.entries(d.barHW)) if (!barHW[a] || v.next + v.into > barHW[a].next + barHW[a].into) barHW[a] = v;
  const passes: Record<string, AxisPass[]> = {};
  for (const [, d] of ds) for (const [a, v] of Object.entries(d.passes)) passes[a] = mergePassRecords(passes[a] ?? [], v);
  const courseHW = ds.map(([, d]) => d.courseHW).reduce<CourseHW | null>((a, b) => mergeCourseHW(a, b), null)!;
  const ups = ds.reduce<LevelUp[]>((a, [, d]) => mergeLevelUps(a, d.ups), []);
  return withSubs(i, src, views, finish(i, { shownHW: maxOf('shownHW'), rankHW: maxOf('rankHW'), barHW, passes, courseHW, tracks: Object.fromEntries(ds.map(([t, d]) => [t, sectionOf(d)])) }, ups, first));
}

/** §2.8a the sub-areas' records beside the area ones (a course without sub-areas: none, and no row). */
function withSubs(i: AxisWriteInput, src: ProgressSources, views: readonly (readonly [TrackId | null, CourseViewModel])[], w: AxisWriteResult): AxisWriteResult {
  if (!views.some(([, v]) => v.areas.some((a) => Object.keys(a.subs ?? {}).length > 1))) return w;
  const log = src.levelUps?.subUps?.(i.course) ?? null;
  const subUps = subRises({ course: i.course, src, views, log, silent: !!i.silent, now: i.now, day: i.day });
  const left: Record<string, AreaLeft> = {};
  // (the learner's main track first: its need is the one named)
  for (const [, v] of [...views].reverse()) for (const a of v.areas) if (a.subs) {
    const l = areaLeft(a);
    if (l) left[a.area] = l;
  }
  return { ...w, rows: { ...w.rows, ...(subUps.length || log === null ? subUpRow(i.course, subUps) : {}) }, subUps, left };
}

function finish(i: AxisWriteInput, row: Omit<AxisStoreRow, 'kind' | 'courseHW'> & { courseHW: CourseHW }, ups: LevelUp[], first: boolean): AxisWriteResult {
  const storeRow: Omit<AxisStoreRow, 'kind'> = {
    ...(nonEmpty(row.shownHW) ? { shownHW: row.shownHW } : {}),
    ...(nonEmpty(row.rankHW) ? { rankHW: row.rankHW } : {}),
    ...(nonEmpty(row.barHW) ? { barHW: row.barHW } : {}),
    ...(nonEmpty(row.passes) ? { passes: row.passes } : {}),
    courseHW: row.courseHW,
    ...(row.tracks ? { tracks: row.tracks } : {}),
  };
  const rows: Record<string, AxisRow> = { ...axisStoreRow(i.course, storeRow), ...(ups.length ? levelUpRow(i.course, ups) : {}) };
  const rw = levelUpRewards(ups);
  return { rows, ups, xp: rw.moments.map((r) => ({ key: `levelup:${r.id}`, xp: LEVEL_UP_XP })), seeded: first, subUps: [], left: {} };
}

/** More drill takes than this since this device's last write = a history that arrived (a sync), not one session. */
export const SILENT_JUMP = 400;
/** The silence rule by takes (ui/axisWriters.ts keeps the per-device marker): no marker yet, or a bigger jump. */
export const silentByTakes = (mark: number | undefined, takes: number): boolean => mark === undefined || takes - mark > SILENT_JUMP;
