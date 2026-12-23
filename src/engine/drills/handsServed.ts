// The hands a take really asks for (owner 2026-12-22: "Improvisation is the right hand's line"). An improvisation stage's
// item id keeps its old `RL`, so nothing on screen — the brief, the glyphs, the session's grid, the records — may read the
// spec's hands of a stage: this one reads what is served. Every other drill: its spec's hands. Pure.

import type { Drill, DrillSpec } from './types';

/**
 * THE switch of a stage's left hand (owner 2026-12-22, as he defined it on 2026-12-15): Improvisation is the right hand's
 * line over the band — a stage take has no left-hand part. The comping hand is a role of Solo piano: it is built for a
 * tune's role takes (`spec.tune`) and for a take that names its comping step (`spec.lhComp`: the Solo piano row's takes,
 * lhCompTake; and takes stored before this date, which replay as they were played). The stage table and the item ids
 * (their `RL` is history) stay as they are; what a take serves is read by handsServed below.
 */
export const servesLeftHand = (s: Pick<DrillSpec, 'tune' | 'lhComp'>): boolean => !!s.tune || !!s.lhComp;

type Served = Pick<Drill, 'spec' | 'notes' | 'goal'>;
export function handsServed(d: Served): 'R' | 'L' | 'RL' {
  const g = d.goal?.stage;
  if (!g) return d.spec.hands;
  // a rule that gives the line to the left hand, or to both
  const cards = (g.constraints ?? []).map((c) => c.card);
  if (cards.includes('lh-line')) return 'L';
  if (cards.some((c) => c === 'hands-8ve' || c === 'hands-6th' || c === 'hands-10th')) return 'RL';
  return g.lhFree || d.notes.some((n) => n.hand === 'L') ? 'RL' : 'R';
}
/** An improvisation take whose right hand is all the learner's own: no written note of it exists, so no screen and no record
 *  counts "n of m notes" (what is left, a written comping hand, is not what the take is judged on). A tune's Solo piano role
 *  is judged on its left-hand pattern too (analyze.ts rhOnlyVerdict): its notes are counted. */
export const lineOnly = (d: Served): boolean => !!d.goal.stage && !d.spec.tune?.lh && !d.notes.some((n) => n.hand === 'R');
