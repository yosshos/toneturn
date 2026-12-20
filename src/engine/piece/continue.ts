// "My pieces" and "Continue" (FIXES-FROM-PRACTICE-2026-12-02 item 14; owner 2026-12-18, 2026-12-20): the pieces begun on
// this device — those under way first, then the learned ones, each in the one status order (library/browse.ts: newest practice first) — with
// how far each came: bars practised clean, the share of the piece, the stage. Shown first on Repertoire, the classical
// library and My pieces. Pure.

import { barMastery, planProgress, promoteLearned, writtenMap, type PlanState } from './coach';
import { stageOf, type FlowState, type StageId } from './stages';
import { compareStanding, type PieceStanding } from '../library/standing';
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

/** A "My pieces" row: a Continue row, learned or under way. A learned piece carries its mark (`full`: every ornament too). */
export interface MyPieceRow extends ContinueRow {
  learned: boolean;
  full?: boolean;
  /** A standard (the tunes store): no share to show and no x (owner 2026-12-20: shown without a percentage). */
  std?: boolean;
}

export interface ContinueSource {
  id: string;
  piece: Piece;
  plan: PlanState;
  flow?: FlowState;
  addedAt: string;
  libId?: string;
  /** Owner 2026-12-20: taken off "In progress" (the ×) at this time (ISO); the progress is kept, and the piece is back
   *  once it is practised after it. */
  hiddenAt?: string;
}

/** The plan as it is once the one-performance rule has read its log (owner 2026-12-15: ONE test of "learned", shared with
 *  the open screen — coach.ts promoteLearned): a stored plan with a clean whole run at the target and no `full` mark
 *  (logged before the rule) is learned now, before the piece is opened again. A library file still on the converter's
 *  default ♩60 is left alone — its real target is set when it is opened (libraryTarget). Same plan object when nothing moves. */
export function learnedNow<P extends { plan: PlanState; libId?: string }>(sp: P): PlanState {
  if (sp.plan.done || (sp.libId && sp.plan.target === 60)) return sp.plan;
  const pr = promoteLearned(sp.plan);
  return pr.state.done ? pr.state : sp.plan;
}

/** Started = a take was played or a stage was begun (a piece only opened, with nothing played, is not). */
const started = (sp: ContinueSource): boolean => sp.plan.log.length > 0 || Object.keys(sp.flow?.chunks ?? {}).length > 0;
const lastAtOf = (sp: ContinueSource): string => sp.plan.log[sp.plan.log.length - 1]?.at ?? sp.addedAt;

/** Where a stored piece stands (the one status order, library/browse.ts): learned — a stored plan with its one clean whole
 *  run at the target is learned too, before it is opened again (owner 2026-12-13, coach.ts LEARN_RUNS) — in progress with a
 *  take or a stage, else the rest (opened, nothing played). `at` = its last practice. */
export function standingOf(sp: ContinueSource): PieceStanding {
  if (learnedNow(sp).done) return { status: 'learned', at: lastAtOf(sp) };
  return started(sp) ? { status: 'progress', at: lastAtOf(sp) } : { status: 'rest', at: null };
}

/** Owner 2026-12-20: a piece under way taken off "In progress" and not practised since (a learned piece is never hidden). */
export const hiddenNow = (sp: ContinueSource, st: PieceStanding = standingOf(sp)): boolean => st.status === 'progress' && !!sp.hiddenAt && sp.hiddenAt >= (st.at ?? '');

/** The one order of "My pieces" (owner 2026-12-20): under way first, then learned, each group by the one status order
 *  (compareStanding: the newest practice first); the rest (opened, nothing played) is not in it. Pieces and standards. */
export function myListOrder<T>(xs: readonly T[], standing: (x: T) => PieceStanding): T[] {
  const ranked = xs.map((x) => ({ x, st: standing(x) })).filter((r) => r.st.status !== 'rest').sort((a, b) => compareStanding(a.st, b.st));
  return [...ranked.filter((r) => r.st.status === 'progress'), ...ranked.filter((r) => r.st.status === 'learned')].map((r) => r.x);
}

/** The standards for the Jazz tab's "My pieces" (owner 2026-12-20: the jazz Repertoire is standards only): a standard
 *  with a count (tunesPasses' evidence) is learned, one with takes and no count is under way; `at` = its last take. */
export function myStandards(states: readonly { tuneId: string; counts: readonly unknown[] }[], takes: readonly { tuneId: string; at: number }[], idOf: (id: string) => string, titleOf: (tuneId: string) => string | undefined): MyPieceRow[] {
  const last = new Map<string, number>();
  for (const t of takes) {
    const id = idOf(t.tuneId);
    last.set(id, Math.max(last.get(id) ?? 0, t.at));
  }
  const rows = states.flatMap((s) => {
    const title = titleOf(s.tuneId);
    const at = last.get(s.tuneId);
    return title && at ? [{ s, title, st: { status: s.counts.length ? 'learned' : 'progress', at: new Date(at).toISOString() } as PieceStanding }] : [];
  });
  return myListOrder(rows, (r) => r.st).map(({ s, title, st }) => ({ id: `std:${s.tuneId}`, title, bars: 0, of: 0, pct: 0, stage: null, at: st.at!, learned: st.status === 'learned', std: true }));
}

/** The pieces for "My pieces" (owner 2026-12-20, docs/mock-repertoire-etudes.html frame `mine`): the pieces under way
 *  first, then the learned ones, each group the newest practice first (the one status order, compareStanding, inside each
 *  group); a piece only opened is not in it, nor one taken off "In progress" until it is practised again. */
export function myPieces(ps: readonly ContinueSource[], titleOf: (sp: ContinueSource) => string = (sp) => sp.piece.title): MyPieceRow[] {
  const ranked = myListOrder(
    ps.map((sp) => ({ sp, st: standingOf(sp) })).filter((x) => !hiddenNow(x.sp, x.st)),
    (x) => x.st,
  );
  return ranked
    .map(({ sp, st }) => {
      const pl = learnedNow(sp);
      const n = sp.piece.bars.length;
      const m = barMastery(pl, n);
      // written bars (owner 2026-12-09): a played-out repeat is not more bars to learn
      const w = writtenMap(pl, n);
      const own = m.filter((_, b) => w[b] === b);
      const learned = st.status === 'learned';
      return { id: sp.id, title: titleOf(sp), bars: own.filter((x) => x > 0).length, of: own.length, pct: learned ? 1 : planProgress(pl, n), stage: stageOf(pl, sp.flow), at: st.at ?? sp.addedAt, learned, ...(learned && pl.full ? { full: true } : {}) };
    });
}

/** The pieces under way only: "My pieces" without the learned ones. */
export function continuePieces(ps: readonly ContinueSource[], titleOf: (sp: ContinueSource) => string = (sp) => sp.piece.title): ContinueRow[] {
  return myPieces(ps, titleOf).filter((r) => !r.learned);
}
