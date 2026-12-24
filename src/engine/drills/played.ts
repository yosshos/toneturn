// What "played" means on the screens (a hostile beginner review, 2026-12-24: after a day of free-time practice the app said
// "Session 1", "not started", "Your line starts today"). `ItemState.takes` counts the takes at a tempo only (the ladder, the
// cold rule and the levels read it, unchanged); a new player's first takes are in free time, in quarters or with the notes
// shown, and are kept in their own logs. Every display that asks "was anything done here?" asks this file. Pure.

import type { ItemState } from './types';
import { localDayOf } from '../localDay';

type Logs = Pick<ItemState, 'takes' | 'stageLog' | 'notesLog'>;

/** Every take the learner made on the item, of any kind (the stage and notes logs are capped: a lower bound). */
export const playedTakes = (st: Partial<Logs> | undefined | null): number => (st ? (st.takes ?? 0) + (st.stageLog?.length ?? 0) + (st.notesLog?.length ?? 0) : 0);
export const wasPlayed = (st: Partial<Logs> | undefined | null): boolean => playedTakes(st) > 0;
/** The times of the takes that are not at a tempo (free time, quarters, notes shown). */
export const stageTimes = (st: Partial<Logs> | undefined | null): string[] => [...(st?.stageLog ?? []), ...(st?.notesLog ?? [])].map((x) => x.at);

/** The item's takes from `since` on (ms), of any kind: how many, and how many were clean (every log that keeps a verdict). */
export function takesFrom(st: ItemState | undefined | null, since: number): { n: number; clean: number } {
  if (!st) return { n: 0, clean: 0 };
  const inWin = (at: string): boolean => Date.parse(at) >= since;
  const clean = new Set<string>();
  for (const x of st.history ?? []) if (!x.kind && x.bpm > 0 && inWin(x.at)) clean.add(x.at);
  for (const x of st.passLog ?? []) if (inWin(x.at)) clean.add(x.at);
  for (const x of [...(st.cold ?? []), ...(st.checks ?? [])]) if (x.clean && inWin(x.at)) clean.add(x.at);
  for (const x of st.modeLog ?? []) if (x.ok && inWin(x.at)) clean.add(x.at);
  for (const x of st.stageLog ?? []) if (x.c && inWin(x.at)) clean.add(x.at);
  for (const x of st.notesLog ?? []) if (x.v === 'clean' && inWin(x.at)) clean.add(x.at);
  const all = new Set<string>([...clean, ...(st.takeLog ?? []).map((x) => x.at).filter(inWin), ...stageTimes(st).filter(inWin)]);
  return { n: all.size, clean: clean.size };
}
/** The learner's last practice day over the items and its takes; null: no take kept. */
export function lastDayTakes(items: Readonly<Record<string, ItemState>>): { day: string; n: number; clean: number } | null {
  let last = '';
  for (const st of Object.values(items)) if (wasPlayed(st) && (st.last ?? '') > last) last = st.last;
  if (!last) return null;
  const day = localDayOf(last);
  let n = 0;
  let clean = 0;
  for (const st of Object.values(items)) {
    if (!wasPlayed(st) || localDayOf(st.last ?? '') < day) continue;
    // (the takes of that local day: from its first moment on)
    const t = takesFrom(st, new Date(`${day}T00:00:00`).getTime());
    n += t.n;
    clean += t.clean;
  }
  return { day, n, clean };
}
