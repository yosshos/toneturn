// "Continue" (FIXES-FROM-PRACTICE-2026-12-02 item 14): the pieces begun on this device and not yet learned, the most
// recently practised first, each with how far it came — bars practised clean, the share of the piece, the stage.
// Shown first on the classical library and on My pieces. Pure.

import { barMastery, fullRunsOf, LEARN_RUNS, planProgress, writtenMap, type PlanState } from './coach';
import { stageOf, type FlowState, type StageId } from './stages';
import type { Piece } from './score';

export interface ContinueRow {
  id: string;
  title: string;
  /** Bars practised clean at some tempo / all bars. */
  bars: number;
  of: number;
  /** Share of the piece learned (planProgress, 0..1). */
  pct: number;
  stage: StageId | null;
  /** The last practice (ISO). */
  at: string;
  /** Days in a row on the piece while the run is alive (SPEC-SESSION-SUMMARY §9.2; set by the screen). */
  run?: number;
}

export interface ContinueSource {
  id: string;
  piece: Piece;
  plan: PlanState;
  flow?: FlowState;
  addedAt: string;
  libId?: string;
}

/** Started = a take was played or a stage was begun; learned pieces live in the review, not here (a stored plan with its
 *  one clean whole run at the target is learned too, before it is opened again: owner 2026-12-13, coach.ts LEARN_RUNS). */
export function continuePieces(ps: readonly ContinueSource[], titleOf: (sp: ContinueSource) => string = (sp) => sp.piece.title): ContinueRow[] {
  const lastAt = (sp: ContinueSource) => sp.plan.log[sp.plan.log.length - 1]?.at ?? sp.addedAt;
  return ps
    .filter((sp) => !sp.plan.done && fullRunsOf(sp.plan).length < LEARN_RUNS && (sp.plan.log.length > 0 || Object.keys(sp.flow?.chunks ?? {}).length > 0))
    .sort((a, b) => lastAt(b).localeCompare(lastAt(a)))
    .map((sp) => {
      const n = sp.piece.bars.length;
      const m = barMastery(sp.plan, n);
      // written bars (owner 2026-12-09): a played-out repeat is not more bars to learn
      const w = writtenMap(sp.plan, n);
      const own = m.filter((_, b) => w[b] === b);
      return { id: sp.id, title: titleOf(sp), bars: own.filter((x) => x > 0).length, of: own.length, pct: planProgress(sp.plan, n), stage: stageOf(sp.plan, sp.flow), at: lastAt(sp) };
    });
}
