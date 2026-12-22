// Owner 2026-12-22: every course but Piano is Beta until it is reviewed. One registry field (CourseEntry.beta), read
// through isBetaCourse, drawn by the one kit BetaPill wherever a course is chosen or named.
import { readdirSync, readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { COURSE_DEFS, COURSE_IDS, isBetaCourse, type CourseId } from '../src/engine/registry';
import { REAL_REGISTRY } from '../src/engine/courseEntry';
import { CourseChip, CourseSheet } from '../src/ui/CourseSwitcher';
import { CourseLine, CoursePickStep } from '../src/ui/CourseEntry';
import { CourseStartHero, CourseWelcome, SelfRatings } from '../src/ui/CourseStart';

const noop = () => undefined;
const pills = (html: string) => html.match(/data-beta="1"/g)?.length ?? 0;
const want = (c: CourseId) => (c === 'keys' ? 0 : 1);
const offered = COURSE_IDS.filter(REAL_REGISTRY.visible);

describe('course beta flag', () => {
  it('is on every course but piano, and the one reader follows the registry row', () => {
    for (const c of COURSE_IDS) {
      expect(COURSE_DEFS[c].beta, c).toBe(c !== 'keys');
      expect(isBetaCourse(c), c).toBe(COURSE_DEFS[c].beta);
    }
    expect(isBetaCourse('kazoo')).toBe(false);
  });
});

describe('the UI reads the flag', () => {
  for (const lang of ['en', 'he'] as const) {
    const word = lang === 'he' ? 'בטא' : 'Beta';
    it(`switcher: one pill on each non-piano row, mine and new (${lang})`, () => {
      const html = renderToStaticMarkup(h(CourseSheet, { mine: ['keys', 'guitar'], active: 'keys', lang, onPick: noop, onAdd: noop, onSettings: noop, onClose: noop, openAdding: true }));
      expect(pills(html)).toBe(offered.filter((c) => c !== 'keys').length);
      expect(html).toContain(`>${word}</span>`);
    });
    it(`picker: one pill on each non-piano tile (${lang})`, () => {
      const html = renderToStaticMarkup(h(CoursePickStep, { lang, picked: null, onPick: noop, onBack: noop, onNext: noop }));
      expect(pills(html)).toBe(offered.filter((c) => c !== 'keys').length);
    });
    it(`course chip (home header, side nav), entry line and course-start headers (${lang})`, () => {
      for (const c of COURSE_IDS) {
        for (const variant of ['top', 'side'] as const) {
          const chip = renderToStaticMarkup(h(CourseChip, { active: c, lang, onOpen: noop, variant }));
          expect(pills(chip), `${c} ${variant}`).toBe(want(c));
          expect(chip.includes(`(${word})`), `${c} label`).toBe(c !== 'keys');
        }
        expect(pills(renderToStaticMarkup(h(CourseLine, { course: c, lang }))), c).toBe(want(c));
        expect(pills(renderToStaticMarkup(h(CourseWelcome, { course: c, lang, onReport: noop, onBack: noop }))), c).toBe(want(c));
        expect(pills(renderToStaticMarkup(h(SelfRatings, { course: c, lang, onSelf: noop, onBack: noop, onDone: noop }))), c).toBe(want(c));
        expect(pills(renderToStaticMarkup(h(CourseStartHero, { course: c, lang, stage: 'taste', onStart: noop, onFindLevel: noop }))), c).toBe(want(c));
      }
    });
  }
  it('no second Beta label: the old classes are gone and no screen writes its own', () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
    const src = files('src').filter((f) => /\.(tsx|ts|css)$/.test(f));
    expect(src.filter((f) => /beta-chip|cl-beta/.test(readFileSync(f, 'utf8')))).toEqual([]);
    expect(src.filter((f) => f.endsWith('.tsx') && />\s*(Beta|בטא)\s*</.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
});
