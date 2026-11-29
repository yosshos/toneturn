// SPEC-DIAGNOSTIC-FEEDBACK R6 / §5.5: side-take credit. A fast-path void whose take re-grades clean against exactly one
// catalogue sibling writes one `sideLog` entry on that sibling, in the sibling's own units. It is the only writer of
// `sideLog`: never `cleanBpm`, `passLog`, anchors or planner clocks, never XP. Pure.

import { notesPerBeat } from '../drills/analyze';
import { wholeBpm } from '../drills/ladder';
import type { Drill, ItemState } from '../drills/types';

/** The side log's cap (drillMerge PASS_CAP). */
export const SIDE_CAP = 60;

/** R6(a): the take's tempo in the sibling's own units: wholeBpm(clickBpm · per / notesPerBeat(sibling)). */
export function creditBpm(clickBpm: number, per: number, sibling: Drill, target = 0): number {
  return wholeBpm((clickBpm * per) / Math.max(1e-6, notesPerBeat(sibling)), target);
}

/** R6(b): the sibling's state with one clean side entry appended (capped, newest kept). */
export function withSideEntry(st: ItemState, e: { at: string; bpm: number }): ItemState {
  const log = [...(st.sideLog ?? []), { at: e.at, bpm: e.bpm, v: 'clean' as const }];
  return { ...st, sideLog: log.length > SIDE_CAP ? log.slice(log.length - SIDE_CAP) : log };
}

/** Why a credit is not written (or 'ok'). The order follows §5.5 "Credit now". */
export type CreditWhy = 'ok' | 'graded' | 'not-clean' | 'slower' | 'blocked' | 'no-state' | 'ambiguous' | 'prev-register' | 'mic' | 'cap';

/**
 * §5.5 "Credit now" / R6(i): every never-credit rule. `blocked` = the level test, a checkpoint, a probe, a challenge, the
 * closing review (or any untimed / stage take, which never reaches here).
 */
export function creditCheck(o: {
  cls: 'void' | 'graded';
  regrade: 'clean' | 'almost' | 'not';
  slower: boolean;
  blocked: boolean;
  hasState: boolean;
  ambiguous: boolean;
  prevRegister: boolean;
  micOk: boolean;
  capLeft: boolean;
}): CreditWhy {
  if (o.cls !== 'void') return 'graded';
  if (o.regrade !== 'clean') return 'not-clean';
  if (o.blocked) return 'blocked';
  if (o.slower) return 'slower';
  if (!o.micOk) return 'mic';
  if (!o.hasState) return 'no-state';
  if (o.ambiguous) return 'ambiguous';
  if (o.prevRegister) return 'prev-register';
  if (!o.capLeft) return 'cap';
  return 'ok';
}
