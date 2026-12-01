// SPEC-TEACHER-VIEW v32.4 §4.2.1: the session run's engine half (engine/activeRun.ts). The App wiring and the UI halves
// of these fixtures come with the App.tsx refactor (BUILD-TV-PHASE0, pass 2).
import { describe, expect, it } from 'vitest';
import {
  adoptRefs, allowed, creditWorkout, defaultRunFor, detachRun, drillsGameStars, dropRunStep, endRunPlan, exitRoute, licksLabel, notePathResultStep, onLicksSection, onRoute,
  relabel, runRow, startRun, type ActiveRun, type PendingResult,
} from '../src/engine/activeRun';

const NOW = 1764000000000;
const take = (run: ActiveRun, clean = true, xp = 4): ActiveRun => ({ ...run, tally: { takes: run.tally.takes + 1, clean: run.tally.clean + (clean ? 1 : 0), xp: run.tally.xp + xp } });
const pathTech = (stepId = 'tech:k-scales-2') => startRun({ origin: 'drills', label: stepId, stepId, drillFrom: 'path' }, NOW);
const pending = (id: string): PendingResult => ({ pendingStep: { id, kind: 'tech', after: null }, checkTech: null, repOpen: null });

/** Walk a route sequence through the rule; returns the rows written and the run at the end. */
function walk(run0: ActiveRun | null, routes: string[], section?: 'library' | 'mine' | 'challenges' | 'transcribe') {
  let run = run0;
  let prev: string | null = run0?.origin ?? null;
  const rows: ReturnType<typeof runRow>[] = [];
  for (const next of routes) {
    const d = onRoute(run, prev, next, { section, now: NOW + 1 });
    if (d.pairedMove && run) {
      const r = runRow(run);
      if (r) rows.push(r);
      run = relabel(run, d.pairedMove.origin, d.pairedMove.label);
    }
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
  it('tv-take-to-take-clears: path tech A → Licks → Home: two rows, the second `licks`; nothing credited to A', () => {
    let r = walk(take(pathTech('tech:a')), ['licks']);
    expect(r.rows).toEqual([{ kind: 'tech', label: 'tech:a', takes: 1, clean: 1, xp: 4 }]);
    expect(r.run?.label).toBe('licks');
    expect(r.run?.stepId).toBeNull();
    r = walk(take(r.run!), ['home']);
    expect(r.rows).toEqual([{ kind: 'tech', label: 'licks', takes: 1, clean: 1, xp: 4 }]);
  });
  it('tv-rep-drill-to-licks-label: a repertoire drill run → a Licks address: the repertoire row, then the Licks run', () => {
    const rep = startRun({ origin: 'drills', label: 'technique', drillFrom: 'repertoire', rep: { course: 'keys', id: 'autumn', after: null } }, NOW);
    const r = walk(take(take(rep)), ['licks']);
    expect(r.rows).toEqual([{ kind: 'rep', rep: { course: 'keys', id: 'autumn', after: null }, takes: 2, clean: 2, xp: 8 }]);
    expect(r.run?.label).toBe('licks');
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
    const run = defaultRunFor('drills', null, NOW)!;
    expect(onRoute(run, 'drills', 'drills')).toEqual({ end: false, pairedMove: null, create: null });
  });
  it('tv-encore-label-from-section: Licks › Mine is labelled `encore`; go("encore") is one licks run labelled encore', () => {
    expect(walk(null, ['licks'], 'mine').run?.label).toBe('encore');
    expect(defaultRunFor('encore', null, NOW)).toMatchObject({ origin: 'licks', label: 'encore' });
    expect(licksLabel('challenges')).toBe('licks');
  });
  it('tv-licks-section-switch-label: library ↔ Mine writes under the old label; Challenges and transcribe switches keep it', () => {
    const run = take(defaultRunFor('licks', 'library', NOW)!);
    expect(onLicksSection(run, 'library', 'mine')).toEqual({ writeOld: true, label: 'encore' });
    expect(onLicksSection(run, 'library', 'challenges')).toBeNull();
    expect(onLicksSection(run, 'library', 'transcribe')).toBeNull();
    expect(relabel(run, 'licks', 'encore').tally.takes).toBe(0);
  });
  it('tv-licks-transcribe-tab-single-write: licks ↔ transcribe-coach is one paired move (one write), the measured step stays', () => {
    const run = take(startRun({ origin: 'licks', label: 'licks', measuredStep: { id: 'lick:1' } }, NOW));
    const r = walk(run, ['transcribe-coach']);
    expect(r.rows).toHaveLength(1);
    expect(r.run).toMatchObject({ origin: 'transcribe-coach', label: 'transcribe', measuredStep: { id: 'lick:1' } });
    const back = walk(take(r.run!), ['licks'], 'library');
    expect(back.rows).toEqual([{ kind: 'tech', label: 'transcribe', takes: 1, clean: 1, xp: 4 }]);
    expect(back.run?.label).toBe('licks');
  });
});

describe('endRun / detachRun', () => {
  it('tv-onused-zero-takes: 0 takes with Licks onUsed XP writes nothing (the XP is in openTakeXp)', () => {
    const run = { ...defaultRunFor('licks', 'library', NOW)!, tally: { takes: 0, clean: 0, xp: 6 } };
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
    const plan = endRunPlan(run, { lickOpen: { value: 'l1', owner: NOW }, lickReview: { value: 'r', owner: NOW + 5 }, transcribePiece: null });
    expect(plan.clearRefs).toEqual(['lickOpen']);
  });
  it('tv-ui-ref-adopted-by-default-run: a ref set while no run exists is adopted by the default run', () => {
    const run = defaultRunFor('licks', 'library', NOW + 9)!;
    const refs = adoptRefs(run, { lickOpen: { value: 'l1', owner: null }, transcribePiece: { value: 'p', owner: 3 } });
    expect(refs.lickOpen?.owner).toBe(NOW + 9);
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
