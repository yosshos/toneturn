// What "played" means on the screens (a hostile beginner review, 2026-12-24: after a day of free-time practice the app said
// "Session 1", "not started", "Your line starts today"). `ItemState.takes` counts the takes at a tempo only (the ladder, the
// cold rule and the levels read it, unchanged); a new player's first takes are in free time, in quarters or with the notes
// shown, and are kept in their own logs. Every display that asks "was anything done here?" asks this file. Pure.

import type { ItemState } from './types';

type Logs = Pick<ItemState, 'takes' | 'stageLog' | 'notesLog'>;

/** Every take the learner made on the item, of any kind (the stage and notes logs are capped: a lower bound). */
export const playedTakes = (st: Partial<Logs> | undefined | null): number => (st ? (st.takes ?? 0) + (st.stageLog?.length ?? 0) + (st.notesLog?.length ?? 0) : 0);
export const wasPlayed = (st: Partial<Logs> | undefined | null): boolean => playedTakes(st) > 0;
/** The times of the takes that are not at a tempo (free time, quarters, notes shown). */
export const stageTimes = (st: Partial<Logs> | undefined | null): string[] => [...(st?.stageLog ?? []), ...(st?.notesLog ?? [])].map((x) => x.at);
