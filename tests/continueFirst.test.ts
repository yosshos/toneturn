// Owner 2026-12-13: on every repertoire entry (Repertoire, My pieces, the library) "Continue" is the FIRST block under the
// header — above the Repertoire bar, the "Toward Level N" shelf and the recommendations — one source (Pieces.tsx
// ContinueList over continueCards), compact cards, up to 3 then "All N", absent when nothing is under way.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTINUE_MAX, ContinueList, practisedAgo, type ContinueCardRow } from '../src/ui/Pieces';

const src = (f: string) => readFileSync(f, 'utf8');
/** The index of the first match of `re` after `from` (the JSX of the screen's return). */
const at = (s: string, re: RegExp, from = 0) => {
  const m = re.exec(s.slice(from));
  return m ? from + m.index : -1;
};

describe('Continue renders before the shelf on each entry', () => {
  it('My pieces (Pieces.tsx): ContinueList before RepertoireBar / RepShelfTop', () => {
    const s = src('src/ui/Pieces.tsx');
    const main = s.indexOf('data-pieces="1"');
    const c = at(s, /<ContinueList /, main);
    expect(c).toBeGreaterThan(main);
    expect(c).toBeLessThan(at(s, /<RepertoireBar/, main));
    expect(c).toBeLessThan(at(s, /<RepShelfTop/, main));
  });
  it('Repertoire (Repertoire.tsx): ContinueList right after the tabs, before the search, the bar and the shelf', () => {
    const s = src('src/ui/Repertoire.tsx');
    const head = s.indexOf('{p.tabs}');
    const c = at(s, /<ContinueList /, head);
    expect(c).toBeGreaterThan(head);
    for (const re of [/className="lb-search"/, /<RepertoireBar/, /<RepShelfTop/, /className="rep-goal"/]) expect(c).toBeLessThan(at(s, re, head));
  });
  it('the library (ClassicalLibrary.tsx): the Continue block leads the main column, before the shelf', () => {
    const s = src('src/ui/ClassicalLibrary.tsx');
    expect(s).toMatch(/const main = \(\s*<>\s*\{continueCard\}\s*\{filterBar\}[\s\S]*?\{shelfEl\}/);
    expect(s).toMatch(/const continueCard = [^\n]*<ContinueList /);
    // one source: no second Continue list of its own
    expect(s).not.toMatch(/lb-continue/);
  });
});

const row = (i: number, o: Partial<ContinueCardRow> = {}): ContinueCardRow => ({ id: `p${i}`, title: `Piece ${i}`, bars: 4, of: 16, pct: 0.3, stage: null, at: new Date().toISOString(), composer: 'J. S. Bach', line: 'Parts 2/4', ...o });

describe('the Continue cards', () => {
  it('nothing under way: no block, no empty heading', () => {
    expect(renderToStaticMarkup(h(ContinueList, { rows: [], lang: 'en', onOpen: () => {} }))).toBe('');
  });
  for (const lang of ['en', 'he'] as const)
    it(`up to ${CONTINUE_MAX} cards, then "All N" (${lang}); each card: title, composer, stage line, bar, last practised`, () => {
      const html = renderToStaticMarkup(h(ContinueList, { rows: [1, 2, 3, 4, 5].map((i) => row(i)), lang, onOpen: () => {} }));
      expect(html.match(/data-piece-continue-row=/g)?.length).toBe(CONTINUE_MAX);
      expect(html).toContain('data-piece-continue-all="5"');
      expect(html).toContain(lang === 'en' ? 'All 5' : 'הכול (5)');
      expect(html).toContain('J. S. Bach');
      expect(html).toContain('Parts 2/4');
      expect(html).toContain('pc-cont-bar');
      expect(html).toContain(lang === 'en' ? 'Today' : 'היום');
    });
  it('last practised: today / yesterday / N days ago', () => {
    expect(practisedAgo('2026-12-13T09:00:00', 'en', '2026-12-13')).toBe('Today');
    expect(practisedAgo('2026-12-12T09:00:00', 'he', '2026-12-13')).toBe('אתמול');
    expect(practisedAgo('2026-12-09T09:00:00', 'en', '2026-12-13')).toBe('4 days ago');
  });
});
