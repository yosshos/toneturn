// A teacher's "improvise under rules" assignment on the one take engine (owner 2026-12-21: Play-along is free play only;
// rules live in Drills › Improvisation). The assignment's challenge is served by a piano stage take when every rule of
// the challenge is the stage's own rule card or an extra rule (a constraint) open at that stage, over the assignment's
// chart: an improvisation level's chart (its chart take) or a standard (a stage played over the tune's whole form, as a
// tune's Improvise role). null when the stage engine cannot serve it (most challenges' rules are not stage cards yet:
// SPEC-IMPROV-FOLD Appendix A.2). Pure.

import { CHALLENGES, activeRules } from '../improvRules';
import { CONSTRAINTS, pickableRules, pickedRulesDrill, type ConId } from '../drills/variationAxes';
import { generate } from '../drills/generate';
import type { Drill } from '../drills/types';
import { IMPROV_LEVELS } from '../charts';
import { standardById } from '../standardsLib';
import { refHome } from '../stdKey';
import { practiceKey } from '../improvEvidence';
import { STAGES, stageRunsIn } from './stageLadder';
import { chartTakeSpec, stageSpecOf } from './stageGen';

export interface ChallengeTakeOpts {
  /** The learner has acquired this stage drill (varyAcquired on its plain item, as the take's rule picker asks). */
  acquired: (d: Drill) => boolean;
}

/** The rules of a challenge a drill serves: its own rule cards and the constraints open on it, by card. */
function serves(d: Drill, rules: readonly string[], o: ChallengeTakeOpts): ConId[] | null {
  const own = new Set(d.goal.improv?.cards ?? []);
  const open = new Set(pickableRules(d, { licks: true, acquired: o.acquired(d) }));
  const ids: ConId[] = [];
  for (const r of rules) {
    if (own.has(r)) continue;
    const c = CONSTRAINTS.find((x) => x.card === r && open.has(x.id));
    if (!c) return null;
    ids.push(c.id);
  }
  return ids;
}

/** The picked drill keeps every rule (a picked constraint that does not fit the others is dropped by pickedRulesDrill). */
function keepsAll(d: Drill, rules: readonly string[], ids: readonly ConId[]): boolean {
  const own = new Set(d.goal.improv?.cards ?? []);
  const kept = new Set((d.goal.stage?.constraints ?? []).map((c) => c.id));
  return ids.every((id) => kept.has(id)) && rules.every((r) => own.has(r) || CONSTRAINTS.some((c) => c.card === r && kept.has(c.id)));
}

/** The stage take of a rules assignment ("rules:<challenge>@<lv:N | std:id>"), or null when no stage serves it. */
export function challengeStageTake(ref: string, o: ChallengeTakeOpts): Drill | null {
  const m = /^rules:([\w-]+)@(lv|std):([\w-]+)$/.exec(ref);
  if (!m) return null;
  const ch = CHALLENGES.find((c) => c.id === m[1]);
  if (!ch) return null;
  const rules = activeRules(ch.rules) as string[];
  const candidates: Drill[] = [];
  if (m[2] === 'lv') {
    const L = IMPROV_LEVELS.find((x) => String(x.n) === m[3]);
    if (!L) return null;
    candidates.push(generate(chartTakeSpec(L.n, practiceKey(L.n, 0))));
  } else {
    const s = standardById(m[3]);
    if (!s) return null;
    const home = refHome(`std:${s.id}`);
    const minor = !!home.minor;
    // the stages a tune's Improvise role plays over a standard, lowest level first
    const order = STAGES.map((st, i) => ({ st, i })).filter(({ st }) => st.sub === 'lines' || st.sub === 'vocabulary').filter(({ st }) => stageRunsIn(st, minor) && st.level <= 8 && st.feel !== 'rotate').sort((a, b) => a.st.level - b.st.level || a.i - b.i);
    for (const { i } of order) candidates.push(generate({ ...stageSpecOf(i, minor), key: home.key, ...(minor ? { minor: true } : {}), tune: { std: s.id } }));
  }
  for (const d of candidates) {
    const ids = serves(d, rules, o);
    if (!ids) continue;
    const x = ids.length ? pickedRulesDrill(d, ids, { licks: true, acquired: o.acquired(d) }) : d;
    if (keepsAll(x, rules, ids)) return x;
  }
  return null;
}
