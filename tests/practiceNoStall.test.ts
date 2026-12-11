// SPEC-PRACTICE-LOOP P9 (§9): ONE no-stall sweep for every module that practises material at a tempo. The two sweeps it
// replaces (tests/pieceNoStall.test.ts, tests/drillsNoStall.test.ts) are its drivers now — tests/noStall/piece.ts drives
// the piece coach through its app entry points (initPlan → adoptBalanced → startDay → nextTask → recordRep /
// recordSpotFree, the line from balancedGate / gateLine), tests/noStall/drills.ts drives By key, By topic, the daily
// workout, the axis jump, Licks and Encore through the functions their screens call (coachStart / coachTake / coachAfter,
// applyListTake + listOpen + hfStep). One learner set for both (Profile): clean, mostly, ceiling, returning, expert (I25),
// beginner (a reach from 55 % of the target, +10 % a session) and struggling (lucky-sloppy, p = 0.5); the own-tempo
// learners (O1–O6) and the challenge checks (I9, I10, I17–I24) run over the same drivers. K and SAME_MAX come from each
// context's constants (piece spotExit + 1 + runStreak; coaches VISIT_TAKES + VISIT_EXTRA + 1; lists LIST_RAISE_AFTER + 1).
//
// Where every invariant of the two old sweeps is now (none dropped):
//   piece  I1 I2 I3 I4 I5 I6 I7 I8 I9 I10 I12 I13 I25, I26 (the floor rule, 2026-12-11), O1–O5, the In May morning replay, the In May 12-10 replays (I12,
//          I13, the plan migration)                                           → pieceSuites (tests/noStall/piece.ts)
//   drills I1 I2 I3 I4 I5 I17 I18 I21 I24 I25, P6 (loop words), recs 3–6, the flat-item and treadmill checks, the
//          A-major replay (fixtures/drillReplay1209.json), O1–O6                → drillSuites (tests/noStall/drills.ts)
//   new    the beginner and struggling learners on every driver; Licks opened through listOpen (the untimed first stage,
//          the warm-up and the measuring take, P8); I11 (run lag answered), I13 across modules, I15 (one action, one
//          transition: the list and voice rows), I16 (a listen changes no tempo)            → below
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { pieceSuites } from './noStall/piece';
import { drillSuites } from './noStall/drills';
import { CHAL_TAU0, chalCountStart, chalDue, chalEnd, chalHazard, chalTau, chalWhyNot } from '../src/engine/challenge';
import { families, specDrills } from '../src/engine/drills/plan';
import { COMFORT_ALIAS, matItemId } from '../src/engine/practice/materialAlias';
import { FRUSTRATION, gridLadder, retryStep, type MissGrade } from '../src/engine/drills/tempoRule';
import { RUNGS, type Rung } from '../src/engine/runRung';
import { listChalStart, listOpen } from '../src/engine/drills/exerciseGroup';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { initPlan, nextTask } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { flowTask, heardIn, heardPassage, initFlow, meet } from '../src/engine/piece/stages';

pieceSuites();
drillSuites();

describe('the one sweep: across modules (P9)', () => {
  it('I11: a whole run that lags the spots has the strictly higher challenge hazard, the more the further behind', () => {
    for (const t of [1, 3, 6, 10]) {
      const none = chalHazard(t, chalTau({ r10: 1, streak: 4 }));
      const some = chalHazard(t, chalTau({ r10: 1, streak: 4, lag: Math.log(100 / 95), runStep: 0.04 }));
      const far = chalHazard(t, chalTau({ r10: 1, streak: 4, lag: Math.log(100 / 85), runStep: 0.04 }));
      expect(some).toBeGreaterThan(none);
      expect(far).toBeGreaterThan(some);
    }
    // the owner's Minuet run after 11:20 (§9 replay): g_lag ≈ 3.4
    expect(CHAL_TAU0 / chalTau({ r10: 1, streak: 4, lag: Math.log(100 / 91), runStep: 0.04 })).toBeCloseTo(3.36, 1);
  });

  it('I13 across modules: identical material is one record and one challenge gap in every module', () => {
    const [a, b] = Object.entries(COMFORT_ALIAS).find(([x, y]) => x.split(':').length === 3 && y.split(':').length === 3)!;
    const idOf = (k: string) => `${k.split(':')[0]}:${k.split(':')[1]}:0:${k.split(':')[2]}`;
    expect(matItemId(idOf(a))).toBe(matItemId(idOf(b)));
    chalEnd(chalCountStart(), 0, 1_000_000, idOf(b), 'keySession', 1_000_000);
    for (const module of ['topic', 'workout', 'licks', 'encore']) {
      const due = chalDue(chalCountStart(), { module, tidy: 5, takes: 20, fails: 0, seed: 1, startedAt: 1_000_000, now: 1_030_000, minutes: 30, mat: idOf(a), wall: 1_030_000 } as never);
      expect(due).toBe(false);
      expect(chalWhyNot).toBe('gapX');
    }
  });

  it('I15: one learner action, one transition — the list run and the voice run rows of the table', () => {
    const d = specDrills(families('piano').find((f) => f.id === 'scales')!.levels[0], 0, 'fifths-up')[0];
    const one = { grade: 'one' } as MissGrade;
    // a counted miss drops; the MOVE_ON-th not-clean take in a row moves on; a clean take clears the run
    let r = retryStep(null, d.itemId, 90, 'not', one, { npb: 2 });
    expect(r.step).toBe('slower');
    expect(r.bpm).toBeLessThan(90);
    for (let k = 2; k < FRUSTRATION.list.moveOn; k++) r = retryStep(r.run, d.itemId, r.bpm, 'not', one, { npb: 2 });
    expect(retryStep(r.run, d.itemId, r.bpm, 'not', one, { npb: 2 }).step).toBe('next');
    expect(retryStep(r.run, d.itemId, r.bpm, 'clean', null, { npb: 2 })).toEqual({ run: null, step: 'clean', bpm: r.bpm });
    // a hold plays again at one tempo; the HOLDS_BACK-th hold there steps back (never the same take indefinitely)
    let h = retryStep(null, d.itemId, 90, 'almost', null, { npb: 2, stay: true });
    expect(h.step).toBe('again');
    for (let k = 1; k < FRUSTRATION.list.holdsBack; k++) h = retryStep(h.run, d.itemId, 90, 'almost', null, { npb: 2, stay: true });
    expect(h.step).toBe('back');
    // the voice run (no challenge): a pass climbs one rung, a miss at the top steps down at once, the grid.down-th miss in
    // a row below it steps down one, never under the floor
    expect(gridLadder<Rung>(RUNGS, 0.6, 'pass', 0).at).toBe(0.8);
    expect(gridLadder<Rung>(RUNGS, 1, 'miss', 0).at).toBe(0.8);
    let g: { at: Rung; misses: number } = { at: 0.8, misses: 0 };
    for (let k = 0; k < FRUSTRATION.grid.down; k++) g = gridLadder<Rung>(RUNGS, g.at, 'miss', g.misses);
    expect(g.at).toBe(0.6);
    expect(gridLadder<Rung>(RUNGS, 0.6, 'miss', 5).at).toBe(0.6);
    // a list run opens a never-played item untimed (P8)
    expect(listOpen(listChalStart(Date.UTC(2026, 11, 10)), undefined, d, { now: Date.UTC(2026, 11, 10), ask: 70 }).kind).toBe('meet');
  });

  it('I16: a listen changes no tempo — the next take is the planned take; before the first read it costs the credit only', async () => {
    const item = libraryFor('piano').find((x) => x.id === 'minuet-g-anh114')!;
    const p = await loadLibraryPiece(item);
    const plan = adoptBalanced(initPlan(p, { target: libraryTarget(item, p) }, '2026-12-10'), p, 'piece:minuet');
    const f0 = meet(initFlow(p, plan, 'strict'), true);
    const before = flowTask(plan, f0, p);
    const t0 = nextTask(plan)!;
    const f1 = heardPassage(plan, f0, t0.from, t0.to);
    expect(JSON.stringify(flowTask(plan, f1, p))).toBe(JSON.stringify(before));
    expect(nextTask(plan)).toEqual(t0);
    if (f0.read) expect(heardIn(f1, t0.from, t0.to)).toBe(true);
  });
});
