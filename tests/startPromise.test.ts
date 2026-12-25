// Reviewer 2, 2026-12-24 (item 17): the course opener promised "a short taste, then a level test" and the next screen asked him to
// choose between a level test of about 45 minutes and starting from the beginning.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { START } from '../src/content/openers';
import { entrySteps, REAL_REGISTRY, stageOf, startChoices } from '../src/engine/courseEntry';

describe('the opener promises what the next screen asks', () => {
  it('"a bit" and "well" meet the choice in every course, and the line names both ways, the first one first', () => {
    for (const c of REAL_REGISTRY.courses) for (const r of ['bit', 'well'] as const) expect(entrySteps(REAL_REGISTRY, c, 'add', r), c).toContain('start');
    for (const r of ['bit', 'well'] as const) {
      expect(stageOf({ report: r, setupAt: 'x', ratingsAt: 'x' } as never, { needsSetup: false })).toBe('start');
      for (const line of [START.title[r], START.say[r]]) {
        const test = { en: line.en.indexOf('level test'), he: line.he.indexOf('בדיקת רמה') };
        const zero = { en: line.en.toLowerCase().indexOf('start from the beginning'), he: line.he.indexOf('להתחיל מההתחלה') };
        for (const l of ['en', 'he'] as const) {
          expect(test[l], line.en).toBeGreaterThanOrEqual(0);
          expect(zero[l], line.en).toBeGreaterThanOrEqual(0);
          expect(test[l] < zero[l], `${r} ${l}`).toBe(startChoices(r)[0] === 'test');
        }
        expect(line.en).not.toMatch(/taste/);
      }
    }
  });
  it('"new" has no choice and is told so', () => {
    for (const c of REAL_REGISTRY.courses) expect(entrySteps(REAL_REGISTRY, c, 'add', 'new')).not.toContain('start');
    expect(START.title.new.en).toMatch(/from the ground up/);
  });
  it('every translated language carries the new lines and none keeps the old promise', () => {
    for (const l of ['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh']) {
      const cat = JSON.parse(readFileSync(`public/i18n/${l}.json`, 'utf8')) as Record<string, string>;
      for (const r of ['bit', 'well'] as const) for (const k of [START.title[r].en, START.say[r].en]) expect(cat[k], `${l}: ${k}`).toBeTruthy();
      expect(cat['A short taste, then a level test'], l).toBeUndefined();
    }
  });
});
