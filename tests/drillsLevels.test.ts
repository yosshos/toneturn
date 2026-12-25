// docs/mock-drills-levels.html (owner-approved 2026-12-18): levels on Drills by topic. The sub-area pill shows
// progressView's subLevel; "Now", "above your level", the row bar and the step bands count from the session gate's level
// (subGate.ts), not the area level; no "0" anywhere (Level 0 = "First steps", no level = name only / a start line).
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { shownFamilies } from '../src/engine/drills/plan';
import { subTree } from '../src/engine/practice/subTree';
import { rowIsNow, stepBand, subMarksOf, type SubMarks } from '../src/engine/practice/subMarks';
import { contentLevelsOf, subGatesFrom, subWindow } from '../src/engine/practice/subGate';
import { courseView } from '../src/engine/progressView';
import { sourcesOf } from '../src/ui/courseProgress';
import { isAboveNow, levelText, TopicTree } from '../src/ui/TopicTree';
import { SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';

const tree = subTree(shownFamilies({ instrument: 'piano' }))!;
const render = (lang: 'en' | 'he', topic: string, area: (a: string) => number | null, marks?: (s: string) => SubMarks | null) =>
  renderToStaticMarkup(createElement(TopicTree, { tree, lang, topic, items: {}, areaLevel: area, ...(marks ? { subMarks: marks } : {}), progressOf: () => undefined, directOf: () => false, openSubs: [], onOpenSub: () => {}, onRow: () => {}, onExtra: () => {} }));

describe('subMarks: the sub-area level and the level its marks count from', () => {
  it('a sub-area at Level 4 works toward Level 5 (the gate window top), no start line', () => {
    const m = subMarksOf('scales', 4, 4);
    expect(m.now).toBe(subWindow('scales', 4)!.hi);
    expect(m.now).toBeGreaterThanOrEqual(5);
    expect(m.start).toBeNull();
  });
  it('no level yet: a start line at the lowest open level, never a 0 pill', () => {
    for (const s of SUB_AREAS) {
      const m = subMarksOf(s.id, 0, null);
      expect(m.level).toBeNull();
      if (m.start !== null) {
        expect(contentLevelsOf(s.id)).toContain(m.start);
        expect(m.start).toBeLessThanOrEqual(m.now!);
      }
    }
  });
  it('one source (reviewer 2, 2026-12-24): "Start here" names the level the "Now" tag marks, for every sub-area at every placement', () => {
    for (const s of SUB_AREAS)
      for (let gate = 0; gate <= 8; gate++) {
        const m = subMarksOf(s.id, gate, null);
        expect(m.start, `${s.id} at ${gate}`).toBe(m.now !== null && contentLevelsOf(s.id).includes(m.now) ? m.now : null);
        if (contentLevelsOf(s.id).length && m.now !== null && gate < Math.max(...contentLevelsOf(s.id))) expect(m.start, `${s.id} at ${gate}`).not.toBeNull();
        // (a test that placed Scales at 3 is never sent to Level 1)
        if (m.start !== null) expect(m.start, `${s.id} at ${gate}`).toBeGreaterThanOrEqual(Math.min(gate, Math.max(...contentLevelsOf(s.id))));
      }
    expect(subMarksOf('scales', 3, null).start).toBe(4);
    expect(subMarksOf('scales', 0, null).start).toBe(contentLevelsOf('scales')[0]);
  });
  it('bands: below Now = review, at Now = now, past it = above', () => {
    expect(stepBand(3, 5)).toBe('review');
    expect(stepBand(5, 5)).toBe('now');
    expect(stepBand(6, 5)).toBe('above');
    expect(stepBand(null, 5)).toBe('now');
    expect(rowIsNow([{ level: 4 }, { level: 5 }], 5)).toBe(true);
    expect(rowIsNow([{ level: 4 }], 5)).toBe(false);
    expect(isAboveNow(6, { gate: 4, now: 5 })).toBe(true);
    expect(isAboveNow(5, { gate: 4, now: 5 })).toBe(false);
    expect(isAboveNow(6, null)).toBe(false);
  });
  it('Level 0 reads "First steps", no level reads nothing (never "0")', () => {
    expect(levelText(0, 'en')).toBe('First steps');
    expect(levelText(null, 'en')).toBeNull();
    expect(levelText(3, 'he')).toContain('רמה');
  });
});

describe('TopicTree reads the sub-area level, not the area level', () => {
  // Technique at 3, Scales at 4, every other sub-area without a level
  const area = (a: string) => (a === 'technique' ? 3 : null);
  const marks = (s: string): SubMarks | null => (s === 'scales' ? subMarksOf('scales', 4, 4) : subMarksOf(s as PianoSubId, 2, null));
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: pill on Scales only, Now tags from the sub-area level, legend for every mark`, () => {
      const h = render(lang, 'technique', area, marks);
      expect(h).toContain('data-tree-pill="4"');
      expect((h.split('tt-legend')[0].match(/data-tree-pill=/g) ?? []).length).toBe(1);
      expect(h).toContain('data-tree-tag="now"');
      expect(h).toMatch(/data-tree-legend="[^"]*pill/);
      expect(h).toMatch(/data-tree-legend="[^"]*now/);
      expect(h).not.toMatch(/data-tree-pill="0"/);
      // the legend's "above" line no longer says nothing is locked
      expect(h).not.toContain('nothing is locked');
      expect(h).not.toContain('שום דבר לא נעול');
    });
  }
  it('a Scales row is Now exactly when it has a step at the sub-area\'s Now level', () => {
    const h = render('en', 'technique', area, marks);
    const m = subMarksOf('scales', 4, 4);
    const scales = tree.areas.find((a) => a.id === 'technique')!.subs.find((s) => s.id === 'scales')!;
    for (const r of scales.exercises) {
      const block = h.slice(h.indexOf(`data-exercise="${r.id}"`), h.indexOf('</button>', h.indexOf(`data-exercise="${r.id}"`)));
      expect(block.includes('data-tree-tag="now"'), r.id).toBe(rowIsNow(r.steps, m.now));
    }
  });
  it('"All": area headings carry the level; an area with no level shows its name only', () => {
    const h = render('en', 'all', (a) => (a === 'technique' ? 3 : a === 'touch' ? 0 : null), marks);
    expect(h).toContain('data-tree-area-level="3"');
    expect(h).toContain(' · Level 3');
    expect(h).toContain(' · First steps');
    expect(h).not.toMatch(/· Level 0/);
  });
});

describe('levels shown match progressView', () => {
  it('the pill is AreaRow.subs (subLevel) and the marks count from the gate (subGatesFrom)', () => {
    const v = courseView('keys', sourcesOf({ drillItems: {}, vocal: undefined }));
    const sub = new Map<string, number | null>();
    const area = new Map<string, number | null>();
    for (const r of v.areas) {
      area.set(r.def.id, r.level);
      for (const [k, x] of Object.entries(r.subs ?? {})) sub.set(k, x ?? null);
    }
    const g = subGatesFrom({ subLevel: (s) => sub.get(s), areaLevel: (a) => area.get(a), placed: null });
    const h = render('en', 'technique', (a) => area.get(a) ?? null, (s) => subMarksOf(s as PianoSubId, g[s as PianoSubId] ?? 0, sub.get(s) ?? null));
    for (const s of tree.areas.find((a) => a.id === 'technique')!.subs) {
      const lv = sub.get(s.id) ?? null;
      const sec = h.slice(h.indexOf(`data-tree-sub="${s.id}"`));
      const head = sec.slice(0, sec.indexOf('</h3>'));
      if (lv === null) expect(head).not.toContain('data-tree-pill');
      else expect(head).toContain(`data-tree-pill="${lv}"`);
    }
  });
});
