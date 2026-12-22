// A named gap, a closed step's Harmony step, a plateau's exercise, the plan's exercise in its key (owner 2026-12-22): each
// opens real practice — the step's own coach session of its family (By topic's), started on that step in that key — never
// a list of one take. This is the one place that says where such a session starts. Pure.
import { drillMinorOf } from './ladder';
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

/**
 * A list of ONE exercise is practice too (owner 2026-12-22: one take and it was over): it goes on by itself — the tempo
 * climbs after a clean take — and is done only when it was played clean at its target, never after a single take.
 */
export function soloAfterClean(o: { bpm: number; target: number; takes: number }): 'done' | 'climb' | 'again' {
  if (o.target > 0 && o.bpm < o.target - 0.5) return 'climb';
  return o.takes >= 2 ? 'done' : 'again';
}
