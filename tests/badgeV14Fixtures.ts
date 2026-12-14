// SPEC-BADGES §12.8: shared fixtures for the v14 badge tests (combination, constraint, piece variant and slow records).
import { DEFAULT_SETTINGS, emptyProgress, type Progress, type Settings } from '../src/storage/progress';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';
import { comboId, type ExprValue } from '../src/engine/drills/expr';
import { evaluateBadges } from '../src/engine/badgeEngine';
import { NO_SOCIAL } from '../src/engine/badgeTypes';

export const NOW = new Date('2026-12-20T12:00:00Z');
export const S: Settings = { ...DEFAULT_SETTINGS, activeCourse: 'keys' };
export const BASE = 'scales:scale:0:RL:o2';
export const day = (d: number, h = 10) => new Date(Date.UTC(2026, 11, d, h)).toISOString();

export function item(id: string, o: Partial<ItemState> = {}): ItemState {
  const family = id.split(':')[0];
  return { itemId: id, family: family as ItemState['family'], key: 0, hands: 'RL', cleanBpm: 0, goalBpm: 60, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: day(1), history: [], ...o };
}
/** A clean record: its first clean take at `at` (♩ bpm). */
export const cleanAt = (id: string, at: string, bpm = 60, o: Partial<ItemState> = {}): ItemState => item(id, { cleanBpm: bpm, firstClean: { at, bpm }, history: [{ at, bpm, cv: 0 }], ...o });

export const V: Record<string, ExprValue> = {
  stacc: { axis: 'artic', value: 'staccato' },
  cresc: { axis: 'loud-shape', value: 'cresc', from: 'p' },
  acc: { axis: 'accent', value: 'every-4' },
  swing: { axis: 'swing', value: 'triplet' },
  click: { axis: 'click', value: '24' },
  pedal: { axis: 'pedal', value: 'legato' },
  loud: { axis: 'loud', value: 'p' },
  place: { axis: 'place', value: 'behind' },
  bal: { axis: 'balance', value: 'rh' },
  ashape: { axis: 'artic-shape', value: 'opening' },
};
export const combo = (...vs: ExprValue[]): string => comboId(BASE, vs);

export const withItems = (items: ItemState[], p: Progress = emptyProgress()): Progress => ({ ...p, drillItems: Object.fromEntries(items.map((i) => [i.itemId, i])) });
export const evalOf = (items: ItemState[], s: Settings = S) => evaluateBadges(withItems(items), s, NO_SOCIAL, NOW);
export const keysOf = (items: ItemState[], s: Settings = S) => evalOf(items, s).earned.map((e) => e.key);
export const earnedOf = (items: ItemState[], key: string, s: Settings = S) => evalOf(items, s).earned.find((e) => e.key === key);

export const metrics = (o: Partial<TakeMetrics> = {}): TakeMetrics => ({ verdict: 'clean', bpm: 60, nps: 4, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 5, ...o }) as unknown as TakeMetrics;
