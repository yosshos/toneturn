// F5 (owner 2026-12-12, docs/OWNER-SESSION-2026-12-12-MINUET.md §4): where a piece stands, for the level-progress display
// (the entry "what's next" and the exit line, rendered by their own blocks — this is their data only). Pure.
//   stage 'parts'   — parts still opening (new bars to come): `opened` of `parts` (written material; later passes and
//                     written-out copies open with their originals and are not counted)
//   stage 'tempo'   — every bar is in: the whole piece rises to the target; `cur` the whole run's tempo now (the best clean
//                     whole run of its latest session), `runsLeft` the clean runs at the target still needed (owner
//                     2026-12-13, the one-performance rule: one clean run of the whole piece at the target, so 1 until
//                     it is learned; coach.ts LEARN_RUNS / pieceDone)
//   stage 'learned' — learned (the review state): one clean whole run at or above the target
// `cond` is the remaining condition in one short phrase (lower case, no full stop: the display puts it in its sentence).
import { Bps, BPS_TUNED } from './bps';
import { fullRunsOf, LEARN_RUNS, type PlanState } from './coach';
import type { Piece } from './score';
import { sameSession } from '../measureSession';
import { tempoMark } from '../drills/isoLatin';

/** Clean whole-piece runs at the target needed to learn a piece (coach.ts LEARN_RUNS: one, owner 2026-12-13). */
export { LEARN_RUNS };

export interface PieceStageSummary {
  stage: 'parts' | 'tempo' | 'learned';
  /** Parts of new material open, of all of them (written bars). */
  opened: number;
  parts: number;
  /** The whole run's tempo now (♩): the best clean whole-piece run of the latest session that had one; null = none yet. */
  cur: number | null;
  target: number;
  /** Clean whole runs at the target still needed (0 once learned). */
  runsLeft: number;
  /** The remaining condition, e.g. "one clean run of the whole piece at ♩140". */
  cond: { en: string; he: string };
}

/** The best clean whole-piece run (any clean take of bars 0..last — a challenge or the learner's own tempo too: owner
 *  2026-12-13, In May) in the latest session. */
function wholeNow(s: PlanState, last: number): number | null {
  const L = s.log;
  let i = L.length - 1;
  while (i >= 0 && !(L[i].clean && L[i].from === 0 && L[i].to === last && L[i].tempo > 0)) i--;
  if (i < 0) return null;
  let best = L[i].tempo;
  for (let j = i - 1; j >= 0 && sameSession(L[j].at, L[j + 1].at); j--) if (L[j].clean && L[j].from === 0 && L[j].to === last) best = Math.max(best, L[j].tempo);
  return best;
}

export function pieceStageSummary(piece: Piece, s: PlanState): PieceStageSummary {
  const target = s.target;
  const last = Math.max(piece.bars.length - 1, ...s.chunks.filter((c) => c.kind === 'chunk' || c.kind === 'spot').map((c) => c.to));
  const st = s.bps;
  let opened = 0;
  let parts = 0;
  if (st) {
    const eng = Bps.of(st, BPS_TUNED);
    for (let i = 0; i < st.units.length; i++) {
      if (eng.isCopyUnit(i)) continue;
      parts++;
      if (i < st.opened) opened++;
    }
  } else {
    const base = s.chunks.filter((c) => s.order.includes(c.id));
    parts = base.length;
    opened = base.filter((c) => c.status !== 'locked').length;
  }
  const cur = wholeNow(s, last);
  const T = { en: `♩${target}`, he: tempoMark(target, 'he') };
  // (a stored plan with its clean whole run in, not yet promoted: coach.ts promoteLearned learns it on open)
  if (s.done || fullRunsOf(s).length >= LEARN_RUNS) return { stage: 'learned', opened: parts, parts, cur, target, runsLeft: 0, cond: { en: `learned: one clean run of the whole piece at ${T.en}`, he: `נלמדה: ריצה נקייה אחת של כל היצירה ב־${T.he}` } };
  const runsLeft = Math.max(0, LEARN_RUNS - fullRunsOf(s).length);
  if (opened < parts)
    return { stage: 'parts', opened, parts, cur, target, runsLeft, cond: { en: `new bars first: ${opened} of ${parts} parts in, then the whole piece to ${T.en}`, he: `קודם תיבות חדשות: ${opened} מתוך ${parts} חלקים, ואז כל היצירה עד ${T.he}` } };
  // owner 2026-12-13: the one-performance rule — what is left is always the one run
  const cond = { en: `one clean run of the whole piece at ${T.en}`, he: `ריצה נקייה אחת של כל היצירה ב־${T.he}` };
  return { stage: 'tempo', opened, parts, cur, target, runsLeft, cond };
}
