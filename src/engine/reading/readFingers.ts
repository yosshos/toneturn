// Finger numbers in sight-reading (owner 2026-12-23): a learner who reads the numbers does not read the notes. In practice a number
// stands only where the hand takes its place — the first note of a passage, and where the hand moves; between them the hand stays
// over its five keys. The level test shows none. The one rule for the look page and the take (ui/LookPage.tsx, ui/TakeStaff.tsx). Pure.

import type { ExpNote } from '../drills/types';

/** White-key steps from C0, by pitch: enough to tell where a hand of five neighbouring keys stands. */
const STEP = [0, 0.5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6];
const stepOf = (pitch: number): number => Math.floor(pitch / 12) * 7 + STEP[((pitch % 12) + 12) % 12];
/** Where the thumb would stand with this finger on this key. */
const thumbAt = (n: Pick<ExpNote, 'pitch' | 'hand'>, finger: number): number => stepOf(n.pitch) + (n.hand === 'L' ? finger - 1 : 1 - finger);
/** A black key stands half a step off its finger's white one: still the same place. */
const SAME = 0.5;
/** One finger stretched to the next key, and back: the hand did not move. */
const STRETCH = 1;

/** The notes (by index) that keep their finger number: the first of each hand, and each first note after the hand moved. */
export function readFingers(notes: readonly Pick<ExpNote, 'pitch' | 'hand' | 'beat' | 'finger'>[]): Map<number, number> {
  const out = new Map<number, number>();
  for (const hand of ['R', 'L'] as const) {
    let at: number | null = null;
    const own = notes.map((n, i) => ({ n, i })).filter(({ n }) => n.hand === hand && n.finger).sort((a, b) => a.n.beat - b.n.beat || a.n.pitch - b.n.pitch);
    own.forEach(({ n, i }, k) => {
      const t = thumbAt(n, n.finger!);
      if (at !== null && Math.abs(t - at) <= SAME) return;
      const after = own[k + 1]?.n;
      if (at !== null && Math.abs(t - at) <= STRETCH && after && Math.abs(thumbAt(after, after.finger!) - at) <= SAME) return;
      at = t;
      out.set(i, n.finger!);
    });
  }
  return out;
}
