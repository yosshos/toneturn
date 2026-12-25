// THE next step (owner 2026-12-22, piano audit #7): one answer to "what do I do next", for every place that says it — the
// level card, the skill map's line and its course bar, "What's next", the week per track, Today. Every one of them reads
// `nextSteps`; none derives its own (tests/unifyGuard.test.ts `nextStep`). It reads the learner's tracks (one entry per
// track, the main one first: trackLevels.ts) and the WORKING level of each area (workingLevel.ts: practice or the level
// test's placement, the higher), so a learner placed at 6 is sent toward 7, never back to the first steps. Pure.
//
//   • The next level of a track = its working level + 1 (a held track: the level it is ready for; a learner placed at the
//     top, whose practice is not there yet: the top itself).
//   • The areas that bring it (SPEC-MULTI-TRACK §2.3, PM §2.3): the shared areas below it, then the areas closest to it
//     until a majority is there. `doNext` = the one with the least left; `step` = what in it: the sub-area, how much is
//     left and the drill step a tap opens (its content is of that level, in the learner's own track).
//   • Without a placement the areas are ranked by the level reached, as before (tests/nextStep.test.ts).

import { coursePlacedLevel, isShownArea } from './progressModel';
import { testedRow } from './progressView';
import type { AreaRow } from './progressView';
import { barGaps, courseOfRow, requiredSubs, subTarget } from './practice/levelBar';
import { keyGaps, type GapTarget, type KeyGap } from './practice/keyGaps';
import { SUB_AREA, type SubId } from './subAreas';
import type { TrackId } from './styles';
import { sharedAreas, type TrackLevel, type TrackLevelsView } from './trackLevels';
import { hasTracks } from './tracks';
import { areaWorking, isPlacedLevel } from './workingLevel';

/** What is left in an area for its next level. */
export interface LeftWork {
  /** The sub-area it is in (null: the area as a whole). */
  sub: SubId | null;
  /** How many keys / exercises / pieces are left (null: not counted yet, the area was only placed there). */
  n: number | null;
  unit: 'keys' | 'exercises' | 'pieces' | 'round';
  /** The keys by name, when they are what is left. */
  gap: KeyGap | null;
  /** The drill step a tap opens (null: the area has none to open, e.g. a piece to choose). */
  target: GapTarget | null;
}
export interface HeldBy {
  sub: SubId;
  area: string;
  left: number;
}
export interface TrackNext {
  track: TrackId;
  /** The next level of the track (held: the uncapped level). */
  to: number;
  now: number | null;
  /** The level the test placed the track at, when it is above `now`. */
  placed?: number;
  held: HeldBy | null;
  /** The one Do next row: an area of `need` (held: the capping S area). */
  doNext: AreaRow | null;
  /** What to do in it. */
  step: LeftWork | null;
  /** The areas that get the player to `to`, closest first. */
  need: AreaRow[];
  /** "Or, in place of one of them": other areas one step away. */
  also: string[];
  /** Areas already at `to`. */
  have: string[];
  /** Every listed area is required (the head reads "these N areas"). */
  all: boolean;
}

/** A held track: the S sub-area that holds it, its area and the keys it still misses at the track's next level. */
export function heldOf(t: TrackLevel): HeldBy | null {
  if (!t.heldBy || t.uncapped === null || t.level === null || t.uncapped <= t.level) return null;
  const area = SUB_AREA[t.heldBy]?.area;
  if (!area) return null;
  const row = t.areas.find((r) => r.area === area);
  return { sub: t.heldBy, area, left: row?.keys?.left.subs.find((s) => s.sub === t.heldBy)?.left.length ?? 0 };
}

const gapIn = (row: AreaRow, sub: SubId): KeyGap | null => {
  const gs = keyGaps([row]).filter((g) => g.sub === sub);
  return gs.find((g) => g.target) ?? gs[0] ?? null;
};

/** What is left in an area for the level `to`: the first sub-area with keys left, else the exercises, else its round. An
 *  area the level test placed reads its bar toward `to` (its own bar still counts from the level it reached). */
export function leftOf(row: AreaRow, to?: number): LeftWork | null {
  if (to !== undefined && isPlacedLevel(row.level, row.placed)) {
    const g = row.levelBar?.next === to ? barGaps(row.levelBar)[0] : undefined;
    if (g && g.seg.kind === 'check') return { sub: null, n: 1, unit: g.seg.why === 'round' ? 'round' : 'exercises', gap: null, target: null };
    if (g) {
      const cells = g.left.length ? g.left : g.fading;
      const sub = g.seg.sub;
      const minor = !!cells[0]?.key?.minor;
      const keys = g.seg.kind === 'keys' ? cells.flatMap((c) => (c.key && c.key.minor === minor ? [c.key] : [])) : [];
      return {
        sub,
        n: cells.length,
        unit: g.seg.kind === 'keys' ? 'keys' : g.seg.kind === 'pieces' ? 'pieces' : 'exercises',
        gap: sub && keys.length ? { area: row.area, sub, level: to, keys, minor, ...(g.hand ? { hand: g.hand } : {}), target: g.target } : null,
        target: g.target,
      };
    }
    const sub = requiredSubs(row.area, to, row.keys?.track, courseOfRow(row))[0] ?? null;
    return { sub, n: null, unit: 'exercises', gap: null, target: sub ? subTarget(sub, to, row.keys?.track) : null };
  }
  const s = row.keys?.left.subs.find((x) => x.left.length > 0);
  if (s) {
    const gap = gapIn(row, s.sub);
    return { sub: s.sub, n: s.left.length, unit: 'keys', gap, target: gap?.target ?? null };
  }
  const b = row.bar;
  if (b && b.need > b.have) {
    const open = row.levelBar ? barGaps(row.levelBar).find((g) => g.target) : undefined;
    return { sub: null, n: b.need - b.have, unit: 'exercises', gap: null, target: open?.target ?? null };
  }
  if (row.round) return { sub: null, n: 1, unit: 'round', gap: null, target: null };
  return null;
}

/** §2.3 one track's next step (the majority rule; the S cap): only the areas that reach the next level. */
export function trackNextOf(view: TrackLevelsView, t: TrackLevel): TrackNext | null {
  const counted = t.areas.filter((a) => a.counted);
  if (!counted.length) return null;
  const top = counted[0].top;
  const S = new Set(hasTracks(view.course) ? sharedAreas(view.course) : []);
  // the working level: only a placement can put it above the level reached
  const anyPlaced = counted.some((a) => isPlacedLevel(a.level, a.placed));
  const work = anyPlaced ? coursePlacedLevel(counted.map(testedRow), top) : null;
  const placed = work !== null && work > (t.level ?? -1) ? work : null;
  const held = placed === null ? heldOf(t) : null;
  const to = held ? t.uncapped! : placed !== null ? Math.min(top, placed + 1) : (t.level ?? -1) + 1;
  if (to > top) return null;
  // (a placed area stands at its placement on the way, and is never "there": only practice reaches a level)
  const lv = (a: AreaRow) => ((a.level ?? -1) >= to || !isPlacedLevel(a.level, a.placed) ? (a.level ?? -1) : Math.min(to - 1, areaWorking(a) as number));
  const shared = anyPlaced ? Math.min(top, ...counted.filter((a) => S.has(a.area)).map(lv)) : view.shared.level;
  const work1 = new Map(counted.map((a) => [a.area, leftOf(a, to)] as const));
  const leftN = (a: AreaRow) => {
    const l = work1.get(a.area);
    return l ? (l.n ?? 98) : 99;
  };
  const closest = (a: AreaRow, b: AreaRow) => lv(b) - lv(a) || leftN(a) - leftN(b);
  const have = counted.filter((a) => lv(a) >= to);
  // the S cap: a shared area below the next level holds every track there (it is required whatever the majority)
  const cap = shared !== null && shared < to ? counted.filter((a) => S.has(a.area) && lv(a) < to).sort(closest) : [];
  const needN = Math.floor(counted.length / 2) + 1;
  const more = Math.max(0, needN - have.length - cap.length);
  const pool = counted.filter((a) => lv(a) < to && !cap.includes(a)).sort(closest);
  const need = [...cap, ...pool.slice(0, more)];
  const also = more > 0 ? pool.slice(more).filter((a) => lv(a) === to - 1).map((a) => a.area) : [];
  const heldRow = held ? (t.areas.find((r) => r.area === held.area) ?? null) : null;
  const doNext = heldRow ?? [...need].sort((a, b) => leftN(a) - leftN(b) || closest(a, b))[0] ?? null;
  const own = doNext ? (work1.get(doNext.area) ?? leftOf(doNext, to)) : null;
  // a held track's step is the holding sub-skill and its keys left
  const heldGap = held && doNext ? gapIn(doNext, held.sub) : null;
  const step: LeftWork | null = held ? { sub: held.sub, n: held.left, unit: 'keys', gap: heldGap, target: heldGap?.target ?? own?.target ?? null } : own;
  return { track: t.track, to, now: t.level, ...(placed !== null ? { placed } : {}), held, doNext, step, need, also, have: have.map((a) => a.area), all: !also.length && !have.length };
}

/** The next step of every track of the course, the main track first (a course without tracks: one entry over `rows`, the
 *  rows it shows; none before anything was played or placed there). A track at the top has none. */
export function nextSteps(view: TrackLevelsView, rows?: readonly AreaRow[]): TrackNext[] {
  let v = view;
  if (!hasTracks(view.course)) {
    const areas = [...(rows ?? view.tracks[0]?.areas ?? [])].filter((a) => isShownArea(a));
    if (!areas.some((a) => a.status !== 'not-started' || isPlacedLevel(a.level, a.placed))) return [];
    const level = view.tracks[0]?.level ?? null;
    v = { ...view, tracks: [{ track: view.tracks[0]?.track ?? ('jazz' as TrackId), level, uncapped: level, heldBy: null, areas }] };
  }
  return v.tracks.map((t) => trackNextOf(v, t)).filter((x): x is TrackNext => !!x);
}

/** The step's identity, the same wherever it shows (`area:sub`, `area:` for an area as a whole). */
export const nextStepId = (n: Pick<TrackNext, 'doNext' | 'step'> | null | undefined): string => (n?.doNext ? `${n.doNext.area}:${n.step?.sub ?? ''}` : '');
