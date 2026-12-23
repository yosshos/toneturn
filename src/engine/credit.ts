// One engine inside every course (docs/SPEC-AREA-MEASURE.md §3A, D13; owner 2026-12-09): a module (a practice option,
// a host, a test, a game) only SERVES items and RECORDS takes; it never judges, tiers or ranks. Every take, from every
// module, is credited by one function:
//
//   take → verdictOf → takeRole (one role) → creditOf(take) → sticky records / logs → axisRankStageA → promote
//
// `creditOf(take)` decides what a take is evidence of: at most ONE content credit on the item's primary area (by its
// role), plus secondary measures that add no exercise and no breadth (a Time cell, a Touch lens cell), never two
// content credits. Its input carries `module` for logging only: the output never depends on it (am-module-invariance).
// `passEntryCounts` is the same rule on the read side: the only gate between a logged pass entry and a rank pass
// (stageAPasses reads it), so a thinned-click, lens, band or (Touch) microphone entry never becomes a rank pass,
// whichever module wrote it.
//
// Build note (M0 + MC pipe): the take WRITERS (ladder.ts applyTake, the voice coach, the piece coach, the Ear trial
// writer) still write their own logs; the rank side reads every entry through this file. Routing each writer through
// `creditOf` is filled per phase (M2–M5), as SPEC-AREA-MEASURE §9 MC says. Pure.

import { areasOf, rankAreaOf } from './areaMap';
import type { CourseId } from './courses';
import { AXIS_INFO, type ExprAxis } from './drills/expr';
import { verdictWeight } from './drills/load';
import { SUB_AREA } from './subAreas';

/** §3A.2 the modules (rows of the table), games one row. */
export type ModuleKind =
  | 'key-session'
  | 'by-topic'
  | 'workout'
  | 'drills-hub'
  | 'path'
  | 'teacher-list'
  | 'licks'
  | 'encore'
  | 'piece-coach'
  | 'improvise'
  | 'voice'
  | 'ear-lesson'
  | 'level-test'
  | 'round'
  | 'my-song'
  | 'game';
export const MODULE_KINDS: readonly ModuleKind[] = ['key-session', 'by-topic', 'workout', 'drills-hub', 'path', 'teacher-list', 'licks', 'encore', 'piece-coach', 'improvise', 'voice', 'ear-lesson', 'level-test', 'round', 'my-song', 'game'];

/** §3A.1 a take's one role (REP `takeRole`, extended to drills): it decides where the content credit goes. */
export type TakeRole = 'first-contact' | 'prepared' | 'memory' | 'fixed' | 'test' | 'round';

/** The thinned clicks of SM §5.1 ('all' = the full click). */
export type ClickKind = 'all' | '13' | '24' | 'and' | 'one' | 'fade' | 'gap' | 'none' | 'drums' | 'band';

/** One judged take, as every module hands it over. */
export interface TakeRecord {
  /** Logged only; never read by creditOf's logic. */
  module: ModuleKind;
  course: CourseId;
  family: string;
  levelId?: string;
  key: number | null;
  at: string;
  clean: boolean;
  /** Against a click or pulse at a tempo (untimed rubato / wait-mode takes are practice, never a pass entry). */
  timed: boolean;
  role: TakeRole;
  /** The first-contact channel (reading at sight, by ear). */
  channel?: 'page-sight' | 'ear-fresh';
  click?: ClickKind;
  lens?: string;
  src?: 'midi' | 'mic';
  band?: boolean;
  /** Notes in the take (a Time cell needs ≥ 8). */
  notes?: number;
  /** SPEC-VARIATIONS v2 §5.2 / SPEC-LEVELS-BY-COMBINATION §6A.4: a variation take's axis verdicts (axisGrade.ts): met,
   *  measured, the other axes in the take (k) and the load they added (ρ₋ₐ, load.ts rhoOthers; absent = alone). */
  ax?: { axis: ExprAxis; value: string; ok: boolean; n: 0 | 1; k: number; rho?: number }[];
}

export type Credit =
  | { kind: 'drill-pass'; area: string }
  | { kind: 'fresh-attempt'; area: 'byear' | 'reading' }
  | { kind: 'piece'; area: 'repertoire'; role: 'prepared' | 'memory' }
  | { kind: 'time-cell'; area: 'time' }
  | { kind: 'lens-cell'; area: 'touch' }
  /** One met axis of a variation take, in its own sub-area's area; `weight` = 1 alone, 2 − ρ₋ₐ under load (§6A.4). */
  | { kind: 'axis-cell'; area: string; sub: string; axis: ExprAxis; value: string; k: number; weight: number }
  | { kind: 'round-take'; area: string };

/** The areas fed only by first-contact attempts (§3.4, §3.11): a prepared take there is practice. */
export const FRESH_AREAS: ReadonlySet<string> = new Set(['reading', 'byear']);
/** By ear moves to fresh attempts in M2 (§3.4); until then its item passes still feed it (marked here, one place). */
export const BYEAR_FRESH_LIVE = true;

/** The item's primary area (SM §3.0, after LEVEL_HOME). */
export const primaryArea = (t: Pick<TakeRecord, 'course' | 'family' | 'levelId'>): string | undefined => rankAreaOf(t.course, t.family, t.levelId);

/** Full click, no lens, not a band take, and comparable input for the area (Touch: MIDI only, §3.7). */
export function entryCounts(e: { click?: ClickKind; lens?: string; src?: 'midi' | 'mic'; band?: boolean; comped?: true }, area: string | undefined): boolean {
  if (e.click !== undefined && e.click !== 'all') return false;
  if (e.lens) return false;
  if (e.band) return false;
  if (area === 'touch' && e.src === 'mic') return false;
  // owner 2026-12-23: a take that comped under its improvised line is Solo piano's (its left-hand part), never a pass of Improvisation
  if (area === 'improv' && e.comped) return false;
  return true;
}

/** §3A.1 what one take is evidence of. Never depends on `module`. */
export function creditOf(t: TakeRecord): Credit[] {
  const area = primaryArea(t);
  const out: Credit[] = [];
  if (t.role === 'test') return out; // the level test places; it never writes a pass entry or a fresh attempt
  if (t.role === 'round') return area ? [{ kind: 'round-take', area }] : out; // counts for XP and the ladder, never toward readiness
  // 1. one content credit, by role
  if (t.role === 'first-contact' && t.channel) out.push({ kind: 'fresh-attempt', area: t.channel === 'page-sight' ? 'reading' : 'byear' });
  else if (t.role === 'memory' || (t.role === 'prepared' && area === 'repertoire')) {
    if (area === 'repertoire') out.push({ kind: 'piece', area: 'repertoire', role: t.role === 'prepared' ? 'prepared' : t.role });
  } else if (t.role === 'prepared' && area && t.timed && t.clean && entryCounts(t, area) && !(area === 'reading' || (area === 'byear' && BYEAR_FRESH_LIVE))) out.push({ kind: 'drill-pass', area });
  // 2. secondary measures (no exercise, no breadth)
  if (t.timed && (t.notes ?? 8) >= 8) out.push({ kind: 'time-cell', area: 'time' });
  // a variation take: one entry per MET, measured axis, routed by the axis's sub-area (Touch, Time); nothing for a missed
  // or unmeasured axis, nothing for an axis it did not ask for (VAR §5.2). A stored take from before the axes (a `lens` tag
  // with no verdicts) keeps its one Touch lens cell.
  if (t.ax) {
    for (const v of t.ax) {
      if (!v.ok || v.n !== 1) continue;
      const sub = AXIS_INFO[v.axis].sub;
      const ar = SUB_AREA[sub].area;
      if (ar === 'touch' && t.src === 'mic') continue;
      if (!areasOf(t.course).some((a) => a.id === ar)) continue;
      out.push({ kind: 'axis-cell', area: ar, sub, axis: v.axis, value: v.value, k: v.k, weight: verdictWeight(true, v.k, v.rho ?? 1).ok });
    }
  } else if (t.lens && t.src !== 'mic' && areasOf(t.course).some((a) => a.id === 'touch')) out.push({ kind: 'lens-cell', area: 'touch' });
  return out;
}

/** §3A.2 the roles each module serves (its row of the table): a module outside its row writes no evidence. Games: Q9,
 *  only registered fresh checks (`GAME_EVIDENCE`) give anything but XP. */
export const MODULE_CREDIT: Readonly<Record<ModuleKind, readonly TakeRole[]>> = {
  'key-session': ['prepared', 'first-contact'],
  'by-topic': ['prepared', 'first-contact'],
  workout: ['prepared', 'first-contact', 'memory'],
  'drills-hub': ['prepared', 'first-contact'],
  path: ['prepared', 'first-contact'],
  'teacher-list': ['prepared', 'first-contact'],
  licks: ['fixed', 'first-contact'],
  encore: ['fixed', 'first-contact'],
  'piece-coach': ['prepared', 'memory', 'first-contact'],
  improvise: ['fixed', 'first-contact'],
  voice: ['prepared', 'first-contact'],
  'ear-lesson': ['first-contact'],
  'level-test': ['test'],
  round: ['round'],
  'my-song': ['fixed', 'first-contact'],
  game: ['fixed'],
};

/** §3A.3 (Q9) games registered as a real fresh check under the same clean rule (none yet). */
export const GAME_EVIDENCE: Readonly<Record<string, { area: string; role: 'first-contact' }>> = {};
