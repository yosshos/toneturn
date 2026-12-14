// SPEC-BADGES §2.3: the badge context. `badgeCtx()` is the only place badges read `Progress` and `Settings`; it exposes
// only measured, synced views (D17): practice drill items (never custom drills), practice rows and events (no `set`,
// no `test`, no reward / self rows), the row aggregates `applyResult` rebuilds, `badgeFacts`, streak days, the level-up
// log, path facts, licks, repertoire, Ear cold trials and the social input. Device-local fields (`statsDays`,
// `counts`, `sessions`, `vocal`, `gameTiers`, `pitchMemory`, `stats`, a row's local `course`) are never views.

import type { Progress, Settings, LessonResult, ResultDay, FinePitchLevel } from '../storage/progress';
import { streakDays, localDay, PROGRESS_CUTOFF } from '../storage/progress';
import type { BadgeFacts } from './badgeFacts';
import type { BadgeSocial } from './badgeTypes';
import type { ItemState } from './drills/types';
import type { RatingEvent, DomainId } from './rating';
import { resultKind } from './resultKind';
import { streakState, type StreakState, type WeekRange } from './streak';
import { streakInputsOf, minutesOn } from './datedLog';
import type { LevelUp } from './progressModel';
import type { EarTrial } from './earLevel';
import type { PathFacts } from './path';
import type { CourseId } from './courses';
import { familyOwner, isKitFamily } from './registry/owner';
import type { LickBook } from './licks';
import { firstWinCourses } from './courseStart';
import { badgeRowCourse } from './badgeRows';

export const BADGE_COURSES: CourseId[] = ['ear', 'keys', 'guitar', 'bass', 'drums', 'voice'];

/** A drill item as the badge views see it (§1.1 "Items": parsed from `ItemState` fields, never `techniqueOf`). */
export interface ItemView {
  id: string;
  family: string;
  /** The id's second segment (drums: `<level>:<name>`). */
  kind: string;
  key: number;
  hands: 'R' | 'L' | 'RL';
  course: CourseId | null;
  st: ItemState;
}

export interface BadgeCtx {
  readonly now: Date;
  readonly today: string;
  /** The fresh-start cutoff (P05 / chalwon dates are never earlier). */
  readonly cutoff: string;
  readonly items: readonly ItemView[];
  readonly facts: BadgeFacts;
  readonly resultDays: Readonly<Record<string, ResultDay>>;
  readonly resultAreas: Readonly<Record<string, Partial<Record<DomainId, number>>>>;
  readonly firstRow: Readonly<Partial<Record<CourseId, { at: string; id: string }>>>;
  readonly finePitch: Readonly<Record<string, FinePitchLevel>>;
  readonly lessons: Readonly<Record<string, { best: number; completions: number; lastAt: string; share?: number }>>;
  /** Practice rows (`practiceResults`: no test, reward or self rows), oldest first, each with its synced course. */
  readonly rows: readonly { r: LessonResult; course: CourseId | null }[];
  /** Practice events (`practiceEvents`: no `set`, no `test`). */
  readonly events: readonly RatingEvent[];
  readonly puzzles: Readonly<Record<string, { medal: string | null; completedAt: string }>>;
  /** `streakDays(p)`, sorted, and the visible streak's own `streakState` call. */
  readonly streakDays: readonly string[];
  readonly streak: StreakState;
  readonly weekOf: (day: string) => WeekRange;
  readonly minutesOn: (course: CourseId, day: string) => number;
  readonly levelUps: readonly LevelUp[];
  readonly earTrials: readonly EarTrial[];
  readonly pathFacts: Readonly<Partial<Record<CourseId, PathFacts>>>;
  readonly firstWins: ReadonlySet<CourseId>;
  readonly tasteDoneAt: Readonly<Partial<Record<CourseId, string>>>;
  readonly lickBook: Readonly<LickBook>;
  readonly improvBest: Readonly<Record<string, number>>;
  readonly social: BadgeSocial;
}

/** The course an item belongs to (by family prefix; licks by instrument; `tx:` is global → null). */
export function itemCourse(id: string, family: string): CourseId | null {
  // the registry's legacy view (SPEC-COURSE-REGISTRY step 3; gaps gBassAsGuitar / unownedAsKeys / lickItemByIdSegment)
  if (id.startsWith('tx:') || id.startsWith('lick:')) return familyOwner({ family, itemId: id }, { legacy: 'itemCourse' });
  // every other id answers by its family alone, so a family is looked up once (the registry is static)
  let c = FAMILY_COURSE.get(family);
  if (c === undefined) {
    c = familyOwner({ family, itemId: id }, { legacy: 'itemCourse' });
    FAMILY_COURSE.set(family, c);
  }
  return c;
}
const FAMILY_COURSE = new Map<string, CourseId | null>();
const FAMILY_KIT = new Map<string, boolean>();
const kitFamily = (family: string): boolean => {
  let k = FAMILY_KIT.get(family);
  if (k === undefined) FAMILY_KIT.set(family, (k = isKitFamily(family)));
  return k;
};

/** §1.2: drum ids keep `kind` as two segments (`d-rock:1:rock:0` → `1:rock`). */
export function parseItem(st: ItemState): ItemView {
  const parts = st.itemId.split(':');
  const kind = kitFamily(st.family) ? `${parts[1]}:${parts[2]}` : (parts[1] ?? '');
  return { id: st.itemId, family: st.family, kind, key: st.key, hands: st.hands, course: itemCourse(st.itemId, st.family), st };
}

/** A-PM-3 step 8: the one event reader (no placement `set`, no level-test `test`). */
export const practiceEventsOf = (p: Pick<Progress, 'ratingEvents'>): RatingEvent[] => (p.ratingEvents ?? []).filter((e) => e.set === undefined && !e.test);
/** A-PM-3 step 8b: the one result reader (no `test`, `reward` or `self` rows). */
export const practiceResultsOf = (p: Pick<Progress, 'history'>): LessonResult[] =>
  p.history.filter((r) => {
    const k = resultKind(r.sessionId, r.lessonId);
    return k !== 'test' && k !== 'reward' && k !== 'self';
  });

const memo = new WeakMap<Progress, { s: Settings; social: BadgeSocial; day: string; ctx: BadgeCtx }>();

export function badgeCtx(p: Progress, s: Settings, social: BadgeSocial, now: Date): BadgeCtx {
  const today = localDay(now);
  const hit = memo.get(p);
  if (hit && hit.s === s && hit.social === social && hit.day === today) return hit.ctx;
  const items = Object.values(p.drillItems ?? {})
    .filter((st) => st && st.family !== 'custom' && !st.itemId.startsWith('piece:'))
    .map(parseItem);
  const rows = practiceResultsOf(p)
    .slice()
    .sort((a, b) => (a.completedAt < b.completedAt ? -1 : a.completedAt > b.completedAt ? 1 : a.sessionId < b.sessionId ? -1 : 1))
    .map((r) => ({ r, course: badgeRowCourse(r, resultKind(r.sessionId, r.lessonId)) }));
  const days = [...streakDays(p)].sort();
  const inputs = streakInputsOf(s);
  const streak = streakState(new Set(days), s.purchases ?? [], today, inputs);
  const levelUps: LevelUp[] = [];
  const earTrials: EarTrial[] = [];
  for (const [id, row] of Object.entries(p.axisRows ?? {})) {
    if (row.kind === 'levels' && id.endsWith(':log:level')) levelUps.push(...row.ups);
    else if (row.kind === 'trials') earTrials.push(...row.trials);
  }
  const pathFacts: Partial<Record<CourseId, PathFacts>> = {};
  for (const c of BADGE_COURSES) {
    const f = (s.activeCourse ?? 'ear') === c ? s.pathFacts : s.pathFactsBy?.[c];
    if (f) pathFacts[c] = f;
  }
  const tasteDoneAt: Partial<Record<CourseId, string>> = {};
  for (const [c, cs] of Object.entries(s.courseStart ?? {})) if (cs?.tasteDoneAt) tasteDoneAt[c as CourseId] = cs.tasteDoneAt;
  const ctx: BadgeCtx = {
    now,
    today,
    cutoff: PROGRESS_CUTOFF,
    items,
    facts: p.badgeFacts ?? {},
    resultDays: p.resultDays ?? {},
    resultAreas: p.resultAreas ?? {},
    firstRow: p.firstRow ?? {},
    finePitch: p.finePitch ?? {},
    lessons: p.lessons ?? {},
    rows,
    events: practiceEventsOf(p),
    puzzles: p.puzzles ?? {},
    streakDays: days,
    streak,
    weekOf: inputs.weekOf,
    minutesOn: (c, d) => minutesOn(s.dailyMinutesLog, c, d, s.pace?.[c]?.minutes ?? s.dailyMinutes ?? 20),
    levelUps,
    earTrials,
    pathFacts,
    firstWins: new Set(firstWinCourses(s.courseStart)),
    tasteDoneAt,
    lickBook: s.lickBook ?? {},
    improvBest: s.improvBest ?? {},
    social,
  };
  memo.set(p, { s, social, day: today, ctx });
  return ctx;
}
