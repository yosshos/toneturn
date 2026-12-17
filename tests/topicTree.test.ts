// SPEC-PRACTICE-BY-SUBAREA v2 §2.1 (B2): the By topic tree's marks — level range, "above your level" (more than one
// level above the learner), each with its legend in he and en; Hebrew Latin runs as one isolate; area names English.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { shownFamilies } from '../src/engine/drills/plan';
import { subTree } from '../src/engine/practice/subTree';
import { isAbove, isoRuns, TopicTree } from '../src/ui/TopicTree';

const tree = subTree(shownFamilies({ emphasis: 'both', instrument: 'piano' }))!;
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
  it('vocabulary holds Licks and My phrases, lines holds Over a band; no internal ids rendered as text', () => {
    const h = html('en', 3);
    expect(h).toContain('data-tree-extra="licks"');
    expect(h).toContain('data-tree-extra="phrases"');
    expect(h).toContain('data-tree-extra="studio"');
    const text = h.replace(/<[^>]+>/g, ' ');
    expect(text).not.toMatch(/\b(k-[a-z]+|[a-z-]+@[a-z]+)\b/);
  });
  it('Hebrew: a Latin run with its dashes is one isolate (ii–V–I never reads V–ii)', () => {
    expect(isoRuns('קווי ביבופ על ii–V–I וצורות')).toBe('קווי ביבופ על ⁨ii–V–I⁩ וצורות');
    expect(isoRuns('משפחת ii–V בשלדים, בלי שורש ו־drop 2')).toContain('⁨drop 2⁩');
    expect(isoRuns('1-2-3-5 בכל סדר')).toBe('1-2-3-5 בכל סדר');
  });
});
