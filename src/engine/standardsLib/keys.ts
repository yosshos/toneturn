// Keys for a standard (SPEC-STANDARDS-LIBRARY v1.1 section 3.0, owner rule 2026-12-14). The original key has NO role in
// practice: a tune is played in any key open at the learner's level in the sub-area, drawn by the one shared key
// engine (practice/keyState). A minor tune waits until the level opens minor keys for that sub-area; until then it can
// be played free in any key as an extra, never required and never forced into its original key. Nothing here is a
// second required-key function: `requiredKeys` stays the only one, and standards are not added to `contentAt`.

import { keySet, type FormId, type KeyRef } from '../practice/keySets';
import type { KeysLeft } from '../practice/keyState';
import { suggestKeys } from '../practice/keyRound';
import type { PianoSubId } from '../subAreas';
import type { StandardEntry } from './index';

/** The key form a tune is written in: a minor tune reads the minor list, any other the major list. */
export const tuneForm = (e: StandardEntry): FormId => (e.home.minor ? 'minor' : 'major');

/** The keys the level's key set holds for the tune's mode (tonic pitch classes); empty when the mode has none yet. */
export function tuneKeyTarget(e: StandardEntry, sub: PianoSubId, level: number): KeyRef[] {
  return keySet(sub, level, tuneForm(e)).map((pc) => ({ pc, minor: e.home.minor }));
}

/**
 * The tune's keys in the order the shared engine would offer them: the level's open keys of the tune's mode, put in
 * the key suggestion's own order (`suggestKeys`: keys the learner still needs first, then fading ones) when the
 * learner's key lines are given. No key is preferred or placed first for being the original; a session's keys are drawn
 * from this list by the shared rotation (spiral by key, lead rotation, weak-key weighting).
 */
export function tuneKeyOrder(e: StandardEntry, sub: PianoSubId, level: number, lefts?: readonly KeysLeft[]): KeyRef[] {
  const keys = tuneKeyTarget(e, sub, level);
  return lefts ? suggestKeys(keys, lefts) : keys;
}

/** True when the level opens at least one key of the tune's mode: otherwise the tune is a free extra, never required. */
export const tuneIsRequired = (e: StandardEntry, sub: PianoSubId, level: number): boolean => tuneKeyTarget(e, sub, level).length > 0;
