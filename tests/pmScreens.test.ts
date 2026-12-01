// The progress-model screens (docs/SPEC-PROGRESS-MODEL.md v12.18 §6): the course level card, Progress by area, the
// course chips, the skill map radar, from today's stores through engine/progressView.ts (the TV pass-2 fallbacks).
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { courseView } from '../src/engine/progressView';
import { AreaProgressCard, CourseLevelCard } from '../src/ui/AreaProgress';
import { CourseLevelsRow } from '../src/ui/CourseLevels';
import { radarValue } from '../src/ui/SkillMap';
import { PIANO_ITEMS, PLAYED_ITEMS } from './pmFixtures';

describe('course view from today\'s stores (Stage A fallback)', () => {
  it('ranks Technique from passed items, leaves the rest started, never stores', () => {
    const v = courseView('keys', { items: PIANO_ITEMS });
    const tech = v.areas.find((a) => a.area === 'technique')!;
    expect(tech.level).toBe(2);
    expect(tech.provisional).toBe(true);
    expect(v.areas.find((a) => a.area === 'time')!.status).toBe('started');
    expect(v.areas.find((a) => a.area === 'repertoire')!.counted).toBe(false);
    // one area of nine at Level 2: no majority → the First steps fallback (display only)
    expect(v.level.level).toBeNull();
    expect(v.level.fallback).toBe('first-steps');
    expect(v.derived).toBe(true);
  });
  it('Ear has no level source yet: the §3.6 interim, no course level, no crash', () => {
    const v = courseView('ear', {});
    expect(v.interim).toBe(true);
    expect(v.areas.every((a) => a.level === null)).toBe(true);
    const html = renderToStaticMarkup(createElement(CourseLevelCard, { view: v, lang: 'en' }));
    expect(html).not.toMatch(/data-level="\d"/);
  });
});

describe('the screens', () => {
  it('course card: First steps, the bar toward Level 1, no pp–ff, no points', () => {
    const v = courseView('keys', { items: PIANO_ITEMS });
    const html = renderToStaticMarkup(createElement(CourseLevelCard, { view: v, lang: 'en' }));
    expect(html).toContain('Piano · course level');
    expect(html).toContain('data-level="0"');
    expect(html).toContain('To Level 1: 1 of the 5 areas needed are there');
    expect(html).not.toMatch(/\b(pp|mp|mf|ff)\b|points to/);
  });
  it('area rows: AxisName in English inside <bdi translate=no>, LevelName, he too', () => {
    const v = courseView('keys', { items: PIANO_ITEMS });
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(AreaProgressCard, { view: v, lang }));
      expect(html).toMatch(/<bdi dir="ltr" lang="en" translate="no"[^>]*data-axis="keys:technique">Technique<\/bdi>/);
      expect(html).toContain(lang === 'he' ? '>רמה 2<' : '>Level 2<');
      expect(html).not.toMatch(/Grade|כיתה|הדרגה/);
    }
  });
  it('a practised week with nothing passed shows no zero', () => {
    const v = courseView('keys', { items: PLAYED_ITEMS });
    const html = renderToStaticMarkup(createElement(AreaProgressCard, { view: v, lang: 'en' })) + renderToStaticMarkup(createElement(CourseLevelCard, { view: v, lang: 'en' }));
    expect(html).not.toMatch(/\b0\s+(clean|closed|min|minutes|of|practice|days|takes|exercises|passed)\b/);
  });
  it('course chips: LevelMark + LevelName, a dash with none', () => {
    const html = renderToStaticMarkup(createElement(CourseLevelsRow, { courses: ['keys', 'ear'], levels: { keys: 2, ear: null }, lang: 'en' }));
    expect(html).toContain('data-level="2"');
    expect(html).toContain('data-level-mark="2"');
    expect(html).toMatch(/data-course-level="ear"[\s\S]*–/);
  });
  it('radar value stays below the rim until the top level', () => {
    expect(radarValue({ level: 7, top: 8, bar: { next: 8, have: 2, need: 3, into: 0.95, missing: [] }, placed: null }).v!).toBeLessThan(1);
    expect(radarValue({ level: 8, top: 8, bar: null, placed: null }).v).toBe(1);
    expect(radarValue({ level: 6, top: 7, bar: { next: 7, have: 3, need: 3, into: 0.95, missing: [] }, placed: null }).v!).toBeLessThan(1);
    expect(radarValue({ level: null, top: 8, bar: null, placed: 3 }).hollowAt).toBeCloseTo(3 / 8);
  });
});
