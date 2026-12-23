// "1 תרגילים" / "1 exercises": a count of one reads in the singular wherever the app renders a counted noun. The shared
// helper is engine/plural.ts; the level words (lw) and the key round's lines go through it.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { countNoun, oneCount } from '../src/engine/plural';
import { LEVEL_WORDS, lw, type LevelWordKey } from '../src/engine/levelLabel';
import { KeyRoundBlock } from '../src/ui/ByKey';

describe('oneCount: a count of one in the singular', () => {
  it('Hebrew: the noun, then "one" in its gender; the number goes', () => {
    expect(oneCount('1 תרגילים', 'he')).toBe('תרגיל אחד');
    expect(oneCount('עוד 1 תרגילים לרמה 4', 'he')).toBe('עוד תרגיל אחד לרמה 4');
    expect(oneCount('הבא: רמה 4 · 1 תרגילים', 'he')).toBe('הבא: רמה 4 · תרגיל אחד');
    expect(oneCount('עוד 1 יחידות', 'he')).toBe('עוד יחידה אחת');
    expect(oneCount('1 מתוך 1 תתי־תחומים', 'he')).toBe('1 מתוך תת־תחום אחד');
    expect(oneCount('סגרתם את F ב־1 תתי־תחומים', 'he')).toBe('סגרתם את F בתת־תחום אחד');
    expect(oneCount('+1 תרגילים ביעד', 'he')).toBe('+1 תרגיל ביעד');
  });
  it('English: "1 exercise"', () => {
    expect(oneCount('Next: Level 4 · 1 exercises', 'en')).toBe('Next: Level 4 · 1 exercise');
    expect(oneCount('1 of 1 sub-areas done', 'en')).toBe('1 of 1 sub-area done');
    expect(oneCount('1 stages · not started yet', 'en')).toBe('1 stage · not started yet');
  });
  it('any other count, and a 1 that is part of a bigger number, stays as it is', () => {
    for (const s of ['2 תרגילים', '11 תרגילים', '21 תרגילים', '0 תרגילים', '1.5 תרגילים', 'רמה 1 · 12 סולמות', '♩1 תרגילים']) expect(oneCount(s, 'he')).toBe(s);
    for (const s of ['2 exercises', '11 exercises', '21 keys', '3:1 keys']) expect(oneCount(s, 'en')).toBe(s);
    expect(oneCount('1 מתוך 8 תתי־תחומים', 'he')).toBe('1 מתוך 8 תתי־תחומים');
  });
  it('countNoun', () => {
    expect(countNoun(1, 'תרגילים', 'he')).toBe('תרגיל אחד');
    expect(countNoun(3, 'תרגילים', 'he')).toBe('3 תרגילים');
    expect(countNoun(1, 'exercises', 'en')).toBe('1 exercise');
    expect(countNoun(2, 'exercises', 'en')).toBe('2 exercises');
  });
});

describe('the level words: with every count 1, no "1 <plural>" is left', () => {
  const NOUN_HE = /(^|[^\d.,:/\-–−♩])1 (תרגילים|סולמות|שלבים|יחידות|יצירות|תחומים|סשנים|צעדים|פריטים|תיבות|רמות|ימים|דקות)(?![֐-׿])/;
  const NOUN_EN = /(^|[^\d.,:/\-–−♩])1 (exercises|keys|stages|units|pieces|areas|sessions|steps|items|bars|days|minutes)\b/;
  it('every phrase of the catalogue, both languages', () => {
    for (const key of Object.keys(LEVEL_WORDS) as LevelWordKey[]) {
      const vars = Object.fromEntries([...LEVEL_WORDS[key].en.matchAll(/\{(\w+)\}/g), ...LEVEL_WORDS[key].he.matchAll(/\{(\w+)\}/g)].map((m) => [m[1], 1]));
      expect(lw(key, 'he', vars), `${key} he`).not.toMatch(NOUN_HE);
      expect(lw(key, 'en', vars), `${key} en`).not.toMatch(NOUN_EN);
    }
  });
  it('the singular forms read right', () => {
    expect(lw('nextLevelEx', 'he', { n: 4, k: 1 })).toBe('הבא: רמה 4 · תרגיל אחד');
    expect(lw('toNextK', 'en', { k: 1, n: 4 })).toBe('1 exercise to Level 4');
    expect(lw('toNextK', 'he', { k: 3, n: 4 })).toBe('3 תרגילים לרמה 4');
    expect(lw('exOf', 'he', { n: 1, m: 1 })).toBe('1 מתוך תרגיל אחד');
  });
});

describe('the key round: one sub-area is "תת־תחום אחד"', () => {
  const chips = { chips: [{ sub: 'scales', state: 'waiting' as const }], total: 1, done: 0, today: 1, session: 1 };
  const html = (lang: 'he' | 'en', exit: boolean) => renderToStaticMarkup(createElement(KeyRoundBlock, { chips: chips as never, keyRef: { pc: 0, minor: false } as never, lang, minutes: 30, exit }));
  it('Hebrew entry and exit', () => {
    for (const exit of [false, true]) {
      const h = html('he', exit);
      expect(h, String(exit)).not.toMatch(/1 תתי־תחומים/);
    }
    expect(html('he', false)).toContain('תת־תחום אחד');
    // the exit: one filled this session is "תת־תחום אחד נוסף", never "1 נוספו"
    const filled = renderToStaticMarkup(createElement(KeyRoundBlock, { chips: { chips: [{ sub: 'scales', state: 'waiting' }, { sub: 'arpeggios', state: 'waiting' }], total: 2, done: 0, today: 2, session: 1 } as never, keyRef: { pc: 0, minor: false } as never, lang: 'he', minutes: 30, exit: true, filled: ['scales'] }));
    expect(filled).toContain('תת־תחום אחד נוסף');
    expect(filled).not.toContain('1 נוספו');
  });
  it('English entry and exit', () => {
    for (const exit of [false, true]) expect(html('en', exit)).not.toMatch(/1 sub-areas/);
    expect(html('en', false)).toContain('1 sub-area');
  });
});

describe('countNoun with a Hebrew prefix letter', () => {
  it('one joins the noun, the rest take the maqaf', () => {
    expect(countNoun(1, 'תיבות', 'he', 'ב')).toBe('בתיבה אחת');
    expect(countNoun(3, 'תיבות', 'he', 'ב')).toBe('ב־3 תיבות');
    expect(countNoun(1, 'דקות', 'he', 'כ')).toBe('כדקה אחת');
    expect(countNoun(1, 'bars', 'en', 'ב')).toBe('1 bar');
  });
});

// Source sweep: a counted noun in a template literal ("${n} תרגילים", "${n} exercises") goes through countNoun / oneCount,
// so a count of one never reads "1 תרגילים". The lines below still hold a hand-written template because the noun is followed
// by a word that agrees with it ("תרגילים חדשים", "שלבים עברו") and the singular is written by hand next to it, or the
// word is not a count at all; each file's number is a ceiling. A new hand-written template fails this test: use countNoun.
const HAND_WRITTEN_DEBT: Record<string, number> = {
  'src/engine/drumGames.ts': 2, 'src/engine/workout2.ts': 1, 'src/engine/drills/analyze.ts': 1, 'src/engine/drills/headDrills.ts': 1,
  'src/engine/drills/keyCoach.ts': 2, 'src/engine/drills/progAnalyze.ts': 1, 'src/ui/Classes.tsx': 1, 'src/ui/Drills.tsx': 1,
  'src/ui/PracticeKeys.tsx': 1, 'src/ui/VocabLicks.tsx': 1, 'src/ui/SkillMap.tsx': 3, 'src/ui/TopicTree.tsx': 1, 'src/ui/WeekPlans.tsx': 1,
  // ("in every 8 bars": the rule's own fixed number, never a count of one)
  'src/engine/verdict/keyNotes.ts': 1,
};
// TopicTree: "${levelLabel} steps" / "שלבי ${levelLabel}" names the steps OF a level ("Grade 3 steps"), not a count: no singular exists.
const HE_NOUNS = 'תרגילים|סולמות|שלבים|יחידות|יצירות|תתי־תחומים|תחומים|סשנים|צעדים|פריטים|תיבות|רמות|ימים|דקות|שעות|שבועות|משפטים|ליקים|נושאים|מושגים|סיבובים|סטנדרטים|חברים|משימות|חידות|משחקים|קורסים|נקודות';
const EN_NOUNS = 'exercises|keys|stages|units|pieces|sub-areas|areas|sessions|steps|items|bars|levels|days|minutes|hours|weeks|phrases|licks|topics|concepts|rounds|standards|friends|assignments|puzzles|games|courses|points';
const HAND_TEMPLATE = new RegExp(`\\$\\{[^{}\`]+\\} (?:${HE_NOUNS})(?![\\u0590-\\u05FF])|\\$\\{[^{}\`]+\\} (?:${EN_NOUNS})(?![\\w\\-])`, 'g');
const walkSrc = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walkSrc(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
describe('source sweep: no new hand-written count template', () => {
  it('every "${n} <counted noun>" goes through countNoun / oneCount', () => {
    const found: Record<string, number> = {};
    for (const f of walkSrc('src')) {
      const rel = f.replace(/\\/g, '/');
      if (rel === 'src/engine/plural.ts') continue;
      let n = 0;
      for (const line of readFileSync(f, 'utf8').split('\n')) {
        if (line.includes('countNoun(') || line.includes('oneCount(')) continue;
        n += (line.match(HAND_TEMPLATE) ?? []).length;
      }
      if (n) found[rel] = n;
    }
    const over = Object.entries(found).filter(([f, n]) => n > (HAND_WRITTEN_DEBT[f] ?? 0));
    expect(over, 'a hand-written count template: use countNoun(n, noun, lang) from engine/plural.ts').toEqual([]);
  });
});
