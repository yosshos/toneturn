// The promotion-round runner (docs/SPEC-SKILLS-FIX.md §1.4, §1.5 rule 2, §1.6; chunk K6): ONE protocol in every module,
// the daily workout included, and the one the 180-day sim drives. Pure: the modules render its steps and feed back what
// the writer did; the runner says what to play next and which round record to write.
//
//   1. Brief: Start / Later (a FOLDED round — owner 2026-12-20, the session's first cold takes — has none: it starts at
//      once, `startRun`). Later writes nothing; it is that session's offer (roundPlan `SessionRounds.deferred`) and
//      moves the round to the start of the next session (`carried`, `sessionRoundsOf` below).
//   2. Start fixes the round id (`roundRid`, stamped with the Start time = `startedAt`). The record is written (`open`)
//      with the first take the module reports, so a round nobody played leaves no row.
//   3. Per item:
//      • known item (drill, timed vocal): ONE light own warm-up from tempo/warm.ts `warmPlan` (`round`: WARM_MAX_ROUND; writer opts
//        `kind: 'warm'`, `round: rid`), NEVER redone — whatever its verdict, the counted take follows. A missed warm-up is
//        never a round take and never a `not`. A second warm-up (warmN 2 → no `wu`) would make the counted take no
//        check, which the countable check below catches (a spare is served).
//      • fresh item (excerpt, phrase, block): no own warm-up; the round's lead-in (one seen item at ≤ t − 1) is played
//        once before the first counted take and never counted.
//      • untimed vocal item: no own warm-up (the session's SOVT warm-up covers it).
//   4. Countable check: after each counted take the module reports whether the writer wrote a `cold` entry, or a `checks`
//      entry passing `passCold`, carrying the rid (`countableDrill` for drills). If not, the take stays ordinary practice
//      and the next spare takes its place; with no spare left the record ends `abandoned` (no try).
//   5. End: after the last counted take, `passed` / `failed` by the one pass rule (`roundPasses`).
//   Leaving early (`runLeave`): after any counted take that is not clean → `failed` (m19); else `abandoned`. Leaving
//   before any take writes nothing and counts as Later.
//
// Sight-reading and By ear (fresh-items) run the same steps, but their round IS the salted takes (practice/freshRound.ts:
// one fresh passage per sampled key, each salted as a round take; announced, nothing else stored), so the runner writes
// no record for them; a fresh round left before its last key is no try (never a loss), and it passes with
// `roundCleanNeed(n)` of its n keys clean. Ear's SPRT round runs in earLevel.ts (an `external` step); a performance round
// stays in the piece coach.

import type { CourseId } from './courses';
import type { ItemState, Verdict } from './drills/types';
import { passCold, WARM_EXCUSE_SHARE } from './drills/ladder';
import { warmOn, warmPlan } from './tempo/warm';
import { roundPasses, roundRid, roundTakesOf, type RoundRecord, type RoundStatus, type RoundTake } from './promotion';
import { blockItemId } from './improvEvidence';
import type { RoundMeas } from './roundMiss';
import { roundCleanNeed } from './practice/freshRound';
import type { RoundCand, RoundItem, SessionRounds } from './roundPlan';
import { sessionStartOf } from './roundPlan';
import { COLD_GAP_MS, type Session } from './measure/sessionsAdapter';

/** The brief's line under the title (§1.9 keys; the strings are the modules' catalogue). */
export type RoundBriefKey = 'roundBriefCold' | 'roundBriefPick' | 'roundBriefRetry' | 'roundBriefRead' | 'roundBriefEar' | 'roundBriefBlock' | 'roundBriefVoice';

export type RunPhase = 'brief' | 'running' | 'later' | 'done';

export interface RoundRun {
  cand: RoundCand;
  deviceId: string;
  phase: RunPhase;
  /** The round id (= the record id), fixed at Start. */
  rid: string | null;
  startedAt: number | null;
  /** The counted items still to play, in order (head = the current one). */
  queue: RoundItem[];
  /** The spares not served yet. */
  spares: RoundItem[];
  /** The lead-in is still to play (fresh-items, before the first counted take). */
  leadIn: RoundItem | null;
  /** The head's own warm-up has been played. */
  warmed: boolean;
  /** The warm-up tempo of every known drill item (served and spare), fixed at the start. */
  warmBpm: Record<string, number>;
  /** The round record, once the first take is reported (fresh-items: kept in the run only, never written). */
  record: RoundRecord | null;
  /** The final status (phase 'done'); null = ended with nothing written (left before any take). */
  status: RoundStatus | null;
}

/** What the module plays now, with the opts it passes to the writer (ladder `TakeOpts`: `kind`, `coldOk`, `round`). */
export type RunStep =
  | { kind: 'brief'; cand: RoundCand; line: RoundBriefKey }
  | { kind: 'lead-in'; item: RoundItem; opts: Record<string, never> }
  | { kind: 'warm'; item: RoundItem; bpm: number | null; opts: { kind: 'warm'; round: string } }
  | { kind: 'take'; item: RoundItem; bpm: number | null; n: number; of: number; opts: { coldOk: true; round: string } }
  | { kind: 'external'; item: RoundItem }
  | { kind: 'later' }
  | { kind: 'end'; status: RoundStatus | null };

/** What the module reports after a step was played. `countable` matters for a counted take only (§1.4 step 4). */
export interface RunTake {
  at: number;
  verdict: Verdict;
  countable?: boolean;
  /** What a take that was not clean measured against its target (roundMiss `roundMeasOf`). */
  meas?: RoundMeas;
}

export interface RunOut {
  run: RoundRun;
  /** The record to write to the round row (`roundRecordRow`), or null. */
  write: RoundRecord | null;
}

/** The id a round item's take has on the record (`takes[].exerciseId`; a block take: its level, the key beside it). */
export function roundTakeId(it: RoundItem): string {
  switch (it.kind) {
    case 'drill':
      return it.exerciseId;
    case 'fresh':
      return it.drill.itemId;
    case 'vocal':
      return `voice:${it.ref}`;
    case 'block':
      return blockItemId(it.level);
    default:
      return 'ear-sprt';
  }
}
/** The id a served item has on the record (`items`): the take id, a block with its key (improvEvidence `openBlockRound`). */
export const roundItemId = (it: RoundItem): string => (it.kind === 'block' ? `${blockItemId(it.level)}@${it.key}` : roundTakeId(it));

const keyOf = (it: RoundItem): number | null => (it.kind === 'drill' ? it.key : it.kind === 'block' ? it.key : null);
const tierOf = (it: RoundItem, t: number): number => ('tier' in it ? it.tier : t);
/** A known item gets its own light warm-up: a drill, a timed vocal item. */
const warms = (it: RoundItem): boolean => it.kind === 'drill' || (it.kind === 'vocal' && it.timed);
const warmKey = (it: RoundItem): string => (it.kind === 'drill' ? it.itemId : roundTakeId(it));
/** Does this round kind keep a record (every kind but fresh-items, whose salted takes are the round)? */
const recorded = (c: RoundCand): boolean => c.kind !== 'fresh-items';

/** The brief's line by round kind and item kind. */
function briefLine(c: RoundCand): RoundBriefKey {
  if (c.kind === 'ear-sprt') return 'roundBriefEar';
  // owner 2026-12-20: a retry plays only what missed last time (2026-12-21: and what is not confirmed in practice yet)
  if (c.kept) return 'roundBriefRetry';
  if (c.kind === 'unseen-blocks') return 'roundBriefBlock';
  if (c.kind === 'fresh-items') return c.items[0]?.kind === 'fresh' && c.items[0].mode === 'ear' ? 'roundBriefEar' : 'roundBriefRead';
  if (c.items[0]?.kind === 'vocal') return 'roundBriefVoice';
  // §1.5 rule 4 (default 2026-12-20): the learner's pick opens the round, not counted
  return c.leadIn?.kind === 'drill' ? 'roundBriefPick' : 'roundBriefCold';
}

/** The end status of a complete round: the one record pass rule; fresh-items: `roundCleanNeed(n)` of its n keys clean. */
function endStatus(c: RoundCand, takes: readonly RoundTake[]): RoundStatus {
  if (c.kind === 'fresh-items') return takes.filter((x) => x.verdict === 'clean').length >= roundCleanNeed(c.items.length) ? 'passed' : 'failed';
  // owner 2026-12-20: a retry's carried clean takes are judged with its own, by the one rule unchanged
  return roundPasses(c.kind, roundTakesOf({ kept: c.kept, takes: [...takes] })) ? 'passed' : 'failed';
}

/**
 * A new run of a served round, at its brief. `items` (the learner's item states) fixes each known drill item's light
 * warm-up from the one warm-up engine (tempo/warm.ts warmPlan: ≤ WARM_SHARE of the tempo reached and one mark under the
 * target; none for an item with no tempo yet or played in this session).
 */
export function startRun(cand: RoundCand, o: { deviceId: string; items: Record<string, ItemState | undefined>; now: number }): RoundRun {
  const warmTo: Record<string, number> = {};
  for (const it of [...cand.items, ...cand.spares]) {
    if (it.kind !== 'drill') continue;
    // the one warm-up engine (tempo/warm.ts, SPEC-WARMUP §2.7): one warm take (WARM_MAX_ROUND); none for an item with no
    // tempo yet or played in this session
    const p = warmPlan({ st: o.items[it.itemId], next: it.bpm, now: o.now, round: true, floor: 1 });
    // a warm-up above WARM_EXCUSE_SHARE of the take's tempo would void the check (passCold): a slow item (♩33, whose
    // lowest mark under it is ♩30) then plays its counted take cold, with no warm-up (found 2026-12-20 by the random draw)
    if (warmOn(p) && Math.round(p.bpm) <= WARM_EXCUSE_SHARE * it.bpm + 1e-9) warmTo[it.itemId] = Math.round(p.bpm);
  }
  const run: RoundRun = { cand, deviceId: o.deviceId, phase: 'brief', rid: null, startedAt: null, queue: [...cand.items], spares: [...cand.spares], leadIn: cand.leadIn, warmed: false, warmBpm: warmTo, record: null, status: null };
  // owner 2026-12-20: a folded round is the session's first cold takes — no brief, it runs at once
  return cand.folded ? runStart(run, o.now) : run;
}

/** What to play now. */
export function runStep(run: RoundRun): RunStep {
  if (run.phase === 'brief') return { kind: 'brief', cand: run.cand, line: briefLine(run.cand) };
  if (run.phase === 'later') return { kind: 'later' };
  if (run.phase === 'done') return { kind: 'end', status: run.status };
  const head = run.queue[0];
  if (head.kind === 'ear-sprt') return { kind: 'external', item: head };
  const rid = run.rid!;
  if (run.leadIn) return { kind: 'lead-in', item: run.leadIn, opts: {} };
  if (warms(head) && !run.warmed && (head.kind !== 'drill' || run.warmBpm[warmKey(head)] !== undefined)) return { kind: 'warm', item: head, bpm: head.kind === 'drill' ? run.warmBpm[warmKey(head)] : null, opts: { kind: 'warm', round: rid } };
  const done = run.record?.takes.length ?? 0;
  return { kind: 'take', item: head, bpm: head.kind === 'drill' ? head.bpm : null, n: done + 1, of: done + run.queue.length, opts: { coldOk: true, round: rid } };
}

/** Start on the brief: the round id is fixed now (`startedAt` = this time). */
export function runStart(run: RoundRun, at: number): RoundRun {
  if (run.phase !== 'brief') return run;
  const c = run.cand;
  return { ...run, phase: 'running', rid: roundRid(run.deviceId, c.course, c.area, at), startedAt: at };
}

/** Later on the brief: nothing written; the module marks the area deferred for this session (`LaterMark`). */
export function runLater(run: RoundRun): RoundRun {
  return run.phase === 'brief' ? { ...run, phase: 'later' } : run;
}

function opened(run: RoundRun): RoundRecord {
  if (run.record) return run.record;
  const c = run.cand;
  return { id: run.rid!, course: c.course, area: c.area, t: c.t, kind: c.kind, deviceId: run.deviceId, startedAt: run.startedAt!, status: 'open', retry: !!c.kept, takes: [], shown: false, items: c.items.map(roundItemId), v: 1, ...(c.kept ? { kept: c.kept } : {}) };
}

/** The record to write, when this round kind keeps one. */
const toWrite = (run: RoundRun, rec: RoundRecord | null): RoundRecord | null => (rec && recorded(run.cand) ? rec : null);

/** The step just played, as the module's writer took it. Returns the run and the record to write (null = none). */
export function runPlayed(run: RoundRun, x: RunTake): RunOut {
  if (run.phase !== 'running') return { run, write: null };
  const step = runStep(run);
  if (step.kind === 'external') return { run, write: null };
  const rec = opened(run);
  if (step.kind === 'lead-in') {
    const next = { ...run, leadIn: null, record: rec };
    return { run: next, write: toWrite(run, run.record ? null : rec) };
  }
  if (step.kind === 'warm') {
    // a missed warm-up is never a round take, never a `not` and never redone (M5): the counted take follows
    const next = { ...run, warmed: true, record: rec };
    return { run: next, write: toWrite(run, run.record ? null : rec) };
  }
  if (step.kind !== 'take') return { run, write: null };
  const head = run.queue[0];
  const rest = run.queue.slice(1);
  if (x.countable === false) {
    // §1.4 step 4: not a check (another device touched the item, the warm-up voided it): ordinary practice; a spare
    // takes its place (it gets its own warm-up); with none left the round is abandoned — no try
    const [spare, ...spares] = run.spares;
    if (!spare) {
      const end = { ...rec, status: 'abandoned' as const };
      return { run: { ...run, queue: rest, record: end, phase: 'done', status: 'abandoned' }, write: toWrite(run, end) };
    }
    const r2 = { ...rec, items: [...(rec.items ?? []), roundItemId(spare)] };
    return { run: { ...run, queue: [spare, ...rest], spares, warmed: false, record: r2 }, write: toWrite(run, r2) };
  }
  const take: RoundTake = { exerciseId: roundTakeId(head), key: keyOf(head), verdict: x.verdict, tier: tierOf(head, run.cand.t), at: x.at, ...(x.meas && x.verdict !== 'clean' ? { meas: x.meas } : {}) };
  const r2 = { ...rec, takes: [...rec.takes, take] };
  if (rest.length) return { run: { ...run, queue: rest, warmed: false, record: r2 }, write: toWrite(run, r2) };
  const status = endStatus(run.cand, r2.takes);
  const end = { ...r2, status };
  return { run: { ...run, queue: [], record: end, phase: 'done', status }, write: toWrite(run, end) };
}

/**
 * The learner leaves mid-round (§1.6, m19): after any counted take that is not clean → `failed`; else `abandoned` (no
 * try). Before any take: nothing written, and the round counts as Later (`deferred` true) — that session's offer. A fresh
 * round left before its last key is no try (practice/freshRound.ts): `abandoned`, nothing written.
 */
export function runLeave(run: RoundRun): RunOut & { deferred: boolean } {
  if (run.phase === 'brief') return { run: { ...run, phase: 'later' }, write: null, deferred: true };
  if (run.phase !== 'running') return { run, write: null, deferred: false };
  if (!run.record) return { run: { ...run, phase: 'done', status: null }, write: null, deferred: true };
  if (!recorded(run.cand)) return { run: { ...run, phase: 'done', status: 'abandoned' }, write: null, deferred: false };
  const rec = run.record;
  const status: RoundStatus = rec.takes.some((x) => x.verdict !== 'clean') ? 'failed' : 'abandoned';
  const end = { ...rec, status };
  return { run: { ...run, phase: 'done', record: end, status }, write: end, deferred: false };
}

/**
 * Ear's SPRT round (the `external` step) has decided or was left: the module wrote Ear's record (earLevel.ts, the SPRT
 * fields on the shared record type) as the round went; the run ends with that status. Null = left before any answer:
 * nothing counted, and the round is that session's offer (Later).
 */
export function runExternalEnd(run: RoundRun, status: RoundStatus | null): RunOut & { deferred: boolean } {
  if (run.phase !== 'running' || runStep(run).kind !== 'external') return { run, write: null, deferred: false };
  return { run: { ...run, queue: [], phase: 'done', status }, write: null, deferred: status === null };
}

/**
 * §1.4 step 4 for a drill item: did the writer make this take a check of the round? A `cold` entry carrying the rid, or a
 * `checks` entry carrying it that passes `passCold` (one light warm-up at ≤ WARM_EXCUSE_SHARE of its tempo).
 */
export function countableDrill(st: ItemState | undefined, rid: string): boolean {
  if (!st) return false;
  if ((st.cold ?? []).some((x) => x.rid === rid)) return true;
  return (st.checks ?? []).some((x) => x.rid === rid && passCold(x));
}

// ---------------------------------------------------------------------------------------------------------------------
// §1.5 rules 2, 8: Later is the session's offer and moves the round to the next session's start (local session state)

/** A Later tap (local, never synced): the area's round is put off at `at`. */
export interface LaterMark {
  course: CourseId;
  area: string;
  at: number;
}

/**
 * This session's rounds for the planner (`nextRound`): the course's records of this session, the areas put off this
 * session (Later = this session's offer: never offered again in it, and it counts toward the 1–2 offers), and the areas
 * put off in the PREVIOUS session with no record since (carried: served first at this session's start). `sessions` are
 * the course's practice sessions (oldest first); this session starts at `sessionStartOf(sessions, now)`.
 */
export function sessionRoundsOf(o: { course: CourseId; records: readonly RoundRecord[]; later: readonly LaterMark[]; sessions: readonly Session[]; now: number; minutes: number; precedence?: SessionRounds['precedence'] }): SessionRounds {
  const sessions = sessionsWithLater(o.sessions, o.later, o.course);
  const start = sessionStartOf(sessions, o.now);
  const prev = [...sessions].reverse().find((s) => s.start < start);
  const prevStart = prev ? prev.start : -Infinity;
  const mine = o.later.filter((m) => m.course === o.course);
  const recs = o.records.filter((r) => r.course === o.course);
  const records = recs.filter((r) => Math.max(r.startedAt, ...r.takes.map((x) => x.at ?? r.startedAt)) >= start);
  const deferred = new Set(mine.filter((m) => m.at >= start).map((m) => m.area));
  const carried = new Set(
    mine.filter((m) => m.at < start && m.at >= prevStart && !recs.some((r) => r.area === m.area && r.startedAt >= m.at) && !deferred.has(m.area)).map((m) => m.area),
  );
  return { records, deferred, carried, minutes: o.minutes, ...(o.precedence ? { precedence: o.precedence } : {}) };
}

/**
 * K7: a Later tap is session activity (the learner was there and chose): it joins the session it lies in, so a Later at a
 * session's brief, BEFORE that session's first take, still belongs to that session (else "this session" began at the
 * first take after it and the offer was forgotten: the round came back at once). Marks are merged as zero-take points by
 * the one gap rule (COLD_GAP_MS); take counts are unchanged.
 */
export function sessionsWithLater(sessions: readonly Session[], later: readonly LaterMark[], course: CourseId): Session[] {
  const marks = later.filter((m) => m.course === course).map((m) => m.at);
  if (!marks.length) return [...sessions];
  const pts = [...sessions.map((x) => ({ start: x.start, end: x.end, n: x.n, ok: x.ok })), ...marks.map((at) => ({ start: at, end: at, n: 0, ok: undefined as boolean | undefined }))].sort((a, b) => a.start - b.start);
  const out: Session[] = [];
  for (const x of pts) {
    const cur = out[out.length - 1];
    if (cur && x.start - cur.end < COLD_GAP_MS) {
      cur.end = Math.max(cur.end, x.end);
      cur.n += x.n;
      if (x.ok) cur.ok = true;
    } else out.push({ id: new Date(x.start).toISOString(), start: x.start, end: x.end, n: x.n, ...(x.ok ? { ok: true } : {}) });
  }
  return out;
}
