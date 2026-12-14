// SPEC-BADGES §1.1 / §2.1: the badge types shared by the catalogue (badgeCatalog.ts), the engine (badgeEngine.ts), the
// text helpers (badgeText.ts) and the UI (BadgeShelf, BadgeDisc, BadgeCard). Pure types only.

import type { CourseId } from './courses';

export type BadgeFamily = 'F' | 'L' | 'P' | 'T' | 'D' | 'C' | 'B' | 'R' | 'E' | 'V' | 'G' | 'S' | 'K';
export type Lang = 'he' | 'en';

/** Fact template fill-ins: dynamic names (`item`, `level`, `tune`, `piece`, `lick`, `phrase`, `unit`, `topic`) render
 *  inside `<span data-name>`, numbers inside `<bdi dir="ltr">` (§1.1 "Fact templates"). */
export type FactArgs = Partial<Record<'item' | 'key' | 'bpm' | 'from' | 'n' | 'k' | 'course' | 'area' | 'date' | 'month' | 'level' | 'lick' | 'tune' | 'piece' | 'pieceId' | 'unit' | 'topic' | 'friend' | 'phrase' | 'courses' | 'axis' | 'rule' | 'variant', string | number>>;

/** "Next up" wording: `n` more of `unit` (§2.5). */
export type RemainsUnit = 'keys' | 'exercises' | 'weeks' | 'days' | 'hours' | 'fullDays' | 'months' | 'licks' | 'concepts' | 'units' | 'topics' | 'standards' | 'fresh' | 'sight' | 'puzzles' | 'friends' | 'assignments' | 'pieces' | 'phrases' | 'games' | 'courses' | 'bpm' | 'levels' | 'steps' | 'together' | 'fullTempo' | 'rulePlus' | 'kinds';
export interface Remains {
  n: number;
  unit: RemainsUnit;
}

/** One tier's crossing (§2.1): its evidence date, its evidence id (card candidates, §2.2) and its fact. */
export interface Crossing {
  at: string;
  ev?: string;
  fact?: FactArgs;
}
/** A def's value for one instance: the live value (for "Next up") and the crossings of every met tier, in tier order
 *  (`cross[k - 1]` = tier k; a single has one crossing when earned). */
export interface BadgeValue {
  v: number;
  cross: Crossing[];
  fact?: FactArgs;
}

export type SourceLink = 'item' | 'area' | 'path' | 'repertoire' | 'mysong' | 'channels' | 'transcribe' | 'ear' | 'vocal' | 'games' | 'friends' | 'classes' | 'time' | 'hub' | 'challenges' | 'licks' | 'none';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface BadgeDef<Ctx = any, Cat = any> {
  id: string;
  slug: string;
  family: BadgeFamily;
  courses: CourseId[] | 'all';
  /** True for a course-less def shown under several courses (F11, E03). */
  global?: boolean;
  hidden: boolean;
  /** Thresholds; per course where supply differs; null = single. */
  tiers: number[] | Partial<Record<CourseId, number[]>> | null;
  lowerBetter?: boolean;
  /** B11: every tiered def declares one. */
  type?: 'count' | 'ordinal';
  instances?: (c: Ctx) => string[];
  value: (c: Ctx, inst?: string) => BadgeValue | null;
  supply?: (cat: Cat, course: CourseId) => number | 'unbounded';
  remains?: (c: Ctx, tier: number, inst?: string) => Remains | null;
  /** A def's own "Next up" row (SPEC-BADGES §12.4: D09–D11), given the tiers met; null = no row. Replaces the generic
   *  value-to-threshold bar for that def. */
  nextUp?: (c: Ctx, inst: string | undefined, met: number) => { into: number; remains: Remains } | null;
  name: { en: string; he: string } | 'composed';
  fact: { en: string; he: string };
  feed: 'never' | 'tiers3+';
  effort?: true;
  source: SourceLink;
  /** Off the shelf until its source lands (B7: R03, S03, S04). */
  off?: true;
}

/** An earned (def, instance, tier) with its crossing date. Key = `<def>[:<inst>][#<tier>]` (singles carry no `#`). */
export interface EarnedBadge {
  key: string;
  def: BadgeDef;
  inst?: string;
  tier: number;
  /** Number of tiers the def has (1 for a single). */
  of: number;
  at: string;
  ev?: string;
  fact: FactArgs;
}
export interface NextUp {
  def: BadgeDef;
  inst?: string;
  tier: number;
  remains: Remains;
  into: number;
}
export interface BadgeRecords {
  longestStreak?: { n: number; at: string };
  bestWeek?: { ms: number; week: string };
  fastest: { item: string; family: string; bpm: number }[];
  kit: { label: string; bpm: number }[];
  rush?: number;
  game?: { game: string; stage: number };
}
export interface BadgeEval {
  earned: EarnedBadge[];
  next: NextUp[];
  records: BadgeRecords;
  /** Closed months at tier ≥ 1, for `chalwon:` (§2.3). */
  closedMonths: { month: string; tier: number }[];
}
export interface BadgeSocial {
  friendsSince: string[];
}
export const NO_SOCIAL: BadgeSocial = { friendsSince: [] };
