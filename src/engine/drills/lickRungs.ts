// Language in the key (docs/SPEC-DAILY-WORKOUT.md §6, block G; BUILD-PLAN phase 4): every lick of the player's pool
// (vocab.lickPool: any take) is a rung of every key's ladder, built from the lick in that key on the piano — a library
// lick or the player's own as its lick drill (items lick:<id>:piano:<key>), an Encore phrase as its phrase drill, a line
// of a technique family as the family's own drill (its items unchanged: one progress with the level). Picked by need
// like every rung, in the matrix and on the key page. Pure (it only remembers the licks it was given, by id).

import type { Drill, DrillSpec } from './types';
import type { LevelDef } from './generate';
import { isMinorLick, knowLicks, lickById, lickDrill, lickTarget, type Lick, type LickInstrument } from '../licks';
import { finalHand, keyOrder, keyPassed, keyStartBpm, nextKey, phraseDrill, planOf, type Hand } from '../encore/phrase';
import { badge } from '../encore/difficulty';
import { passCents } from '../vocal';
import type { ItemState } from './types';

/** An Encore phrase (Lick v3) practises through its phrase drill (its own items and plan). */
// an Encore phrase (v3, or an own lick with Encore's id prefix); the library's enclosure licks also start with 'enc-'
const isPhrase = (l: Lick) => l.v === 3 || (!!l.own && l.id.startsWith('enc-'));

/** The lick in a key as a piano drill, with its target tempo on the spec (so the ladder, the matrix and the status agree). */
export function lickKeyDrill(l: Lick, key: number): Drill {
  if (l.src) return lickDrill(l, key, 'piano');
  const d = isPhrase(l) ? phraseDrill(l, key, finalHand(l), { inst: 'piano' }) : lickDrill(l, key, 'piano');
  const target = Math.max(d.startBpm, l.plan?.goalBpm ?? lickTarget(l));
  return { ...d, spec: { ...d.spec, target } };
}

/**
 * Owner 2026-12-19 (licks are Improvisation › Vocabulary content, no lick screen of their own): the lick in a key on the
 * course's instrument as the drill Drills › Improvisation › Vocabulary runs through the shared take, session frame and
 * tempo engine — the same drill as the key session's rung on the piano (lickKeyDrill), the guitar's / bass's / voice's
 * own lick drill elsewhere, with its target tempo on the spec. Item ids are the lick's (lickItemId): progress is kept.
 */
export function vocabDrill(l: Lick, key: number, inst: LickInstrument = 'piano', o: { range?: { low: number; high: number } | null; tuning?: string } = {}): Drill {
  if (inst === 'piano') return lickKeyDrill(l, key);
  const d = isPhrase(l) ? phraseDrill(l, key, finalHand(l), { inst }) : lickDrill(l, key, inst, o);
  const target = Math.max(d.startBpm, l.plan?.goalBpm ?? lickTarget(l));
  return { ...d, spec: { ...d.spec, target } };
}

/**
 * Owner 2026-12-20 (Encore's phrase runs are Drills runs: no runner of their own): one key of an Encore phrase as the drill
 * the shared run takes — the phrase plan's start tempo for the key (keyStartBpm), its goal as the target, the band the plan
 * asks for, a sung phrase at the phrase's own pass band (passCents: 65 cents below 1300, 60 from 1300). The item id is the
 * phrase's (phraseItemId): the progress of every key is kept.
 */
export function phraseKeyDrill(l: Lick, key: number, hand: Hand, inst: LickInstrument, items: Record<string, ItemState>): Drill {
  const plan = planOf(l);
  const d0 = phraseDrill(l, key, hand, { inst, startBpm: keyStartBpm(l, items, key, inst, hand), band: plan.band });
  const d = d0.sung ? { ...d0, sungTolCents: passCents(badge(l, 'voice').D) } : d0;
  return { ...d, spec: { ...d.spec, target: Math.max(d.startBpm, plan.goalBpm) } };
}

/** The run of a phrase: its keys in the plan's order from `from` (else the next key to learn), the passed keys left out. */
export function phraseRun(l: Lick, items: Record<string, ItemState>, inst: LickInstrument, hand: Hand, from?: number): Drill[] {
  const order = keyOrder(l, planOf(l), inst);
  const first = from ?? nextKey(l, items, inst, hand);
  const i = Math.max(0, order.indexOf(first));
  const rot = [...order.slice(i), ...order.slice(0, i)];
  const open = rot.filter((k) => k === first || !keyPassed(l, items, k, inst, hand));
  return (open.length ? open : rot).map((k) => phraseKeyDrill(l, k, hand, inst, items));
}

/** A 'licks' spec (family 'licks', kind 'lick:<id>') made into its drill — the plan's generator calls this. */
export function lickSpecDrill(spec: DrillSpec): Drill {
  const l = lickById(spec.kind.replace(/^lick:/, ''));
  if (!l) throw new Error(`Unknown lick: ${spec.kind}`);
  return lickKeyDrill(l, spec.key);
}

/** Does a lick belong to the key's major or minor rows (a minor lick ends on a minor tonic). */
export const lickGroup = (l: Lick): 'major' | 'minor' => (isMinorLick(l) ? 'minor' : 'major');

/** The rung of a lick in one key: a line keeps its family level's spec; any other lick is a 'licks' spec. */
export function lickRungLevel(l: Lick, root: number, title?: (l: Lick) => { en: string; he: string }): LevelDef {
  knowLicks([l]);
  const t = title ? title(l) : l.name;
  if (l.src) return { id: `key-${root}-lick-${l.id}`, level: 0, title: t, specs: [l.src.spec as unknown as LevelDef['specs'][number]], keys: [root] };
  return { id: `key-${root}-lick-${l.id}`, level: 0, title: t, specs: [{ family: 'licks', kind: `lick:${l.id}`, hands: 'R' } as unknown as LevelDef['specs'][number]], keys: [root] };
}
