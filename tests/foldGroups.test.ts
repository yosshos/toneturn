// Owner 2026-12-19: every level group of a list of pieces is COLLAPSED except the group of the learner's current level
// (classical, guitar, Études, jazz standards' tiers), one rule for every list (engine/library/foldRule.ts, ui/FoldGroup.tsx).
// The "My pieces" block at the top is no group and stays as it is (tests/myPieces.test.ts).
import { createElement as h, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { libraryFor } from '../src/content/classicalLibrary';
import { browseLibrary, facetsOf } from '../src/engine/library/browse';
import { currentLevelGroup, nearestLevel, openGroups, toggleGroup } from '../src/engine/library/foldRule';
import { REP_TABS } from '../src/engine/repLibrary';
import { FoldGroup } from '../src/ui/FoldGroup';

/** The groups of a list as the screens render them: one FoldGroup per level, open by the rule. */
const render = (groups: readonly (number | string)[], open: readonly (number | string)[]): string =>
  renderToStaticMarkup(
    h(
      Fragment,
      null,
      groups.map((g) => h(FoldGroup, { key: g, open: open.includes(g), onToggle: () => undefined, title: `G${g}`, hint: 'hint', attrs: { 'data-g': String(g) }, headAttrs: { 'data-h': String(g) }, children: h('ul', { 'data-rows': String(g) }, h('li', null, 'row')) })),
    ),
  );
const expanded = (html: string): string[] => [...html.matchAll(/aria-expanded="true"[^>]*data-h="([^"]+)"|data-h="([^"]+)"[^>]*aria-expanded="true"/g)].map((m) => m[1] ?? m[2]);

describe('the fold rule (engine/library/foldRule.ts)', () => {
  it('opens the current group only; no current group opens none', () => {
    expect(openGroups(3, null)).toEqual([3]);
    expect(openGroups<number>(null, null)).toEqual([]);
    expect(openGroups(1, undefined)).toEqual([1]);
  });
  it('what the learner toggled holds against the same current group; a new current group starts clean', () => {
    const s1 = toggleGroup(1, null, 3);
    expect(openGroups(1, s1)).toEqual([1, 3]);
    const s2 = toggleGroup(1, s1, 1);
    expect(openGroups(1, s2)).toEqual([3]);
    // the learner moved up: the old choice is stale, the new level's group is open alone
    expect(openGroups(2, s1)).toEqual([2]);
  });
  it('a forced group (a level filter, an address) shows open without being remembered', () => {
    expect(openGroups(1, null, [4])).toEqual([1, 4]);
    expect(openGroups(1, null, [1])).toEqual([1]);
    expect(toggleGroup(1, null, 3, [4]).open).toEqual([1, 4, 3]);
  });
});

describe('the current level group, by library', () => {
  const libs = [
    { name: 'piano, all', xs: libraryFor('piano') },
    { name: 'piano, études', xs: browseLibrary(libraryFor('piano'), { type: 'etude' }, 'en') },
    { name: 'piano, pieces', xs: browseLibrary(libraryFor('piano'), { type: 'piece' }, 'en') },
    { name: 'guitar', xs: libraryFor('guitar') },
  ];
  for (const { name, xs } of libs)
    it(`${name}: a new learner (level 0 / first step), Level 1 and Level 3 each open exactly their own group, the rest are folded`, () => {
      const levels = facetsOf(xs).levels;
      expect(levels.length).toBeGreaterThan(1);
      for (const my of [0, 1, 3]) {
        const cur = currentLevelGroup({ levels, myLevel: my });
        expect(levels).toContain(cur);
        expect(cur).toBe(nearestLevel(levels, my));
        const html = render(levels, openGroups(cur, null));
        expect(expanded(html), `${name} at level ${my}`).toEqual([String(cur)]);
        // a folded group shows no rows
        expect((html.match(/data-rows=/g) ?? []).length).toBe(1);
      }
    });
  it('a learner with no level yet: the piece under way, else the shared level, else the first level', () => {
    const levels = [0, 1, 2, 3];
    expect(currentLevelGroup({ levels, myLevel: null, underWay: 2, shared: 1 })).toBe(2);
    expect(currentLevelGroup({ levels, myLevel: null, shared: 1 })).toBe(1);
    expect(currentLevelGroup({ levels, myLevel: null, shared: null })).toBe(0);
    expect(currentLevelGroup({ levels: [], myLevel: 3 })).toBe(0);
  });
});

describe("Repertoire's tiers (jazz standards): only the tier the learner is on starts open", () => {
  for (const tier of [1, 2, 3, 4] as const)
    it(`on tier ${tier}: one open, Mine and the other tiers folded`, () => {
      expect(expanded(render(REP_TABS, openGroups<number | string>(tier, null)))).toEqual([String(tier)]);
    });
});

describe('one rule in the shared list component, no copy per tab', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  const ui = walk('src/ui').filter((f) => /\.tsx$/.test(f));
  it('the folding head (lb-lv-h) is written once, in FoldGroup.tsx', () => {
    const own = ui.filter((f) => /lb-lv-h\b/.test(readFileSync(f, 'utf8')));
    expect(own.map((f) => f.replace(/\\/g, '/'))).toEqual(['src/ui/FoldGroup.tsx']);
  });
  it('the classical library and Repertoire both use it, and neither keeps a fold choice of its own', () => {
    for (const f of ['src/ui/ClassicalLibrary.tsx', 'src/ui/Repertoire.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toMatch(/<FoldGroup\b/);
      expect(src, f).toMatch(/useFoldGroups\b/);
      expect(src, f).not.toMatch(/localStorage/);
    }
  });
  it('the old per-device open lists are gone (libLevelsOpen, repTiersOpen)', () => {
    for (const f of walk('src').filter((x) => /\.(tsx?|css)$/.test(x))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/libLevelsOpen|repTiersOpen/);
  });
  it('what the learner opens lasts the browser session, never the device', () => {
    const src = readFileSync('src/ui/FoldGroup.tsx', 'utf8');
    expect(src).toMatch(/sessionStorage/);
    expect(src).not.toMatch(/localStorage/);
  });
});
