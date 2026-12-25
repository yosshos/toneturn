// "How was it?" — "Too hard" and "Too easy" reach the plan (a hostile beginner review, 2026-12-24: the tap stored a number the
// daily plan never read). The answer moves the planning units it is about (a piano sub-area; an area elsewhere) one step: the
// next plan of the unit comes from the level below — or, when it has none, from its basic form: the exercise with the fewest
// notes, one hand — or from the level above. The step lasts until STEP_CLEAN clean takes in the unit after the tap, then the
// plan is the ordinary one again. Nothing stored falls: no level, pass, tempo or item is touched. Pure.

import type { CourseId } from '../courses';
import { COURSE_DEFS } from '../registry';
import type { ItemState } from '../drills/types';
import { takesFrom, wasPlayed } from '../drills/played';
import { localDayOf } from '../localDay';
import { areaName, areaOf } from '../areaMap';
import { itemHome } from '../progressView';
import { isPianoSub, SUB_AREA, subOf } from '../subAreas';

/** The clean takes in the unit that end a step. */
export const STEP_CLEAN = 2;
/** A course whose takes are not drill items (Ear, Voice): the step lasts this many days, as the workout's nudge. */
export const STEP_DAYS = 3;

/** One unit's step: `d` −1 easier, 1 harder; `at` when it was asked (ISO). */
export interface PlanStep {
  d: -1 | 1;
  at: string;
}
/** Settings.planStep[course]: the steps by planning unit, and the last answer. */
export interface PlanStepState {
  steps: Record<string, PlanStep>;
  said?: { f: 'easy' | 'hard'; at: string };
}
export type PlanStepStore = Partial<Record<string, PlanStepState>>;
type Items = Readonly<Record<string, ItemState>>;

/** The planning unit an item's takes belong to: its piano sub-area, else its area. */
export function unitOfItem(course: CourseId, st: ItemState): string | null {
  const lv = itemHome(st)?.levelId;
  const sub = lv ? subOf(lv) : undefined;
  if (sub) return sub;
  return areaOf(course, String(st.family), lv) ?? null;
}
/** Are the course's takes drill items (so "two clean takes" can be counted)? */
const counts = (course: CourseId): boolean => COURSE_DEFS[course].entry.levelTest === 'drills';

/** Takes per unit from `since` on (ms). */
export function unitTakes(course: CourseId, items: Items, since: number): Map<string, { n: number; clean: number }> {
  const out = new Map<string, { n: number; clean: number }>();
  for (const st of Object.values(items)) {
    if (!wasPlayed(st) || Date.parse(st.last ?? '') < since) continue;
    const t = takesFrom(st, since);
    const u = t.n ? unitOfItem(course, st) : null;
    if (!u) continue;
    const cur = out.get(u) ?? { n: 0, clean: 0 };
    out.set(u, { n: cur.n + t.n, clean: cur.clean + t.clean });
  }
  return out;
}

/** The steps still on: a unit with STEP_CLEAN clean takes since its tap is back on the ordinary plan. */
export function activeSteps(store: PlanStepStore | undefined, course: CourseId, items: Items, now: number): Record<string, -1 | 1> {
  const out: Record<string, -1 | 1> = {};
  for (const [u, s] of Object.entries(store?.[course]?.steps ?? {})) {
    const at = Date.parse(s.at);
    if (!Number.isFinite(at)) continue;
    if (counts(course)) {
      if ((unitTakes(course, unitItems(course, items, u), at + 1).get(u)?.clean ?? 0) >= STEP_CLEAN) continue;
    } else if (now >= at + STEP_DAYS * 86_400_000) continue;
    out[u] = s.d;
  }
  return out;
}
const unitItems = (course: CourseId, items: Items, u: string): Items => Object.fromEntries(Object.entries(items).filter(([, st]) => st && unitOfItem(course, st) === u));

/**
 * The answer as steps. "Too hard": the units of the day whose takes were clean less than half the time, else the one with the
 * lowest share; "Too easy": the ones clean at least half the time, else the best one. No takes to read (a course without
 * drill items, a workout skipped through): every unit the workout planned.
 */
export function stepsOf(f: 'easy' | 'hard', o: { course: CourseId; items: Items; day: string; planned: readonly string[]; at: string }): PlanStepState {
  const since = new Date(`${o.day}T00:00:00`).getTime();
  const share = [...(counts(o.course) ? unitTakes(o.course, o.items, since) : new Map<string, { n: number; clean: number }>())]
    .filter(([u]) => !isPianoSub(u) || !['pieces', 'etudes', 'standards', 'memory'].includes(u))
    .map(([u, t]) => ({ u, s: t.clean / t.n }))
    .sort((a, b) => (f === 'hard' ? a.s - b.s : b.s - a.s));
  const half = share.filter((x) => (f === 'hard' ? x.s < 0.5 : x.s >= 0.5));
  const units = (half.length ? half : share.slice(0, 1)).map((x) => x.u);
  const d = f === 'hard' ? -1 : 1;
  return { steps: Object.fromEntries((units.length ? units : [...new Set(o.planned)]).map((u) => [u, { d, at: o.at }])), said: { f, at: o.at } };
}
/** The store after an answer (null: "Just right" / "Too long", which move no unit): it replaces the day's earlier answer, and a unit's
 *  older step when it moves the same unit; the other units' steps stay. */
export function withSteps(store: PlanStepStore | undefined, course: CourseId, s: PlanStepState | null, day: string): PlanStepStore {
  const old = Object.entries(store?.[course]?.steps ?? {}).filter(([, x]) => localDayOf(x.at) !== day);
  return { ...(store ?? {}), [course]: { steps: { ...Object.fromEntries(old), ...(s?.steps ?? {}) }, ...(s?.said ? { said: s.said } : {}) } };
}

/** Was the learner's last answer in the course "Too hard", with the easier step still on or the answer this week? */
export function saidTooHard(store: PlanStepStore | undefined, course: CourseId, items: Items, now: number): boolean {
  const s = store?.[course]?.said;
  if (s?.f !== 'hard') return false;
  return now - Date.parse(s.at) < 7 * 86_400_000 || Object.values(activeSteps(store, course, items, now)).includes(-1);
}

// ------------------------------------------------------------------ the plan reads the steps

/** A candidate as the step filter reads it. */
export interface StepCand {
  id: string;
  unit: string;
  /** Its content level. */
  tier: number;
  /** Open work (offered, not closed): what the plan would choose from. */
  open: boolean;
  /** The exercise (its keys go together). */
  rung: string;
}
/** The form an exercise is played in on a step with no other level: 'basic' its lightest item (one hand, the fewest notes), 'full'
 *  its heaviest one. */
export type StepForm = 'basic' | 'full';
/**
 * What the units on a step leave out of the plan, and the forms of what stays. Easier: everything at the unit's top open
 * level or above; with no open level below, every exercise but the simplest one (`load`: its notes, both hands counted
 * twice), in its basic form. Harder: everything under the unit's top open level; with one level only, the full form.
 */
export function heldForStep(cands: readonly StepCand[], steps: Readonly<Record<string, -1 | 1>>, load: (id: string) => number, /** The top level of the unit's window now (a lick placed by its row carries a level past it). */ cap: (unit: string) => number = () => Infinity): { held: Set<string>; form: Map<string, StepForm> } {
  const out = new Set<string>();
  const form = new Map<string, StepForm>();
  for (const [u, d] of Object.entries(steps)) {
    const mine = cands.filter((c) => c.unit === u);
    const open = mine.filter((c) => c.open);
    if (!open.length) continue;
    const inWin = open.map((c) => c.tier).filter((t) => t <= cap(u));
    const top = inWin.length ? Math.max(...inWin) : Math.min(...open.map((c) => c.tier));
    if (d > 0 && inWin.every((t) => t === top)) for (const c of open) form.set(c.id, 'full');
    if (d > 0) {
      for (const c of mine) if (c.tier !== top) out.add(c.id);
      continue;
    }
    if (open.some((c) => c.tier < top)) {
      for (const c of mine) if (c.tier >= top) out.add(c.id);
      continue;
    }
    const by = new Map<string, number>();
    for (const c of open) if (!by.has(c.rung)) by.set(c.rung, load(c.id));
    const [least] = [...by].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))[0];
    for (const c of mine) if (c.rung !== least) out.add(c.id);
      else form.set(c.id, 'basic');
  }
  return { held: out, form };
}

// ------------------------------------------------------------------ the answer to the tap (one short line)

type Bi = { en: string; he: string };
const iso = (s: string): string => `⁨${s}⁩`;
/** A unit's name: a piano sub-area is translated, an area name stays English (its own isolate in Hebrew). */
const unitName = (course: CourseId, u: string): Bi => (isPianoSub(u) ? SUB_AREA[u].name : { en: areaName(course, u), he: iso(areaName(course, u)) });

export function stepLine(course: CourseId, f: 'easy' | 'right' | 'hard' | 'long', units: readonly string[]): Bi {
  if (f === 'right') return { en: 'Good. The next plan stays at this level.', he: 'מצוין. התוכנית הבאה נשארת ברמה הזאת.' };
  if (f === 'long') return { en: 'Next time: 5 minutes less.', he: 'בפעם הבאה: 5 דקות פחות.' };
  const hard = f === 'hard';
  const shown = units.slice(0, 2).map((u) => unitName(course, u));
  const more = units.length - shown.length;
  const until: Bi = counts(course) && units.length ? { en: 'until two clean takes', he: 'עד שני טייקים נקיים' } : { en: 'for three days', he: 'לשלושה ימים' };
  const what: Bi = { en: hard ? 'easier' : 'harder', he: hard ? 'קל יותר' : 'קשה יותר' };
  // "Too easy" also adds time (workout2.ts feedbackNudge): said in the same breath
  const more5: Bi = hard ? { en: '', he: '' } : { en: ' 5 minutes more.', he: ' 5 דקות יותר.' };
  if (!shown.length) return { en: `Next time: ${what.en}, ${until.en}.${more5.en}`, he: `בפעם הבאה: ${what.he}, ${until.he}.${more5.he}` };
  const en = more > 0 ? `${shown.map((x) => x.en).join(', ')} and ${more} more` : shown.map((x) => x.en).join(' and ');
  const he = more > 0 ? `${shown.map((x) => x.he).join(', ')} ועוד ${more}` : shown.map((x) => x.he).join(', ');
  return { en: `Next time: ${what.en} in ${en}, ${until.en}.${more5.en}`, he: `בפעם הבאה ${what.he}: ${he}, ${until.he}.${more5.he}` };
}
