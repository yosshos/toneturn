// A named gap, a closed step's Harmony step, a plateau's exercise, the plan's exercise in its key (owner 2026-12-22): each
// opens real practice — the step's own coach session of its family (By topic's), started on that step in that key — never
// a list of one take. This is the one place that says where such a session starts. Pure.
import { drillMinorOf, noCeiling } from './ladder';
import { levelKeys, levelDrills } from './plan';
import type { FamilyDef, LevelDef } from './generate';
import type { Drill, DrillSettings } from './types';

type Order = DrillSettings['keyOrder'];

/** What a tap asks for: a step, its key (-1: the step's own first key), the mode, one hand (the hand a gap still misses). */
export interface StepTarget {
  levelId: string;
  key: number;
  minor: boolean;
  hand?: 'L' | 'R';
  /** This very exercise of the step (a plateau's, the plan's item). */
  itemId?: string;
}
/** Where the coach starts (coach.ts CoachBackground.startStep / startKey / startSpec). */
export interface StepStart {
  levelId: string;
  key: number;
  spec: number;
  /** The step's exercises in that key (the list of a step the coach cannot run: call and response, a sung or written one). */
  drills: Drill[];
}

const pc = (k: number) => ((k % 12) + 12) % 12;

/** The session a target opens; null = the step offers nothing there (the caller opens Drills). */
export function stepStart(level: LevelDef | undefined, t: StepTarget, order: Order): StepStart | null {
  if (!level) return null;
  const all = (() => {
    try {
      return t.key < 0 ? levelDrills(level, order) : levelDrills({ ...level, keys: [t.key] }, order).filter((d) => drillMinorOf(d) === t.minor);
    } catch {
      return []; // a step that cannot be built here (another instrument's tuning)
    }
  })();
  const first = all.find((d) => d.itemId === t.itemId) ?? (t.hand ? all.find((d) => d.spec.hands === t.hand) : undefined) ?? all[0];
  if (!first) return null;
  const key = t.key < 0 ? pc(levelKeys(level, order)[0] ?? 0) : pc(t.key);
  const inKey = levelDrills({ ...level, keys: [key] }, order);
  // the exercise's place among the step's specs (each spec is one exercise in a key)
  const spec = Math.max(0, level.specs.findIndex((_, i) => levelDrills({ ...level, specs: [level.specs[i]], keys: [key] }, order).some((d) => d.itemId === first.itemId)));
  return { levelId: level.id, key, spec, drills: [first, ...inKey.filter((d) => d.itemId !== first.itemId && drillMinorOf(d) === drillMinorOf(first))] };
}

/** The target of an item already played (its step, key, mode): the first step of its family that offers it. */
export function stepOfItemId(family: FamilyDef | undefined, itemId: string, order: Order): StepTarget | null {
  for (const l of family?.levels ?? []) {
    try {
      const d = levelDrills(l, order).find((x) => x.itemId === itemId);
      if (d) return { levelId: l.id, key: pc(d.spec.key), minor: drillMinorOf(d), itemId };
    } catch {
      /* a level that can't build here (another instrument's tuning) */
    }
  }
  return null;
}

/** The key a step's session is kept under for the day (storage/coachRun.ts): opened again, it continues. */
export const stepRunKey = (inst: string = 'piano', family: string, s: Pick<StepStart, 'levelId' | 'key' | 'spec'>): string => `fam:${inst}:${family}:${s.levelId}:k${s.key}:s${s.spec}`;

/** By ear: this many clean calls in a row at the target, and the next thing comes. */
export const EAR_CLEANS = 2;
/**
 * What a clean take of a list run is followed by on the exercise it stays with (null: the run does not stay — the next one).
 * A clean take climbs, every one of them (owner rule; 2026-12-23: a lick stood at 86, 86, 86 and climbed on the third):
 *  - a list of ONE exercise (owner 2026-12-22: one take and it was over) climbs to its target and is done when it was played
 *    clean there, never after a single take; not where the plan says how often it is played (`single` false);
 *  - a fresh one (improvisation, a call by ear, a phrase: other music every take) has no end: it climbs to its target and
 *    stays there with new music; a call by ear is over after EAR_CLEANS clean ones there; an improvisation stage has no ceiling and goes on climbing (ladder.ts noCeiling);
 *  - a page read at sight stays at its step's tempo: every take is another page, so a clean one says nothing about the next
 *    page faster; its tempo is the step's, and the ladder moves it (three clean pages);
 *  - an untimed one has no tempo to climb.
 */
export function stayAfterClean(o: { itemId: string; bpm: number; target: number; takes: number; /** the list's last exercise */ last: boolean; single: boolean; fresh: boolean; reading: boolean; timed: boolean; /** By ear: whole calls clean at the target in a row, this one with them. */ earCleans?: number }): 'done' | 'climb' | 'again' | null {
  if (!o.last || o.reading || !(o.single || o.fresh)) return null;
  if (o.timed && (noCeiling(o.itemId) || (o.target > 0 && o.bpm < o.target - 0.5))) return 'climb';
  if (o.fresh && (o.earCleans ?? 0) >= EAR_CLEANS) return 'done';
  return o.fresh ? null : o.takes >= 2 ? 'done' : 'again';
}
