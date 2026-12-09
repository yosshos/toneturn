// Owner 2026-12-09 (challenge-rises-without-rank, "the tempo never felt like it was racing up"): the harness metric over
// the REAL coach (measure/sim/tempoRise.ts) — a learner who plays every take clean at a low tier, one session a day.
// The stretch rule (stages.ts nextStretch, STRETCH.on) is off until the owner sees the numbers; this pins the metric and
// that the rule, when on, makes the challenge rise past the goal. Numbers 2026-12-09 (10 sessions, 20 min, C major):
//   key T1   off: rise/session 4.0 ♩, after-goal 0.0 | on: 4.0, 0.0  (one review take a day on the passed stage, then
//            the next forms: the stretch never fires there)
//   key T2   off: 5.6, 1.5                          | on: 10.7, 3.4
//   key T3   off: 8.7, 5.9                          | on: 9.5, 7.3
//   topic T1 off: 0.0, 0.0                          | on: 1.9, 2.4
import { afterEach, describe, expect, it } from 'vitest';
import { tempoRise } from '../src/engine/measure/sim/tempoRise';
import { nextStretch, STRETCH, STRETCH_STEP } from '../src/engine/drills/stages';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';

afterEach(() => {
  STRETCH.on = false;
});

describe('the stretch goal past a reached target', () => {
  const scale = generate({ family: 'scales', kind: 'scale', hands: 'RL', octaves: 2, key: 0, tempo: 60 } as DrillSpec);
  it('the next tier speed when it is a modest step, else +8 %; never past the top tier', () => {
    expect(nextStretch(2.0, scale)).toBe(2.2); // the T0 speed (2.2 nps) is 10 % up
    expect(nextStretch(2.67, scale)).toBe(Math.round(2.67 * STRETCH_STEP * 100) / 100); // T2's 3.47 is 30 % up: +8 %
    expect(nextStretch(7.5, scale)).toBe(7.5); // the top tier
    expect(nextStretch(7.2, scale)).toBe(7.5);
  });
});

describe('harness: the tempo keeps rising for a clean learner at a low tier', () => {
  it('stretch on: the topic run climbs past the goal within the session and from session to session', () => {
    STRETCH.on = true;
    const r = tempoRise({ mode: 'topic', tier: 1, sessions: 10, minutes: 20 });
    expect(r.nWithin).toBeGreaterThan(5);
    expect(r.riseAfterGoal).toBeGreaterThan(0);
    expect(r.risePerSession).toBeGreaterThan(0);
  }, 120_000);
  it('stretch on: the key session at T2 rises more per session than without it', () => {
    const off = tempoRise({ mode: 'key', tier: 2, sessions: 10, minutes: 20 });
    STRETCH.on = true;
    const on = tempoRise({ mode: 'key', tier: 2, sessions: 10, minutes: 20 });
    expect(on.riseAfterGoal).toBeGreaterThan(off.riseAfterGoal);
    expect(on.risePerSession).toBeGreaterThan(off.risePerSession);
  }, 120_000);
});
