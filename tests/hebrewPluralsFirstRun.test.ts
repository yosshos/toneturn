// First-run audit S9 (2026-12-19): "1 מתוך 1 ניסיונות נקיים" and "1 ימי רצף" on the first debrief. The count and its noun
// agree (countNoun), and a first session with no clean take names the takes, never "0 clean" (no discouraging zeros).
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FirstWin, winLine } from '../src/ui/CourseStart';
import type { CourseStartState } from '../src/engine/courseStart';

const cs = (win: object): CourseStartState => ({ win: { kind: 'zero', ...win } }) as unknown as CourseStartState;

describe('winLine: counts agree with their nouns', () => {
  it('Hebrew', () => {
    expect(winLine(cs({ takes: 1, clean: 1 }), 'he')).toBe('ניסיון אחד, נקי');
    expect(winLine(cs({ takes: 1, clean: 0 }), 'he')).toBe('ניסיון אחד');
    expect(winLine(cs({ takes: 3, clean: 0 }), 'he')).toBe('3 ניסיונות');
    expect(winLine(cs({ takes: 3, clean: 2 }), 'he')).toBe('2 מתוך 3 ניסיונות נקיים');
    expect(winLine(cs({ takes: 3, clean: 2 }), 'he')).not.toMatch(/\b1 ניסיונות/);
  });
  it('English', () => {
    expect(winLine(cs({ takes: 1, clean: 1 }), 'en')).toBe('1 take, clean');
    expect(winLine(cs({ takes: 3, clean: 0 }), 'en')).toBe('3 takes');
    expect(winLine(cs({ takes: 3, clean: 2 }), 'en')).toBe('2 of 3 takes clean');
  });
});

describe('the first win: the streak label agrees with its count', () => {
  const render = (lang: 'he' | 'en', streak: number) =>
    renderToStaticMarkup(h(FirstWin, { course: 'keys', lang, cs: cs({ takes: 1, clean: 1, xp: 10 }), streak, reminderHour: 19, testLength: { minutes: 30, parts: 2 }, onPath: () => {}, onFindLevel: () => {}, onDailyGoal: () => {}, onReminder: async () => 'on' as const, onPersonalGoal: () => {} }));
  it('Hebrew: one day is "יום רצף", more are "ימי רצף"', () => {
    expect(render('he', 1)).toContain('<span>יום רצף</span>');
    expect(render('he', 0)).toContain('<span>יום רצף</span>');
    expect(render('he', 3)).toContain('<span>ימי רצף</span>');
  });
  it('English reads "day streak" for any count', () => {
    expect(render('en', 1)).toContain('<span>day streak</span>');
  });
});
