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
/** More days away than this make a RETURN session (owner 2026-12-22): something easy, then cold checks on what is fading. */
export const RETURN_GAP_DAYS = 30;
/** Its length (a guess: the comeback's short block and about five minutes of checks), never over the player's own. */
export const RETURN_MINUTES = 15;
/** The least minutes of its easy block, and the shortest session that still holds checks after it. */
export const RETURN_EASY_MIN = 5;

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
  /** More than RETURN_GAP_DAYS away: the return session, and the offer to retake the level test (once per gap). */
  back?: true;
}

/** Today is a comeback: the last practice was COMEBACK_GAP_DAYS or more ago (never for a player who never practised). */
export function comebackOf(lastDay: string | null, today: string, baseMinutes: number): Comeback | null {
  if (!lastDay) return null;
  const away = dayNum(today) - dayNum(lastDay);
  if (away < COMEBACK_GAP_DAYS) return null;
  const back = away > RETURN_GAP_DAYS;
  return { away, minutes: Math.max(5, Math.min(back ? RETURN_MINUTES : COMEBACK_MINUTES, Math.round(baseMinutes))), ...(back ? { back: true as const } : {}) };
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

/** What the plan gives the return session (dailyPlan.ts returnChecksOf): exercises the learner was on, and the cold checks. */
export interface ReturnPart {
  easy: Block | null;
  checks: Block | null;
}
/**
 * The return session (more than RETURN_GAP_DAYS away): exercises the learner already played, opened down by the length of the
 * gap (drills/reached.ts decayOf) — an easy first win, never a high tempo on cold hands — then the cold checks on what is
 * fading in the required keys. Nothing played yet, or too short a day for both: the comeback plan.
 */
export function returnBlocks(blocks: Block[], minutes: number, part: ReturnPart | null | undefined): Block[] {
  const n = part?.checks ? Math.min(part.checks.minutes, minutes - RETURN_EASY_MIN) : 0;
  const easy = comebackBlocks(part?.easy ? [...blocks.filter((b) => b.target.kind === 'teacher'), part.easy] : blocks, minutes - Math.max(0, n));
  return part?.checks && n >= 1 ? [...easy, { ...part.checks, minutes: n }] : easy;
}

/** The return session's line: welcome, and what comes (no day count, nothing lost). */
export const RETURN_LINE = { en: 'Welcome back. Something easy first, then a quick check of what you played before', he: 'טוב שחזרתם. קודם משהו קל, ואז בדיקה קצרה של מה שכבר ניגנתם' };

/** The reason line on Today's plan (no day count: the player knows; the plan is about starting again). */
export const COMEBACK_LINE = { en: 'Welcome back. One short block to get going again', he: 'טוב שחזרתם. בלוק קצר אחד כדי לחזור לעניינים' };
