// The learner's unconfirmed steps (docs/SPEC-LEVEL-TEST-ADAPTIVE.md §6.6) read from the record: the placed steps are the
// levels below each family's placed / tested start (the same set the hollow "Placed" marks read, ladderFacts
// testedLevelIds); the steps the level test played clean are its `placedlv` days; practice's clean takes at the target are
// the items' pass logs (or a clean tempo at the target). Edges = the one graph's hard prerequisites (offer/graph.ts
// PREREQ_EDGES), features = SPEC-HARMONY-ORDER's teaching map and the generated NEEDS. Memoised on its inputs.
//
// The Ear course has none (§6.6 "Courses": a skill's rating spans its difficulty); voice levels keep their own ladder.

import type { DrillSettings, FamilyId, ItemState } from '../drills/types';
import type { FamilyDef, LevelDef } from '../drills/generate';
import { families, levelKeys } from '../drills/plan';
import { itemIdOf } from '../drills/generate';
import { testedLevelIds, techDifficulty } from '../ladderFacts';
import { contentTier } from '../contentTier';
import { PREREQ_EDGES } from '../offer/graph';
import { TEACHER_OF } from '../harmonyOrder';
import { NEEDS } from '../needs.gen';
import { micBlindFamily } from '../testUnits';
import { unconfirmedSteps, type ConfirmEdge, type UnconfirmedResult } from './unconfirmed';

type Inst = Parameters<typeof families>[0];

/** A level's item ids in every key (the raw specs: a generator that rewrites an id makes the step count as unplayed,
 *  the safe side). */
function itemIdsOfLevel(l: LevelDef, order: DrillSettings['keyOrder']): string[] {
  const out: string[] = [];
  for (const key of levelKeys(l, order)) for (const s of l.specs) out.push(itemIdOf({ ...s, key } as Parameters<typeof itemIdOf>[0]));
  return out;
}

/** An item played clean at its target: a pass-log entry (clean at or above the goal), or a clean tempo at its target. */
export function cleanAtTarget(st: ItemState | undefined): boolean {
  if (!st || st.takes <= 0) return false;
  if ((st.passLog?.length ?? 0) > 0) return true;
  return !!st.targetBpm && st.cleanBpm >= st.targetBpm - 1e-9;
}

let EDGES: ConfirmEdge[] | null = null;
/** The hard single-step prerequisite edges between catalogue steps (soft, conditional and option edges left out). */
export function confirmEdges(): ConfirmEdge[] {
  if (EDGES) return EDGES;
  const out: ConfirmEdge[] = [];
  for (const e of PREREQ_EDGES) {
    if (e.strength === 'soft' || e.when || e.appliesTo || e.to.endsWith('*') || !e.to.startsWith('tech:')) continue;
    const from = e.from.filter((f) => f.node.startsWith('tech:') && !f.node.endsWith('*')).map((f) => f.node.slice(5));
    if (from.length !== e.from.length || !from.length) continue;
    out.push({ to: e.to.slice(5), from });
  }
  return (EDGES = out);
}

const usesOf = (step: string): readonly string[] => (NEEDS[step] ?? []).filter((n) => n.strength !== 'soft').map((n) => n.feature);

let MEMO: { key: unknown[]; v: UnconfirmedResult } | null = null;
/** The catalogue's levels with their item ids, per instrument and key order (static: built once). */
const LEVEL_IDS = new Map<string, { f: FamilyDef; rows: { l: LevelDef; lv: number; ids: string[] }[] }[]>();
function levelIdsOf(inst: Inst, order: DrillSettings['keyOrder']): { f: FamilyDef; rows: { l: LevelDef; lv: number; ids: string[] }[] }[] {
  const k = `${inst}|${order ?? ''}`;
  let v = LEVEL_IDS.get(k);
  if (!v) LEVEL_IDS.set(k, (v = families(inst).map((f) => ({ f, rows: f.levels.map((l) => ({ l, lv: contentTier(l.id) ?? Math.max(0, l.level - 1), ids: itemIdsOfLevel(l, order) })) }))));
  return v;
}

/**
 * The instrument's placed steps' states (§6.6). `starts`: the families' placed / tested starts (drillStartOf);
 * `testClean`: the level ids the level test played clean (`placedlv` days, `tech:` prefix allowed).
 */
export function unconfirmedOf(o: { inst: Inst; starts: Partial<Record<string, number>> | undefined; items: Record<string, ItemState>; order: DrillSettings['keyOrder']; testClean?: Iterable<string>; /** The learner plays into a microphone: mic-blind steps are not offered. */ mic?: boolean }): UnconfirmedResult {
  const testClean = [...(o.testClean ?? [])].map((x) => x.replace(/^tech:/, '')).sort();
  const key = [o.inst, o.starts, o.items, o.order, testClean.join('|'), !!o.mic];
  if (MEMO && MEMO.key.length === key.length && MEMO.key.every((x, i) => x === key[i])) return MEMO.v;
  const placed = new Map<string, number>();
  const levelOfId = new Map<string, number>();
  const played = new Set<string>();
  const clean = new Set<string>(testClean);
  const familyOf = new Map<string, string>();
  for (const { f, rows } of levelIdsOf(o.inst, o.order)) {
    const start = o.starts?.[f.id as FamilyId];
    const below = testedLevelIds(f.levels, start, techDifficulty);
    for (const { l, lv, ids } of rows) {
      levelOfId.set(l.id, lv);
      familyOf.set(l.id, f.id);
      if (ids.some((id) => (o.items[id]?.takes ?? 0) > 0)) played.add(l.id);
      if (ids.some((id) => cleanAtTarget(o.items[id]))) clean.add(l.id);
      if (below.has(l.id)) placed.set(l.id, lv);
    }
  }
  const v = unconfirmedSteps({ placed, levelOf: (s) => levelOfId.get(s) ?? null, clean, played, edges: confirmEdges(), teacherOf: TEACHER_OF, usesOf, ...(o.mic ? { blind: (s: string) => micBlindFamily(familyOf.get(s) ?? '') } : {}) });
  MEMO = { key, v };
  return v;
}
