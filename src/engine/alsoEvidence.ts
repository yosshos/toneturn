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
import type { Drill, ItemState, TakeMetrics } from './drills/types';
import { lhHitsRead } from './drills/lhParts';
import type { TakePart } from './subAreas';
import type { LhAccomp } from './improv/lhAccomp';
import { lhRungCredit, lhRungFor, PIANO_LH, type LhCompProfile, type LhLearner } from './improv/lhRung';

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

/** An item's clean comping entries of one part: the rung each served and that rung's tier. */
function rungEntries(log: ItemState['partLog'], profile: LhCompProfile, part: TakePart, fallback: number): { at: string; rung: string; tier: number }[] {
  const es: { at: string; rung: string; tier: number }[] = [];
  for (const e of log ?? []) {
    if (!e.rung || e[part] !== true) continue;
    const cr = lhRungCredit(profile, e.rung, fallback);
    if (cr && cr.part === part) es.push({ at: e.at, rung: e.rung, tier: cr.tier });
  }
  return es;
}
/** The sessions an item holds for a rung: its entries at that tier or higher (§4: higher counts down). */
const rungSessions = (es: readonly { at: string; tier: number }[], tier: number) => sessionsOf(es.filter((e) => e.tier >= tier));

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
      const es = rungEntries(it.partLog, profile, c.part, it.tier);
      for (const r of new Map(es.map((e) => [`${e.rung}:${e.tier}`, e])).values()) {
        const ss = rungSessions(es, r.tier);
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

// ───────────────────────────── what the screens say of it (B4) ─────────────────────────────

/** How many of EVIDENCE_SESSIONS a rung holds: the most any one item has (sessions are counted inside the item). */
export function lhRungSessions(logs: readonly ItemState['partLog'][], rung: string, profile: LhCompProfile = PIANO_LH, fallback = 0): number {
  const cr = lhRungCredit(profile, rung, fallback);
  if (!cr) return 0;
  return logs.reduce((most, log) => Math.max(most, Math.min(EVIDENCE_SESSIONS, rungSessions(rungEntries(log, profile, cr.part, fallback), cr.tier).length)), 0);
}

/** Where the learner stands on the comping ladder (the area row and its steps): the rung a take would serve now
 *  (lhRungFor) and every rung's sessions. */
export interface LhStanding {
  /** The index of the current rung in `rungs`. */
  now: number;
  rungs: { id: string; level: number; sub: string; sessions: number }[];
  of: number;
}
export function lhStanding(logs: readonly ItemState['partLog'][], learner: LhLearner, stageLevel: number, profile: LhCompProfile = PIANO_LH): LhStanding {
  const cur = lhRungFor({ level: stageLevel }, { kind: 'take' }, learner, profile).v;
  return {
    now: Math.max(0, profile.rungs.findIndex((r) => r.id === cur)),
    rungs: profile.rungs.map((r) => ({ id: r.id, level: r.level, sub: r.sub, sessions: lhRungSessions(logs, r.id, profile) })),
    of: EVIDENCE_SESSIONS,
  };
}

/** The result's one left-hand row: counted (sessions so far), or why not, measured against what was asked. */
export type LhResultCredit =
  | { state: 'counted'; sessions: number; of: number }
  /** A written left hand (its `of` chords): THE bar on its own notes (verdict/bar.ts, 95 %). */
  | { state: 'fit'; of: number }
  /** A free left hand under its accompaniment aim (lhAccomp). */
  | { state: 'acc'; acc: LhAccomp }
  /** A walking step asked for its line; voicings or nothing were played. */
  | { state: 'asked'; step: string }
  /** Clean, but the take was under the tempo that counts. */
  | { state: 'tempo'; bpm: number }
  | { state: 'mic' };
export interface LhTakeResult {
  credit: LhResultCredit | null;
  /** A written comping step: the chords played as it asks, of those written. */
  fit?: { ok: number; of: number };
}
/**
 * B4: what one stage take's left hand counted for. `wrote`: the take added its clean part to the item (ladder.ts
 * partLog); `log`: the item's partLog after the take; `others`: the other items' (a rung's sessions are the most any item
 * has); `countFrom`: the tempo that counts, absent for a take that never counts (a warm-up). Null: nothing to say.
 */
export function lhTakeResult(
  drill: Drill,
  m: Pick<TakeMetrics, 'parts' | 'lhAcc' | 'lhMismatch' | 'perNote' | 'errors' | 'lhErrors'>,
  o: { wrote: boolean; log: ItemState['partLog']; others: readonly ItemState['partLog'][]; countFrom?: number },
  profile: LhCompProfile = PIANO_LH,
): LhTakeResult | null {
  const g = drill.goal.stage;
  if (!g) return null;
  if (g.lh?.mic) return { credit: { state: 'mic' } };
  const hits = g.lh ? lhHitsRead(drill, m.perNote, m.lhErrors ?? m.errors) : null;
  const say = (credit: LhResultCredit | null): LhTakeResult | null => (credit || hits ? { credit, ...(hits ? { fit: hits } : {}) } : null);
  if (!m.parts) return say(null);
  const clean = (Object.keys(m.parts) as TakePart[]).filter((p) => m.parts![p]);
  if (clean.length) {
    if (!o.wrote) return say(o.countFrom ? { state: 'tempo', bpm: o.countFrom } : null);
    const rung = g.lh?.v;
    const sessions = rung
      ? lhRungSessions([o.log, ...o.others], rung, profile, g.level)
      : Math.min(EVIDENCE_SESSIONS, Math.max(...clean.map((p) => sessionsOf((o.log ?? []).filter((e) => !e.rung && e[p] === true)).length)));
    return say({ state: 'counted', sessions, of: EVIDENCE_SESSIONS });
  }
  if (g.lhFree && (m.lhMismatch || !m.lhAcc)) return say(g.lh ? { state: 'asked', step: g.lh.v } : null);
  if (m.lhAcc) return say({ state: 'acc', acc: m.lhAcc });
  const written = lhHitsRead(drill, m.perNote, m.lhErrors ?? m.errors);
  return say(written ? { state: 'fit', of: written.of } : null);
}
