// The key of a chart take (SPEC-CHART-PLAYER §4): from the shared key engine, no home key. The tune's keys come in the
// order the shared engine offers them (standardsLib/keys tuneKeyOrder: the level's open keys of the tune's mode, the
// keys the learner still needs first, then fading ones); the take draws from that order by the take's seed, the most
// needed key leading at most about 60 % of takes (weak-key weighting). The original key has no special status: it is
// only the display key before any practice. Progress per key is a view of the tune item's passes (§4.2): no new ids,
// no new store, never "0 of N". Pure.

import { tuneKeyOrder } from '../standardsLib/keys';
import type { StandardEntry } from '../standardsLib';
import type { KeyRef } from '../practice/keySets';
import type { KeysLeft, PassLike } from '../practice/keyState';
import type { PianoSubId } from '../subAreas';
import type { Home } from '../stdKey';

/** The weak-key weighting cap: the most needed key leads at most this share of takes (§4.1). */
export const WEAK_KEY_SHARE = 0.6;

export interface ChartKeyPlan {
  /** The take key; null = a free extra (the level opens no key of the tune's mode): any key, never required. */
  key: KeyRef | null;
  required: boolean;
  /** The level's keys of the tune's mode, in the shared order, each learned or not (a pass of the tune's item there). */
  keys: { key: KeyRef; learned: boolean }[];
  learned: number;
}

/** The pitch-class key of a pass (AxisPass.key) is the tune's tonic in that take. */
const learnedIn = (item: string, k: KeyRef, passes: readonly PassLike[]) => passes.some((p) => p.exerciseId.startsWith(item) && p.key !== null && ((p.key % 12) + 12) % 12 === k.pc);

/** The take key of a tune (§4.1) and the per-tune key view (§4.2). `item`: the tune's drill item prefix (chart~std:<id>~). */
export function chartTakeKey(o: { entry: StandardEntry; sub: PianoSubId; level: number; seed: number; passes: readonly PassLike[]; item: string; lefts?: readonly KeysLeft[] }): ChartKeyPlan {
  const order = tuneKeyOrder(o.entry, o.sub, o.level, o.lefts);
  const keys = order.map((k) => ({ key: k, learned: learnedIn(o.item, k, o.passes) }));
  const learned = keys.filter((k) => k.learned).length;
  if (!order.length) return { key: null, required: false, keys, learned };
  const r = (o.seed >>> 0) % 1000;
  const lead = keys.find((k) => !k.learned)?.key ?? order[0];
  const others = order.filter((k) => k.pc !== lead.pc || k.minor !== lead.minor);
  const key = r < WEAK_KEY_SHARE * 1000 || !others.length ? lead : others[Math.floor(r / 7) % others.length];
  return { key, required: true, keys, learned };
}

/** A KeyRef as the chart's Home. */
export const homeOfKey = (k: KeyRef): Home => (k.minor ? { key: k.pc, minor: true } : { key: k.pc });
