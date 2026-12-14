// SPEC-BADGES §6.1, §6.2, §6.4: WHERE the session's one badge moment shows, and how it shares the level-up card. Pure.
//
// §6.1 Shown: at a block or session end, after a lesson's result, or on a non-practice route after a save. Before 0.179
// the card waited for a calm route (Home, Path…), so it turned up later, cut off from the practice that earned it.
// Never during a take, a count-in or a coach run (the caller checks `useCoachQuiet`), never while a run is active.
import type { EarnedBadge } from './badgeTypes';
import { byCardRank, cardPick, cardRank } from './badgeText';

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
  /** §12.6: a moment from the queue (a level-up moment leads and it waits; shown, it leaves the queue). */
  queued?: true;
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

// ------------------------------------------------------------------ §12.6 (D21): the card queue

/** One waiting moment: a badge this device earned that neither carded nor sat in an "Also" line. Device-local. */
export interface BadgeQueueEntry {
  key: string;
  evidence: string;
  /** The badge's true evidence date (the card shows it, never "today"). */
  at: string;
  queuedAt: string;
}
export const QUEUE_CAP = 3;
export const QUEUE_DAYS = 14;
const DAY_MS = 86400000;

/** The live queue: entries older than 14 days leave silently. */
export const queueLive = (q: readonly BadgeQueueEntry[], now: Date): BadgeQueueEntry[] => q.filter((e) => now.getTime() - Date.parse(e.queuedAt) < QUEUE_DAYS * DAY_MS);
/** The queue without the given keys (a queued card shown). */
export const queueWithout = (q: readonly BadgeQueueEntry[], keys: readonly string[]): BadgeQueueEntry[] => q.filter((e) => !keys.includes(e.key));

/**
 * After a card decision: every local candidate that is neither the card nor in its "Also" line joins the queue — never
 * a second badge of an event already shown (D22: one evidence id, one moment), one entry per event. Expired entries
 * leave; over the cap of 3 the lowest priority leaves (it stays on the shelf with its dot). `earned` resolves queued
 * keys to their badges for the ranking. Pure.
 */
export function queueAfter(queue: readonly BadgeQueueEntry[], decision: { cands: readonly EarnedBadge[]; shown: readonly EarnedBadge[]; earned?: readonly EarnedBadge[] }, now: Date): BadgeQueueEntry[] {
  const shownKeys = decision.shown.map((b) => b.key);
  const shownEv = new Set(decision.shown.map((b) => b.ev).filter(Boolean));
  const live = queueWithout(queueLive(queue, now), shownKeys);
  const have = new Set(live.map((e) => e.key));
  const evs = new Set(live.map((e) => e.evidence).filter(Boolean));
  const add: EarnedBadge[] = [];
  for (const b of [...decision.cands].sort(byCardRank)) {
    if (b.def.family === 'G' || shownKeys.includes(b.key) || have.has(b.key) || (b.ev && (shownEv.has(b.ev) || evs.has(b.ev)))) continue;
    if (b.ev) evs.add(b.ev);
    have.add(b.key);
    add.push(b);
  }
  const nowIso = now.toISOString();
  const byKey = new Map([...(decision.earned ?? []), ...decision.cands].map((b) => [b.key, b]));
  const merged = [...live, ...add.map((b) => ({ key: b.key, evidence: b.ev ?? '', at: b.at, queuedAt: nowIso }))];
  const rank = (e: BadgeQueueEntry) => {
    const b = byKey.get(e.key);
    return b ? cardRank(b) : 99;
  };
  return merged.sort((a, b) => rank(a) - rank(b) || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)).slice(0, QUEUE_CAP);
}

/**
 * The one card of a session end: fresh evidence always wins (a session with its own candidate never shows the queue);
 * with none, the queue's highest priority cards, and its "Also" line takes the next two from the queue. Pure.
 */
export function pickCard(own: readonly EarnedBadge[], queued: readonly EarnedBadge[]): { badge: EarnedBadge; also: EarnedBadge[]; from: 'own' | 'queue' } | null {
  if (own.length) {
    const p = cardPick(own);
    return p ? { ...p, from: 'own' } : null;
  }
  const p = cardPick(queued);
  return p ? { ...p, from: 'queue' } : null;
}
