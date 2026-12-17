// Owner 2026-12-14: a sub-area whose first required level is above the learner's next level (Odd meters from Level 6) is
// marked "from Level N" in every list of sub-areas, stays open (credit counts), and is never a gap or a missing item.
// One helper (subAreas.ts aheadOf / aheadSubs); this file sweeps the engine data and every screen that lists sub-areas.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { aheadOf, aheadSubs, firstLevelOf, SUB_AREA, SUB_AREAS, type PianoAreaId } from '../src/engine/subAreas';
import { aheadOfRow, areaBar, barGaps, requiredSubs } from '../src/engine/practice/levelBar';
import { keysLeft } from '../src/engine/practice/keyState';
import { shownFamilies } from '../src/engine/drills/plan';
import { subTree } from '../src/engine/practice/subTree';
import { AheadRows, BarLegend } from '../src/ui/LevelBar';
import { TopicTree } from '../src/ui/TopicTree';
import { KEY_GAP_PASSES } from './fixtures/keyGapLearner';

const T0 = Date.UTC(2026, 10, 1, 9);
const AREAS = [...new Set(SUB_AREAS.map((s) => s.area))] as PianoAreaId[];
const EMPTY = { passes: [], now: T0 };
const BUSY = { passes: KEY_GAP_PASSES, now: T0 + 30 * 86_400_000 };

describe('aheadOf: the one "not required yet" rule', () => {
  it('Odd meters start at Level 6: ahead of every next level below it, required from it', () => {
    expect(SUB_AREA.oddmeter.first).toBe(6);
    for (let next = 0; next <= 5; next++) expect(aheadOf('oddmeter', next)).toBe(6);
    for (let next = 6; next <= 8; next++) expect(aheadOf('oddmeter', next)).toBeNull();
  });
  it('Comping is O-jazz (SPEC-TRACKS §2): never "from Level N" in Classical; Sing & play is never required either', () => {
    expect(aheadOf('comping', 1)).toBe(2);
    expect(aheadOf('comping', 3)).toBeNull();
    expect(aheadOf('comping', 1, 'classical')).toBeNull();
    expect(aheadOf('sing', 0)).toBeNull();
  });
  it('aheadSubs lists an area in SUB_AREAS order with each first level', () => {
    expect(aheadSubs('time', 3)).toEqual([{ sub: 'oddmeter', first: 6 }]);
    expect(aheadSubs('touch', 3)).toEqual([{ sub: 'pedal', first: 4 }]);
    expect(aheadSubs('time', 6)).toEqual([]);
  });
});

describe('no gap line names a sub-area that is not required yet', () => {
  for (const [name, learner] of [['empty', EMPTY], ['busy', BUSY]] as const)
    for (const area of AREAS)
      for (let next = 0; next <= 8; next++) {
        it(`${name} learner, ${area} to Level ${next}: required and ahead never overlap; gaps, cells and key lines hold required subs only`, () => {
          const ahead = aheadSubs(area, next).map((a) => a.sub);
          const required = requiredSubs(area, next);
          expect(required.filter((s) => ahead.includes(s))).toEqual([]);
          // every sub-area of the area is exactly one of: required, ahead, never required, or empty (Q15 / no key)
          for (const s of SUB_AREAS.filter((x) => x.area === area)) if (ahead.includes(s.id)) expect(firstLevelOf(s.id)!).toBeGreaterThan(next);
          const bar = areaBar({ area, level: next - 1, next, learner });
          expect(bar.ahead).toEqual(aheadSubs(area, next));
          for (const seg of bar.segs) if (seg.sub && seg.kind !== 'check' && seg.kind !== 'pieces') expect(ahead).not.toContain(seg.sub);
          for (const g of barGaps(bar)) expect(ahead).not.toContain(g.seg.sub);
          if (next <= 8) for (const s of keysLeft(area, next, learner).subs) expect(ahead).not.toContain(s.sub);
        });
      }
});

describe('aheadOfRow: a row with or without a bar', () => {
  it('the bar\'s own list; else the area\'s from level + 1 (the waiting round\'s tier), only for a course with sub-areas that has started', () => {
    expect(aheadOfRow({ area: 'time', level: 2, subs: {} })).toEqual([{ sub: 'oddmeter', first: 6 }]);
    expect(aheadOfRow({ area: 'time', level: 2, round: { tier: 6 }, subs: {} })).toEqual([]);
    expect(aheadOfRow({ area: 'time', level: 2 })).toEqual([]);
    expect(aheadOfRow({ area: 'time', level: null, status: 'not-started', subs: {} })).toEqual([]);
    expect(aheadOfRow({ area: 'time', level: 8, subs: {} })).toEqual([]);
    expect(aheadOfRow({ area: 'time', level: 2, subs: {}, levelBar: { ahead: [{ sub: 'pedal', first: 4 }] } })).toEqual([{ sub: 'pedal', first: 4 }]);
  });
});

describe('the mark on screen', () => {
  const bar = areaBar({ area: 'time', level: 2, next: 3, learner: EMPTY });
  it('en: a faint row with "from Level 6", the number in its own bdi', () => {
    const h = renderToStaticMarkup(createElement(AheadRows, { ahead: bar.ahead, lang: 'en' }));
    expect(h).toContain('data-lb-ahead-sub="oddmeter"');
    expect(h).toContain('Odd meters');
    expect(h).toContain('from Level <bdi dir="ltr">6</bdi>');
  });
  it('he: "מרמה 6", the English sub-area name isolated, the number in its own bdi', () => {
    const h = renderToStaticMarkup(createElement(AheadRows, { ahead: bar.ahead, lang: 'he' }));
    expect(h).toContain('מרמה <bdi dir="ltr">6</bdi>');
    expect(h).toContain('<bdi translate="no" data-axis="sub:oddmeter">Odd meters</bdi>');
  });
  it('nothing renders when the area has no ahead sub-area; no zero, no emoji', () => {
    expect(renderToStaticMarkup(createElement(AheadRows, { ahead: areaBar({ area: 'time', level: 5, next: 6, learner: EMPTY }).ahead, lang: 'en' }))).toBe('');
    for (const lang of ['en', 'he'] as const) {
      const h = renderToStaticMarkup(createElement(AheadRows, { ahead: bar.ahead, lang }));
      expect(h).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(h.replace(/<[^>]+>/g, ' ')).not.toMatch(/(?<![\d.])0(?![\d.])/);
    }
  });
  it('the legend gets its entry exactly when an ahead row is shown', () => {
    for (const lang of ['en', 'he'] as const) {
      expect(renderToStaticMarkup(createElement(BarLegend, { lang, ahead: true }))).toContain('data-ahead-legend="1"');
      expect(renderToStaticMarkup(createElement(BarLegend, { lang }))).not.toContain('data-ahead-legend');
    }
  });
});

describe('By topic: the same mark and its legend', () => {
  const tree = subTree(shownFamilies({ emphasis: 'both', instrument: 'piano' }))!;
  const html = (lang: 'en' | 'he', level: number | null, topic: string) =>
    renderToStaticMarkup(createElement(TopicTree, { tree, lang, topic, items: {}, areaLevel: () => level, progressOf: () => undefined, directOf: () => false, openSubs: [], onOpenSub: () => {}, onRow: () => {}, onExtra: () => {} }));
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: Time at Level 2 marks Odd meters "from Level 6", keeps its rows, and the legend explains it`, () => {
      const h = html(lang, 2, 'time');
      expect(h).toMatch(/data-tree-sub="oddmeter" data-tree-ahead="6"/);
      expect(h).not.toMatch(/data-tree-sub="pulse"[^>]*data-tree-ahead/);
      expect(h).toContain(lang === 'he' ? 'מרמה <bdi dir="ltr">6</bdi>' : 'from Level <bdi dir="ltr">6</bdi>');
      expect(h).toMatch(/data-tree-legend="[^"]*ahead/);
      expect(h).toContain('data-exercise=');
    });
    it(`${lang}: Time at Level 5 and an unknown level show no ahead mark and no ahead legend`, () => {
      for (const lv of [5, null]) {
        const h = html(lang, lv, 'time');
        expect(h).not.toContain('data-tree-ahead');
        expect(h).not.toMatch(/data-tree-legend="[^"]*ahead/);
      }
    });
  }
});

describe('sweep: every screen that lists sub-areas uses the one helper', () => {
  const ui = join(__dirname, '..', 'src', 'ui');
  const files = readdirSync(ui).filter((f) => f.endsWith('.tsx'));
  // a sub-area list = the level bar's segments, the By topic tree's sub blocks, or the area rows' sub-area levels
  const LISTS = [/\bbar\.segs\.map\(/, /\ba\.subs\.map\(/, /\.levelBar\.segs\.map\(/];
  it('files that draw a list of sub-areas mark the ones not required yet (AheadRows / aheadOf)', () => {
    const lists = files.filter((f) => LISTS.some((r) => r.test(readFileSync(join(ui, f), 'utf8'))));
    expect(lists.sort()).toEqual(['LevelBar.tsx', 'TopicTree.tsx']);
    for (const f of lists) expect(readFileSync(join(ui, f), 'utf8'), f).toMatch(/AheadRows|aheadOf/);
  });
  it('the skill map and the level-bar contexts reach the mark through AheadRows (AreaLine, AreaBarCard)', () => {
    expect(readFileSync(join(ui, 'SkillMap.tsx'), 'utf8')).toMatch(/<AheadRows /);
    expect(readFileSync(join(ui, 'LevelBar.tsx'), 'utf8')).toMatch(/<AheadRows ahead=\{bar\.ahead\}/);
  });
  it('no screen reads `.first` of a sub-area itself: firstLevelOf / aheadOf are the only readers', () => {
    const bad = files.filter((f) => /SUB_AREA\[[^\]]+\]\.first\b|\bs\.first\b/.test(readFileSync(join(ui, f), 'utf8')));
    expect(bad).toEqual([]);
  });
});
