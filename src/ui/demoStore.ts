// The notes a preview is sounding now (owner 2026-12-05, the demo's squares out of step): a tiny store the keyboard strip
// reads directly, so a lit key changes in its own small commit on the next frame — not after the whole run screen
// re-renders (that put the keys ~100 ms behind the sound). playDrill writes it from the audio clock.
import { useSyncExternalStore } from 'react';
import type { DemoNote } from '../engine/demoTimeline';

type State = { itemId: string; notes: readonly DemoNote[] } | null;
let state: State = null;
const subs = new Set<() => void>();

export const demoSounding = {
  get: (): State => state,
  set(next: State) {
    if (next === state) return;
    state = next;
    for (const f of subs) f();
  },
  subscribe(f: () => void): () => void {
    subs.add(f);
    return () => void subs.delete(f);
  },
};

/** SPEC-PLAYBACK-VISUAL §2.4: how far a preview has played (0–1 of its timeline, on the audio clock), per frame. */
type Progress = { itemId: string; share: number } | null;
let prog: Progress = null;
const psubs = new Set<() => void>();
export const demoProgress = {
  get: (): Progress => prog,
  set(next: Progress) {
    if (next === prog || (next && prog && next.itemId === prog.itemId && Math.abs(next.share - prog.share) < 0.002)) return;
    prog = next;
    for (const f of psubs) f();
  },
  subscribe(f: () => void): () => void {
    psubs.add(f);
    return () => void psubs.delete(f);
  },
};

/** How far a preview of `itemId` has played (null when none plays). */
export function useDemoProgress(itemId: string): number | null {
  const s = useSyncExternalStore(demoProgress.subscribe, demoProgress.get, () => null);
  return s && s.itemId === itemId ? s.share : null;
}

/** The notes sounding in a preview of `itemId` (null when none plays). */
export function useDemoSounding(itemId: string): readonly DemoNote[] | null {
  const s = useSyncExternalStore(demoSounding.subscribe, demoSounding.get, () => null);
  return s && s.itemId === itemId ? s.notes : null;
}
