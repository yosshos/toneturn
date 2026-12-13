// SPEC-PRACTICE-LOOP P6: practice/loop.ts — one vocabulary (states, roles, the §1.4 branch names) for every module;
// labels only, no behaviour. The piece scheduler names the branch it took (Bps.branch, Bps.fired); the drills' and the
// list runs' takes map onto the same states.
import { describe, expect, it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { initPlan, nextTask, recordRep } from '../src/engine/piece/coach';
import { adoptBalanced, balancedFirst, loopStateOf, pieceDecision } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps } from '../src/engine/piece/bps';
import { BRANCH_ORDER, drillDecision, listDecision, roleOfWhy, stateOfWhy } from '../src/engine/practice/loop';

describe('the loop vocabulary', () => {
  it('reasons map onto §1.2 states and §3.2 roles', () => {
    expect(stateOfWhy('weakest')).toBe('even');
    expect(stateOfWhy('new')).toBe('new');
    expect(stateOfWhy('narrow')).toBe('spot');
    expect(stateOfWhy('chosen')).toBe('spot');
    expect(stateOfWhy('safeRun')).toBe('run');
    expect(stateOfWhy('challenge')).toBe('challenge');
    expect(stateOfWhy('weakest', { untimed: true })).toBe('meet');
    expect(stateOfWhy('weakest', { join: true })).toBe('join');
    expect(roleOfWhy('weakest')).toBe('climb');
    expect(roleOfWhy('safeRun')).toBe('safe');
    expect(roleOfWhy('zoom', { whole: true })).toBe('run-rung');
    expect(roleOfWhy('challenge', { whole: true })).toBe('challenge-run');
    expect(roleOfWhy('cold')).toBe('cold');
    expect(BRANCH_ORDER.next[0]).toBe('N0');
  });
  it('drills and list runs', () => {
    expect(drillDecision({ kind: 'main', stage: 'free', bpm: 60 })).toMatchObject({ state: 'meet', branch: 'N4' });
    expect(drillDecision({ kind: 'main', stage: null, bpm: 90, challenge: true })).toMatchObject({ state: 'challenge', branch: 'N1' });
    expect(drillDecision({ kind: 'warmup', stage: null, bpm: 70 })).toMatchObject({ state: 'review', role: 'warm' });
    expect(drillDecision({ kind: 'main', stage: null, bpm: 80, coldCheck: true })).toMatchObject({ state: 'review', role: 'cold' });
    expect(drillDecision({ kind: 'main', stage: null, bpm: 80 })).toMatchObject({ state: 'even', role: 'climb', branch: 'N5' });
    expect(listDecision({ bpm: 100, follow: 1 })).toMatchObject({ state: 'challenge' });
  });
});

describe('the piece scheduler names its branch (labels only)', async () => {
  const item = libraryFor('piano').find((x) => x.id === 'behr-in-may')!;
  const p = await loadLibraryPiece(item);
  const target = libraryTarget(item, p);
  it('a fresh plan: a new visit (N3), then the climb on it (N5); the learner’s choice is N0; the state is a function of the plan', () => {
    let plan = adoptBalanced(initPlan(p, { target }, '2026-12-10'), p, 'piece:x');
    const t1 = nextTask(plan)!;
    expect(t1.bps?.branch).toBe('N3');
    expect(loopStateOf(plan)).toBe(pieceDecision(t1, plan).state);
    plan = recordRep(plan, t1, { acc: 1, timingOk: true }, new Date('2026-12-10T10:00:00Z')).state;
    const t2 = nextTask(plan)!;
    expect(['N1', 'N5']).toContain(t2.bps?.branch);
    const chosen = balancedFirst(plan, [2]);
    // (the chosen visit started when it was chosen: the take on it is the climb on the open visit)
    expect(nextTask(chosen)).toMatchObject({ from: 1, to: 2, bps: { why: 'chosen' } });
    expect(pieceDecision(nextTask(chosen)!, chosen).state).toBe('spot');
  });
  it('record names the after-take branches in §1.4 order (A1 … A5)', () => {
    const plan = adoptBalanced(initPlan(p, { target }, '2026-12-10'), p, 'piece:x');
    const eng = Bps.of(cloneBps(plan.bps!), BPS_TUNED);
    for (let i = 0; i < 40; i++) {
      const t = eng.next(1200);
      const notes = Object.fromEntries(Array.from({ length: t.to - t.from + 1 }, (_, k) => [t.from + k, 4]));
      eng.record(t, { barErrors: i % 4 === 3 ? { [t.from]: 3 } : {}, barNotes: notes, acc: i % 4 === 3 ? 0.6 : 1, clean: i % 4 !== 3, dur: 20 });
      const order = BRANCH_ORDER.record;
      const idx = eng.fired.map((b) => order.indexOf(b));
      expect(idx).toEqual([...idx].sort((a, b) => a - b));
      // (a missed challenge is A1 — the challenge branch comes first in §1.4's order)
      if (i % 4 === 3 && t.bpm !== null && !t.zoom) expect(eng.fired[0]).toBe(t.chal ? 'A1' : 'A2');
    }
  });
});
