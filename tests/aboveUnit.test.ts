// A hostile first-year beginner's review, 2026-12-24 (item 7): after a bad day the app said "Your last answers are well above what
// this unit expects", and the end screen compared the week with a last week the learner did not have.
import { readFileSync } from 'node:fs';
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
import { hasQuestions, testOutLeft, testOutSession, type PathUnit } from '../src/engine/path';
import { LESSON_META } from '../src/game/content';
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

// Reviewer 2, 2026-12-24 (item 16): the offer came back after it was taken and passed, 18 times. The test's own right answers were
// the evidence of the next offer, and taking the offer did not mark it answered.
describe('"well above this unit" is answered by taking it (item 16)', () => {
  const ev = (i: number, at: string): RatingEvent => ({ id: `${at}-${i}`, skill: 'chords', difficulty: 1200, correct: true, at: `${at}:${String(i).padStart(2, '0')}.000Z` });
  const run = (n: number, at: string) => Array.from({ length: n }, (_, i) => ev(i, at));
  const ratings = { chords: { r: 1200, n: 30 } } as never;
  const offered = (events: RatingEvent[], day = {}) => recalibration(events, ratings, new Date(`${DAY}T20:00:00Z`), ['chords'], [], day).promote.length > 0;
  const before = run(10, `${DAY}T09:00`);
  const test = run(8, `${DAY}T09:10`);
  const finished = `${DAY}T09:10:59.000Z`;
  it('the answers up to the test, and the test itself, are spent; the next day too', () => {
    expect(offered(before)).toBe(true);
    expect(offered([...before, ...test])).toBe(true); // the loop: nothing said the offer was answered
    expect(offered([...before, ...test], { offerAfter: finished })).toBe(false);
    expect(offered([...before, ...test, ...run(3, '2026-12-25T09:00')], { offerAfter: finished })).toBe(false);
  });
  it('a full window of new right answers brings a new offer', () => {
    expect(offered([...before, ...test, ...run(8, '2026-12-25T09:00')], { offerAfter: finished })).toBe(true);
  });
  it('a unit with no question step left has nothing to test out of', () => {
    const unit = (state: string, kind = 'topic') => ({ id: 'u', steps: [{ step: { id: 'a', kind }, state }, { step: { id: 'b', kind: 'game' }, state: 'open' }] }) as unknown as PathUnit;
    expect(testOutLeft(unit('current'))).toBe(true);
    for (const s of ['done', 'mastered', 'tested', 'placed']) expect(testOutLeft(unit(s))).toBe(false);
    expect(testOutLeft(unit('open', 'tech'))).toBe(false);
  });
  it('a unit of exercises only: its test-out would have no question, so it is not offered, and a lesson without questions never opens (item 22)', () => {
    const unit = (kinds: string[]) => ({ id: 'u', steps: kinds.map((kind, i) => ({ step: { id: `s${i}`, kind, ...(kind === 'topic' ? { topic: 'degrees-major', level: 1, skill: 'degrees' } : {}) }, state: 'open' })) }) as unknown as PathUnit;
    const tech = unit(['tech', 'tech', 'game', 'check']);
    expect(testOutSession(tech, 7).def.questions).toEqual([]); // what the reviewer opened
    expect(testOutLeft(tech)).toBe(false);
    expect(hasQuestions(testOutSession(tech, 7).def)).toBe(false);
    expect(hasQuestions(null)).toBe(false);
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toMatch(/const openGenerated =[\s\S]{0,1600}if \(!hasQuestions\(saved\?\.lesson \?\? def\)\)[\s\S]{0,260}return;/);
    expect(app).toMatch(/const openTestOut = \(unit: PathUnit\) => \{\s+if \(!testOutLeft\(unit\)\) return;/);
    expect(readFileSync('src/ui/Path.tsx', 'utf8')).toMatch(/status === 'projected' && !testOutLeft\(u\) \? null/);
  });
  it('the app marks the offer when it is taken and when the test ends', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).toMatch(/const o = recalOffer; snoozeRecal\(true\);/);
    expect(app).toMatch(/if \(ps\.testOut\) \{[\s\S]{0,240}\[TEST_OUT_AT\]: at/);
    expect(app).toMatch(/unit && testOutLeft\(unit\) && rc\.promote/);
  });
  it('a session with every answer right is never told to go back to missed ones', () => {
    // (the tip shows only with nothing missed: LessonDebrief)
    for (const [id, m] of Object.entries(LESSON_META)) expect(m.tip.en, id).not.toMatch(/you missed/i);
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
