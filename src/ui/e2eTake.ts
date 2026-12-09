// DEV ONLY (e2e/acceptance): the running take on `window.__ttTake`, so a test can play it on the stub MIDI keyboard in
// time (the written notes, their due ms after the take's zero, the latency the take subtracts) — the learner's real
// input path, no synthesized take. Nothing is set in a production build.

import { expTimeMs } from '../engine/drills/analyze';
import type { Drill } from '../engine/drills/types';

interface E2eTake {
  id: number;
  kind: 'timed' | 'free';
  itemId: string;
  bpm: number;
  latencyMs: number;
  countIn: number;
  notes: { pitch: number; beat: number; dur: number; hand: string; due: number }[];
  zero: number | null;
  ended: boolean;
  /** The click as played (a thinner click at the same tempo is another take: 'all' | '13' | '24' | 'one' | 'gap'). */
  click: string;
}
type W = { __ttTake?: E2eTake; __ttTakes?: number; __ttPending?: { itemId: string; at: number; notes: { pitch: number; beat: number; hand: string }[] } };
const on = () => import.meta.env.DEV && typeof window !== 'undefined';

export function e2eTakeArm(drill: Drill, bpm: number, latencyMs: number, countIn: number, kind: 'timed' | 'free' = 'timed', zero: number | null = null) {
  if (!on()) return;
  const w = window as unknown as W;
  w.__ttTakes = (w.__ttTakes ?? 0) + 1;
  w.__ttTake = {
    id: w.__ttTakes,
    kind,
    itemId: drill.itemId,
    bpm,
    latencyMs,
    countIn,
    notes: drill.notes.map((n) => ({ pitch: n.pitch, beat: n.beat, dur: n.dur, hand: String(n.hand), due: kind === 'free' ? 0 : expTimeMs(drill, n.beat, bpm) })),
    zero,
    ended: false,
    click: String(drill.click ?? 'all'),
  };
}
export function e2eTakeZero(perf: number) {
  if (!on()) return;
  const t = (window as unknown as W).__ttTake;
  if (t) t.zero = perf;
}
export function e2eTakeEnd() {
  if (!on()) return;
  const t = (window as unknown as W).__ttTake;
  if (t) t.ended = true;
}
/** A free take waiting behind its brief (a note starts it): its written notes and when the brief opened; null clears. */
export function e2eTakePending(drill: Drill | null) {
  if (!on()) return;
  const w = window as unknown as W;
  if (!drill) delete w.__ttPending;
  else w.__ttPending = { itemId: drill.itemId, at: performance.now(), notes: drill.notes.map((n) => ({ pitch: n.pitch, beat: n.beat, hand: String(n.hand) })) };
}
