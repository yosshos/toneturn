// SPEC-LESSONS-PASS R1–R3 (owner 2026-12-18; bug 2026-12-19): the lesson before a technique step's first take. Every
// technique run (a path step, a family level, a By topic exercise row, a key session, today's plan, a workout block) is
// a DrillRun, and its session start asks this one rule which lesson item, if any, goes in front of the first take. The
// lesson itself (new or seen) is App's one gate (MiniGateContext); this only says whether the level is a first meeting.
//  - no level (custom drill, song, excerpt): no lesson;
//  - a check (a promotion round, a checkpoint's technique part): no lesson inside a check (spec §8);
//  - placed above by the level test (the family's start is past this level, or the test played this step clean): the
//    lesson is only offered (the take's About link), never put in front (R3);
//  - already met (an item of the level was played before): not a first meeting, no lesson in front (R1, R3).
import type { DrillSettings, ItemState } from './types';
import type { LevelDef } from './generate';
import type { Starts } from '../../storage/testRows';
import { levelProgress } from './plan';

export interface FirstTakeCtx {
  starts: Starts;
  /** The steps the level test played clean (`placedlv` ids, `tech:` prefix allowed). */
  testClean?: readonly string[];
  items: Record<string, ItemState>;
  order: DrillSettings['keyOrder'];
  /** A check run (promotion round, checkpoint at target): never a lesson in front. */
  check?: boolean;
}

/** The lesson item (`tech:<level>`) to put in front of this level's first take (its family: the drill's), or null. */
export function firstTakeLessonKey(lv: LevelDef | null | undefined, family: string, c: FirstTakeCtx): string | null {
  if (!lv || c.check) return null;
  const placed = (c.starts[family as keyof Starts] ?? 0) > lv.level || !!c.testClean?.some((x) => x === lv.id || x === `tech:${lv.id}`);
  if (placed) return null;
  if (levelProgress(lv, c.items, c.order).played > 0) return null;
  return `tech:${lv.id}`;
}
