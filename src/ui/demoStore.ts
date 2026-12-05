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

/** The notes sounding in a preview of `itemId` (null when none plays). */
export function useDemoSounding(itemId: string): readonly DemoNote[] | null {
  const s = useSyncExternalStore(demoSounding.subscribe, demoSounding.get, () => null);
  return s && s.itemId === itemId ? s.notes : null;
}
