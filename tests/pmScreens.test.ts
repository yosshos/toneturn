// The progress-model screens (docs/SPEC-PROGRESS-MODEL.md v12.18 §6): the course level card, Progress by area, the
// course chips, the skill map radar, from today's stores through engine/progressView.ts (the TV pass-2 fallbacks).
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { courseView } from '../src/engine/progressView';
import { AreaProgressCard, CourseLevelCard } from '../src/ui/AreaProgress';
import { CourseLevelsRow } from '../src/ui/CourseLevels';
import { radarValue } from '../src/ui/SkillMap';
import { LevelUpLines, LevelUpMoment, EarRoundCard } from '../src/ui/LevelUp';
import { levelUpRewards, type LevelUp } from '../src/engine/progressModel';
import { earRoundOfferOf } from '../src/engine/progressView';
import { PIANO_AXIS, PIANO_ITEMS, PLAYED_ITEMS } from './pmFixtures';

const up = (area: string, from: number, to: number, course: LevelUp['course'] = 'keys'): LevelUp => ({ id: `${course}:${area}:${to}`, course, area, from, to, at: '2026-12-01T10:00:00Z', day: '2026-12-01' });

describe('course view from today\'s stores (Stage A fallback)', () => {
  it('ranks Technique from passed items, leaves the rest started, never stores', () => {
    const v = courseView('keys', { items: PIANO_ITEMS, axis: PIANO_AXIS });
    const tech = v.areas.find((a) => a.area === 'technique')!;
    expect(tech.level).toBe(2);
    expect(tech.provisional).toBe(true);
    expect(v.areas.find((a) => a.area === 'time')!.status).toBe('started');
    // SPEC-REPERTOIRE-READING Q1 (P2): piano Repertoire counts (a piece source); bass / drums / voice keep it beside rank
    expect(v.areas.find((a) => a.area === 'repertoire')!.counted).toBe(true);
    // one area of ten at Level 2: no majority → the First steps fallback (display only)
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
    const v = courseView('keys', { items: PIANO_ITEMS, axis: PIANO_AXIS });
    const html = renderToStaticMarkup(createElement(CourseLevelCard, { view: v, lang: 'en' }));
    expect(html).toContain('Piano · course level');
    expect(html).toContain('data-level="0"');
    expect(html).toContain('To Level 1: 1 of the 6 areas needed are there');
    expect(html).not.toMatch(/\b(pp|mp|mf|ff)\b|points to/);
  });
  it('area rows: AxisName in English inside <bdi translate=no>, LevelName, he too', () => {
    const v = courseView('keys', { items: PIANO_ITEMS, axis: PIANO_AXIS });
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

describe('the level-up moment (§6.11) and the session lines (§6.9)', () => {
  const noop = () => undefined;
  it('one card for the highest area rise, the others as Also lines, the course line; no confetti, no emoji', () => {
    const recs = [up('technique', 2, 3), up('time', 1, 2), up('*', 2, 3)];
    const html = renderToStaticMarkup(createElement(LevelUpMoment, { records: recs, lang: 'en', onContinue: noop }));
    expect(html).toContain('You reached Level 3');
    expect(html).toContain('data-axis="keys:technique"');
    expect(html).toMatch(/Also: <bdi[^>]*data-axis="keys:time"[^>]*>Time<\/bdi> · <span data-level-word="level">Level 2/);
    expect(html).toContain('Piano course level is now Level 3');
    expect(html).toContain('About the standard of ABRSM 3.');
    expect(html).not.toMatch(/confetti|\p{Extended_Pictographic}/u);
    const he = renderToStaticMarkup(createElement(LevelUpMoment, { records: recs, lang: 'he', onContinue: noop }));
    expect(he).toContain('עליתם לרמה 3');
  });
  it('a Level 0 rise is never a moment and pays no XP; it is one SessionEnd line, its course rise too', () => {
    const recs = [up('technique', -1, 0), up('*', -1, 0)];
    expect(renderToStaticMarkup(createElement(LevelUpMoment, { records: recs, lang: 'en', onContinue: noop }))).toBe('');
    const rw = levelUpRewards(recs);
    expect(rw.xp).toBe(0);
    const lines = renderToStaticMarkup(createElement(LevelUpLines, { records: recs, lang: 'en' }));
    expect(lines).toContain('First steps');
    expect(lines).toContain('Piano course · First steps');
  });
  it('a course rise pays 0 XP and counts 0 in Momentum', () => {
    const rw = levelUpRewards([up('technique', 2, 3), up('*', 2, 3)]);
    expect(rw.xp).toBe(100);
    expect(rw.momentum).toBe(1);
  });
  it('the Ear round is never offered without its stores (before TV pass 2 / phase E), and the card renders nothing then', () => {
    const offer = earRoundOfferOf('melody', {}, { inEarSession: true, today: '2026-12-01' });
    expect(offer.kind).toBe('none');
    expect(renderToStaticMarkup(createElement(EarRoundCard, { area: 'melody', offer, lang: 'en', onStart: noop, onLater: noop }))).toBe('');
    const html = renderToStaticMarkup(createElement(EarRoundCard, { area: 'melody', offer: { kind: 'new', t: 3, retry: false, minutes: 3, reason: null, readiness: null }, lang: 'en', onStart: noop, onLater: noop }));
    expect(html).toContain('A short check: about 3 minutes (at most about 6), no hints.');
    expect(html).toContain('Level 3 ready');
  });
});
