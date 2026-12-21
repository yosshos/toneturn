// Owner 2026-12-13 (as "Continue"), 2026-12-18, 2026-12-20 ("My pieces": in progress first, then learned): on every repertoire entry
// (Repertoire, My pieces, the library) it is the FIRST block under the header — above the Repertoire bar, the "Toward
// Level N" shelf and the recommendations — one source (Pieces.tsx MyPiecesList over myPieceCards), compact cards, up to
// MY_PIECES_MAX then "All N", absent when the learner has begun no piece.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MY_PIECES_MAX, MyPiecesList, practisedAgo, type MyPieceCardRow } from '../src/ui/Pieces';

const src = (f: string) => readFileSync(f, 'utf8');
/** The index of the first match of `re` after `from` (the JSX of the screen's return). */
const at = (s: string, re: RegExp, from = 0) => {
  const m = re.exec(s.slice(from));
  return m ? from + m.index : -1;
};

describe('My pieces renders before the shelf on each entry', () => {
  it('My pieces (Pieces.tsx): MyPiecesList first; no level shelf or bar on the page (owner 2026-12-20: the level is on the Repertoire tabs)', () => {
    const s = src('src/ui/Pieces.tsx');
    const main = s.indexOf('data-pieces="1"');
    expect(at(s, /<MyPiecesList /, main)).toBeGreaterThan(main);
    expect(s).not.toMatch(/<RepertoireBar|<RepShelfTop/);
  });
  it('Repertoire (Repertoire.tsx, owner 2026-12-20): the search, then the level card, then MyPiecesList', () => {
    const s = src('src/ui/Repertoire.tsx');
    const head = s.indexOf('{p.tabs}');
    const c = at(s, /<MyPiecesList\b/, head);
    const lv = at(s, /<RepLevels/, head);
    expect(at(s, /className="lb-search"/, head)).toBeLessThan(lv);
    expect(lv).toBeLessThan(c);
    expect(c).toBeLessThan(at(s, /className="rep-goal"/, head));
    // the old "Toward Level N" shelf and bar are gone from Repertoire
    expect(s).not.toMatch(/<RepertoireBar|<RepShelfTop|PieceNeedLine/);
  });
  it('the library (ClassicalLibrary.tsx): the My pieces block leads the main column, before the shelf', () => {
    const s = src('src/ui/ClassicalLibrary.tsx');
    // the next-needs block (with its picks) replaced the old shelf (Études sub-area, 2026-12-19); My pieces still leads
    expect(s).toMatch(/const main = \(\s*<>\s*\{levelsEl\}\s*\{mineCard\}\s*\{filterBar\}[\s\S]*?\{body\}/);
    expect(s).not.toMatch(/needBlock|PieceNeedLine|libraryNeeds/);
    expect(s).not.toMatch(/shelfEl/);
    expect(s).toMatch(/const mineCard = [^\n]*<MyPiecesList /);
    // one source: no second list of its own
    expect(s).not.toMatch(/lb-continue/);
  });
});

const row = (i: number, o: Partial<MyPieceCardRow> = {}): MyPieceCardRow => ({ id: `p${i}`, title: `Piece ${i}`, bars: 4, of: 16, pct: 0.3, stage: null, at: new Date().toISOString(), composer: 'J. S. Bach', learned: false, ...o });

describe('the My pieces rows', () => {
  it('no piece begun: no block, no empty heading', () => {
    expect(renderToStaticMarkup(h(MyPiecesList, { rows: [], lang: 'en', onOpen: () => {} }))).toBe('');
  });
  for (const lang of ['en', 'he'] as const)
    it(`up to ${MY_PIECES_MAX} rows in progress, then "Show all N" (${lang}); each row: title, composer, share, last practiced, x`, () => {
      const html = renderToStaticMarkup(h(MyPiecesList, { rows: [1, 2, 3, 4, 5, 6].map((i) => row(i)), lang, onOpen: () => {} }));
      expect(html.match(/data-piece-mine-row=/g)?.length).toBe(MY_PIECES_MAX);
      expect(html.match(/data-piece-mine-hide=/g)?.length).toBe(MY_PIECES_MAX);
      expect(html).toContain('data-piece-mine-all="progress:6"');
      expect(html).toContain(lang === 'en' ? 'Show all 6' : 'הצגת כל ה־6');
      expect(html).toContain('J. S. Bach');
      expect(html).toContain('30%');
      expect(html).toContain(lang === 'en' ? 'today' : 'היום');
    });
  it('last practised: today / yesterday / N days ago', () => {
    expect(practisedAgo('2026-12-13T09:00:00', 'en', '2026-12-13')).toBe('Today');
    expect(practisedAgo('2026-12-12T09:00:00', 'he', '2026-12-13')).toBe('אתמול');
    expect(practisedAgo('2026-12-09T09:00:00', 'en', '2026-12-13')).toBe('4 days ago');
  });
});
