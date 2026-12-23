// Technique drills: the tempo ladder per item, "what to work on today" and the family level (spec AI §7–§9). Pure.

import { handsServed } from './handsServed';
import { applyAxes, fullyMeasured } from './axisGrade';
import type { Drill, DrillSettings, FamilyId, ItemState, TakeMetrics } from './types';
import { DEFAULT_DRILL_SETTINGS } from './types';
import { median, tempoBand, npsOf } from './analyze';

export { tempoBand, npsOf, bandOfBpm } from './analyze';
import { tallyChannel, type Channel } from './channel';
import { hasDrawTable } from './switchLines';
import { localDayOf } from '../localDay';
import { COLD_GAP_MS, INDEP, independentCheck, isCold, sessionCounts, sessionsOf } from '../measureSession';
import { LADDER_LINES } from './coachPhrases';
import { missWhy } from '../diagnose/missWhy';
import { CATCH_UP, dropNps, missGrade, stepCtx, tempoStep, type MissGrade } from '../tempo/step';
import { reachedOf } from './reached';
import { endTempo, isMeasuringTake, MEASURE_DAYS, MEASURE_TAKES } from './measure';
import { creditedReadingTier, type ReadFacts } from '../measure/readingTier';
import { STAGE_FAMILY } from '../improv/stageLadder';
import { pushModeLog } from '../presentationMode';

export type LadderAction = 'again' | 'raise' | 'lower';
export interface LadderResult {
  state: ItemState;
  next: { bpm: number; action: LadderAction };
  message: { en: string; he: string };
  /** The goal has reached the level's target tempo (it stops climbing there). */
  targetReached?: boolean;
}

/** How a take was played (BASS_AUDIT A4): the level's target tempo for the item, and whether "Slower" was pressed. */
export interface TakeOpts {
  /** The level's target tempo (plan.itemTargetBpm); stored on the item. */
  targetBpm?: number;
  /** The player pressed "Slower" for this take: it never counts toward the level. */
  slower?: boolean;
  /** SPEC-PRACTICE-LOOP §3.7: the learner's own tempo under the coach's ask — practice only: the take, its time and its
   *  channel count (never as clean), nothing else moves (no clean tempo, history, streak, goal, pass log, cold or
   *  measuring record). A faster own tempo is a self-announced challenge (exerciseGroup applyDrillTake `challenge`). */
  own?: 'slow';
  /** SPEC-VARIATION-STEPS §2.4: a step-down's easier take (TAKE_KIND.remedy) — writes nothing that can pass: no history,
   *  no staircase, no pass log, no per-axis marks. */
  remedy?: true;
  /** BUILD-PLAN phase 1: how the take was played (itemStatus.ts Channel; default page-known) and its active length. */
  channel?: Channel;
  /** SPEC-PRESENTATION-MODES §1.1: the take's presentation mode and its sub-area (the item's mode ring, modeEvidence). */
  mode?: { m: import('../presentationMode').Mode; sub?: string };
  activeMs?: number;
  /** Owner 2026-12-09 (measureSession.ts SESSION_MIN_TAKES): the practice session before this take, over every item
   *  (exerciseGroup.ts applyDrillTake); stamped on the take log entry. */
  practice?: { takes: number; ms: number };
  /** SPEC-SCALE-SWITCHING §4.2: the item has a draw table (`hasDrawTable(drill.spec)`): the take advances `vyN` by 1. */
  vary?: boolean;
  /** A-PM-3 step 1: a level-test take. SPEC-BADGES B12: it never writes the set-once item dates. */
  test?: true;
  /** A warm-up take (under the working tempo) or a lead-in (the scale before its arpeggio, at an easy tempo): no evidence
   *  of the tempo reached — it counts as a take (time, channel) but never moves the clean tempo, the goal or the pass log;
   *  history keeps it marked, only on a day with no working take (review B2, spiral 2026-12-05). */
  kind?: 'warm' | 'lead' | 'loosen';
  /** SPEC-SPIRAL-PRACTICE §4.1: the take qualifies for the cold measurement — pulsed, full click, not a challenge, probe,
   *  coordination-stage or "Slower" take, a technique drill (the coach and list runs pass it). */
  coldOk?: boolean;
  /** Owner Q42 (warmUp.ts): the take may write the day's finishing tempo (ItemState.endBpm) though it is no cold take — a
   *  clean working take at the target with the click thinned (coach.ts takeKindOf): a sparser click is never easier, and
   *  the key session plays the target that way once it is reached (a clean challenge onto the target goes straight to
   *  the thinned click). Never a pass, never the cold record: only the finishing tempo. */
  endOk?: true;
  /** Owner 2026-12-08 retention: the day another key of this exercise in its fingering group passed by the normal rule
   *  (exerciseGroup.ts retentionFor) — kept on the item as `retainFrom` (the earliest stands). */
  retainFrom?: string;
  /** Owner Q44/Q46 (2026-12-06): the coach offers this take as the item's measuring take (warmUp.ts). It is one only when
   *  the item is due and the take is at last time's finishing tempo (isMeasuringTake); never with `kind`. */
  measure?: boolean;
  /** SPEC-REPERTOIRE-READING §3.3 (P5): a reading excerpt's tier, onsets per beat and whether it is timed
   *  (measure/readingTier.ts readFactsOf): the first page-sight take stores its tier and credited R beside t0. */
  read?: ReadFacts;
  /** SKILLS-FIX §1.4 / §1.6: the announced round (its record id `rid`) this take belongs to — its light own warm-up
   *  (`kind: 'warm'`) or its counted take (`coldOk`). The counted take's cold / checks entry carries it; the round's
   *  warm-up is never redone (warmUp.ts `warmRedoOf`). */
  round?: string;
}

/**
 * The pass log trimmed to its newest `cap` entries (in time order) — §4.2: the trim never drops the newest cold entry; it
 * stays in its place in time, in place of the oldest kept one. Used by the ladder and the sync merge alike.
 */
export function trimPassLog<T extends { at: string; bpm: number; cold?: true; meas?: true; wu?: number }>(log: T[], cap: number): T[] {
  if (log.length <= cap) return log;
  // the newest cold entry and (owner Q44/Q46) the newest MEASURE_TAKES measuring ones stay, in their places in time
  const rev = [...log].reverse();
  const keep = [rev.find((x) => passCold(x)), ...rev.filter((x) => x.meas).slice(0, MEASURE_TAKES)].filter((x): x is T => !!x);
  const out = log.slice(log.length - cap);
  const add = [...new Set(keep)].filter((x) => !out.includes(x));
  if (!add.length) return out;
  return [...add.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)), ...out.slice(add.length)];
}

/** SPEC-SPIRAL-PRACTICE §4.1, owner 2026-12-09: a qualifying take ≥ COLD_GAP_H (measureSession.ts, the one constant)
 *  after the item's last one is cold. */
export { COLD_GAP_MS };
/** L-149 follow-up (2026-12-08): one warm-up take of the item at ≤ this share of the take after it leaves that take cold
 *  for the pass (the margin and the cold check). */
export const WARM_EXCUSE_SHARE = 0.85;
/**
 * Is a pass-log entry the day's cold take, for the pass (itemPass, one rule for every reader)? Cold by §4.1 — or the
 * first qualifying take after a break whose only warm-up that day was ONE take of the item at ≤ WARM_EXCUSE_SHARE of
 * its tempo (`wu`: that warm-up's ♩). By Topic warms up on the same item at 80 % before the measuring take (owner Q42),
 * which would otherwise make no take of the item cold that day.
 */
export const passCold = (x: { bpm: number; cold?: true; wu?: number }): boolean => !!x.cold || (x.wu !== undefined && x.wu > 0 && x.wu <= WARM_EXCUSE_SHARE * x.bpm + 1e-9);
/** Cold takes kept per item. */
export const COLD_CAP = 60;
/**
 * The record's cap (COLD_CAP): over it, the oldest entry that is not an independent check goes first — the 2-session
 * path's share counts every independent check since the first target, and at ≤ 1 a day (INDEP.gapH) 60 of them are
 * months of practice, so a heavy user's many sessions never push one out (recordTrimSweep).
 */
export function capRecord<T extends { ind?: boolean }>(xs: T[]): T[] {
  const out = [...xs];
  while (out.length > COLD_CAP) {
    const k = out.findIndex((x) => !x.ind);
    out.splice(k >= 0 ? k : 0, 1);
  }
  return out;
}
/** Take times kept per item (sessions are derived from them). */
const TAKE_CAP = 300;

/**
 * Is this qualifying take cold (§4.1)? The first qualifying take of the item, or one ≥ COLD_GAP_H after the last
 * qualifying take — and (owner 2026-12-05) no warm-up on the item in this session since then: a warmed-up take is not a
 * cold one. Sessions, not days (owner 2026-12-09, measureSession.ts).
 */
export function coldTake(st: ItemState, at: string): boolean {
  if (!isCold(st.lastQual, at)) return false;
  const w = st.warmAt;
  if (w && !isCold(w, at) && (!st.lastQual || w > st.lastQual)) return false;
  return true;
}

/**
 * SPEC-SCALE-SWITCHING §4.2: a free / quarters stage take (stage takes never reach applyTake, `oneFree` ones included)
 * draws the next line: vyN + 1 for an item with a draw table, the state unchanged otherwise. Pure.
 */
export function withStageVary(st: ItemState, spec: Drill['spec']): ItemState {
  return hasDrawTable(spec) ? { ...st, vyN: (st.vyN ?? 0) + 1 } : st;
}

/** Level pass (A4), legacy: 3 clean takes at ≥ 95 % of the target tempo, in at least PASS_DAYS different sessions
 *  (owner 2026-12-09: sessions ≥ COLD_GAP_H apart, measureSession.ts, not local days) — items never measured (no
 *  measSince). Owner Q44/Q46 (2026-12-06): a measured item passes by 2 clean measuring takes in 2 sessions. */
export const PASS_TAKES = 3;
export const PASS_DAYS = 2;
export const PASS_SHARE = 0.95;
/** Owner 2026-12-08 (margin): a session's first take clean at ≥ this × the target is the cold check by itself. */
export const MARGIN_SHARE = 1.2;
/** How an item passed: the normal rule (2 sessions / 2 measuring sessions, with the cold record), the margin (one session:
 *  its first take clean at ≥ MARGIN_SHARE × the target), or retention (one session: another key of the exercise in its fingering
 *  group passed by the normal rule first — exerciseGroup.ts stamps `retainFrom`). */
export type PassBy = 'normal' | 'margin' | 'retain';

/**
 * The pass paths, all on in the app; the research harness switches one off at a time to see which path passes a cell
 * (measure/sim LIVE ablation). `coldRecord` (2026-12-09) is the gate on the cold record below.
 */
export interface PassRules {
  normal?: boolean;
  margin?: boolean;
  retain?: boolean;
  /** passCold's one-light-warm-up exception. */
  warmExcuse?: boolean;
  /** The cold-record gate (coldRecord): misses of the session's check count against every path. */
  coldRecord?: boolean;
}

const ALL_RULES: Required<PassRules> = { normal: true, margin: true, retain: true, warmExcuse: true, coldRecord: true };

/**
 * The item's cold record (2026-12-09): the session's check — its first cold take, or its first take after one light warm-up
 * (passCold's exception), or its measuring take — whatever its verdict, at ≥ PASS_SHARE × the target, one per session
 * (`ItemState.cold` and `checks`, misses included: the pass log keeps only clean takes, so a miss never counted against a pass before).
 * Null for an item with no record (never measured cold: licks, phrases, items from before 0.174).
 */
export function coldRecord(st: ItemState, targetBpm: number, rules: PassRules = ALL_RULES): RecordEntry[] | null {
  if (!st.cold?.length && !st.checks?.length) return null;
  const key = sessionKeyOf(st);
  const seen = new Set<string>();
  const out: RecordEntry[] = [];
  const all: { at: string; bpm: number; clean: boolean; wu?: number; ind?: boolean }[] = [...(st.cold ?? []), ...(st.checks ?? [])];
  // independent: stamped when written (measureSession.ts independentCheck); an older entry — a rested start from every
  // take time the item knows (its take log, else its logged takes)
  const times = [...new Set([...(st.takeLog ?? []), ...(st.passLog ?? []), ...all].map((x) => x.at))].sort();
  const restedAt = (s: string): boolean => {
    let prev: string | undefined;
    for (const t of times) {
      if (t < s) prev = t;
      else break;
    }
    return !prev || Date.parse(s) - Date.parse(prev) >= INDEP.quietH * 3_600_000 - 1e-6;
  };
  for (const c of all.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))) {
    if (c.bpm < PASS_SHARE * targetBpm - 1e-9) continue;
    // after a warm-up only passCold's light one makes a check (a heavier warm-up: a working take, neither hit nor miss)
    if (c.wu !== undefined && (rules.warmExcuse === false || !passCold({ bpm: c.bpm, wu: c.wu }))) continue;
    const s = key(c.at);
    if (seen.has(s)) continue;
    seen.add(s);
    out.push({ s, at: c.at, clean: c.clean, bpm: c.bpm, rest: c.ind ?? restedAt(s) });
  }
  return out;
}
/** A cold-record entry: its session (sessionKeyOf), time, verdict and ♩. */
export interface RecordEntry {
  s: string;
  at: string;
  clean: boolean;
  bpm: number;
  /** An independent check (measureSession.ts independentCheck): `ind` as written, else a rested start. */
  rest?: boolean;
}

/**
 * The item's sessions (owner 2026-12-09, measureSession.ts), derived on read from its merged take times (`takeLog`, every
 * take; for entries older than it, the item's logged takes: pass log, cold record). `key(at)`: the start of the session a
 * take fell in. `counts(key)`: does that session count toward a pass's spread — ≥ SESSION_MIN_TAKES takes or
 * ≥ SESSION_MIN_MS active (sessionCounts); a session from before the take log counts (no evidence either way).
 */
export function sessionKeyOf(st: ItemState): ((at: string) => string) & { counts: (key: string) => boolean } {
  const taken = [...(st.takeLog ?? [])].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const since = taken[0]?.at;
  const logged = [...(st.passLog ?? []), ...(st.cold ?? []), ...(st.checks ?? [])].filter((x) => !since || x.at < since);
  const starts: string[] = [];
  const ok = new Set<string>();
  for (const s of sessionsOf(logged)) {
    starts.push(s[0].at);
    ok.add(s[0].at);
  }
  for (const s of sessionsOf(taken)) {
    starts.push(s[0].at);
    if (sessionCounts(s)) ok.add(s[0].at);
  }
  starts.sort();
  const key = (at: string): string => {
    let k = '';
    for (const x of starts) {
      if (x <= at) k = x;
      else break;
    }
    return k || at;
  };
  return Object.assign(key, { counts: (k: string) => ok.has(k) || !starts.includes(k) });
}

/**
 * The record's independent checks (owner 2026-12-09, sessions; measureSession.ts independentCheck — a rested start ≥ 20 h
 * after the last independent check): any other session's check shares that day's form — it is neither hit nor miss for
 * the 2-session path's pair and share; a session still counts as a session everywhere else (3 clean takes in 2 sessions,
 * the measuring takes, a one-session pass's own check).
 */
export function independentChecks(rec: readonly RecordEntry[]): RecordEntry[] {
  return rec.filter((c) => c.rest !== false);
}
/** Is a check written now independent (measureSession.ts independentCheck)? Only a check the record would keep. */
function indNow(s: ItemState, at: string, bpm: number, target: number, wu?: number): boolean {
  if (!target || bpm < PASS_SHARE * target - 1e-9 || (wu !== undefined && !passCold({ bpm, wu }))) return false;
  const prev = [...(s.cold ?? []), ...(s.checks ?? [])].filter((c) => c.ind).map((c) => c.at).sort().pop();
  return independentCheck(s.takeLog ?? [], at, prev);
}

/** A one-session pass (margin, retention) stands on a spotless record: every one of the last ≤ RECORD_WINDOW checks clean. */
export const RECORD_WINDOW = 6;
export const ONE_DAY_SHARE = 1;
const shareOk = (xs: readonly { clean: boolean }[], bar: number): boolean => {
  const w = xs.slice(-RECORD_WINDOW);
  return w.length > 0 && w.filter((x) => x.clean).length / w.length >= bar - 1e-9;
};
/** The 2-session path: two clean independent checks in a row, then ≥ RECORD_SHARE of the last ≤ RECORD_WINDOW of them
 *  clean, at ≥ RECORD_MIN of them. Owner 2026-12-09: 3 checks (was 4 the same morning) — a learner clean every day
 *  passes on day RECORD_MIN (day 0 is the target's own session, which never counts). With 3: miss, clean, clean passes
 *  (pair at the 3rd, 2/3 clean); clean, miss, clean does not (no clean pair yet). */
export const RECORD_PAIR = 2;
export const RECORD_SHARE = 2 / 3;
export const RECORD_MIN = 3;
/**
 * The 2-session path's cold half on the record: RECORD_PAIR clean independent checks (independentChecks) in a row later
 * than the session the target was first reached in, a miss between them resets the pair; and ≥ RECORD_SHARE of the last
 * ≤ RECORD_WINDOW such checks clean, once there are ≥ RECORD_MIN of them (met at some check, it stands). Gate 2026-12-09
 * (harness LIVE, 28 days, 300 runs, 8 schedules from 4 days a week to 6 sessions a day): a learner clean 30 % of the time
 * passes in 27–52 % of runs (34–92 % before: an 8 h gap, no minimum), one clean 50 % of the time in 74–96 %. Coordinator
 * 2026-12-09: a stricter rule (≥ 1/2 of all, ≥ 5) held the 30 % learner ≤ 33 % everywhere but stalled 21 of 22 climb
 * targets — the challenge must keep rising, so this one.
 */
function recordPairOk(rec: readonly RecordEntry[], later: (at: string) => boolean, counts: (s: string) => boolean, cut?: RecordCut): boolean {
  // a pass decided at a check the cap has since dropped stays (its closedAt is before the kept record); the cap drops
  // other checks before independent ones (capRecord), so the share below sees every independent check of ~60 days
  if (cut?.kept) return true;
  // a clean check counts only in a session that counts (sessionCounts); a miss always does
  // independence is measured over the whole record (a check hours after the target's own session shares its day too)
  const counting = independentChecks(rec.filter((c) => !c.clean || counts(c.s))).filter((c) => later(c.at));
  let run = 0;
  let pair = false;
  for (let i = 0; i < counting.length; i++) {
    if (!pair) {
      if (counting[i].clean) {
        run++;
        if (run >= RECORD_PAIR) pair = true;
      } else run = 0;
    }
    if (pair && i + 1 >= RECORD_MIN && shareOk(counting.slice(0, i + 1), RECORD_SHARE)) return true;
  }
  return false;
}

/** The cold record's cap at work (COLD_CAP): `cut` — checks were dropped from its start; `kept` — the item had passed
 *  (closedAt) before the first check still kept. */
export interface RecordCut {
  cut: boolean;
  kept: boolean;
}
export function recordCut(st: ItemState, rec: readonly RecordEntry[] | null): RecordCut {
  const cut = (st.cold?.length ?? 0) >= COLD_CAP || (st.checks?.length ?? 0) >= COLD_CAP;
  return { cut, kept: cut && !!st.closedAt && !!rec?.length && st.closedAt < rec[0].at };
}

/**
 * Where an item stands for its level (A4): clean at the start tempo (a take counted at ≥ 95 % of it), and passed at
 * the target. Owner Q44/Q46 (2026-12-06): passed = MEASURE_TAKES (2) clean measuring takes (warmUp.ts: the first take at
 * last time's finishing tempo in a later session, right after the declared warm-up) at ≥ 95 % of the target in
 * MEASURE_DAYS (2) different sessions; a warm-up, loosening or working take never counts. Items with no measuring take
 * yet (no measSince: never played in a coach since 0.192, licks, phrases …) keep the legacy rule — 3 counted clean takes
 * at ≥ 95 % of the target in ≥ 2 sessions, plus the cold take of SPEC-SPIRAL-PRACTICE §4.2 for items measured cold — and
 * a measured item that had passed by it on its entries before measSince stays passed. Only takes in `passLog` count —
 * clean, at or above the ladder's goal, never after "Slower" — plus, for items older than the log, one take per day of
 * the clean-tempo history. `takes` / `days`: the counted takes (measuring ones on a measured item) and their sessions.
 * Owner 2026-12-09: sessions, not local days (measureSession.ts: ≥ COLD_GAP_H apart — two sessions can share a day).
 * 2026-12-09: misses count — every path rests on the cold record (coldRecord): the 2-session path on its pair and 2/3
 * share (V1), the measuring path on its share, a one-session pass (oneDayPass) on a clean session check and a spotless
 * record.
 */
export function itemPass(st: ItemState | undefined, startBpm: number, targetBpm: number, rules: PassRules = ALL_RULES): { start: boolean; target: boolean; takes: number; days: number; by?: PassBy } {
  if (!st) return { start: false, target: false, takes: 0, days: 0 };
  const R = { ...ALL_RULES, ...rules };
  const key = sessionKeyOf(st);
  const rec = R.coldRecord ? coldRecord(st, targetBpm, R) : null;
  const cut = recordCut(st, rec);
  const pc = (x: { bpm: number; cold?: true; wu?: number }) => (R.warmExcuse ? passCold(x) : !!x.cold);
  const all: { at: string; bpm: number; cold?: true; meas?: true; wu?: number }[] = st.passLog ?? (st.history ?? []).filter((h) => !h.kind).map((h) => ({ at: h.at, bpm: h.bpm }));
  const atT = all.filter((x) => x.bpm >= PASS_SHARE * targetBpm - 1e-9);
  // the spread counts only sessions with enough practice in them (sessionCounts: no farming one take every 2 h)
  const sessions = (xs: readonly { at: string }[]): number => new Set(xs.map((x) => key(x.at)).filter((k) => key.counts(k))).size;
  const legacy = (xs: typeof atT): boolean => {
    let ok = xs.length >= PASS_TAKES && sessions(xs) >= PASS_DAYS;
    // SPEC-SPIRAL-PRACTICE §4.2 (D6): a technique item measured cold (coldSince: its takes since 0.174 carry the cold
    // mark) also needs one of those clean takes cold and in a later session than the target was first reached in.
    // Entries before coldSince are cold-eligible (the legacy rule); items never measured keep it.
    if (ok && st.coldSince) {
      const firstAt = [st.firstTargetAt, ...xs.map((x) => x.at)].filter((x): x is string => !!x).sort()[0];
      // a state from before firstTargetAt dates the first target by its local day
      const later = (at: string): boolean => (st.firstTargetDay && !st.firstTargetAt ? localDayOf(at) > st.firstTargetDay && key(at) > key(firstAt) : key(at) > key(firstAt));
      // 2026-12-09: with a cold record, one lucky clean cold take no longer does — the record's pair and share (V1);
      // entries before coldSince stay cold-eligible (the legacy rule)
      ok = xs.some((x) => x.at < st.coldSince! && later(x.at)) || (rec ? recordPairOk(rec, later, key.counts, cut) : xs.some((x) => pc(x) && later(x.at)));
    }
    return ok;
  };
  let target: boolean;
  let counted = atT;
  // the measuring rule from the first finishing tempo kept (endFrom) or the first measuring take, whichever is first; the
  // older rule only over the entries before it (a pass earned before stays)
  const from = [st.endFrom, st.measSince].filter((x): x is string => !!x).sort()[0];
  if (from) {
    counted = atT.filter((x) => x.meas);
    // the measuring takes are checks too: with a record, its share stands beside the 2 measuring sessions
    target = (counted.length >= MEASURE_TAKES && sessions(counted) >= MEASURE_DAYS && (!rec || recordPairOk(rec, () => true, key.counts, cut))) || legacy(atT.filter((x) => x.at < from));
  } else target = legacy(atT);
  if (!R.normal) target = false;
  const by: PassBy | undefined = target ? 'normal' : targetBpm > 0 ? oneDayPass(st, all, targetBpm, R, rec, key) : undefined;
  if (by) target = true;
  const days = sessions(counted);
  const start = target || all.some((x) => x.bpm >= PASS_SHARE * startBpm - 1e-9);
  return { start, target, takes: counted.length, days, ...(by ? { by } : {}) };
}

/**
 * The one-session passes (owner 2026-12-08; sessions, not days, 2026-12-09), one session with PASS_TAKES clean takes at
 * ≥ PASS_SHARE × the target and:
 *  - margin: the session's first take clean at ≥ MARGIN_SHARE × the target — the cold check by itself. Under the cold
 *    rule (an entry since coldSince) that take carries the cold mark (the first qualifying take after a break, no
 *    warm-up); for an item never measured cold, the session's first counted take;
 *  - retain: the session reaches `retainFrom` (another key of the exercise in the same fingering group passed by the
 *    normal rule) — and for an item under the cold or the measuring rule the session's cold or measuring take is clean
 *    at the full target (not only PASS_SHARE of it): retention never skips the cold check (only the margin stands in for
 *    it), and the full target keeps one-session passes no easier to fail later than 2-session ones (learnerRateSim G5).
 */
function oneDayPass(st: ItemState, all: readonly { at: string; bpm: number; cold?: true; meas?: true; wu?: number }[], targetBpm: number, R: Required<PassRules>, rec: RecordEntry[] | null, key: (at: string) => string): PassBy | undefined {
  const pc = (x: { bpm: number; cold?: true; wu?: number }) => (R.warmExcuse ? passCold(x) : !!x.cold);
  // 2026-12-09: a one-session pass is a signal only on a clean record — the session's check (its first; a miss before a
  // clean take is that session's check) clean at the path's tempo, and every one of the last ≤ RECORD_WINDOW checks clean
  const recOk = (s: string, minBpm: number): boolean => {
    if (!rec) return true;
    const upTo = rec.filter((c) => c.s <= s);
    const now = upTo[upTo.length - 1];
    return !!now && now.s === s && now.clean && now.bpm >= minBpm - 1e-9 && shareOk(upTo, ONE_DAY_SHARE);
  };
  const bySession = new Map<string, { at: string; bpm: number; cold?: true; meas?: true; wu?: number }[]>();
  for (const x of [...all].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))) {
    const s = key(x.at);
    (bySession.get(s) ?? bySession.set(s, []).get(s)!).push(x);
  }
  const strict = !!(st.coldSince || st.measSince || st.endFrom);
  let retain = false;
  for (const [s, xs] of bySession) {
    const atT = xs.filter((x) => x.bpm >= PASS_SHARE * targetBpm - 1e-9);
    if (atT.length < PASS_TAKES) continue;
    const first = xs[0];
    const coldRuled = !!st.coldSince && first.at >= st.coldSince;
    if (R.margin && first.bpm >= MARGIN_SHARE * targetBpm - 1e-9 && (!coldRuled || pc(first)) && recOk(s, MARGIN_SHARE * targetBpm)) return 'margin';
    // retainFrom: the source key's normal pass (its take time; a day string on older states) — this session reaches it
    if (R.retain && st.retainFrom && xs[xs.length - 1].at >= st.retainFrom && (!strict || atT.some((x) => (pc(x) || x.meas || (!!st.coldSince && x.at < st.coldSince)) && x.bpm >= targetBpm - 1e-9)) && recOk(s, targetBpm)) retain = true;
  }
  return retain ? 'retain' : undefined;
}

const ALPHA = 0.3;
export const CLEAN_IN_A_ROW = 3;
const FAILS_TO_LOWER = 2;
const MIN_BPM = 30;

/**
 * A take's ♩ as a whole number (the history and the pass log keep whole ♩): rounded, but a ♩ inside the pass band
 * (≥ PASS_SHARE × the target) never rounds out of it - a stage-target take at ♩160 triplets of an eighths item is ♩53.33,
 * which rounded to 53 under a band of 53.01 and never counted.
 */
export function wholeBpm(bpm: number, target = 0): number {
  const r = Math.round(bpm);
  const band = PASS_SHARE * target;
  if (target > 0 && bpm >= band - 1e-9 && r < band - 1e-9) return Math.ceil(band - 1e-9);
  return r;
}

/** The ladder's smallest climb (its grid): ≈ 4 % of the tempo, whole bpm, at least +2. The step itself is tempoStep's (§9.2b). */
export function ladderStep(bpm: number): number {
  return Math.max(2, Math.round(bpm * 0.04));
}

/** The key a drill is really in: a tune moved from its lead sheet names its tonic (spec.key is then the offset). */
export const drillKeyOf = (d: Drill): number => (d.tonic ? d.tonic.key : d.spec.key);
/** Minor for the key label: the tune's own mode, else the spec's. */
export const drillMinorOf = (d: Drill): boolean => (d.tonic ? !!d.tonic.minor : !!d.spec.minor);

/** A fresh item (goal = the drill's suggested start tempo). */
export function newItem(drill: Drill): ItemState {
  return {
    itemId: drill.itemId,
    family: drill.spec.family,
    key: drillKeyOf(drill),
    hands: handsServed(drill),
    cleanBpm: 0,
    goalBpm: drill.startBpm,
    streak: 0,
    fails: 0,
    ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 },
    takes: 0,
    last: '',
    history: [],
    passLog: [],
  };
}

/** The take's notes per beat (♩ × npb / 60 = nps): from the take's own nps, else two. */
const npbOf = (m: TakeMetrics, bpm: number): number => (m.nps > 0 && bpm > 0 ? (m.nps * 60) / bpm : 2);
/**
 * SPEC-CLIMB-SYNC §9.2b: the ladder's climb after its 3 clean takes — tempoStep's up half (stepCap × the take's quality,
 * halved near the target) on the ladder's grid (whole ♩, at least ladderStep).
 */
export function ladderUp(base: number, m: TakeMetrics, bpm: number, target?: number, item?: ItemState, at?: string): number {
  const npb = npbOf(m, bpm);
  // the climb's context through the one helper (tempoRule stepCtx): the item's best, ceiling, reliable tempo, the target
  const ctx = stepCtx(item, { npb, now: at ? Date.parse(at) : Date.now(), targetBpm: target });
  const st = tempoStep({ ...m, verdict: 'clean' }, { nps: (base * npb) / 60, ...ctx });
  return Math.max(base + ladderStep(base), Math.round((st.nps * 60) / npb));
}

/**
 * Owner 2026-12-13 (memory improv-constraint-variety, AUDIT-IMPROV-FINAL §7 item 6): improvisation uses the same tempo
 * engine with NO target-tempo ceiling — a clean run past an improvisation stage's listed target keeps raising the goal
 * (the stage's pass at its target is unchanged: frozen pass rule). Every other item stops at its target as before.
 */
export const noCeiling = (itemId: string): boolean => itemId.startsWith(`${STAGE_FAMILY}:`);

const worstCv = (m: TakeMetrics): number | null => {
  const xs = [m.cvR, m.cvL].filter((x): x is number => x !== null);
  return xs.length ? Math.max(...xs) : null;
};

/**
 * SPEC-STOPPED-TAKES rule 3: a take of the item was stopped after errors. Its run of clean takes starts again and the item is
 * warm now (`bpm`: it was just played, so the next try is no cold check: two clean cold checks in a row pass an item).
 * The tempo, the goal, the misses and everything stored of its passes stay as they are.
 */
export function stopBreak(st: ItemState, bpm: number, at: string): ItemState {
  const again = !!st.warmAt && !isCold(st.warmAt, at) && (!st.lastQual || st.warmAt > st.lastQual);
  return { ...st, streak: 0, warmAt: at, warmN: again ? (st.warmN ?? 1) + 1 : 1, warmBpm: Math.max(again ? (st.warmBpm ?? Infinity) : 0, Math.round(bpm)) };
}

/**
 * Apply one take: EWMAs, history, the ladder (3 clean → tempoStep's climb, misses counted by their grade → tempoStep's drop, §9.2b). Practice flows on its own everywhere (owner 2026-11-25):
 * a stored "continuous" setting from before is ignored. With a
 * target tempo (opts / the item) the goal stops at the target ("level tempo reached"). A clean take at or above the
 * goal, not after "Slower", goes into the pass log (A4).
 */
export function applyTake(state: ItemState, metrics: TakeMetrics, bpm: number, at: string, _settings: DrillSettings = DEFAULT_DRILL_SETTINGS, opts: TakeOpts = {}): LadderResult {
  // A-PM-3 step 1: a level-test take leaves every ladder field as it is (tempo, goal, streak, history, passLog, channels,
  // takes, last, activeMs, …) and writes only the item's test tally
  if (opts.test) {
    const t0 = state.test ?? { n: 0, clean: 0, sight: 0, fresh: 0, bestBpm: 0, at };
    const clean = metrics.verdict === 'clean';
    const test = { n: t0.n + 1, clean: t0.clean + (clean ? 1 : 0), sight: t0.sight + (opts.channel === 'page-sight' ? 1 : 0), fresh: t0.fresh + (opts.channel === 'ear-fresh' ? 1 : 0), bestBpm: clean ? Math.max(t0.bestBpm, Math.round(bpm)) : t0.bestBpm, at: at > t0.at ? at : t0.at };
    return { state: { ...state, test }, next: { bpm: state.goalBpm, action: 'again' }, message: { en: '', he: '' } };
  }
  // PI §6.2א step 1: the loosening warm-up (slow, legato) is no measured cell — time only; it never warms the item, so
  // that day's cold check still comes (coordinator 2026-12-07)
  if (opts.kind === 'loosen') {
    const ms = opts.activeMs && opts.activeMs > 0 ? Math.round(opts.activeMs) : 0;
    return { state: ms ? { ...state, activeMs: (state.activeMs ?? 0) + ms } : state, next: { bpm: state.goalBpm, action: 'again' }, message: { en: '', he: '' } };
  }
  const s: ItemState = {
    ...state,
    ewma: { ...state.ewma },
    history: state.history.slice(),
    // Older items (no log yet): their clean-tempo history becomes the log, one take per day.
    passLog: state.passLog ? state.passLog.slice() : state.history.filter((h) => !h.kind).map((h) => ({ at: h.at, bpm: h.bpm })),
  };
  if (opts.targetBpm && opts.targetBpm > 0) s.targetBpm = Math.round(opts.targetBpm);
  const target = s.targetBpm;
  /** The next goal after a raise, never past the target. */
  const capped = (g: number) => (target ? Math.min(g, Math.max(target, s.goalBpm)) : g);
  const first = s.takes === 0;
  const upd = (k: keyof ItemState['ewma'], v: number | null) => {
    if (v === null || !Number.isFinite(v)) return;
    const cur = s.ewma[k];
    s.ewma[k] = first || cur === undefined ? v : cur + ALPHA * (v - cur);
  };
  const cv = worstCv(metrics);
  upd('cv', cv);
  upd('sd', metrics.timingSD);
  // MEASUREMENT-AUDIT B3: the velocity spread feeds the item only when it was graded (a dynamics goal on a MIDI take);
  // a microphone take's flat 64s and a piece's musical dynamics are not "even".
  if (metrics.vsdGraded) upd('vsd', metrics.velSD);
  // G8: control as a tracked skill — the take's touch score (shapes, levels, lengths, pedal, voicing).
  if (metrics.touch?.control !== undefined) upd('ctl', metrics.touch.control);
  upd('hands', metrics.handsAbs);
  upd('acc', metrics.accuracy);
  s.takes += 1;
  // owner 2026-12-09: the take's time and active ms — sessions are derived from these on read (measureSession.ts)
  {
    const ms = opts.activeMs && opts.activeMs > 0 ? Math.round(opts.activeMs) : 0;
    const p = opts.practice;
    // AUDIT-BY-EAR G1 / G3: a by-ear take keeps its hearings and its call's salt with it (recorded only)
    const ear = { ...(metrics.hearings ? { h: metrics.hearings } : {}), ...(metrics.salt ? { sd: metrics.salt } : {}), ...(metrics.ck ? { ck: metrics.ck, ko: (metrics.verdict === 'clean' ? 1 : 0) as 0 | 1 } : {}) };
    // B3b (owner 2026-12-12): a salted take met fresh is new material every time — its own fresh attempt (readingRank.ts
    // freshReadingAttempts), so reading and by ear count every fresh-slot take, not only the item's first
    const fch = opts.channel === 'page-sight' || opts.channel === 'ear-fresh';
    const rdF = opts.channel === 'page-sight' ? opts.read : undefined;
    const fr = rdF ? creditedReadingTier(rdF.tier, bpm > 0 ? (bpm * rdF.npb) / 60 : null, rdF.timed, rdF.inst) : undefined;
    const fresh = metrics.salt && fch && opts.own !== 'slow' && !opts.test ? { fc: (metrics.verdict === 'clean' ? 1 : 0) as 0 | 1, fb: Math.round(bpm), ...(typeof fr === 'number' ? { fr } : {}) } : {};
    s.takeLog = [...(s.takeLog ?? []), { at, ...(ms ? { ms } : {}), ...(p ? { r: p.takes + 1, rms: p.ms + ms } : {}), ...ear, ...fresh }].slice(-TAKE_CAP);
  }
  // SPEC-SCALE-SWITCHING §4.2: the next take draws the next line (one of exactly two places that advance it)
  if (opts.vary) s.vyN = (s.vyN ?? 0) + 1;
  // B11: an improvisation round's constraint marks (kept / measured per constraint): the selector's "weakest" evidence,
  // never a pass rule (the constraint take is its own item, and the shadow never moves its verdict)
  if (metrics.stage?.constraints?.length) {
    const con = { ...(s.con ?? {}) };
    for (const c of metrics.stage.constraints) {
      // (unscored: under the constraint's min items — SPEC-VARIATION-STEPS §9 — no mark either way)
      if (c.total <= 0 || c.unscored) continue;
      const [k, n] = con[c.id] ?? [0, 0];
      con[c.id] = [k + (c.kept ? 1 : 0), n + 1];
    }
    s.con = con;
  }
  // SPEC-VARIATIONS v2 §5.1 / §6A.4: a combination take's per-axis marks (load-weighted), on its own item only — never a pass
  // rule, and never the single-axis record of an axis missed under load (that is another item)
  if (metrics.axes?.length && !opts.remedy) applyAxes(s, metrics.axes, metrics.axes.map((v) => ({ axis: v.axis, value: v.value, ...(v.from ? { from: v.from } : {}) })));
  s.last = at;
  {
    const ch = opts.channel ?? 'page-known';
    const prevAt = s.channels?.[ch]?.at;
    // (§3.7: an own slower take is practice — counted, never as clean, never the channel's best)
    s.channels = tallyChannel(s.channels, ch, metrics.verdict === 'clean' && opts.own !== 'slow', bpm);
    const cur = s.channels[ch];
    // SPEC-BADGES §1.1: channels[ch].at is set once, when the channel's clean first reaches 1 (never by a test take)
    if (cur && (prevAt || (cur.clean >= 1 && !opts.test))) s.channels = { ...s.channels, [ch]: { ...cur, at: prevAt ?? at } };
    // SPEC-REPERTOIRE-READING §3.1: the channel's first take (its day, verdict and tempo) is the fresh attempt the Sight-reading
    // rank reads (readingRank.ts); set once, on the sight channel — and (SPEC-PROGRESS-MODEL §3A.2 row 2, 2026-12-10) on the
    // by-ear channel: the By-ear axis grades the first fresh take itself, not "every fresh take clean"
    const c1 = s.channels[ch];
    if ((ch === 'page-sight' || ch === 'ear-fresh') && c1 && !c1.t0 && opts.own !== 'slow') {
      const rd = ch === 'page-sight' ? opts.read : undefined;
      const r = rd ? { tr: rd.tier, r0: creditedReadingTier(rd.tier, bpm > 0 ? (bpm * rd.npb) / 60 : null, rd.timed, rd.inst) } : {};
      s.channels = { ...s.channels, [ch]: { ...c1, t0: at, c0: metrics.verdict === 'clean', b0: Math.round(bpm), ...r } };
    }
  }
  // SPEC-PRESENTATION-MODES §3.1: the item's mode ring (selection and diagnostics only; no credit reads it)
  if (opts.mode && !opts.test) s.modeLog = pushModeLog(s.modeLog, { m: opts.mode.m, ok: metrics.verdict === 'clean' && opts.own !== 'slow', at, ...(opts.mode.sub ? { s: opts.mode.sub } : {}) });
  if (opts.activeMs && opts.activeMs > 0) s.activeMs = (s.activeMs ?? 0) + Math.round(opts.activeMs);
  // SPEC-PRACTICE-LOOP §3.7: an own slower take is practice at that tempo — it never raises the level, never counts
  // toward a cold, measuring or margin pass (nothing below runs: no clean tempo, history, streak, goal or pass log)
  if (opts.own === 'slow' || opts.remedy) return { state: s, next: { bpm: s.goalBpm, action: 'again' }, message: { en: '', he: '' } };
  if (opts.kind) {
    // the item is warm now: no take of it is cold the rest of the day (owner 2026-12-05) — except, for the pass, the first
    // qualifying take after ONE light warm-up (passCold): count the warm-ups since the last qualifying take and their ♩
    const wRun = !!state.warmAt && !isCold(state.warmAt, at) && (!state.lastQual || state.warmAt > state.lastQual);
    s.warmN = wRun ? (state.warmN ?? 1) + 1 : 1;
    s.warmBpm = Math.max(wRun ? (state.warmBpm ?? Infinity) : 0, wholeBpm(bpm));
    s.warmAt = at;
    // owner Q42 (L-149, 2026-12-08): the declared warm-up is on the item the measuring take is on, right before it — an
    // item from before endBpm dates its finishing tempo by `last`, which this take moved to today: keep last time's
    // finishing tempo, so the warm-up never cancels the measuring take after it
    if (!state.endBpm) {
      // (as it stood then: the time away is taken off where it is read, measureBpm — stored stepped down, it stepped down twice)
      const e = endTempo(state, Date.parse(state.last || at));
      if (e) s.endBpm = e;
    }
    // a warm-up or lead-in: no evidence (review B2) — the day's trend point only when the day has nothing else
    if (metrics.verdict === 'clean') {
      const day = localDayOf(at);
      const lastH = s.history[s.history.length - 1];
      if (!lastH || localDayOf(lastH.at) !== day) s.history.push({ at, bpm: wholeBpm(bpm, target), cv: cv ?? 0, kind: opts.kind });
      else if (lastH.kind && wholeBpm(bpm, target) > lastH.bpm) s.history[s.history.length - 1] = { at, bpm: wholeBpm(bpm, target), cv: cv ?? 0, kind: opts.kind };
      if (s.history.length > 200) s.history.splice(0, s.history.length - 200);
    }
    return { state: s, next: { bpm: s.goalBpm, action: 'again' }, message: { en: '', he: '' } };
  }
  const B = wholeBpm(bpm, target);
  const goal0 = s.goalBpm;
  const clean = metrics.verdict === 'clean';
  // learner rate (rateEvents.ts): an item first played now counts its clean working takes to acquisition (2, SPIRAL D1)
  if (state.takes === 0 && !s.acq) s.acqClean = 0;
  if (s.acqClean !== undefined && !s.acq && clean && !metrics.nc) {
    s.acqClean += 1;
    if (s.acqClean >= 2) {
      s.acq = { takes: s.takes, day: localDayOf(at) };
      delete s.acqClean;
    }
  }
  const atGoal = bpm >= goal0 - 0.5;
  // Owner Q44/Q46 (2026-12-06): the coach's measuring take — due (a finishing tempo from an earlier day, none measured
  // today) and at that tempo (warmUp.ts isMeasuringTake): recorded whatever its verdict (one per day); clean, it is the
  // pass log's measuring entry. A take the coach offered at another tempo is a working take only.
  if (opts.retainFrom && (!s.retainFrom || opts.retainFrom < s.retainFrom)) s.retainFrom = opts.retainFrom;
  const meas = !!opts.measure && !metrics.nc && isMeasuringTake(state, B, at, s.targetBpm);
  if (meas) {
    s.measAt = at;
    if (!s.measSince) s.measSince = at;
  }
  // SPEC-SPIRAL-PRACTICE §4.1: a qualifying take records the cold measurement (whatever its verdict) and moves lastQual
  const cold = !!opts.coldOk && coldTake(s, at);
  // L-149 follow-up: the first qualifying take after a break, warmed up by one take of the item only — its warm-up's ♩
  // goes on the pass-log entry (passCold decides, at ≤ WARM_EXCUSE_SHARE of this take's ♩)
  const wu =
    opts.coldOk && !cold && isCold(s.lastQual, at) && !!s.warmAt && !isCold(s.warmAt, at) && (!s.lastQual || s.warmAt > s.lastQual) && s.warmN === 1 && s.warmBpm
      ? s.warmBpm
      : undefined;
  // SKILLS-FIX §1.7 / §1.6: every new cold-record entry carries the take's verdict, and a round's counted take its round id
  const tag = { v: metrics.verdict, ...(opts.round ? { rid: opts.round } : {}) };
  if (opts.coldOk) {
    if (cold) {
      s.cold = capRecord([...(s.cold ?? []), { at, bpm: B, clean, gap: s.lastQual ? Date.parse(at) - Date.parse(s.lastQual) : null, ...(s.activeMs ? { ms: s.activeMs } : {}), ind: indNow(s, at, B, s.targetBpm ?? 0), ...tag }]);
      s.coldAt = at;
    }
    s.lastQual = at;
    if (!s.coldSince) s.coldSince = at;
    // 2026-12-09 the cold record: a check that is not cold by §4.1 (after one light warm-up), whatever its verdict
    if (!cold && wu) s.checks = capRecord([...(s.checks ?? []), { at, bpm: B, clean, wu, ...(meas ? { meas: true as const } : {}), ind: indNow(s, at, B, s.targetBpm ?? 0, wu), ...tag }]);
    if (clean && target && bpm >= PASS_SHARE * target - 1e-9 && !s.firstTargetDay) {
      s.firstTargetDay = localDayOf(at);
      s.firstTargetAt = at;
    }
  }
  // the measuring take is the day's check too (the cold record), whatever its verdict
  if (!cold && !wu && meas) s.checks = capRecord([...(s.checks ?? []), { at, bpm: B, clean, meas: true as const, ind: indNow(s, at, B, s.targetBpm ?? 0), ...tag }]);

  // A4: only takes at the goal (never after "Slower"), or in the level's pass band (≥ PASS_SHARE × the target, whatever
  // the stored goal and "Slower" say: SPEC-HOLISTIC-2 §1.6 V1 counts every clean take there), count.
  // SPEC-INPUT-SOURCE R5: a microphone take where MIDI is expected is not comparable — never a counting take.
  const counting = ((atGoal && !opts.slower) || (!!target && bpm >= PASS_SHARE * target - 1e-9)) && !metrics.nc;
  // SPEC-SOLO-PIANO v0.6 §10.2 item 3: a counting take's clean LH components, each on its own verdict (a failed part
  // credits nothing; the home pass follows the whole take as above)
  const cleanParts = metrics.parts ? { ...(metrics.parts.bass ? { bass: true as const } : {}), ...(metrics.parts.chord ? { chord: true as const } : {}) } : null;
  // (SPEC-LH-COMP-AXIS §4: a stage take's comping rung rides on the entry: it credits the rung's record, not the step's)
  if (counting && cleanParts && (cleanParts.bass || cleanParts.chord)) s.partLog = trimPassLog([...(s.partLog ?? []), { at, bpm: B, ...cleanParts, ...(metrics.lhRung ? { rung: metrics.lhRung } : {}) }], 60);
  if (clean) {
    s.cleanBpm = Math.max(s.cleanBpm, B);
    const day = localDayOf(at);
    const lastH = s.history[s.history.length - 1];
    if (lastH && localDayOf(lastH.at) === day) {
      // a working take replaces the day's warm-up / lead-in point whatever its tempo (review B2)
      if (B >= lastH.bpm || lastH.kind) s.history[s.history.length - 1] = { at, bpm: B, cv: cv ?? 0 };
    } else s.history.push({ at, bpm: B, cv: cv ?? 0 });
    if (s.history.length > 200) s.history.splice(0, s.history.length - 200);
    if (counting) {
      s.passLog!.push({ at, bpm: B, ...(cold ? { cold: true as const } : {}), ...(wu ? { wu } : {}), ...(meas ? { meas: true as const } : {}) });
      s.passLog = trimPassLog(s.passLog!, 60);
    }
    // Owner Q42 (2026-12-06): last time's finishing tempo — the item's last clean working take (qualifying: pulsed, full
    // click, not a challenge / probe / coordination-stage take — a list run's never after "Slower"; or the measuring
    // take) and its day
    if ((opts.coldOk || meas || opts.endOk) && !metrics.nc) {
      s.endBpm = { day: localDayOf(at), bpm: B, at };
      s.endFrom ??= at;
    }
  }

  let action: LadderAction = 'again';
  let message: { en: string; he: string };
  let grade: MissGrade;
  // the next ask after a take that was not clean: the goal, never above the tempo just played (a take played under the
  // goal — after "Slower" or a hands-free drop — and missed or "almost" had asked the goal again, faster than the miss:
  // drills no-stall sweep 2026-12-10, I4). The stored goal is unchanged.
  const again = (g: number) => Math.max(MIN_BPM, Math.min(g, B));
  // §9.2a: the misses in a row count only on one day at one tempo (tempoRule nextMissRun's run): a new day or another
  // tempo starts the count over; an "almost" clears it (below)
  const today0 = localDayOf(at);
  if (s.fails > 0 && (!s.failsAt || s.failsAt.day !== today0 || Math.abs(s.failsAt.bpm - bpm) >= 0.5)) s.fails = 0;
  // the take graded once, at the speed it was played; today's clean tempo (the day's point in the history) floors a "two"
  // and is where a "reset" goes, else the item's start (the catch-up share of its reached tempo)
  const npbT = npbOf(metrics, bpm);
  const playedNps = (bpm * npbT) / 60;
  const lastH0 = s.history[s.history.length - 1];
  const todayClean = lastH0 && !lastH0.kind && localDayOf(lastH0.at) === today0 ? lastH0.bpm : 0;
  const reached0 = reachedOf(state, Date.parse(at) || Date.now());
  const gradeOf = (): MissGrade =>
    missGrade(metrics, {
      nps: playedNps,
      run: s.fails > 0 ? { id: s.itemId, run: s.fails, rights: [], bars: null, cleans: 0, nps: playedNps, same: s.fails } : null,
      ...(todayClean > 0 ? { lastClean: (todayClean * npbT) / 60 } : {}),
      ...(reached0 > 0 ? { start: (reached0 * CATCH_UP * npbT) / 60 } : {}),
    });
  if (clean) {
    s.fails = 0;
    // (a clean take answers the misses: failsAt then marks only a miss with no clean take since — achievement.ts missCap)
    delete s.failsAt;
    if (s.missedAt !== undefined && B > s.missedAt + 0.5) delete s.missedAt;
    if (atGoal) {
      s.streak += 1;
      const need = CLEAN_IN_A_ROW;
      if (s.streak >= need && target && goal0 >= target && !noCeiling(s.itemId)) {
        // The level's tempo: stay here (3 clean on 2 days pass the item).
        s.streak = 0;
        message = LADDER_LINES.levelTempo(goal0);
      } else if (s.streak >= need) {
        // (improvisation: no target ceiling — the climb goes on past the stage's listed target, owner 2026-12-13)
        s.goalBpm = noCeiling(s.itemId) ? ladderUp(Math.max(goal0, B), metrics, bpm, undefined, state, at) : capped(ladderUp(Math.max(goal0, B), metrics, bpm, target || undefined, state, at));
        s.streak = 0;
        action = 'raise';
        message = LADDER_LINES.raised(B, s.goalBpm, need);
      } else
        message = LADDER_LINES.cleanCount(s.streak, B, need);
    } else
      message = LADDER_LINES.cleanUnder(B, goal0);
    // owner 2026-12-06 (SPEC-CLIMB-SYNC §9.2a, tempoRule missGrade): the size of the miss sets the count toward lowering
    // the goal — a "hold" (right notes in the wrong octave, slips within the free ones, a run-away from the click with every
    // note right) never counts; "one" counts one miss, "two" two; a "reset" goes back to today's clean tempo at once
  } else if (metrics.verdict === 'not' && (grade = gradeOf()).grade !== 'hold') {
    s.streak = 0;
    s.fails += grade.grade === 'one' ? 1 : FAILS_TO_LOWER;
    s.failsAt = { day: today0, bpm };
    s.missedAt = Math.min(s.missedAt ?? Infinity, B);
    if (s.fails >= FAILS_TO_LOWER) {
      // §9.2b: the grade (of the take as played) applied to the goal — one / two of the one rule's drops, a reset back to
      // today's clean tempo (else the start), a "two" floored there (tempoRule dropNps); the ladder keeps its whole-♩ grid
      s.goalBpm = Math.max(MIN_BPM, Math.min(goal0 - 1, Math.round((dropNps((goal0 * npbT) / 60, grade) * 60) / npbT)));
      s.fails = 0;
      action = 'lower';
      message =
        grade.grade === 'reset' && grade.anchor === 'clean' ? LADDER_LINES.backToClean(again(s.goalBpm)) : grade.grade === 'reset' && grade.anchor === 'start' ? LADDER_LINES.backToStart(again(s.goalBpm)) : grade.base === 'one' ? LADDER_LINES.twoMisses(again(s.goalBpm)) : LADDER_LINES.manyMissed(again(s.goalBpm));
    } else
      message = LADDER_LINES.notYet(again(goal0));
  } else if (metrics.verdict === 'not') {
    s.streak = 0;
    message = LADDER_LINES.notYet(again(goal0));
  } else {
    s.streak = 0;
    // an "almost" clears the misses in a row (tempoRule nextMissRun)
    s.fails = 0;
    message = LADDER_LINES.almost(again(goal0));
  }
  // owner rule 2026-12-11: a list run's line after a take that did not pass names the one diagnosis (what was measured
  // and what it should have been) in place of the bare "Not yet" / "Almost", or before what the tempo does
  if (!clean && metrics.verdict !== 'clean') {
    const d = missWhy(metrics);
    const head = (x: string, h: string) => (x.startsWith(h) ? x.slice(h.length) : null);
    const en = head(message.en, 'Not yet') ?? head(message.en, 'Almost');
    const he = head(message.he, 'עוד לא') ?? head(message.he, 'כמעט');
    message = { en: en !== null ? `${d.en}${en}` : `${d.en}. ${message.en}`, he: he !== null ? `${d.he}${he}` : `${d.he}. ${message.he}` };
  }

  // A-VAR-B-2 (SPEC-BADGES §12.1): a combination take that left a graded axis unmeasured (mic Touch) dates nothing
  const dated = opts.test ? s : withItemDates(s, at, clean && fullyMeasured(metrics.axes) ? B : 0);
  const res: LadderResult = { state: dated, next: { bpm: clean ? s.goalBpm : again(s.goalBpm), action }, message };
  if (target && s.goalBpm >= target) res.targetReached = true;
  return res;
}

// ───────────────────────────── SPEC-BADGES §1.1: set-once item dates ─────────────────────────────

/** T02's tiers (×1.4, ×1.8); `climbAt[k − 1]` is indexed by them. */
export const CLIMB_TIERS = [1.4, 1.8] as const;
/** T02: a climb counts only when the record day is at least this many days after the first clean take. */
export const CLIMB_MIN_DAYS = 14;
/** T03: clean at or above this share of the target, once closed. */
export const OVER_SHARE = 1.25;
const DAY_MS = 86400000;

/** closed(st) (§1.1): the item passed its level target. */
export const itemClosed = (st: ItemState): boolean => !!st.targetBpm && itemPass(st, 0, st.targetBpm).target;

/** The qualifying date of `closed`: the pass-log entry at which PASS_TAKES and PASS_DAYS (sessions) first both hold. */
export function closedQualifyingDate(st: ItemState): string | undefined {
  if (!st.targetBpm) return undefined;
  const all = st.passLog ?? (st.history ?? []).filter((h) => !h.kind).map((h) => ({ at: h.at, bpm: h.bpm }));
  const key = sessionKeyOf(st);
  const days = new Set<string>();
  let n = 0;
  for (const x of [...all].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))) {
    if (x.bpm < PASS_SHARE * st.targetBpm - 1e-9) continue;
    n += 1;
    if (key.counts(key(x.at))) days.add(key(x.at));
    if (n >= PASS_TAKES && days.size >= PASS_DAYS) return x.at;
  }
  return undefined;
}

/** The qualifying date of T03's condition (a clean record ≥ 1.25 × target, not before the close). */
export function overQualifyingDate(st: ItemState): string | undefined {
  if (!st.targetBpm || !itemClosed(st)) return undefined;
  const from = st.closedAt ?? closedQualifyingDate(st) ?? '';
  const h = (st.history ?? []).filter((x) => x.bpm >= OVER_SHARE * st.targetBpm! - 1e-9).map((x) => (x.at < from ? from : x.at)).sort();
  return h[0];
}

/** The qualifying date of T02 slot k − 1: the first history record ≥ 14 days after the first clean with the ratio. */
export function climbQualifyingDate(st: ItemState, k: number): string | undefined {
  const f = st.firstClean;
  if (!f || !(f.bpm > 0)) return undefined;
  const t0 = Date.parse(f.at);
  const tier = CLIMB_TIERS[k - 1];
  const hit = (st.history ?? []).filter((x) => Date.parse(x.at) - t0 >= CLIMB_MIN_DAYS * DAY_MS - 1 && x.bpm / f.bpm >= tier - 1e-9).map((x) => x.at).sort();
  return hit[0];
}

const minDate = (...xs: (string | null | undefined)[]): string | undefined => {
  let m: string | undefined;
  for (const x of xs) if (x && (!m || x < m)) m = x;
  return m;
};
export { minDate as earliestDate };

/**
 * The set-once dates after a practice take at `at` (cleanBpm `cleanB` when the take was clean, else 0). Each date is
 * written once and never moves later; pure. A test take never calls this (B12).
 */
export function withItemDates(st: ItemState, at: string, cleanB: number): ItemState {
  let s = st;
  const set = (patch: Partial<ItemState>) => (s = s === st ? { ...st, ...patch } : { ...s, ...patch });
  if (cleanB > 0 && !s.firstClean) set({ firstClean: { at, bpm: cleanB } });
  if (!s.closedAt && itemClosed(s)) set({ closedAt: minDate(closedQualifyingDate(s), at) });
  if (s.closedAt && !s.overAt && s.targetBpm && s.cleanBpm >= OVER_SHARE * s.targetBpm - 1e-9) set({ overAt: at < s.closedAt ? s.closedAt : at });
  if (cleanB > 0 && s.firstClean && s.firstClean.bpm > 0 && Date.parse(at) - Date.parse(s.firstClean.at) >= CLIMB_MIN_DAYS * DAY_MS - 1) {
    const slots = (s.climbAt ?? []).slice();
    let changed = false;
    CLIMB_TIERS.forEach((tier, i) => {
      if (!slots[i] && cleanB / s.firstClean!.bpm >= tier - 1e-9) (slots[i] = at), (changed = true);
    });
    if (changed) set({ climbAt: CLIMB_TIERS.map((_, i) => slots[i] ?? null) });
  }
  return s;
}

/** §1.1 Backfill (one time, at the badge migration): the set-once dates of an item that predates them. Where the
 *  pass log or history no longer holds the entry, the date is `last` (a stated gap). Pure; returns the same object
 *  when nothing is added. `channels[ch].at` = `last` for a channel with clean ≥ 1. */
export function backfillItemDates(st: ItemState): ItemState {
  let s = st;
  const set = (patch: Partial<ItemState>) => (s = { ...s, ...patch });
  if (!s.firstClean && s.cleanBpm > 0) {
    const h = [...(s.history ?? [])].sort((a, b) => (a.at < b.at ? -1 : 1))[0];
    set({ firstClean: h ? { at: h.at, bpm: h.bpm } : { at: s.last, bpm: s.cleanBpm } });
  }
  if (!s.closedAt && itemClosed(s)) set({ closedAt: closedQualifyingDate(s) ?? s.last });
  if (s.closedAt && !s.overAt && s.targetBpm && s.cleanBpm >= OVER_SHARE * s.targetBpm - 1e-9) set({ overAt: overQualifyingDate(s) ?? s.last });
  if (s.firstClean) {
    const slots = CLIMB_TIERS.map((_, i) => s.climbAt?.[i] ?? climbQualifyingDate(s, i + 1) ?? null);
    if (slots.some(Boolean) && slots.some((x, i) => x !== (s.climbAt?.[i] ?? null))) set({ climbAt: slots });
  }
  if (s.channels) {
    let ch = s.channels;
    for (const [k, v] of Object.entries(s.channels)) if (v && v.clean >= 1 && !v.at) ch = { ...ch, [k]: { ...v, at: s.last } };
    if (ch !== s.channels) set({ channels: ch });
  }
  return s;
}

/** Backfill over a whole item map (same object when nothing changed). */
export function backfillItems(items: Record<string, ItemState> | undefined): Record<string, ItemState> | undefined {
  if (!items) return items;
  let out: Record<string, ItemState> | null = null;
  for (const [id, st] of Object.entries(items)) {
    const b = backfillItemDates(st);
    if (b !== st) (out ??= { ...items })[id] = b;
  }
  return out ?? items;
}

// ───────────────────────────── weakness and today's items ─────────────────────────────

const toTime = (x: number | string): number => (typeof x === 'number' ? x : Date.parse(x));
const daysSince = (last: string, now: number | string): number => (last ? Math.max(0, (toTime(now) - Date.parse(last)) / 86400000) : 30);

function comps(s: ItemState) {
  return {
    gap: s.cleanBpm > 0 ? Math.max(0, (s.goalBpm - s.cleanBpm) / Math.max(1, s.goalBpm)) : 1,
    cv: s.ewma.cv,
    vsd: s.ewma.vsd,
    hands: s.ewma.hands,
    err: 1 - s.ewma.acc,
    // G8: missing control (1 − the touch score); items without touch goals sit at 0 like a perfect one
    ctl: s.ewma.ctl === undefined ? 0 : 1 - s.ewma.ctl,
  };
}
const FLOOR = { gap: 0.05, cv: 0.01, vsd: 2, hands: 5, err: 0.02, ctl: 0.05 };
const W = { gap: 0.35, cv: 0.25, vsd: 0.15, hands: 0.15, err: 0.1, ctl: 0.15 };

/**
 * Weakness of an item (research §6.1): weighted robust z-scores against the player's own peers
 * (e.g. the same family across keys) × staleness. Higher = weaker / more due.
 */
export function weakness(state: ItemState, peers: ItemState[], now: number | string = Date.now()): number {
  const ps = peers.length ? peers : [state];
  const me = comps(state);
  const all = ps.map(comps);
  let z = 0;
  for (const k of Object.keys(W) as (keyof typeof W)[]) {
    const xs = all.map((c) => c[k]);
    const med = median(xs);
    const mad = median(xs.map((x) => Math.abs(x - med))) * 1.4826;
    z += W[k] * ((me[k] - med) / Math.max(mad, FLOOR[k]));
  }
  const days = daysSince(state.last, now);
  const staleness = 1 + Math.min(1.5, Math.log2(1 + days) / 3);
  return Math.max(0, z + 2) * staleness;
}

export type TodayRole = 'warm-up' | 'weak' | 'maintenance' | 'variant' | 'new';
export interface TodayItem {
  drill: Drill;
  role: TodayRole;
  state?: ItemState;
}

const isVariant = (d: Drill): boolean => {
  const s = d.spec;
  return (!!s.variant && s.variant !== 'even') || (!!s.articulation && s.articulation !== 'legato') || (!!s.dynamics && s.dynamics !== 'even-mf');
};

/**
 * Today's Technique block (spec §9): 1 warm-up (known, easy) → 2–3 weakest → 1 maintenance (mastered, longest unseen)
 * → 1 variant; new items fill the gaps. Keys are interleaved (no two neighbours in the same key when avoidable).
 */
export function todaysItems(states: ItemState[] | Record<string, ItemState>, candidates: Drill[], n = 5, now: number | string = Date.now()): TodayItem[] {
  const map: Record<string, ItemState> = Array.isArray(states) ? Object.fromEntries(states.map((s) => [s.itemId, s])) : states;
  const stOf = (d: Drill): ItemState | undefined => (map[d.itemId] && map[d.itemId].takes > 0 ? map[d.itemId] : undefined);
  const known = candidates.filter((d) => stOf(d));
  const fresh = candidates.filter((d) => !stOf(d));
  const peers = (f: FamilyId) => Object.values(map).filter((s) => s.family === f && s.takes > 0);
  const scored = known.map((d) => {
    const st = stOf(d)!;
    return {
      d,
      st,
      w: weakness(st, peers(st.family), now),
      mastery: st.cleanBpm / Math.max(1, st.goalBpm),
      days: daysSince(st.last, now),
    };
  });
  const picked: TodayItem[] = [];
  const has = (d: Drill) => picked.some((p) => p.drill.itemId === d.itemId);
  const push = (d: Drill, role: TodayRole) => {
    if (!has(d) && picked.length < n) picked.push({ drill: d, role, state: stOf(d) });
  };

  // 1. Warm-up: the most mastered known item (least weak on ties); else the first new one.
  const warm = scored.filter((x) => x.st.cleanBpm > 0).sort((a, b) => b.mastery - a.mastery || a.w - b.w)[0];
  if (warm) push(warm.d, 'warm-up');
  else if (fresh.length) push(fresh[0], 'new');

  // 2. The weakest 2–3, preferring distinct keys.
  const nWeak = Math.max(1, Math.min(3, n - 3));
  const weakSorted = scored.filter((x) => !has(x.d)).sort((a, b) => b.w - a.w);
  const usedKeys = new Set<number>();
  let added = 0;
  for (const x of weakSorted) {
    if (added >= nWeak) break;
    if (usedKeys.has(x.d.spec.key) && weakSorted.some((y) => !has(y.d) && !usedKeys.has(y.d.spec.key) && y !== x)) continue;
    push(x.d, 'weak');
    usedKeys.add(x.d.spec.key);
    added++;
  }
  for (const x of weakSorted) if (added < nWeak && !has(x.d)) (push(x.d, 'weak'), added++);

  // 3. Maintenance: mastered (clean at ≥ 90 % of goal), longest since practiced.
  const maint = scored.filter((x) => !has(x.d) && x.st.cleanBpm >= 0.9 * x.st.goalBpm).sort((a, b) => b.days - a.days)[0];
  if (maint) push(maint.d, 'maintenance');

  // 4. A variant (rhythm / articulation / dynamics), preferably of a picked family + key.
  const variants = candidates.filter((d) => !has(d) && isVariant(d));
  const near = variants.find((d) => picked.some((p) => p.drill.spec.family === d.spec.family && p.drill.spec.key === d.spec.key));
  if (near ?? variants[0]) push((near ?? variants[0])!, 'variant');

  // 5. Fill: new items, then the next weakest.
  for (const d of fresh) push(d, 'new');
  for (const x of weakSorted) push(x.d, 'weak');

  // Interleave keys after the warm-up.
  const out = picked.slice(0, 1);
  const rest = picked.slice(1);
  while (rest.length) {
    const prevKey = out.length ? out[out.length - 1].drill.spec.key : -1;
    const k = rest.findIndex((p) => p.drill.spec.key !== prevKey);
    out.push(rest.splice(k >= 0 ? k : 0, 1)[0]);
  }
  return out;
}

/**
 * Family level for the Technique map: the mean tempo band (1–7) of the clean tempos of the family's practiced items
 * (0 = nothing clean yet), one decimal. Pass the drills to convert bpm → notes/s exactly; otherwise 8ths are assumed.
 */
export function familyLevel(states: ItemState[] | Record<string, ItemState>, family: FamilyId, drills?: Drill[] | Record<string, Drill>): number {
  const list = (Array.isArray(states) ? states : Object.values(states)).filter((s) => s.family === family && s.takes > 0);
  if (!list.length) return 0;
  const dmap: Record<string, Drill> = !drills ? {} : Array.isArray(drills) ? Object.fromEntries(drills.map((d) => [d.itemId, d])) : drills;
  const bands = list.map((s) => {
    if (s.cleanBpm <= 0) return 0;
    const d = dmap[s.itemId];
    const nps = d ? npsOf(d, s.cleanBpm) : (s.cleanBpm / 60) * 2;
    return tempoBand(nps);
  });
  return Math.round((bands.reduce((a, b) => a + b, 0) / bands.length) * 10) / 10;
}
