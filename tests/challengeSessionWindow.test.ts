// SPEC-PRACTICE-LOOP I18 ("no episode in a slump") over a workout: each block is its own coach run, and each run's challenge
// window used to start empty, so a block opening right after a slump (practiceNoStall, workout beginner: 5 of the last 10
// clean) could open an episode. A run now notes its window after every take (coachAfter) and a later block of the same
// session (a walk of cells, under CHAL_SESSION_MS apart) starts from it.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachBackground } from '../src/engine/drills/coach';
import { CHAL_SESSION_MS, chalMemSet, chalSessionNote, chalSessionStart } from '../src/engine/challenge';
import type { TakeMetrics } from '../src/engine/drills/types';

const fam = families('piano').find((f) => f.id === 'scales')!;
const T0 = Date.parse('2026-12-18T08:00:00Z');
const walk: CoachBackground = { skilled: true, noProbe: true, walk: true, resumeAt: 0, spiral: true };
const missed = { verdict: 'not', accuracy: 0.6, wrong: 6, missing: 0, worst: 1, timingMean: 0, timingSD: 1, hesitations: 0 } as unknown as TakeMetrics;

describe('the session window of the challenge', () => {
  it('is empty at first, holds a run\'s last 10 verdicts, and empties past the session gap', () => {
    chalMemSet(null);
    expect((chalSessionStart(T0)?.recent ?? [])).toEqual([]);
    chalSessionNote([true, false, true, true, false, false, true, true, true, false, true], T0);
    expect((chalSessionStart(T0 + 60_000)?.recent ?? [])).toEqual([false, true, true, false, false, true, true, true, false, true]);
    expect((chalSessionStart(T0 + CHAL_SESSION_MS + 1)?.recent ?? [])).toEqual([]);
    chalMemSet(null);
    expect((chalSessionStart(T0 + 60_000)?.recent ?? [])).toEqual([]);
  });
  it('a later workout block starts from the verdicts of the block before it, a topic run or a later session does not', () => {
    chalMemSet(null);
    const items = {};
    let c = coachStart(fam, items, 'fifths-up', T0, walk);
    expect(c.chal?.recent).toBeUndefined();
    // a run that has played timed takes (its window: 3 verdicts), then one more take: the window is told to the session
    c = { ...c, chal: { lastAt: -30, eligible: 0, had: 0, fails: {}, recent: [true, false, false] } };
    c = coachAfter(fam, c, coachTake(fam, c, items, 'fifths-up'), missed, items, 'fifths-up', T0 + 30_000).state;
    const win = c.chal?.recent ?? [];
    expect(win.slice(0, 3)).toEqual([true, false, false]);
    expect(coachStart(fam, items, 'fifths-up', T0 + 15 * 60_000, walk).chal?.recent).toEqual(win);
    expect(coachStart(fam, items, 'fifths-up', T0 + 15 * 60_000, { skilled: true, noProbe: true, gate: 'piano', spiral: true }).chal?.recent).toBeUndefined();
    expect(coachStart(fam, items, 'fifths-up', T0 + CHAL_SESSION_MS + 15 * 60_000, walk).chal?.recent).toBeUndefined();
    chalMemSet(null);
  });
});
