// The level bar (owner 2026-12-12, docs/mock-level-progress.html approved): what an area still needs for its NEXT level,
// as data for one shared component (ui/LevelBar.tsx). One segment per sub-area the next level requires, one cell per key
// where the sub-area is key-based (practice/keyState.ts, the same per-key state the readiness gate reads), one cell for a
// key-free or fresh sub-area, and three cells for Repertoire (three pieces per level, as ABRSM asks). Pure; built once in
// progressView.ts (AreaRow.levelBar), so every screen reads the same bar (no two layers).
//
//   • Marks: ready (passed at the next level), left (not yet), fading (passed, its review is due or its last cold take
//     slipped). A cell also keeps WHEN it became ready (`at`), so a screen marks what this session closed (`closedSince`).
//   • Never full below the top: when every cell is ready and the level has not moved, a last "check" segment stays open
//     (the promotion round, or the breadth the tier test still needs).
//   • Required: the area's gating sub-areas at the next level (subAreas.ts `firstLevelOf`), minus SPEC Q15's empty
//     cells (subAreaLevels.ts KNOWN_EMPTY) and key-based sub-areas whose next-level content offers no key.
//   • A key-free or fresh sub-area's one cell is ready once it has a counted pass at the next level (a
//     gating sub-area with no pass blocks the level, keyState D1, for every area).
//   • `barGaps`: the gap line's items, closest first (fewest open cells), each with what a tap opens.
//   • Per hand (owner 2026-12-12): a key that needs each hand (keyState `keyNeedsHands`) is ready once both hands passed;
//     a left cell whose other hand passed carries `hand` (the one still missing) and its gap item names it.
//   • `courseBar`: one segment per area, one cell per required sub-area, for the next course level.
//   • `paceLine`: sessions to the next level from the learner's own level-ups (median sessions per level, see there).

import { areaWorking } from '../workingLevel';
import { aheadOf, aheadSubs, courseOfSub, firstLevelOf, isSole, SUB_AREA, SUB_COURSE, subAreasOf, trackIdOf, type SubId, type TrackLike } from '../subAreas';
import { KNOWN_EMPTY } from '../subAreaLevels';
import { subHasStepsIn } from '../tracks';
import { contentAt, keyMissingHand, keyPassedAt, keyState, requiredKeys, stepInfo, type KeyLearner, type PassLike } from './keyState';
import type { OneHand } from './passHand';
import { gapTarget, type GapTarget } from './keyGaps';
import { keyId, type KeyRef } from './keySets';
import { type CourseId } from '../registry';

export type BarMark = 'ready' | 'left' | 'fading';

export interface BarCell {
  /** Stable id within the segment (a key id, a piece key, or the sub-area id). */
  id: string;
  mark: BarMark;
  /** When it became ready (ms; null while left). */
  at: number | null;
  key?: KeyRef;
  /** Repertoire: the piece key (rep record id without the prefix); absent on an empty piece slot. */
  piece?: string;
  /** Repertoire: a learning piece's reached clean tempo share (0–1). */
  u?: number;
  /** What a tap opens (a drill step in a key); null when no step offers it. */
  target?: GapTarget | null;
  /** Per-hand tracking (owner 2026-12-12): a left key whose other hand passed — the one hand it still misses. */
  hand?: OneHand;
}

export type SegKind = 'keys' | 'one' | 'pieces' | 'check';
export interface BarSeg {
  /** The sub-area id, 'pieces', or 'check'. */
  id: string;
  sub: SubId | null;
  kind: SegKind;
  cells: BarCell[];
  /** check: why the level still waits (the promotion round, or more of the level's exercises). */
  why?: 'round' | 'more';
}

export interface AreaBar {
  area: string;
  /** The area's level now (null = none yet). */
  level: number | null;
  /** Owner 2026-12-22: the level the test placed the area at, when it is above `level` (shown hollow, "placed by the test";
   *  never a level reached). */
  placed?: number;
  /** The level the bar leads to. */
  next: number;
  segs: BarSeg[];
  /** Sub-areas of the area that the next level does not need yet (subAreas.ts aheadOf): shown muted "from Level N",
   *  never a segment, a cell or a gap. */
  ahead: { sub: SubId; first: number }[];
  /** Cells left / fading / all. */
  left: number;
  fading: number;
  cells: number;
}

const PIECES_PER_LEVEL = 3;

/** The course an area row is of, by the sub-areas it carries (undefined: a course without any). */
export const courseOfRow = (row: { subs?: unknown }): CourseId | undefined => courseOfSub(Object.keys(row.subs ?? {})[0] ?? '');

/** The ahead sub-areas a learner of this track lists: one whose drill steps are all another track's has nothing to practise
 *  here, so no list names it (Chord melody "from Level 5" for a classical-only learner; owner 2026-12-19, AUDIT S11). */
export const aheadIn = (area: string, next: number, track?: TrackLike, course?: CourseId): { sub: SubId; first: number }[] =>
  aheadSubs(area, next, track, course).filter((a) => !track || subHasStepsIn(a.sub, [trackIdOf(track)!]));

/** The ahead sub-areas of an area row, with or without a level bar (a started area whose next level has no required
 *  segment yet has no bar, but its sub-areas are still listed): the next level = the waiting round's tier, else level + 1.
 *  Empty for a course without sub-areas (`subs` absent), an area not started yet (no bar to hang rows on) and at the top level. */
export function aheadOfRow(row: { area: string; level: number | null; placed?: number | null; status?: string; round?: { tier: number } | null; subs?: unknown; levelBar?: { ahead: { sub: SubId; first: number }[] } }, track?: TrackLike): { sub: SubId; first: number }[] {
  if (row.levelBar) return row.levelBar.ahead;
  if (!row.subs || row.status === 'not-started') return [];
  return aheadIn(row.area, row.round?.tier ?? (areaWorking({ level: row.level, placed: row.placed }) ?? -1) + 1, track, courseOfRow(row));
}

/** The sub-areas of an area the next level requires, in SUB_AREAS order (Q15 empty cells and key-less content out). */
export function requiredSubs(area: string, next: number, track?: TrackLike, course: CourseId = SUB_COURSE): SubId[] {
  return subAreasOf(course).filter((s) => {
    if (s.area !== area || s.keyKind === 'outside') return false;
    if (firstLevelOf(s.id, track) === null || aheadOf(s.id, next, track) !== null) return false;
    if (KNOWN_EMPTY[`${s.id}@${Math.min(8, next)}`]) return false;
    if (s.keyKind === 'key' && !requiredKeys(s.id, Math.min(8, next), track).length) return false;
    return true;
  }).map((s) => s.id);
}

/** The first step of a sub-area's level-L content, as a tap target (its first key and form). */
export function subTarget(sub: SubId, level: number, track?: TrackLike): GapTarget | null {
  const s = contentAt(sub, level, isSole(track) ? track : undefined)[0];
  if (!s) return null;
  return { levelId: s.id, exerciseId: s.ex ?? s.id, key: s.keys[0] ?? 0, minor: s.forms[0] === 'minor' };
}

/** The earliest counted pass of a sub-area at level ≥ L (ms), or null (a key-free / fresh sub-area's "takes part"). */
function subPassedAt(sub: SubId, level: number, passes: readonly PassLike[]): number | null {
  let at: number | null = null;
  for (const p of passes) {
    if (p.transfer || p.countsForRank === false || p.fullClick === false || p.tier < level) continue;
    if (stepInfo(p.exerciseId)?.sub !== sub) continue;
    if (at === null || p.at < at) at = p.at;
  }
  return at;
}

const count = (segs: readonly BarSeg[], m: BarMark) => segs.reduce((n, s) => n + s.cells.filter((c) => c.mark === m).length, 0);
function finish(area: string, level: number | null, next: number, segs: BarSeg[], round: boolean, track?: TrackLike, course?: CourseId): AreaBar {
  // never full below the top: everything ready and the level not there yet → the check stays open
  if (segs.length && segs.every((s) => s.cells.every((c) => c.mark !== 'left')) && (level ?? -1) < next) segs.push({ id: 'check', sub: null, kind: 'check', why: round ? 'round' : 'more', cells: [{ id: 'check', mark: 'left', at: null }] });
  return { area, level, next, segs, ahead: aheadIn(area, next, track, course), left: count(segs, 'left'), fading: count(segs, 'fading'), cells: segs.reduce((n, s) => n + s.cells.length, 0) };
}

/**
 * An instrument area's bar to `next` (piano sub-areas). `learner`: the course's counted records (every area's: a
 * sub-area's steps can sit on another area's row) and the review evidence. `round`: a ready tier waits for its round.
 */
export function areaBar(o: { area: string; level: number | null; next: number; learner: KeyLearner; round?: boolean; track?: TrackLike }): AreaBar {
  const L = Math.min(8, o.next);
  const segs: BarSeg[] = [];
  for (const sub of requiredSubs(o.area, o.next, o.track, o.learner.course)) {
    if (SUB_AREA[sub].keyKind === 'key') {
      const cells = requiredKeys(sub, L, o.track).map((key): BarCell => {
        const st = keyState(sub, key, o.learner, L);
        const mark: BarMark = st === 'req-passed' ? 'ready' : st === 'req-fading' ? 'fading' : 'left';
        // per-hand tracking: a left key whose other hand passed names the hand it still misses
        const hand = mark === 'left' ? keyMissingHand(sub, key, L, o.learner.passes, o.track) : null;
        return { id: keyId(key), key, mark, at: keyPassedAt(sub, key, L, o.learner.passes, o.track), target: gapTarget(sub, L, key, hand, o.track), ...(hand ? { hand } : {}) };
      });
      segs.push({ id: sub, sub, kind: 'keys', cells });
    } else {
      const at = subPassedAt(sub, L, o.learner.passes);
      segs.push({ id: sub, sub, kind: 'one', cells: [{ id: sub, mark: at === null ? 'left' : 'ready', at, target: subTarget(sub, L, o.track) }] });
    }
  }
  return finish(o.area, o.level, o.next, segs, !!o.round, o.track, o.learner.course);
}

/**
 * Repertoire's bar to `next`: three pieces per level (ABRSM's three list pieces). Ready = a learned piece credited at ≥
 * next (its record), earliest first; then the pieces being learned at that level, nearest first (reached clean tempo
 * share); empty slots fill the rest. `exTier`: a piece exercise's tier (library label or the own piece's estimate).
 */
export function repertoireBar(o: { level: number | null; next: number; passes: readonly { exerciseId: string; tier: number; at: number }[]; learning: readonly { key: string; u: number; tier: number | null }[]; /** Owner 2026-12-19: the level misses a named condition (a period, a character, a key; repLadder pieceNeedOf): with every slot filled, one more open slot stands for the piece that fills it (no promotion check: Repertoire has no round). */ condition?: boolean }): AreaBar {
  const ready = new Map<string, number>();
  for (const p of o.passes) if (p.tier >= o.next && p.exerciseId.startsWith('rep:')) ready.set(p.exerciseId.slice(4), Math.min(ready.get(p.exerciseId.slice(4)) ?? Infinity, p.at));
  const cells: BarCell[] = [...ready.entries()]
    .sort((a, b) => a[1] - b[1])
    .slice(0, PIECES_PER_LEVEL)
    .map(([piece, at]) => ({ id: piece, piece, mark: 'ready', at }));
  for (const l of [...o.learning].filter((x) => (x.tier ?? -1) >= o.next && !ready.has(x.key)).sort((a, b) => b.u - a.u)) {
    if (cells.length >= PIECES_PER_LEVEL) break;
    cells.push({ id: l.key, piece: l.key, mark: 'left', at: null, u: l.u });
  }
  for (let i = cells.length; i < PIECES_PER_LEVEL; i++) cells.push({ id: `slot-${i}`, mark: 'left', at: null });
  if (o.condition && cells.every((c) => c.mark !== 'left')) cells.push({ id: 'slot-need', mark: 'left', at: null });
  return finish('repertoire', o.level, o.next, [{ id: 'pieces', sub: 'pieces', kind: 'pieces', cells }], false);
}

/** Owner 2026-12-19: the Repertoire bar from its sub-areas' cell sets (Pieces, and Études on the classical track while it
 *  holds the level): one bar, never full below the top. */
export function repertoireBarOf(level: number | null, next: number, segs: BarSeg[]): AreaBar {
  return finish('repertoire', level, next, segs, false);
}

/** The cells this session closed: ready (or fading) now, and ready since `since` (ms). */
export function closedSince(bar: AreaBar, since: number): { seg: BarSeg; cell: BarCell }[] {
  const out: { seg: BarSeg; cell: BarCell }[] = [];
  for (const seg of bar.segs) for (const cell of seg.cells) if (cell.mark !== 'left' && cell.at !== null && cell.at >= since) out.push({ seg, cell });
  return out;
}

export interface BarGap {
  seg: BarSeg;
  /** The open cells (left first, then fading), in the set's order. */
  left: BarCell[];
  fading: BarCell[];
  /** What a tap opens: the first open cell's target (a piece gap opens its piece: `piece`). */
  target: GapTarget | null;
  piece?: string;
  /** Per-hand tracking: the one hand every left cell of this item still misses ("Left-hand arpeggios D"). */
  hand?: OneHand;
}

/** The gap line's items, closest first: fewest left cells (a fading-only item after every left one), `cur` first. */
export function barGaps(bar: AreaBar, cur?: string | null): BarGap[] {
  const out: BarGap[] = [];
  for (const seg of bar.segs) {
    const left = seg.cells.filter((c) => c.mark === 'left');
    const fading = seg.cells.filter((c) => c.mark === 'fading');
    if (!left.length && !fading.length) continue;
    if (seg.kind === 'pieces') {
      // one item per open piece slot that holds a piece (nearest first), then the empty slots as one item
      for (const c of left.filter((x) => x.piece)) out.push({ seg, left: [c], fading: [], target: null, piece: c.piece });
      const empty = left.filter((x) => !x.piece);
      if (empty.length) out.push({ seg, left: empty, fading: [], target: null });
      continue;
    }
    // per-hand tracking: keys missing whole, then the keys missing only the left hand, then only the right — one item
    // each, so the line names the hand ("Left-hand arpeggios D"); the fading keys ride with the first item
    let withFading = false;
    for (const hand of [undefined, 'L', 'R'] as const) {
      const l = left.filter((c) => c.hand === hand);
      if (!l.length) continue;
      const f = withFading ? [] : fading;
      withFading = true;
      out.push({ seg, left: l, fading: f, target: l[0].target ?? null, ...(hand ? { hand } : {}) });
    }
    if (!withFading) out.push({ seg, left: [], fading, target: fading[0].target ?? null });
  }
  const rank = (g: BarGap) => (g.left.length ? g.left.length : 1000 + g.fading.length);
  return out.sort((a, b) => Number(b.seg.id === cur) - Number(a.seg.id === cur) || (a.seg.kind === 'pieces' && b.seg.kind === 'pieces' ? 0 : rank(a) - rank(b)));
}

// ------------------------------------------------------------------------------------------------ the course bar

export interface CourseBarArea {
  area: string;
  level: number | null;
  /** One mark per required sub-area for the next course level. */
  cells: BarMark[];
  /** The area is at (or past) the next course level already. */
  there: boolean;
}

/**
 * The course bar for the next course level C + 1: one segment per counted area, one cell per sub-area the area's bar
 * holds. An area at ≥ C + 1 is all ready; an area below C still needs its own next level first (all left); an area at C
 * reads its bar: a sub-area all ready = ready, any key left = left, else fading. Areas there first, then the areas at C
 * (fewest open first), then the areas further below.
 */
export function courseBar(rows: readonly { area: string; level: number | null; levelBar?: AreaBar }[], courseLevel: number | null): CourseBarArea[] {
  const next = (courseLevel ?? -1) + 1;
  const out = rows.flatMap((r): CourseBarArea[] => {
    const b = r.levelBar;
    if (!b) return [];
    const segs = b.segs.filter((s) => s.kind !== 'check');
    const n = Math.max(1, segs.length);
    if ((r.level ?? -1) >= next) return [{ area: r.area, level: r.level, cells: Array(n).fill('ready'), there: true }];
    // (a placed area stands at its placement on the way, but is never "there": only practice reaches a level)
    const level = b.placed ?? r.level;
    if ((level ?? -1) < next - 1 || b.next !== next) return [{ area: r.area, level, cells: Array(n).fill('left'), there: false }];
    const cells = segs.length ? segs.map((s): BarMark => (s.cells.every((c) => c.mark === 'ready') ? 'ready' : s.cells.some((c) => c.mark === 'left') ? 'left' : 'fading')) : ['left' as BarMark];
    return [{ area: r.area, level, cells, there: false }];
  });
  const open = (x: CourseBarArea) => x.cells.filter((c) => c !== 'ready').length;
  const near = (x: CourseBarArea) => Number((x.level ?? -1) >= next - 1);
  return out.sort((a, b) => Number(b.there) - Number(a.there) || near(b) - near(a) || open(a) - open(b));
}

// ------------------------------------------------------------------------------------------------ level over sessions, pace

/** A level step over the learner's sessions: [session index, level] points, oldest first, ending at `level` now. */
export function levelSteps(ups: readonly { area: string; from: number; to: number; at: string }[], area: string, sessionStarts: readonly number[], level: number | null): [number, number][] {
  const idx = (at: number) => {
    let i = 0;
    while (i < sessionStarts.length && sessionStarts[i] <= at) i++;
    return Math.max(0, i - 1);
  };
  const mine = ups.filter((u) => u.area === area && u.to >= 0).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const pts: [number, number][] = [];
  if (mine.length) pts.push([0, Math.max(0, mine[0].from)]);
  for (const u of mine) pts.push([idx(Date.parse(u.at)), u.to]);
  if (!pts.length && level !== null) pts.push([0, level]);
  return pts;
}

/** The fewest level-up intervals before a pace is said (two rises measured in sessions). */
export const PACE_MIN_RISES = 2;

/**
 * Sessions per level, the learner's own: the median number of sessions between consecutive level-ups in one area, over
 * every area of the course. The shared learner-rate estimator (mastery/learnerRate.ts) gives only a pacing multiplier
 * (0.67–1.28, never a count of sessions), so the forecast reads the learner's own rises. Null with fewer than
 * PACE_MIN_RISES intervals.
 */
export function sessionsPerLevel(ups: readonly { area: string; to: number; at: string }[], sessionStarts: readonly number[]): number | null {
  const idx = (at: number) => sessionStarts.filter((s) => s <= at).length;
  const by = new Map<string, number[]>();
  for (const u of ups) if (u.area !== '*' && u.to >= 1) (by.get(u.area) ?? by.set(u.area, []).get(u.area)!).push(Date.parse(u.at));
  const gaps: number[] = [];
  for (const ats of by.values()) {
    ats.sort((a, b) => a - b);
    for (let i = 1; i < ats.length; i++) gaps.push(Math.max(1, idx(ats[i]) - idx(ats[i - 1])));
  }
  if (gaps.length < PACE_MIN_RISES) return null;
  gaps.sort((a, b) => a - b);
  const m = gaps.length >> 1;
  return gaps.length % 2 ? gaps[m] : (gaps[m - 1] + gaps[m]) / 2;
}

/** About how many sessions an area's bar still needs at that pace: the open share of its cells × sessions per level
 *  (a fading cell counts half), at least 1. */
export function sessionsToNext(bar: AreaBar, perLevel: number): number {
  const open = (bar.left + 0.5 * bar.fading) / Math.max(1, bar.cells);
  return Math.max(1, Math.round(perLevel * open));
}
