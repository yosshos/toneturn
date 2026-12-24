// Which notes of a take are the answer to a call (`drill.listen`): what sounds inside the call's bars is the app's own sound, or
// the player finding the keys, never the answer (B11). The end of a call is where the answer BEGINS: the first written note is
// due exactly there, so the old rule (nothing counts until 120 ms after the call) threw away a note played in time. Found
// 2026-12-24 by a played run: four notes on the beat, "No input arrived". Pure.

import type { Drill } from './types';

/** The band rings on into the answer (a speaker heard by the microphone), ms. */
const TAIL_MS = 120;
/** A note this little before a call begins already belongs to it, ms. */
const LEAD_MS = 40;
/** An answer may come this early, as at a take's first note (DrillTake PRE_ROLL_MS), and never more than half a beat. */
const EARLY_MS = 250;

/**
 * Is this note the player's? `msAt`: the take's clock (ms of a beat). By MIDI the band is never heard, so a note near the end of
 * a call is the player's: always once the call is over, and a little before it when a written note is due there. By microphone it must also be that note's pitch: the call's own
 * ring is not an answer.
 */
export function isAnswer(drill: Pick<Drill, 'listen' | 'notes'>, msAt: (beat: number) => number, p: { on: number; pitch: number }, mic: boolean): boolean {
  return !(drill.listen?.windows ?? []).some(([a, b]) => {
    const end = msAt(b);
    if (p.on < msAt(a) - LEAD_MS || p.on >= end + TAIL_MS) return false;
    const early = mic ? LEAD_MS : Math.min(EARLY_MS, end - msAt(b - 0.5));
    if (p.on < end - early) return true;
    if (!mic && p.on >= end) return false; // the player's own bar, written or improvised
    return !drill.notes.some((n) => n.beat >= b - 1e-6 && msAt(n.beat) <= end + TAIL_MS + early && (!mic || n.pitch === p.pitch));
  });
}
