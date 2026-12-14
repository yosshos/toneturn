// SPEC-VARIATION-STEPS S2 and S5: an easier take (kind `remedy`) never passes, never writes a history row, a staircase move
// or tendencies; a missed one cuts the clean run, a clean one never inflates it (no challenge from easy takes); and a
// learner who misses on purpose gains nothing: the hard combination returns or is owed, the easier takes are capped.
import { describe, expect, it } from 'vitest';
import { TAKE_KIND } from '../src/engine/drills/tendency';
import { runClean, runCut, runNext, stepEasy, stepOpen, stepOwe, STEP_MAX_EASY, type PracticeRun } from '../src/engine/challenge';
import { STEP_MAX } from '../src/engine/drills/tempoRule';

describe('the easier take writes nothing that can pass (S2)', () => {
  it('TAKE_KIND.remedy: history, staircase, passes and tendencies all false', () => {
    expect(TAKE_KIND.remedy).toEqual({ history: false, staircase: false, passes: false, tendencies: false });
  });
  it('a missed easier take clears the unit’s clean run; a clean one leaves it as it was', () => {
    const r: PracticeRun = runNext(runNext({}, 'u', 'clean', false), 'u', 'clean', false);
    expect(runClean(runCut(r, 'u'), 'u')).toBe(0);
    // (the module simply does not feed a clean easier take to runNext: the run is unchanged)
    expect(runClean(r, 'u')).toBe(2);
  });
});

describe('no escape (S5)', () => {
  it('a learner who misses every easier take: left after STEP_MAX_EASY with the return owed; never more than STEP_MAX × STEP_MAX_EASY easy takes', () => {
    let easy = 0;
    let owed = {};
    for (let k = 0; k < STEP_MAX; k++) {
      let s = stepOpen('u', 'hard', { kind: 'untimed' }, 'run', 'reset');
      let step = 'again';
      while (step === 'again') {
        ({ step, s } = stepEasy(s, 'miss'));
        easy++;
      }
      expect(step).toBe('leave');
      owed = stepOwe(owed, s, k);
    }
    expect(easy).toBe(STEP_MAX * STEP_MAX_EASY);
    expect(owed).toEqual({ u: { combo: 'hard', ease: 'untimed', at: 1 } });
  });
  it('a learner who plays the easier take clean is sent back to the hard one at once (1 or 2 takes)', () => {
    for (const g of ['one', 'reset'] as const) {
      let s = stepOpen('u', 'hard', { kind: 'hands' }, 'floor', g);
      let n = 0;
      let step = 'again';
      while (step === 'again') {
        ({ step, s } = stepEasy(s, 'clean'));
        n++;
      }
      expect(step).toBe('return');
      expect(n).toBe(g === 'one' ? 1 : 2);
    }
  });
});
