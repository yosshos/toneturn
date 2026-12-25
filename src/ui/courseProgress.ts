// The progress screens' one data hook (docs/SPEC-PROGRESS-MODEL.md §6): a course's area rows and course level from the
// synced progress, through engine/progressView.ts. The TV pass-2 stores (`ax:<course>:store`, the Ear trial and round
// logs, the level-up log) are registered here once their writers exist: `registerProgressStores({ axis, earTrials,
// earRounds, levelUps })`. Until then every screen runs on the fallbacks progressView.ts documents (Stage A from
// today's items, the Ear §3.6 interim, no level-up moment).

import { useMemo } from 'react';
import { courseView, readingArea, type CourseViewModel, type ProgressSources } from '../engine/progressView';
import { courseLevelsPayload, type CourseLevelRecV3, type PayloadCourse } from '../engine/progressModel';
import { trackLevels, type TrackLevelsView } from '../engine/trackLevels';
import { nextSteps, type TrackNext } from '../engine/nextStep';
import { hasTracks } from '../engine/tracks';
import type { AxisStore, EarRoundStore, EarTrialStore, ImprovStore, LevelUpLog } from '../engine/progressSources';
import type { CourseId } from '../engine/courses';
import type { RepPieceLike } from '../engine/repertoireArea';
import type { Progress } from '../storage/progress';
import { subGatesFrom, type SubGates } from '../engine/practice/subGate';
import { knownLevelsOf, registerKnownLevels, type KnownLevels } from '../engine/knownLevels';
import { keySuggestRank } from '../engine/practice/keyRound';
import type { KeysLeft } from '../engine/practice/keyState';
import { areaWorking, subWorking, workingLevel, type WorkingRow } from '../engine/workingLevel';
import { SUB_COURSE, SUB_SCOPE, subAreasOf, type PianoAreaId, type PianoSubId } from '../engine/subAreas';
import { withSelfPrior } from '../engine/selfPrior';

export interface ProgressStores {
  axis?: AxisStore | null;
  earTrials?: EarTrialStore | null;
  earRounds?: EarRoundStore | null;
  levelUps?: LevelUpLog | null;
  /** What each area with sub-areas still waits for, by `<course>:<area>` (the last session-end write, engine/subRise.ts areaLeft). */
  areaLeft?: Readonly<Record<string, import('../engine/subRise').AreaLeft>>;
  /** SPEC-SKILLS-FIX §3.3: the studio's block takes and the announced improvisation rounds. */
  improv?: ImprovStore | null;
  /** §3.1 rule 6: this device has a MIDI input (the improvisation round from Level 2 is unseen-blocks here). */
  blockRoute?: boolean;
  deviceId?: string;
  /** The stored pieces (ui/pieceProgress.ts): the Repertoire area's evidence (SPEC-REPERTOIRE-READING §2.6). */
  pieces?: readonly RepPieceLike[] | null;
  /** SPEC-TRACKS T2: the piano track the screens rank (the learner's first; App registers it from the course record). */
  track?: import('../engine/styles').TrackId;
  /** All the learner's piano tracks (the key session opens a V item at its own track's sub-area level). */
  tracks?: readonly import('../engine/styles').TrackId[];
  /** SPEC-STANDARDS-LIBRARY v1.8: the tune take stores (Settings.tunes): the `standards` sub-area's evidence. */
  tunes?: Readonly<Record<string, import('../engine/tunes/takeStore').TuneStore>> | null;
  /** Owner 2026-12-23 (engine/selfPrior.ts): per course, the prior start of an "I play well" learner with no level test: read
   *  as the placement of the areas that have none (hollow, never earned, never stored). */
  selfPrior?: Readonly<Record<string, number>>;
}

let STORES: ProgressStores = {};
let VERSION = 0;

/** TV pass 2: hand the progress screens the synced stores (call again whenever they change; screens re-read). */
export function registerProgressStores(s: ProgressStores): void {
  STORES = { ...STORES, ...s };
  VERSION++;
}
export const progressStores = (): ProgressStores => STORES;

/** The sources of one course from the synced progress and the registered stores. */
export function sourcesOf(progress: Pick<Progress, 'drillItems' | 'vocal'>, improvGated?: boolean): ProgressSources {
  // the registered track list is the learner's record (trackLevels reads it); one view ranks one track (`track`)
  const { tracks, selfPrior, areaLeft: _left, ...stores } = STORES;
  const axis = stores.axis ? withSelfPrior(stores.axis, selfPrior) : stores.axis;
  return { items: progress.drillItems ?? {}, vocalPassed: progress.vocal?.passed ?? [], vocalTakes: progress.vocal?.takes ?? [], improvGated, ...stores, axis, ...(tracks?.length === 1 ? { sole: true } : {}) };
}

/** The improvisation area's row of a course (owner Q2 2026-12-13: what the studio level and the need signal read, in
 *  place of the retired per-level best scores); undefined where the course has none or it cannot be derived. */
/** Owner 2026-12-20: the level the Improvisation studio works from — its sub-area's own (Lines: the studio plays lines over
 *  changes), the area's only where Lines has no level yet. A strong Lines sub-area is not held to the area's minimum. Both
 *  are the WORKING level (engine/workingLevel.ts: practice or placement, the higher). */
export const studioSubLevel = (row: WorkingRow | undefined): number | null => subWorking(row, 'lines') ?? areaWorking(row);

/** The learner's own practice levels of a course: per sub-area (the area rows' `subs`: practice passes only, never a placement)
 *  and per area (the area level). The level test reads them (levelTest/run.ts TestCtx.practice, the start's known level). */
export function practiceLevelsOf(course: CourseId, progress: Pick<Progress, 'drillItems' | 'vocal'>): { subs: Record<string, number | null>; areas: Record<string, number | null> } {
  try {
    const rows = courseView(course, sourcesOf(progress)).areas;
    return { subs: Object.assign({}, ...rows.map((a) => a.subs ?? {})), areas: Object.fromEntries(rows.map((a) => [a.area, a.level])) };
  } catch {
    return { subs: {}, areas: {} };
  }
}

export function improvAreaOf(course: CourseId, progress: Pick<Progress, 'drillItems' | 'vocal'>): import('../engine/progressView').AreaRow | undefined {
  try {
    return courseView(course, sourcesOf(progress)).areas.find((a) => a.area === 'improv');
  } catch {
    return undefined;
  }
}

/** The course's current Reading tier: the Sight-reading row's WORKING level (its own level or the placement, the higher;
 *  progressView `readingArea`, the registered stores); null = not measured and not placed yet. The daily sight dose reads at this tier and one above (SPEC-REPERTOIRE-READING §4.3). */
export function readingTierOf(course: CourseId, items: Progress['drillItems'], now?: number): number | null {
  try {
    const row = readingArea(course, { ...STORES, items: items ?? {}, ...(now !== undefined ? { now } : {}) });
    return workingLevel(row?.level, subWorking(row, 'reading') ?? row?.placed);
  } catch {
    return null;
  }
}

/** One course's view model, memoised on the stores it reads. */
export function useCourseView(course: CourseId, progress: Pick<Progress, 'drillItems' | 'vocal'>, improvGated?: boolean): CourseViewModel {
  const items = progress.drillItems;
  const vocal = progress.vocal;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => courseView(course, sourcesOf({ drillItems: items, vocal }, improvGated)), [course, items, vocal, improvGated, VERSION]);
}

/** SPEC-MULTI-TRACK §0 (MT3): the one person-level read of a course — the S level and every chosen track, in the
 *  learner's order (main first). A course without tracks is one entry with no S line. Memoised on the stores. */
export function trackLevelsOf(course: CourseId, progress: Pick<Progress, 'drillItems' | 'vocal'>): TrackLevelsView {
  return trackLevels(course, sourcesOf(progress), hasTracks(course) ? (STORES.tracks ?? []) : []);
}
export function useTrackLevels(course: CourseId, progress: Pick<Progress, 'drillItems' | 'vocal'>): TrackLevelsView {
  const items = progress.drillItems;
  const vocal = progress.vocal;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => trackLevelsOf(course, { drillItems: items, vocal }), [course, items, vocal, VERSION]);
}

/** THE next step of a course (engine/nextStep.ts), one per track, the main track first: the one read every screen that says
 *  what to do next uses (the level card, the skill map, What's next, the track week, Today). Memoised on the stores. */
export function useNextSteps(course: CourseId, progress: Pick<Progress, 'drillItems' | 'vocal'>, improvGated?: boolean): TrackNext[] {
  const tv = useTrackLevels(course, progress);
  const view = useCourseView(course, progress, improvGated);
  return useMemo(() => nextSteps(tv, view.areas), [tv, view]);
}

/** Each course's shown level (CourseLevels, Profile): null while none is shown (no majority yet, or no level source). */
export function courseLevelsOf(courses: CourseId[], progress: Pick<Progress, 'drillItems' | 'vocal'>): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const c of courses) {
    const v = courseView(c, sourcesOf(progress));
    out[c] = v.interim ? null : v.level.level;
  }
  return out;
}

/** PM §2.10 `course_levels` v2, the payload friends, Compare and the teacher read: `{ [course]: { l?, u?, a: { [axis]:
 *  AreaRec } } }`. A course with no level source yet (Ear §3.6 interim) is omitted, never sent as a level. Replaces the
 *  old pp–ff names (courseSocial.courseLevels), which the v2 readers show as no level. */
export function courseLevelsPayloadOf(courses: CourseId[], progress: Pick<Progress, 'drillItems' | 'vocal'>): Record<string, CourseLevelRecV3> {
  const rows: PayloadCourse[] = [];
  const riseOf = (ups: readonly { area: string; at: string }[]) => ups.filter((u) => u.area === '*').reduce<string | null>((m, u) => (!m || u.at > m ? u.at : m), null);
  for (const c of courses) {
    const src = sourcesOf(progress);
    const v = courseView(c, src);
    if (v.interim) continue;
    // SPEC-MULTI-TRACK §4.3 (v3): a course with tracks sends each track (trackLevels, the one engine call) and the S
    // level; `l` / `a` stay the higher track's for v2 readers
    const ts = hasTracks(c) && STORES.tracks?.length ? trackLevels(c, src, STORES.tracks) : null;
    if (ts && ts.tracks.length) {
      const per = ts.tracks.map((x) => ({ track: x.track, level: x.level, lastUp: riseOf(courseView(c, { ...src, track: x.track }).levelUps), areas: x.areas }));
      const top = per.reduce((a, b) => ((b.level ?? -1) > (a.level ?? -1) ? b : a));
      rows.push({ course: c, level: top.level, lastUp: top.lastUp, areas: top.areas, shared: ts.shared.level, tracks: per });
      continue;
    }
    rows.push({ course: c, level: v.level.level, lastUp: riseOf(v.levelUps), areas: v.areas });
  }
  return courseLevelsPayload(rows);
}

/** SPEC-PRACTICE-BY-SUBAREA §3.3 (B3): the piano key session's gate per sub-area: the learner's WORKING level in it (practice, or
 *  the level the test placed it at, the higher: engine/workingLevel.ts), else one under its area's level, never under the self-report floor `placed`.
 *  Owner 2026-12-20: a sub-area above its area keeps its own level. Memoised on the items and the registered stores (the
 *  key session, the matrix and the key page read the same gates). Null when the course view cannot be built. */
/** A course view is being built (keySubGates): the known-levels provider never starts a second one inside it. */
let knownBusy = false;
let gatesMemo: { items: unknown; v: number; placed: number | null; now: number | null; g: SubGates | null; lefts: KeysLeft[] } | null = null;
/** `now` (ms) is the caller's clock for the idle decay of the reached tempos (the daily plan passes its day's noon, so a
 *  fixed day gives the same gates whatever the wall clock reads); absent = the wall clock. */
export function keySubGates(items: Progress['drillItems'], placed?: number | null, now?: number): SubGates | undefined {
  const p = placed ?? null;
  const n = now ?? null;
  if (gatesMemo && gatesMemo.items === items && gatesMemo.v === VERSION && gatesMemo.placed === p && gatesMemo.now === n) return gatesMemo.g ?? undefined;
  let g: SubGates | null = null;
  const lefts: KeysLeft[] = [];
  const wasBusy = knownBusy;
  knownBusy = true;
  try {
    // the gates read the main track's own rows; every other track's V gates below (byTrack)
    const v = courseView(SUB_COURSE, { ...sourcesOf({ drillItems: items, vocal: undefined }), ...(now !== undefined ? { now } : {}) });
    const sub = new Map<PianoSubId, number | null>();
    const area = new Map<string, number | null>();
    const placedSub = new Map<PianoSubId, number>();
    const placedRest = new Map<PianoSubId, number>();
    for (const r of v.areas) {
      area.set(r.def.id, r.level);
      if (r.keys) lefts.push(r.keys.left);
      for (const [k, x] of Object.entries(r.subs ?? {})) sub.set(k as PianoSubId, x ?? null);
      for (const [k, x] of Object.entries(r.placedSubs ?? {})) placedSub.set(k as PianoSubId, x as number);
      for (const [k, x] of Object.entries(r.placedRest ?? {})) placedRest.set(k as PianoSubId, x as number);
    }
    g = subGatesFrom({ subLevel: (s) => sub.get(s), areaLevel: (a: PianoAreaId) => area.get(a), placedSub: (s) => placedSub.get(s), placedRest: (s) => placedRest.get(s), placed: p });
    // SPEC-TRACKS §3, §5: a second track's V sub-areas open at that track's own level
    for (const t of (STORES.tracks ?? []).filter((x) => x !== (STORES.track ?? 'jazz'))) {
      const vt = courseView(SUB_COURSE, { ...sourcesOf({ drillItems: items, vocal: undefined }), track: t, ...(now !== undefined ? { now } : {}) });
      const subT = new Map<PianoSubId, number | null>();
      const areaT = new Map<string, number | null>();
      for (const r of vt.areas) {
        areaT.set(r.def.id, r.level);
        for (const [k, x] of Object.entries(r.subs ?? {})) subT.set(k as PianoSubId, x ?? null);
      }
      const gt = subGatesFrom({ subLevel: (s) => subT.get(s), areaLevel: (a: PianoAreaId) => areaT.get(a), placedSub: (s) => placedSub.get(s), placedRest: (s) => placedRest.get(s), placed: p });
      g.byTrack = { ...(g.byTrack ?? {}), [t]: Object.fromEntries(subAreasOf(SUB_COURSE).filter((s) => SUB_SCOPE[s.id].kind === 'V').map((s) => [s.id, gt[s.id]])) };
    }
  } catch {
    g = null;
  } finally {
    knownBusy = wasBusy;
  }
  gatesMemo = { items, v: VERSION, placed: p, now: n, g, lefts };
  return g ?? undefined;
}

/** SPEC-CONTENT-PREREQ A.1: the known levels per sub-area (placed, practice) for the one "learned" engine (known.ts), read
 *  from the gates' memo — one object per gates value, so the readers' memos (closedSteps) key on it. The provider never
 *  builds a course view inside one (a reader called while the view is built sees no levels: evidence only). The screens
 *  call this (it builds the view once per items); the engine's provider is knownLevelsBuilt (read-only). */
let knownMemo: { g: SubGates | null; lv: KnownLevels | null } | null = null;
const levelsOfMemo = (): KnownLevels | null => {
  const g = gatesMemo?.g ?? null;
  if (!knownMemo || knownMemo.g !== g) knownMemo = { g, lv: knownLevelsOf(g) };
  return knownMemo.lv;
};
export function knownLevelsNow(items: Progress['drillItems']): KnownLevels | null {
  if (gatesMemo && gatesMemo.items === items && gatesMemo.v === VERSION) return levelsOfMemo();
  if (knownBusy) return gatesMemo ? levelsOfMemo() : null;
  knownBusy = true;
  try {
    keySubGates(items, gatesMemo?.placed ?? null, gatesMemo?.now ?? undefined);
  } finally {
    knownBusy = false;
  }
  return levelsOfMemo();
}
/** The engine readers' provider (the 'needs' edges, closed steps, EAR_PREREQ): read-only — the levels of the course view
 *  already built for these items, else none (evidence only). It never builds one: a hub gate or a matrix step must stay a
 *  few ms (drillsFreeze), and the screens build the view first (knownLevelsNow) before the readers run in that render. */
export function knownLevelsBuilt(items: unknown): KnownLevels | null {
  return gatesMemo && gatesMemo.items === items && gatesMemo.v === VERSION ? levelsOfMemo() : null;
}
registerKnownLevels(knownLevelsBuilt);

/** B3 §3.4 the piano's key suggestion rank for a row (major / minor) — keySuggestRank over the area rows' key lines
 *  (required keys not passed yet first, then fading). Read with keySubGates' memo (one course view per items). */
export function keyPreferOf(items: Progress['drillItems'], minor: boolean): (root: number) => number {
  const m0 = gatesMemo as { items: unknown; placed: number | null; now: number | null } | null;
  keySubGates(items, m0 && m0.items === items ? m0.placed : null, m0 && m0.items === items ? m0.now ?? undefined : undefined);
  const rank = keySuggestRank(gatesMemo?.lefts ?? []);
  return (root) => rank({ pc: root, minor });
}
