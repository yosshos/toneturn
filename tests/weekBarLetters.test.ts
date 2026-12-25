// The closing screen's week of minutes, played on Friday 2026-12-25 by a learner whose week starts on Sunday (Hebrew): the bar stood
// over "ש". A bar is named by its own date, whatever day the week starts on, in both languages.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MinutesBars } from '../src/ui/session/WorkoutDebrief';
import { addDays } from '../src/engine/streak';

const letterUnderToday = (first: string, lang: 'en' | 'he'): string => {
  const html = renderToStaticMarkup(h(MinutesBars, { lang, g: { kind: 'minutes', today: '2026-12-25', lastWeekAvgMin: 0, days: Array.from({ length: 7 }, (_, i) => ({ day: addDays(first, i), min: addDays(first, i) === '2026-12-25' ? 10 : 0 })) } }));
  const bar = Number(/<rect x="([\d.]+)"[^>]*width="([\d.]+)"/.exec(html)![1]) + Number(/<rect x="[\d.]+"[^>]*width="([\d.]+)"/.exec(html)![1]) / 2;
  const letters = [...html.matchAll(/<text x="([\d.]+)"[^>]*>([^<]+)<\/text>/g)].map((m) => ({ x: Number(m[1]), t: m[2] }));
  expect(letters.length).toBe(7);
  return letters.find((l) => Math.abs(l.x - bar) < 1)!.t;
};
describe('the week of minutes names each bar by its date', () => {
  it('Friday is F / ו with the week from Monday and from Sunday', () => {
    for (const first of ['2026-12-21', '2026-12-20']) {
      expect(letterUnderToday(first, 'en')).toBe('F');
      expect(letterUnderToday(first, 'he')).toBe('ו');
    }
  });
});
