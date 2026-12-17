// Two small rings that make a stalled take diagnosable from one report (owner 2026-12-17: "the notes never register"):
// the last MIDI note events with WHICH listeners got them, and the last take arm / hold transitions with the reason. Nothing
// here is sent by itself: cloud/evidence.ts reads them when a player reports a problem or a take stays held. Pure state.

export interface NoteEvent {
  /** performance.now() ms */
  t: number;
  note: number;
  on: boolean;
  /** The tags of the listeners that received it ('untagged' for one that gave none). */
  to: string[];
}
export interface HoldEvent {
  t: number;
  /** Which screen / take says it ('take', 'piece'). */
  where: string;
  /** What changed: short flags (hold, noteStarts, phase, talking, waiting, cal, midiMissing…). */
  state: Record<string, string | number | boolean>;
}

const NOTES_MAX = 20;
const HOLDS_MAX = 30;
const notes: NoteEvent[] = [];
const holds: HoldEvent[] = [];
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function recordNote(note: number, on: boolean, to: readonly string[]): void {
  notes.push({ t: Math.round(now()), note, on, to: [...to] });
  if (notes.length > NOTES_MAX) notes.shift();
}

const same = (a: HoldEvent['state'], b: HoldEvent['state']) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};
/** A change of what holds or arms a take. A repeat of the last state of the same `where` is not recorded. */
export function recordHold(where: string, state: HoldEvent['state']): void {
  const last = [...holds].reverse().find((h) => h.where === where);
  if (last && same(last.state, state)) return;
  holds.push({ t: Math.round(now()), where, state });
  if (holds.length > HOLDS_MAX) holds.shift();
}

export const noteEvents = (n = NOTES_MAX): NoteEvent[] => notes.slice(-n);
export const holdEvents = (n = HOLDS_MAX): HoldEvent[] => holds.slice(-n);
export function clearEvidenceRings(): void {
  notes.length = 0;
  holds.length = 0;
}
