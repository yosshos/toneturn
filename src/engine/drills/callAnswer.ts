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

/** Does this moment (ms) belong to a call: the app's own sound, or the player finding the keys? The answer's first stroke may fall a
 *  touch before the call's end. */
export const inCall = (drill: Pick<Drill, 'listen'>, msAt: (beat: number) => number, ms: number): boolean => (drill.listen?.windows ?? []).some(([a, b]) => ms >= msAt(a) - LEAD_MS && ms < msAt(b) - LEAD_MS);

const pc = (m: number): number => ((m % 12) + 12) % 12;
/** The pitch classes a call leaves ringing at its end: what it sounds in its last beat. */
const ringing = (drill: Pick<Drill, 'listen'>, [a, b]: [number, number]): number[] => (drill.listen?.notes ?? []).filter((n) => !n.perc && n.beat >= a - 1e-6 && n.beat < b && n.beat + n.dur > b - 1).flatMap((n) => n.midi.map(pc));

/**
 * Is this note the player's? `msAt`: the take's clock (ms of a beat). By MIDI the band is never heard, so a note near the end of
 * a call is the player's: always once the call is over, and a little before it when a written note is due there. By microphone it must also be that note's pitch: the call's own
 * ring is not an answer. A guitar or a bass by microphone (`strings`: attacks read from the sound's rise, which a ring has not) is
 * told from the ring the other way round: an attack is the player's unless its pitch is one the call left ringing and no such note is
 * written there. So a wrong first note is an error and an improvised one counts, as by MIDI.
 */
export function isAnswer(drill: Pick<Drill, 'listen' | 'notes'>, msAt: (beat: number) => number, p: { on: number; pitch: number }, by: boolean | 'strings'): boolean {
  const mic = !!by;
  const strings = by === 'strings';
  return !(drill.listen?.windows ?? []).some(([a, b]) => {
    const end = msAt(b);
    if (p.on < msAt(a) - LEAD_MS || p.on >= end + TAIL_MS) return false;
    const early = mic ? LEAD_MS : Math.min(EARLY_MS, end - msAt(b - 0.5));
    if (p.on < end - early) return true;
    if (!mic && p.on >= end) return false; // the player's own bar, written or improvised
    const due = drill.notes.some((n) => n.beat >= b - 1e-6 && msAt(n.beat) <= end + TAIL_MS + early && (!mic || n.pitch === p.pitch || (strings && pc(n.pitch) === pc(p.pitch))));
    return !due && (!strings || (p.pitch >= 0 && ringing(drill, [a, b]).includes(pc(p.pitch))));
  });
}
