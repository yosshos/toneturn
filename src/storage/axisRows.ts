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
//   • `ax:<course>:log:level` — LevelUp records (`mergeLevelUps`; never trimmed);
//   • `ax:<course>:log:sub` — the sub-areas' LevelUp records (`mergeSubUps`; never trimmed; the row exists from the first write);
//   • `ax:<course>:log:improv` — the studio's block takes (SPEC-SKILLS-FIX §3.1; union by takeId, newest 200);
//   • `ax:<course>:log:round:<area>` (instruments and voice; improvisation's too, SKILLS-FIX §1.6, §3.4) — the announced
//     round records (kind `recs`; `mergeRoundRecords`: union by id, status passed > failed > closed > abandoned > open,
//     takes unioned; a row stored as `irounds` before the one record row is read as `recs`);
//   • `ax:<inst>:starts:4:<k>` — the level test's start outcomes per family (SPEC-LEVEL-TEST §5.2; testRows.ts);
//   • `ax:all:ticked:8:<k>` / `ax:all:marks:8:<k>` — the durable ✓ and the Placed mark days (§6.1, §6.3; testRows.ts);
//   • `ax:all:dayc:<day>` — the day plan record and the day credit log (SPEC-CROSS-MODULE-CREDIT §2.5; engine/dayCredit.ts
//     `mergeDayCredit`: the plan by rev / created, the log by union with the whole row of larger ms).
// Sync (SM §4.8 phase 2b): these rows travel in `toneturn_drill_items` beside the drill items (cloud/drillSync.ts
// `pushAxisRows` / the `ax:` branch of `pullDrillItems`); no server change. Every store write and every pulled merge runs
// `normalizeAxisRows`: the Ear trials of one (area, t) are unioned over all their shards, kept by `retainTrials`, `cold`
// re-marked over the union, and re-sharded by a hash of the trial id at 22 KB (the shard count never shrinks, so no
// shard is orphaned); round rows fold finals older than 365 days into summaries that carry `upTo` (a copy of a folded
// record arriving later is not counted twice). A row over 24 KB is refused by the push with a logged error, never dropped.

import { compactRounds, markCold, mergeEarTrials, mergeRound, mergeRounds, retainTrials, RETRY_WINDOW_MS, trialRowId, roundRowId, type EarArea, type EarRound, type EarRoundSummary, type EarTrial } from '../engine/earLevel';
import { mergeCourseHW, mergeHW, mergeLevelUps, mergeSubUps, type CourseHW, type LevelUp } from '../engine/progressModel';
import { mergePassRecords, type AxisPass } from '../engine/axisRank';
import type { CourseId } from '../engine/courses';
import type { AxisStore, EarRoundStore, EarTrialStore, ImprovStore, LevelUpLog, TrackHW } from '../engine/progressSources';
import { isGone, mergePlaced, placedT, type PlacedRec } from '../engine/placedRec';
import { fnv1a32, mergeDaysRow, mergeStartsRow, type DaysRow, type StartsRow } from './testRows';
import { mergeImprovLog, type ImprovLogEntry } from '../engine/improvEvidence';
import { mergeRoundRecords, roundKindOf, type RoundRecord } from '../engine/promotion';
import { mergeDayCredit, type DayCreditDay } from '../engine/dayCredit';
import { earAreaRead, earAreaStoredIds } from '../engine/earAreas';
import { EAR_TIER } from '../content/earTier';

/** A placed start record (LT `placedTier[area]`, SPEC-LEVEL-TEST §4.5): engine/placedRec.ts. */
export { isGone, isMeasured, isPrior, mergePlaced, placedT, type GoneRec, type LiveRec, type PlacedRec } from '../engine/placedRec';

export interface AxisStoreRow {
  kind: 'store';
  rankHW?: Record<string, number>;
  shownHW?: Record<string, number>;
  barHW?: Record<string, { next: number; into: number }>;
  courseHW?: CourseHW;
  passes?: Record<string, AxisPass[]>;
  placedTier?: Record<string, PlacedRec>;
  /** SPEC-MULTI-TRACK §4.1 item 1: each track's own high-waters (a course with tracks). The course-wide `shownHW` /
   *  `courseHW` above stay the higher track's, for old app versions only (§4.3); new readers read the track's own. */
  tracks?: Record<string, TrackHW>;
}
export type AxisRow =
  | { kind: 'trials'; trials: EarTrial[] }
  | { kind: 'rounds'; rounds: EarRound[]; summaries?: EarRoundSummary[] }
  | AxisStoreRow
  | { kind: 'levels'; ups: LevelUp[] }
  | { kind: 'subs'; ups: LevelUp[] }
  | { kind: 'ilog'; log: ImprovLogEntry[] }
  | { kind: 'recs'; recs: RoundRecord[] }
  | { kind: 'starts'; fams: StartsRow }
  | { kind: 'days'; days: DaysRow }
  | { kind: 'dayc'; day: DayCreditDay };

/** SPEC-CROSS-MODULE-CREDIT §2.5: the day's plan record and credit log. */
export const dayCreditRowId = (day: string): string => `ax:all:dayc:${day}`;

export const axisStoreRowId = (course: CourseId): string => `ax:${course}:store`;
export const levelLogRowId = (course: CourseId): string => `ax:${course}:log:level`;
export const subLogRowId = (course: CourseId): string => `ax:${course}:log:sub`;
export const improvLogRowId = (course: CourseId): string => `ax:${course}:log:improv`;
/** SKILLS-FIX §1.6 an instrument or voice area's round records row (Ear keeps `ax:ear:log:round:<area>`, earLevel.ts). */
export const roundRecordRowId = (course: CourseId, area: string): string => `ax:${course}:log:round:${area}`;

const maxMap = (a: Record<string, number> | undefined, b: Record<string, number> | undefined): Record<string, number> | undefined => {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = mergeHW(out[k], v) ?? v;
  return out;
};
const barRank = (x: { next: number; into: number }) => x.next + Math.max(0, Math.min(1, x.into));
const mergeBars = (a: Record<string, { next: number; into: number }> | undefined, b: Record<string, { next: number; into: number }> | undefined): Record<string, { next: number; into: number }> => {
  const out = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) if (!out[k] || barRank(v) > barRank(out[k])) out[k] = v;
  return out;
};
/** One track's high-waters merged like the course-wide ones (max per key; the higher course high-water). */
function mergeTrackHW(a: TrackHW | undefined, b: TrackHW | undefined): TrackHW {
  const rankHW = maxMap(a?.rankHW, b?.rankHW);
  const shownHW = maxMap(a?.shownHW, b?.shownHW);
  const barHW = mergeBars(a?.barHW, b?.barHW);
  const courseHW = mergeCourseHW(a?.courseHW, b?.courseHW);
  return { ...(rankHW ? { rankHW } : {}), ...(shownHW ? { shownHW } : {}), ...(Object.keys(barHW).length ? { barHW } : {}), ...(courseHW ? { courseHW } : {}) };
}
function mergeStore(a: AxisStoreRow, b: AxisStoreRow): AxisStoreRow {
  const barHW = mergeBars(a.barHW, b.barHW);
  const tracks: Record<string, TrackHW> = {};
  for (const t of new Set([...Object.keys(a.tracks ?? {}), ...Object.keys(b.tracks ?? {})])) tracks[t] = mergeTrackHW(a.tracks?.[t], b.tracks?.[t]);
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
    ...(Object.keys(tracks).length ? { tracks } : {}),
  };
}

/** Per (area, t) the summary folded up to the later moment (`upTo`: it counts every final record before it); a tie goes to
 *  the larger text, so both sides pick the same one. */
const mergeSummaries = (a: readonly EarRoundSummary[] = [], b: readonly EarRoundSummary[] = []): EarRoundSummary[] => {
  const m = new Map<string, EarRoundSummary>();
  for (const s of [...a, ...b]) {
    const k = `${s.area}|${s.t}`;
    const cur = m.get(k);
    const su = s.upTo ?? -Infinity;
    const cu = cur?.upTo ?? -Infinity;
    if (!cur || su > cu || (su === cu && stableJson(s) > stableJson(cur))) m.set(k, s);
  }
  return [...m.values()].sort((x, y) => (x.area < y.area ? -1 : x.area > y.area ? 1 : x.t - y.t));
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
  if (a.kind === 'subs' && b.kind === 'subs') return { kind: 'subs', ups: mergeSubUps(a.ups, b.ups) };
  if (a.kind === 'store' && b.kind === 'store') return mergeStore(a, b);
  if (a.kind === 'starts' && b.kind === 'starts') return { kind: 'starts', fams: mergeStartsRow(a.fams, b.fams) };
  if (a.kind === 'days' && b.kind === 'days') return { kind: 'days', days: mergeDaysRow(a.days, b.days) };
  if (a.kind === 'ilog' && b.kind === 'ilog') return { kind: 'ilog', log: mergeImprovLog(a.log, b.log) };
  if (a.kind === 'recs' && b.kind === 'recs') return { kind: 'recs', recs: mergeRoundRecords(a.recs, b.recs) };
  if (a.kind === 'dayc' && b.kind === 'dayc') return { kind: 'dayc', day: mergeDayCredit(a.day, b.day)! };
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
export const subUpRow = (course: CourseId, ups: readonly LevelUp[]): Record<string, AxisRow> => ({ [subLogRowId(course)]: { kind: 'subs', ups: [...ups] } });
/** SPEC-SKILLS-FIX §3.3: block take entries / round records as their rows (merged into the stored ones by the store). */
export const improvLogRow = (course: CourseId, log: readonly ImprovLogEntry[]): Record<string, AxisRow> => ({ [improvLogRowId(course)]: { kind: 'ilog', log: mergeImprovLog([], log) } });
/** SKILLS-FIX §1.6 the round records of one instrument or voice area, as a row (the store merges it into what is there). */
export const roundRecordRow = (course: CourseId, area: string, recs: readonly RoundRecord[]): Record<string, AxisRow> => ({
  [roundRecordRowId(course, area)]: { kind: 'recs', recs: mergeRoundRecords([], recs) },
});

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

/** A stored Ear trial in the current area map: its exercise's area today (EAR_TIER), else its stored id's alias. */
function earTrialRead(x: EarTrial): EarTrial {
  const a = (EAR_TIER[x.ex]?.area as EarArea | undefined) ?? earAreaRead(x.area) ?? x.area;
  return a === x.area ? x : { ...x, area: a };
}
/** A stored round or round summary in the current area map (the old six-area ids read through their alias). */
function earRoundRead<T extends { area: EarArea }>(x: T): T {
  const a = earAreaRead(x.area) ?? x.area;
  return a === x.area ? x : { ...x, area: a };
}

export type AxisReaders = EarTrialStore & EarRoundStore & AxisStore & LevelUpLog & ImprovStore & Required<Pick<AxisStore, 'roundRecords'>>;

/** The four store interfaces over a progress object's `axisRows`. */
export function axisReaders(rows: Record<string, AxisRow> | undefined): AxisReaders {
  const all = Object.entries(rows ?? {});
  const store = (c: CourseId): AxisStoreRow | null => {
    const r = rows?.[axisStoreRowId(c)];
    return r && r.kind === 'store' ? r : null;
  };
  // the trials of every shard, once each, `cold` over the union (a merge not yet normalized reads the same)
  let trials: EarTrial[] | null = null;
  const allTrials = (): EarTrial[] => (trials ??= mergeEarTrials([], all.flatMap(([id, r]) => (r.kind === 'trials' && id.startsWith('ax:ear:log:trial:') ? r.trials.map(earTrialRead) : []))));
  // the seven-area map (earAreas.ts): stored ids are never rewritten; an old area id reads as its alias, a record kept in
  // both an old and a new row reads once (rounds by id)
  let rounds: EarRound[] | null = null;
  const allRounds = (): EarRound[] => {
    if (rounds) return rounds;
    const m = new Map<string, EarRound>();
    for (const [, r] of all) if (r.kind === 'rounds') for (const x of liveRounds(r).map(earRoundRead)) m.set(x.id, m.has(x.id) ? mergeRound(m.get(x.id)!, x) : x);
    return (rounds = [...m.values()]);
  };
  /** A per-area store value: the area's own key, else the old id that reads as it (Ear only: the SPRT-round course). */
  const byArea = <T>(c: CourseId, m: Record<string, T> | undefined, a: string): T | undefined => {
    if (!m) return undefined;
    if (m[a] !== undefined || roundKindOf(c, '') !== 'ear-sprt') return m[a];
    for (const k of earAreaStoredIds(a)) if (m[k] !== undefined) return m[k];
    return undefined;
  };
  return {
    trials: (area) => allTrials().filter((x) => !area || x.area === area),
    rounds: (area) => allRounds().filter((x) => !area || x.area === area),
    summaries: () => all.flatMap(([, r]) => (r.kind === 'rounds' ? (r.summaries ?? []).map(earRoundRead) : [])),
    rankHW: (c, a) => byArea(c, store(c)?.rankHW, a) ?? null,
    shownHW: (c, a) => byArea(c, store(c)?.shownHW, a) ?? null,
    barHW: (c, a) => byArea(c, store(c)?.barHW, a) ?? null,
    courseHW: (c) => store(c)?.courseHW ?? null,
    trackHW: (c, t) => {
      const ts = store(c)?.tracks;
      return ts && Object.keys(ts).length ? (ts[t] ?? null) : undefined;
    },
    placedTier: (c, a) => placedT(byArea(c, store(c)?.placedTier, a)),
    placedSubs: (c, a) => {
      const r = byArea(c, store(c)?.placedTier, a);
      return r && !isGone(r) && r.subs && Object.keys(r.subs).length ? r.subs : null;
    },
    placedJust: (c, a) => {
      const r = byArea(c, store(c)?.placedTier, a);
      return r && !isGone(r) && r.just?.length ? r.just : null;
    },
    placedOpen: (c, a) => {
      const r = byArea(c, store(c)?.placedTier, a);
      return r && !isGone(r) ? (r.open ?? null) : null;
    },
    passes: (c, a) => byArea(c, store(c)?.passes, a) ?? [],
    levelUps: (c) => {
      const r = rows?.[levelLogRowId(c)];
      return r && r.kind === 'levels' ? r.ups : [];
    },
    subUps: (c) => {
      const r = rows?.[subLogRowId(c)];
      return r && r.kind === 'subs' ? r.ups : null;
    },
    improvLog: (c) => {
      const r = rows?.[improvLogRowId(c)];
      return r && r.kind === 'ilog' ? r.log : [];
    },
    roundRecords: (c, a) => {
      const r = rows?.[roundRecordRowId(c, a)];
      if (r && r.kind === 'recs') return r.recs;
      // Ear's SPRT rounds share the row id; read as shared round records (old area ids aliased), stored as they are
      if (earAreaStoredIds(a).some((id) => rows?.[roundRecordRowId(c, id)]?.kind === 'rounds')) return allRounds().filter((x) => x.area === a).map((x) => earRoundAsRecord(x, c));
      return [];
    },
  };
}

// ------------------------------------------------------------------ sync (SM §4.8 phase 2b; cloud/drillSync.ts)

/** The drill-item table carries these ids as `ax:` rows (never as drill items). */
export const isAxisRowId = (id: string): boolean => id.startsWith('ax:');
/** A trial shard is filled to at most this many characters (the push refuses a row over 24 KB, testRows.ts). */
export const TRIAL_SHARD_BYTES = 22 * 1024;
const MAX_TRIAL_SHARDS = 256;

/** Key-sorted JSON: rows compared across devices (the server's jsonb reorders keys). */
export function stableJson(x: unknown): string {
  const sort = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sort);
    if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, sort((v as Record<string, unknown>)[k])]));
    return v;
  };
  return JSON.stringify(sort(x));
}

const TRIAL_ROW = /^ax:ear:log:trial:([a-z]+):(-?\d+)(?::(\d+))?$/;
/** `ax:ear:log:trial:<area>:<t>[:<n>]` → its parts (shard 0 = no suffix). */
export function parseTrialRowId(id: string): { area: EarArea; t: number; shard: number } | null {
  const m = TRIAL_ROW.exec(id);
  return m ? { area: m[1] as EarArea, t: Number(m[2]), shard: m[3] ? Number(m[3]) : 0 } : null;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const numMap = (x: unknown): Record<string, number> | undefined =>
  isObj(x) ? (Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number>) : undefined;
const STATUSES = new Set(['open', 'abandoned', 'passed', 'failed', 'closed']);
const okTrial = (x: unknown): x is EarTrial => isObj(x) && typeof x.id === 'string' && typeof x.area === 'string' && typeof x.t === 'number' && typeof x.ex === 'string' && typeof x.ts === 'number' && Number.isFinite(x.ts);
const okRound = (x: unknown): x is EarRound => isObj(x) && typeof x.id === 'string' && typeof x.area === 'string' && typeof x.t === 'number' && typeof x.startedAt === 'number' && STATUSES.has(x.status as string);
const okSummary = (x: unknown): x is EarRoundSummary => isObj(x) && typeof x.area === 'string' && typeof x.t === 'number' && typeof x.k === 'number';
const objOf = <T,>(v: unknown, ok: (e: unknown) => boolean): Record<string, T> | undefined => (isObj(v) ? (Object.fromEntries(Object.entries(v).filter(([, e]) => ok(e))) as Record<string, T>) : undefined);

/**
 * A row as pulled from the server: checked by kind, the known fields only (an older build that took it for a drill item
 * may have added some), or null when it is not a row this build reads. Merged with itself, so its own rules hold.
 */
export function cleanAxisRow(x: unknown): AxisRow | null {
  if (!isObj(x)) return null;
  let r: AxisRow;
  switch (x.kind) {
    case 'trials':
      r = { kind: 'trials', trials: Array.isArray(x.trials) ? x.trials.filter(okTrial) : [] };
      break;
    case 'rounds': {
      const summaries = Array.isArray(x.summaries) ? x.summaries.filter(okSummary) : [];
      r = { kind: 'rounds', rounds: Array.isArray(x.rounds) ? x.rounds.filter(okRound) : [], ...(summaries.length ? { summaries } : {}) };
      break;
    }
    case 'levels':
      r = { kind: 'levels', ups: Array.isArray(x.ups) ? (x.ups.filter((u) => isObj(u) && typeof u.id === 'string' && typeof u.at === 'string') as unknown as LevelUp[]) : [] };
      break;
    case 'subs':
      r = { kind: 'subs', ups: Array.isArray(x.ups) ? (x.ups.filter((u) => isObj(u) && typeof u.id === 'string' && typeof u.at === 'string' && typeof u.sub === 'string' && typeof u.to === 'number') as unknown as LevelUp[]) : [] };
      break;
    case 'store': {
      const rankHW = numMap(x.rankHW);
      const shownHW = numMap(x.shownHW);
      const barHW = objOf<{ next: number; into: number }>(x.barHW, (e) => isObj(e) && typeof e.next === 'number' && typeof e.into === 'number');
      const passes = objOf<AxisPass[]>(x.passes, (e) => Array.isArray(e));
      const placedTier = objOf<PlacedRec>(x.placedTier, (e) => isObj(e));
      const okBar = (e: unknown) => isObj(e) && typeof e.next === 'number' && typeof e.into === 'number';
      const tracks = isObj(x.tracks)
        ? Object.fromEntries(Object.entries(x.tracks).filter(([, e]) => isObj(e)).map(([t, e]): [string, TrackHW] => {
            const o = e as Record<string, unknown>;
            const tr = numMap(o.rankHW);
            const ts = numMap(o.shownHW);
            const tb = objOf<{ next: number; into: number }>(o.barHW, okBar);
            return [t, { ...(tr ? { rankHW: tr } : {}), ...(ts ? { shownHW: ts } : {}), ...(tb ? { barHW: tb } : {}), ...(isObj(o.courseHW) ? { courseHW: o.courseHW as unknown as CourseHW } : {}) }];
          }))
        : null;
      r = {
        kind: 'store',
        ...(rankHW ? { rankHW } : {}),
        ...(shownHW ? { shownHW } : {}),
        ...(barHW ? { barHW } : {}),
        ...(isObj(x.courseHW) ? { courseHW: x.courseHW as unknown as CourseHW } : {}),
        ...(passes ? { passes } : {}),
        ...(placedTier ? { placedTier } : {}),
        ...(tracks && Object.keys(tracks).length ? { tracks } : {}),
      };
      break;
    }
    case 'starts':
      r = { kind: 'starts', fams: isObj(x.fams) ? (Object.fromEntries(Object.entries(x.fams).filter(([, e]) => isObj(e) && Array.isArray(e.ops))) as StartsRow) : {} };
      break;
    case 'days':
      r = { kind: 'days', days: numMap(x.days) ?? {} };
      break;
    case 'ilog':
      r = { kind: 'ilog', log: Array.isArray(x.log) ? mergeImprovLog([], x.log) : [] };
      break;
    case 'recs':
      r = { kind: 'recs', recs: Array.isArray(x.recs) ? mergeRoundRecords([], x.recs) : [] };
      break;
    // the improvisation round row as first stored (2026-12-14, before the one record row): the same records
    case 'irounds':
      r = { kind: 'recs', recs: Array.isArray(x.rounds) ? mergeRoundRecords([], x.rounds) : [] };
      break;
    case 'dayc': {
      const d = isObj(x.day) ? x.day : null;
      if (!d) return null;
      const okPlan = (e: unknown): boolean => isObj(e) && typeof e.course === 'string' && typeof e.rev === 'number' && typeof e.created === 'string' && Array.isArray(e.blocks);
      const okRow = (e: unknown): boolean => isObj(e) && typeof e.ms === 'number' && typeof e.at === 'string' && isObj(e.f) && isObj(e.match);
      const plan = Array.isArray(d.plan) ? d.plan.filter(okPlan) : [];
      r = { kind: 'dayc', day: { ...(plan.length ? { plan: plan as unknown as DayCreditDay['plan'] } : {}), log: (objOf(d.log, okRow) ?? {}) as unknown as DayCreditDay['log'] } };
      break;
    }
    default:
      return null;
  }
  return mergeAxisRow(r, r) ?? null;
}

const isFinal = (r: EarRound): boolean => r.status === 'passed' || r.status === 'failed' || r.status === 'closed';
const endOf = (r: EarRound): number => r.closedAt ?? r.startedAt;
/** A round row's records minus the finals its summaries already count (`upTo`). */
function liveRounds(row: { rounds: EarRound[]; summaries?: EarRoundSummary[] }): EarRound[] {
  if (!row.summaries?.length) return row.rounds;
  const up = new Map(row.summaries.map((s) => [`${s.area}|${s.t}`, s.upTo ?? -Infinity]));
  return row.rounds.filter((r) => !(isFinal(r) && endOf(r) < (up.get(`${r.area}|${r.t}`) ?? -Infinity)));
}

type RoundsRow = Extract<AxisRow, { kind: 'rounds' }>;
/** §3.3 compaction for sync: finals older than 365 days fold into the summaries, which then count everything before
 *  `upTo` = the fold's cutoff (so a stale copy of a folded record is dropped, not counted again). */
export function compactRoundRow(row: RoundsRow, now: number): RoundsRow {
  const { rounds, summaries } = compactRounds(liveRounds(row), now, row.summaries ?? []);
  const cutoff = now - RETRY_WINDOW_MS + 1;
  const sums = mergeSummaries([], summaries.map((s) => ({ ...s, upTo: Math.max(s.upTo ?? -Infinity, cutoff) })));
  const rs = [...rounds].sort((a, b) => a.startedAt - b.startedAt || (a.id < b.id ? -1 : 1));
  return { kind: 'rounds', rounds: rs, ...(sums.length ? { summaries: sums } : {}) };
}

/**
 * The retention boundary of (area, t)'s trials (§3.2a): the latest failed round, or closed with LLR < 0, from the raw
 * records and the summaries. Raw (no device's view): never later than any device's own freshness boundary, so every
 * device keeps at least what its readiness reads, and all devices keep the same set.
 */
export function trialBoundary(rows: Record<string, AxisRow>, area: EarArea, t: number): number | null {
  const row = rows[roundRowId(area)];
  if (!row || row.kind !== 'rounds') return null;
  let b = -Infinity;
  for (const r of liveRounds(row)) if (r.t === t && !r.warm && (r.status === 'failed' || (r.status === 'closed' && r.llr < 0))) b = Math.max(b, endOf(r));
  for (const s of row.summaries ?? []) if (s.area === area && s.t === t && s.lastFreshAt !== null) b = Math.max(b, s.lastFreshAt);
  return Number.isFinite(b) ? b : null;
}

/** (area, t)'s trials over `minShards` or more rows, each trial in shard fnv1a32(id) mod S, every shard ≤ TRIAL_SHARD_BYTES. */
export function shardTrials(area: EarArea, t: number, trials: readonly EarTrial[], minShards = 1): Record<string, AxisRow> {
  const lens = trials.map((x) => JSON.stringify(x).length + 1);
  const hs = trials.map((x) => fnv1a32(x.id));
  const total = lens.reduce((a, b) => a + b, 0);
  const wrap = JSON.stringify({ kind: 'trials', trials: [] }).length;
  let S = Math.max(1, minShards, Math.ceil(total / (TRIAL_SHARD_BYTES - wrap)));
  for (; S < MAX_TRIAL_SHARDS; S++) {
    const sizes = new Array<number>(S).fill(wrap);
    hs.forEach((h, i) => (sizes[h % S] += lens[i]));
    if (sizes.every((z) => z <= TRIAL_SHARD_BYTES)) break;
  }
  const by: EarTrial[][] = Array.from({ length: S }, () => []);
  trials.forEach((x, i) => by[hs[i] % S].push(x));
  return Object.fromEntries(by.map((xs, n) => [trialRowId(area, t, n), { kind: 'trials', trials: xs } as AxisRow]));
}

/**
 * The rows as they are stored and synced: round rows compacted (`compactRoundRow`), each (area, t)'s trials unioned over
 * all its shards, kept by `retainTrials` (since the boundary, plus the newest 400 per exercise), `cold` re-marked over
 * what is kept, re-sharded. `touched` limits the work to those rows' groups (a round row touches its area's trials).
 * Idempotent; the same union gives the same rows on every device.
 */
export function normalizeAxisRows(rows: Record<string, AxisRow> | undefined, now: number, touched?: Iterable<string>): Record<string, AxisRow> {
  const out: Record<string, AxisRow> = { ...(rows ?? {}) };
  const touch = touched ? new Set(touched) : null;
  const roundAreas = new Set<string>();
  for (const [id, r] of Object.entries(out)) {
    if (r.kind !== 'rounds' || (touch && !touch.has(id))) continue;
    out[id] = compactRoundRow(r, now);
    roundAreas.add(id.slice('ax:ear:log:round:'.length));
  }
  const groups = new Map<string, { area: EarArea; t: number; ids: string[] }>();
  for (const id of Object.keys(out)) {
    const p = parseTrialRowId(id);
    if (!p) continue;
    const k = `${p.area}:${p.t}`;
    const g = groups.get(k) ?? { area: p.area, t: p.t, ids: [] };
    g.ids.push(id);
    groups.set(k, g);
  }
  for (const g of groups.values()) {
    if (touch && !roundAreas.has(g.area) && !g.ids.some((id) => touch.has(id))) continue;
    const union = mergeEarTrials(
      [],
      g.ids.flatMap((id) => {
        const r = out[id];
        return r.kind === 'trials' ? r.trials : [];
      }),
    );
    const kept = markCold(retainTrials(union, trialBoundary(out, g.area, g.t)));
    const minShards = Math.max(...g.ids.map((id) => parseTrialRowId(id)!.shard)) + 1;
    for (const id of g.ids) delete out[id];
    Object.assign(out, shardTrials(g.area, g.t, kept, minShards));
  }
  return out;
}

/** The ids whose row differs between two row sets (new, changed or gone). */
export function axisRowsChanged(before: Record<string, AxisRow> | undefined, after: Record<string, AxisRow> | undefined): string[] {
  const ids = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...ids].filter((id) => {
    const a = before?.[id];
    const b = after?.[id];
    return a !== b && (!a || !b || stableJson(a) !== stableJson(b));
  });
}

/** An Ear SPRT round seen as a shared round record (promotion.ts RoundRecord: the one record the shared runner and its
 *  one-round-a-session rule read). Its answers stay in the SPRT fields; it has no takes. */
export function earRoundAsRecord(r: EarRound, course: RoundRecord['course']): RoundRecord {
  return { id: r.id, course, area: r.area, t: r.t, kind: 'ear-sprt', deviceId: r.deviceId, startedAt: r.startedAt, status: r.status, retry: r.retry, takes: [], shown: r.shown };
}
