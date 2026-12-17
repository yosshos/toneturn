// The level test's reach for content tests (SPEC-LEVEL-TEST-ADAPTIVE v0.4 §12: the hand-written strands are gone). A
// level "is in the level test" when it is a step of a tested unit of its course: the band-middle generator can ask it
// at its content tier (sweep 7d proves every level of every unit is reachable within the budget).

import { isTested } from '../../src/engine/levelTest/run';
import type { TestUnit } from '../../src/engine/levelTest/types';
import { testUnits, type TestUnitOpts } from '../../src/engine/testUnits';
import type { CourseId } from '../../src/engine/courses';
import type { TrackId } from '../../src/engine/styles';

type Inst = 'piano' | 'guitar' | 'bass' | 'drums';
const COURSE: Record<Inst, CourseId> = { piano: 'keys', guitar: 'guitar', bass: 'bass', drums: 'drums' };

/** The tested units of an instrument's course (optionally for some tracks / a microphone). */
export function levelTestUnits(inst: Inst, o: TestUnitOpts = {}): TestUnit[] {
  return testUnits(COURSE[inst], o).filter(isTested);
}

/** Every level id the instrument's level test can ask (any track unless given). */
export function levelTestStepIds(inst: Inst, tracks?: readonly TrackId[], o: Omit<TestUnitOpts, 'tracks'> = {}): Set<string> {
  return new Set(levelTestUnits(inst, { ...o, ...(tracks ? { tracks } : {}) }).flatMap((u) => u.steps.map((s) => s.id)));
}

/** Every family the instrument's level test places through its tested units (any track unless given). */
export function levelTestFamilies(inst: Inst, tracks?: readonly TrackId[]): Set<string> {
  return new Set(levelTestUnits(inst, tracks ? { tracks } : {}).flatMap((u) => u.steps.map((s) => s.family)));
}

/** The unit (and its content tier) that asks a level, or null. */

export function unitOfStep(inst: Inst, levelId: string, tracks?: readonly TrackId[]): { unit: TestUnit; level: number } | null {
  for (const u of levelTestUnits(inst, tracks ? { tracks } : {})) {
    const s = u.steps.find((x) => x.id === levelId);
    if (s) return { unit: u, level: s.level };
  }
  return null;
}
