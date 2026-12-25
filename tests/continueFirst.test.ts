// Owner 2026-12-13 (as "Continue"), 2026-12-18, 2026-12-20, 2026-12-24: what is in progress stands first on every repertoire entry. On
// Repertoire's two tabs it is the strip under the head (RepFrame.tsx, the one frame of both), beside the level; on the Pieces screen
// the MyPiecesList block. One source: Pieces.tsx useMyPieceRows over myPieceCards.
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
  it('both Repertoire tabs are the one frame (owner 2026-12-24): head, strip, the row that chooses the list, the list', () => {
    const f = src('src/ui/RepFrame.tsx');
    const ret = f.lastIndexOf('return (\n    <main') >= 0 ? f.lastIndexOf('return (\n    <main') : f.lastIndexOf('<main');
    const order = [/\{head\}/, /\{strip\}/, /\{chips\}/, /\{p\.children\}/].map((re) => at(f, re, ret));
    expect(order.every((x) => x > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const file of ['src/ui/Repertoire.tsx', 'src/ui/ClassicalLibrary.tsx']) {
      const s = src(file);
      expect(s, file).toMatch(/<RepFrame\b/);
      expect(s, file).toMatch(/<RepCols\b/);
      expect(s, file).toMatch(/useMyPieceRows\(/);
      // no layer of the old screens beside it: no block over the list, no folding groups, no level card but the one a tap opens
      expect(s, file).not.toMatch(/<MyPiecesList|FoldGroup|className="rep-goal"|lb-strip|lb-wide|lb-side|RepShelfCard|libraryFillsView/);
      expect(s.match(/<RepLevels\b/g)?.length, file).toBe(1);
      expect(s, file).toMatch(/sheet === 'level'[\s\S]{0,260}<RepLevels/);
    }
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
