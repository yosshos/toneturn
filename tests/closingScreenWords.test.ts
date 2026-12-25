// The closing screen and the pages round it, as seen on the pictures of a learner's first day (2026-12-25, Hebrew 390 px and English).
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { graphTitle } from '../src/engine/sessionReward';
import { placeSeries, sparkLabel } from '../src/engine/placeSpark';
import { LevelUpMoment } from '../src/ui/LevelUp';
import { LT_TX } from '../src/ui/Drills';
import type { LevelUp } from '../src/engine/progressModel';
import type { Snapshot } from '../src/engine/snapshot';

describe('the words of the closing screen', () => {
  it("the week's minutes speak of last week only when there was one", () => {
    const g = (lastWeekAvgMin: number) => ({ kind: 'minutes' as const, today: '2026-12-25', days: [], lastWeekAvgMin });
    expect(graphTitle(g(0))).toEqual({ he: 'דקות השבוע', en: "This week's minutes" });
    expect(graphTitle(g(11)).en).toContain("last week's average");
  });
  it('a badge under a level-up is a line of its own and never opens with a dot', () => {
    const r = (sub: string): LevelUp => ({ id: `x:${sub}`, course: 'keys', area: 'technique', sub, from: 0, to: 1, at: '2026-12-25T06:00:00.000Z' }) as unknown as LevelUp;
    for (const lang of ['he', 'en'] as const) {
      const html = renderToStaticMarkup(h(LevelUpMoment, { records: [r('scales'), r('fingers')], lang, onContinue: () => undefined, alsoBadges: ['First session'] }));
      expect(html).toMatch(/data-level-up-badges="1">First session</);
    }
  });
  it('the answer to "How was it?" comes into view (it stood under the buttons on a phone)', () => {
    const src = readFileSync('src/ui/Workout.tsx', 'utf8');
    const chips = src.slice(src.indexOf('function FeedbackChips'), src.indexOf('export function WorkoutRunScreen'));
    expect(chips).toContain('scrollIntoView');
  });
});
describe("the level test's result", () => {
  it('Level 0 is "First steps", as on every other screen, never a zero', () => {
    expect([LT_TX.en.placedArea(0), LT_TX.en.placedSub(0)]).toEqual(['Placed: First steps', 'First steps']);
    expect([LT_TX.he.placedArea(0), LT_TX.he.placedSub(0)]).toEqual(['שיבוץ: צעדים ראשונים', 'צעדים ראשונים']);
    for (const l of ['en', 'he'] as const) expect(LT_TX[l].readBehind(0, true)).not.toMatch(/0/);
    expect(LT_TX.en.placedSub(4)).toBe('Level\u00a04');
  });
});
describe('the small line beside a place\'s title', () => {
  const snap = (day: string, closed: number) => ({ day, status: { 'keys:technique': { closed } }, minutes: {} }) as unknown as Snapshot;
  const days = (...n: number[]) => Object.fromEntries(n.map((c, i) => [`2026-12-2${i + 1}`, snap(`2026-12-2${i + 1}`, c)]));
  it('is not drawn while there is nothing to count: never "0 closed · +0 this month"', () => {
    expect(placeSeries(days(0, 0, 0), 'technique', 'keys', '2026-12-25')).toBeNull();
    expect(placeSeries(days(0, 0, 1), 'technique', 'keys', '2026-12-25')).toEqual([0, 0, 1]);
  });
  it('names a change only when there is one', () => {
    expect(sparkLabel('technique', [4, 4, 4], 'en')).toBe('4 closed');
    expect(sparkLabel('technique', [4, 4, 4], 'he')).toBe('4 סגורים');
    expect(sparkLabel('technique', [1, 2, 4], 'he')).toBe('4 סגורים · +3 בחודש');
  });
});
