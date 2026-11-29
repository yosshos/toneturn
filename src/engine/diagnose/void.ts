// SPEC-DIAGNOSTIC-FEEDBACK §5.3 / §5.5: what a void writes on the intended item — the sounding (`lastSoundAt`) and the
// looked mark (`lookedAt`), each the later moment. Nothing else: no `takes`, `last`, `activeMs`, logs or bests. Pure.

import type { ItemState } from '../drills/types';

/** The later of two ISO moments (absent on either side: the other). */
export const laterOf = (a?: string, b?: string): string | undefined => (!a ? b : !b ? a : a >= b ? a : b);

/** §5.3 `recordVoid`: the intended item's marks after a void at `at`. */
export function voidMarks(st: ItemState, at: string): ItemState {
  return { ...st, lastSoundAt: laterOf(st.lastSoundAt, at), lookedAt: laterOf(st.lookedAt, at) };
}

/** R3 `markSound`: the sounding only (never `lookedAt`). */
export function soundMark(st: ItemState, at: string): ItemState {
  return { ...st, lastSoundAt: laterOf(st.lastSoundAt, at) };
}
