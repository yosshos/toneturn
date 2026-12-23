// The tempo engine's first timed tempo of a drill and of a key-session item (start.ts has the model and the shares).
// It reads the shared achievement memory (drills/achievement.ts: one record per exercise in a key, every module writes
// it) and the comfort kinds of the key session (drills/stages.ts), and nothing else decides where an item starts.
// Pure.

import type { Drill, ItemState } from '../drills/types';
import { notesPerBeat } from '../drills/analyze';
import { drillInst, type TierInst } from '../drills/tierBounds';
import { achieved, slipped, type Achieved } from '../drills/achievement';
import { cleanAt, decayOf, reachedOf, workHistory } from '../drills/reached';
import { isDrumDrill, isGuitarDrill } from '../drills/events';
import { benchNps, FRESH_NPS, kindOrOwn, relatedCleanNps } from '../drills/stages';
import { BOUNDARY_DEFAULTS } from '../registry/owner';
import { levelOfDrill } from '../drills/plan';
import { subOf, type PianoSubId } from '../subAreas';
import { ARC_UNITS, arcMaterialOf, arcMove, arcTrough, snapUpMark, TROUGH_MAX_SHARE, type ArcMaterial } from './arc';
import { complexityOf } from './complexity';
import { isEchoCall } from '../drills/echoFree';
import { MIN_BPM, typicalUpNps } from './step';
import { carryKeys, EVIDENCE_MIN_NPS, frame, FRESH_MAX_SHARE, levelStartNps, notchUnder, SIMILAR_OVER, SIMILAR_SHARE, SLOW_START_BPM, START_LEVEL_OVER, START_LEVEL_SHARE } from './start';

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

// ───────────────────────────── similar items (priority 1, last in its order) ─────────────────────────────

/** The families whose items measure plain finger speed: one line in each hand, no chords to find. */
const LINE_FAMS = new Set(['scales', 'arpeggios', 'fingers']);
const LINE = new WeakMap<Drill, boolean>();
/** Is the drill such a line itself: a piano exercise from the page, one note at a time in each hand, the hands in one rhythm? */
export function lineWork(d: Drill): boolean {
  let ok = LINE.get(d);
  if (ok === undefined) {
    const g = d.goal;
    ok = !isGuitarDrill(d) && !isDrumDrill(d) && !d.untimed && !d.rubatoOnly && !d.listen && !d.sung && !d.write && !d.phrase && !d.switches?.length && d.freeAbove === undefined && !g.improv && !g.free && !g.freeComp && !g.vl && !g.ct && !g.rbr && !g.stage && d.spec.family !== 'k-read' && d.spec.kind !== 'reading' && d.spec.family !== 'control' && d.notes.length > 4;
    if (ok) {
      const at = (h: 'R' | 'L') => d.notes.filter((n) => n.hand === h).map((n) => Math.round(n.beat * 1e3));
      const R = at('R');
      const L = at('L');
      const one = (xs: number[]) => new Set(xs).size === xs.length;
      const both = R.length > 0 && L.length > 0;
      const l = new Set(L);
      ok = one(R) && one(L) && (!both || R.filter((x) => l.has(x)).length >= 0.8 * Math.max(R.length, L.length));
    }
    LINE.set(d, ok);
  }
  return ok;
}

/** The speed of plain finger work the learner has shown (notes a second in one hand): the second best of the reached tempos
 *  of the line families' items this drill's hands can lean on (hands together for either hand alone; a hand alone for that
 *  hand only) — two items, so one lucky record decides nothing. 0 = no such evidence. */
export function lineNps(items: Record<string, ItemState>, d: Drill, now?: number): number {
  if (!lineWork(d)) return 0;
  let a = 0;
  let b = 0;
  for (const [id, s] of Object.entries(items)) {
    const p = id.split(':');
    if (!s || id === d.itemId || !LINE_FAMS.has(p[0]) || id.includes(':x-') || /:(?:reg|rhy|split|col)-/.test(id)) continue;
    if (p[3] !== 'RL' && p[3] !== d.spec.hands) continue;
    const bpm = reachedOf(s, now);
    if (!(bpm > 0)) continue;
    // (the notes per beat in the id; eighths, the families' default, when it says nothing)
    const pb = /:pb(\d)(?::|$)/.exec(id);
    const v = (bpm * (pb ? Number(pb[1]) : 2)) / 60;
    if (v > a) (b = a), (a = v);
    else if (v > b) b = v;
  }
  return b;
}

/** Where a new exercise may open on the evidence of similar items (♩, 0 = none): SIMILAR_SHARE of that speed over the
 *  exercise's complexity, at least its written start when the evidence is well over it, never over FRESH_MAX_SHARE of the
 *  target. It only ever raises a start. */
export function similarStartBpm(items: Record<string, ItemState>, d: Drill, target = Infinity, now?: number): number {
  const e = lineNps(items, d, now);
  if (!(e > 0)) return 0;
  const npb = Math.max(0.25, notesPerBeat(d));
  const can = ((e / complexityOf(d, { newFingering: true }).score) * 60) / npb;
  const b = Math.max(SIMILAR_SHARE * can, can >= SIMILAR_OVER * d.startBpm ? d.startBpm : 0);
  return Math.round(Math.min(b, Math.max(FRESH_MAX_SHARE * target, Math.min(d.startBpm, target))));
}

/** A fresh item's first timed tempo (♩), for every module: the level formula (no level known: the written start over the
 *  density's comfortable floor), raised by similar items, and never under the written start, eased only by what the
 *  learner meets for the first time in it (the accidentals of its key, new thumb crossings: complexity.ts). Owner
 *  2026-12-22: a low level in the sub-area had replaced a written ♩50 with ♩30. */
export function freshStartBpm(items: Record<string, ItemState>, d: Drill, written: number, target = Infinity, now?: number, learner?: StartLearner): number {
  if (!hasLevel(learner)) return Math.max(written, comfortFloorBpm(d, target), similarStartBpm(items, d, target, now));
  const c = complexityOf(d, { newFingering: true });
  const least = Math.round(Math.min(target, written / Math.exp(c.acc + c.cross)));
  return Math.max(MIN_BPM, least, levelStartBpm(d, learner.level, target), similarStartBpm(items, d, target, now));
}

/** The evidence a start (and the warm-up under it) reads in this key (♩): the tempo reached on the item, else on the same
 *  exercise: the best of its forms, never the newest one, which had itself opened a notch under the one before it (5.1, 4.6,
 *  4.2, 3.8 notes a second down a list of clean minor scales; the same in a list run, which has no session start). */
export const hereBpm = (a: Achieved): number => a.ownLast || a.keyTop;

/** The item's own evidence is only a slow, unmissed take under its written start: a lower bound, not where the learner is. */
const underStart = (s: ItemState | undefined, d: Drill, reached: number): boolean => reached < d.startBpm - 0.5 && !s?.failsAt && !(s && s.fails > 0) && !(s && s.goalBpm > 0 && s.goalBpm < d.startBpm - 0.5);

// ───────────────────────────── drills (list runs, the family coach, today's plan, variations) ─────────────────────────────

/**
 * THE start tempo (♩, the drill's own note value) every drill module opens an exercise at, in the engine's order:
 *  1. evidence: a notch under the tempo reached on the item or the same exercise in this key (RETURN_SHARE); else under
 *     the best of the same exercise in other keys (CARRY_KEYS, never above the target; owner 2026-12-23: never under the
 *     written start unless misses took that key, or this item, lower); a goal lowered by misses stays;
 *  2. a fresh item: the level formula when the learner's level is known, else the item's catalogue start;
 *  3. never under the comfortable floor of its density (a goal lowered by misses excepted).
 * Owner 2026-12-22 (opened at 1.5 notes a second, clean, and opened there again): similar items (lineWork, similarStartBpm) raise a
 * fresh item's start, and that of an item known only by slow clean takes under its written start; such an item, clean last
 * time, opens a step above that take. Inside one session (`now` = its start: the last take is after it) an item left clean
 * opens where it left; a new session opens a notch under, as ever, and so does a return after a miss.
 */
export function startBpm(items: Record<string, ItemState>, d: Drill, target = Infinity, now?: number, learner?: StartLearner): number {
  const a = achieved(items, d, now);
  const here = hereBpm(a);
  const s = items[d.itemId];
  if (here > 0) {
    const work = workHistory(s);
    const last = work[work.length - 1];
    // (the warm-up just played on the item moves its `last`: the working take before it still tells how it was left)
    const cleanLast = !!last && (last.at === s!.last || s!.warmAt === s!.last) && !s!.failsAt && !(s!.fails > 0) && decayOf(((now ?? Date.now()) - Date.parse(last.at)) / 86_400_000) === 1;
    const inSession = cleanLast && now !== undefined && Date.parse(last.at) >= now;
    const back = Math.max(MIN_BPM, Math.round(notchUnder(here)), inSession ? Math.min(here, last.bpm) : 0);
    // (reached here at the written start or over it, no miss since: never opened under the written start)
    if (!underStart(s, d, here)) return s?.failsAt || (s && s.fails > 0) ? back : Math.max(back, Math.min(here, Math.round(d.startBpm), target));
    const npb = Math.max(0.25, notesPerBeat(d));
    const up = cleanLast ? Math.min(d.startBpm, Math.round((typicalUpNps((here * npb) / 60) * 60) / npb)) : 0;
    // (known only by clean takes slower than its written start, never missed there: it opens no lower than for a learner of the
    // same level who never played it; the item's own slow takes with no level known: one step up a session as before)
    const known = (hasLevel(learner) || !(a.ownLast > 0)) && decayOf(((now ?? Date.now()) - Date.parse(cleanAt(s) || a.keyAt)) / 86_400_000) === 1;
    return Math.max(back, up, known && !(a.ownLast > 0 ? slipped(s, d.startBpm) : a.keySlip) ? freshStartBpm(items, d, Math.round(d.startBpm), target, now, learner) : similarStartBpm(items, d, target, now));
  }
  if (a.otherTop > 0) {
    // (from the best of the other keys, once: never a carry of a carry; after clean takes never under the written start)
    const carried = Math.max(MIN_BPM, Math.round(carryKeys(a.otherTop, target)));
    const missed = slipped(s, d.startBpm) || !!(s && s.goalBpm > 0 && s.goalBpm < d.startBpm - 0.5);
    if (missed || a.otherSlip) return carried;
    return Math.max(carried, Math.round(Math.min(d.startBpm, target)), similarStartBpm(items, d, target, now));
  }
  const own = Math.max(MIN_BPM, Math.round(s && s.goalBpm > 0 ? s.goalBpm : d.startBpm));
  // a goal lowered by misses stays (the one step rule moved it)
  const fresh = !s || !(s.goalBpm > 0) || Math.abs(s.goalBpm - d.startBpm) < 0.5;
  if (!fresh) return own;
  const first = freshStartBpm(items, d, own, target, now, learner);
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
export function freshFloorNps(w: StartWhy, d: Drill, targetNps: number, npb: number, learner?: StartLearner, items: Record<string, ItemState> = {}, now?: number): StartWhy {
  if (w.src !== 'fresh') return w;
  const target = (targetNps * 60) / npb;
  if (hasLevel(learner)) {
    // (the brief's line: "Your level puts it at ♩N" — `known` is the level's start itself, never a zero)
    // (a stage's own target may lie at the item's written start: there is always a climb, FRESH_MAX_SHARE)
    const b = Math.min(freshStartBpm(items, d, Math.max(MIN_BPM, d.startBpm), target, now, learner), Math.max(levelStartBpm(d, learner.level, target), FRESH_MAX_SHARE * target));
    const nps = Math.min(targetNps, r2((b * npb) / 60));
    return { nps, known: nps, src: 'level' };
  }
  return { ...w, nps: Math.max(w.nps, Math.min(targetNps, r2((comfortFloorBpm(d, target) * npb) / 60))) };
}
/**
 * Owner 2026-12-22 (By key at levels 6–8 opened every new exercise at its written start, ♩40 for a Level 7 player): a rotating
 * rung's item with no evidence opens at the learner's level like every other new item (levelStartBpm), never under its
 * written start; a goal lowered by misses stays. `startNps`: the written start or the goal, nps.
 */
export function freshRunNps(st: ItemState | undefined, d: Drill, startNps: number, targetNps: number, learner?: StartLearner, items: Record<string, ItemState> = {}, now?: number): number {
  const fresh = !st || !(st.goalBpm > 0) || Math.abs(st.goalBpm - d.startBpm) < 0.5;
  if (!fresh || !hasLevel(learner)) return startNps;
  const npb = Math.max(0.25, notesPerBeat(d));
  const n = Math.max(startNps, r2((freshStartBpm(items, d, Math.max(MIN_BPM, d.startBpm), (targetNps * 60) / npb, now, learner) * npb) / 60));
  // (the stage's own target at or under the written start: opened under that target, there is always a climb)
  return startNps >= targetNps - 1e-6 ? Math.max(r2((levelStartBpm(d, learner.level, (targetNps * 60) / npb) * npb) / 60), r2(FRESH_MAX_SHARE * targetNps)) : n;
}
/** The key session's run stage (§3.2): a notch under the evidence, else the item's own start (freshRunNps); never above `cap`. */
export const runComfortNps = (last: number, own: number, cap: number): number => r2(Math.min(cap, last > 0 ? notchUnder(last) : own));
/** The item's own start in the key session: a notch under its own reached speed (0 = none). */
export const ownStartNps = (ownReached: number): number => (ownReached > 0 ? r2(notchUnder(ownReached)) : 0);
