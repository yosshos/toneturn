// The keys the app may choose for the player (a hostile beginner review, 2026-12-24: a Level 0 player was planned B♭ and B
// major). Practice is open in all 12 keys, and the player may choose any of them; but a key the PLAN, the workout or the
// coach chooses is inside the sub-area's key set (keySets.ts), and equal choices go in the order of that ladder. Pure.
//
// Which level's set: K(L) is what the promotion to Level L asks for (keySets.ts), so a step is planned in the set of the
// level its takes work toward: the highest level it counts at (its own content level or one of its tempo rungs) within the
// learner's level + 1, and never under the learner's own level. A step above that (an empty level skipped) reads its own.

import { rungTiersOf } from '../techniqueAreas';
import { courseOfSub, STEP_SUB, SUB_AREA, SUB_COURSE, type SubId } from '../subAreas';
import { contentTier } from '../contentTier';
import { FORM_NEW_AT, keySet, keyTableOf } from './keySets';

/** The matrix asks for every cell of a step: its answer is kept per step, form and gate (the catalogue does not change). */
const KEPT = new Map<string, readonly number[] | null>();

/** The level whose key set a step is planned in, for a learner at `gate` in its sub-area. */
export function plannedKeyLevel(levelId: string, tier: number, gate: number): number {
  const counts = [tier, ...rungTiersOf(courseOfSub(STEP_SUB[levelId]) ?? SUB_COURSE, levelId, tier)].filter((t) => t <= gate + 1);
  return counts.length ? Math.max(gate, ...counts) : tier;
}

/**
 * The keys a step may be planned in, in the order of the key ladder; null = no rule (a step with no sub-area or level: another
 * instrument's; a piece, a sung item). Touch and Time have no key set of their own (no key is required there): what the plan
 * picks for them reads the technique keys of the level, so a beginner's balance exercise is not in D♭ either. `at`: a step named by its sub-area and level (a lick of the library).
 */
export function plannedKeys(levelId: string, minor: boolean, gate: number, at?: { sub: SubId; tier: number }): readonly number[] | null {
  const tag = at ? `${at.sub}@${at.tier}|${minor}|${gate}` : `${levelId}|${minor}|${gate}`;
  let v = KEPT.get(tag);
  if (v === undefined) KEPT.set(tag, (v = keysFor(levelId, minor, gate, at)));
  return v;
}
function keysFor(levelId: string, minor: boolean, gate: number, at?: { sub: SubId; tier: number }): number[] | null {
  const sub = at?.sub ?? (STEP_SUB[levelId] as SubId | undefined);
  const tier = at?.tier ?? contentTier(levelId);
  if (!sub || tier === null || tier === undefined) return null;
  const kind = SUB_AREA[sub].keyKind;
  if (kind !== 'free' && !keyTableOf(sub)) return null;
  const L = at ? Math.max(gate, tier) : plannedKeyLevel(levelId, tier, gate);
  return keySet(kind === 'free' ? 'scales' : sub, L, minor ? 'minor' : 'major', FORM_NEW_AT[levelId]);
}

/**
 * The keys of `keys` a By topic run rotates at the learner's gate: the step's planned keys, widened level by level until they
 * hold `need` of them (a step is left after `need` keys, so a one-key set would hold the run in place). No rule, or none of
 * the set's keys in the step: `keys` as they are.
 */
export function runKeys(levelId: string, minor: boolean, gate: number, keys: readonly number[], need: number): number[] {
  for (let g = gate; g <= 8; g++) {
    const set = plannedKeys(levelId, minor, g);
    if (!set) return [...keys];
    const got = keys.filter((k) => set.includes(((k % 12) + 12) % 12));
    if (got.length >= Math.min(need, keys.length)) return got;
  }
  return [...keys];
}
