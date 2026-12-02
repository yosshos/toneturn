// The path-step facts rebuilt from result rows (docs/SPEC-LEVEL-TEST.md v2.12 §6.2, A-LT-TV-2; SPEC-PLACEMENT v3.13
// §9.5). Pure: `applyResult` folds each row in once (its `complete:<sessionId>` guard), and a rebuild from the server rows
// alone reproduces every field (class 'rebuilt'), so the 100-row `history` trim never hides one.
//
//   • `earPlaced`   — per Ear skill, the rating up to which its topic steps are Placed (a placement row's set item `low`,
//                     the search's clamped `lo` rung), or null (no marks). Steps are derived from it at render
//                     (path.ts `earPlacedBy`): a topic step of the skill with difficulty ≤ low is placed.
//   • `ownAnswered` — a step with an own answer: a non-test row of a `step-<mode>-…` session holding a non-`set` item.
//   • `quickPassed` — a `pquick` row whose question items (no `:mem` / `:timing`) number exactly its `total`, ≥ 2, all
//                     right at the first try: its time and its number of questions (the ✓ line names it).
//   • `pquickCount` — the distinct `pquick` sessions per step (never decreasing; the quick check's seed).

import { PLACEMENT_EVIDENCE } from '../engine/placement';
import { stepOf } from '../engine/sessionIds';
import type { LessonResult, Progress } from './progress';

/** One Ear skill's placed marks: steps of the skill at or below `low` (null = none); `at` = the row that last set them. */
export interface EarPlacedSkill {
  low: number | null;
  at: string;
}

export type StepRowFields = Pick<Progress, 'earPlaced' | 'ownAnswered' | 'quickPassed' | 'pquickCount'>;

/** A question item of a step row: not a placement set, not the sung-memory or rhythm-timing sub-item. */
export const isQuestionItem = (x: { id: string; set?: number }): boolean => x.set === undefined && !/:(mem|timing)$/.test(x.id);

/** §9.5: a placement row's marks per skill — only skills that place in it (setN ≥ follow, never `timing`), with `low`. */
function earPlacedOfRow(p: Progress, r: LessonResult): Progress['earPlaced'] | undefined {
  let out: Progress['earPlaced'] | undefined;
  for (const it of r.items ?? []) {
    if (it.set === undefined || it.skill === 'timing') continue;
    if ((it.setN ?? 0) < PLACEMENT_EVIDENCE.follow) continue; // derived, absent or skipped: the marks stay
    if (typeof it.low !== 'number') continue; // a row from before `low`: no marks
    const cur = (out ?? p.earPlaced)?.[it.skill];
    if (cur && cur.at > r.completedAt) continue; // an older row than the one that last set the skill: superseded
    const pass = it.correct === true;
    let next: EarPlacedSkill | null;
    if ((it.asked ?? 0) >= 2) next = { low: pass ? it.low : null, at: r.completedAt }; // the set becomes exactly this row's
    else if (pass) next = { low: Math.max(cur?.low ?? -Infinity, it.low), at: cur?.at ?? r.completedAt }; // one answer may only add
    else next = null;
    if (!next) continue;
    out = { ...(out ?? p.earPlaced ?? {}), [it.skill]: next };
  }
  return out;
}

/** The rebuilt step facts a row adds (an empty object when it adds none). */
export function stepRowFields(p: Progress, r: LessonResult, isTest: boolean): Partial<StepRowFields> {
  const out: Partial<StepRowFields> = {};
  if (r.lessonId === 'placement') {
    const ep = earPlacedOfRow(p, r);
    if (ep) out.earPlaced = ep;
  }
  const st = stepOf(r.sessionId);
  if (!st || isTest) return out;
  const items = r.items ?? [];
  if (items.some((x) => x.set === undefined) && !p.ownAnswered?.[st.stepId]) out.ownAnswered = { ...(p.ownAnswered ?? {}), [st.stepId]: r.completedAt };
  if (st.mode === 'pquick') {
    out.pquickCount = { ...(p.pquickCount ?? {}), [st.stepId]: (p.pquickCount?.[st.stepId] ?? 0) + 1 };
    const q = items.filter(isQuestionItem);
    const prev = p.quickPassed?.[st.stepId];
    if (q.length === r.total && q.length >= 2 && q.every((x) => x.correct) && (!prev || prev.at > r.completedAt)) out.quickPassed = { ...(p.quickPassed ?? {}), [st.stepId]: { at: r.completedAt, n: q.length } };
  }
  return out;
}
