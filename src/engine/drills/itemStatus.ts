// One status for everything a player learns (docs/BUILD-PLAN-2026-11.md D1, D4, owner-approved 2026-11-22): new →
// learning → almost → closed, and above closed the unit-level steps (all 12 keys, in my language, in the fingers).
// "Closed" is the technique pass rule everywhere: 3 clean takes at ≥ 95 % of the target tempo on ≥ 2 days (itemPass).
// One clean take at the target is "almost"; a pass at the start tempo (the coach moving a beginner on) is "learning".
//
// The take's channel (docs/SPEC-EAR-AND-READING.md §1, BUILD-PLAN §0.2): how it was played — read at sight, read
// known material, by ear fresh, by ear known, or unaided (concept / memory). Reading is measured only on sight takes,
// by ear only on fresh ear takes. Pure.

import type { ItemState } from './types';
import { itemPass, PASS_SHARE } from './ladder';

export type ItemStatus = 'new' | 'learning' | 'almost' | 'closed';
export const STATUS_ORDER: ItemStatus[] = ['new', 'learning', 'almost', 'closed'];

/** An item's status against its start and target tempo. */
export function itemStatus(st: ItemState | undefined, startBpm: number, targetBpm: number): ItemStatus {
  if (!st || !st.takes) return 'new';
  if (itemPass(st, startBpm, targetBpm).target) return 'closed';
  if ((st.cleanBpm ?? 0) >= PASS_SHARE * targetBpm - 1e-9) return 'almost';
  return 'learning';
}

/** A unit's status (a cell, a lick in a key, a piece): its weakest item — but once anything is played it is at least learning. */
export function unitStatus(sts: ItemStatus[]): ItemStatus {
  if (!sts.length) return 'new';
  const min = sts.reduce((m, s) => (STATUS_ORDER.indexOf(s) < STATUS_ORDER.indexOf(m) ? s : m), 'closed' as ItemStatus);
  return min === 'new' && sts.some((s) => s !== 'new') ? 'learning' : min;
}

/** The status words. A step with no takes has none (owner 2026-12-18: "New" says only "not played yet", so it shows as
 *  its empty signal bars and nothing else). */
export const STATUS_WORD: Record<Exclude<ItemStatus, 'new'>, { en: string; he: string }> = {
  learning: { en: 'Learning', he: 'בלמידה' },
  almost: { en: 'Almost', he: 'כמעט' },
  closed: { en: 'Closed', he: 'סגור' },
};

/** The word to show for a status: empty for a step with no takes. */
export const statusWord = (s: ItemStatus, lang: 'en' | 'he'): string => (s === 'new' ? '' : STATUS_WORD[s][lang]);

// ── AUDIT-UNIFY step 5 (owner 2026-12-06): ONE record model for every progress display ─────────────────────────────────
// The level bars and heat cells of Drills, the lick and Encore key grids and tempo rungs, the stage strip's bar, the key
// cards and the piece's bar mastery all read an item's record the same way: its best clean tempo (the clean record or a
// logged pass), a tempo counts as reached at PASS_SHARE (95 %) of it — the pass rule's share — and a share toward a
// target never reads "full" before the target itself (promotion, not full bars).

/** The best clean tempo on record: the clean record or any logged pass (♩; 0 = never clean). */
export const bestBpmOf = (st: Pick<ItemState, 'cleanBpm' | 'passLog'> | null | undefined): number => (st ? Math.max(st.cleanBpm ?? 0, ...(st.passLog ?? []).map((x) => x.bpm)) : 0);
/** A tempo is reached when the best clean tempo is at PASS_SHARE of it (the pass rule's share). */
export const reachedAt = (best: number, tempo: number): boolean => best > 0 && best >= PASS_SHARE * tempo - 1e-9;
/** The rungs (tempi, ascending) reached by `best`: 0 = none. */
export const rungOf = (best: number, tempi: readonly number[]): number => tempi.reduce((n, t, i) => (reachedAt(best, t) ? i + 1 : n), 0);
/** The share of the way to the target: 0..1, at 1 only at the target (a part of the way, never "full" below it). */
export const tempoShare = (now: number, target: number, from = 0): number => (target > from ? Math.max(0, Math.min(1, (now - from) / (target - from))) : 1);
/** "Part of the way": at least this share of the goal tempo is the heat map's middle step. */
export const HEAT_PART = 0.8;
/** A heat cell (Drills' level grid): 0 never clean, 1 clean, 2 at HEAT_PART of the goal, 3 the goal reached. */
export function heatLevel(st: Pick<ItemState, 'cleanBpm' | 'goalBpm'> | null | undefined): 0 | 1 | 2 | 3 {
  if (!st || !(st.cleanBpm > 0)) return 0;
  return reachedAt(st.cleanBpm, st.goalBpm) ? 3 : st.cleanBpm >= st.goalBpm * HEAT_PART ? 2 : 1;
}

/** Days a cell left at the player's limit rests before the matrix serves it again (BUILD-PLAN §0.2: the plateau). */
export const COOLDOWN_DAYS = 3;

const addDays = (day: string, n: number): string => {
  const t = Date.parse(`${day}T12:00:00Z`);
  return Number.isFinite(t) ? new Date(t + n * 86400000).toISOString().slice(0, 10) : day;
};

/** The item after the coach's limit rule: "a ceiling for now" at this tempo, resting COOLDOWN_DAYS from `day`. */
export function withCeiling(st: ItemState, bpm: number, day: string): ItemState {
  return { ...st, ceiling: { bpm: Math.round(bpm), until: addDays(day, COOLDOWN_DAYS) } };
}

/** Resting after a plateau, on `day`: a ceiling whose cooldown hasn't ended, and not beaten since (a faster clean take). */
export function coolingDown(st: ItemState | undefined, day: string): boolean {
  const c = st?.ceiling;
  return !!st && !!c && day < c.until && (st.cleanBpm ?? 0) <= c.bpm + 0.5;
}

export * from './channel';
