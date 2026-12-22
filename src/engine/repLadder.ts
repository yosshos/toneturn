// The ladder of a piece-fed area made visible (docs/SPEC-REPERTOIRE-READING.md §6.1, §2.6, §2.7, §4.2; SPEC-ETUDES v0.4
// §5.4): the "Toward Level N" shelf, which condition a library piece would fill, and the refresh list. ONE engine for
// every piece-fed area (Repertoire, Études, owner 2026-12-19): the area's rule names its conditions, the shelf names what
// the next level still misses and the pieces that fill it. Nothing here derives a level: the row comes from
// progressView, the conditions from the one tier test (axisRank `tierGaps`). A piece "fills" a condition when adding its
// record to the learner's records removes that condition from the same tier test. Pure.

import { PARTS_ANY, tierGaps, type AxisCondition, type AxisExercise, type AxisPass, type TierChecks, type TierGaps } from './axisRank';
import type { CharClass, RepState } from './piece/repState';
import type { AreaRow } from './progressView';
import type { EtudePart } from './library/schema';
import { syllabusFirst } from './library/syllabus';

/** What a piece fills: a piece at the level (one of the 3), a second key, a missing character class, a second period,
 *  a missing étude kind (Études from Level 3: one of each of two contrasting kinds); a standard (SPEC-WORKOUT-PICKER
 *  §4.3): the improvised-right-hand direction it gives, or its public-domain melody (the `directions` condition). */
export type Fill = 'level' | 'key' | CharClass | 'period' | EtudePart | 'improv-rh' | 'melody';

/** A piece-fed area's rule for the one tier test, and the level its shelf starts toward before any learned piece. */
export interface PieceAreaRule {
  conditions: AxisCondition[];
  tierChecks?: TierChecks;
  first: number;
}
/** Repertoire (§2.6): 3 pieces in 2 keys, characters from Level 2, periods from Level 4; the shelf starts at Level 1. */
export const REP_RULE: PieceAreaRule = { conditions: ['character'], first: 1 };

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
  /** The slots filled toward the target (Études: the kinds filled, never two of one kind as two). */
  have: number;
  missing: TierGaps['missing'];
  /** The kinds still missing (Études, the `parts` condition; `PARTS_ANY` = an étude of any kind). */
  parts: string[];
  /** The character classes the pieces credited at ≥ target already hold (the "a lyrical or other style piece" words). */
  present: CharClass[];
  /** Ranked picks that fill something (at most 3). */
  picks: ShelfPick[];
  /** What each library piece would fill (empty = nothing new). */
  fills: Map<string, Fill[]>;
  /** The pieces near the target the learner has no record of, in the exercises' order (the picker's top-up when fewer
   *  than three fill something, SPEC-WORKOUT-PICKER §3.3; no ranking of its own). */
  near: { exId: string; tier: number }[];
  /** Owner 2026-12-22: the lowest level a placed learner is topped up with (progressView placedRepStart); absent: none. */
  floor?: number;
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
export const FIRST_TARGET = REP_RULE.first;

/** The shelf toward the next level; null at the top or with no exercises. `pickLimit` 0 = the need alone (a row's line:
 *  no piece is tried). */
export function shelfOf(row: Pick<AreaRow, 'bar' | 'round'> & { level?: number | null }, exercises: AxisExercise[], passes: AxisPass[], order?: (exId: string) => number, now = Date.now(), lead?: ReadonlySet<string>, rule: PieceAreaRule = REP_RULE, pickLimit = 3): Shelf | null {
  const target = row.round?.tier ?? row.bar?.next ?? ((row.level ?? null) === null && !passes.length ? rule.first : null);
  if (target === null || !exercises.length) return null;
  const gaps = tierGaps(exercises, passes, target, rule.conditions, true, rule.tierChecks);
  if (!gaps) return null;
  const present = [...new Set(passes.filter((p) => p.tier >= target).flatMap((p) => (p.cls ? [p.cls as CharClass] : [])))];
  const done = [...new Map(passes.filter((p) => p.tier >= target).map((p) => [p.exerciseId, p])).values()]
    .sort((a, b) => b.tier - a.tier || a.at - b.at)
    .slice(0, 3)
    .map((p) => ({ exId: p.exerciseId, tier: p.tier }));
  const have = new Set(passes.map((p) => p.exerciseId));
  const fills = new Map<string, Fill[]>();
  const picks: ShelfPick[] = [];
  const near: Shelf['near'] = [];
  for (const e of pickLimit > 0 ? exercises : []) {
    // §6.1 "near the learner's level": a piece far above the target is no pick for it (it would count, but not now)
    if (have.has(e.id) || e.tier > target + NEAR) continue;
    near.push({ exId: e.id, tier: e.tier });
    const key = e.keySet?.[0] ?? null;
    const hyp: AxisPass = { exerciseId: e.id, tier: e.tier, key, at: now, ...(e.cls ? { cls: e.cls } : {}), ...(e.period ? { period: e.period } : {}) };
    const g2 = tierGaps(exercises, [...passes, hyp], target, rule.conditions, true, rule.tierChecks);
    const out: Fill[] = [];
    if (g2) {
      if (e.tier >= target && gaps.missing.includes('exercise') && (g2.have > gaps.have || !g2.missing.includes('exercise'))) out.push('level');
      if (gaps.keys < gaps.needKeys && g2.keys > gaps.keys) out.push('key');
      if (gaps.missing.includes('character') && !g2.missing.includes('character')) out.push(e.cls ?? 'C');
      if (gaps.missing.includes('period') && !g2.missing.includes('period')) out.push('period');
      // a kind the level still misses, filled by this étude (the any-kind token is the 'level' fill above)
      const kind = rule.tierChecks?.parts?.of(e.id);
      if (kind && kind !== PARTS_ANY && (gaps.parts ?? []).includes(kind) && !(g2.parts ?? []).includes(kind)) out.push(kind as EtudePart);
      // SPEC-WORKOUT-PICKER §4.3 a standard's direction (one take gives one direction: each is tried on its own); a
      // melody only from a tune with a PD melody (the exercise's own flag), the improvised right hand from any tune
      const dirFill = (dir: 'melody' | 'improv'): boolean => {
        if (!gaps.missing.includes(dir)) return false;
        const g3 = tierGaps(exercises, [...passes, { ...hyp, dirs: { [dir]: e.tier } }], target, rule.conditions, true, rule.tierChecks);
        return !!g3 && !g3.missing.includes(dir);
      };
      if (rule.conditions.includes('directions')) {
        if (dirFill('improv')) out.push('improv-rh');
        if (e.melody && dirFill('melody')) out.push('melody');
      }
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
  return { target, done, need: gaps.need, have: rule.tierChecks?.parts ? gaps.have : Math.min(done.length, gaps.need), missing: gaps.missing, parts: gaps.parts ?? [], present, picks: ranked.slice(0, pickLimit), fills, near };
}

/** The one "what's missing" of a piece-fed area's next level (the area page, the skill-map row, the "My pieces" header,
 *  the shelf caption; owner 2026-12-19). */
export interface PieceNeed {
  /** The level it leads to. */
  target: number;
  /** The one thing to name: a named condition before the bare count (a piece that fills it also fills a slot). */
  kind: TierGaps['missing'][number];
  /** `kind` 'part': the étude kind still missing ('fingers' | 'figures'); two = both, nothing learned at the level yet. */
  parts: string[];
  /** Learned pieces credited at ≥ target, and how many the level takes. */
  have: number;
  need: number;
  present: CharClass[];
  /** Up to 3 library pieces that fill it (exercise ids, best first); empty when the shelf was read without picks. */
  picks: string[];
}
/** The need of a shelf: null when nothing is missing (the level stands, or the shelf has no target). */
export function pieceNeedOf(shelf: Shelf | null): PieceNeed | null {
  if (!shelf || !shelf.missing.length) return null;
  const concrete = shelf.parts.filter((p) => p !== PARTS_ANY);
  const kind = concrete.length ? 'part' : (shelf.missing.find((m) => m !== 'exercise' && m !== 'part') ?? 'exercise');
  return { target: shelf.target, kind, parts: concrete, have: shelf.have, need: shelf.need, present: shelf.present, picks: shelf.picks.map((p) => p.exId) };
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
