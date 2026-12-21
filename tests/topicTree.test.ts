// SPEC-PRACTICE-BY-SUBAREA v2 §2.1 (B2): the By topic tree's marks — level range, "above your level" (more than one
// level above the learner), each with its legend in he and en; Hebrew Latin runs as one isolate; area names English.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { shownFamilies } from '../src/engine/drills/plan';
import { subTree } from '../src/engine/practice/subTree';
import { families } from '../src/engine/drills/plan';
import { isAbove, isoRuns, LevelTitle, TopicTree } from '../src/ui/TopicTree';

const tree = subTree(shownFamilies({ instrument: 'piano' }))!;
const html = (lang: 'en' | 'he', level: number | null, topic = 'improv') =>
  renderToStaticMarkup(createElement(TopicTree, { tree, lang, topic, items: {}, areaLevel: () => level, progressOf: () => undefined, directOf: () => false, openSubs: [], onOpenSub: () => {}, onRow: () => {}, onExtra: () => {} }));

describe('TopicTree marks and legend', () => {
  it('"above your level" only more than one level above a known level', () => {
    expect(isAbove(2, 0)).toBe(true);
    expect(isAbove(1, 0)).toBe(false);
    expect(isAbove(5, null)).toBe(false);
    expect(isAbove(9, 0)).toBe(false);
  });
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: every tag shown has its legend line; none without a level`, () => {
      const h = html(lang, 0);
      expect(h).toContain('data-tree-tag="above"');
      expect(h).toMatch(/data-tree-legend="[^"]*above/);
      expect(h).toContain(lang === 'he' ? 'מעל הרמה שלך' : 'above your level');
      expect(h).toContain(lang === 'he' ? 'מה הסימנים אומרים' : 'What the marks mean');
      const none = html(lang, null);
      expect(none).not.toContain('data-tree-tag="above"');
      expect(none).not.toMatch(/data-tree-legend="[^"]*above/);
    });
  }
  it('vocabulary holds Licks and My phrases, lines has no studio row; no internal ids rendered as text', () => {
    const h = html('en', 3);
    expect(h).toContain('data-tree-extra="licks"');
    expect(h).toContain('data-tree-extra="phrases"');
    // SPEC-IMPROV-FOLD D5: no Over-a-band studio row (the stage take is the one improvisation take)
    expect(h).not.toContain('data-tree-extra="studio"');
    const text = h.replace(/<[^>]+>/g, ' ');
    expect(text).not.toMatch(/\b(k-[a-z]+|[a-z-]+@[a-z]+)\b/);
  });
  it('Hebrew: a Latin run with its dashes is one isolate (ii–V–I never reads V–ii)', () => {
    expect(isoRuns('קווי ביבופ על ii–V–I וצורות')).toBe('קווי ביבופ על ⁨ii–V–I⁩ וצורות');
    expect(isoRuns('משפחת ii–V בשלדים, בלי שורש ו־drop 2')).toContain('⁨drop 2⁩');
    // a digit pattern is an isolate too (2026-12-21: bare, it broke after "1-2-" on a phone; BidiText keeps it whole)
    expect(isoRuns('1-2-3-5 בכל סדר')).toBe('⁨1-2-3-5⁩ בכל סדר');
  });
});

// Owner 2026-12-18 (Drills, Harmony area, Hebrew): "C מז׳ור: …" showed its key bare at the start of a step title. In Hebrew every
// Latin run of a row (the tree's rows and the family page's steps: chord symbols, keys, ranges, tempos) sits in a <bdi> of
// its own, and no <bdi> holds a list (a "," ";" "·" or a label's colon). Rendered the way the screens render them.
describe('Hebrew Harmony rows: Latin runs in isolates of their own', () => {
  const bdis = (h: string) => [...h.matchAll(/<bdi\b[^>]*>([\s\S]*?)<\/bdi>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  const outside = (h: string) => h.replace(/<bdi\b[^>]*>[\s\S]*?<\/bdi>/g, '').replace(/<[^>]+>/g, '').replace(/&#?\w+;/g, '');
  const list = (t: string) => /[,;·]|: /.test(t) || /:$/.test(t) || /[\u2066-\u2069]/.test(t); // (an isolate mark inside an isolate: a nested or split run)
  it('the Harmony area rows of the By topic tree', () => {
    const h = html('he', 3, 'harmony');
    expect(bdis(h).filter(list)).toEqual([]);
    expect(outside(h.replace(/<small>[\s\S]*?<\/small>/g, '')).match(/[A-Za-z]/g) ?? []).toEqual([]);
  });
  it('every step title of every piano family, in Hebrew', () => {
    const bad: string[] = [];
    for (const f of families('piano'))
      for (const l of f.levels) {
        const h = renderToStaticMarkup(createElement(LevelTitle, { l, lang: 'he' }));
        if (/[A-Za-z♭♯]/.test(outside(h))) bad.push(`${l.id}: Latin or an accidental outside an isolate`);
        for (const t of bdis(h).filter(list)) bad.push(`${l.id}: isolate holds a list "${t}"`);
      }
    expect(bad).toEqual([]);
  });
  it('a number range in a Hebrew step title is its own isolate (it read \"5–2\" bare), never a list', () => {
    expect(isoRuns('האנון מס׳ 2–5, ידיים יחד')).toBe('האנון מס׳ ⁨2–5⁩, ידיים יחד');
    expect(isoRuns('האנון מס׳ 11–15 ו־16–20')).toBe('האנון מס׳ ⁨11–15⁩ ו־⁨16–20⁩');
    const h = renderToStaticMarkup(createElement(LevelTitle, { l: { title: { en: 'Hanon Nos. 2–5, hands together', he: 'האנון מס׳ 2–5, ידיים יחד' } }, lang: 'he' }));
    expect(bdis(h)).toEqual(['2–5']);
    // every Hanon step title: each range alone in its isolate
    for (const f of families('piano'))
      for (const l of f.levels)
        for (const m of isoRuns(l.title.he).matchAll(/⁨([^⁩]*)⁩/g)) expect(m[1], l.id).not.toMatch(/[,،·]/);
  });

  it('a key at the start of a step title is isolated', () => {
    const h = renderToStaticMarkup(createElement(LevelTitle, { l: { title: { en: 'C major: triads on every degree', he: 'C מז׳ור: משולשים על כל דרגה' } }, lang: 'he' }));
    expect(bdis(h)).toEqual(['C']);
  });
});
