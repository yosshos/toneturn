// The sub-areas' level-ups (docs/SPEC-PROGRESS-MODEL.md §2.8a, owner 2026-12-23: he learned the one étude Level 2 asks, Repertoire ·
// Études reached Level 2, and nothing was shown). Pure, called by the ONE session-end write (axisWrite.ts):
//   • `subRises`: the records of `ax:<course>:log:sub`. A sub-area's level is the row's own (`AreaRow.subs`): nothing here changes a
//     level. One record per sub-area and level, ever; a jump writes the top level. An area with one sub-area writes none (its own
//     level-up says it).
//   • loud or quiet: a rise is a moment only when the evidence that made it is recent (SUB_RECENT_MS), and at the first write only
//     when it is from SUB_FROM on; every older level is written `quiet` (no flood after the update, after a sync, or when content
//     moves).
//   • `areaLeft`: what the area still waits for, from the engine's own need (Repertoire: its sub-areas' piece need; elsewhere: the
//     level bar's open cells).

import type { CourseId } from './courses';
import { courseView, type AreaRow, type CourseViewModel, type ProgressSources } from './progressView';
import type { PieceNeed } from './repLadder';
import { subUpId, type LevelUp } from './progressModel';
import { isPianoSub, subInTrack } from './subAreas';
import type { TrackId } from './styles';
import { recordsOnly } from './trackStore';

/** The first write shows the rises from this local day on (the day the owner asked for the moment); older ones are quiet. */
export const SUB_FROM = '2026-12-23';
/** A later write shows a rise only when its evidence is this recent: a history that arrived is no session's work. */
export const SUB_RECENT_MS = 14 * 86_400_000;

type View = readonly [TrackId | null, CourseViewModel];
interface SubLv {
  area: string;
  sub: string;
  lv: number;
}
/** The sub-areas' levels over a course's views (the higher of two tracks'), of the areas that have two or more. */
export function subLevelsOf(views: readonly View[]): Map<string, SubLv> {
  const out = new Map<string, SubLv>();
  for (const [track, v] of views)
    for (const a of v.areas) {
      const subs = Object.entries(a.subs ?? {}).filter(([s]) => !track || !isPianoSub(s) || subInTrack(s, track));
      if (subs.length < 2) continue;
      for (const [sub, lv] of subs) {
        const k = `${a.area}/${sub}`;
        if (typeof lv === 'number' && lv > (out.get(k)?.lv ?? -1)) out.set(k, { area: a.area, sub, lv });
      }
    }
  return out;
}

/** The new records of a write (`log`: the stored ones; null = the first write). */
export function subRises(i: { course: CourseId; src: ProgressSources; views: readonly View[]; log: readonly LevelUp[] | null; silent: boolean; now: Date; day: string }): LevelUp[] {
  const had = new Map<string, number>();
  for (const r of i.log ?? []) if (r.sub) had.set(`${r.area}/${r.sub}`, Math.max(had.get(`${r.area}/${r.sub}`) ?? -1, r.to));
  const rose = [...subLevelsOf(i.views)].filter(([k, x]) => x.lv > (had.get(k) ?? -1));
  if (!rose.length) return [];
  const first = i.log === null;
  const cut = Math.max(Date.parse(`${SUB_FROM}T00:00:00`), first ? 0 : i.now.getTime() - SUB_RECENT_MS);
  // from the records alone (no high-water): the level now, and the level without the evidence from `cut` on
  const at = (before?: number) => subLevelsOf(i.views.map(([t]) => [t, courseView(i.course, { ...i.src, ...(t ? { track: t } : {}), axis: recordsOnly(i.src.axis), ...(before !== undefined ? { evidenceBefore: before } : {}) })] as const));
  const mayShow = first || !i.silent;
  const now = mayShow ? at() : null;
  const old = mayShow ? at(cut) : null;
  return rose.map(([k, x]) => {
    const was = old?.get(k)?.lv ?? -1;
    const fresh = !!now && !!old && now.get(k)?.lv === x.lv && was < x.lv;
    return { id: subUpId(i.course, x.area, x.sub, x.lv), course: i.course, area: x.area, sub: x.sub, from: Math.max(had.get(k) ?? -1, fresh ? was : -1), to: x.lv, at: i.now.toISOString(), day: i.day, ...(fresh ? {} : { quiet: true as const }) };
  });
}

export type LeftPart =
  | { kind: 'piece'; sub: 'pieces' | 'etudes'; need: PieceNeed }
  /** Keys left in a sub-area (`hand`: only that hand of them). */
  | { kind: 'moreKeys'; sub: string; n: number }
  /** A sub-area that needs one exercise at the level. */
  | { kind: 'one'; sub: string }
  /** The level is ready: its check. */
  | { kind: 'check' }
  /** More exercises of the level, in any sub-area. */
  | { kind: 'more'; n: number };
export interface AreaLeft {
  /** The area's next level. */
  level: number;
  parts: LeftPart[];
}
/** What an area still waits for to rise one level, closest first; null at the top or when the engine names nothing. */
export function areaLeft(row: Pick<AreaRow, 'area' | 'level' | 'top' | 'bar' | 'round' | 'levelBar' | 'pieceSubs'>): AreaLeft | null {
  if (row.level !== null && row.level >= row.top) return null;
  const level = (row.level ?? -1) + 1;
  if (row.round && row.round.tier >= level) return { level: row.round.tier, parts: [{ kind: 'check' }] };
  if (row.pieceSubs) {
    const parts = row.pieceSubs.flatMap((l): LeftPart[] => (l.counts && (l.level ?? -1) < level && l.need ? [{ kind: 'piece', sub: l.sub, need: l.need }] : []));
    // (Pieces start at Level 1: before it the area's next level is the one the need names)
    return parts.length ? { level: Math.max(level, ...parts.map((p) => (p.kind === 'piece' ? p.need.target : 0))), parts } : null;
  }
  const bar = row.levelBar;
  if (!bar || bar.next < level) return null;
  const parts = bar.segs.flatMap((s): LeftPart[] => {
    const n = s.cells.filter((c) => c.mark === 'left').length;
    if (!n) return [];
    if (s.kind === 'check') return s.why === 'round' ? [{ kind: 'check' }] : [{ kind: 'more', n: Math.max(1, (row.bar?.need ?? 1) - (row.bar?.have ?? 0)) }];
    return s.sub ? [s.kind === 'keys' ? { kind: 'moreKeys', sub: s.sub, n } : { kind: 'one', sub: s.sub }] : [];
  });
  const size = (p: LeftPart) => (p.kind === 'moreKeys' ? p.n : 1);
  return parts.length ? { level: bar.next, parts: parts.sort((a, b) => size(a) - size(b)) } : null;
}
