// SPEC-CLIMB-SYNC §3.3: two copies of one drill item (this device's and another device's) merged into one. Pure.
// The copy with more takes is the base; tempi and counts take the maximum, stages the union, logs the union by
// moment; a ceiling (the lowest missed challenge) takes the lower of two recent ones and goes once the clean tempo
// passed it. Merging is idempotent: an item merged with itself, or with a copy it already holds, comes out the same.

import { migrateExprId } from '../engine/drills/expr';
import type { ItemState } from '../engine/drills/types';
import { CLIMB_TIERS, climbQualifyingDate, closedQualifyingDate, earliestDate, itemClosed, overQualifyingDate, trimPassLog } from '../engine/drills/ladder';
import { localDayOf } from '../engine/localDay';
import { mergeModeLog } from '../engine/presentationMode';

/** The ladder's own caps (ladder.ts): the history keeps 200 days, the pass log 60 takes. */
const HISTORY_CAP = 200;
const PASS_CAP = 60;
/** Take times kept per item (ladder.ts TAKE_CAP). */
const TAKE_CAP = 300;
const CEIL_DAYS = 30;

type LogRow = { at: string; bpm: number };
const byMoment = (x: LogRow, y: LogRow) => (x.at < y.at ? -1 : x.at > y.at ? 1 : x.bpm - y.bpm);
/** The pass log: the union of takes (by moment and tempo), newest `cap` kept. */
function unionLog<T extends LogRow>(a: T[] | undefined, b: T[] | undefined, cap: number): T[] | undefined {
  if (!a && !b) return undefined;
  const seen = new Map<string, T>();
  for (const x of [...(a ?? []), ...(b ?? [])]) {
    const k = `${x.at}|${x.bpm}`;
    if (!seen.has(k)) seen.set(k, x);
  }
  const out = [...seen.values()].sort(byMoment);
  return out.length > cap ? out.slice(out.length - cap) : out;
}
/** The tempo history: one entry per day (the ladder replaces a day's entry when the tempo rises) — a working point over a
 *  marked warm-up / lead-in one whatever the tempo (spiral review round 2 N-c, as the ladder does on one device), then
 *  the higher tempo of a day, a tie to the later moment. */
function unionDays<T extends LogRow & { kind?: string }>(a: T[] | undefined, b: T[] | undefined): T[] {
  const days = new Map<string, T>();
  for (const x of [...(a ?? []), ...(b ?? [])]) {
    const k = localDayOf(String(x.at));
    const cur = days.get(k);
    const better = !cur || (!!cur.kind && !x.kind) || (!cur.kind === !x.kind && (x.bpm > cur.bpm || (x.bpm === cur.bpm && x.at > cur.at)));
    if (better) days.set(k, x);
  }
  const out = [...days.values()].sort(byMoment);
  return out.length > HISTORY_CAP ? out.slice(out.length - HISTORY_CAP) : out;
}

function mergeChannels(a: ItemState['channels'], b: ItemState['channels']): ItemState['channels'] {
  if (!a && !b) return undefined;
  const out: NonNullable<ItemState['channels']> = {};
  for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]) as Set<keyof NonNullable<ItemState['channels']>>) {
    const x = a?.[k];
    const y = b?.[k];
    const row: NonNullable<NonNullable<ItemState['channels']>[typeof k]> = { n: Math.max(x?.n ?? 0, y?.n ?? 0), clean: Math.max(x?.clean ?? 0, y?.clean ?? 0), best: Math.max(x?.best ?? 0, y?.best ?? 0) };
    // SPEC-BADGES §1.1: the set-once date merges at the earliest
    const at = earliestDate(x?.at, y?.at);
    if (at) row.at = at;
    // SPEC-REPERTOIRE-READING §3.1: the first take on the channel, from the copy that has the earlier one
    const first = x?.t0 && (!y?.t0 || x.t0 <= y.t0) ? x : y?.t0 ? y : null;
    if (first?.t0) Object.assign(row, { t0: first.t0, ...(first.c0 !== undefined ? { c0: first.c0 } : {}), ...(first.b0 !== undefined ? { b0: first.b0 } : {}), ...(first.tr !== undefined ? { tr: first.tr } : {}), ...(first.r0 !== undefined ? { r0: first.r0 } : {}) });
    out[k] = row;
  }
  return out;
}

const daysBetween = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;

function mergeCeil(a: ItemState['ceil'], b: ItemState['ceil']): ItemState['ceil'] {
  if (!a) return b;
  if (!b) return a;
  if (daysBetween(a.at, b.at) <= CEIL_DAYS) return a.nps < b.nps || (a.nps === b.nps && a.at >= b.at) ? a : b;
  return a.at >= b.at ? a : b;
}

/** The notes per beat a ceiling was measured at (saved with it); else from the id (`pb4` = 16ths); else unknown. */
const perOf = (ceil: NonNullable<ItemState['ceil']>, id: string): number | null => {
  if (ceil.npb && ceil.npb > 0) return ceil.npb;
  const m = /:pb(\d)/.exec(id);
  return m ? Number(m[1]) : null;
};
/** A stable text of an item (keys sorted): the last tie-break, so two devices always pick the same copy. */
const stable = (x: unknown): string => JSON.stringify(sorted(x && typeof x === 'object' && 'rev' in (x as object) ? portable(x as ItemState) : x));

/** Two copies of one item merged (SPEC-CLIMB-SYNC §3.3); `preferA`: `a` is the base whatever the takes (a save built on
 *  an older revision: its own tempo and goal stand, the rest is the union). */
export function mergeItem(a: ItemState, b: ItemState, preferA = false): ItemState {
  const aFirst = preferA ? true : a.takes !== b.takes ? a.takes > b.takes : (a.last ?? '') !== (b.last ?? '') ? (a.last ?? '') > (b.last ?? '') : stable(a) >= stable(b);
  const base = aFirst ? a : b;
  const other = aFirst ? b : a;
  const out: ItemState = { ...base };
  out.cleanBpm = Math.max(a.cleanBpm ?? 0, b.cleanBpm ?? 0);
  out.takes = Math.max(a.takes ?? 0, b.takes ?? 0);
  if (a.activeMs !== undefined || b.activeMs !== undefined) out.activeMs = Math.max(a.activeMs ?? 0, b.activeMs ?? 0);
  // SPEC-SCALE-SWITCHING §4.2: the draw counter, max per device like `takes`
  if (a.vyN !== undefined || b.vyN !== undefined) out.vyN = Math.max(a.vyN ?? 0, b.vyN ?? 0);
  const stages = [...new Set([...(base.stages ?? []), ...(other.stages ?? [])])];
  if (stages.length) out.stages = stages;
  out.history = unionDays(a.history, b.history);
  // §4.2: the trim keeps the newest cold entry, as the ladder's own trim does
  const passLog = unionLog(a.passLog, b.passLog, Infinity);
  if (passLog) out.passLog = trimPassLog(passLog, PASS_CAP);
  // A-PM-3 step 1: the level test's tally, max per field, the latest `at`
  if (a.test || b.test) {
    const x = a.test ?? b.test!;
    const y = b.test ?? a.test!;
    out.test = { n: Math.max(x.n, y.n), clean: Math.max(x.clean, y.clean), sight: Math.max(x.sight, y.sight), fresh: Math.max(x.fresh, y.fresh), bestBpm: Math.max(x.bestBpm, y.bestBpm), at: x.at >= y.at ? x.at : y.at };
  }
  const channels = mergeChannels(a.channels, b.channels);
  if (channels) out.channels = channels;
  // SPEC-PRESENTATION-MODES §3.1: the mode ring, the union by time (newest MODE_LOG)
  const modeLog = mergeModeLog(a.modeLog, b.modeLog);
  if (modeLog) out.modeLog = modeLog;
  // B11: the constraint marks, max per constraint and field (like the channel tallies)
  if (a.con || b.con) {
    const con: NonNullable<ItemState['con']> = {};
    for (const k of new Set([...Object.keys(a.con ?? {}), ...Object.keys(b.con ?? {})])) {
      const x = a.con?.[k] ?? [0, 0];
      const y = b.con?.[k] ?? [0, 0];
      con[k] = [Math.max(x[0], y[0]), Math.max(x[1], y[1])];
    }
    out.con = con;
  }
  // SPEC-VARIATIONS v2 §5.1: the per-axis marks of a combination item, max per value and field (like `con`)
  if (a.ax || b.ax) {
    const ax: NonNullable<ItemState['ax']> = {};
    for (const k of new Set([...Object.keys(a.ax ?? {}), ...Object.keys(b.ax ?? {})])) {
      const x = a.ax?.[k] ?? [0, 0];
      const y = b.ax?.[k] ?? [0, 0];
      ax[k] = x[1] >= y[1] ? x : y;
    }
    out.ax = ax;
  }
  if (a.axRes !== undefined || b.axRes !== undefined) out.axRes = Math.max(a.axRes ?? 0, b.axRes ?? 0);
  // SPEC-DIAGNOSTIC-FEEDBACK §5.3 / §6.1 / R6: the sounding and looked marks take the later moment; the side log the union
  const later = (x?: string, y?: string) => (!x ? y : !y ? x : x >= y ? x : y);
  const sound = later(a.lastSoundAt, b.lastSoundAt);
  if (sound) out.lastSoundAt = sound;
  const looked = later(a.lookedAt, b.lookedAt);
  if (looked) out.lookedAt = looked;
  const sideLog = unionLog(a.sideLog, b.sideLog, PASS_CAP);
  if (sideLog) out.sideLog = sideLog;
  // SPEC-SPIRAL-PRACTICE §4.1 cold takes: the union of the measurements, the later marks, the earlier set-once ones
  const cold = unionLog(a.cold, b.cold, PASS_CAP);
  if (cold) out.cold = cold;
  // the cold record's other checks (after one light warm-up, the measuring take; ladder.ts coldRecord)
  const checks = unionLog(a.checks, b.checks, PASS_CAP);
  if (checks) out.checks = checks;
  // the item's take times (owner 2026-12-09): the union by moment, newest TAKE_CAP — sessions are derived from them on read
  if (a.takeLog || b.takeLog) {
    // one entry per take time; the larger practice stamp wins (a fact each device saw at that moment)
    const seen = new Map<string, NonNullable<ItemState['takeLog']>[number]>();
    for (const x of [...(a.takeLog ?? []), ...(b.takeLog ?? [])]) if (!seen.has(x.at) || (x.r ?? 0) > (seen.get(x.at)!.r ?? 0)) seen.set(x.at, x);
    out.takeLog = [...seen.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)).slice(-TAKE_CAP);
  }
  // the LH components' clean takes (SOLO v0.6) and the rubato stage takes' times: unions by moment
  const partLog = unionLog(a.partLog, b.partLog, 60);
  if (partLog) out.partLog = partLog;
  if (a.stageLog || b.stageLog) {
    const byAt = new Map<string, NonNullable<ItemState['stageLog']>[number]>();
    for (const x of [...(a.stageLog ?? []), ...(b.stageLog ?? [])]) if (!byAt.get(x.at)?.c) byAt.set(x.at, x);
    out.stageLog = [...byAt.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)).slice(-30);
  }
  for (const k of ['lastQual', 'coldAt', 'warmAt', 'measAt'] as const) {
    const v = later(a[k], b[k]);
    if (v) out[k] = v;
  }
  // the warm-up count and ♩ go with the later warm-up (ladder.ts passCold)
  {
    const w = (a.warmAt ?? '') >= (b.warmAt ?? '') ? a : b;
    if (w.warmN !== undefined) out.warmN = w.warmN;
    else delete out.warmN;
    if (w.warmBpm !== undefined) out.warmBpm = w.warmBpm;
    else delete out.warmBpm;
  }
  for (const k of ['coldSince', 'firstTargetDay', 'firstTargetAt', 'measSince', 'endFrom', 'retainFrom'] as const) {
    const v = earliestDate(a[k], b[k]);
    if (v) out[k] = v;
  }
  // owner Q42 (2026-12-06): last time's finishing tempo — the later day's (a tie keeps this device's)
  const endBpm = !a.endBpm ? b.endBpm : !b.endBpm ? a.endBpm : (b.endBpm.at ?? b.endBpm.day) > (a.endBpm.at ?? a.endBpm.day) ? b.endBpm : a.endBpm;
  if (endBpm) out.endBpm = endBpm;
  // learner rate (rateEvents.ts): the acquisition recorded first stands (set once)
  const acq = !a.acq ? b.acq : !b.acq ? a.acq : b.acq.day < a.acq.day ? b.acq : a.acq;
  if (acq) {
    out.acq = acq;
    delete out.acqClean;
  }
  // a ceiling the merged clean tempo already reached goes first (2 % for the item tempo's rounding), then the lower of the rest
  const live = (c: ItemState['ceil']) => {
    if (!c) return undefined;
    const npb = perOf(c, out.itemId);
    return npb !== null && (out.cleanBpm * npb) / 60 >= c.nps * 0.98 ? undefined : c;
  };
  mergeItemDates(out, a, b);
  const ceil = mergeCeil(live(a.ceil), live(b.ceil));
  if (ceil) out.ceil = ceil;
  else delete out.ceil;
  return out;
}

/** SPEC-BADGES §1.1 "Stamped on merge too": each set-once date is min(a, b, qualifyingDate(merged)), so the date is a
 *  function of the union, never of sync order. Mutates `out` (the merged copy). */
function mergeItemDates(out: ItemState, a: ItemState, b: ItemState): void {
  const fc = [a.firstClean, b.firstClean].filter((x): x is NonNullable<ItemState['firstClean']> => !!x).sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : x.bpm - y.bpm))[0];
  if (fc) out.firstClean = fc;
  else delete out.firstClean;
  const closed = earliestDate(a.closedAt, b.closedAt, itemClosed(out) ? closedQualifyingDate(out) : undefined);
  if (closed) out.closedAt = closed;
  else delete out.closedAt;
  const over = earliestDate(a.overAt, b.overAt, out.closedAt ? overQualifyingDate(out) : undefined);
  if (over) out.overAt = over;
  else delete out.overAt;
  if (a.climbAt || b.climbAt || out.firstClean) {
    const slots = CLIMB_TIERS.map((_, i) => earliestDate(a.climbAt?.[i], b.climbAt?.[i], climbQualifyingDate(out, i + 1)) ?? null);
    if (slots.some(Boolean)) out.climbAt = slots;
    else delete out.climbAt;
  }
  const lick = earliestDate(a.lickClosedAt, b.lickClosedAt);
  if (lick) out.lickClosedAt = lick;
  else delete out.lickClosedAt;
}

/** Same content (field order aside)? Merging is skipped for rows that change nothing. */
export const sameItem = (a: ItemState, b: ItemState): boolean => stable(a) === stable(b);
/** The item as it travels: without this device's revision. */
export const portable = (x: ItemState): ItemState => {
  if (x.rev === undefined) return x;
  const { rev: _r, ...rest } = x;
  return rest as ItemState;
};
function sorted(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(sorted);
  if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x as object).sort().map((k) => [k, sorted((x as Record<string, unknown>)[k])]));
  return x;
}

/** Remote rows merged into the local items: the new map and the ids that changed here. */
export function mergeItems(local: Record<string, ItemState>, remote: ItemState[]): { items: Record<string, ItemState>; changed: string[] } {
  const items: Record<string, ItemState> = {};
  const changed: string[] = [];
  // the old lens / feel ids move to their expression-axis ids (expr.ts OLD_EXPR_IDS), local and remote alike
  for (const [id0, x] of Object.entries(local)) {
    const id = migrateExprId(id0);
    const y = id === id0 ? x : { ...x, itemId: id };
    items[id] = items[id] ? mergeItem(items[id], y) : y;
    if (id !== id0) changed.push(id);
  }
  for (const r0 of remote) {
    if (!r0 || typeof r0.itemId !== 'string') continue;
    const r = migrateExprId(r0.itemId) === r0.itemId ? r0 : { ...r0, itemId: migrateExprId(r0.itemId) };
    const cur = items[r.itemId];
    const next = cur ? mergeItem(cur, r) : r;
    if (!cur || !sameItem(cur, next)) {
      items[r.itemId] = next;
      changed.push(r.itemId);
    }
  }
  return { items, changed };
}
