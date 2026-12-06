// SPEC-BADGES §1.1 `lickClosedAt` (D08): the reverse index from a lick item id to its (lick, instrument), and the closed
// rule standing in for PM §5.1's `lickStatus(l, inst, items) === 'closed'`: a clean take at the lick's target tempo in
// ≥ 3 keys, on ≥ 2 sessions ≥ 3 days apart. Only the 39 static `LICKS` (no line licks; owner 2026-11-30, Q-LINE). Pure.

import type { ItemState } from './drills/types';
import { PASS_SHARE } from './drills/ladder';
import { LICK_KEYS, LICKS, lickItemId, lickTempos, type Lick, type LickInstrument } from './licks';
import { idsIn } from './registry/owner';

export const LICK_INSTRUMENTS: LickInstrument[] = idsIn('inLickInstrument');
const DAY_MS = 86400000;
/** The closed rule's spacing: two sessions at least this many days apart. */
export const LICK_SPACING_DAYS = 3;
export const LICK_CLOSED_KEYS = 3;

let INDEX: Map<string, { l: Lick; inst: LickInstrument }> | null = null;
/** `lickOfItem`: item id → its static lick and instrument (1 : 1; built once). */
export function lickOfItem(itemId: string): { l: Lick; inst: LickInstrument } | undefined {
  if (!INDEX) {
    INDEX = new Map();
    for (const l of LICKS) {
      if (l.src) continue;
      for (const inst of LICK_INSTRUMENTS) for (const k of LICK_KEYS) INDEX.set(lickItemId(l, inst, k), { l, inst });
    }
  }
  return itemId.startsWith('lick:') ? INDEX.get(itemId) : undefined;
}

/** The item ids of one (lick, instrument) across the 12 keys. */
export const lickItemIds = (l: Lick, inst: LickInstrument): string[] => LICK_KEYS.map((k) => lickItemId(l, inst, k));

/**
 * The date of the take at which the lick's items first meet the closed rule, or undefined. Takes at ≥ the pass band
 * of the target tempo (the pass log, else the tempo history), in time order: the first take after which ≥ 3 keys hold
 * a clean target take and those takes span two days ≥ 3 days apart.
 */
export function lickClosedQualifyingDate(l: Lick, inst: LickInstrument, items: Record<string, ItemState | undefined>): string | undefined {
  const target = lickTempos(l)[3];
  if (!(target > 0)) return undefined;
  const takes: { at: string; key: string }[] = [];
  for (const id of lickItemIds(l, inst)) {
    const st = items[id];
    if (!st) continue;
    const log = st.passLog ?? (st.history ?? []).map((h) => ({ at: h.at, bpm: h.bpm }));
    for (const x of log) if (x.bpm >= PASS_SHARE * target - 1e-9) takes.push({ at: x.at, key: id });
  }
  takes.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const keys = new Set<string>();
  let first: number | null = null;
  for (const t of takes) {
    keys.add(t.key);
    const ms = Date.parse(t.at);
    first ??= ms;
    if (keys.size >= LICK_CLOSED_KEYS && ms - first >= LICK_SPACING_DAYS * DAY_MS - 1) return t.at;
  }
  return undefined;
}

/**
 * The lick stamp after a write to `itemId`: when the item belongs to a static lick whose items meet the closed rule,
 * every existing item of that (lick, instrument) without an earlier `lickClosedAt` gets min(its value, the qualifying
 * date). Returns the stamped items (only the changed ones) or null.
 */
export function stampLick(itemId: string, items: Record<string, ItemState | undefined>): Record<string, ItemState> | null {
  const li = lickOfItem(itemId);
  if (!li) return null;
  const q = lickClosedQualifyingDate(li.l, li.inst, items);
  if (!q) return null;
  let out: Record<string, ItemState> | null = null;
  for (const id of lickItemIds(li.l, li.inst)) {
    const st = items[id];
    if (!st || (st.lickClosedAt && st.lickClosedAt <= q)) continue;
    (out ??= {})[id] = { ...st, lickClosedAt: q };
  }
  return out;
}
