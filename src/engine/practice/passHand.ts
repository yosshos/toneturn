// Per-hand pass tracking (owner 2026-12-12: REQUIRED). A pass is credited to the hand that played it: 'R', 'L', or 'RL'
// (hands together). Every sticky pass record (`PassRecord.hand`) written from now on carries the hand; older records do
// not, and are read through the same chain the owner set (backward compatible, no record is rewritten on read):
//   1. the record's own `hand`;
//   2. the item: an untagged stored record whose (exercise, key) has a pass derived from today's items takes that
//      item's hand (`tagPassHands`, progressView before the merge; the next session write stores it tagged);
//   3. the exercise metadata: the hands the step's items declare (a drill level's specs); a step with items for each
//      hand (scales "each hand") counts an old record for every hand it declares, so no old pass is lost;
//   4. the instruction / clef: a step with no specs whose bold instruction names a hand ("left hand", bass clef);
//   5. else 'RL' (together).
// Coverage: a hands-together pass covers each hand (the harder form); a one-hand pass covers only its hand.
// Pure apart from small memo tables.

import { familyById } from '../drills/plan';
import type { FamilyId } from '../drills/types';

export type PassHand = 'R' | 'L' | 'RL';
/** One hand on its own (what a key can still be missing). */
export type OneHand = 'R' | 'L';
export const ONE_HANDS: readonly OneHand[] = ['L', 'R'];

const isHand = (x: unknown): x is PassHand => x === 'R' || x === 'L' || x === 'RL';

/** The hand segment of an item id (`family:kind:key:hands:…`; a kind may hold colons itself, so the first hand segment
 *  right after a numeric key segment), or null. */
export function itemHandOf(itemId: string): PassHand | null {
  const xs = itemId.split(':');
  for (let i = 3; i < xs.length; i++) if (isHand(xs[i]) && /^\d+$/.test(xs[i - 1])) return xs[i] as PassHand;
  return null;
}

/** Record prefixes before a step id (By ear `ear:`, Sight-reading `read:`). */
const stripPrefix = (id: string): string => (id.startsWith('ear:') ? id.slice(4) : id.startsWith('read:') ? id.slice(5) : id);

/** The step (level id) of an exercise id: the prefix and a rung `#r<t>` stripped. */
export const stepOfExercise = (exerciseId: string): string => {
  const id = stripPrefix(exerciseId);
  const r = id.indexOf('#r');
  return r < 0 ? id : id.slice(0, r);
};

/** The hand an instruction names: "left hand" / bass clef → L, "right hand" / treble clef → R; both or "hands together"
 *  → RL; none → null. English and Hebrew. */
export function handOfText(text: string | undefined | null): PassHand | null {
  if (!text) return null;
  const t = text.toLowerCase();
  if (/hands together|both hands|ידיים יחד|שתי ידיים|שתי הידיים/.test(t)) return 'RL';
  const l = /left hand|left-hand|\blh\b|bass clef|יד שמאל|מפתח פה/.test(t);
  const r = /right hand|right-hand|\brh\b|treble clef|יד ימין|מפתח סול/.test(t);
  if (l && r) return 'RL';
  return l ? 'L' : r ? 'R' : null;
}

const DECLARED = new Map<string, { hands: PassHand[]; via: 'exercise' | 'instruction' } | null>();
/** The hands a step's items declare (its specs, R / L / RL in that order), else the hand its instruction names; null when
 *  the exercise is no drill step (pieces, voice, unknown ids). */
export function declaredHands(exerciseId: string): { hands: PassHand[]; via: 'exercise' | 'instruction' } | null {
  const step = stepOfExercise(exerciseId);
  if (DECLARED.has(step)) return DECLARED.get(step)!;
  const lv = familyById(step.replace(/-\d+$/, '') as FamilyId)?.levels.find((l) => l.id === step);
  let out: { hands: PassHand[]; via: 'exercise' | 'instruction' } | null = null;
  if (lv) {
    const hs = new Set((lv.specs as { hands?: unknown }[]).map((s) => s.hands).filter(isHand));
    if (hs.size) out = { hands: (['R', 'L', 'RL'] as const).filter((h) => hs.has(h)), via: 'exercise' };
    else {
      const t = handOfText(lv.title?.en) ?? handOfText(lv.title?.he);
      if (t) out = { hands: [t], via: 'instruction' };
    }
  }
  DECLARED.set(step, out);
  return out;
}

export type HandVia = 'record' | 'exercise' | 'instruction' | 'together';
/** A record's hand(s) by the chain in the file head (step 2, the item, is applied before the merge by `tagPassHands`). */
export function passHands(p: { exerciseId: string; hand?: PassHand }): { hands: PassHand[]; via: HandVia } {
  if (isHand(p.hand)) return { hands: [p.hand], via: 'record' };
  const d = declaredHands(p.exerciseId);
  if (d) return d;
  return { hands: ['RL'], via: 'together' };
}

/** Does a pass in `rec` count for `need`? Together covers each hand; one hand covers only itself. */
export const handCovers = (rec: PassHand, need: PassHand): boolean => rec === need || rec === 'RL';

/** Does a step require each hand on its own (it declares items for both the right and the left hand)? */
export const stepNeedsEachHand = (exerciseId: string): boolean => {
  const d = declaredHands(exerciseId);
  return !!d && d.via === 'exercise' && d.hands.includes('R') && d.hands.includes('L');
};

/**
 * Step 2 of the chain, the migration of old records: an untagged stored record takes the hand of the item that passed its
 * (exercise, key) — the derived record at the same time, else the earliest derived one — or, with no derived pass, the
 * one hand the played items of that (exercise, key) were all in (`played`: `exercise|key` → hands). A record nothing
 * identifies stays untagged (read by the exercise metadata). Never touches a tagged record; returns the same array when
 * nothing changes.
 */
export function tagPassHands<P extends { exerciseId: string; key: number | null; at: number; hand?: PassHand }>(stored: readonly P[], derived: readonly P[], played?: ReadonlyMap<string, ReadonlySet<PassHand>>): P[] {
  if (!stored.some((p) => !isHand(p.hand))) return stored as P[];
  const by = new Map<string, P[]>();
  for (const d of derived) if (isHand(d.hand)) (by.get(`${d.exerciseId}|${d.key}`) ?? by.set(`${d.exerciseId}|${d.key}`, []).get(`${d.exerciseId}|${d.key}`)!).push(d);
  return stored.map((p) => {
    if (isHand(p.hand)) return p;
    const k = `${p.exerciseId}|${p.key}`;
    const ds = by.get(k);
    if (ds?.length) {
      const same = ds.find((d) => d.at === p.at) ?? [...ds].sort((a, b) => a.at - b.at)[0];
      return { ...p, hand: same.hand };
    }
    const hs = played?.get(k) ?? played?.get(`${stepOfExercise(p.exerciseId)}|${p.key}`);
    if (hs && hs.size === 1) return { ...p, hand: [...hs][0] };
    return p;
  });
}
