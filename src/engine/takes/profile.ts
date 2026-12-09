// AUDIT-UNIFY step 7: the learner profile, derived from the one take record (read.ts). What the learner plays clean, how
// fast, cold or warm, how often — per area, and per course the reading level, the technique tempo band and the pieces'
// reached share of their targets. Its first reader is the piece start prior (piecePrior.ts). Derived on read, never
// stored. Pure.

import type { CourseId } from '../courses';
import { tempoBand } from '../drills/analyze';
import { sessionsOf } from '../measureSession';
import type { TakeRecord } from './read';

/** "Recent" = this many days before `now`. */
export const RECENT_DAYS = 30;
/** A take without known notes per beat is read at this many (the piece plan's own default, coach.ts PlanState.npb): an
 *  estimate, marked on the profile. */
export const NPB_GUESS = 2;

export interface AreaStats {
  course: CourseId;
  area: string;
  /** Best clean speed ever (nps; estimated from ♩ when the notes per beat are unknown) and its ♩. */
  bestNps: number | null;
  /** Recent clean speed: the median over the recent sessions of each session's best clean take (nps). */
  recentNps: number | null;
  /** Best clean speed of cold takes (the first of a session) and of warm ones. */
  coldNps: number | null;
  warmNps: number | null;
  /** Some speed here is estimated (NPB_GUESS). */
  estimated: boolean;
  sessions: number;
  takes: number;
  clean: number;
  lastSeen: string;
}

export interface PieceStat {
  itemId: string;
  target: number;
  level: number | null;
  npb: number | null;
  /** The share of the target reached: the median over its chunks of each chunk's best clean tempo / target. */
  reached: number;
  sessions: number;
  lastSeen: string;
}

export interface CourseStats {
  course: CourseId;
  /** The Sight-reading level (the reading rank's shown level, passed in; the profile never rebuilds the rank). */
  readingLevel: number | null;
  /** Technique: best and recent clean speed (nps) and their tempo bands (analyze.ts tempoBand, 1–7). */
  techNps: { best: number | null; recent: number | null; estimated: boolean };
  techBand: { best: number | null; recent: number | null };
  pieces: PieceStat[];
  sessions: number;
  lastSeen: string;
}

/** Per course, only the courses with evidence (or a reading level passed in). */
export type ByCourse<T> = Partial<Record<CourseId, T>>;

export interface LearnerProfile {
  areas: Record<string, AreaStats>;
  courses: ByCourse<CourseStats>;
}

export interface ProfileCtx {
  /** "Now" (ISO or ms); default the newest take. */
  now?: string | number;
  /** Per course, the reading rank's shown level (progressView.ts readingArea). */
  reading?: ByCourse<number | null>;
}

const DAY_MS = 86_400_000;
const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const max = (xs: number[]): number | null => (xs.length ? Math.max(...xs) : null);
const r2 = (x: number | null) => (x === null ? null : Math.round(x * 100) / 100);

/** A take's speed in nps: known, else estimated from ♩ (NPB_GUESS); null without a tempo. */
export function speedOf(t: Pick<TakeRecord, 'nps' | 'bpm'>): { nps: number; estimated: boolean } | null {
  if (t.nps && t.nps > 0) return { nps: t.nps, estimated: false };
  if (t.bpm && t.bpm > 0) return { nps: (t.bpm * NPB_GUESS) / 60, estimated: true };
  return null;
}

/** Best clean speed and the recent median of per-session bests over a group of takes. */
function speeds(ts: readonly TakeRecord[], since: number): { best: number | null; recent: number | null; cold: number | null; warm: number | null; estimated: boolean } {
  const clean = ts.filter((t) => t.verdict === 'clean');
  let estimated = false;
  const sp = (t: TakeRecord) => {
    const s = speedOf(t);
    if (s?.estimated) estimated = true;
    return s?.nps ?? null;
  };
  const all = clean.map(sp).filter((x): x is number => x !== null);
  const perSession: number[] = [];
  for (const s of sessionsOf(clean.filter((t) => Date.parse(t.at) >= since))) {
    const b = max(s.map(sp).filter((x): x is number => x !== null));
    if (b !== null) perSession.push(b);
  }
  return {
    best: r2(max(all)),
    recent: r2(median(perSession)),
    cold: r2(max(clean.filter((t) => t.cold === true).map(sp).filter((x): x is number => x !== null))),
    warm: r2(max(clean.filter((t) => t.cold === false || t.cold === null).map(sp).filter((x): x is number => x !== null))),
    estimated,
  };
}

/** One piece's stat from its takes (one itemId). */
function pieceStat(ts: readonly TakeRecord[]): PieceStat | null {
  const last = ts[ts.length - 1];
  const target = last?.target ?? 0;
  if (!(target > 0)) return null;
  const best = new Map<string, number>();
  for (const t of ts) if (t.verdict === 'clean' && t.bpm) best.set(t.part ?? '', Math.max(best.get(t.part ?? '') ?? 0, t.bpm));
  return {
    itemId: last.itemId,
    target,
    level: ts.find((t) => t.level !== undefined)?.level ?? null,
    npb: ts.find((t) => t.npb)?.npb ?? null,
    reached: r2(Math.min(1.5, (median([...best.values()]) ?? 0) / target)) ?? 0,
    sessions: sessionsOf(ts).length,
    lastSeen: last.at,
  };
}

/** The profile over every take (allTakes's output, any order). */
export function learnerProfile(takes: readonly TakeRecord[], ctx: ProfileCtx = {}): LearnerProfile {
  const xs = [...takes].filter((t) => Number.isFinite(Date.parse(t.at))).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const now = ctx.now !== undefined ? (typeof ctx.now === 'number' ? ctx.now : Date.parse(ctx.now)) : xs.length ? Date.parse(xs[xs.length - 1].at) : 0;
  const since = now - RECENT_DAYS * DAY_MS;
  const group = <K extends string>(f: (t: TakeRecord) => K | null) => {
    const m = new Map<K, TakeRecord[]>();
    for (const t of xs) {
      const k = f(t);
      if (k !== null) (m.get(k) ?? m.set(k, []).get(k)!).push(t);
    }
    return m;
  };

  const areas: Record<string, AreaStats> = {};
  for (const [area, ts] of group((t) => t.area)) {
    const s = speeds(ts, since);
    areas[area] = { course: ts[0].course, area, bestNps: s.best, recentNps: s.recent, coldNps: s.cold, warmNps: s.warm, estimated: s.estimated, sessions: sessionsOf(ts).length, takes: ts.length, clean: ts.filter((t) => t.verdict === 'clean').length, lastSeen: ts[ts.length - 1].at };
  }

  const courses: ByCourse<CourseStats> = {};
  const courseIds = new Set<CourseId>([...xs.map((t) => t.course), ...(Object.keys(ctx.reading ?? {}) as CourseId[])]);
  for (const course of courseIds) {
    const ts = xs.filter((t) => t.course === course);
    const tech = speeds(ts.filter((t) => t.kind === 'technique'), since);
    const pieces = [...group((t) => (t.course === course && t.kind === 'piece' ? t.itemId : null)).values()].map(pieceStat).filter((p): p is PieceStat => p !== null);
    courses[course] = {
      course,
      readingLevel: ctx.reading?.[course] ?? null,
      techNps: { best: tech.best, recent: tech.recent, estimated: tech.estimated },
      techBand: { best: tech.best !== null ? tempoBand(tech.best) : null, recent: tech.recent !== null ? tempoBand(tech.recent) : null },
      pieces,
      sessions: sessionsOf(ts).length,
      lastSeen: ts.length ? ts[ts.length - 1].at : '',
    };
  }
  return { areas, courses };
}
