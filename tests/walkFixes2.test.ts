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
    expect(readFileSync('src/ui/App.tsx', 'utf8')).toMatch(/minutes: paceOf\(s\.pace, c, s\)\.minutes/);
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

describe('item 8: a Hebrew prefix before a key name takes the maqaf, and the course copy names keys with letters like the lessons', () => {
  const walk2 = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk2(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));
  const PAT = /(?<![א-ת])[בלמכו]-(?=\$\{(?:kn|kname|keyLabel|keyName|keyShortName|keyTonicName|keyTx|keyStr|k\d?)\b|[A-G][♯♭]?(?![A-Za-z]))/;
  it('no hyphen between the Hebrew prefix and a key name (ב־F, ב־${keyLabel(s)})', () => {
    const bad: string[] = [];
    for (const f of walk2('src')) readFileSync(f, 'utf8').split(/\r?\n/).forEach((l, i) => PAT.test(l) && bad.push(`${f}:${i + 1}`));
    expect(bad).toEqual([]);
  });
  it('the Today / course-card copy does not spell a key in solfège beside lessons that use letters', () => {
    const cs = readFileSync('src/engine/courseStart.ts', 'utf8') + readFileSync('src/content/heads.ts', 'utf8');
    expect(cs).not.toMatch(/(?<![א-ת])ב(פה|סול|דו|לה|רה)(?![א-ת])/);
  });
});

describe('items 9 and 10: legends and one clean line', () => {
  it('the clean take line keeps only the tempo; other lines stay whole', async () => {
    const { whyLine } = await import('../src/ui/DrillTake');
    const mk = (verdict: string, en: string, he: string) => ({ verdict, why: { en, he } }) as never;
    expect(whyLine(mk('clean', 'Clean at ♩ = 72', 'נקי ב־⁦♩ = 72⁩'), 'en')).toBe('♩ = 72');
    expect(whyLine(mk('clean', 'Clean at ♩ = 72', 'נקי ב־⁦♩ = 72⁩'), 'he')).toBe('⁦♩ = 72⁩');
    expect(whyLine(mk('almost', 'Almost at ♩ = 72', 'כמעט'), 'en')).toBe('Almost at ♩ = 72');
  });
  it('the band chip says what the number is; the Clear button says what it clears', async () => {
    const { bandLine } = await import('../src/engine/stretch');
    const b = { band: 'stretch', factor: 1.5, reason: 'x' } as never;
    expect(bandLine(b).en).toMatch(/XP/);
    expect(bandLine(b).he).toMatch(/נקודות/);
    const mc = readFileSync('src/ui/MarksClear.tsx', 'utf8');
    expect(mc).toMatch(/ניקוי סימונים/);
    expect(mc).toMatch(/Clear marks/);
  });
  it('an essential piece says so in a word on its row (owner 2026-12-24: understood without a legend, never a dot)', () => {
    const src = readFileSync('src/ui/ClassicalLibrary.tsx', 'utf8');
    expect(src).toMatch(/it\.essential && \(\s*<>\s*<EssentialTag lang=\{lang\} \/>/);
    expect(src).toMatch(/'חיונית' : 'Essential'/);
    expect(src).not.toContain('lb-ess');
  });
});

describe('item 11: the first-session line counts only what was played with the band', () => {
  it('a free-time or quarter-note take adds no band bars; a take with the band does', async () => {
    const { bandBars } = await import('../src/engine/courseStart');
    expect(bandBars(12, 'rubato')).toBe(0);
    expect(bandBars(12, 'slow')).toBe(0);
    expect(bandBars(12, 'tempo')).toBe(12);
    expect(bandBars(12)).toBe(12);
  });
  it('with no band bars the line states takes only', async () => {
    const { winLine } = await import('../src/ui/CourseStart');
    const line = winLine({ win: { kind: 'drills', takes: 2, clean: 1, bars: 0 } } as never, 'en');
    expect(line).not.toMatch(/band/);
    expect(line).toMatch(/2 takes/);
  });
});

describe('item 12: an opener row never repeats its title as its subtitle', () => {
  it('every course and track: the rung names and their descriptions differ', async () => {
    const { courseOpener, openerLadder, COURSE_OPENERS } = await import('../src/content/openers');
    const bad: string[] = [];
    for (const c of Object.keys(COURSE_OPENERS) as Parameters<typeof courseOpener>[0][])
      for (const track of [undefined, 'classical', 'jazz'] as const)
        for (const jazz of [false, true]) {
          const o = courseOpener(c, jazz, track);
          const names = openerLadder(c, track);
          (o.rungs ?? []).forEach((r, i) => {
            for (const l of ['en', 'he'] as const) if (names[i] && names[i][l] === r[l]) bad.push(`${c}/${track}/${i}/${l}: ${r[l]}`);
          });
        }
    expect(bad).toEqual([]);
  });
});
