// The XP-only results (SPEC-DIAGNOSTIC-FEEDBACK Appendix A; the reward kind of SPEC-TEACHER-VIEW §4.2): Momentum's bonuses ('momentum-bonus', progress.ts) and the
// sharer's bonus ('challenge-learned', encore/sharerBonus.ts) are ordinary result rows so the league and the day's ring
// see their XP, but they are never a session, a lesson, practice minutes or a clean count. One registry for every reader
// (progress, stats, result minutes, App's last-result readers and markers). Pure.

/** Lesson ids of the results that carry XP only. */
export const XP_ONLY_IDS: ReadonlySet<string> = new Set(['momentum-bonus', 'challenge-learned', 'unit-mastered', 'improv-vocab', 'xp-carry', 'test-xp']);
/** The subset the LIVE server functions filter today (migration 20261219000000). SPEC-TEACHER-VIEW v32.4 §8 adds the other
 *  four to the SQL reward set in its phase-0 migration (20270102000000); until then the server counts `unit-mastered` and
 *  `improv-vocab` rows as sessions (a rare, harmless divergence) and no client writes `xp-carry` or `test-xp` rows. */
export const XP_ONLY_IDS_LIVE_SQL: ReadonlySet<string> = new Set(['momentum-bonus', 'challenge-learned']);

/** Is this lesson id an XP-only result? */
export const isXpOnly = (lessonId: string): boolean => XP_ONLY_IDS.has(lessonId);

/** The real results (sessions) of a history: every row but the XP-only ones, in order. */
export function realResults<T extends { lessonId: string }>(history: readonly T[]): T[] {
  return history.filter((h) => !XP_ONLY_IDS.has(h.lessonId));
}

/** How many real results a history holds (for effects keyed on the history's length). */
export function realResultCount(history: readonly { lessonId: string }[]): number {
  let n = 0;
  for (const h of history) if (!XP_ONLY_IDS.has(h.lessonId)) n++;
  return n;
}

/** The last row of a history that is not XP-only (undefined: none). The last-result readers and the `after` markers
 *  use it, so a bonus row written after a session is never read as that session, nor taken as a new one. */
export function lastRealResult<T extends { lessonId: string }>(history: readonly T[]): T | undefined {
  for (let i = history.length - 1; i >= 0; i--) if (!XP_ONLY_IDS.has(history[i].lessonId)) return history[i];
  return undefined;
}
