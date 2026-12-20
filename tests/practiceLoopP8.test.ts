// SPEC-PRACTICE-LOOP P8: one frustration ladder (drills/tempoRule.ts frustration) for every module; the voice run rungs onto the shared rule on a grid
// (tempoRule gridLadder, owner Q11).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { FRUSTRATION, frustration, STEP_MAX, gridLadder, HOLDS_BACK, MOVE_ON, retryStep, type MissGrade } from '../src/engine/tempo/step';
import { MISSES_TO_PARK, PLATEAU_TAKES } from '../src/engine/drills/coach';
import { STEP_TAKES } from '../src/engine/drills/keyCoach';
import { stepEasy, stepOpen, STEP_FLOOR_MISSES, STEP_MAX_EASY } from '../src/engine/challenge';
import { nextRungs, RUNGS, type Rung } from '../src/engine/runRung';


describe('one frustration ladder', () => {
  it('the modules read their counts from it (none re-declared)', () => {
    expect([MOVE_ON, HOLDS_BACK, MISSES_TO_PARK, STEP_TAKES, PLATEAU_TAKES]).toEqual([FRUSTRATION.list.moveOn, FRUSTRATION.list.holdsBack, FRUSTRATION.key.park, FRUSTRATION.item.stepTakes, FRUSTRATION.plateau]);
    // (SPEC-VARIATION-STEPS: one floor count for every module, owner Q1)
    expect(STEP_FLOOR_MISSES).toBe(2);
    const src = (f: string) => readFileSync(f, 'utf8');
    expect(src('src/engine/piece/bps.ts')).toMatch(/frustration\('segment'/);
    expect(src('src/engine/drills/coach.ts')).toMatch(/frustration\('key'/);
    expect(src('src/engine/drills/keyCoach.ts')).toMatch(/frustration\('item'/);
    expect(src('src/engine/tempo/step.ts')).toMatch(/frustration\('list'/);
  });
  it('a piece visit: untimed first when far under (once), narrow at 2, then stall → narrow next → park', () => {
    expect(frustration('segment', { misses: 1, far: true })).toEqual({ ease: { kind: 'untimed' } });
    expect(frustration('segment', { misses: 1, far: true, helped: true })).toEqual({});
    expect(frustration('segment', { misses: 2, canNarrow: true })).toEqual({ narrow: true });
    expect(frustration('segment', { misses: 2, canNarrow: false })).toEqual({});
    expect(frustration('segment', { misses: 3, stalls: 1 }).leave).toBe('stall');
    expect(frustration('segment', { misses: 3, stalls: 2 }).leave).toBe('narrowNext');
    expect(frustration('segment', { misses: 3, stalls: 3 }).leave).toBe('park');
  });
  it('the step-down at the floor (SPEC-VARIATION-STEPS, was the floor rescue): untimed, never a leave; after STEP_MAX → left (parked); its easier takes: clean → return, STEP_MAX_EASY misses → leave', () => {
    // (helped: an untimed pass was already given — the step-down still gets its own)
    expect(frustration('segment', { misses: 2, atFloor: true, helped: true, canNarrow: false, step: 'floor' })).toEqual({ ease: { kind: 'untimed' }, step: 'floor' });
    expect(frustration('segment', { misses: 2, atFloor: true, helped: true, canNarrow: true, step: 'floor' })).toEqual({ ease: { kind: 'untimed' }, step: 'floor', narrow: true });
    expect(frustration('segment', { misses: 3, atFloor: true, helped: true, stalls: 3, step: 'floor' })).toEqual({ ease: { kind: 'untimed' }, step: 'floor' });
    expect(frustration('segment', { misses: 2, atFloor: true, helped: true, canNarrow: false, step: 'floor', steps: STEP_MAX, stalls: 1 })).toEqual({ leave: 'park' });
    const o = stepOpen('u', 'x', { kind: 'untimed' }, 'floor', 'one');
    expect(stepEasy(o, 'clean').step).toBe('return');
    expect(stepEasy(o, 'miss').step).toBe('again');
    expect(stepEasy({ ...o, easy: STEP_MAX_EASY - 1 }, 'miss').step).toBe('leave');
  });
  it('the key session: today’s limit after STEP_TAKES or a failed step back; a step-down: hands separately or free time, after STEP_MAX the limit', () => {
    expect(frustration('item', { misses: 1, stepTakes: STEP_TAKES - 1 }).leave).toBeUndefined();
    expect(frustration('item', { misses: 1, stepTakes: STEP_TAKES }).leave).toBe('limit');
    expect(frustration('item', { misses: 1, backFailed: true }).leave).toBe('limit');
    expect(frustration('item', { misses: 1, atFloor: true, step: null })).toEqual({});
    expect(frustration('item', { misses: 2, atFloor: true, step: 'floor' })).toEqual({ ease: { kind: 'untimed' }, step: 'floor' });
    expect(frustration('item', { misses: 2, atFloor: true, step: 'floor', hands: true })).toEqual({ ease: { kind: 'hands' }, step: 'floor' });
    expect(frustration('item', { misses: 3, step: 'run', axis: { axis: 'dynamics', mark: 'lens:even-p' } })).toEqual({ ease: { kind: 'axis', axis: 'dynamics', mark: 'lens:even-p' }, step: 'run' });
    expect(frustration('item', { misses: 2, atFloor: true, step: 'floor', steps: STEP_MAX })).toEqual({ leave: 'limit' });
  });
  it('lists: HOLDS_BACK holds one mark back, MOVE_ON misses move on (unless the item stays) — retryStep reads it', () => {
    expect(frustration('list', { misses: MOVE_ON })).toEqual({ leave: 'next' });
    expect(frustration('list', { misses: MOVE_ON, stay: true })).toEqual({});
    expect(frustration('list', { misses: 1, holds: HOLDS_BACK, stay: true })).toEqual({ back: true });
    let r = retryStep(null, 'x', 80, 'not', { grade: 'one' } as MissGrade, { npb: 2 });
    r = retryStep(r.run, 'x', r.bpm, 'not', { grade: 'one' } as MissGrade, { npb: 2 });
    expect(retryStep(r.run, 'x', r.bpm, 'not', { grade: 'one' } as MissGrade, { npb: 2 }).step).toBe('next');
  });
});

describe('the voice run rungs on the shared grid rule (Q11)', () => {
  it('gridLadder reproduces the rung table exactly (every rung × result × misses)', () => {
    for (const rung of RUNGS)
      for (const result of ['pass', 'miss', 'none'] as const)
        for (const misses of [0, 1] as const) {
          const n = nextRungs({ 4: { rung, misses } }, [{ level: 4, rung, result }])[4];
          const g = gridLadder<Rung>(RUNGS, rung, result, misses);
          expect(n, `${rung} ${result} ${misses}`).toEqual({ rung: g.at, misses: g.misses ? 1 : 0 });
        }
    // the old rules, spelled out
    expect(gridLadder(RUNGS, 0.6, 'pass', 0).at).toBe(0.8);
    expect(gridLadder(RUNGS, 1, 'miss', 0).at).toBe(0.8);
    expect(gridLadder(RUNGS, 0.8, 'miss', 1)).toEqual({ at: 0.6, misses: 0 });
    expect(gridLadder(RUNGS, 0.6, 'miss', 1)).toEqual({ at: 0.6, misses: 0 });
  });
});
