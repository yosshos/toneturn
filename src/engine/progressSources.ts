// Adapters from today's stores to the progress model's inputs (docs/SPEC-PROGRESS-MODEL.md v12.18 §3A.1, §3.2a, §10.1;
// SPEC-SKILL-MAP §4.3, §4.8). Pure: they read plain store data through the existing pure helpers (`resultKind`,
// `itemPass`) and never write.
//
// API:
//   • `levelEvidence(row)`: what a result row may feed — 'level' | 'test-only' | 'effort-only' | 'none' — by the TV kind
//     table: a `test` row is test-only data (placement, never practice or a level), games and self-reports are effort only
//     (owner M1), XP-only rows feed nothing.
//   • `eventFeedsLevel(ev)`: the §3A.1 source rule for rating events (test events never; a `src` outside the allow-list
//     never; strict mode also refuses events with no `src`, the post-E0 rule).
//   • `earTrialOf(answer)`: one `EarTrial` from an Ear answer (a hint marks it aided: practice only, M7; a game never
//     reaches here). `legacyEarTrials(events, resolve)`: the §10.1 legacy proxy (an event becomes a trial only when the
//     caller's resolver maps it to exactly one topic level with a known k).
//   • `stageAPasses(items, resolve)`: sticky Stage A pass records from `ItemState.passLog` (the A4 level pass:
//     3 clean takes at ≥ 95 % of the target on ≥ 2 days), dated at the take that completed the pass.
//   • `warmEvidenceOf(...)`: the cold rule's warm-up evidence from Ear trials and test takes.
//
// Stubbed behind interfaces until their writers exist (TV pass 2 / PM phase E0 / SM 2b):
//   • `EarTrialStore` (the `ax:ear:log:trial:*` rows), `EarRoundStore` (`ax:ear:log:round:*`), `AxisStore` (`ax:<course>:store`:
//     rankHW, shownHW, barHW, courseHW, placedTier) and `LevelUpLog` (`ax:<course>:log:level`): see their declarations.

import { entryCounts } from './credit';
import { resultKind } from './resultKind';
import { itemPass } from './drills/ladder';
import { bestBpmOf } from './drills/itemStatus';
import { itemScore, subAreaPassed } from './passByAverage';
import { statePassIn } from './practice/passUnion';
import { itemHandOf } from './practice/passHand';
import type { ItemState } from './drills/types';
import type { RatingEvent } from './rating';
import { earTrialId, markCold, type EarArea, type EarRound, type EarRoundSummary, type EarTrial, type WarmEvidence, localDay, type DayOf } from './earLevel';
import type { AxisPass } from './axisRank';
import type { CourseHW, LevelUp } from './progressModel';
import type { CourseId } from './courses';

export type LevelEvidence = 'level' | 'test-only' | 'effort-only' | 'none';

/** What a result row may feed (TV §4.2 kinds): `test` → placement only; `games` / `self` → effort only; `reward` → nothing. */
export function levelEvidence(row: { sessionId: string; lessonId: string }): LevelEvidence {
  const k = resultKind(row.sessionId, row.lessonId);
  if (k === 'test') return 'test-only';
  if (k === 'games' || k === 'self') return 'effort-only';
  if (k === 'reward') return 'none';
  return 'level';
}

/** §3A.1 the source rule: only lesson / topic / path-step answers and channelled drill events reach level readers. */
export const LEVEL_SOURCES: ReadonlySet<string> = new Set(['lesson', 'drill']);
export type SourcedEvent = RatingEvent & { src?: string };

/**
 * A rating event may feed a level reader (Path ✓, readiness, the Ear frontier) only when it is not a test event and its
 * `src` is in the allow-list. `strict` = the post-E0 rule (an event with no `src` passes nothing); until the E0 writers tag
 * every event, callers pass `strict: false` and rely on the row-level `levelEvidence`.
 */
export function eventFeedsLevel(ev: SourcedEvent, strict = false): boolean {
  if (ev.test) return false;
  if (ev.set !== undefined) return false;
  if (ev.src === undefined) return !strict;
  return LEVEL_SOURCES.has(ev.src);
}

/** An Ear answer as the session screens know it. */
export interface EarAnswer {
  area: EarArea;
  t: number;
  topic: string;
  level: number;
  k: number;
  s: number;
  /** §3A.2 rows 4 and 6 weigh 0.5. */
  weight?: number;
  /** A hint, a demo, or a replay beyond the allowance (R-hint): practice only. */
  hinted?: boolean;
  twoChoice?: boolean;
  inRound: boolean;
  roundAnswer?: boolean;
  ch: string;
  ts: number;
  deviceId: string;
  /** Disambiguates answers in the same millisecond. */
  n?: number;
}

/** §3.2a: every Ear answer at a placed tier writes a trial with its flags; `cold` is set by `markCold` over the store. */
export function earTrialOf(a: EarAnswer): EarTrial {
  const ex = `${a.topic}:${a.level}`;
  return { id: earTrialId(a.deviceId, a.ts, ex, a.n ?? 0), area: a.area, t: a.t, ex, k: a.k, s: Math.max(0, Math.min(1, a.s)), v: a.weight ?? 1, aided: !!a.hinted, twoChoice: !!a.twoChoice || a.k === 2, inRound: a.inRound, roundAnswer: !!a.roundAnswer, cold: false, ch: a.ch, ts: a.ts, deviceId: a.deviceId };
}

/**
 * §10.1 the legacy proxy: a legacy rating event becomes an `EarTrial` only when `resolve` maps its skill and difficulty to
 * exactly one EAR_TIER topic level with a known k; aided / two-choice / round-answer flags are false; `cold` is the
 * contrast rule. Test, placement-set and non-allow-listed events are dropped (they stay in the Elo base only).
 */
export function legacyEarTrials(events: readonly SourcedEvent[], resolve: (ev: RatingEvent) => { area: EarArea; t: number; topic: string; level: number; k: number; inRound: boolean } | null, deviceId = 'legacy'): EarTrial[] {
  const out: EarTrial[] = [];
  for (const ev of events) {
    if (!eventFeedsLevel(ev)) continue;
    const r = resolve(ev);
    if (!r || !r.inRound || r.k === 2) continue;
    const ts = Date.parse(ev.at);
    if (!Number.isFinite(ts)) continue;
    out.push({ id: `legacy:${ev.id}`, area: r.area, t: r.t, ex: `${r.topic}:${r.level}`, k: r.k, s: ev.score ?? (ev.correct ? 1 : 0), v: 1, aided: false, twoChoice: false, inRound: true, roundAnswer: false, cold: false, ch: 'lesson', ts, deviceId });
  }
  return markCold(out);
}

/** How the caller maps an item to its Stage A exercise (SM §4.4 `exerciseId`, content tier, start / target tempo). */
export type ExerciseResolver = (st: ItemState) => { exerciseId: string; tier: number; key: number | null; startBpm: number; targetBpm: number } | null;

/**
 * SM §4.3 / §4.4 Stage A passes from today's items: an item whose `passLog` holds the A4 level pass at its target
 * (3 clean takes at ≥ 95 % of the target on ≥ 2 days) gives one sticky record for its (exercise, key), dated at the take
 * that completed the pass. Entries tagged thinned-click, lens or band (credit.ts `entryCounts`) are left out; untagged ones
 * count as full click, no lens, MIDI.
 */
/**
 * Owner 2026-12-15 (passByAverage.ts): the sub-area pass by average. `groupOf` names an exercise's sub-area (an area
 * without sub-areas: the area itself); `universe` lists the exercises the sub-areas hold (an exercise with no played item
 * is an item at score 0, so a sub-area never passes by average while one of its exercises is untouched). Absent = the
 * item pass alone (Sight-reading, By ear and Repertoire pass by their own fresh-attempt tests, not by item scores).
 */
export interface AverageRule {
  groupOf: (exerciseId: string) => string;
  universe: readonly { id: string; tier: number; available: boolean }[];
}

/** `all`: every item (Q12, practice/passUnion.ts): an item passed by its identical twins' evidence counts as passed. */
export function stageAPasses(items: Record<string, ItemState>, resolve: ExerciseResolver, area?: string, all: Record<string, ItemState> = items, avg?: AverageRule): AxisPass[] {
  const out = new Map<string, AxisPass>();
  // the sub-area pass by average: every resolved item, passed or not, with its score
  const seen: { group: string; tier: number; exerciseId: string; passed: boolean; score: number; rec: AxisPass }[] = [];
  for (const st0 of Object.values(items)) {
    // SPEC-AREA-MEASURE §3A: only full-click, lens-free, non-band (Touch: MIDI) entries count toward a rank pass, one gate
    const st = st0.passLog?.some((e) => !entryCounts(e, area)) ? { ...st0, passLog: st0.passLog.filter((e) => entryCounts(e, area)) } : st0;
    const r = resolve(st);
    if (!r) continue;
    const passed = statePassIn(all, st, r.startBpm, r.targetBpm).target;
    if (avg && !(st0.passLog?.length && st0.passLog.every((e) => e.comped) && !st.passLog?.length)) {
      // owner 2026-12-15: the record an item gets if its sub-area passes by average (dated at its last take)
      const hand0 = st.hands ?? itemHandOf(st.itemId) ?? 'RL';
      const at0 = Date.parse(st.last);
      seen.push({ group: avg.groupOf(r.exerciseId), tier: r.tier, exerciseId: r.exerciseId, passed, score: itemScore(bestBpmOf(st), r.targetBpm), rec: { exerciseId: r.exerciseId, tier: r.tier, key: r.key, at: Number.isFinite(at0) ? at0 : 0, hand: hand0, avg: true } });
    }
    if (!passed) continue;
    const log = [...(st.passLog ?? (st.history ?? []).map((h) => ({ at: h.at, bpm: h.bpm })))].sort((a, b) => (a.at < b.at ? -1 : 1));
    let done: string | null = null;
    for (let k = 1; k <= log.length && !done; k++) if (itemPass({ ...st, passLog: log.slice(0, k) }, r.startBpm, r.targetBpm).target) done = log[k - 1].at;
    const at = Date.parse(done ?? st.last);
    // owner 2026-12-12: the pass is credited to the hand that played it (the item's hands; together = 'RL')
    const hand = st.hands ?? itemHandOf(st.itemId) ?? 'RL';
    const key = `${r.exerciseId}|${r.key}|${hand}`;
    const cur = out.get(key);
    if (!cur || at < cur.at) out.set(key, { exerciseId: r.exerciseId, tier: r.tier, key: r.key, at, hand });
  }
  if (avg) {
    const groups = new Map<string, typeof seen>();
    for (const x of seen) (groups.get(`${x.group}|${x.tier}`) ?? groups.set(`${x.group}|${x.tier}`, []).get(`${x.group}|${x.tier}`)!).push(x);
    const touched = new Set(seen.map((x) => x.exerciseId));
    for (const e of avg.universe) if (e.available && !touched.has(e.id)) (groups.get(`${avg.groupOf(e.id)}|${e.tier}`) ?? []).push({ group: '', tier: e.tier, exerciseId: e.id, passed: false, score: 0, rec: null as never });
    for (const xs of groups.values()) {
      if (subAreaPassed(xs) !== 'average') continue;
      for (const x of xs) {
        if (x.passed || !x.rec) continue;
        const key = `${x.rec.exerciseId}|${x.rec.key}|${x.rec.hand}`;
        if (!out.has(key)) out.set(key, x.rec);
      }
    }
  }
  return [...out.values()].sort((a, b) => a.at - b.at);
}

/** Warm-up evidence (§3.3 Offered): Ear trials of the area (any flags) and test / placement takes in it, by primary area. */
export function warmEvidenceOf(trials: readonly EarTrial[], tests: readonly { area: EarArea; ts: number; deviceId: string }[] = [], dayOf: DayOf = localDay): WarmEvidence[] {
  return [...trials.map((x) => ({ area: x.area, at: x.ts, localDay: dayOf(x.ts), deviceId: x.deviceId })), ...tests.map((x) => ({ area: x.area, at: x.ts, localDay: dayOf(x.ts), deviceId: x.deviceId }))];
}

// ---------------------------------------------------------------------------------------------------------------------
// Store interfaces (writers land with TV pass 2 / PM E0 / SM 2b; the engine reads these shapes)

/** `ax:ear:log:trial:<area>:<t>[:<n>]` rows (§3.2a; merge = `mergeEarTrials`). */
export interface EarTrialStore {
  trials(area?: EarArea): EarTrial[];
}
/** `ax:ear:log:round:<area>` rows (§3.3; merge = `mergeRounds`) and the compaction summaries. */
export interface EarRoundStore {
  rounds(area?: EarArea): EarRound[];
  summaries(): EarRoundSummary[];
}
/** SPEC-MULTI-TRACK §4.1: one track's high-waters inside `ax:<course>:store` (merge max per key, like the course-wide ones). */
export interface TrackHW {
  rankHW?: Record<string, number>;
  shownHW?: Record<string, number>;
  barHW?: Record<string, { next: number; into: number }>;
  courseHW?: CourseHW;
}
/** `ax:<course>:store` (SM §4.8; merge max per key; `placedTier` by LT's `mergePlaced`). */
export interface AxisStore {
  rankHW(course: CourseId, area: string): number | null;
  shownHW(course: CourseId, area: string): number | null;
  barHW(course: CourseId, area: string): { next: number; into: number } | null;
  courseHW(course: CourseId): CourseHW | null;
  /** SPEC-MULTI-TRACK §4.1 item 1: one track's own high-waters (`ax:<course>:store.tracks[track]`). `undefined` = the store
   *  has no track section at all (written before MT1: the course-wide high-waters stand until the next write migrates
   *  them); `null` = sections exist but none for this track (a track added later starts from its records). */
  trackHW?(course: CourseId, track: string): TrackHW | null | undefined;
  placedTier(course: CourseId, area: string): number | null;
  /** The level each sub-area of the area was placed at (`placedTier[area].subs`); absent (an older store) = none. */
  placedSubs?(course: CourseId, area: string): Record<string, number> | null;
  /** The sub-areas the test found just starting (`placedTier[area].just`): the area's placed level never stands for them. */
  placedJust?(course: CourseId, area: string): readonly string[] | null;
  /** The area's placed level without the cap of a just-starting sub-area (`placedTier[area].open`); null: nothing capped it. */
  placedOpen?(course: CourseId, area: string): number | null;
  passes(course: CourseId, area: string): AxisPass[];
  /** SKILLS-FIX §1.6 the announced round records of an instrument or voice area (`ax:<course>:log:round:<area>`, union by
   *  id; improvisation's unseen-blocks and cold-takes rounds alike). Absent (an older store) = none: no try. */
  roundRecords?(course: CourseId, area: string): import('./promotion').RoundRecord[];
}
/** SPEC-SKILLS-FIX §3.3: `ax:<course>:log:improv` (the studio's block takes; the improvisation rounds are round records,
 *  `AxisStore.roundRecords`). */
export interface ImprovStore {
  improvLog(course: CourseId): import('./improvEvidence').ImprovLogEntry[];
}
/** `ax:<course>:log:level` (§2.8; merge = `mergeLevelUps`; never trimmed). */
export interface LevelUpLog {
  levelUps(course: CourseId): LevelUp[];
  /** `ax:<course>:log:sub` (§2.8a): the sub-areas' rises; null = never written (the next write is its first, silent for old
   *  levels). Absent on an older store. */
  subUps?(course: CourseId): LevelUp[] | null;
}
