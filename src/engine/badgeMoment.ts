// SPEC-BADGES §6.1, §6.2, §6.4: WHERE the session's one badge moment shows, and how it shares the level-up card. Pure.
//
// §6.1 Shown: at a block or session end, after a lesson's result, or on a non-practice route after a save. Before 0.179
// the card waited for a calm route (Home, Path…), so it turned up later, cut off from the practice that earned it.
// Never during a take, a count-in or a coach run (the caller checks `useCoachQuiet`), never while a run is active.
import type { EarnedBadge } from './badgeTypes';

/** Non-practice routes: a badge earned by a save outside a session cards here. */
export const BADGE_CALM_ROUTES: readonly string[] = ['home', 'path', 'skills', 'friends', 'arcade', 'insights'];

/** 'session': the session end screen hosts it (it shares the level-up card there); 'card': the app's own card; null:
 *  not now (a practice screen mid-run). */
export type BadgeHost = 'session' | 'card' | null;

export function badgeHostAt(route: string, ctx: { sessionEnd: boolean; lessonResult: boolean }): BadgeHost {
  if (route === 'workoutrun') return ctx.sessionEnd ? 'session' : null;
  if (route === 'lesson') return ctx.lessonResult ? 'card' : null;
  return BADGE_CALM_ROUTES.includes(route) ? 'card' : null;
}

/** Whether a card already picked may be on screen now. It was picked on a calm route, but it stays in state, so it
 *  must not follow the learner into a practice route: a promotion round (the Ear round, the Reading round in Drills) or
 *  a run would sit under it (owner bug 2026-12-11). It waits, kept, until a host route comes back; `hold`: a round's
 *  result line is still being read. */
export function badgeCardShows(route: string, ctx: { sessionEnd: boolean; lessonResult: boolean; hold: boolean }): boolean {
  return !ctx.hold && badgeHostAt(route, ctx) === 'card';
}

/** The badges on a session end: the picked card, its "Also" (≤ 2) and how many more went to the shelf. */
export interface SessionBadges {
  badge: EarnedBadge;
  also: EarnedBadge[];
  /** Candidates beyond the card and its "Also" line. */
  more: number;
}

/** §6.2 row 3 / §6.4: a level-up moment leads; the session's badges join its ONE "Also" line after the extra level-ups,
 *  at most 2 names in all. Level badges are already the card's content, so they never repeat there. */
export function levelUpAlsoBadges(b: SessionBadges, extraLevelUps: number): EarnedBadge[] {
  const room = Math.max(0, 2 - extraLevelUps);
  return [b.badge, ...b.also].filter((x) => x.def.family !== 'L').slice(0, room);
}

/** §6.2 "The rest": the count for "+N badges on the shelf" once `shown` of them were named (card or "Also"). */
export function shelfRest(b: SessionBadges, shown: number): number {
  return Math.max(0, 1 + b.also.length + b.more - shown);
}
