// Which forms of an exercise each hand has (owner 2026-12-24): the item's other-hand twin, in its own level or, when the
// level holds one hand only, taken from where the app teaches it. The harmonised scale in broken 3rds, triads and 7th chords
// is the case that started this: its level lists the right hand, and the left hand's item is met only in the key session, so a
// technique block gave 19 right-hand takes in a row. A twin added here is only SERVED (practice/handTurn.ts gives it its
// share): the level's pass, its "solid", its order and its place in the plan read the level's own items (`baseLevel`).
//
// A twin is added only when the app already teaches that very item (its id is in the piano catalogue, at the same tier or
// lower, or in the key session's rung). No left-hand form is made up for a line that belongs to the right hand.
// Exceptions, each with its reason:
//   - First steps and note reading introduce each hand in a lesson of its own (NO_TWIN);
//   - a one-hand part of a two-hand item (part.ts) is a study of that part, its other part is another role;
//   - guitar, bass, drums and voice have no left- and right-hand forms of an exercise.
// Pure.

import { itemIdOf, type LevelDef } from './generate';
import { families } from './plan';
import type { DrillSpec, ItemState } from './types';
import { contentTier } from '../contentTier';
import type { OneHand } from '../practice/handTurn';

type Spec = LevelDef['specs'][number];
/** Families whose lessons bring in each hand by itself. */
const NO_TWIN: ReadonlySet<string> = new Set(['k-first', 'k-read']);
/** The harmonised scale's broken forms: the key session teaches each in either hand (stages.ts HARM, stages B-1 … B-6). */
export const HARM_BROKEN: ReadonlySet<string> = new Set(['hl-3b', 'hl-ta', 'hl-7a']);

const swap = (h: string | undefined): OneHand | null => (h === 'R' ? 'L' : h === 'L' ? 'R' : null);
const idOf = (s: Spec, hands?: string): string => itemIdOf({ ...(s as DrillSpec), key: 0, ...(hands ? { hands } : {}) } as DrillSpec);
const plainHand = (s: Spec): boolean => !(s as { part?: string }).part && ((s as { hands?: string }).hands === 'R' || (s as { hands?: string }).hands === 'L');

let CAT: Map<string, { level: string; spec: number }> | null = null;
/** The catalogue's plain one-hand items by id (key 0). */
function catalogue(): Map<string, { level: string; spec: number }> {
  if (CAT) return CAT;
  CAT = new Map();
  for (const f of families('piano'))
    for (const l of f.levels) l.specs.forEach((s, k) => plainHand(s) && !CAT!.has(idOf(s)) && CAT!.set(idOf(s), { level: l.id, spec: k }));
  return CAT;
}
/** A run's level id back to the catalogue's (`key-0-k-sharm-3`, `aeolian:k-sharm-3`). */
const homeId = (id: string): string => id.replace(/^key-\d+-/, '').replace(/^[a-z]+:/, '');

function taught(level: LevelDef, s: Spec, k: number, h: OneHand): boolean {
  const kind = String((s as { kind?: string }).kind);
  if (s.family === 'k-sharm' && HARM_BROKEN.has(kind) && (s as { octaves?: number }).octaves === undefined) return true;
  const at = catalogue().get(idOf(s, h));
  if (!at) return false;
  const mine = contentTier(homeId(level.id), k);
  const its = contentTier(at.level, at.spec);
  return its !== null && (mine === null || its <= mine);
}

const MADE = new WeakMap<LevelDef, LevelDef>();
const BASE = new WeakMap<LevelDef, LevelDef>();
/** The level as the coach plays it: its own items, then the twins that balance the hands. The level itself when it needs none. */
export function eachHand(level: LevelDef): LevelDef {
  const got = MADE.get(level);
  if (got) return got;
  let out = level;
  const own = level.specs;
  if (!level.stage && !level.confirm && own.some(plainHand) && !own.some((s) => NO_TWIN.has(String(s.family)) || (s as { instrument?: string }).instrument)) {
    const have = new Set(own.map((s) => idOf(s)));
    const add: Spec[] = [];
    own.forEach((s, k) => {
      const h = plainHand(s) ? swap((s as { hands?: string }).hands) : null;
      if (!h) return;
      const id = idOf(s, h);
      if (have.has(id) || !taught(level, s, k, h)) return;
      have.add(id);
      add.push({ ...s, hands: h } as Spec);
    });
    if (add.length) {
      out = { ...level, specs: [...own, ...add] };
      BASE.set(out, level);
    }
  }
  MADE.set(level, out);
  if (out !== level) MADE.set(out, out);
  return out;
}
/** The level with its own items only (pass, order and need read this one). */
export const baseLevel = (level: LevelDef): LevelDef => BASE.get(level) ?? level;
/** Is item `k` of the level a twin served for the balance only? */
export const isTwin = (level: LevelDef, k: number): boolean => k >= baseLevel(level).specs.length;

export const handOf = (level: Pick<LevelDef, 'specs'>, k: number): string => (level.specs[k] as { hands?: string } | undefined)?.hands ?? 'RL';
/** The same item in the other hand within the level, or null. */
export function twinOf(level: LevelDef, k: number): number | null {
  const s = level.specs[k];
  const h = s && plainHand(s) ? swap((s as { hands?: string }).hands) : null;
  if (!h) return null;
  const id = idOf(s, h);
  const j = level.specs.findIndex((x) => plainHand(x) && idOf(x) === id);
  return j < 0 ? null : j;
}
/** The other hand's item to go to out of the open ones: the very same item in that hand, else its next one after `from`, else its
 *  first (a level whose hands do not mirror item by item). Null: that hand has none open, or `from` is hands together. */
export function otherHand(level: LevelDef, from: number, open: readonly number[]): number | null {
  const h = swap(handOf(level, from));
  if (!h) return null;
  const its = open.filter((k) => k !== from && handOf(level, k) === h);
  if (!its.length) return null;
  const t = twinOf(level, from);
  if (t !== null && its.includes(t)) return t;
  // (a twin added for another item never stands in)
  const own = its.filter((k) => !isTwin(level, k));
  return own.find((k) => k > from) ?? own[0] ?? null;
}
/** Has the exercise a form in each hand? */
export const inEachHand = (level: Pick<LevelDef, 'specs'>): boolean => level.specs.some((_, k) => handOf(level, k) === 'R') && level.specs.some((_, k) => handOf(level, k) === 'L');
/** The practice time an item has in the learner's records (ms): its takes' own times, or its music at that length when a take
 *  kept none (`takeMs`); its takes in free time are practice too (`stageLog`). */
export const practisedMs = (st: Pick<ItemState, 'takeLog' | 'takes' | 'stageLog'> | undefined, takeMs: number): number =>
  !st ? 0 : (st.takeLog ? st.takeLog.reduce((a, x) => a + (x.ms ?? takeMs), 0) : (st.takes ?? 0) * takeMs) + (st.stageLog?.length ?? 0) * takeMs;
