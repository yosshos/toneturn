// The new daily workout, slice 1 (docs/BUILD-DA-SLICE-1.md; docs/SPEC-DAILY-ALLOCATION.md v16.5 = DA, with
// docs/SPEC-PROGRESS-MODEL.md v12.6 = PM). Pure: the pace and its presets, the dose quota, the recommended minimum,
// the split of today's minutes by skill area (floors, the level-gap term, the rotation at sub-daily paces), the session
// order and the game-block rule. Every pick goes through the one offer gate (src/engine/offer/gate.ts) in
// src/ui/dailyPlan.ts, which builds the blocks.

import { GAP_CAP, GAP_PER_LEVEL, gapShares } from './variation/rank';
import { COURSE_IDS, type CourseId } from './courses';
import { areasOf, legacyAreaId } from './areaMap';
import { reviewMinutes, warmMinutes } from './workout2';
import { checkCarriers, CHECK_SHARE, pickBudget, pickUnits, pieceLinkBonuses, type BudgetCand, type PieceLinkLike, type UnitCand } from './drills/select';
import { activeTilt, TILT_MAX, type TiltAnswer } from './aiTilt';
import { countNoun } from './plural';
import { weekStartOf } from './streak';
import { courseTrackIds, defaultTrackOf, hasTracks } from './styles';
import { sharedAreaIds, subOf } from './subAreas';
import { ladderRankOf } from './practice/keySets';
import { COLD_GAP_MS } from './measureSession';
import { COURSE_DEFS, type CourseDay, type DayPresets } from './registry';

// ---------------------------------------------------------------- courses and their tracks (DA §3.3, SPEC-WORKOUT-SUBAREA §2.1)

/** The courses the daily plan plans: every course (owner rule "one shared engine per concern", 2026-12-20: the one
 *  planner). A candidate source hosts their segments (src/ui/dailyPlan.ts): the key × exercise matrix on keys, guitar
 *  and bass; the vocal levels on voice (SPEC-VOICE-2 §4.4); the drum families on drums; the Ear topic levels (EAR_TIER)
 *  on Ear. */
export const DA_COURSES: readonly CourseId[] = COURSE_IDS;
export const daSupported = (c: CourseId | string | undefined | null): boolean => !!c && (DA_COURSES as readonly string[]).includes(c);
/**
 * SPEC-VOICE-2 §4.4 release gate: ON since the owner decided the voice presets (2026-12-06, DA §5.1): daily jazz / pop 25,
 * classical 30; 3× 5 × 20; 1× 3 × 15. With them every voice area holds its weekly count in the harness
 * (tests/voice2Da.test.ts DA-COV-1…3, no release blockers left). Off would keep voice on the classic workout.
 */
export const VOICE_DA_ON = true;

/**
 * SPEC-WORKOUT-SUBAREA §2.1 (owner 2026-12-18: one workout engine for every course): the tracks the plan splits a
 * course's minutes over. A course with a track table (the piano): the learner's tracks (`tracksOf(…).tracks`), the
 * default track when none is given. A course without one: exactly one track — its chosen preset row (registry `rows`,
 * §9.2, the first by default), or the course id when it has no rows (nothing names, shows or branches on it).
 */
export function planTracksOf(course: CourseId, tracks?: readonly string[]): string[] {
  const own: readonly string[] = courseTrackIds(course);
  // a course with neither a track table nor preset rows (drums, Ear): one row, the course itself
  if (!own.length) return [course];
  // only the course's own tracks / rows (no pop track on the piano, SPEC-TRACKS v0.3); a row course plans one row
  const known = [...new Set((tracks ?? []).filter((t) => own.includes(t)))];
  if (!hasTracks(course)) return [known[0] ?? defaultTrackOf(course) ?? own[0]];
  return known.length ? known : [defaultTrackOf(course) ?? own[0]];
}

// ---------------------------------------------------------------- paces (DA §5.1, §5.4, §8)

export type PaceLabel = 'daily' | '3x' | '1x' | 'custom';
/** DA §8: stored per course. `sessions` = practice sessions a week; `minutes` = the session length. */
export interface Pace {
  label: PaceLabel;
  sessions: number;
  minutes: number;
}
/** DA §5.1 presets for the instrument, Voice and Ear courses (sessions × minutes), per track row (SPEC-WORKOUT-SUBAREA
 *  §9.2: a course's presets are its rows; `row` = the learner's chosen row, tracksOf(…).tracks[0]). */
export function presetsOf(course: CourseId, row?: string): DayPresets {
  const { byTrack, ...own }: CourseDay = COURSE_DEFS[course].day;
  return (row ? byTrack?.[row] : undefined) ?? { daily: own.daily, x3: own.x3, x1: own.x1 };
}
export function presetPace(course: CourseId, label: Exclude<PaceLabel, 'custom'>, row?: string): Pace {
  const p = presetsOf(course, row);
  if (label === 'daily') return { label, sessions: 7, minutes: p.daily };
  const [sessions, minutes] = label === '3x' ? p.x3 : p.x1;
  return { label, sessions, minutes };
}
/** A plan equal to a preset is that preset (DA §3.1: "a Custom plan equal to a preset is planned exactly as that preset"). */
export function labelOf(course: CourseId, sessions: number, minutes: number, row?: string): PaceLabel {
  for (const l of ['daily', '3x', '1x'] as const) {
    const p = presetPace(course, l, row);
    if (p.sessions === sessions && p.minutes === minutes) return l;
  }
  return 'custom';
}
const clampSessions = (n: number) => (Number.isFinite(n) ? Math.max(3, Math.min(7, Math.round(n))) : 7);
const clampMinutes = (n: number) => (Number.isFinite(n) ? Math.max(5, Math.min(180, Math.round(n / 5) * 5)) : 30);
/**
 * The active course's pace (DA §8): its own stored entry; else migrated once from the old global settings — an absent
 * value is the course's daily preset (not progress.ts's "absent = 5 days", which would make a learner who never chose
 * a pace Custom 5 × 30). `minutes` follows the day's length when the learner changed it on Today.
 */
export function paceOf(stored: Partial<Record<string, Pace>> | undefined, course: CourseId, legacy: { dailyMinutes?: number; practiceDays?: number } = {}, row?: string): Pace {
  const own = stored?.[course];
  const daily = presetPace(course, 'daily', row);
  const sessions = clampSessions(own?.sessions ?? legacy.practiceDays ?? daily.sessions);
  const minutes = clampMinutes(legacy.dailyMinutes ?? own?.minutes ?? daily.minutes);
  return { label: labelOf(course, sessions, minutes, row), sessions, minutes };
}
/** DA §8 / TV §4.2: the streak's weekly target from the pace — daily = every day (stored as absent), else its sessions. */
export const streakTargetOf = (p: Pace): number | undefined => (p.sessions >= 7 ? undefined : Math.max(3, Math.min(6, p.sessions)));

// ---------------------------------------------------------------- the dose quota (DA §3.1, §4.2 rule 6)

export type DoseClass = 'daily' | '3x' | '1x';
export interface DoseQuota {
  cls: DoseClass;
  /** Time / Touch doses a week (the 1× class alternates them: one dose a week in all). */
  time: number;
  touch: number;
}
/** The doses a course has: piano Time + Touch, guitar Time only; Time is an area of its own elsewhere. */
export const doseKinds = (course: CourseId): readonly ('time' | 'touch')[] => COURSE_DEFS[course].day.doses;
/**
 * DA §3.1 `doseQuota(course, sessions, minutes)`: the daily class from 7 sessions of the daily-from length (2 + 2 a
 * week), the 3× class from 5 sessions of the 3× length (1 + 1), else the 1× class (Time and Touch alternate weekly by
 * the week index, one dose a week in all; a course with only Time gets Time every week). `week`: the week index.
 */
export function doseQuota(course: CourseId, sessions: number, minutes: number, week = 0, row?: string): DoseQuota {
  const kinds = doseKinds(course);
  const p = presetsOf(course, row);
  const cls: DoseClass = sessions >= 7 && minutes >= p.daily ? 'daily' : sessions >= 5 && minutes >= p.x3[1] ? '3x' : '1x';
  const per = cls === 'daily' ? 2 : 1;
  if (!kinds.length) return { cls, time: 0, touch: 0 };
  if (cls !== '1x' || kinds.length === 1) return { cls, time: kinds.includes('time') ? per : 0, touch: kinds.includes('touch') ? per : 0 };
  const touchTurn = ((week % 2) + 2) % 2 === 1;
  return { cls, time: touchTurn ? 0 : 1, touch: touchTurn ? 1 : 0 };
}

// ---------------------------------------------------------------- the recommended minimum (DA §5.4)

export const recommendedMinimum = (course: CourseId, row?: string): { sessions: number; minutes: number } => ({ sessions: 5, minutes: presetsOf(course, row).x3[1] });
export const dailyFrom = (course: CourseId, row?: string): number => presetsOf(course, row).daily;

/**
 * The weekly count each area gets at a pace (DA §5.1 / §5.4 `projectWeek`): a preset's measured count (7 / 3 / 1);
 * otherwise an estimate from the plan's room — the areas a session holds at their floors after the fixed cost, times
 * the sessions, shared over the areas (slice 1's stand-in for the 12-week projection; docs/BUILD-DA-SLICE-1.md).
 */
export function projectWeek(course: CourseId, sessions: number, minutes: number, row?: string): number {
  const l = labelOf(course, sessions, minutes, row);
  if (l === 'daily') return 7;
  if (l === '3x') return 3;
  if (l === '1x') return 1;
  const ax = axesOf(course, row ? [row] : undefined).filter((a) => !a.dose);
  const floors = ax.reduce((n, a) => n + a.floor, 0);
  // the fixed cost on a typical day: a review of 2–4 minutes and the overhead
  const fixed = Math.min(4, Math.max(2, Math.round(minutes * 0.1))) + Math.ceil(0.25 * ax.length);
  if (minutes - fixed >= floors) return sessions;
  const avg = floors / ax.length;
  const perSession = Math.max(1, Math.floor((minutes - fixed) / avg));
  return Math.floor((perSession * sessions) / ax.length);
}
/**
 * DA §5.4 `belowMinimum`: some area comes fewer than 3 times a week, or (a course with doses) the plan's dose quota is
 * the 1× class. Never blocks a choice; it only decides whether the minimum line shows.
 */
export function belowMinimum(course: CourseId, p: Pick<Pace, 'sessions' | 'minutes'>, row?: string): boolean {
  if (projectWeek(course, p.sessions, p.minutes, row) < 3) return true;
  return doseKinds(course).length > 0 && doseQuota(course, p.sessions, p.minutes, 0, row).cls === '1x';
}

// ---------------------------------------------------------------- areas and base shares (DA §3.3)

/** How an area's segment is hosted in slice 1. */
export type AxisHost = 'matrix' | 'improv' | 'repertoire' | 'sight' | 'family';
export interface AxisDef {
  /** The area id (areaMap.ts AREA_MAP), Repertoire included (a ledger line, never ranked). */
  id: string;
  /** Base share, % (DA §3.3, per track). */
  share: number;
  /** DA §1 floors: 3 content, 2 By ear / Sight-reading, 4 classical Repertoire. */
  floor: number;
  host: AxisHost;
  /** Time / Touch on piano: a dose line, never a segment (DA §3.4). */
  dose?: 'time' | 'touch';
}
/**
 * The course's areas with their shares. Shares are percentages of the content minutes; rows, order, floors and hosts are
 * the area map's (`AREA_MAP[course][i].da`, SKILLS-FIX §2.3). Only the courses the daily plan wires (DA_COURSES): the
 * drums and Ear rows are planned too (2026-12-20). `hostOf`: the course source's hosts (SPEC-VOICE-2 §4.4; `daPlan` passes `source.hostOf`).
 * The shares are per track (SPEC-WORKOUT-SUBAREA §2.2 `da.share: Record<TrackId, number>`, §3 item 2): the learner's
 * tracks (`planTracksOf`) share the minutes equally — each area's share is the mean of its tracks' columns, so the S
 * areas' minutes are shared and the V and O minutes split half and half between two tracks (Comping and Improvisation,
 * O-jazz, get half the jazz column; Repertoire half the classical one). A course without a track table has one track:
 * the identity.
 * SPEC-MULTI-TRACK §3.1 (MT7): with `trackWeights` (leadTrack.ts leadWeights: the session's lead track ~70 %) the
 * areas that are not shared-only weigh the tracks' columns by them; the S-only areas (Technique, Touch) keep the equal
 * mean — S minutes are in every session, unchanged.
 */
export function axesOf(course: CourseId, tracks?: readonly string[], hostOf?: (id: string) => AxisHost, trackWeights?: Partial<Record<string, number>>): AxisDef[] {
  if (!daSupported(course)) return [];
  const ts = planTracksOf(course, tracks);
  const sOnly = ts.length > 1 && trackWeights ? new Set(sharedAreaIds(course)) : null;
  const wSum = ts.reduce((n, g) => n + (trackWeights?.[g] ?? 0), 0);
  return areasOf(course)
    .map((a): AxisDef => {
      const t = a.da.share;
      const col = (g: string) => t[g] ?? 0;
      const share = sOnly && wSum > 0 && !sOnly.has(a.id) ? ts.reduce((n, g) => n + col(g) * ((trackWeights?.[g] ?? 0) / wSum), 0) : ts.reduce((n, g) => n + col(g), 0) / ts.length;
      return { id: a.id, share, floor: a.da.floor, host: hostOf ? hostOf(a.id) : a.da.host, ...(a.da.dose ? { dose: a.da.dose } : {}) };
    })
    .filter((a) => a.share > 0);
}

// ---------------------------------------------------------------- the coach's tilt in the new plan (aiTilt.ts)

type TiltArea = 'improv' | 'technique';
/**
 * The coach's accepted weekly tilt as the new plan reads it (owner 2026-12-11; was out of scope in BUILD-DA-SLICE-1).
 * The classic tilt moves the improvisation share of the drills + improvisation time by ±5 / ±10 points (aiTilt.ts,
 * TILT_STEP / TILT_MAX); here the same: `area` gains `points` of the Technique + Improvisation time, `from` gives them.
 * `share` = the gaining area's part of that pair before → after (%, from the areas' base shares). `minutes` = what
 * today's allocation actually moved (0 when the giving area is not planned today or is at its floor). `reason` = the
 * measured fact the learner accepted (when it was kept with the answer).
 */
export interface DaTilt {
  area: TiltArea;
  from: TiltArea;
  points: number;
  share: { before: number; after: number };
  minutes: number;
  reason: { en: string; he: string } | null;
}
/**
 * The tilt over the course's areas (pure): null without a tilt or without both areas (classical piano has no
 * Improvisation area), else the pair's shares before → after. `frac` is what `allocate` moves (≤ TILT_MAX).
 */
export function daTiltPlan(axes: readonly Pick<AxisDef, 'id' | 'share'>[], tilt: number, reason: { en: string; he: string } | null = null): { gain: TiltArea; give: TiltArea; frac: number; tilt: Omit<DaTilt, 'minutes'> } | null {
  const t = Number.isFinite(tilt) ? Math.max(-TILT_MAX, Math.min(TILT_MAX, tilt)) : 0;
  const imp = axes.find((a) => a.id === 'improv' && a.share > 0);
  const tech = axes.find((a) => a.id === 'technique' && a.share > 0);
  if (!t || !imp || !tech) return null;
  const gain: TiltArea = t > 0 ? 'improv' : 'technique';
  const give: TiltArea = t > 0 ? 'technique' : 'improv';
  const base = (100 * (gain === 'improv' ? imp.share : tech.share)) / (imp.share + tech.share);
  const frac = Math.abs(t);
  const points = Math.round(frac * 100);
  return { gain, give, frac, tilt: { area: gain, from: give, points, share: { before: Math.round(base), after: Math.round(Math.min(100, base + points)) }, reason } };
}
/**
 * The tilt the new plan uses today: this ISO week's accepted answer only (aiTilt.activeTilt — a tilt expires with its
 * week; a declined or a last week's answer is 0), with the measured reason the learner accepted.
 */
export function daTiltOf(a: TiltAnswer | null | undefined, today: string): { tilt: number; reason: { en: string; he: string } | null } {
  const tilt = activeTilt(a, today);
  return { tilt, reason: tilt && a?.reasons?.length ? a.reasons[0] : null };
}
const TILT_NAME: Record<TiltArea, string> = { improv: 'Improvisation', technique: 'Technique' };
/** The suggestion's line (Today / Insights card): the gaining area's part of the Technique + Improvisation time. Area
 *  names stay English (in an isolate in Hebrew). */
export function daTiltShareLine(t: Pick<DaTilt, 'area' | 'share'>): { en: string; he: string } {
  const n = TILT_NAME[t.area];
  return {
    en: `This week: ${n} ${t.share.before}% → ${t.share.after}% of the Technique and Improvisation time`,
    he: `השבוע: ⁨${n}⁩ ⁦${t.share.before}% → ${t.share.after}%⁩ מזמן ה־\u2068Technique\u2069 וה־\u2068Improvisation\u2069`,
  };
}
/** The plan card's reason line for an accepted tilt: the change today, then the measured fact behind it. */
export function daTiltLine(t: DaTilt): { en: string; he: string } {
  const n = TILT_NAME[t.area];
  const en = `The coach's suggestion this week: ${n} +${countNoun(t.points, 'points', 'en')}${t.minutes > 0 ? ` (+${t.minutes} min today)` : ''}.${t.reason ? ` ${t.reason.en}` : ''}`;
  // Hebrew: no plus signs or brackets around the numbers (they flip in a right-to-left line)
  const he = `הצעת המאמן לשבוע: \u2068${n}\u2069 מקבל עוד ${countNoun(t.points, 'נקודות', 'he')}${t.minutes > 0 ? (t.minutes === 1 ? ', דקה נוספת היום' : `, עוד ${t.minutes} דק׳ היום`) : ''}.${t.reason ? ` ${t.reason.he}` : ''}`;
  return { en, he };
}

// ---------------------------------------------------------------- the game-block rule (DA §4.2 rule 8)

/**
 * DA §4.2 rule 8 (PM M1 / M6): a `game` block exists only in Ear and Voice sessions from 30 minutes, at most one a day,
 * hosting part of one segment when the game part gets ≥ 3 minutes beside a non-game part that feeds the area by count
 * (Ear 2 min, Voice 3 min): a segment of ≥ 5 (Ear) / ≥ 6 (Voice). Instrument plans never have a game block. Returns the
 * game minutes (0 = none).
 */
export function gameBlockMinutes(course: CourseId, T: number, segment: number, gameAlready = false): number {
  const nonGame = COURSE_DEFS[course].day.beforeGame;
  if (gameAlready || T < 30 || nonGame === null) return 0;
  const g = segment - nonGame;
  return g >= 3 ? g : 0;
}

// ---------------------------------------------------------------- coverage-first picks (the matrix-hosted segments)

/** A matrix cell as the picker sees it (src/ui/dailyPlan.ts builds these from keyMatrix's cells). */
export interface CandCell {
  key: string;
  axis: string;
  /** The cell's family (no two blocks of a session share one). */
  fam?: string;
  /** The cell's drill level (a piece link's stage choice, select.ts pieceLinkBonuses); absent = the family's. */
  level?: string;
  rung: string;
  root: number;
  group: 'major' | 'minor';
  /** Teaching order inside the key. */
  i: number;
  /** The one offer gate's verdict for this cell (src/engine/offer/gate.ts canOffer, selector 'da.coverage'). */
  offered: boolean;
  /** 0 never played, 1 working, 2 closed. */
  s: 0 | 1 | 2;
  share: number;
  last: string;
  minutes: number;
  cool?: boolean;
  /** A closed cell's review date. */
  due?: string;
  /** Below the family's placed / tested start level (drillStart): counted as covered, so it is not picked first. */
  placed?: boolean;
  /** Days this week it was played (the engine's week coverage); absent = 0. */
  week?: number;
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: an unconfirmed ("Not yet checked") step — how many unconfirmed steps its clean take
   *  confirms (select.ts SelectCand.confirm). It stays a candidate below the placed start: a quick confirmation take. */
  confirm?: number;
  /** The cell's content level (practice/planStep.ts: "Too hard" / "Too easy" compare the levels a unit is planned at). */
  tier?: number;
  /** On a "Too hard" / "Too easy" step with no other level: the cell is played in its basic / full form (ui/todayTech.ts formCell). */
  form?: 'basic' | 'full';
  /** The cell's content level against its sub-area's gate (tier − gate; src/ui/dailyPlan.ts): 1 = the frontier (the
   *  sub-area's level + 1), 0 = at the level, < 0 below it. Absent: a course or cell with no sub-area gate. */
  lvl?: number;
  /** Owner 2026-12-20 (confirm by the harder step): the unconfirmed steps (level ids) a clean take of this cell confirms. The cell
   *  carries them: picked, it replaces a separate low take of each (CARRIER_NEED, pickCells). */
  carries?: readonly string[];
  /** Owner 2026-12-22: at its target, still owes checks and back for one (keyMatrix `need.check`): it leads its area's block. */
  check?: boolean;
  /** The cell's items when another cell holds the very same ones (keyMatrix.ts sharedMaterial: an exercise with no minor form
   *  of its own in its minor row, a keyless one in every key): a plan takes one of them, never a second. Absent: its own. */
  mat?: string;
}
/** The frontier: an offered open cell (never played or in progress) above its sub-area's level. */
export const isFrontier = (c: Pick<CandCell, 'offered' | 's' | 'lvl' | 'cool'>): boolean => c.offered && !c.cool && c.s < 2 && (c.lvl ?? 0) >= 1;
/** §6.6: a confirmation take's minutes in a block's budget (one take, its count-in and line). */
export const CONFIRM_TAKE_MINUTES = 1;
/**
 * The frontier rules (owner 2026-12-20, "never hold back an advanced player"; docs/AUDIT-AREA-LEVEL-FRONTIER-2026-12-20.md §C).
 * The items served to move a learner up come from the frontier of each sub-area: its open cells at the sub-area's level + 1
 * (`CandCell.lvl` ≥ 1). While a block's pool holds any:
 *  - due reviews of closed cells take at most REVIEW_SHARE_WITH_FRONTIER of the block's minutes. Spaced review still
 *    happens (a third is more than the retention need of a closed cell, which is one take a few weeks apart), only not instead
 *    of progress: an earned-L3 learner was served 91 % below his level, every cell a due review;
 *  - the placed-known filler (cells below the tested start, known) is KNOWN_FILL_WITH_FRONTIER minutes: none;
 *  - a frontier cell's need rises by FRONTIER_NEED (about the gap between a never-played cell, ~1.0, and a due closed
 *    cell, ~0.55, so the frontier outranks the review inside the open group).
 * Leftover minutes (the pool's open cells exhausted) still go to the reviews, so a block is never short. Guesses, calibrated
 * with the frontier test (tests/dailyFrontier.test.ts), never a pass rule.
 */
export const REVIEW_SHARE_WITH_FRONTIER = 0.3;
export const KNOWN_FILL_WITH_FRONTIER = 0;
export const FRONTIER_NEED = 0.3;
/**
 * Confirm by the harder step (owner 2026-12-20, SPEC-LEVEL-TEST-ADAPTIVE §6.6): an unchecked step is confirmed by a clean take of
 * a step that builds on it, so an open frontier cell that carries some is worth this much more (a guess: a cell and its low
 * confirmation takes together beat a plain frontier cell, never a due-and-weak one) and the low takes it covers are not served.
 */
export const CARRIER_NEED = 0.15;
/** Owner 2026-12-20 (brief point 3): between a failed round and its retry, a cell of an item that failed (roundPlan.ts
 *  `roundFocusOf`) gets this much extra need — more than the frontier's, so the failed items lead their block (a guess,
 *  never a pass rule). */
export const ROUND_FOCUS_NEED = 0.4;
/** The key of the week (a product rule, SPEC-DAILY-WORKOUT): its cell gets this much extra need in the one engine. */
export const WEEK_KEY_BONUS = 0.25;

/**
 * Which cells an area's block holds today: the one selection engine's answer (select.ts pickBudget, owner 2026-12-08:
 * the workout composes blocks and asks the engine). Eligibility stays here (the product rules): the area's cells the offer
 * gate allowed (`offered`), not resting (`cool`), a closed cell only when its review is due today. The rest is the
 * engine's need: mastery gap (closed, or placed below the tested start, = known), days since played, the week's visits;
 * one cell per exercise a round; at most one never-played cell while others are left; the key of the week a bonus.
 * Returns the cell keys in pick order.
 */
/** The cells pickCells draws from: the area's offered, not resting, a closed one only when due today. A cell below the
 *  placed / tested start stays in the pool (owner 2026-12-18: nothing leaves the pool): known (gap 0) and counted as
 *  played today, so it joins only when the block has minutes left after the area's open work; an unconfirmed one is a
 *  quick confirmation take (§6.6, capped by the one selector). */
export function cellPool(cands: readonly CandCell[], axis: string, day?: string): CandCell[] {
  const end = day ? `${day}T23:59:59.999Z` : '';
  return cands.filter((c) => c.axis === axis && c.offered && !c.cool && (c.s < 2 || (!!end && (c.due ?? '') <= end)));
}
/** §2.9 (c): the piece links' extra need over a pool of cells (key → bonus): the closest stage of each link (select.ts). */
export const cellPieceBonuses = (pool: readonly CandCell[], links: readonly PieceLinkLike[] | undefined): Map<string, number> =>
  pieceLinkBonuses(
    links,
    pool.map((c) => ({ id: c.key, ...(c.fam !== undefined ? { fam: c.fam } : {}), root: c.root, minor: c.group === 'minor', ...(c.level !== undefined ? { level: c.level } : {}) })),
  );

/** §4.10 an area's open cells as planning units (the sub-area; a course without a sub-area table: the area itself):
 *  visits this window, due, played in the last session, sessions waited (days stand in until coverage is by sessions). */
export function cellUnits(cells: readonly CandCell[], axis: string, today: string, levels?: Readonly<Partial<Record<string, { level: number; next: number }>>>): { byUnit: Map<string, CandCell[]>; units: UnitCand[] } {
  const unitOfCell = (c: CandCell): string => subOf(c.rung) ?? axis;
  const byUnit = new Map<string, CandCell[]>();
  for (const c of cells) (byUnit.get(unitOfCell(c)) ?? byUnit.set(unitOfCell(c), []).get(unitOfCell(c))!).push(c);
  const end = `${today}T23:59:59.999Z`;
  const dayN = (d: string) => Math.floor(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) / 86_400_000);
  const units: UnitCand[] = [...byUnit].map(([id, cs]) => {
    const last = cs.reduce((m, c) => ((c.last ?? '').slice(0, 10) > m ? (c.last ?? '').slice(0, 10) : m), '');
    const since = last ? dayN(today) - dayN(last) : undefined;
    // §4.1's level term: the unit's level L_u and its area's next level (src/ui/dailyPlan.ts `unitLevels`): a unit behind
    // what its area needs next is weak, one ahead of it is not
    const lv = levels?.[id];
    return { id, ...(lv ? { level: lv.level, next: lv.next } : {}), visits: Math.max(0, ...cs.map((c) => c.week ?? 0)), ...(cs.some((c) => c.s === 2 && (c.due ?? '') <= end) ? { due: true } : {}), ...(since !== undefined && since <= 1 ? { recent: true } : {}), ...(since !== undefined ? { since } : {}) };
  });
  return { byUnit, units };
}

/**
 * The block's cells (pickCellsOnce), and one exercise in one key is one cell (2026-12-25, the repeats simulation): two cells with
 * the very same items (CandCell.mat: an exercise with no minor form of its own in its major and its minor row, a keyless one
 * in every key) are never both in a block. The first one picked stands; its twins leave the pool and the block is picked again,
 * so its minutes stay full. A block that picked no twins is exactly pickCellsOnce's.
 */
export function pickCells(cands: readonly CandCell[], axis: string, minutes: number, o: { weekRoot?: number | null; weekGroup?: 'major' | 'minor'; day?: string; /** SPEC-REPERTOIRE-READING §2.9 (c): the pieces in progress' drill links (extra need, select.ts). */ pieceLinks?: readonly PieceLinkLike[]; /** The level-gap term (owner 2026-12-17 late): each sub-area's share (practice/subGate.ts subGapShares). */ subGap?: Partial<Record<string, number>>; /** §6.6: the confirmation takes this block may still hold (the session's confirmCap less those planned). */ confirmMax?: number; /** §4.1's level term: each sub-area's level L_u and its area's next level (src/ui/dailyPlan.ts unitLevels). */ unitLevels?: Readonly<Partial<Record<string, { level: number; next: number }>>>; /** Owner 2026-12-20: the items a failed round missed (roundPlan.ts roundFocusOf): ROUND_FOCUS_NEED each. */ roundFocus?: ReadonlySet<string> } = {}): string[] {
  let pool = cands;
  let ids: string[] = [];
  for (let n = 0; n < 8; n++) {
    ids = pickCellsOnce(pool, axis, minutes, o);
    const matOf = new Map(pool.map((c) => [c.key, c.mat]));
    const seen = new Set<string>();
    const twins = new Set<string>();
    for (const id of ids) {
      const m = matOf.get(id);
      if (!m) continue;
      if (seen.has(m)) twins.add(id);
      else seen.add(m);
    }
    if (!twins.size) return ids;
    const kept = new Set(ids.filter((id) => !twins.has(id)));
    pool = pool.filter((c) => !c.mat || !seen.has(c.mat) || kept.has(c.key));
  }
  // (not met in practice: the last pick, its twins left out)
  const seen = new Set<string>();
  return ids.filter((id) => {
    const m = cands.find((c) => c.key === id)?.mat;
    return !m || (!seen.has(m) && !!seen.add(m));
  });
}
/** One pick of a block's cells (pickCells keeps one cell of each material). */
function pickCellsOnce(cands: readonly CandCell[], axis: string, minutes: number, o: { weekRoot?: number | null; weekGroup?: 'major' | 'minor'; day?: string; /** SPEC-REPERTOIRE-READING §2.9 (c): the pieces in progress' drill links (extra need, select.ts). */ pieceLinks?: readonly PieceLinkLike[]; /** The level-gap term (owner 2026-12-17 late): each sub-area's share (practice/subGate.ts subGapShares). */ subGap?: Partial<Record<string, number>>; /** §6.6: the confirmation takes this block may still hold (the session's confirmCap less those planned). */ confirmMax?: number; /** §4.1's level term: each sub-area's level L_u and its area's next level (src/ui/dailyPlan.ts unitLevels). */ unitLevels?: Readonly<Partial<Record<string, { level: number; next: number }>>>; /** Owner 2026-12-20: the items a failed round missed (roundPlan.ts roundFocusOf): ROUND_FOCUS_NEED each. */ roundFocus?: ReadonlySet<string> } = {}): string[] {
  const pool = cellPool(cands, axis, o.day);
  if (!pool.length) return [];
  const today = o.day ?? new Date().toISOString().slice(0, 10);
  // SPEC-VOICE-2 §4.4: a cell with no key (root < 0, a vocal level) has no week-key preference
  const isWeek = (c: CandCell) => c.root >= 0 && o.weekRoot !== null && o.weekRoot !== undefined && c.root === o.weekRoot && c.group === (o.weekGroup ?? 'major');
  const piece = cellPieceBonuses(pool, o.pieceLinks);
  const bc: BudgetCand[] = pool.map((c) => {
    // the frontier rules (REVIEW_SHARE_WITH_FRONTIER): an open cell above its sub-area's level carries FRONTIER_NEED
    const bonus = (isWeek(c) ? WEEK_KEY_BONUS : 0) + (piece.get(c.key) ?? 0) + (isFrontier(c) ? FRONTIER_NEED : 0) + (c.offered && c.s < 2 && c.carries?.length ? CARRIER_NEED : 0) + (o.roundFocus?.has(c.level ?? c.rung) ? ROUND_FOCUS_NEED : 0);
    const sub = o.subGap ? subOf(c.rung) : undefined;
    const lg = sub ? o.subGap?.[sub] ?? 0 : 0;
    return {
      ...(lg > 0 && sub ? { levelGap: lg, gapGroup: sub } : {}),
      id: c.key,
      group: c.rung,
      order: c.i,
      keyRank: ladderRankOf(c.root, c.group === 'minor'),
      gap: c.s === 2 || c.placed ? 0 : Math.max(0, Math.min(1, 1 - c.share)),
      last: c.last ? c.last.slice(0, 10) : c.placed && !c.confirm ? today : '',
      week: c.week ?? 0,
      ready: true,
      minutes: c.confirm ? CONFIRM_TAKE_MINUTES : c.minutes,
      ...(c.confirm ? { confirm: c.confirm } : {}),
      ...(c.check && c.s < 2 ? { check: true } : {}),
      ...(bonus > 0 ? { bonus } : {}),
    };
  });
  const byId = new Map(bc.map((c) => [c.id, c]));
  const size = (id: string) => Math.max(0.5, byId.get(id)!.minutes);
  // the frontier rules: while the pool holds a frontier cell, the due reviews of closed cells are capped to a share of the
  // block (its minutes and its cells: a review is a short take, so by minutes alone it would still be most of the cells the
  // learner meets) and the known filler is none; the pool's open cells come first, the leftover after
  const front = pool.some(isFrontier);
  // a closed cell below the placed start is the known filler (nothing to review in it), not a due review
  const isKnown = (c: CandCell) => !!c.placed && !c.confirm;
  const isReview = (c: CandCell) => c.s === 2 && !isKnown(c);
  const reviews = front ? pool.filter(isReview) : [];
  const main = front ? pool.filter((c) => !isReview(c)) : pool;
  const ids: string[] = [];
  let used = 0;
  const add = (more: readonly string[]) => {
    ids.push(...more);
    used += more.reduce((n, id) => n + size(id), 0);
  };
  const revMinutes = front && reviews.length ? Math.round(REVIEW_SHARE_WITH_FRONTIER * minutes) : 0;
  const left0 = minutes - revMinutes;
  // SPEC-WORKOUT-SUBAREA §4.10: the one selector picks the area's planning units first (pickUnits: by need, a block of
  // minutes each, the leftover to the neediest), then the items inside each unit (pickBudget). A course without a sub-area
  // table is one unit per area (the area id). The known cells below the placed start fill what is left (nothing leaves
  // the pool); the confirmation takes share the block's cap across its units.
  const known = new Set(main.filter(isKnown).map((c) => c.key));
  // owner 2026-12-22: the cells back for a check they owe open the block (cold), in at most CHECK_SHARE of its minutes; the
  // rest of the block is planned as always, so new material still enters
  // (a check is one take and its cell then gives way, coach.ts checkHeld: CONFIRM_TAKE_MINUTES each, not the cell's own time)
  const back = checkCarriers(main.filter((c) => !known.has(c.key)).map((c) => byId.get(c.key)!), CHECK_SHARE * left0, () => CONFIRM_TAKE_MINUTES).map((c) => c.id);
  ids.push(...back);
  used += back.length * CONFIRM_TAKE_MINUTES;
  const { byUnit, units } = cellUnits(main.filter((c) => !known.has(c.key) && !back.includes(c.key)), axis, today, o.unitLevels);
  let confirmLeft = o.confirmMax ?? 0;
  if (units.length) {
    for (const u of left0 - used > 0 ? pickUnits(units, left0 - used) : []) {
      const got = pickBudget(byUnit.get(u.id)!.map((c) => byId.get(c.key)!), u.minutes, today, undefined, confirmLeft);
      confirmLeft -= got.filter((id) => (byId.get(id)!.confirm ?? 0) > 0).length;
      add(got);
    }
  }
  // a unit with fewer open items than its minutes leaves time: the area's other open items take it (by need, no unit
  // twice before the rest)
  const openLeft = () => {
    const taken = new Set(ids);
    return main.filter((c) => !known.has(c.key) && !taken.has(c.key)).map((c) => byId.get(c.key)!);
  };
  if (used < left0) add(pickBudget(openLeft(), left0 - used, today, undefined, Math.max(0, confirmLeft)));
  if (front) {
    // the reviews: their minutes' share, and at most REVIEW_SHARE_WITH_FRONTIER of the block's cells
    const share = REVIEW_SHARE_WITH_FRONTIER;
    const room = Math.ceil((share / (1 - share)) * ids.length - 1e-9);
    const revs = revMinutes > 0 ? pickBudget(reviews.map((c) => byId.get(c.key)!), revMinutes, today, undefined, 0).slice(0, Math.max(0, room)) : [];
    add(revs);
    // the block's minutes the cap left: more open cells while any, then (nothing open left) more reviews, so it is never short
    if (used < minutes) add(pickBudget(openLeft(), minutes - used, today, undefined, Math.max(0, confirmLeft)));
    if (used < minutes) {
      const taken = new Set(ids);
      add(pickBudget(reviews.filter((c) => !taken.has(c.key)).map((c) => byId.get(c.key)!), minutes - used, today, undefined, 0));
    }
  }
  // confirm by the harder step: a picked cell that carries unchecked steps replaces the separate low takes of those steps; the
  // minutes they free go to more open cells (a step whose carrier was not picked keeps its own low take)
  const carried = new Set(pool.filter((c) => ids.includes(c.key)).flatMap((c) => c.carries ?? []));
  const dropped = pool.filter((c) => (c.confirm ?? 0) > 0 && c.level !== undefined && carried.has(c.level) && ids.includes(c.key)).map((c) => c.key);
  if (dropped.length) {
    for (const k of dropped) ids.splice(ids.indexOf(k), 1);
    used -= dropped.reduce((n, k) => n + size(k), 0);
    const gone = new Set(dropped);
    const open = (): BudgetCand[] => {
      const taken = new Set(ids);
      return main.filter((c) => !known.has(c.key) && !taken.has(c.key) && !gone.has(c.key)).map((c) => byId.get(c.key)!);
    };
    if (used < minutes) add(pickBudget(open(), minutes - used, today, undefined, Math.max(0, confirmLeft)));
  }
  // the known filler: none while the pool holds a frontier cell (KNOWN_FILL_WITH_FRONTIER)
  const knownRoom = front ? Math.min(KNOWN_FILL_WITH_FRONTIER, minutes - used) : minutes - used;
  return knownRoom > 0 && known.size ? [...ids, ...pickBudget([...known].map((k) => byId.get(k)!), knownRoom, today, undefined, 0)] : ids;
}

// ---------------------------------------------------------------- the split of today's minutes (DA §3.1–§3.5)

export interface AllocAxis {
  id: string;
  share: number;
  floor: number;
  /** Coverable today: offerable content and the input it needs (DA §3.1; leave-out is modes and hardware only). */
  coverable: boolean;
  /** The level-gap term (owner 2026-12-17 late; variation/rank.ts gapShares, via areaGapShares): the area's extra share
   *  of the session while it is behind the learner's weighted level in the other areas; 0 until the first measured take
   *  and on an even profile. Replaces DA §3.2's lag and its edge share (no two layers). */
  gap: number;
  /** The coverage window (SPEC-WORKOUT-SUBAREA §4.3: the last sessions of a week's pace, `sessionCover`): sessions the
   *  area was practised in, and the sessions since it was last practised. */
  weekDone?: number;
  sessionsSince?: number;
}
export interface AllocInput {
  T: number;
  axes: readonly AllocAxis[];
  /** The weekly count each area is owed at the pace (7 daily, 3 at 3×, 1 at 1×; §5.1). */
  weeklyCount: number;
  /** The window's sessions still to come, this one included (≥ 1; `sessionCover().left`). */
  sessionsLeft: number;
  reviewsDue: number;
  /** A concept step is ready on the path today (the concept line, DA §3.6). */
  concept: boolean;
  /** Doses owed today (DA §4.2 rule 6), and whether they are reserved (3× / 1× classes) or come from F (daily). */
  doses: { time: boolean; touch: boolean; reserved: boolean };
  /** The warm-up rotation (DA §4.2 rule 1): the first planned area here gives the warm-up its minutes. */
  warmRotation?: readonly string[];
  /**
   * Voice (DA rule 1, Q19; SPEC-VOICE-2 §4.4): every session starts with the vocal warm-up. When the rotation's area
   * (Range) is planned, `max(2, warmMinutes(T))` minutes are carved from it, leaving ≥ 1 (its floor is max(3, warm + 1),
   * set by the caller); when it is left out, a fixed 2-minute line in the day's fixed cost.
   */
  vocalWarm?: boolean;
  /** The coach's accepted tilt this week (daTiltPlan): `gain` takes `frac` of the gain + give minutes from `give`, the
   *  giving area keeping its floor. */
  tilt?: { gain: string; give: string; frac: number } | null;
}
export interface Allocation {
  T: number;
  review: number;
  concept: number;
  doses: { time: number; touch: number };
  warm: { axis: string; minutes: number } | null;
  /** Today's segments (budget = minutes + its overhead share), in the session order (rule 3). */
  segments: { axis: string; minutes: number }[];
  /** Coverable areas that did not fit today (the rotation gives them a later day). */
  waiting: string[];
  /** Minutes the coach's tilt moved today (0: none). */
  tilted?: number;
}
export const DOSE_MIN = { time: 4, touch: 3 } as const;
export const CONCEPT_MIN = 2;
const overheadOf = (n: number) => Math.ceil(0.25 * n);
/** Round half up (DA §3.2: 4.5 → 5). */
const roundUp = (x: number) => Math.floor(x + 0.5);

/**
 * DA §3.1–§3.5 for one session. The fixed cost first (floors, overhead, the review, the reserved doses); the areas that
 * fit by the ordered key (owed this week first, then priority = owed / days left + 0.3 × the gap in levels / 2 + days
 * since); then F in DA's order — the concept line, the daily-class doses, the level-gap minutes (each lagging area its
 * gap share of T, all together at most a third of T), the rest by share
 * (largest remainder). Deterministic. The deficit factor and the ledger are not in slice 1 (r = 0 for every area).
 */
export function allocate(inp: AllocInput): Allocation {
  const T = Math.max(5, Math.min(180, Math.round(inp.T)));
  const review = reviewMinutes(inp.reviewsDue, T);
  const reservedDoses = (inp.doses.reserved && inp.doses.time ? DOSE_MIN.time : 0) + (inp.doses.reserved && inp.doses.touch ? DOSE_MIN.touch : 0);
  const cov = inp.axes.filter((a) => a.coverable && a.share > 0);
  const owed = (a: AllocAxis) => Math.max(0, inp.weeklyCount - (a.weekDone ?? 0));
  const prio = (a: AllocAxis) => owed(a) / Math.max(1, inp.sessionsLeft) + 0.3 * Math.min(1, a.gap / (2 * GAP_PER_LEVEL)) + Math.min(14, a.sessionsSince ?? 14) / 14;
  const ordered = [...cov].sort((a, b) => Number(owed(b) > 0) - Number(owed(a) > 0) || prio(b) - prio(a) || b.share - a.share || a.id.localeCompare(b.id));
  // the areas that fit today: floors + overhead + the fixed lines ≤ T (the review shrinks first, then the reserved doses)
  let fixedLines = review + reservedDoses;
  const fit = (line: number): AllocAxis[] => {
    const out: AllocAxis[] = [];
    for (const a of ordered) {
      const n = out.length + 1;
      const need = fixedLines + line + out.reduce((s, x) => s + x.floor, 0) + a.floor + overheadOf(n);
      if (need <= T || out.length === 0) out.push(a);
    }
    return out;
  };
  let planned = fit(0);
  // voice: the warm-up's area left out today → the fixed 2-minute vocal line (DA rule 1)
  const warmFirst = inp.warmRotation?.[0];
  let line = 0;
  if (inp.vocalWarm && warmFirst && !planned.some((a) => a.id === warmFirst)) {
    line = 2;
    planned = fit(line).filter((a) => a.id !== warmFirst);
  }
  let rv = review;
  let doseRes = reservedDoses;
  const floors = () => planned.reduce((s, x) => s + x.floor, 0) + overheadOf(planned.length);
  while (floors() + line + rv + doseRes > T && rv > 0) rv = Math.max(0, rv - 1);
  while (floors() + line + rv + doseRes > T && doseRes > 0) doseRes = 0;
  fixedLines = rv + doseRes;
  let F = Math.max(0, T - fixedLines - line - floors());
  // F in DA §3.1's order
  const concept = inp.concept && F >= CONCEPT_MIN ? CONCEPT_MIN : 0;
  F -= concept;
  let time = inp.doses.reserved && doseRes ? (inp.doses.time ? DOSE_MIN.time : 0) : 0;
  let touch = inp.doses.reserved && doseRes ? (inp.doses.touch ? DOSE_MIN.touch : 0) : 0;
  if (!inp.doses.reserved) {
    if (inp.doses.time && F >= DOSE_MIN.time) (time = DOSE_MIN.time), (F -= DOSE_MIN.time);
    if (inp.doses.touch && F >= DOSE_MIN.touch) (touch = DOSE_MIN.touch), (F -= DOSE_MIN.touch);
  }
  const mins = new Map(planned.map((a) => [a.id, a.floor]));
  // the level-gap term (owner 2026-12-17 late; replaces the edge share): each planned area behind the learner's other
  // areas takes its gap share of T, the largest first, all together at most GAP_CAP of T (and never more than F)
  if (planned.length && F > 0) {
    let room = Math.min(F, Math.floor(GAP_CAP * T));
    for (const a of planned.filter((x) => x.gap > 0).sort((x, y) => y.gap - x.gap || y.share - x.share || x.id.localeCompare(y.id))) {
      const e = Math.min(room, roundUp(a.gap * T));
      if (e <= 0) continue;
      mins.set(a.id, mins.get(a.id)! + e);
      F -= e;
      room -= e;
    }
  }
  // the rest by share, largest remainder; then the overhead, spent inside the segments (by share too)
  const spread = (m: number) => {
    if (m <= 0 || !planned.length) return;
    const W = planned.reduce((s, a) => s + a.share, 0) || 1;
    const raw = planned.map((a) => ({ id: a.id, q: (a.share / W) * m }));
    for (const r of raw) mins.set(r.id, mins.get(r.id)! + Math.floor(r.q));
    let left = m - raw.reduce((s, r) => s + Math.floor(r.q), 0);
    const byRem = [...raw].sort((a, b) => b.q - Math.floor(b.q) - (a.q - Math.floor(a.q)) || a.id.localeCompare(b.id));
    for (let k = 0; left > 0; k = (k + 1) % byRem.length, left--) mins.set(byRem[k].id, mins.get(byRem[k].id)! + 1);
  };
  spread(F);
  spread(overheadOf(planned.length));
  // the warm-up: carved from the first planned area of the rotation (rule 1), a block only when ≥ 2
  let warm: Allocation['warm'] = null;
  const wAxis = (inp.warmRotation ?? []).find((id) => mins.has(id));
  if (wAxis) {
    const w = inp.vocalWarm ? Math.min(Math.max(2, warmMinutes(T)), mins.get(wAxis)! - 1) : Math.min(warmMinutes(T), mins.get(wAxis)! - 2);
    if (w >= 2) {
      warm = { axis: wAxis, minutes: w };
      mins.set(wAxis, mins.get(wAxis)! - w);
    }
  } else if (line && warmFirst) warm = { axis: warmFirst, minutes: line };
  // the coach's accepted tilt (owner 2026-12-11): the gaining area takes `frac` of the pair's minutes today, the giving
  // area keeps its floor; both must be planned today (a waiting area is never pulled in by the tilt)
  let tilted = 0;
  if (inp.tilt && inp.tilt.frac > 0) {
    const g = mins.get(inp.tilt.gain);
    const v = mins.get(inp.tilt.give);
    const giver = planned.find((a) => a.id === inp.tilt!.give);
    if (g !== undefined && v !== undefined && giver) {
      const m = Math.max(0, Math.min(roundUp(Math.min(TILT_MAX, inp.tilt.frac) * (g + v)), v - giver.floor));
      if (m > 0) {
        mins.set(inp.tilt.gain, g + m);
        mins.set(inp.tilt.give, v - m);
        tilted = m;
      }
    }
  }
  const segments = planned.map((a) => ({ axis: a.id, minutes: mins.get(a.id)! })).filter((s) => s.minutes > 0);
  const total = segments.reduce((s, x) => s + x.minutes, 0) + rv + concept + time + touch + (warm?.minutes ?? 0);
  // whole minutes always sum to T: a remainder goes to the largest segment
  if (segments.length && total !== T) {
    const big = segments.reduce((bi, s, i) => (s.minutes > segments[bi].minutes ? i : bi), 0);
    segments[big] = { ...segments[big], minutes: Math.max(1, segments[big].minutes + (T - total)) };
  }
  return { T, review: rv, concept, doses: { time, touch }, warm, segments, waiting: cov.filter((a) => !mins.has(a.id)).map((a) => a.id), ...(tilted ? { tilted } : {}) };
}

// ---------------------------------------------------------------- the session order (DA §1, §4.2 rule 3)

export type LineKind = 'warm' | 'review' | 'dose-time' | 'dose-touch' | 'concept' | 'segment';
export interface SessionLine {
  kind: LineKind;
  axis?: string;
  minutes: number;
}
/**
 * DA §4.2 rule 3 for instruments: the warm-up, the review, the owed doses, the concept line, then the main host's
 * segments most owed first (here: the largest level gap first, then the largest share — slice 1 has no ledger), and the side
 * host (Improvisation / Repertoire) after the main host unless its area is the day's most owed. An early stop cuts
 * from the end of this order.
 */
export function sessionOrder(a: Allocation, opts: { side?: readonly string[]; gap?: Partial<Record<string, number>>; share?: Partial<Record<string, number>> } = {}): SessionLine[] {
  const out: SessionLine[] = [];
  if (a.warm) out.push({ kind: 'warm', axis: a.warm.axis, minutes: a.warm.minutes });
  if (a.review) out.push({ kind: 'review', minutes: a.review });
  if (a.doses.time) out.push({ kind: 'dose-time', axis: 'time', minutes: a.doses.time });
  if (a.doses.touch) out.push({ kind: 'dose-touch', axis: 'touch', minutes: a.doses.touch });
  if (a.concept) out.push({ kind: 'concept', minutes: a.concept });
  const lag = (id: string) => opts.gap?.[id] ?? 0;
  const share = (id: string) => opts.share?.[id] ?? 0;
  const side = new Set(opts.side ?? []);
  // the warm-up's area continues first (rule 3), then by debt
  const byDebt = [...a.segments].sort((x, y) => Number(y.axis === a.warm?.axis) - Number(x.axis === a.warm?.axis) || lag(y.axis) - lag(x.axis) || share(y.axis) - share(x.axis) || x.axis.localeCompare(y.axis));
  const mostOwed = [...a.segments].sort((x, y) => lag(y.axis) - lag(x.axis) || share(y.axis) - share(x.axis))[0]?.axis;
  const main = byDebt.filter((s) => !side.has(s.axis));
  const sides = byDebt.filter((s) => side.has(s.axis));
  const lead = sides.filter((s) => s.axis === mostOwed && lag(s.axis) > 0);
  for (const s of lead) out.push({ kind: 'segment', axis: s.axis, minutes: s.minutes });
  for (const s of main) out.push({ kind: 'segment', axis: s.axis, minutes: s.minutes });
  for (const s of sides) if (!lead.includes(s)) out.push({ kind: 'segment', axis: s.axis, minutes: s.minutes });
  return out;
}

/** The level-gap term per area (variation/rank.ts gapShares, owner 2026-12-17 late): each area against the learner's
 *  level in the other areas, weighted by their minutes shares; null / < 0 = not started (no gap, PM m13). */
export function areaGapShares(axes: readonly Pick<AxisDef, 'id' | 'share'>[], tiers: Partial<Record<string, number | null>>): Record<string, number> {
  return gapShares(axes.map((a) => ({ id: a.id, level: tiers[a.id], weight: a.share })));
}

/** The weekly count a pace promises each area (DA §5.1: daily 7, 3× 3, 1× 1; Custom: projected). */
export const weeklyCountOf = (course: CourseId, p: Pick<Pace, 'sessions' | 'minutes'>, row?: string): number => projectWeek(course, p.sessions, p.minutes, row);

// ---------------------------------------------------------------- the local week of areas practised (slice 1's cover row)

/** Per course, per day: the areas a session of the new workout practised (≥ 1 minute of active time in its segment). */
export type CoverLog = Partial<Record<string, Record<string, string[]>>>;
/**
 * SKILLS-FIX §2.4: a cover log written before K2 (DA section ids) read in area ids — keys `tone` → `touch`, guitar
 * `rhythm` → `time` and `comping` (both marked: one count each for that day, at most one extra count a week per legacy
 * day), bass `groove` → `time`, drums `groove` / `styles` → `grooves`, `reading` → `reading` + `byear`. Marks (`dose-…`,
 * `warm`, `repertoire`) pass through. The caller writes it back once (the log's version mark), so drums' current
 * `reading` is never split again.
 */
export function coverInAreaIds(log: CoverLog): CoverLog {
  const out: CoverLog = {};
  for (const [course, days] of Object.entries(log)) {
    if (!days) continue;
    out[course] = Object.fromEntries(Object.entries(days).map(([d, ids]) => [d, [...new Set(ids.flatMap((id) => legacyAreaId(course as CourseId, id)))].sort()]));
  }
  return out;
}
/** A cover key's moment: a session key `YYYY-MM-DDTHH:MM` (local), or a whole day (an older entry: one session at noon). */
const keyMs = (k: string): number => Date.parse(k.length > 10 ? k : `${k}T12:00`);
/**
 * Adds a session's practised areas (idempotent). `at` = the session's local time `YYYY-MM-DDTHH:MM` (a bare day still
 * works: one session that day). SPEC-WORKOUT-SUBAREA §4.3, test 6: practice under COLD_GAP_H after a session is the
 * same session — its areas join that entry, so it earns no second visit. Keeps the last 42 sessions.
 */
export function noteCover(log: CoverLog, course: CourseId, at: string, axes: readonly string[]): CoverLog {
  const c = { ...(log[course] ?? {}) };
  const t = keyMs(at);
  const same = at.length > 10 ? Object.keys(c).find((k) => k.length > 10 && Math.abs(keyMs(k) - t) < COLD_GAP_MS) : undefined;
  const key = same ?? at;
  c[key] = [...new Set([...(c[key] ?? []), ...axes])].sort();
  const keep = Object.keys(c).sort((a, b) => keyMs(a) - keyMs(b)).slice(-42);
  return { ...log, [course]: Object.fromEntries(keep.map((d) => [d, c[d]])) };
}
/** The day of a cover key (the week strip and the doses read days). */
export const coverDayOf = (k: string): string => k.slice(0, 10);
const dayNum = (d: string) => Math.floor(Date.parse(`${d}T12:00:00Z`) / 86400000);
/** A week's index (the 1× class alternates Time and Touch by it). */
export const weekIndexOf = (day: string, weekStart = 1): number => Math.floor(Date.parse(`${weekStartOf(day, weekStart)}T12:00:00Z`) / (7 * 86400000));
/**
 * SPEC-WORKOUT-SUBAREA §4.3 (sessions, not days; the day-based `weekCover` is deleted): the visits are SESSIONS — two
 * sessions in a day count twice, practice under COLD_GAP_H after one is the same session (noteCover). `done`: each
 * area's sessions this week before this one; `since`: sessions since its last visit (1 = the last session; absent =
 * never in the log); `left`: the sessions still to come this week, this one included (≥ 1: DA §3.1 practiceDaysLeft over
 * sessions — the pace's `sessions` less this week's, capped by the calendar days left). This session: the entries from
 * `now` − COLD_GAP_H on (no `now`: today's entries). The window's boundary is still the week (the key of the week's
 * week, Q5): a rolling window of the last `sessions` sessions left the voice 3× pace short (DA-COV, 2 of 3 visits).
 */
export function sessionCover(log: CoverLog, course: CourseId, today: string, sessions: number, now?: string, weekStart = 1): { done: Record<string, number>; since: Record<string, number>; left: number } {
  const c = log[course] ?? {};
  const cut = now ? keyMs(now) - COLD_GAP_MS : null;
  const from = weekStartOf(today, weekStart);
  const past = Object.keys(c)
    .filter((k) => (cut !== null ? keyMs(k) < cut && coverDayOf(k) <= today : coverDayOf(k) < today))
    .sort((a, b) => keyMs(a) - keyMs(b));
  const done: Record<string, number> = {};
  const since: Record<string, number> = {};
  let thisWeek = 0;
  past.forEach((k, i) => {
    const inWeek = coverDayOf(k) >= from;
    if (inWeek) thisWeek++;
    for (const a of c[k]) {
      if (inWeek) done[a] = (done[a] ?? 0) + 1;
      since[a] = Math.min(since[a] ?? 99, past.length - i);
    }
  });
  const calLeft = 7 - (dayNum(today) - dayNum(from));
  return { done, since, left: Math.max(1, Math.min(calLeft, sessions - thisWeek)) };
}
/** Doses fed this week (from the cover log's 'dose-time' / 'dose-touch' marks) against the quota: owed today? */
export function dosesOwed(log: CoverLog, course: CourseId, today: string, q: DoseQuota, weekStart = 1): { time: boolean; touch: boolean } {
  const c = log[course] ?? {};
  const from = weekStartOf(today, weekStart);
  let t = 0;
  let u = 0;
  for (const [k, axes] of Object.entries(c)) {
    const d = coverDayOf(k);
    if (d < from || d >= today) continue;
    if (axes.includes('dose-time')) t++;
    if (axes.includes('dose-touch')) u++;
  }
  return { time: t < q.time, touch: u < q.touch };
}
