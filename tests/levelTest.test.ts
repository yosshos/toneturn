import { describe, expect, it } from 'vitest';
import { advance, nextStep, recordTake, startState, type Verdict } from '../src/engine/voiceLevelTest';
import { families } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { stepKeys } from '../src/engine/testUnits';
import { levelTestUnits } from './levelTest/reach';

const run = (n: number, answer: (i: number) => Verdict) => {
  let s = startState(n);
  const seen: number[] = [];
  while (s.at >= 0) {
    seen.push(s.at);
    s = advance(recordTake(s, answer(s.at)), n);
  }
  return { s, seen };
};

// The instrument test's steps come from the unit registry (SPEC-LEVEL-TEST-ADAPTIVE v0.4); the bracket state machine
// below is the voice test's (src/engine/voiceLevelTest.ts).
describe('level test steps', () => {
  for (const [emph, tracks] of [['classical', ['classical']], ['jazz', ['jazz']], ['both', ['classical', 'jazz']]] as const)
    it(`every step of the ${emph} piano test is a real level of its family that generates in its key`, () => {
      const cat = families('piano');
      for (const u of levelTestUnits('piano', { tracks }))
        for (const s of u.steps) {
          const f = cat.find((x) => x.levels.some((l) => l.id === s.id));
          const lv = f?.levels.find((l) => l.id === s.id);
          expect(lv, s.id).toBeTruthy();
          expect(f!.id, s.id).toBe(s.family);
          const d = generate({ ...lv!.specs[0], key: stepKeys(s.id)[0] ?? 0 });
          expect(d.notes?.length ?? 1, s.id).toBeGreaterThan(0);
        }
    });

  for (const inst of ['guitar', 'bass', 'drums'] as const)
    it(`every step of the ${inst} test is a real level of its family that generates`, () => {
      const cat = families(inst);
      for (const u of levelTestUnits(inst))
        for (const s of u.steps) {
          const f = cat.find((x) => x.levels.some((l) => l.id === s.id));
          const lv = f?.levels.find((l) => l.id === s.id);
          expect(lv, s.id).toBeTruthy();
          expect(f!.id, s.id).toBe(s.family);
          const d = generate({ ...lv!.specs[0], key: stepKeys(s.id)[0] ?? 0 });
          expect(d, s.id).toBeTruthy();
        }
    });

  it('never stays on one step: a miss moves on, at most one retry after "almost"', () => {
    const { seen } = run(5, () => 'not');
    expect(seen).toEqual([1, 0]);
    const a = run(5, () => 'almost');
    expect(a.seen).toEqual([1, 1]);
    expect(a.s.edge).toBe(1);
  });

  it('climbs fast when clean and bisects after a miss', () => {
    const { s, seen } = run(5, (i) => (i <= 2 ? 'clean' : 'not'));
    expect(seen).toEqual([1, 3, 2]);
    expect(s.lo).toBe(2);
    const top = run(5, () => 'clean');
    expect(top.seen).toEqual([1, 3, 4]);
    expect(top.s.lo).toBe(4);
  });

  it('a section takes at most four takes', () => {
    for (const pat of [['clean', 'almost', 'almost', 'not', 'clean'], ['almost', 'clean', 'almost', 'clean', 'not']] as Verdict[][]) {
      let k = 0;
      const { seen } = run(5, () => pat[k++ % pat.length]);
      expect(seen.length).toBeLessThanOrEqual(4);
    }
  });


  it('nextStep is null once bracketed', () => {
    expect(nextStep({ at: 1, lo: 1, hi: 2, edge: null, takes: 2, retried: [], last: 'not' }, 5)).toBeNull();
  });
});

describe('a course measures its own areas', () => {
  it('the ear course placement has no voice, instrument or creative sections', async () => {
    const { placementSkills } = await import('../src/engine/placement');
    const { COURSE_AREAS } = await import('../src/engine/courses');
    const { domainOf } = await import('../src/engine/rating');
    const ks = placementSkills({ singing: true, areas: COURSE_AREAS.ear });
    expect(ks.length).toBeGreaterThan(5);
    for (const k of ks) expect(['pitch', 'time', 'memory', 'reading']).toContain(k === 'rhythm-reading' ? 'time' : domainOf(k));
    expect(placementSkills({ singing: true }).length).toBeGreaterThan(ks.length);
  });
});
