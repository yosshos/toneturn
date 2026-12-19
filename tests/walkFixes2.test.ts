// Owner walk 2026-12-19, items 4, 5 and 7: one daily-minutes setting for the opener and Today; one source for the études
// line; no English literal aria-label in a screen that can be Hebrew.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { dayTitle, DAY, FILM } from '../src/content/openers';
import { paceOf } from '../src/engine/dailyAllocation';
import { aria } from '../src/ui/ariaWords';
import { lw } from '../src/engine/levelLabel';
import { ETUDE_CHOICE_MIN } from '../src/engine/etudes';

describe('item 4: the opener says the learner\'s own daily minutes', () => {
  it('the day title takes the minutes; no fixed "five minutes" is left in the opener copy', () => {
    expect(dayTitle(30).en).toBe('30 minutes a day');
    expect(dayTitle(15).he).toBe('15 דקות ביום');
    const all = JSON.stringify([DAY, FILM.courseScenes]);
    expect(all).not.toMatch(/Five minutes|חמש דקות/);
  });
  it('the opener reads paceOf, the same call Today\'s plan makes (dailyPlan.ts)', () => {
    const ui = readFileSync('src/ui/Opener.tsx', 'utf8');
    expect(ui).toMatch(/paceOf\(undefined, spec\.course\)\.minutes/);
    expect(ui).not.toMatch(/>\s*5′\s*</);
    expect(readFileSync('src/ui/App.tsx', 'utf8')).toMatch(/minutes: paceOf\(s\.pace, c, \{ dailyMinutes: s\.dailyMinutes/);
    expect(paceOf(undefined, 'keys', { dailyMinutes: 15 }).minutes).toBe(15);
  });
});

describe('item 5: the études line quotes the rule\'s own numbers', () => {
  it('says how many études a level must hold (ETUDE_CHOICE_MIN), never "études only to Level n"', () => {
    for (const lang of ['en', 'he'] as const) {
      expect(lw('etudesAdding', lang, { n: 3, k: ETUDE_CHOICE_MIN })).toContain(String(ETUDE_CHOICE_MIN));
      expect(lw('etudesAdding', lang, { n: 3, k: ETUDE_CHOICE_MIN })).not.toMatch(/now to Level|כרגע עד רמה/);
    }
  });
});

describe('item 7: no English literal aria-label', () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.tsx') ? [join(d, e.name)] : []));
  it('every aria-label literal in src/ui is lowercase/symbolic or comes from the table', () => {
    const bad: string[] = [];
    for (const f of walk('src/ui')) readFileSync(f, 'utf8').split(/\r?\n/).forEach((l, i) => { if (/aria-label="[A-Z][a-z]+( [a-z]+)*"/.test(l)) bad.push(`${f}:${i + 1}`); });
    expect(bad).toEqual([]);
  });
  it('the table speaks both languages', () => {
    expect(aria('prevLines', 'he')).toBe('השורות הקודמות');
    expect(aria('back', 'en')).toBe('Back');
  });
});
