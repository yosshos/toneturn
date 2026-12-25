// The progress model's pure engine (docs/SPEC-PROGRESS-MODEL.md v12.18 §1–§2, phase 1). No UI, no storage: every
// function takes plain data and returns plain data, so the UI pass (phase 2) and the store writers (TV pass 2) can call it.
//
// API (consumed by the UI pass):
//   • Area level (§2.2): `areaShown()` — the shown level from the high-water and the Stage A / Stage B ranks, never falling,
//     with `provisional` (§2.9); `mergeHW()` for every synced high-water (max).
//   • Course level (§2.3): `isCounted()`, `majorityLevel()`, `courseLevel()` (shown level, bar, "N of M areas", fallback),
//     `nextCourseHW()` (the R11 / m7 high-water: rises only with an area rise, to a level that holds under N and N_last),
//     `seedCourseHW()` (the migration's silent first derivation, §10.1 step 3).
//   • Bar to next (SM §4.5, PM D3): `barView()` — `into` ≤ 0.95, never backward through `barHW`, drawn ≤ 92 %, full only
//     at the top, nothing drawn at have = 0 ("promotion, not full bars").
//   • Placed vs reached (§1, §2.2): `placedMarker()` — a hollow "Placed" marker only above the reached level.
//   • Level-ups (§2.8): `LevelUp`, `levelUpId()`, `levelUpsFor()`, `mergeLevelUps()`, `levelUpRewards()`.
//   • Grade hint (§2.4): `gradeHint()` (structured; the words are levelLabel's, phase 0).
//   • `AreaRec` (§2.10): `areaRecOf()`, `courseLevelsPayload()`.
//   • `AreaLevel` (§2.2) is the one row type every progress screen reads; Ear rows come from earLevel.ts
//     (`earAreaLevel`), instrument rows from axisRank.ts (`instrumentAreaLevel`).

import type { CourseId } from './courses';
import { COURSE_DEFS, pieceInstOfCourse } from './registry';

/** The skill scale: First steps (0) … Level 8; voice tops at 7 (§1, §2.3). */
export const LEVEL_TOP = 8;
export const VOICE_TOP = 7;
export const topOf = (course: CourseId): number => COURSE_DEFS[course].topTier;

/** SM §4.4 `AxisStatus` (instrument areas). */
export type AxisStatus = 'not-started' | 'started' | 'ranked' | 'band-ready' | 'material-top' | 'opens-later' | 'not-measured' | 'form-only';

/** §2.2, verbatim: the one area row of every progress screen. */
export interface AreaLevel {
  course: CourseId;
  area: string;
  /** The shown (reached) level; null = no level yet (never rendered as "0"). */
  level: number | null;
  top: number;
  status: AxisStatus | 'ear-ready' | 'ear-round' | 'placed-only';
  /** `placedTier` (hollow marker); never a level reached. */
  placed: number | null;
  provisional: boolean;
  bar: { next: number; have: number; need: number; into: number; missing: string[]; } | null;
  counted: boolean;
  basis: 'warm' | 'cold' | 'ear-round';
  /** ISO time of the last level-up of this area, if any. */
  lastUp: string | null;
  /** SPEC-TRACKS §2–§3: the area holds only O sub-areas of another track (Comping, Improvisation in Classical): it never
   *  counts toward this track's level. */
  outOfTrack?: true;
}

// ---------------------------------------------------------------------------------------------------------------------
// High-waters and the shown area level (§2.2, §2.9)

/** Every synced high-water merges by max; null is "none yet". */
export function mergeHW(a: number | null | undefined, b: number | null | undefined): number | null {
  if (a === null || a === undefined) return b ?? null;
  if (b === null || b === undefined) return a;
  return Math.max(a, b);
}

export interface AreaShownInput {
  /** 'A' before the SM Stage B epoch, 'B' after it. */
  stage: 'A' | 'B';
  /** The stored shown high-water (`shownHW`, `ax:<course>:store`, merge max). */
  shownHW: number | null;
  /** Stage A rank (`axisRanks().rank` in Stage A). */
  rankA?: number | null;
  /** Stage B rank (after the epoch). */
  rankB?: number | null;
  /** Written once per axis at the device's first Stage B derivation (merge max). */
  stageAFrozen?: number | null;
  /** The shown level at the epoch (merge max); §2.9 provisional after the epoch. */
  shownAtEpoch?: number | null;
}
export interface AreaShown {
  level: number | null;
  /** The new high-water to store (≥ the old one). */
  shownHW: number | null;
  /** The high-water rose in this derivation (a level-up candidate, §2.8). */
  rose: boolean;
  provisional: boolean;
  basis: 'warm' | 'cold';
}

/**
 * §2.2: Stage A shown = max(shownHW, rankA); Stage B shown = max(shownHW, stageAFrozen, rankB). A level never falls (P1).
 * §2.9: provisional while the basis is warm (Stage A); after the epoch while rankB < shownAtEpoch. A Stage B rise below
 * the shown level does not raise the high-water, so it is never a level-up (§2.8).
 */
export function areaShown(i: AreaShownInput): AreaShown {
  const derived = i.stage === 'A' ? (i.rankA ?? null) : mergeHW(i.stageAFrozen ?? null, i.rankB ?? null);
  const level = mergeHW(i.shownHW, derived);
  const rose = level !== null && (i.shownHW === null || level > i.shownHW);
  const provisional = i.stage === 'A' ? true : (i.rankB ?? -1) < (i.shownAtEpoch ?? -1);
  return { level, shownHW: level, rose, provisional, basis: i.stage === 'A' ? 'warm' : 'cold' };
}

// ---------------------------------------------------------------------------------------------------------------------
// Course level (§2.3)

export interface CountedInput {
  area: string;
  status: AreaLevel['status'];
  /** Improvisation's display gate (SM §2.6): true = gated (no improvisation style and no scored take). */
  gated?: boolean;
  /** The course: Repertoire counts where the course has a piece source (SPEC-REPERTOIRE-READING Q1: piano, guitar). */
  course?: CourseId;
  /** SPEC-TRACKS §3: an area of another track's O sub-areas only never counts in this track. */
  outOfTrack?: boolean;
}
/**
 * §2.3 counted areas: the v7 axes minus `not-measured`, `opens-later`, a gated Improvisation and a placed-only area (until
 * it has round-eligible content). Repertoire counts on a course with a piece source (SPEC-REPERTOIRE-READING Q1, the
 * owner's default: piano and guitar, from P2); elsewhere it stays beside rank until the course has pieces.
 */
export function isCounted(a: CountedInput): boolean {
  if (a.area === 'repertoire' && !(a.course && pieceInstOfCourse(a.course))) return false;
  if (a.status === 'not-measured' || a.status === 'opens-later' || a.status === 'placed-only') return false;
  if (a.area === 'improv' && a.gated) return false;
  if (a.outOfTrack) return false;
  return true;
}

/**
 * THE rule for which area rows a list of areas shows (skill map, progress radar, area card, the per-track table and
 * radars): a measured area, in the learner's track (SPEC-TRACKS §3: an area holding only another track's O sub-areas —
 * Comping and Improvisation for a classical learner — is not listed, as it is not counted), and not a gated
 * Improvisation (SM §2.6). One predicate, so the screens cannot disagree.
 */
export function isShownArea(a: { area: string; status: AreaLevel['status']; outOfTrack?: boolean }, improvGated?: boolean): boolean {
  return a.status !== 'not-measured' && !a.outOfTrack && !(a.area === 'improv' && !!improvGated);
}

/** `lv(a)`: the shown level, or −1 when there is none (§2.3). */
const lvOf = (l: number | null | undefined): number => (l === null || l === undefined ? -1 : l);

/** The strict-majority need for N counted areas: ⌊N/2⌋ + 1 (5 of 8, 4 of 6, 3 of 4, 2 of 2, 5 of 9, 4 of 7, 3 of 5). */
export const majorityNeed = (n: number): number => Math.floor(n / 2) + 1;

/**
 * §2.3 computed level: the largest L with #{lv ≥ L} > N / 2 over the counted areas only; null when even Level 0 has no
 * majority. `nAlso` (the high-water's N_last) makes L hold under both N values (#{lv ≥ L} > max(N, N_last) / 2).
 */
export function majorityLevel(levels: (number | null)[], nAlso?: number, top = LEVEL_TOP): number | null {
  const n = Math.max(levels.length, nAlso ?? 0);
  if (!levels.length) return null;
  const lv = levels.map(lvOf);
  for (let L = top; L >= 0; L--) if (lv.filter((x) => x >= L).length > n / 2) return L;
  return null;
}

/**
 * The course level a level test gives (display only, never a level reached; owner 2026-12-22): the majority over the areas' working
 * levels. Owner 2026-12-25: an area not checked, with no level of its own, stands outside it (Repertoire is never tested and only
 * pulled it down), and a level shown never drops — so it is the higher of two counts, over every area and over the areas the test
 * placed. An area that gets a low level of its own counts once it no longer lowers the level. While tested areas are still open
 * only the first count is read: the test's next part could take the other back. Null: nothing was placed.
 */
export function coursePlacedLevel(rows: readonly { level: number | null; placed: number | null; /** A level test asks it (not Repertoire). */ tested: boolean }[], top = LEVEL_TOP): number | null {
  if (!rows.some((r) => r.placed !== null)) return null;
  const work = (r: { level: number | null; placed: number | null }) => (r.level === null && r.placed === null ? null : Math.max(lvOf(r.level), lvOf(r.placed)));
  const all = majorityLevel(rows.map(work), undefined, top);
  if (rows.some((r) => r.tested && r.placed === null && r.level === null)) return all;
  const mine = majorityLevel(rows.filter((r) => r.placed !== null).map(work), undefined, top);
  return all === null ? mine : mine === null ? all : Math.max(all, mine);
}

/** The course high-water (`courseHW` and `N_last`, `ax:<course>:store`, merge max on `l`). */
export interface CourseHW {
  l: number | null;
  /** N at the last course level-up (or at the seed). */
  nLast: number;
}

/** Merge two devices' course high-waters: the higher level wins whole; equal levels keep the larger N_last. */
export function mergeCourseHW(a: CourseHW | null | undefined, b: CourseHW | null | undefined): CourseHW | null {
  if (!a) return b ?? null;
  if (!b) return a;
  const la = lvOf(a.l);
  const lb = lvOf(b.l);
  if (la !== lb) return la > lb ? a : b;
  return a.nLast >= b.nLast ? a : b;
}

/** §10.1 step 3: the build's first derivation seeds `courseHW` silently, with N_last = the current N. */
export function seedCourseHW(countedLevels: (number | null)[], top = LEVEL_TOP): CourseHW {
  return { l: majorityLevel(countedLevels, undefined, top), nLast: countedLevels.length };
}

/**
 * §2.3 (R11, m7): the high-water rises only in an update in which some area's `shownHW` rose, and only to a level that
 * holds under both the current N and N_last. A style toggle, a device switch or a gate change never raises it. When it
 * rises, N_last becomes the current N.
 */
export function nextCourseHW(prev: CourseHW | null, countedLevels: (number | null)[], areaRose: boolean, top = LEVEL_TOP): { hw: CourseHW; rose: boolean; from: number | null } {
  const base: CourseHW = prev ?? { l: null, nLast: countedLevels.length };
  if (!areaRose) return { hw: base, rose: false, from: base.l };
  const cand = majorityLevel(countedLevels, base.nLast, top);
  if (cand !== null && cand > lvOf(base.l)) return { hw: { l: cand, nLast: countedLevels.length }, rose: true, from: base.l };
  return { hw: base, rose: false, from: base.l };
}

export interface CourseLevelView {
  /** The shown course level (the high-water); null with the fallback. */
  level: number | null;
  /** The majority level right now (internal; never shown when it differs from `level`). */
  computed: number | null;
  /** M8 fallback: practice but no majority → "First steps" (display only); no practice → "appears after…". */
  fallback: 'first-steps' | 'later' | null;
  /** "N of M areas": counted areas at or above the course level. */
  atLevel: number;
  counted: number;
  /** "To Level 3: 3 of the 5 areas needed are there"; null at the top. */
  bar: { next: number; have: number; need: number } | null;
}

/** §2.3 everything a course hero needs. `practised`: any practice in the course (for the M8 fallback). */
export function courseLevel(areas: Pick<AreaLevel, 'area' | 'status' | 'level' | 'outOfTrack'>[], hw: CourseHW | null, opts: { practised: boolean; gatedImprov?: boolean; top?: number }): CourseLevelView {
  const top = opts.top ?? LEVEL_TOP;
  const counted = areas.filter((a) => isCounted({ area: a.area, status: a.status, gated: opts.gatedImprov, course: (a as { course?: CourseId }).course, outOfTrack: !!a.outOfTrack }));
  const levels = counted.map((a) => a.level);
  const computed = majorityLevel(levels, undefined, top);
  const level = hw?.l ?? null;
  const fallback = level === null ? (opts.practised ? 'first-steps' : 'later') : null;
  const atLevel = level === null ? 0 : levels.filter((l) => lvOf(l) >= level).length;
  const next = level === null ? 0 : level + 1;
  const bar = next > top || !counted.length ? null : { next, have: levels.filter((l) => lvOf(l) >= next).length, need: majorityNeed(Math.max(counted.length, hw?.nLast ?? 0)) };
  return { level, computed, fallback, atLevel, counted: counted.length, bar };
}

// ---------------------------------------------------------------------------------------------------------------------
// Bar to next (SM §4.5; PM D3, U3; memory promotion-not-full-bars)

export const BAR_INTO_MAX = 0.95;
export const BAR_DRAW_MAX = 0.92;

export interface BarInput {
  /** The next tier the bar points to; null at the top (no bar). */
  next: number | null;
  have: number;
  need: number;
  /** Extra conditions that apply at `next` (keys, band, full click; Stage B checks) and how many are met. */
  conditions?: { apply: number; met: number };
  /** The stored `barHW[course:axis:next]` (never backward); reset when the rank rises (a new `next`). */
  barHW?: { next: number; into: number } | null;
  /** The shown level is the course top (the only place a bar may be full). */
  atTop?: boolean;
}
export interface BarView {
  next: number;
  have: number;
  need: number;
  /** 0 … 0.95 (or 1 at the top). */
  into: number;
  /** Width to draw, ≤ 0.92 below the top; null = do not draw (have = 0: "Next: T3 · 3 exercises", never "0 of N"). */
  drawn: number | null;
  /** The value to store back into `barHW`. */
  barHW: { next: number; into: number };
}

/** SM §4.5: into = (have + met) / (need + apply), ≤ 0.95, never backward; drawn ≤ 92 %; full only at the top. */
export function barView(b: BarInput): BarView | null {
  if (b.next === null) return null;
  const apply = b.conditions?.apply ?? 0;
  const met = Math.min(apply, b.conditions?.met ?? 0);
  const raw = b.need + apply > 0 ? (b.have + met) / (b.need + apply) : 0;
  let into = b.atTop ? Math.min(1, raw) : Math.min(BAR_INTO_MAX, raw);
  if (b.barHW && b.barHW.next === b.next) into = Math.max(into, b.barHW.into);
  const drawn = b.have <= 0 ? null : b.atTop ? into : Math.min(BAR_DRAW_MAX, into);
  return { next: b.next, have: b.have, need: b.need, into, drawn, barHW: { next: b.next, into } };
}

// ---------------------------------------------------------------------------------------------------------------------
// Placed vs reached (§1 Placed, §2.2)

/**
 * The hollow "Placed: Level N" marker shows only where the placement is above what is reached (or nothing is reached).
 * A placement never counts as a level, never awards (§2.8) and is never a level-up.
 */
export function placedMarker(level: number | null, placed: number | null): { show: boolean; tier: number | null } {
  if (placed === null) return { show: false, tier: null };
  return { show: level === null || placed > level, tier: placed };
}

// ---------------------------------------------------------------------------------------------------------------------
// Level-ups (§2.8)

/** §2.8: one record in `ax:<course>:log:level` (union by id, earliest `at` wins whole; never trimmed). */
export interface LevelUp {
  id: string;
  course: CourseId;
  /** Axis id, or '*' for a course rise. */
  area: string;
  /** The shown level before (−1 for none). */
  from: number;
  to: number;
  /** ISO time. */
  at: string;
  /** The learner's local date at `at`. */
  day: string;
  /** SPEC-MULTI-TRACK §4.1 item 4, §3.7: the track whose level or area row rose (a course with tracks). Absent = a shared
   *  (S) area, or a course without tracks: one record for every track. */
  track?: string;
  /** §2.8a a SUB-AREA's rise (`area` = its area): in its own log, `ax:<course>:log:sub`, never in the area log. */
  sub?: string;
  /** A sub-area level that was there before its rise could be a moment (the first write after the update): never shown. */
  quiet?: true;
  /** The moment was shown, on any device (a sub-area's only; an area's is kept per device). */
  shown?: true;
}

/** §2.8a a sub-area record's id: once per sub-area and level, ever. */
export const subUpId = (course: CourseId, area: string, sub: string, to: number): string => `${course}:${area}/${sub}:${to}`;

/** §2.8a merge of the sub-area log: as `mergeLevelUps` (the earliest record wins), and shown once is shown everywhere. */
export function mergeSubUps(a: readonly LevelUp[], b: readonly LevelUp[]): LevelUp[] {
  const all = [...a, ...b];
  const shown = new Set(all.filter((r) => r.shown).map((r) => r.id));
  return mergeLevelUps(all.map(({ shown: _s, ...r }) => r), []).map((r) => (shown.has(r.id) ? { ...r, shown: true as const } : r));
}

/** A record's id: one per course, area and level; a track's own rise carries its track (one moment per track, §3.7). */
export const levelUpId = (course: CourseId, area: string, to: number, track?: string): string => (track ? `${course}:${track}:${area}:${to}` : `${course}:${area}:${to}`);

/**
 * The level-up records of one derivation. `first` = the silent first derivation (§10.1 step 4): it writes nothing.
 * A jump writes one record for the top level with `from` below it.
 */
export function levelUpsFor(i: {
  course: CourseId;
  before: Record<string, number | null>;
  after: Record<string, number | null>;
  courseBefore: number | null;
  courseAfter: number | null;
  at: string;
  day: string;
  first?: boolean;
  /** SPEC-MULTI-TRACK: the track of this derivation; its course rise and its area rises carry it, except the areas in
   *  `sharedAreas` (S areas: the same in every track, one record without a track). */
  track?: string;
  sharedAreas?: readonly string[];
}): LevelUp[] {
  if (i.first) return [];
  const out: LevelUp[] = [];
  const tr = (area: string): { track?: string } => (i.track && !(i.sharedAreas ?? []).includes(area) ? { track: i.track } : {});
  for (const [area, to] of Object.entries(i.after)) {
    const from = lvOf(i.before[area]);
    if (to !== null && to > from) out.push({ id: levelUpId(i.course, area, to, tr(area).track), course: i.course, area, from, to, at: i.at, day: i.day, ...tr(area) });
  }
  if (i.courseAfter !== null && i.courseAfter > lvOf(i.courseBefore)) {
    out.push({ id: levelUpId(i.course, '*', i.courseAfter, tr('*').track), course: i.course, area: '*', from: lvOf(i.courseBefore), to: i.courseAfter, at: i.at, day: i.day, ...tr('*') });
  }
  return out;
}

/** §2.8 merge: union by id; on the same id the record with the earliest `at` wins whole. Idempotent and order-free. */
export function mergeLevelUps(a: readonly LevelUp[], b: readonly LevelUp[]): LevelUp[] {
  const m = new Map<string, LevelUp>();
  for (const r of [...a, ...b]) {
    const cur = m.get(r.id);
    if (!cur || r.at < cur.at || (r.at === cur.at && JSON.stringify(r) < JSON.stringify(cur))) m.set(r.id, r);
  }
  return [...m.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : x.id < y.id ? -1 : 1));
}

export const LEVEL_UP_XP = 100;

export interface LevelUpRewards {
  /** Area rises to Level ≥ 1: one moment each, for the top level of a jump (§6.11). */
  moments: LevelUp[];
  /** Area rises to Level 0, and a course rise caused only by them: SessionEnd lines (D5). */
  sessionLines: LevelUp[];
  /** The course rise, as a line on the moment (or a SessionEnd line when only Level 0 rises caused it). */
  courseLine: LevelUp | null;
  /** +100 per area moment not yet paid (`paid` = ids already paid, once per area and level); a course rise earns 0. */
  xp: number;
  /** Momentum promotions: area level-ups of Level ≥ 1; a course rise counts 0 (M9). */
  momentum: number;
}

/** §2.8 rewards (D5, M9, m19). Placement changes never reach here (they are not level-ups). */
export function levelUpRewards(records: readonly LevelUp[], paid: ReadonlySet<string> = new Set()): LevelUpRewards {
  const area = records.filter((r) => r.area !== '*');
  const moments = area.filter((r) => r.to >= 1);
  const sessionLines = area.filter((r) => r.to < 1);
  const course = records.find((r) => r.area === '*') ?? null;
  // (a sub-area's rise is a moment without XP: SPEC-XP X4 pays it once the XP switch is on)
  const xp = moments.filter((r) => !r.sub && !paid.has(r.id)).length * LEVEL_UP_XP;
  if (course && !moments.length) sessionLines.push(course);
  return { moments, sessionLines, courseLine: course, xp, momentum: moments.filter((r) => !r.sub).length };
}

// ---------------------------------------------------------------------------------------------------------------------
// Grade hint (§2.4)

export type HintBoard = 'ABRSM' | 'RSL' | 'RSL Vocals' | 'ABRSM aural';
export interface GradeHint {
  board: HintBoard;
  /** '1', '2–3', … '8', 'Diploma', '8+'. */
  grade: string;
  /** Ear: "Covers the aural content of ABRSM N" (a content claim, never "≈"). */
  covers: boolean;
}
const HINT_GRADES = ['', '1', '2–3', '4', '5', '6', '7', '8'];

/**
 * §2.4 (piano and guitar, owner 2026-12-13): Level N ≈ ABRSM N, Level 1–8; the other boards keep their table; Level 0 has no hint. The Ear hint is hidden until both
 * the tier's [S] syllabus basis and the EI reliability gate hold (A-EI-3, m18); pass `ear.syllabus` and `ear.reliable`.
 */
export function gradeHint(course: CourseId, level: number | null, ear?: { syllabus: boolean; reliable: boolean }): GradeHint | null {
  if (level === null || level < 1) return null;
  if (course === 'ear') {
    if (!ear?.syllabus || !ear.reliable) return null;
    return { board: 'ABRSM aural', grade: level >= 8 ? '8+' : HINT_GRADES[level], covers: true };
  }
  const { syllabus, topTier } = COURSE_DEFS[course];
  if (level > topTier && topTier < LEVEL_TOP) return null;
  if (syllabus !== 'ABRSM') return { board: syllabus, grade: level >= 8 ? '8+' : HINT_GRADES[level], covers: false };
  // owner 2026-12-13: Level N reads "≈ ABRSM N", as the checked piece labels (pieceLabels.ts) already map Grade N to Level N
  return { board: 'ABRSM', grade: level > 8 ? 'Diploma' : String(Math.floor(level)), covers: false };
}

// ---------------------------------------------------------------------------------------------------------------------
// AreaRec and the `course_levels` v2 payload (§2.10, §10.2 step 2)

export interface AreaRec {
  l?: number;
  i?: number;
  p?: number;
  v?: 1;
  u?: string;
}

/** §2.10: `v` (provisional) on instrument areas only; `p` only above `l` (the cleaner drops p ≤ l); `i` ≤ 0.95. */
export function areaRecOf(a: AreaLevel): AreaRec {
  const r: AreaRec = {};
  if (a.level !== null) r.l = a.level;
  if (a.bar && a.bar.have > 0) r.i = Math.round(Math.min(BAR_INTO_MAX, a.bar.into) * 100) / 100;
  if (a.placed !== null && (a.level === null || a.placed > a.level)) r.p = a.placed;
  if (a.provisional && a.course !== 'ear') r.v = 1;
  if (a.lastUp) r.u = a.lastUp.slice(0, 10);
  return r;
}

/** `course_levels` v2: `{ [course]: { l?, u?, a: { [axis]: AreaRec } } }` (§2.10). Counted and uncounted areas alike. */
/** One course's (or one track's) `{ l?, u?, a }`. */
export interface LevelRec {
  l?: number;
  u?: string;
  a: Record<string, AreaRec>;
}
/** `course_levels` v3 per course (SPEC-MULTI-TRACK §4.3): v2's `{ l?, u?, a }` (a course with tracks: the higher track's,
 *  for old app versions only), plus `s` (the S level) and `t` (each track's own record, in the learner's order). */
export interface CourseLevelRecV3 extends LevelRec {
  s?: number;
  t?: Record<string, LevelRec>;
  /** The learner's track order (main first): `t` is a JSON object, whose key order the server's jsonb does not keep. */
  o?: string[];
}
export interface PayloadCourse {
  course: CourseId;
  level: number | null;
  lastUp?: string | null;
  areas: AreaLevel[];
  /** A course with tracks: the S level and each track's own (in the learner's order). */
  shared?: number | null;
  tracks?: { track: string; level: number | null; lastUp?: string | null; areas: AreaLevel[] }[];
}
const levelRec = (level: number | null, lastUp: string | null | undefined, areas: readonly AreaLevel[]): LevelRec => {
  const a: Record<string, AreaRec> = {};
  for (const ar of areas) a[ar.area] = areaRecOf(ar);
  return { ...(level !== null ? { l: level } : {}), ...(lastUp ? { u: lastUp.slice(0, 10) } : {}), a };
};
export function courseLevelsPayload(courses: PayloadCourse[]): Record<string, CourseLevelRecV3> {
  const out: Record<string, CourseLevelRecV3> = {};
  for (const c of courses) {
    const t = c.tracks?.length ? Object.fromEntries(c.tracks.map((x) => [x.track, levelRec(x.level, x.lastUp, x.areas)])) : null;
    out[c.course] = { ...levelRec(c.level, c.lastUp, c.areas), ...(c.shared != null ? { s: c.shared } : {}), ...(t ? { t, o: c.tracks!.map((x) => x.track) } : {}) };
  }
  return out;
}
