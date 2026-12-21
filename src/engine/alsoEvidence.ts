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
import { lhRungCredit, PIANO_LH, type LhCompProfile } from './improv/lhRung';

/** SPEC-LH-COMP-AXIS §4 (red team H1): the step part of an LH-comping record's id (`also:<sub>:lhcomp-<rung>:<tier>`). */
export const LHCOMP_STEP = 'lhcomp-';
/** The one source every LH-comping record of a sub-area shares (axisRank AxisPass.srcKey). */
export const lhCompSource = (sub: string): string => `also:${sub}:lhcomp`;

/** One played item of a step, as the progress view resolves it (its level, content tier and key). */
export interface AlsoItem {
  levelId: string;
  tier: number;
  key: number;
  partLog: ItemState['partLog'];
}

/** One record into the best map: the earliest moment per (id, key). */
function put(best: Map<string, AxisPass>, p: AxisPass): void {
  const k = `${p.exerciseId}|${p.key}`;
  const cur = best.get(k);
  if (Number.isFinite(p.at) && (!cur || p.at < cur.at)) best.set(k, p);
}

/**
 * The also pass records of the learner's items.
 *
 * SPEC-LH-COMP-AXIS §4 (B2, red team H1): a partLog entry that carries a comping `rung` (an improvisation stage take's left
 * hand) credits the rung's record `also:<sub>:lhcomp-<rung>:<tier>` instead of the step's, at the rung's tier
 * (lhRungCredit; only the rung's own part). The sessions are counted per (part, rung) inside the item, as every also-record
 * counts them (EVIDENCE_SESSIONS); a clean entry at a higher rung of the same part counts toward each lower rung the item
 * served (a learner moving between the frontier and the at-level rung is not starved). Every stage and key of a rung
 * writes the same id, and every LH-comping record of a sub-area carries one `srcKey`: one source in the tier test, so
 * comping never ranks a sub-area alone and never stands beside another comping record. Entries without `rung` (legacy,
 * written before B2, and every other step) keep the per-step record.
 */
export function alsoPasses(items: readonly AlsoItem[], /** The comping instrument's rungs (§5 seam). */ profile: LhCompProfile = PIANO_LH): AxisPass[] {
  const best = new Map<string, AxisPass>();
  for (const it of items) {
    if (!it.partLog?.length) continue;
    const home = STEP_SUB[it.levelId];
    for (const c of alsoCreditsOf(it.levelId)) {
      if (c.sub === home) continue;
      // the comping rungs this item served, each entry with its rung's tier
      const es: { at: string; rung: string; tier: number }[] = [];
      for (const e of it.partLog) {
        if (!e.rung || e[c.part] !== true) continue;
        const cr = lhRungCredit(profile, e.rung, it.tier);
        if (cr && cr.part === c.part) es.push({ at: e.at, rung: e.rung, tier: cr.tier });
      }
      for (const r of new Map(es.map((e) => [`${e.rung}:${e.tier}`, e])).values()) {
        const ss = sessionsOf(es.filter((e) => e.tier >= r.tier));
        if (ss.length < EVIDENCE_SESSIONS) continue;
        put(best, { exerciseId: alsoRecordId(c.sub, `${LHCOMP_STEP}${r.rung}`, r.tier), tier: r.tier, key: it.key, at: Date.parse(ss[EVIDENCE_SESSIONS - 1][0].at), also: true, srcKey: lhCompSource(c.sub) });
      }
      const ss = sessionsOf(it.partLog.filter((e) => !e.rung && e[c.part] === true));
      if (ss.length < EVIDENCE_SESSIONS) continue;
      put(best, { exerciseId: alsoRecordId(c.sub, it.levelId, it.tier), tier: it.tier, key: it.key, at: Date.parse(ss[EVIDENCE_SESSIONS - 1][0].at), also: true });
    }
  }
  return [...best.values()].sort((a, b) => a.at - b.at || (a.exerciseId < b.exerciseId ? -1 : 1));
}
