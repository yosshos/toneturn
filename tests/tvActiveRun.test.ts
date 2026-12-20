// SPEC-TEACHER-VIEW v32.4 §4.2.1: the session run's engine half (engine/activeRun.ts). The App wiring and the UI halves
// of these fixtures come with the App.tsx refactor (BUILD-TV-PHASE0, pass 2).
import { describe, expect, it } from 'vitest';
import {
  adoptRefs, allowed, creditWorkout, defaultRunFor, detachRun, drillsGameStars, dropRunStep, endRunPlan, exitRoute, notePathResultStep, onRoute,
  relabel, runRow, startRun, type ActiveRun, type PendingResult,
} from '../src/engine/activeRun';

const NOW = 1764000000000;
const take = (run: ActiveRun, clean = true, xp = 4): ActiveRun => ({ ...run, tally: { takes: run.tally.takes + 1, clean: run.tally.clean + (clean ? 1 : 0), xp: run.tally.xp + xp } });
const pathTech = (stepId = 'tech:k-scales-2') => startRun({ origin: 'drills', label: stepId, stepId, drillFrom: 'path' }, NOW);
const pending = (id: string): PendingResult => ({ pendingStep: { id, kind: 'tech', after: null }, checkTech: null, repOpen: null });

/** Walk a route sequence through the rule; returns the rows written and the run at the end. */
function walk(run0: ActiveRun | null, routes: string[]) {
  let run = run0;
  let prev: string | null = run0?.origin ?? null;
  const rows: ReturnType<typeof runRow>[] = [];
  for (const next of routes) {
    const d = onRoute(run, prev, next, { now: NOW + 1 });
    if (d.end && run) {
      const r = endRunPlan(run).row;
      if (r) rows.push(r);
      run = null;
    }
    if (d.create) run = d.create;
    prev = next;
  }
  return { rows, run };
}

describe('the route rule', () => {
  it('tv-tool-detour-keeps-run: path tech run → a tool → back keeps the run; the step is credited at its end', () => {
    let run = take(take(pathTech()));
    const { rows, run: after } = walk(run, ['metronome', 'drills']);
    expect(rows).toEqual([]);
    expect(after).toBe(run);
    run = after!;
    expect(allowed(run, 'charts')).toBe(true);
    expect(allowed(run, 'home')).toBe(false);
  });
  it('tv-tool-chain-back-clears: path tech A → Metronome → Tuner → Tuner Back (home): one tech:<A> row, nothing left', () => {
    const { rows, run } = walk(take(take(take(pathTech('tech:a')))), ['metronome', 'tuner', 'home']);
    expect(rows).toEqual([{ kind: 'tech', label: 'tech:a', takes: 3, clean: 3, xp: 12 }]);
    expect(run).toBeNull();
  });
  it('tv-take-to-take-clears: path tech A → Encore → Home: two rows, the second `encore`; nothing credited to A', () => {
    let r = walk(take(pathTech('tech:a')), ['encore']);
    expect(r.rows).toEqual([{ kind: 'tech', label: 'tech:a', takes: 1, clean: 1, xp: 4 }]);
    expect(r.run?.label).toBe('encore');
    expect(r.run?.stepId).toBeNull();
    r = walk(take(r.run!), ['home']);
    expect(r.rows).toEqual([{ kind: 'tech', label: 'encore', takes: 1, clean: 1, xp: 4 }]);
  });
  it('tv-rep-drill-to-encore-label: a repertoire drill run → Encore: the repertoire row, then the Encore run', () => {
    const rep = startRun({ origin: 'drills', label: 'technique', drillFrom: 'repertoire', rep: { course: 'keys', id: 'autumn', after: null } }, NOW);
    const r = walk(take(take(rep)), ['encore']);
    expect(r.rows).toEqual([{ kind: 'rep', rep: { course: 'keys', id: 'autumn', after: null }, takes: 2, clean: 2, xp: 8 }]);
    expect(r.run?.label).toBe('encore');
  });
  it('tv-rep-melody-queue-writes-row: a repertoire queue run without a reference writes under its own label', () => {
    const q = startRun({ origin: 'drills', label: 'repertoire-melody', drillFrom: 'repertoire' }, NOW);
    expect(endRunPlan(take(q)).row).toEqual({ kind: 'tech', label: 'repertoire-melody', takes: 1, clean: 1, xp: 4 });
  });
  it('tv-default-run-from-route / tv-cold-start-default-run: a take screen with no run gets its default run', () => {
    expect(walk(null, ['drills']).run?.label).toBe('technique');
    expect(walk(null, ['songs']).run?.label).toBe('technique-songs');
    expect(walk(null, ['transcribe-coach']).run?.label).toBe('transcribe');
    expect(onRoute(null, null, 'drills', { now: NOW }).create?.origin).toBe('drills');
    expect(onRoute(null, null, 'home').create).toBeNull();
    // idempotent: the same route again changes nothing
    const run = defaultRunFor('drills', NOW)!;
    expect(onRoute(run, 'drills', 'drills')).toEqual({ end: false, create: null });
  });
  it('tv-encore-default-run: Encore is its own take screen, its run labelled `encore`; no Licks route (owner 2026-12-19)', () => {
    expect(walk(null, ['encore']).run).toMatchObject({ origin: 'encore', label: 'encore' });
    expect(defaultRunFor('licks', NOW)).toBeNull();
    expect(walk(null, ['licks']).run).toBeNull();
  });
  it('tv-vocab-licks-relabel: Drills entering Vocabulary\'s licks relabels its run (`technique` → `licks`): the tally starts over', () => {
    const run = take(defaultRunFor('drills', NOW)!);
    const l = relabel(run, 'drills', 'licks');
    expect(l).toMatchObject({ origin: 'drills', label: 'licks' });
    expect(l.tally.takes).toBe(0);
    // the Drills run survives tools and its own screen, ends anywhere else (a lick step's run too)
    const step = take(startRun({ origin: 'drills', label: 'licks', measuredStep: { id: 'lick:1' } }, NOW));
    expect(walk(step, ['metronome', 'drills']).rows).toEqual([]);
    expect(walk(step, ['transcribe-coach']).rows).toEqual([{ kind: 'tech', label: 'licks', takes: 1, clean: 1, xp: 4 }]);
  });
});

describe('endRun / detachRun', () => {
  it('tv-onused-zero-takes: 0 takes with a lick onUsed XP writes nothing (the XP is in openTakeXp)', () => {
    const run = { ...defaultRunFor('drills', NOW)!, tally: { takes: 0, clean: 0, xp: 6 } };
    expect(endRunPlan(run).row).toBeNull();
  });
  it('tv-rep-drill-zero-takes-no-stale: a drill way with 0 takes, then another queue: nothing written for the first', () => {
    const a = startRun({ origin: 'drills', label: 'technique', drillFrom: 'repertoire', rep: { course: 'keys', id: 'x', after: null } }, NOW);
    const r = walk(a, ['home', 'drills']);
    expect(r.rows).toEqual([]);
    expect(r.run?.rep).toBeNull();
  });
  it('endRun drops the run\'s pending step whatever its kind', () => {
    const run = take(pathTech('tech:a'));
    const plan = endRunPlan(run);
    expect(plan.dropStepId).toBe('tech:a');
    expect(dropRunStep(pending('tech:a'), plan.dropStepId).pendingStep).toBeNull();
    expect(dropRunStep(pending('other'), plan.dropStepId).pendingStep?.id).toBe('other');
    expect(endRunPlan(run, {}, { fromWorkout: true }).clearWorkoutPending).toBe(true);
  });
  it('tv-endrun-clears-ui-refs: only refs owned by the ending run', () => {
    const run = pathTech();
    const plan = endRunPlan(run, { vocabOpen: { value: 'l1', owner: NOW }, encoreRef: { value: 'r', owner: NOW + 5 }, transcribePiece: null });
    expect(plan.clearRefs).toEqual(['vocabOpen']);
  });
  it('tv-ui-ref-adopted-by-default-run: a ref set while no run exists is adopted by the default run', () => {
    const run = defaultRunFor('drills', NOW + 9)!;
    const refs = adoptRefs(run, { vocabOpen: { value: 'l1', owner: null }, transcribePiece: { value: 'p', owner: 3 } });
    expect(refs.vocabOpen?.owner).toBe(NOW + 9);
    expect(refs.transcribePiece?.owner).toBe(3);
  });
  it('tv-own-exit-no-double-row / tv-detach-keeps-step-for-exit: an own exit detaches once; the later go() finds no run', () => {
    const run = take(take(take(take(pathTech('drills:g1')))));
    const d = detachRun(run, pending('drills:g1'));
    expect(d.step?.id).toBe('drills:g1');
    expect(d.pending.pendingStep).toBeNull();
    // the exit's go('path') with no run writes nothing
    expect(walk(null, ['path']).rows).toEqual([]);
    expect(drillsGameStars(0, 0, d.run)).toBe(3);
  });
  it('tv-vocal-detour-keeps-step: notePathResult makes no step read while a run is live', () => {
    const run = pathTech('drills:g2');
    expect(notePathResultStep(run, pending('drills:g2'))).toBeNull();
    expect(notePathResultStep(null, pending('lesson:1'))?.id).toBe('lesson:1');
  });
});

describe('the workout credit and stars', () => {
  it('tv-drills-game-workout-once: 3 / 5 clean → 2 stars and one credit with the step id', () => {
    expect(drillsGameStars(5, 3)).toBe(2);
    expect(drillsGameStars(5, 4)).toBe(3);
    expect(drillsGameStars(3, 1)).toBe(1);
    expect(drillsGameStars(2, 0)).toBe(0);
    expect(creditWorkout('tech-keys-1', { id: 'drills:g1', after: 'tech-keys-0' }, true)).toBe('drills:g1');
  });
  it('tv-checkpoint-workout-once / tv-leave-measured-back-no-stars: no stars → minutes only; the same row never twice; a null step credits a null id', () => {
    expect(creditWorkout('tech-keys-1', { id: 'chk:1', after: null }, false)).toBeNull();
    expect(creditWorkout('tech-keys-1', { id: 'chk:1', after: 'tech-keys-1' }, true)).toBeUndefined();
    expect(creditWorkout('tech-keys-1', null, true)).toBeNull();
    expect(creditWorkout(null, null, true)).toBeUndefined();
  });
  it('tv-workout-exits-route-consistent: every own exit goes to the workout run when opened from a block', () => {
    expect(exitRoute(true)).toBe('workoutrun');
    expect(exitRoute(false)).toBe('path');
  });
});
