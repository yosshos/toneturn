// SPEC-VARIATION-STEPS S1 (owner 2026-12-14, all 4 defaults approved): the step-down after misses — ONE run counter and
// ONE ladder in the shared engine (challenge.ts runNext / stepDue / stepEasy, tempoRule.ts frustration's `ease`,
// variation.ts pickStepDown). The shared rules first, then the key session driven take by take by the REAL coach: a
// learner who misses at the floor gets hands separately after 2 not-clean takes there (Q1), the hard take returns, and
// after STEP_MAX step-downs the stage is left for today (no loop).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { frustration, STEP_MAX } from '../src/engine/drills/tempoRule';
import { pickStepDown, varyMark, type Variation } from '../src/engine/drills/variation';
import {
  practiceVerdict,
  returnClean,
  runClean,
  runMiss,
  runNext,
  runNotClean,
  stepDue,
  stepEasy,
  stepOpen,
  stepOwe,
  stepPay,
  stepTrace,
  stepWhyNot,
  STEP_FLOOR_MISSES,
  STEP_MAX_EASY,
  STEP_RUN_MISSES,
  type PracticeRun,
  type RunVerdict,
} from '../src/engine/challenge';

const feed = (vs: RunVerdict[], floor = false, unit = 'u'): PracticeRun => vs.reduce<PracticeRun>((r, v) => runNext(r, unit, v, floor), {});

describe('one run per unit (challenge.ts runNext)', () => {
  it('clean / missed in a row; "almost" clears the miss run but counts as not clean; neutral leaves all', () => {
    expect(runClean(feed(['clean', 'clean']), 'u')).toBe(2);
    expect(runMiss(feed(['miss', 'miss', 'miss']), 'u')).toBe(3);
    const r = feed(['miss', 'miss', 'almost']);
    expect(runMiss(r, 'u')).toBe(0);
    expect(runNotClean(r, 'u')).toBe(3);
    expect(feed(['miss', 'neutral', 'miss'])).toEqual(feed(['miss', 'miss']));
    // a clean take clears both; other units are untouched
    expect(runNotClean(feed(['miss', 'clean']), 'u')).toBe(0);
    expect(runMiss(runNext(feed(['miss', 'miss']), 'v', 'clean', false), 'u')).toBe(2);
  });
  it('the floor count reads not-clean takes AT the floor only (a take above it starts it again)', () => {
    let r = runNext({}, 'u', 'miss', true);
    r = runNext(r, 'u', 'almost', true);
    expect(r.u.floor).toBe(2);
    expect(runNext(r, 'u', 'miss', false).u.floor).toBe(0);
  });
  it('owner Q2: a scored improvisation rule not kept makes a clean stage take a miss for the run only; unscored is ignored', () => {
    expect(practiceVerdict('clean', [{ kept: true }, { kept: false }])).toBe('miss');
    expect(practiceVerdict('clean', [{ kept: true }, { kept: null }])).toBe('clean');
    expect(practiceVerdict('almost', [{ kept: false }])).toBe('almost');
  });
});

describe('the trigger (stepDue, the mirror of chalDue)', () => {
  it('T1: STEP_FLOOR_MISSES (2, owner Q1) not clean in a row at the floor; T2: STEP_RUN_MISSES (3) misses in a row', () => {
    expect(STEP_FLOOR_MISSES).toBe(2);
    expect(STEP_RUN_MISSES).toBe(3);
    expect(stepDue(feed(['miss'], true), 'u', { module: 'keySession', atFloor: true })).toBeNull();
    expect(stepDue(feed(['miss', 'almost'], true), 'u', { module: 'keySession', atFloor: true })).toBe('floor');
    expect(stepDue(feed(['miss', 'miss']), 'u', { module: 'topic', atFloor: false })).toBeNull();
    expect(stepDue(feed(['miss', 'miss', 'miss']), 'u', { module: 'topic', atFloor: false })).toBe('run');
    // an "almost" in between clears T2
    expect(stepDue(feed(['miss', 'miss', 'almost', 'miss']), 'u', { module: 'list', atFloor: false })).toBeNull();
  });
  it('never nested, never after a break suggestion, never in the contexts of §2.7', () => {
    const r = feed(['miss', 'miss', 'miss']);
    expect(stepDue(r, 'u', { module: 'workout', atFloor: false, open: true })).toBeNull();
    expect(stepWhyNot).toBe('open');
    expect(stepDue(r, 'u', { module: 'workout', atFloor: false, rest: true })).toBeNull();
    for (const never of ['test', 'placement', 'round', 'cold', 'review', 'challenge', 'warm', 'closing', 'teacher', 'baseline', 'closerLast'] as const) {
      expect(stepDue(r, 'u', { module: 'improv', atFloor: false, never })).toBeNull();
      expect(stepWhyNot).toBe(never);
    }
  });
  it('every module asks the one stepDue (the trace)', () => {
    const r = feed(['miss', 'miss', 'miss']);
    for (const module of ['keySession', 'topic', 'workout', 'list', 'piece', 'improv'] as const) stepDue(r, 'u', { module, atFloor: false });
    for (const module of ['keySession', 'topic', 'workout', 'list', 'piece', 'improv']) expect(stepTrace[module].given).toBeGreaterThan(0);
  });
});

describe('the action: ONE axis off (variation.ts pickStepDown), else the unit’s own easier step', () => {
  const v: Variation = { kind: 'axis', v: { kind: 'reg', dir: 'up' }, plus: [{ kind: 'rhy', variant: 'dotted' }, { kind: 'split', lh: 1 }] } as Variation;
  it('the lowest measured success comes off; the rest of the combination stays', () => {
    const p = pickStepDown({ v, seed: 's', sources: [(a) => (a.axis === 'rhythm' ? 0.2 : a.axis === 'register' ? 0.6 : null)] });
    expect(p.off.axis).toBe('rhythm');
    expect(p.measured).toBeCloseTo(0.2);
    expect(varyMark(p.rest)).toBe('reg:up+split:1');
  });
  it('the first source with data wins (this session, then the marks, then axisWeak)', () => {
    const p = pickStepDown({ v, seed: 's', sources: [() => null, (a) => (a.axis === 'register' ? 0.1 : 0.9)] });
    expect(p.off.axis).toBe('register');
    // the main axis off: the first stacked one leads
    expect(varyMark(p.rest)).toBe('rhy:dotted+split:1');
  });
  it('no measure: the axis added last comes off (fading undoes the last scaffold first)', () => {
    const p = pickStepDown({ v, seed: 's' });
    expect(p.off.mark).toBe('split:1');
    expect(p.measured).toBeNull();
    // a one-axis combination steps down to the plain item
    expect(pickStepDown({ v: { kind: 'expr', c: [{ axis: 'loud', value: 'p' }] }, seed: 's' }).rest).toBeNull();
  });
  it('an expression combination: the axis off is weakestAxis of its take (the crescendo that missed, the staccato stays)', () => {
    const c: Variation = { kind: 'expr', c: [{ axis: 'artic', value: 'staccato' }, { axis: 'loud-shape', value: 'cresc', from: 'p' }] };
    const axes = [
      { axis: 'artic' as const, value: 'staccato', ok: true, n: 1 as const, sev: 0, line: { en: '', he: '' } },
      { axis: 'loud-shape' as const, value: 'cresc', from: 'p' as const, ok: false, n: 1 as const, sev: 0.7, line: { en: '', he: '' } },
    ];
    const p = pickStepDown({ v: c, seed: 's', take: { axes } });
    expect(p.off.mark).toBe('x:lshape-cresc-p');
    expect(p.measured).toBeCloseTo(0.3);
    expect(varyMark(p.rest)).toBe('x:artic-staccato');
  });
  it('frustration gives exactly one easier step: the axis, else hands separately, else free time (none when it has none)', () => {
    expect(frustration('item', { misses: 3, step: 'run', axis: { axis: 'feel', mark: 'feel:swing' }, hands: true }).ease).toEqual({ kind: 'axis', axis: 'feel', mark: 'feel:swing' });
    expect(frustration('item', { misses: 2, atFloor: true, step: 'floor', hands: true }).ease).toEqual({ kind: 'hands' });
    expect(frustration('item', { misses: 2, atFloor: true, step: 'floor' }).ease).toEqual({ kind: 'untimed' });
    expect(frustration('item', { misses: 2, atFloor: true, step: 'floor', freeOk: false })).toEqual({ leave: 'limit' });
    expect(frustration('segment', { misses: 2, atFloor: true, step: 'floor', canNarrow: true })).toEqual({ ease: { kind: 'untimed' }, narrow: true, step: 'floor' });
    expect(frustration('item', { misses: 2, atFloor: true, step: 'floor', steps: STEP_MAX }).leave).toBe('limit');
  });
});

describe('the return (required) and no escape', () => {
  it('RETURN_CLEAN: 1 after a hold / one grade (≥ 75 % right), 2 after two / reset', () => {
    expect([returnClean('hold'), returnClean('one'), returnClean('two'), returnClean('reset')]).toEqual([1, 1, 2, 2]);
    const o = stepOpen('u', 'combo', { kind: 'untimed' }, 'run', 'two', 80);
    const a = stepEasy(o, 'clean');
    expect(a.step).toBe('again');
    expect(stepEasy(a.s, 'clean').step).toBe('return');
    // a miss in between starts the clean count again
    expect(stepEasy(stepEasy(a.s, 'miss').s, 'clean').step).toBe('leave');
  });
  it('STEP_MAX_EASY easier takes without the return: left, the return owed and paid once next session (or dropped when gone)', () => {
    let s = stepOpen('rung', 'item:combo', { kind: 'axis', axis: 'feel', mark: 'feel:swing' }, 'run', 'reset');
    let step = 'again';
    for (let i = 0; i < STEP_MAX_EASY; i++) ({ step, s } = stepEasy(s, 'miss'));
    expect(step).toBe('leave');
    const owed = stepOwe({}, s, 1);
    expect(stepPay(owed, 'rung', true)).toEqual({ pay: 'item:combo', owed: {} });
    expect(stepPay(owed, 'rung', false).pay).toBeNull();
    expect(stepWhyNot).toBe('owedGone');
    expect(stepPay(owed, 'other', true).pay).toBeNull();
  });
});

// ── the key session, take by take (the REAL coach) ─────────────────────────────────────────────────────────────────
const T0 = Date.parse('2026-12-14T10:00:00');
function metrics(t: CoachTake, ok: boolean): TakeMetrics {
  return { verdict: ok ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: ok ? 1 : 0.6, wrong: ok ? 0 : 4, missing: ok ? 0 : 2, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.01, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0, worst: 2 } as unknown as TakeMetrics;
}
type Row = { bpm: number | null; rung: string; line: string; opened: boolean; step: boolean };
function session(player: (t: CoachTake, c: CoachState) => boolean, maxTakes = 160): Row[] {
  const items: Record<string, ItemState> = {};
  const fam = keySessionLadder(families('piano'), 0, 'major', 1, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: true });
  const rows: Row[] = [];
  for (let n = 0; n < maxTakes; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const ok = player(t, c);
    const m = metrics(t, ok);
    const d = t.drill;
    const st0 = items[d.itemId] ?? newItem(d);
    if (t.stage === 'free') items[d.itemId] = withStageTake(st0, 'free', m);
    else items[d.itemId] = applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    const played = t.play ? subDrill(d, t.play.per) : d;
    now += (t.stage === 'free' ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6) * 1000;
    const was = !!c.ks?.step;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    const is = !!nx.state.ks?.step;
    if (!t.variation) rows.push({ bpm: t.stage === 'free' ? null : (t.play?.bpm ?? t.bpm), rung: t.stageInfo?.rung ?? '', line: nx.line.en, opened: !was && is, step: was });
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}

describe('the key session (the REAL coach): the step-down only at its floor (owner Q1: 2 everywhere; was 4)', () => {
  it('every step-down opened follows STEP_FLOOR_MISSES not-clean timed takes at ♩40 on its rung; at most STEP_MAX a rung', () => {
    const before = stepTrace.keySession?.asked ?? 0;
    const rows = session((t, c) => t.stage === 'free' || !!c.ks?.sep.length || (t.play?.bpm ?? t.bpm) > 52);
    const per: Record<string, number> = {};
    rows.forEach((r, i) => {
      if (!r.opened) return;
      per[r.rung] = (per[r.rung] ?? 0) + 1;
      const timed = rows.slice(0, i + 1).filter((x) => x.rung === r.rung && x.bpm !== null && !x.step);
      expect(timed.slice(-STEP_FLOOR_MISSES).every((x) => (x.bpm ?? 99) <= 40)).toBe(true);
    });
    for (const n of Object.values(per)) expect(n).toBeLessThanOrEqual(STEP_MAX);
    // the key session asks the one stepDue at its floor
    if (rows.some((r) => r.bpm === 40)) expect(stepTrace.keySession.asked).toBeGreaterThan(before);
  });
  it('a learner clean everywhere never meets a step-down', () => {
    expect(session(() => true, 60).some((r) => r.opened)).toBe(false);
  });
});
