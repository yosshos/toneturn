// Reading items as stage × key (docs/SPEC-SIGHT-READING-LADDER.md §3.1, §4; R1). Pure.
//
// Each graded reading step (`k-read`) has three stages in every key, the same musical rules, growing in length, clock and
// tempo: a. read it through (untimed, short), b. on the click (short, up to 75 % of the target), c. at tempo (the exam
// length, the target). Ids: stage c IS the item as it always was (its id unchanged, so every stored record loads as stage
// c); stage a / b items carry `:sta` / `:stb` at the end of the id (DrillSpec.stage, generate.ts itemIdOf).
//
//   • Only stage c counts toward the level (progressView freshItemEvidence skips stage a / b ids). Stages a and b are
//     practice rungs, each passed by the same frozen rule (`itemPass` over its measuring takes) — they open stage c.
//   • Gating (§4): a is open on reaching the level; b in key K when a passed in any key of K's mode; c in K when b passed
//     in K, or c passed in any key of K's mode (retention). A key whose stage-c item was already played (a record from
//     before the stages) stays at c: never lose progress.
//   • The stage served (By key's fresh slot, By topic, the workout) is the highest open one in K — the learner's
//     frontier; the promotion round always serves stage c.

import type { Drill, DrillSpec, ItemState } from '../drills/types';
import { itemPass } from '../drills/ladder';
import { generate } from '../drills/generate';
import { stageTitle } from '../drills/keysFirst';
import { measuringItem } from '../measure/freshItemPass';

export type ReadStage = 'a' | 'b' | 'c';

const mod12 = (k: number): number => ((k % 12) + 12) % 12;

/** Is this a staged reading item (the graded reading ladder, `k-read`)? */
export const isStagedReading = (s: Pick<DrillSpec, 'family'>): boolean => String(s.family) === 'k-read';

/** The stage an item id stands for (`:sta` / `:stb` at the end; anything else is stage c, every stored id included). */
export function stageOfItemId(itemId: string): ReadStage {
  const m = /:st([ab])$/.exec(itemId);
  return m ? (m[1] as ReadStage) : 'c';
}

const kindOfId = (id: string): string => id.split(':')[1] ?? '';
const keyOfId = (id: string): number => Number(id.split(':')[2]);
const minorOfId = (id: string): boolean => id.split(':').slice(4).includes('m');

/** The item passed by the frozen rule at its own target, over its measuring takes (measure/freshItemPass.ts). */
export function stageItemPassed(st: ItemState | undefined): boolean {
  if (!st || !(st.takes > 0) || !st.targetBpm || st.targetBpm <= 0) return false;
  return itemPass(measuringItem(st), st.goalBpm || st.targetBpm, st.targetBpm).target;
}

/** What the learner holds in one (step kind, key, mode): which stages passed there and in the mode. */
export interface StageFacts {
  aInMode: boolean;
  bInKey: boolean;
  cInMode: boolean;
  /** A stage-c item in this key already has takes (a record from before the stages, or c reached). */
  cPlayedInKey: boolean;
}

export function stageFacts(spec: Pick<DrillSpec, 'family' | 'kind' | 'key' | 'minor'>, items: Record<string, ItemState>): StageFacts {
  const key = mod12(spec.key);
  const minor = !!spec.minor;
  const f: StageFacts = { aInMode: false, bInKey: false, cInMode: false, cPlayedInKey: false };
  for (const st of Object.values(items)) {
    if (!st || String(st.family) !== String(spec.family) || kindOfId(st.itemId) !== spec.kind || minorOfId(st.itemId) !== minor) continue;
    const stage = stageOfItemId(st.itemId);
    const here = keyOfId(st.itemId) === key;
    if (stage === 'c' && here && st.takes > 0) f.cPlayedInKey = true;
    if (!stageItemPassed(st)) continue;
    if (stage === 'a') f.aInMode = true;
    else if (stage === 'b' && here) f.bInKey = true;
    else if (stage === 'c') f.cInMode = true;
  }
  return f;
}

/** Is stage `s` open in the spec's key (§4 "Opens")? */
export function stageOpen(s: ReadStage, f: StageFacts): boolean {
  if (s === 'a') return true;
  if (s === 'b') return f.aInMode || stageOpen('c', f);
  return f.bInKey || f.cInMode || f.cPlayedInKey;
}

/** The stage to serve in the spec's key: the highest open one (a non-staged item: c). */
export function readingStage(spec: Pick<DrillSpec, 'family' | 'kind' | 'key' | 'minor'>, items: Record<string, ItemState>): ReadStage {
  if (!isStagedReading(spec)) return 'c';
  const f = stageFacts(spec, items);
  return stageOpen('c', f) ? 'c' : stageOpen('b', f) ? 'b' : 'a';
}

/** The spec of the stage to serve (stage c: the spec without a stage). */
export function stagedSpec<S extends Pick<DrillSpec, 'family' | 'kind' | 'key' | 'minor'> & { stage?: 'a' | 'b' }>(spec: S, items: Record<string, ItemState>): S {
  const { stage: _drop, ...base } = spec;
  const s = readingStage(base as S, items);
  return (s === 'c' ? base : { ...base, stage: s }) as S;
}

const SERVED = new WeakMap<Drill, { stage: ReadStage; d: Drill }>();
/**
 * A queued reading drill as the learner's current stage in its key (By topic, the key session, the workout): stage a or
 * b generated from the same spec, or stage c with its stage named. A drill already salted (a round take, a fresh call
 * under way) or already staged is served as it is. Memoised per drill and stage (the screen re-renders often).
 */
export function servedReadingDrill(d: Drill, items: Record<string, ItemState>): Drill {
  if (!d || !isStagedReading(d.spec) || d.spec.salt || d.spec.stage) return d;
  const stage = readingStage(d.spec, items);
  const hit = SERVED.get(d);
  if (hit && hit.stage === stage) return hit.d;
  let out: Drill;
  if (stage === 'c') out = { ...d, title: stageTitle(d.title, 'c') };
  else {
    try {
      out = generate({ ...d.spec, stage });
    } catch {
      out = d;
    }
  }
  SERVED.set(d, { stage, d: out });
  // (served again — the screen re-reads its own drill — it is itself)
  if (out !== d) SERVED.set(out, { stage, d: out });
  return out;
}
