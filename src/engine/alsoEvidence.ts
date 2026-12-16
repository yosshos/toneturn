// SPEC-SOLO-PIANO v0.6 §10.2 item 3 (owner 2026-12-16): the also-records of a step whose take credits a second sub-area by
// one LH component (STEP_ALSO / HOME_ALSO in subAreas.ts), as pass records in the same pass list the step's own passes are
// in (no new store, as EV §2). One record per step × sub-area × key, at the step's content tier: it stands once the
// component was clean at a counting tempo (ladder.ts partLog) in EVIDENCE_SESSIONS separate sessions (EV §0), dated at the
// take that completed it. A failed component writes no partLog entry, so it credits nothing. The record carries `also`:
// one source, never a sub-area level alone (EV E4: axisRank.ts tierTest needs a second source at the tier). Pure.
import type { AxisPass } from './axisRank';
import { EVIDENCE_SESSIONS } from './levelReq';
import { sessionsOf } from './measureSession';
import { alsoCreditsOf, alsoRecordId, STEP_SUB } from './subAreas';
import type { ItemState } from './drills/types';

/** One played item of a step, as the progress view resolves it (its level, content tier and key). */
export interface AlsoItem {
  levelId: string;
  tier: number;
  key: number;
  partLog: ItemState['partLog'];
}

/** The also pass records of the learner's items. */
export function alsoPasses(items: readonly AlsoItem[]): AxisPass[] {
  const best = new Map<string, AxisPass>();
  for (const it of items) {
    if (!it.partLog?.length) continue;
    const home = STEP_SUB[it.levelId];
    for (const c of alsoCreditsOf(it.levelId)) {
      if (c.sub === home) continue;
      const xs = it.partLog.filter((e) => e[c.part] === true);
      const ss = sessionsOf(xs);
      if (ss.length < EVIDENCE_SESSIONS) continue;
      const at = Date.parse(ss[EVIDENCE_SESSIONS - 1][0].at);
      const id = alsoRecordId(c.sub, it.levelId, it.tier);
      const k = `${id}|${it.key}`;
      const cur = best.get(k);
      if (Number.isFinite(at) && (!cur || at < cur.at)) best.set(k, { exerciseId: id, tier: it.tier, key: it.key, at, also: true });
    }
  }
  return [...best.values()].sort((a, b) => a.at - b.at || (a.exerciseId < b.exerciseId ? -1 : 1));
}
