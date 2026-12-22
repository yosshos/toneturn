// The tempo engine's first timed tempo of a drill and of a key-session item (start.ts has the model and the shares).
// It reads the shared achievement memory (drills/achievement.ts: one record per exercise in a key, every module writes
// it) and the comfort kinds of the key session (drills/stages.ts), and nothing else decides where an item starts.
// Pure.

import type { Drill, ItemState } from '../drills/types';
import { notesPerBeat } from '../drills/analyze';
import { drillInst, type TierInst } from '../drills/tierBounds';
import { achieved, reachedBpm } from '../drills/achievement';
import { benchNps, FRESH_NPS, kindOrOwn, relatedCleanNps } from '../drills/stages';
import { BOUNDARY_DEFAULTS } from '../registry/owner';
import { levelOfDrill } from '../drills/plan';
import { subOf, type PianoSubId } from '../subAreas';
import { ARC_UNITS, arcMaterialOf, arcMove, arcTrough, snapUpMark, TROUGH_MAX_SHARE, type ArcMaterial } from './arc';
import { complexityOf } from './complexity';
import { isEchoCall } from '../drills/echoFree';
import { MIN_BPM } from './step';
import { carryKeys, EVIDENCE_MIN_NPS, frame, FRESH_MAX_SHARE, levelStartNps, notchUnder, SLOW_START_BPM, START_LEVEL_OVER, START_LEVEL_SHARE } from './start';

const r2 = (x: number) => Math.round(x * 100) / 100;

// ───────────────────────────── the density frame (priority 3) ─────────────────────────────

const FLOOR_MEMO = new WeakMap<Drill, Map<number, number>>();
/**
 * The comfortable floor of a drill (♩): the slow-branch tempo ARC_UNITS.comfort (0.5 unit) above the arc's trough b*,
 * measured by note density and the timed gap, not ♩ alone (a ♩40 start is slow on quarters and comfortable on 16ths),
 * capped at TROUGH_MAX_SHARE × the target (§2.3), snapped up to a metronome mark but never past the cap. Owner
 * 2026-12-18: starts that were too slow (thumb under at ♩48).
 */
export function comfortFloorBpm(d: Drill, targetBpm?: number): number {
  const cap = targetBpm && targetBpm > 0 && Number.isFinite(targetBpm) ? Math.round(TROUGH_MAX_SHARE * targetBpm) : 0;
  const memo = FLOOR_MEMO.get(d) ?? FLOOR_MEMO.set(d, new Map()).get(d)!;
  let b = memo.get(cap);
  if (b === undefined) {
    const x = arcMaterialOf(d);
    const M: ArcMaterial = { npb: x.npb, kappa: x.kappa, g: x.g, nu0: x.nu0 };
    const trough = arcTrough(M);
    const floor = arcMove(trough, ARC_UNITS.comfort, 'slow', M) ?? trough;
    b = cap > 0 ? Math.min(cap, snapUpMark(Math.min(floor, cap))) : snapUpMark(floor);
    memo.set(cap, b);
  }
  return b;
}

// ───────────────────────────── the level formula (priority 2) ─────────────────────────────

/** What the engine knows about the learner beyond the item memory: the level in the item's sub-area (progressView
 *  subLevel / the area row's level, 0–8), null or absent when unknown. */
export interface StartLearner {
  level?: number | null;
}
/** The learner's level for a drill from the per-sub-area working levels (coach.ts CoachBackground.subW, the piano
 *  sub-area gates): the level of the drill's step's sub-area; undefined when unknown (another instrument, no gates). */
export function learnerAt(subW: Partial<Record<PianoSubId, number>> | undefined, d: Drill): StartLearner | undefined {
  if (!subW) return undefined;
  const l = levelOfDrill(d);
  const sub = l ? subOf(l.id) : undefined;
  const v = sub ? subW[sub] : undefined;
  return typeof v === 'number' ? { level: v } : undefined;
}
const hasLevel = (L: StartLearner | undefined): L is { level: number } => typeof L?.level === 'number' && Number.isFinite(L.level) && L.level >= 0;

/** The level formula for a drill (♩): LEVEL_START_SHARE of the level's benchmark speed over the item's complexity on
 *  first contact, clamped by the density frame — never under the comfortable floor, never over what the level sustains
 *  on this material (the benchmark over the complexity) nor FRESH_MAX_SHARE of the target (there is always a climb). */
export function levelStartBpm(d: Drill, level: number, target = Infinity, inst: TierInst = drillInst(d)): number {
  const npb = Math.max(0.25, notesPerBeat(d));
  const C = complexityOf(d, { newFingering: true }).score;
  const bench = benchNps(level, inst);
  const toBpm = (nps: number) => (nps * 60) / npb;
  const b = frame(toBpm(levelStartNps(bench, C)), comfortFloorBpm(d, target), Math.min(FRESH_MAX_SHARE * target, toBpm(bench / C)));
  return Math.max(MIN_BPM, Math.round(b));
}

// ───────────────────────────── drills (list runs, the family coach, today's plan, variations) ─────────────────────────────

/**
 * THE start tempo (♩, the drill's own note value) every drill module opens an exercise at, in the engine's order:
 *  1. evidence: a notch under the tempo reached on the item or the same exercise in this key (RETURN_SHARE); else under
 *     the same exercise in another key (CARRY_KEYS, never above the target); a goal lowered by misses stays;
 *  2. a fresh item: the level formula when the learner's level is known, else the item's catalogue start;
 *  3. never under the comfortable floor of its density (a goal lowered by misses excepted).
 */
export function startBpm(items: Record<string, ItemState>, d: Drill, target = Infinity, now?: number, learner?: StartLearner): number {
  const a = achieved(items, d, now);
  const here = reachedBpm(a);
  if (here > 0) return Math.max(MIN_BPM, Math.round(notchUnder(here)));
  if (a.otherLast > 0) return Math.max(MIN_BPM, Math.round(carryKeys(a.otherLast, target)));
  const s = items[d.itemId];
  const own = Math.max(MIN_BPM, Math.round(s && s.goalBpm > 0 ? s.goalBpm : d.startBpm));
  // a goal lowered by misses stays (the one step rule moved it)
  const fresh = !s || !(s.goalBpm > 0) || Math.abs(s.goalBpm - d.startBpm) < 0.5;
  if (!fresh) return own;
  const first = hasLevel(learner) ? levelStartBpm(d, learner.level, target) : Math.max(own, comfortFloorBpm(d, target));
  // owner 2026-12-21: a by-ear echo's first timed take, after its free stage, is the engine's slow start — never the call's
  // own pace (♩72) straight away; it then climbs by the one step rule
  return isEchoCall(d) ? Math.min(first, SLOW_START_BPM) : first;
}

// ───────────────────────────── the key session (notes per second) ─────────────────────────────

/** Where a start tempo came from (the brief's "why", owner 2026-12-06): the item itself, the same hand on the kind, the
 *  other hand on the kind, the player's level, or nothing yet (fresh). `known`: the evidence (nps) it is a notch under. */
export interface StartWhy {
  nps: number;
  known: number;
  src: 'own' | 'kind' | 'hand' | 'level' | 'fresh';
  hand?: 'R' | 'L';
}
/**
 * The key session's comfort start (§3.2), in nps: the evidence a notch under (the item's own, else the kind in any key,
 * both hands: owner 2026-12-06, B major thirds), floored by the rung's level share (START_LEVEL_SHARE of its target, at
 * most START_LEVEL_OVER × the evidence); fresh: `fresh` (FRESH_NPS, or the scale's comfort this session), never above
 * the tier benchmark nor the target.
 */
export function comfortStart(items: Record<string, ItemState>, key: string, npb: number, tier: number, target = Infinity, fresh = FRESH_NPS, inst: TierInst = BOUNDARY_DEFAULTS.instrumentDefault, own = 0, /** `own` is the other hand's, on the same exercise in this key. */ ownHand?: 'R' | 'L', now?: number): StartWhy {
  const rel = relatedCleanNps(items, key, npb, now);
  const last = kindOrOwn(rel.nps, own);
  if (!(last > 0)) return { nps: r2(Math.min(fresh, benchNps(tier, inst), target)), known: 0, src: 'fresh' };
  const hand = own > 0 ? ownHand : rel.key !== key ? (rel.key.split(':')[2] as 'R' | 'L') : undefined;
  const src: StartWhy['src'] = hand ? 'hand' : own > 0 ? 'own' : 'kind';
  const level = Number.isFinite(target) ? Math.min(START_LEVEL_SHARE * target, START_LEVEL_OVER * last) : 0;
  const base = Math.max(EVIDENCE_MIN_NPS, notchUnder(last));
  const nps = r2(Math.min(target, Math.max(base, level)));
  return level > base + 1e-9 && nps > base + 1e-9 ? { nps, known: last, src: 'level' } : { nps, known: last, src, ...(hand && src === 'hand' ? { hand } : {}) };
}
/** A fresh key-session start (no evidence on the kind): the level formula when the learner's level is known and the
 *  session has no evidence of its own yet (`learner` absent otherwise), else the session's fresh comfort raised to the
 *  drill's comfortable floor; nps, never above the target. */
export function freshFloorNps(w: StartWhy, d: Drill, targetNps: number, npb: number, learner?: StartLearner): StartWhy {
  if (w.src !== 'fresh') return w;
  const target = (targetNps * 60) / npb;
  if (hasLevel(learner)) {
    // (the brief's line: "Your level puts it at ♩N" — `known` is the level's start itself, never a zero)
    const nps = Math.min(targetNps, r2((levelStartBpm(d, learner.level, target) * npb) / 60));
    return { nps, known: nps, src: 'level' };
  }
  return { ...w, nps: Math.max(w.nps, Math.min(targetNps, r2((comfortFloorBpm(d, target) * npb) / 60))) };
}
/**
 * Owner 2026-12-22 (By key at levels 6–8 opened every new exercise at its written start, ♩40 for a Level 7 player): a rotating
 * rung's item with no evidence opens at the learner's level like every other new item (levelStartBpm), never under its
 * written start; a goal lowered by misses stays. `startNps`: the written start or the goal, nps.
 */
export function freshRunNps(st: ItemState | undefined, d: Drill, startNps: number, targetNps: number, learner?: StartLearner): number {
  const fresh = !st || !(st.goalBpm > 0) || Math.abs(st.goalBpm - d.startBpm) < 0.5;
  if (!fresh || !hasLevel(learner)) return startNps;
  const npb = Math.max(0.25, notesPerBeat(d));
  return Math.max(startNps, r2((levelStartBpm(d, learner.level, (targetNps * 60) / npb) * npb) / 60));
}
/** The key session's run stage (§3.2): a notch under the evidence, else the item's own start (freshRunNps); never above `cap`. */
export const runComfortNps = (last: number, own: number, cap: number): number => r2(Math.min(cap, last > 0 ? notchUnder(last) : own));
/** The item's own start in the key session: a notch under its own reached speed (0 = none). */
export const ownStartNps = (ownReached: number): number => (ownReached > 0 ? r2(notchUnder(ownReached)) : 0);
