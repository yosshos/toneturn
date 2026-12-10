// The progress screens' one data hook (docs/SPEC-PROGRESS-MODEL.md §6): a course's area rows and course level from the
// synced progress, through engine/progressView.ts. The TV pass-2 stores (`ax:<course>:store`, the Ear trial and round
// logs, the level-up log) are registered here once their writers exist: `registerProgressStores({ axis, earTrials,
// earRounds, levelUps })`. Until then every screen runs on the fallbacks progressView.ts documents (Stage A from
// today's items, the Ear §3.6 interim, no level-up moment).

import { useMemo } from 'react';
import { courseView, readingArea, type CourseViewModel, type ProgressSources } from '../engine/progressView';
import { courseLevelsPayload, type AreaRec } from '../engine/progressModel';
import type { AxisStore, EarRoundStore, EarTrialStore, LevelUpLog } from '../engine/progressSources';
import type { CourseId } from '../engine/courses';
import type { RepPieceLike } from '../engine/repertoireArea';
import type { Progress } from '../storage/progress';

export interface ProgressStores {
  axis?: AxisStore | null;
  earTrials?: EarTrialStore | null;
  earRounds?: EarRoundStore | null;
  levelUps?: LevelUpLog | null;
  deviceId?: string;
  /** The stored pieces (ui/pieceProgress.ts): the Repertoire area's evidence (SPEC-REPERTOIRE-READING §2.6). */
  pieces?: readonly RepPieceLike[] | null;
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
  return { items: progress.drillItems ?? {}, vocalPassed: progress.vocal?.passed ?? [], vocalTakes: progress.vocal?.takes ?? [], improvGated, ...STORES };
}

/** The course's current Reading tier: the Sight-reading row's level (progressView `readingArea`, the registered stores);
 *  null = not measured yet. The daily sight dose reads at this tier and one above (SPEC-REPERTOIRE-READING §4.3). */
export function readingTierOf(course: CourseId, items: Progress['drillItems'], now?: number): number | null {
  try {
    return readingArea(course, { ...STORES, items: items ?? {}, ...(now !== undefined ? { now } : {}) })?.level ?? null;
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
export function courseLevelsPayloadOf(courses: CourseId[], progress: Pick<Progress, 'drillItems' | 'vocal'>): Record<string, { l?: number; u?: string; a: Record<string, AreaRec> }> {
  const rows = [];
  for (const c of courses) {
    const v = courseView(c, sourcesOf(progress));
    if (v.interim) continue;
    const rise = v.levelUps.filter((u) => u.area === '*').reduce<string | null>((m, u) => (!m || u.at > m ? u.at : m), null);
    rows.push({ course: c, level: v.level.level, lastUp: rise, areas: v.areas });
  }
  return courseLevelsPayload(rows);
}
