// The comeback (zoom-out D #5, 2026-12-01): a player back after a gap gets a short re-entry, never a full-length plan.
// Duolingo, Yousician and Melodics all soften the return; the research behind the zoom-out found lapsed players met a
// full plan and a weekly card that headlined the drop. So, after COMEBACK_GAP_DAYS or more without practice, today's
// suggested plan is ONE short block of something already known (a review or warm-up first: an easy first win), and its
// reason line welcomes the player back without counting the days missed. Pure; the daily plan itself is untouched.
import type { Block, BlockTarget } from './workout2';

/** Days without practice (the last practice day to today) that make a comeback: 7, the "lapsed" row of
 *  SPEC-DAILY-ALLOCATION §10 (was 4 until 0.179, which cut a 1x or 3x pace's ordinary 4-day gap to one block). */
export const COMEBACK_GAP_DAYS = 7;
/** The re-entry length: one short block. */
export const COMEBACK_MINUTES = 10;

const dayNum = (d: string): number => Math.round(Date.parse(`${d}T12:00:00Z`) / 86400000);

/** The latest practice day before today among `days` (YYYY-MM-DD), or null when there is none (a new player). */
export function lastPracticeBefore(days: Iterable<string>, today: string): string | null {
  let best: string | null = null;
  for (const d of days) if (d < today && (!best || d > best)) best = d;
  return best;
}

export interface Comeback {
  /** Days since the last practice day. */
  away: number;
  /** Today's plan length. */
  minutes: number;
}

/** Today is a comeback: the last practice was COMEBACK_GAP_DAYS or more ago (never for a player who never practised). */
export function comebackOf(lastDay: string | null, today: string, baseMinutes: number): Comeback | null {
  if (!lastDay) return null;
  const away = dayNum(today) - dayNum(lastDay);
  if (away < COMEBACK_GAP_DAYS) return null;
  return { away, minutes: Math.max(5, Math.min(COMEBACK_MINUTES, Math.round(baseMinutes))) };
}

/** The easiest first: a review of known material, the slow warm-up, depth on what is already open; then the path. */
const EASY: BlockTarget['kind'][] = ['warmup', 'rubato', 'strengthen', 'keys', 'family', 'rung', 'path'];

/** The comeback plan: one block of the suggestion, the easiest there is, at the comeback length. */
export function comebackBlocks(blocks: Block[], minutes: number): Block[] {
  const pool = blocks.filter((b) => b.target.kind !== 'teacher');
  if (!pool.length) return blocks;
  const rank = (b: Block) => {
    const i = EASY.indexOf(b.target.kind);
    return i < 0 ? EASY.length : i;
  };
  const pick = pool.reduce((best, b) => (rank(b) < rank(best) ? b : best), pool[0]);
  // teacher homework never disappears on a comeback day (owner rule: a teacher's assignment stays in the plan)
  const teacher = blocks.filter((b) => b.target.kind === 'teacher');
  return [...teacher, { ...pick, minutes }];
}

/** The reason line on Today's plan (no day count: the player knows; the plan is about starting again). */
export const COMEBACK_LINE = { en: 'Welcome back. One short block to get going again', he: 'טוב שחזרתם. בלוק קצר אחד כדי לחזור לעניינים' };
