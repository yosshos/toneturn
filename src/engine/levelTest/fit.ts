// Which exercises may stand for a level in the test (a hostile beginner review, 2026-12-24: "Level 0" arpeggios were probed with
// 63 notes at ♩81, harder than Level 1). The plain exercise of a sub-area at a level is the family with the most steps in it;
// a step that is longer AND faster than the plain exercise of the level above says nothing about its own level, so it is no
// probe there. And the probe goes at its level's speed: in Technique the speed of the level (techniqueAreas.ts rungBpm), never
// the exercise's own top. Pure: the sizes come from the caller's catalogue (UseData.sizeOf).

import type { Drill } from '../drills/types';
import { notesPerBeat } from '../drills/analyze';
import { itemTargetBpm } from '../drills/plan';
import { levelSpeedArea, rungBpm } from '../techniqueAreas';
import { testProbeBpm } from '../tempo/start';
import type { AnchorDef, ProbeSize, TestUnit, UnitStep, UseData } from './types';

/** Longer / faster than the exercise above by more than these is harder (guesses: the plain rows of the catalogue pass). */
export const HARDER_NOTES = 1.5;
export const HARDER_SPEED = 1.15;
/** A probe is one short take: longer than this only where the level has nothing shorter (s). */
export const PROBE_MAX_SEC = 60;

const COUNT = new WeakMap<readonly UnitStep[], Map<string, number>>();
function familyCounts(steps: readonly UnitStep[]): Map<string, number> {
  let m = COUNT.get(steps);
  if (!m) {
    m = new Map();
    for (const s of steps) m.set(s.family, (m.get(s.family) ?? 0) + 1);
    COUNT.set(steps, m);
  }
  return m;
}
/** The plain family of a unit at a level: of those with a step there, the one with the most steps in the unit. */
export function plainFamily(steps: readonly UnitStep[], level: number): string | null {
  const n = familyCounts(steps);
  const at = [...new Set(steps.filter((s) => s.level === level).map((s) => s.family))];
  return at.sort((a, b) => (n.get(b) ?? 0) - (n.get(a) ?? 0) || (a < b ? -1 : 1))[0] ?? null;
}
/**
 * The family an anchor plays at a level. The first anchor that holds the unit's plain family plays it (the latest family of its
 * chain made "Level 0" arpeggios a 63-note pattern); the others play the latest of their chain, another one where they have it,
 * so a confirmation is still on other material.
 */
export function anchorFamily(u: { steps: readonly UnitStep[]; anchors?: readonly AnchorDef[] }, a: AnchorDef, level: number): string | null {
  const at = new Set(u.steps.filter((s) => s.level === level && a.families.includes(s.family)).map((s) => s.family));
  if (!at.size) return null;
  const plain = plainFamily(u.steps, level);
  const first = u.anchors?.find((x) => plain !== null && x.families.includes(plain));
  if (plain !== null && at.has(plain) && (!first || first.id === a.id)) return plain;
  const late = [...a.families].reverse().filter((f) => at.has(f));
  return late.find((f) => f !== plain) ?? late[0];
}
const middle = (xs: readonly UnitStep[]): UnitStep | null => [...xs].sort((a, b) => a.load - b.load)[Math.floor((xs.length - 1) / 2)] ?? null;
/** The plain exercise of a level. */
export const plainStep = (steps: readonly UnitStep[], level: number): UnitStep | null => middle(steps.filter((s) => s.level === level && s.family === plainFamily(steps, level)));

export const harderThan = (a: ProbeSize, b: ProbeSize): boolean => a.notes > b.notes * HARDER_NOTES && a.nps > b.nps * HARDER_SPEED;

/** The steps that may set the unit's level (UnitStep.sets). */
export const settingSteps = (steps: readonly UnitStep[]): readonly UnitStep[] => (steps.some((s) => s.sets === false) ? steps.filter((s) => s.sets !== false) : steps);

/** The indices of the unit's levels where only a side style serves (UnitStep.sets 'side'). */
export const sideLevels = (u: Pick<TestUnit, 'steps' | 'levels'>): number[] => u.levels.flatMap((l, i) => (u.steps.some((s) => s.level === l && s.sets === undefined) ? [] : [i]));

/** The steps that may probe a level of the unit; a level with none that fits keeps its lightest one. */
export function fittingSteps(u0: Pick<TestUnit, 'steps' | 'levels'>, use: UseData): readonly UnitStep[] {
  const sizeOf = use.sizeOf;
  const u = { steps: settingSteps(u0.steps), levels: u0.levels };
  if (!sizeOf) return u.steps;
  const out: UnitStep[] = [];
  for (const [i, L] of u.levels.entries()) {
    const at = u.steps.filter((s) => s.level === L);
    const up = u.levels[i + 1] === undefined ? null : plainStep(u.steps, u.levels[i + 1]);
    const above = up ? sizeOf(up.id, up.level) : null;
    const size = new Map(at.map((s) => [s.id, sizeOf(s.id, L)]));
    const fits = at.filter((s) => {
      const z = size.get(s.id);
      return !z || !above || !harderThan(z, above);
    });
    const short = fits.filter((s) => (size.get(s.id)?.sec ?? 0) <= PROBE_MAX_SEC);
    if (short.length) out.push(...short);
    else if (fits.length) out.push(...fits);
    else {
      const weight = (s: UnitStep) => (size.get(s.id)?.notes ?? 0) * (size.get(s.id)?.nps ?? 1);
      out.push(...[...at].sort((a, b) => weight(a) - weight(b)).slice(0, 1));
    }
  }
  return out;
}

/** The tempo of a probe (♩): a share of the item's target (tempo/start.ts), in Technique never above the level's own speed. */
export function levelProbeBpm(d: Drill, area: string, level: number): number {
  const target = itemTargetBpm(d);
  return testProbeBpm(levelSpeedArea(area) ? Math.min(target, rungBpm(d, level)) : target);
}
/** A drill's size as a probe at that tempo. Null: a melody to harmonize, whose written notes are given and whose work is the chords (the
 *  day's melody is longer or shorter by chance, so its notes say nothing of its level). */
export function probeSize(d: Drill, bpm: number): ProbeSize | null {
  if (d.goal.rbr) return null;
  return { notes: d.notes.length, nps: (bpm * notesPerBeat(d)) / 60, sec: (d.beats * 60) / Math.max(1, bpm) };
}
