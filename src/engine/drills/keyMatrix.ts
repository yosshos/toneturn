// The key × exercise matrix (docs/SPEC-DAILY-WORKOUT.md §1–§5, owner 2026-11-22): every rung of the key ladder open at
// the player's tier, in every key — the full set, not a session's pick. A cell is closed when every item in it was
// played clean at its target in that key (the rule used everywhere). Each cell has an estimate of its minutes, so the
// app can say how long a key (or an exercise through the 12 keys) takes, fill today's window with the next cells of the
// player's view, and project when everything open is done. Pure.

import type { FamilyDef, LevelDef } from './generate';
import type { ItemState } from './types';
import { itemTargetBpm, specDrills, specWarmSteps } from './plan';
import { isEarCallRung, openKeyRungs, rungClassSteps, rungIdOf, rungReady, type KeySelector, type KeyMode, type LadderInst, type LadderRung, type PrereqMemo } from './keyIndex';
import { coolingDown } from './itemStatus';
import { earStepOpen } from '../practice/freshSlot';
import { itemStatusIn } from '../practice/passUnion';
import { PASS_SHARE } from './ladder';
import { reachedOf } from './reached';
import { checkBack } from './returns';
import { fsrsDue, fsrsInit, fsrsReview } from '../fsrs';
import type { Lick } from '../licks';
import type { StyleId } from '../styles';
import type { CourseTracks, TrackRank } from '../trackRecord';
import { stepInTracks } from '../tracks';
import { BOUNDARY_DEFAULTS } from '../registry/owner';
import { localDayOf } from '../localDay';
import { belowPlaced, gateOf, gatesSig, type SubGates } from '../practice/subGate';
import { plannedKeys } from '../practice/plannedKeys';
import { STEP_SUB, type SubId } from '../subAreas';
import { hasEdgesInto } from '../offer/graph';
import { stamping } from '../offer/gate';

export type MatrixGroup = 'major' | 'minor';
export type MatrixView = 'weak' | 'key' | 'exercise';

export interface MatrixCell {
  root: number;
  group: MatrixGroup;
  /** The rung's source level id (scales-3, k-sharm-7, k-keylick-5 …): the same exercise across keys. */
  rung: string;
  block: LadderRung['block'] | 'W';
  /** A later rung of the row (phase 7): the Aeolian of a major key (from its 6th degree), melodic minor, a mode. */
  mode?: KeyMode;
  /** Teaching order inside the key (the warm-up is −1). */
  i: number;
  level: LevelDef;
  /**
   * `cool`: every open item of the cell rests after a plateau (BUILD-PLAN §0.2) — skipped by the views and the projection.
   * `due` (closed cells): when the cell is due for review (FSRS over the days it was passed at its target, §4).
   * `check` (open cells, owner 2026-12-22): an item of the cell is at its target, owes checks and is back for one (returns.ts).
   */
  need: { s: 0 | 1 | 2; share: number; last: string; cool?: boolean; due?: string; check?: true };
  /** Estimated minutes to work the cell now (to its target or the player's limit). */
  minutes: number;
  /** Block H: the cell's style and its rank in the learner's track record (trackRecord.trackRank). */
  style?: StyleId;
  tier?: TrackRank;
  /** The key is outside the set the learner's level plans this step in (practice/plannedKeys.ts): the cell stays on the key page (the
   *  player may choose any key), the plan, the workout and the key of the week never choose it. */
  outKey?: true;
}

/** Harmonic minor rows open at T2 (SPEC-DAILY-WORKOUT §1); melodic minor rows come later. */
export const MINOR_FROM_TIER = 2;
/** Seconds between takes (listening to the verdict, the coach's line, getting ready). */
const GAP_S = 10;
/**
 * Takes an item is expected to need: never played (rubato, the climb, the limit), played below target, closed (a check).
 * The cell's first new item climbs in full; the next ones share its motion and start near its tempo (the coach carries
 * the tempo over), so they need about half.
 */
const TAKES = { new: 8, newNext: 4, below: 5, closed: 1.5 };
/** The climb runs from the start tempo toward the target: takes average about this much above the start. */
const CLIMB_MEAN = 1.1;

/**
 * Minutes a cell needs now: for each of its items, the take length (beats at the tempo it would be played at) plus the
 * gap, times the takes it is expected to need. A played item's tempo is its best clean one; a new one starts at its own.
 */
export function cellMinutes(level: LevelDef, items: Record<string, ItemState>, now?: number): number {
  return minutesOf(cellDrills(level), items, undefined, now);
}

/** A cell's items, each with its target tempo (computed once: generating and finding targets is the slow part). */
interface CellDrill {
  itemId: string;
  beats: number;
  startBpm: number;
  target: number;
  /** The spec (option) of the level it comes from. */
  spec: number;
}
/** One spec's part of a cell's drills (its items through the keys, each with its target tempo). */
const cellSpecDrills = (level: LevelDef, k: number): CellDrill[] => specDrills(level, k, 'fifths-up').map((d) => ({ itemId: d.itemId, beats: d.beats, startBpm: d.startBpm, target: itemTargetBpm(d), spec: k }));
const cellDrills = (level: LevelDef): CellDrill[] => level.specs.flatMap((_, k) => cellSpecDrills(level, k));

/**
 * SPEC-DAILY-WORKOUT §2: after play, the estimate moves toward the player's own measured time (a moving average): a
 * played item's take length blends the model's with its measured active time per take, the measured part weighing more
 * with every take (at most MEASURED_MAX).
 */
export const MEASURED_MAX = 0.8;
export const measuredWeight = (takes: number): number => Math.min(MEASURED_MAX, takes / (takes + 4));
export function takeSeconds(beats: number, bpm: number, st?: Pick<ItemState, 'takes' | 'activeMs'>): number {
  const model = (beats * 60) / bpm;
  if (!st || !st.takes || !st.activeMs) return model;
  const w = measuredWeight(st.takes);
  return (1 - w) * model + w * (st.activeMs / 1000 / st.takes);
}

function minutesOf(ds: CellDrill[], items: Record<string, ItemState>, sts?: (ItemState | undefined)[], now?: number): number {
  let s = 0;
  let firstNew = true;
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const st = sts ? sts[i] : items[d.itemId];
    const target = d.target;
    const played = !!st && st.takes > 0;
    // the tempo the cell will be played at: the reached tempo (reached.ts), never a stale best
    const reached = played ? reachedOf(st, now) : 0;
    const bpm = Math.max(30, reached ? reached : (d.startBpm || 60) * CLIMB_MEAN);
    const takeS = takeSeconds(d.beats, bpm, played ? st : undefined) + GAP_S;
    let takes: number;
    if (!played) {
      takes = firstNew ? TAKES.new : TAKES.newNext;
      firstNew = false;
    } else takes = st.cleanBpm >= target ? TAKES.closed : TAKES.below;
    s += takeS * takes;
  }
  return s / 60;
}

/**
 * Every open cell of the matrix: 12 major keys (and harmonic minor from T2), every rung open at the tier — on the piano,
 * the guitar or the bass (phase 7: each its own ladder, all 12 keys). The later rungs stay in their rows: the Aeolian of
 * each major key (from its 6th degree, T1+), the modes from the root (T4+), melodic minor in the minor rows (T4+).
 * B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): the piano's cells open by the key session's own sub-area gate (keyIndex
 * openKeyRungs / pianoRungGate: content level ≤ gate + 1, empty levels skipped), one rule for the matrix and the session.
 */
type CellShape = Omit<MatrixCell, 'need' | 'minutes'> & { drills: CellDrill[]; /** The ladder rung (not the warm-up): its prerequisites are checked per player. */ src?: LadderRung; /** Below its sub-area's placement (keyIndex BuiltRung `below`): a cell only where the learner played it. */ below?: true; /** A step of a track the learner did not pick: a cell only once it is closed. */ other?: true };
/**
 * Owner 2026-12-22 (piano audit #6): a rung the learner's tracks do not hold (tracks.ts stepInTracks, the one step rule the
 * key pages and By topic use) is no cell — the daily workout, the focus sheet and the key's time all read the matrix. A
 * Harris view of a shared step (rung tag `harris`) reads the Harris scales' own tag. Both tracks, or no record: every rung.
 */
const otherTrack = (r: LadderRung, tracks?: CourseTracks): boolean => !stepInTracks(r.tag === 'harris' ? 'harris-1' : r.id, tracks?.tracks);
/** The matrix's structure per tier / track record / groups: it does not depend on the player's items, so it is built once. */
const shapeCache = new Map<string, CellShape[]>();

type ShapeOpts = { jazz?: boolean; groups?: MatrixGroup[]; licks?: Lick[]; instrument?: LadderInst; /** SPEC-WORKOUT-SUBAREA §8: the course's track record (absent: a course without a track table). */ tracks?: CourseTracks; /** B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): the piano's gate per sub-area (absent: every sub-area at the tier). */ gates?: SubGates };
/** The ladder openKeyRungs reads when none is given (review 1, N1: one shape for "none" and its default). */
const LADDER_DEFAULT: LadderInst = BOUNDARY_DEFAULTS.instrumentDefault;
const shapeKey = (fams: FamilyDef[], tier: number, opts: ShapeOpts): string => {
  const groups = opts.groups ?? (tier >= MINOR_FROM_TIER ? ['major', 'minor'] : ['major']);
  // block G (phase 4): the pool's licks are part of the shape (an own lick's notes too: an edit rebuilds it)
  const licks = (opts.licks ?? []).map((l) => `${l.id}:${l.notes.length}:${l.notes.reduce((a, n) => a + n[0] * 7 + n[1] * 3, 0)}`).join(',');
  const rec = opts.tracks ? `${opts.tracks.tracks.join('+')}/${opts.tracks.electives.join('+')}` : '';
  return `${opts.instrument ?? LADDER_DEFAULT}|${fams.map((f) => f.id).join(',')}|${tier}|${opts.jazz ? 1 : 0}|${groups.join(',')}|${licks}|${rec}|${gatesSig(opts.gates)}`;
};
/**
 * The shape's build as small steps (drills perf, cold open): a row's tonality classes one option a step, then per key
 * (its rungs read between steps: cheap once the classes are in) each cell's specs generated a step each, then the cell;
 * the last step keeps the shape. Run to the end at once by matrixShape, or between frames (matrixShapeSteps). The steps
 * must run in the order they come, each once (a cell's step joins the parts its spec steps read just before it); the
 * generator itself reads nothing a step makes, so the steps may be listed first and run after.
 */
/** Is a cell's key outside the set its step is planned in at the learner's level? Never without the piano's gates. */
function outOfKeySet(rung: string, block: MatrixCell['block'], group: MatrixGroup, root: number, tier: number, opts: ShapeOpts): boolean {
  if (!opts.gates) return false;
  if (block === 'G') {
    const lick = opts.licks?.find((l) => `lick-${l.id}` === rung);
    return !plannedKeys(rung, group === 'minor', gateOf(opts.gates, 'vocabulary', tier), { sub: 'vocabulary', tier: lick?.level ?? 1 })?.includes(root);
  }
  const id = rung.slice(rung.indexOf(':') + 1);
  const sub = STEP_SUB[id] as SubId | undefined;
  const ks = sub ? plannedKeys(id, group === 'minor', gateOf(opts.gates, sub, tier)) : null;
  return !!ks && !ks.includes(root);
}
function* shapeBuild(fams: FamilyDef[], tier: number, opts: ShapeOpts, key: string): Generator<() => void> {
  const groups = opts.groups ?? (tier >= MINOR_FROM_TIER ? ['major', 'minor'] : ['major']);
  const out: CellShape[] = [];
  for (const group of groups) {
    // the row's tonality classes first, one option a step (the first openKeyRungs would class them all at once)
    yield* rungClassSteps(fams, group, opts.instrument);
    for (let root = 0; root < 12; root++) {
      const { warm, built } = openKeyRungs(fams, root, group, tier, opts);
      // each spec's part of the cell (its drills generated, their target tempos) in a step of its own first (a cell can
      // hold several heavy items); the cell's step then joins the parts in spec order — cellDrills(level)
      let parts: CellDrill[][] = [];
      const specSteps = (level: LevelDef) => [() => void (parts = []), ...level.specs.flatMap((_, k) => [...specWarmSteps(level, k, 'fifths-up'), () => void (parts[k] = cellSpecDrills(level, k))])];
      const cell = (level: LevelDef, rung: string, block: MatrixCell['block'], i: number, mode?: KeyMode): CellShape => ({ root, group, rung, block, i, level, ...(mode ? { mode } : {}), ...(outOfKeySet(rung, block, group, root, tier, opts) ? { outKey: true as const } : {}), drills: parts.flat() });
      if (warm) {
        // (the session's warm-up scale is an easy one on purpose; as a cell of its own the placement floor holds for it too)
        const wid = warm.id.replace(`key-${root}-`, '');
        const below = belowPlaced(wid, opts.gates?.floors);
        yield* specSteps(warm);
        yield () => void out.push({ ...cell(warm, wid, 'W', -1), ...(below ? { below: true as const } : {}) });
      }
      // SPEC-SCALE-SWITCHING §6.1 (P2): block K (the key linked to its neighbours) is served by the key session's rotation
      // only; it joins the matrix (and the daily workout's Technique segment) with SPEC-DAILY-ALLOCATION's key-session phase
      // SPEC-PRACTICE-BY-SUBAREA §10 B3a: the sub-area rungs outside the area ladders (subRungs.ts) are the key session's only
      for (const b of built.filter((x) => !x.warm && x.rung.block !== 'K' && !x.rung.keyOnly)) {
        yield* specSteps(b.lvl);
        yield () => void out.push({ ...cell(b.lvl, rungIdOf(b.rung), b.rung.block, b.i, b.rung.mode), src: b.rung, ...(b.below ? { below: true as const } : {}), ...(otherTrack(b.rung, opts.tracks) ? { other: true as const } : {}), ...(b.rung.style ? { style: b.rung.style } : {}), ...(b.rung.tier ? { tier: b.rung.tier } : {}) });
      }
    }
  }
  yield () => {
    // PM v12.9 §15.8 C12: room for every tier × row × focus a session meets (32), so warm calls never rebuild
    if (shapeCache.size >= 32) shapeCache.clear();
    shapeCache.set(key, out);
  };
}
function matrixShape(fams: FamilyDef[], tier: number, opts: ShapeOpts): CellShape[] {
  const key = shapeKey(fams, tier, opts);
  const hit = shapeCache.get(key);
  if (hit) return hit;
  for (const step of shapeBuild(fams, tier, opts, key)) step();
  return shapeCache.get(key)!;
}
/** The matrix's shape (cells without the player's items; built at once when missing) — the tests compare it with the old build. */
export const matrixShapeOf = (fams: FamilyDef[], tier: number, opts: ShapeOpts): readonly CellShape[] => matrixShape(fams, tier, opts);
/** Is the matrix's shape for these options built (keyMatrix then only reads the player's items)? */
export const matrixShapeReady = (fams: FamilyDef[], tier: number, opts: ShapeOpts): boolean => shapeCache.has(shapeKey(fams, tier, opts));
/** The shape's build as steps to run between frames (ui/idleWork.ts); none when it is built. */
export function matrixShapeSteps(fams: FamilyDef[], tier: number, opts: ShapeOpts): Iterable<() => void> {
  const key = shapeKey(fams, tier, opts);
  return shapeCache.has(key) ? [] : shapeBuild(fams, tier, opts, key);
}

/** A cell's item states, in its drills' order. */
const statesOf = (ds: CellDrill[], items: Record<string, ItemState>): (ItemState | undefined)[] => ds.map((d) => items[d.itemId]);

/** How much a cell needs work (as rungNeed), from its precomputed items. */
function needOf(ds: CellDrill[], items: Record<string, ItemState>, day: string, sts: (ItemState | undefined)[] = statesOf(ds, items), now = Date.now()): MatrixCell['need'] {
  // one pass (drills perf 2026-12-04; every cell of the matrix asks it on each build, each item looked up once): the
  // lowest share of target, the earliest last take of the played items
  let played = false;
  let share = Infinity;
  let last = '';
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const st = sts[i];
    share = Math.min(share, (st?.cleanBpm ?? 0) / Math.max(1, d.target));
    if (st && st.takes > 0) {
      const l = st.last ?? '';
      if (!played || l < last) last = l;
      played = true;
    }
  }
  if (!played) return { s: 0, share: 0, last: '' };
  // closed = every item closed by the one rule (BUILD-PLAN D1: 3 clean takes at ≥ 95 % of target on 2 days)
  const isOpen = ds.map((d) => itemStatusIn(items, d.itemId, d.startBpm, d.target) !== 'closed');
  const open = sts.filter((_st, i) => isOpen[i]);
  // the plateau (BUILD-PLAN §0.2): every open item rests after the coach's limit rule
  const cool = open.length > 0 && open.every((st) => coolingDown(st, day));
  const check = open.length > 0 && ds.some((d, i) => isOpen[i] && checkBack(items, d.itemId, d.target, now, true));
  return { s: open.length ? 1 : 2, share, last, ...(cool ? { cool } : {}), ...(check ? { check: true as const } : {}), ...(open.length ? {} : { due: cellDue(ds, items, last) }) };
}

/**
 * SPEC-DAILY-WORKOUT §4 (maintenance at growing intervals): a closed cell's review date from the existing FSRS. Each day
 * the cell's items were passed at their target is a review graded "good" — the first one starts the card — so the
 * interval grows with every day it held; the next review is due when recall is predicted to fall to 90 %. A cell with
 * no pass log (older takes) starts from its last play.
 */
export function cellDue(ds: { itemId: string; target: number }[], items: Record<string, ItemState>, last: string): string {
  const days = new Set<string>();
  for (const d of ds) for (const p of items[d.itemId]?.passLog ?? []) if (p.bpm >= PASS_SHARE * d.target - 1e-9) days.add(localDayOf(p.at));
  const sorted = [...days].sort();
  if (!sorted.length) return fsrsDue(fsrsInit(3, localDayOf(last || '2000-01-01')));
  let c = fsrsInit(3, sorted[0]);
  for (const day of sorted.slice(1)) c = fsrsReview(c, 3, day);
  return fsrsDue(c);
}

/** The local day ('YYYY-MM-DD'). */
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** perf (keyMatrix warm, B3's larger matrix): does a rung's cell need the offer gate at all (rungReady's own fast "no
 *  edge" path: no explicit edge into it and not a block-K link item)? Pure data, kept per rung. */
const GATED = new WeakMap<LadderRung, boolean>();
const needsGate = (r: LadderRung): boolean => {
  let v = GATED.get(r);
  if (v === undefined) GATED.set(r, (v = r.block === 'K' || hasEdgesInto(`tech:${r.id}`)));
  return v;
};

/** perf (keyMatrix warm): the shape's cells per item id (built once per shape), so a build looks up only the cells
 *  holding one of the player's items; every other cell has no state (never played: need 0, its minutes fixed). */
const CELLS_BY_ITEM = new WeakMap<readonly CellShape[], Map<string, number[]>>();
function touchedCells(shape: readonly CellShape[], items: Record<string, ItemState>): Set<number> {
  let ix = CELLS_BY_ITEM.get(shape);
  if (!ix) {
    ix = new Map();
    shape.forEach((c, i) => {
      for (const d of c.drills) {
        const xs = ix!.get(d.itemId);
        if (!xs) ix!.set(d.itemId, [i]);
        else if (xs[xs.length - 1] !== i) xs.push(i);
      }
    });
    CELLS_BY_ITEM.set(shape, ix);
  }
  const out = new Set<number>();
  for (const id in items) for (const i of ix.get(id) ?? []) out.add(i);
  return out;
}
const unplayed = (): MatrixCell['need'] => ({ s: 0, share: 0, last: '' });
/** An unplayed cell's minutes (its full drills), kept per shape cell. */
const FRESH_MINUTES = new WeakMap<CellShape, number>();

export function keyMatrix(fams: FamilyDef[], tier: number, items: Record<string, ItemState>, opts: { jazz?: boolean; groups?: MatrixGroup[]; /** The local day for the cooldowns (default today). */ day?: string; /** The player's lick pool (vocab.lickPool): block G, language in the key. */ licks?: Lick[]; /** The instrument's ladder (phase 7: guitar and bass; default the piano). */ instrument?: LadderInst; /** SPEC-WORKOUT-SUBAREA §8: the course's track record — block H's ranks. */ tracks?: CourseTracks; /** PM §15.4: the registered selector the verdicts are stamped under (default key.matrix). */ selector?: KeySelector; /** B3: the piano's gate per sub-area (the same gate as the key session, keyIndex openKeyRungs). */ gates?: SubGates } = {}): MatrixCell[] {
  const day = opts.day ?? today();
  // the idle decay of a played item's tempo is read at the caller's day (noon UTC, as the plan reads it), never the wall clock
  const now = opts.day ? Date.parse(`${opts.day}T12:00:00Z`) : undefined;
  const inst = opts.instrument ?? 'piano';
  const memo: PrereqMemo = new Map();
  const shape = matrixShape(fams, tier, opts);
  const touched = touchedCells(shape, items);
  const stamps = stamping({});
  return shape.flatMap((cell, idx) => {
    const { drills: ds0, src, below, other, ...c0 } = cell;
    const played = touched.has(idx);
    if (other && !played) return [];
    // the key session's prerequisites (keyIndex rungReady): a cadence rung waits for the step before it in the harmony
    // flow (plain ii–V–I first), Harris / HS options for their scales — not offered until then
    let c = c0;
    let drills = ds0;
    // round 17: a due review of a cell the learner has closed is served whatever its edges (proven) — the prerequisites
    // keep holding back only cells that aren't closed (new ones and practice still in progress)
    // owner 2026-12-20: the piano's by-ear call opens by the fresh slot's own rule (freshSlot earStepOpen: the melody-by-ear
    // level + 1 and its prerequisites), never by the content tier alone — a learner at the first echoes met an enclosure call
    if (src && isEarCallRung(src) && !earStepOpen(src.id, c0.root, c0.group === 'minor', items, opts.gates, tier)) return [];
    const sts0 = played ? statesOf(ds0, items) : new Array<undefined>(ds0.length);
    const need0 = src ? (played ? needOf(ds0, items, day, sts0, now) : unplayed()) : null;
    // C21: a cell closed on its full drills is never removed by the edges — due, it is an E4 (i) review; not due, it
    // stays a listed, non-offered cell (closed cells sort last and fill no minutes), so the summary counts it every day
    const closed = !!need0 && need0.s === 2;
    // a closed cell of a track the learner did not pick stays listed (nothing earned disappears), never due for review
    if (other) return closed ? [{ ...c0, need: { s: 2 as const, share: need0!.share, last: need0!.last }, minutes: minutesOf(ds0, items, sts0, now) }] : [];
    // owner 2026-12-22: an untouched rung wholly below its sub-area's placement is no cell (openKeyRungs, the one floor)
    if (below && (need0 ?? (played ? needOf(ds0, items, day, sts0, now) : unplayed())).s === 0) return [];
    // (the due-closed call only writes the verdict stamp: skipped when no learner stamps)
    if (src && closed && stamps && !!need0!.due && need0!.due <= day) rungReady(fams, c0.root, c0.group, inst, { rung: src, lvl: c0.level }, items, memo, 'key.matrix', 'due-closed');
    if (src && !closed && (stamps || needsGate(src))) {
      const lvl = rungReady(fams, c0.root, c0.group, inst, { rung: src, lvl: c0.level }, items, memo, opts.selector ?? 'key.matrix');
      if (!lvl) return [];
      if (lvl !== c0.level) {
        const keep = new Set(lvl.specs.map((sp) => c0.level.specs.indexOf(sp)));
        c = { ...c0, level: lvl };
        drills = ds0.filter((d) => keep.has(d.spec)).map((d) => ({ ...d, spec: lvl.specs.indexOf(c0.level.specs[d.spec]) }));
      }
    }
    if (!played) {
      // never played: need 0; the full cell's minutes are fixed (kept), a narrowed one's are counted
      let minutes = drills === ds0 ? FRESH_MINUTES.get(cell) : undefined;
      if (minutes === undefined) {
        minutes = minutesOf(drills, items, new Array<undefined>(drills.length));
        if (drills === ds0) FRESH_MINUTES.set(cell, minutes);
      }
      return [{ ...c, need: need0 ?? unplayed(), minutes }];
    }
    const sts = drills === ds0 ? sts0 : statesOf(drills, items);
    return [{ ...c, need: need0 && drills === ds0 ? need0 : needOf(drills, items, day, sts, now), minutes: minutesOf(drills, items, sts, now) }];
  });
}

/** A cell's identity across days and builds: group, key and rung. */
export const cellKey = (c: Pick<MatrixCell, 'group' | 'root' | 'rung'>): string => `${c.group}:${c.root}:${c.rung}`;

/** The item ids of a cell (every spec of its level in its key). */
export const cellItemIds = (c: Pick<MatrixCell, 'level'>): string[] => [...new Set(cellDrills(c.level).map((d) => d.itemId))];

/** A cell's material: its item ids, sorted ('' = none). Kept per level (a level's drills are generated once). */
const MATERIAL = new WeakMap<LevelDef, string>();
const cellMaterial = (c: Pick<MatrixCell, 'level'>): string => {
  let m = MATERIAL.get(c.level);
  if (m === undefined) MATERIAL.set(c.level, (m = cellItemIds(c).sort().join('|')));
  return m;
};
/**
 * One exercise in one key is one cell of a plan (2026-12-25, the repeats simulation): an exercise with no minor form of its own
 * stands in the matrix as its major cell and its minor cell with the very same items, a keyless one in every key, a relative
 * major's mode as its minor's row. A plan that took two of them put one exercise in a block twice, and the block's rotation
 * swapped it with itself. The cells that share their material with another cell, each with that material ('' items are never
 * shared): a plan takes the first of them it picks and never a second (dailyAllocation.ts pickCells, the daily workout's
 * blocks and their reserve; todayPlan.ts todayTechPlan, today's drills). Every cell stays in the matrix: the key pages show
 * the exercise in each key it belongs to.
 */
export function sharedMaterial(cells: readonly Pick<MatrixCell, 'level' | 'group' | 'root' | 'rung'>[]): Map<string, string> {
  const n = new Map<string, number>();
  for (const c of cells) {
    const m = cellMaterial(c);
    if (m) n.set(m, (n.get(m) ?? 0) + 1);
  }
  const out = new Map<string, string>();
  for (const c of cells) {
    const m = cellMaterial(c);
    if ((n.get(m) ?? 0) > 1) out.set(cellKey(c), m);
  }
  return out;
}

const needCmp = (a: MatrixCell, b: MatrixCell): number => a.need.s - b.need.s || a.need.share - b.need.share || a.need.last.localeCompare(b.need.last);

/**
 * The cells in the player's view (SPEC-DAILY-WORKOUT §3), closed cells last:
 * - weak: by need everywhere (never played → lowest share of target → longest since), then key order, then teaching order;
 * - key: one key deep — the weakest key first (its mean share), each key's cells in teaching order;
 * - exercise: one exercise through the keys, interleaved — three keys of an exercise, then the next exercise, and so on.
 */
export function matrixOrder(cells: MatrixCell[], view: MatrixView, keyOrder: number[] = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]): MatrixCell[] {
  // cells resting after a plateau are left out (BUILD-PLAN §0.2); a by-key visit (the key page) still reaches them
  const open = cells.filter((c) => c.need.s < 2 && !c.need.cool);
  const closed = cells.filter((c) => c.need.s === 2);
  const kpos = (c: MatrixCell) => (c.group === 'minor' ? 12 : 0) + keyOrder.indexOf(c.root);
  if (view === 'weak') return [...open.sort((a, b) => needCmp(a, b) || kpos(a) - kpos(b) || a.i - b.i), ...closed];
  if (view === 'key') {
    const rows = new Map<string, MatrixCell[]>();
    for (const c of open) rows.set(`${c.group}-${c.root}`, [...(rows.get(`${c.group}-${c.root}`) ?? []), c]);
    const mean = (cs: MatrixCell[]) => cs.reduce((n, c) => n + c.need.share, 0) / cs.length;
    const keys = [...rows.values()].sort((a, b) => mean(a) - mean(b) || kpos(a[0]) - kpos(b[0]));
    return [...keys.flatMap((cs) => cs.sort((a, b) => a.i - b.i)), ...closed];
  }
  // by exercise, interleaved: rungs in teaching order, keys in chunks of three
  const rungs = [...new Map(open.map((c) => [`${c.group}:${c.rung}`, c])).values()].sort((a, b) => (a.group === b.group ? 0 : a.group === 'major' ? -1 : 1) || a.i - b.i).map((c) => `${c.group}:${c.rung}`);
  const byRung = new Map(rungs.map((r) => [r, open.filter((c) => `${c.group}:${c.rung}` === r).sort((a, b) => kpos(a) - kpos(b))]));
  const out: MatrixCell[] = [];
  for (let chunk = 0; chunk < 4; chunk++) for (const r of rungs) out.push(...(byRung.get(r) ?? []).slice(chunk * 3, chunk * 3 + 3));
  return [...out, ...closed];
}

/** Today's technique block: the next cells of the view until the minutes run out (at least one cell). */
export function fillMinutes(ordered: MatrixCell[], minutes: number): MatrixCell[] {
  const out: MatrixCell[] = [];
  let m = 0;
  for (const c of ordered) {
    if (c.need.s === 2) break;
    if (c.need.cool) continue;
    if (out.length && m + c.minutes > minutes) break;
    out.push(c);
    m += c.minutes;
  }
  return out;
}

export interface MatrixSummary {
  cells: number;
  closed: number;
  /** Minutes of work left in the open cells. */
  minutesLeft: number;
  /** `minutes`: the time left in the key's open cells, the same figure as `minutesLeft` and `byRung` (closed and resting cells add none), so the keys add up to the whole. */
  byKey: { root: number; group: MatrixGroup; cells: number; closed: number; minutes: number }[];
  byRung: { rung: string; group: MatrixGroup; title: { en: string; he: string }; cells: number; closed: number; minutes: number }[];
}

export function matrixSummary(all: MatrixCell[]): MatrixSummary {
  const cells = all.filter((c) => c.tier !== 'exposure');
  // the projection ignores cells resting after a plateau (BUILD-PLAN §0.2: so it converges)
  const left = (cs: MatrixCell[]) => cs.filter((c) => c.need.s < 2 && !c.need.cool).reduce((n, c) => n + c.minutes, 0);
  const byKey = new Map<string, MatrixCell[]>();
  const byRung = new Map<string, MatrixCell[]>();
  for (const c of cells) {
    byKey.set(`${c.group}-${c.root}`, [...(byKey.get(`${c.group}-${c.root}`) ?? []), c]);
    byRung.set(`${c.group}:${c.rung}`, [...(byRung.get(`${c.group}:${c.rung}`) ?? []), c]);
  }
  return {
    cells: cells.length,
    closed: cells.filter((c) => c.need.s === 2).length,
    minutesLeft: left(cells),
    byKey: [...byKey.values()].map((cs) => ({ root: cs[0].root, group: cs[0].group, cells: cs.length, closed: cs.filter((c) => c.need.s === 2).length, minutes: left(cs) })),
    byRung: [...byRung.values()].map((cs) => ({ rung: cs[0].rung, group: cs[0].group, title: cs[0].level.title, cells: cs.length, closed: cs.filter((c) => c.need.s === 2).length, minutes: left(cs) })),
  };
}
