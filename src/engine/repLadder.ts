// The Repertoire ladder made visible (docs/SPEC-REPERTOIRE-READING.md §6.1, §2.6, §2.7, §4.2): the "Toward Level N"
// shelf, which ladder condition a library piece would fill, the promotion round's offer and the refresh list. Nothing
// here derives a level: the row comes from progressView (`repertoireArea`), the conditions from the one tier test
// (axisRank `tierGaps`), the round from promotion.ts. A piece "fills" a condition when adding its record to the
// learner's records removes that condition from the same tier test. Pure.

import { tierGaps, type AxisExercise, type AxisPass, type TierGaps } from './axisRank';
import type { CharClass, RepState } from './piece/repState';
import type { AreaRow } from './progressView';
import { syllabusFirst } from './library/syllabus';

/** What a piece fills: a piece at the level (one of the 3), a second key, a missing character class, a second period. */
export type Fill = 'level' | 'key' | CharClass | 'period';

export interface ShelfPick {
  /** The exercise id (`rep:lib:<id>`). */
  exId: string;
  tier: number;
  cls?: CharClass;
  period?: string;
  key: number | null;
  fills: Fill[];
}

export interface Shelf {
  /** The level the shelf works toward (the bar's next tier, or the tier waiting for its round). */
  target: number;
  /** The learned pieces credited at ≥ target (the filled slots, at most 3), highest first. */
  done: { exId: string; tier: number }[];
  need: number;
  missing: TierGaps['missing'];
  /** Ranked picks that fill something (at most 3). */
  picks: ShelfPick[];
  /** What each library piece would fill (empty = nothing new). */
  fills: Map<string, Fill[]>;
}

export interface LadderPiece {
  key: string;
  libId?: string;
  state: RepState;
  /** The last take (ISO). */
  lastAt: string | null;
}

/** Picks and fills only up to this many levels above the target. */
export const NEAR = 1;

/** Before any learned piece the area has no rank and no bar; the shelf then works toward the first level (owner
 *  2026-12-09: a learner with pieces in progress and none learned must still see "Toward Level 1" with picks). */
export const FIRST_TARGET = 1;

/** The shelf toward the next level; null at the top or with no exercises. */
export function shelfOf(row: Pick<AreaRow, 'bar' | 'round'> & { level?: number | null }, exercises: AxisExercise[], passes: AxisPass[], order?: (exId: string) => number, now = Date.now(), lead?: ReadonlySet<string>): Shelf | null {
  const target = row.round?.tier ?? row.bar?.next ?? ((row.level ?? null) === null && !passes.length ? FIRST_TARGET : null);
  if (target === null || !exercises.length) return null;
  const gaps = tierGaps(exercises, passes, target, ['character'], true);
  if (!gaps) return null;
  const done = [...new Map(passes.filter((p) => p.tier >= target).map((p) => [p.exerciseId, p])).values()]
    .sort((a, b) => b.tier - a.tier || a.at - b.at)
    .slice(0, 3)
    .map((p) => ({ exId: p.exerciseId, tier: p.tier }));
  const have = new Set(passes.map((p) => p.exerciseId));
  const fills = new Map<string, Fill[]>();
  const picks: ShelfPick[] = [];
  for (const e of exercises) {
    // §6.1 "near the learner's level": a piece far above the target is no pick for it (it would count, but not now)
    if (have.has(e.id) || e.tier > target + NEAR) continue;
    const key = e.keySet?.[0] ?? null;
    const hyp: AxisPass = { exerciseId: e.id, tier: e.tier, key, at: now, ...(e.cls ? { cls: e.cls } : {}), ...(e.period ? { period: e.period } : {}) };
    const g2 = tierGaps(exercises, [...passes, hyp], target, ['character'], true);
    const out: Fill[] = [];
    if (g2) {
      if (e.tier >= target && gaps.missing.includes('exercise') && (g2.have > gaps.have || !g2.missing.includes('exercise'))) out.push('level');
      if (gaps.keys < gaps.needKeys && g2.keys > gaps.keys) out.push('key');
      if (gaps.missing.includes('character') && !g2.missing.includes('character')) out.push(e.cls ?? 'C');
      if (gaps.missing.includes('period') && !g2.missing.includes('period')) out.push('period');
    }
    fills.set(e.id, out);
    if (out.length) picks.push({ exId: e.id, tier: e.tier, ...(e.cls ? { cls: e.cls } : {}), ...(e.period ? { period: e.period } : {}), key, fills: out });
  }
  // §6.1 ranking: fills the most, then near the target level, then the caller's order (essential first), then the id
  // finishing beats starting (2026-12-10): a piece already being learned (`lead`) that fills anything leads the picks
  picks.sort((a, b) => Number(!lead?.has(a.exId)) - Number(!lead?.has(b.exId)) || b.fills.length - a.fills.length || Math.abs(a.tier - target) - Math.abs(b.tier - target) || (order ? order(a.exId) - order(b.exId) : 0) || (a.exId < b.exId ? -1 : 1));
  // owner 2026-12-14: among picks that tie on level and key (and on the ranks above them: the piece under way, how much it
  // fills), with the same fills and a similar length, a syllabus piece first (library/syllabus.ts, the one rule)
  const ranked = syllabusFirst(picks, (p) => `${lead?.has(p.exId) ? 0 : 1}|${p.fills.length}|${p.tier}|${p.key ?? '-'}`, (p) => p.exId, (p) => p.fills);
  return { target, done, need: gaps.need, missing: gaps.missing, picks: ranked.slice(0, 3), fills };
}

/** §2.7 the pieces ready for a refresh, the one waiting longest first. */
export function refreshList(pieces: readonly LadderPiece[]): LadderPiece[] {
  return pieces.filter((p) => p.state.state === 'refresh').sort((a, b) => ((a.state.lastCold ?? a.state.at ?? '') < (b.state.lastCold ?? b.state.at ?? '') ? -1 : 1));
}

/** The next tempo that raises a learned piece's credited tier (§6 "Level 3 at ♩152"); null when none up to the target. */
export function nextTierTempo(u: number, tier: number | null, credited: (u: number) => number | null, target: number): { tier: number; bpm: number } | null {
  for (let x = Math.ceil(u * 100) + 1; x <= 100; x++) {
    const t = credited(x / 100);
    if (t !== null && (tier === null || t > tier)) return { tier: t, bpm: Math.round((x / 100) * target) };
  }
  return null;
}
