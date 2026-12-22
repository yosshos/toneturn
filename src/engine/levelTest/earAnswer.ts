// The level test's by-ear answer rule (owner 2026-12-22): a course whose registry entry says `levelTestEar: 'instrument'`
// (the piano) asks its by-ear units only items answered by playing: hear, then play back. An item answered on the screen (a
// pick among buttons, a step grid, pitches entered on a neck) is identification, which is the Ear course's own test. The rule
// is data in, steps out, for every course alike; no course, family or level id here. The coverage guard: a by-ear unit's
// level left with no step under the rule is reported (`earRuleGaps`), never dropped silently (tests/levelTest/earAnswer.test.ts). Pure.

import type { TestUnit, UnitStep } from './types';

export type EarAnswerRule = 'instrument' | 'any';
export type StepAnswer = 'instrument' | 'screen';

/** The steps a unit's test may serve under the course's rule: in a by-ear unit with the 'instrument' rule, only the steps
 *  answered on the instrument (`answerOf`: the step's answer, read from its items); every other unit as it is. */
export function earRuleSteps<S extends Pick<UnitStep, 'id'>>(steps: readonly S[], channel: TestUnit['channel'] | null, rule: EarAnswerRule, answerOf: (stepId: string) => StepAnswer): S[] {
  return rule === 'instrument' && channel === 'byear' ? steps.filter((s) => answerOf(s.id) === 'instrument') : [...steps];
}

/** The coverage guard: the levels of each unit that held a step before the rule and hold none after it (`before` and `after`
 *  are the same course's units without and with the rule). An empty list = every level still measured. */
export function earRuleGaps(before: readonly Pick<TestUnit, 'key' | 'levels'>[], after: readonly Pick<TestUnit, 'key' | 'levels'>[]): { unit: string; level: number }[] {
  const out: { unit: string; level: number }[] = [];
  for (const u of before) {
    const a = after.find((x) => x.key === u.key);
    for (const L of u.levels) if (!a?.levels.includes(L)) out.push({ unit: u.key, level: L });
  }
  return out;
}
