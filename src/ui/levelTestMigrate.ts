// The level test's migration (docs/SPEC-LEVEL-TEST.md v2.12 §12; SPEC-PLACEMENT v3.13 §9.6), at the build's first
// start, once per device: local, no users, no notices. Every record it writes is deterministic (its `at` is the
// course's last test time, else PROGRESS_EPOCH), so a second run, or another device's run, merges to the same rows.
//
//   1. `drillStart` → the starts rows' `base` (merged by max); `startsOf(rows, settings.drillStart)` already folds the
//      legacy start as the base, so only the rows are written here.
//   2. `placedTier` seed per tested instrument / voice course (`migratePlacedTier`, src 'migrated', a prior) and the old
//      Ear placement (`migrateEarPlacedTier`, from the latest placement row's set items, else the set events).
//   3. Mark days: every ladder step the starts place gets the migration day.
//   4. The ticked rows (§6.3, §12 step 3): every ✓ a course's path shows now — the active course from its live facts, every
//      other course in `pathFactsBy` with the live active facts in `otherDone` — keyed by `tickKey` (`tickSeedRows`).

import { buildPath } from '../engine/path';
import { newlyTicked, pathInputFrom } from './Path';
import type { CourseId } from '../engine/courses';
import { levelTested } from '../engine/courseStart';
import { testFamilies } from '../engine/testUnits';
import { migrateEarPlacedTier, type EarSet } from '../engine/earPlacedTier';
import { PLACEMENT_EVIDENCE } from '../engine/placement';
import { familiesOfStrand, instrumentOfCourse, migratePlacedTier } from '../engine/testPlacement';
import { voiceStrands } from '../engine/voiceLevelTest';
import { tracksOf, type TrackSettings } from '../engine/styleFocus';
import { axisStoreRow, mergeAxisRows, type AxisRow } from '../storage/axisRows';
import { PROGRESS_EPOCH, type Progress, type Settings } from '../storage/progress';
import { dayNumber, daysOf, daysRows, startsRows } from '../storage/testRows';
import { startsOfV2, voicePlacedAll } from '../storage/drillStarts';
import { instOfFamily, placedStepIds } from './levelTestWrite';

const COURSES: CourseId[] = ['keys', 'guitar', 'bass', 'drums', 'voice'];
const FLAG = 'toneturn.levelTestMigrated.v1';

/** The rows the migration adds (pure); null when there is nothing to add. */
export function levelTestMigrationRows(p: Progress, s: Pick<Settings, 'drillStart' | 'voiceRange'> & TrackSettings, today: string): Record<string, AxisRow> | null {
  const legacy = s.drillStart ?? {};
  let rows: Record<string, AxisRow> = {};
  // 1. the legacy starts as bases
  // SPEC-VOICE-2 §6.2: step 1 keeps `instOfFamily` (voice bases are old places: v1 rows only, never `ax:voice2`)
  rows = mergeAxisRows(rows, startsRows({}, instOfFamily, legacy)) ?? rows;
  const withBases = mergeAxisRows(p.axisRows, rows);
  const starts = startsOfV2(withBases, legacy);
  const placedV = voicePlacedAll(withBases, legacy);
  // 2. the placedTier seed: a prior with a deterministic `at`, so every measured record beats it in the merge
  for (const c of COURSES) {
    if (!levelTested(c, p.testsDone, Object.keys(legacy))) continue;
    let own: Set<string>;
    if (c === 'voice') {
      if (!s.voiceRange) continue;
      own = new Set(voiceStrands(s.voiceRange).flatMap(familiesOfStrand));
    } else {
      if (!instrumentOfCourse(c)) continue;
      // SPEC-LEVEL-TEST-ADAPTIVE §12: the families of the course's test units (the strands are gone)
      own = testFamilies(c, { tracks: tracksOf(s, c).tracks });
    }
    const mine = Object.fromEntries(Object.entries(starts).filter(([f]) => own.has(f)));
    const seed = migratePlacedTier(c, mine, own, p.testsAt?.[c] ?? `${PROGRESS_EPOCH}T00:00:00.000Z`, c === 'voice' ? placedV : undefined);
    if (Object.keys(seed).length) rows = mergeAxisRows(rows, axisStoreRow(c, { placedTier: seed })) ?? rows;
  }
  // the old Ear placement (§9.6): the latest placement row's set items, else each skill's latest set event
  {
    const row = [...p.history].filter((r) => r.lessonId === 'placement').sort((a, b) => (a.completedAt < b.completedAt ? 1 : -1))[0];
    let sets: EarSet[] = [];
    let at: string | undefined = row?.completedAt;
    if (row) sets = (row.items ?? []).filter((it) => typeof it.set === 'number').map((it) => ({ skill: it.skill, rating: it.set!, asked: it.asked ?? (it.setN === undefined || it.setN >= PLACEMENT_EVIDENCE.follow ? 1 : 0), derived: it.setN === PLACEMENT_EVIDENCE.derived }));
    else {
      const latest = new Map<string, { rating: number; setN?: number; at: string }>();
      for (const e of p.ratingEvents ?? []) if (typeof e.set === 'number' && e.at && (!latest.has(e.skill) || latest.get(e.skill)!.at < e.at)) latest.set(e.skill, { rating: e.set, setN: e.setN, at: e.at });
      sets = [...latest.entries()].map(([skill, x]) => ({ skill, rating: x.rating, asked: x.setN === undefined || x.setN >= PLACEMENT_EVIDENCE.follow ? 1 : 0, derived: x.setN === PLACEMENT_EVIDENCE.derived }));
      at = [...latest.values()].map((x) => x.at).sort().pop();
    }
    if (sets.length && at) {
      const seed = migrateEarPlacedTier(sets, at);
      if (Object.keys(seed).length) rows = mergeAxisRows(rows, axisStoreRow('ear', { placedTier: seed })) ?? rows;
    }
  }
  // 3. mark days for the steps the starts place
  const marks = daysOf(p.axisRows, 'marks');
  const fresh = placedStepIds(starts).filter((id) => marks[id] === undefined);
  if (fresh.length) rows = mergeAxisRows(rows, daysRows('marks', fresh, dayNumber(today))) ?? rows;
  const merged = mergeAxisRows(p.axisRows, rows);
  return JSON.stringify(merged) === JSON.stringify(p.axisRows) ? null : rows;
}

/**
 * §6.3 / §12 step 3: the ticked rows seeded from every course's current view (pure; null when nothing is new). A course
 * other than the active one is built from its parked facts, with the active course's LIVE facts in `pathFactsBy` (never
 * the stale parked copy).
 */
export function tickSeedRows(p: Progress, s: Settings, today: string): Record<string, AxisRow> | null {
  const active = (s.activeCourse ?? 'ear') as CourseId;
  const have = new Set(Object.keys(daysOf(p.axisRows, 'ticked')));
  const keys = new Set<string>();
  const courses: CourseId[] = [active, ...(Object.keys(s.pathFactsBy ?? {}) as CourseId[]).filter((c) => c !== active)];
  for (const c of courses) {
    const sc: Settings = c === active ? s : { ...s, activeCourse: c, pathFacts: s.pathFactsBy?.[c], pathKeep: s.pathKeepBy?.[c], pathFactsBy: { ...(s.pathFactsBy ?? {}), [active]: s.pathFacts } };
    try {
      for (const k of newlyTicked(c, buildPath(pathInputFrom(sc, p)), have)) keys.add(k);
    } catch {
      /* a course whose path cannot build here: its ✓ is written when its path is shown */
    }
  }
  return keys.size ? daysRows('ticked', [...keys], dayNumber(today)) : null;
}

const TICK_FLAG = 'toneturn.tickSeed.v1';
export function tickSeedDue(): boolean {
  try {
    return localStorage.getItem(TICK_FLAG) !== '1';
  } catch {
    return false;
  }
}
export function markTickSeeded(): void {
  try {
    localStorage.setItem(TICK_FLAG, '1');
  } catch {
    /* private mode */
  }
}

/** Once per device (a flag in localStorage); the rows are idempotent, so a lost flag only repeats the same merge. */
export function levelTestMigrationDue(): boolean {
  try {
    return localStorage.getItem(FLAG) !== '1';
  } catch {
    return false;
  }
}
export function markLevelTestMigrated(): void {
  try {
    localStorage.setItem(FLAG, '1');
  } catch {
    /* private mode */
  }
}
