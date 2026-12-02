// SPEC-BADGES S01: the device cache of each friendship's date (`toneturn.friendsSince:<userId>`), refreshed whenever
// the friends list is read (`listFriends`). The badge evaluation reads it as its `social` input; a refresh is a merge
// (a 'sync' evaluation, never a card). Cleared on sign-out and by the client fresh start.

import type { BadgeSocial } from '../engine/badgeTypes';
import { noteBadgeMerge } from './badgeOrigin';

const key = (userId: string) => `toneturn.friendsSince:${userId}`;
export const FRIENDS_SINCE_EVENT = 'toneturn:friends-since';

/** Called with the rows of `toneturn_friends()`: the `me` row names the account, friend rows carry `since`. */
export function noteFriendsSince(rows: readonly { user_id: string; relation: string; since?: string | null }[]): void {
  const me = rows.find((r) => r.relation === 'me')?.user_id;
  if (!me) return;
  const since = rows.filter((r) => r.relation === 'friend' && r.since).map((r) => r.since as string).sort();
  try {
    const k = key(me);
    const prev = localStorage.getItem(k);
    const next = JSON.stringify(since);
    if (prev === next) return;
    localStorage.setItem(k, next);
  } catch {
    return;
  }
  noteBadgeMerge();
  try {
    window.dispatchEvent(new Event(FRIENDS_SINCE_EVENT));
  } catch {
    /* no window (tests) */
  }
}

export function friendsSinceOf(userId: string | null | undefined): BadgeSocial {
  if (!userId) return { friendsSince: [] };
  try {
    const v = JSON.parse(localStorage.getItem(key(userId)) ?? '[]');
    return { friendsSince: Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] };
  } catch {
    return { friendsSince: [] };
  }
}

export function clearFriendsSince(userId: string | null | undefined): void {
  if (!userId) return;
  try {
    localStorage.removeItem(key(userId));
  } catch {
    /* ignore */
  }
}
