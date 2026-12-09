// SPEC-FINGERING §9.8 item 7 (F1b `cd`): the interim cold rule until H2 step 1 gives every cell `lastSound`. Today's
// rule is history based: a take is cold when ≥ COLD_GAP_H (2 h) has passed since the last take of any item of its cell (H2 §1.4,
// read from the items' `last`); the interim sounding mark adds: and the cell had no fingering take today. Pure.

import type { ItemState } from '../drills/types';
import { cellKeyOfId } from './cell';
import { COLD_GAP_MS } from '../measureSession';

// owner 2026-12-09: the one session gap (measureSession.ts COLD_GAP_H, 2 h), not a local copy
export { COLD_GAP_MS };

/** The newest take time (ms) of any item of the cell, or null. */
export function cellLastTake(items: Record<string, (Pick<ItemState, 'last' | 'takes'> & Partial<Pick<ItemState, 'lastSoundAt'>>) | undefined>, cell: string): number | null {
  let best: number | null = null;
  const see = (s: string | undefined) => {
    if (!s) return;
    const t = Date.parse(s);
    if (Number.isFinite(t) && (best === null || t > best)) best = t;
  };
  for (const [id, st] of Object.entries(items)) {
    if (!st || cellKeyOfId(id) !== cell) continue;
    // a take's `last` counts on a state with takes; SPEC-DIAGNOSTIC-FEEDBACK §5.3 (3): a sounding counts on any state,
    // a zero-take one too (max(last, lastSoundAt))
    if (st.takes) see(st.last);
    see(st.lastSoundAt);
  }
  return best;
}

/** Cold under today's rule and the interim sounding mark. */
export function interimCold(o: { lastTakeAt: number | null; now: number; soundedToday: boolean }): boolean {
  if (o.soundedToday) return false;
  return o.lastTakeAt === null || o.now - o.lastTakeAt >= COLD_GAP_MS;
}
