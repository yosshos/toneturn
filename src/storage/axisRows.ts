// The `ax:` rows (SPEC-SKILL-MAP §4.8, SPEC-PROGRESS-MODEL §2.8 / §3.2a / §3.3, SPEC-TEACHER-VIEW §4.2.2 M8): the carrier
// the progress model's store interfaces read (engine/progressSources.ts: EarTrialStore, EarRoundStore, AxisStore,
// LevelUpLog). Locally they live in `Progress.axisRows: Record<rowId, AxisRow>`; every merge is a union or a max, so it
// is idempotent and order-free (a stale device's copy loses nothing). Pure: the store's `recordAxisRows` writes them in
// one section, `axisReaders(p)` gives the four interfaces over a progress object.
//
// Rows:
//   • `ax:ear:log:trial:<area>:<t>[:<n>]` — Ear trials (union by id, `mergeEarTrials`);
//   • `ax:ear:log:round:<area>` — promotion rounds (`mergeRounds`) and their compaction summaries (union by area|t);
//   • `ax:<course>:store` — rankHW / shownHW (max per area), barHW (the higher bar), courseHW (`mergeCourseHW`), the
//     sticky passes per area (`mergePassRecords`) and `placedTier` (LT's prior / measured rule, below);
//   • `ax:<course>:log:level` — LevelUp records (`mergeLevelUps`; never trimmed).
// Sync: these rows travel in `toneturn_drill_items` (SM §4.8) once drillSync pushes / pulls `ax:` ids (SM phase 2b);
// until then they are this device's, kept through `rebuildProgress` and `mergeSynced` like the drill items.

import { mergeEarTrials, mergeRounds, trialRowId, roundRowId, type EarArea, type EarRound, type EarRoundSummary, type EarTrial } from '../engine/earLevel';
import { mergeCourseHW, mergeHW, mergeLevelUps, type CourseHW, type LevelUp } from '../engine/progressModel';
import { mergePassRecords, type AxisPass } from '../engine/axisRank';
import type { CourseId } from '../engine/courses';
import type { AxisStore, EarRoundStore, EarTrialStore, LevelUpLog } from '../engine/progressSources';

/** A placed start record (LT `placedTier[area]`): measured (`test`, `n1l`) or a prior (`migrated`, `self`, `teacher`). */
export interface PlacedRec {
  t: number;
  src: 'test' | 'n1l' | 'migrated' | 'self' | 'teacher';
  /** ISO time. */
  at: string;
}
export const isPrior = (r: Pick<PlacedRec, 'src'>): boolean => r.src === 'migrated' || r.src === 'self' || r.src === 'teacher';

export interface AxisStoreRow {
  kind: 'store';
  rankHW?: Record<string, number>;
  shownHW?: Record<string, number>;
  barHW?: Record<string, { next: number; into: number }>;
  courseHW?: CourseHW;
  passes?: Record<string, AxisPass[]>;
  placedTier?: Record<string, PlacedRec>;
}
export type AxisRow =
  | { kind: 'trials'; trials: EarTrial[] }
  | { kind: 'rounds'; rounds: EarRound[]; summaries?: EarRoundSummary[] }
  | AxisStoreRow
  | { kind: 'levels'; ups: LevelUp[] };

export const axisStoreRowId = (course: CourseId): string => `ax:${course}:store`;
export const levelLogRowId = (course: CourseId): string => `ax:${course}:log:level`;

/** LT `mergePlaced`: a measured record always beats a prior; among measured or among priors the latest `at` wins. */
export function mergePlaced(a: PlacedRec | undefined, b: PlacedRec | undefined): PlacedRec | undefined {
  if (!a) return b;
  if (!b) return a;
  if (isPrior(a) !== isPrior(b)) return isPrior(a) ? b : a;
  return b.at > a.at || (b.at === a.at && JSON.stringify(b) > JSON.stringify(a)) ? b : a;
}

const maxMap = (a: Record<string, number> | undefined, b: Record<string, number> | undefined): Record<string, number> | undefined => {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = mergeHW(out[k], v) ?? v;
  return out;
};
const barRank = (x: { next: number; into: number }) => x.next + Math.max(0, Math.min(1, x.into));
function mergeStore(a: AxisStoreRow, b: AxisStoreRow): AxisStoreRow {
  const barHW = { ...(a.barHW ?? {}) };
  for (const [k, v] of Object.entries(b.barHW ?? {})) if (!barHW[k] || barRank(v) > barRank(barHW[k])) barHW[k] = v;
  const passes: Record<string, AxisPass[]> = { ...(a.passes ?? {}) };
  for (const [k, v] of Object.entries(b.passes ?? {})) passes[k] = mergePassRecords(passes[k] ?? [], v);
  const placedTier: Record<string, PlacedRec> = { ...(a.placedTier ?? {}) };
  for (const [k, v] of Object.entries(b.placedTier ?? {})) placedTier[k] = mergePlaced(placedTier[k], v)!;
  const courseHW = mergeCourseHW(a.courseHW, b.courseHW);
  const rankHW = maxMap(a.rankHW, b.rankHW);
  const shownHW = maxMap(a.shownHW, b.shownHW);
  return {
    kind: 'store',
    ...(rankHW ? { rankHW } : {}),
    ...(shownHW ? { shownHW } : {}),
    ...(Object.keys(barHW).length ? { barHW } : {}),
    ...(courseHW ? { courseHW } : {}),
    ...(Object.keys(passes).length ? { passes } : {}),
    ...(Object.keys(placedTier).length ? { placedTier } : {}),
  };
}

const mergeSummaries = (a: readonly EarRoundSummary[] = [], b: readonly EarRoundSummary[] = []): EarRoundSummary[] => {
  const m = new Map<string, EarRoundSummary>();
  for (const s of [...a, ...b]) {
    const k = `${s.area}|${s.t}`;
    const cur = m.get(k);
    if (!cur || JSON.stringify(s) > JSON.stringify(cur)) m.set(k, s);
  }
  return [...m.values()];
};

/** One row's merge (same id on both sides); rows of different kinds keep `a` (never happens for a well-formed id). */
export function mergeAxisRow(a: AxisRow | undefined, b: AxisRow | undefined): AxisRow | undefined {
  if (!a) return b;
  if (!b || a.kind !== b.kind) return a;
  if (a.kind === 'trials' && b.kind === 'trials') return { kind: 'trials', trials: mergeEarTrials(a.trials, b.trials) };
  if (a.kind === 'rounds' && b.kind === 'rounds') {
    const summaries = mergeSummaries(a.summaries, b.summaries);
    return { kind: 'rounds', rounds: mergeRounds(a.rounds, b.rounds), ...(summaries.length ? { summaries } : {}) };
  }
  if (a.kind === 'levels' && b.kind === 'levels') return { kind: 'levels', ups: mergeLevelUps(a.ups, b.ups) };
  if (a.kind === 'store' && b.kind === 'store') return mergeStore(a, b);
  return a;
}

/** Two row sets' union (`Progress.axisRows`' merge class: `merge`). */
export function mergeAxisRows(a: Record<string, AxisRow> | undefined, b: Record<string, AxisRow> | undefined): Record<string, AxisRow> | undefined {
  if (!a) return b;
  if (!b) return a;
  const out: Record<string, AxisRow> = { ...a };
  for (const [id, r] of Object.entries(b)) out[id] = mergeAxisRow(out[id], r)!;
  return out;
}

// ------------------------------------------------------------------ row builders (what the writers hand to the store)

/** Ear trials grouped into their rows (`ax:ear:log:trial:<area>:<t>`), `cold` set over each row (a row's first write
 *  is stored as built, so it must already carry the contrast rule; later merges re-evaluate it over the union). */
export function earTrialRows(trials: readonly EarTrial[]): Record<string, AxisRow> {
  const by: Record<string, EarTrial[]> = {};
  for (const x of trials) (by[trialRowId(x.area, x.t)] ??= []).push(x);
  const out: Record<string, AxisRow> = {};
  for (const [id, xs] of Object.entries(by)) out[id] = { kind: 'trials', trials: mergeEarTrials([], xs) };
  return out;
}
export const earRoundRow = (area: EarArea, rounds: readonly EarRound[], summaries: readonly EarRoundSummary[] = []): Record<string, AxisRow> => ({
  [roundRowId(area)]: { kind: 'rounds', rounds: [...rounds], ...(summaries.length ? { summaries: [...summaries] } : {}) },
});
export const axisStoreRow = (course: CourseId, row: Omit<AxisStoreRow, 'kind'>): Record<string, AxisRow> => ({ [axisStoreRowId(course)]: { kind: 'store', ...row } });
export const levelUpRow = (course: CourseId, ups: readonly LevelUp[]): Record<string, AxisRow> => ({ [levelLogRowId(course)]: { kind: 'levels', ups: [...ups] } });

/**
 * TV §4.2.2 (M8): the teacher's placed starts folded into `ax:<course>:store.placedTier` as `{ t, src: 'teacher', at }`,
 * only for areas that are known axes of the course (`tierOf` gives the level's tier; null skips), one record per area
 * whoever set it. A prior: the first measured record replaces it, it never replaces a measured one, the latest `at`
 * wins among priors (`mergePlaced`). The RPC stores milliseconds; the fold keeps `new Date(at).toISOString()`.
 */
export function foldTeacherStarts(
  starts: readonly { course: CourseId; area: string; level: number; at: string }[],
  knownAxes: (course: CourseId) => readonly string[],
  tierOf: (course: CourseId, area: string, level: number) => number | null,
): Record<string, AxisRow> {
  let out: Record<string, AxisRow> = {};
  for (const s of starts) {
    if (!knownAxes(s.course).includes(s.area)) continue;
    const t = tierOf(s.course, s.area, s.level);
    const ms = Date.parse(s.at);
    if (t === null || !Number.isFinite(ms)) continue;
    out = mergeAxisRows(out, axisStoreRow(s.course, { placedTier: { [s.area]: { t, src: 'teacher', at: new Date(ms).toISOString() } } }))!;
  }
  return out;
}

// ------------------------------------------------------------------ the readers (engine/progressSources.ts interfaces)

export type AxisReaders = EarTrialStore & EarRoundStore & AxisStore & LevelUpLog;

/** The four store interfaces over a progress object's `axisRows`. */
export function axisReaders(rows: Record<string, AxisRow> | undefined): AxisReaders {
  const all = Object.entries(rows ?? {});
  const store = (c: CourseId): AxisStoreRow | null => {
    const r = rows?.[axisStoreRowId(c)];
    return r && r.kind === 'store' ? r : null;
  };
  return {
    trials: (area) => all.flatMap(([id, r]) => (r.kind === 'trials' && id.startsWith('ax:ear:log:trial:') ? r.trials : [])).filter((x) => !area || x.area === area),
    rounds: (area) => all.flatMap(([, r]) => (r.kind === 'rounds' ? r.rounds : [])).filter((x) => !area || x.area === area),
    summaries: () => all.flatMap(([, r]) => (r.kind === 'rounds' ? (r.summaries ?? []) : [])),
    rankHW: (c, a) => store(c)?.rankHW?.[a] ?? null,
    shownHW: (c, a) => store(c)?.shownHW?.[a] ?? null,
    barHW: (c, a) => store(c)?.barHW?.[a] ?? null,
    courseHW: (c) => store(c)?.courseHW ?? null,
    placedTier: (c, a) => store(c)?.placedTier?.[a]?.t ?? null,
    passes: (c, a) => store(c)?.passes?.[a] ?? [],
    levelUps: (c) => {
      const r = rows?.[levelLogRowId(c)];
      return r && r.kind === 'levels' ? r.ups : [];
    },
  };
}
