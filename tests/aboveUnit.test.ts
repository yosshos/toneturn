// A hostile first-year beginner's review, 2026-12-24 (item 7): after a bad day the app said "Your last answers are well above what
// this unit expects", and the end screen compared the week with a last week the learner did not have.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, levelDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { lastDayTakes } from '../src/engine/drills/played';
import { mayPromote, recalibration } from '../src/engine/placement';
import { saidTooHard, type PlanStepStore } from '../src/engine/practice/planStep';
import { sessionReward, type RewardInput } from '../src/engine/sessionReward';
import { bookTime, emptyLedger } from '../src/engine/practiceTime';
import type { RatingEvent } from '../src/engine/rating';
import type { Drill, ItemState, TakeMetrics } from '../src/engine/drills/types';

const DAY = '2026-12-24';
const AT = `${DAY}T10:00:00.000Z`;
const s = levelDrills(families('piano').find((f) => f.id === 'scales')!.levels[0], 'fifths-up').filter((d) => d.spec.key === 0);
const free = (d: Drill, verdict: 'clean' | 'not', at: string, st?: ItemState): ItemState => withStageTake(st ?? newItem(d), 'free', { verdict } as TakeMetrics, at);

describe('"well above this unit" (item 7)', () => {
  const ev = (i: number, correct: boolean, day = DAY): RatingEvent => ({ id: `e${i}`, skill: 'chords', difficulty: 1200, correct, at: `${day}T09:${String(i % 60).padStart(2, '0')}:00.000Z` });
  const good = Array.from({ length: 30 }, (_, i) => ev(i, true));
  const ratings = { chords: { r: 1200, n: 30 } } as never;
  const offered = (events: RatingEvent[], day = {}) => recalibration(events, ratings, new Date(`${DAY}T20:00:00Z`), ['chords'], [], day).promote.length > 0;
  const bad = { [s[0].itemId]: free(s[0], 'not', AT, free(s[0], 'not', '2026-12-24T09:59:00.000Z')), [s[1].itemId]: free(s[1], 'clean', AT) };
  it('comes after a run of right answers, never on a day with under half clean takes, nor the morning after it', () => {
    expect(offered(good)).toBe(true);
    expect(lastDayTakes(bad)).toEqual({ day: DAY, n: 3, clean: 1 });
    expect(offered(good, { takes: lastDayTakes(bad) })).toBe(false);
    expect(mayPromote([...good, ...Array.from({ length: 6 }, (_, i) => ev(i, false, '2026-12-25'))], {})).toBe(false);
  });
  it('never after "Too hard", while the easier step is on or in that week', () => {
    const store: PlanStepStore = { keys: { steps: {}, said: { f: 'hard', at: AT } } };
    expect(saidTooHard(store, 'keys', {}, Date.parse('2026-12-26T10:00:00Z'))).toBe(true);
    expect(saidTooHard(store, 'keys', {}, Date.parse('2027-01-03T10:00:00Z'))).toBe(false);
    expect(saidTooHard({ keys: { steps: { scales: { d: -1, at: AT } }, said: { f: 'hard', at: AT } } }, 'keys', {}, Date.parse('2027-01-03T10:00:00Z'))).toBe(true);
    expect(offered(good, { tooHard: true })).toBe(false);
  });
});

describe('"on last week" (item 7)', () => {
  const input = (days: Record<string, number>): RewardInput => {
    let l = emptyLedger('2026-01-01');
    for (const [d, m] of Object.entries(days)) l = bookTime(l, d, { course: 'keys', kind: 'technique', q: 'edge' }, m * 60000);
    const rec = { id: 'x', day: DAY, course: 'keys', focus: 'plan', plannedMin: 30, activeMs: 19 * 60000 } as never;
    const totals = { finished: 1, totalMs: 19 * 60000, longestMs: 19 * 60000 } as never;
    return { today: DAY, rec, sessions: [rec], totalsAfter: totals, ledger: l, weeklyGoalMin: 150, dailyMin: 30 } as unknown as RewardInput;
  };
  it('is hidden with no practice last week, and shown over a real one', () => {
    expect(sessionReward(input({ [DAY]: 19 })).ring.upMin).toBeNull();
    expect(sessionReward(input({ '2026-12-15': 10, [DAY]: 19 })).ring.upMin).toBe(9);
  });
});
