// Owner 2026-12-14 (memory syllabus-tag-and-8plus point 1): the "In syllabus" tag on a library piece an exam board lists
// (ABRSM, Trinity, RCM; never Henle, never a hint), its source exactly as given (an LTR isolate inside Hebrew), its legend,
// and the one ranking rule: a syllabus piece first among suggestions that tie on level and key, at every site.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LIBRARY, LIBRARY_ALL } from '../src/content/classicalLibrary';
import { labelOf, VERIFIED_LABELS } from '../src/content/library/pieceLabels';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { inSyllabus, syllabusFirst, syllabusOf } from '../src/engine/library/syllabus';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { shelfOf } from '../src/engine/repLadder';
import { whatNextPieces } from '../src/engine/piece/whatNext';
import { SyllabusLegend, SyllabusSource, SyllabusTag } from '../src/ui/SyllabusTag';

const BOARDS = ['abrsm', 'trinity', 'rcm'];
const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);
/** Text outside every <bdi>…</bdi> (tags stripped). */
const outsideBdi = (h: string) => h.replace(/<bdi[^>]*>[\s\S]*?<\/bdi>/g, '').replace(/<[^>]+>/g, '');
const bdis = (h: string) => [...h.matchAll(/<bdi[^>]*>([\s\S]*?)<\/bdi>/g)].map((m) => m[1]);

describe('the "In syllabus" tag (sweep over the whole library)', () => {
  it('shows for every abrsm / trinity / rcm label, never for henle, owner or a hint', () => {
    const bad: string[] = [];
    let tagged = 0;
    for (const it of LIBRARY_ALL) {
      const src = labelOf(it).source;
      const want = BOARDS.includes(src);
      const tag = html(createElement(SyllabusTag, { id: it.id, own: it.levelSource, lang: 'en' }));
      if (want !== !!syllabusOf(it.id, it.levelSource) || want !== tag.includes('In syllabus')) bad.push(`${it.id} (${src})`);
      if (want) tagged++;
    }
    expect(bad).toEqual([]);
    expect(tagged).toBeGreaterThan(20);
  });
  it('henle and hint rows: no tag, though henle counts fully', () => {
    const henle = Object.keys(VERIFIED_LABELS).filter((id) => VERIFIED_LABELS[id].kind === 'henle');
    expect(henle.length).toBeGreaterThan(0);
    for (const id of henle) {
      expect(labelOf({ id, level: 0 }).verified).toBe(true);
      expect(inSyllabus(id)).toBe(false);
      expect(html(createElement(SyllabusTag, { id, lang: 'he' }))).toBe('');
    }
    const hint = LIBRARY.find((x) => labelOf(x).source === 'hint')!;
    expect(inSyllabus(hint.id)).toBe(false);
  });
  it('the source exactly as the board gives it', () => {
    expect(syllabusOf('schumann-68-08')?.text).toBe('ABRSM Grade 3 A14');
    expect(syllabusOf('minuet-f-anh113')?.text).toBe('RCM Level 4');
    expect(syllabusOf('clementi-36-2-i')?.text).toBe('Trinity Grade 4');
    expect(syllabusOf('beyer-101-39')?.text).toBe('ABRSM Initial Grade B1');
  });
  it('the library row shows the tag, its legend sits with the list legend and in the About sheet', () => {
    const src = readFileSync('src/ui/ClassicalLibrary.tsx', 'utf8');
    expect(src).toMatch(/<SyllabusTag id=\{it\.id\}/);
    expect((src.match(/<SyllabusLegend lang=\{lang\} \/>/g) ?? []).length).toBe(2);
    const pieces = readFileSync('src/ui/Pieces.tsx', 'utf8');
    expect(pieces).toMatch(/<SyllabusSource id=\{lib\.id\}/);
  });
});

describe('Hebrew isolates', () => {
  it('the opened source is one LTR isolate inside Hebrew', () => {
    const h = html(createElement(SyllabusSource, { id: 'schumann-68-08', lang: 'he', initialOpen: true }));
    expect(h).toContain('בסילבוס');
    expect(bdis(h)).toEqual(['ABRSM Grade 3 A14']);
    expect(h).toContain('<bdi dir="ltr">ABRSM Grade 3 A14</bdi>');
    expect(outsideBdi(h)).not.toMatch(/[A-Za-z]/);
  });
  it('closed: the tag only', () => {
    const h = html(createElement(SyllabusSource, { id: 'schumann-68-08', lang: 'he' }));
    expect(h).toContain('aria-expanded="false"');
    expect(bdis(h)).toEqual([]);
  });
  it('the legend: each board its own isolate, no isolate holds a list, no Latin outside', () => {
    const h = html(createElement(SyllabusLegend, { lang: 'he' }));
    expect(bdis(h)).toEqual(['ABRSM', 'Trinity', 'RCM']);
    for (const b of bdis(h)) expect(b).not.toMatch(/,|\sאו\s|\sor\s/);
    expect(outsideBdi(h)).not.toMatch(/[A-Za-z]/);
  });
});

describe('the one ranking rule: a syllabus piece first among ties on level and key', () => {
  const syl = 'minuet-f-anh113';
  const henle = 'polonaise-f-anh117b';
  it('syllabusFirst reorders only inside a tie, each side in its old order', () => {
    const xs = [
      { id: henle, k: 'L3|0' },
      { id: 'x', k: 'L2|0' },
      { id: syl, k: 'L3|0' },
    ];
    expect(syllabusFirst(xs, (x) => x.k, (x) => x.id).map((x) => x.id)).toEqual([syl, 'x', henle]);
    // a different key: no tie, nothing moves
    const ys = [{ id: henle, k: 'L3|0' }, { id: syl, k: 'L3|5' }];
    expect(syllabusFirst(ys, (x) => x.k, (x) => x.id).map((x) => x.id)).toEqual([henle, syl]);
  });

  it('the shelf (library, Repertoire, Pieces): same tier and key, the caller ranks the Henle piece first, the syllabus piece leads', () => {
    const ex = (id: string, tier: number, cls: 'A' | 'B' | 'C', period: string, key: number): AxisExercise => ({ id, tier, available: true, keys: 1, keySet: [key], cls, period });
    const base = [ex('a', 3, 'A', 'baroque', 0), ex('b', 3, 'A', 'baroque', 0), ex('f', 1, 'B', 'baroque', 2)];
    const pass = (e: AxisExercise): AxisPass => ({ exerciseId: e.id, tier: e.tier, key: e.keySet![0], at: 1, cls: e.cls, period: e.period });
    const run = (k2: number) => {
      const exs = [...base, ex(`rep:lib:${henle}`, 3, 'A', 'baroque', 0), ex(`rep:lib:${syl}`, 3, 'A', 'baroque', k2)];
      const ps = base.map(pass);
      const core = axisRankStageA({ exercises: exs, passes: ps, rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['character'], creditDown: true });
      const order = (id: string) => (id.includes(henle) ? 0 : 1);
      return shelfOf({ bar: core.bar, round: undefined }, exs, ps, order)!.picks.map((p) => p.exId);
    };
    const tie = run(0);
    expect(tie.indexOf(`rep:lib:${syl}`)).toBeLessThan(tie.indexOf(`rep:lib:${henle}`));
  });

  it('what-next: two candidates at the same level and key, the syllabus piece first whatever else scores', () => {
    const piano = LIBRARY.filter((x) => x.instrument === 'piano');
    const t = (id: string) => PIECE_FACTS[id]?.t ?? null;
    // every syllabus piece paired with a non-syllabus piece in the same key, both placed at one level
    const sylls = piano.filter((x) => inSyllabus(x.id) && t(x.id) !== null && x.type === 'piece');
    let checked = 0;
    for (const s of sylls.slice(0, 12)) {
      const other = piano.find((x) => !inSyllabus(x.id) && t(x.id) === t(s.id) && x.composerKey !== s.composerKey && x.type === 'piece');
      if (!other) continue;
      const lib = [{ ...other, level: 4 }, { ...s, level: 4 }];
      const picks = whatNextPieces({ just: null, level: 4, library: lib, learned: new Set(), max: 2 });
      expect(picks.map((p) => p.id)).toEqual([s.id, other.id]);
      checked++;
    }
    expect(checked).toBeGreaterThan(3);
  });

  it('every suggestion site routes through the one rule (no site keeps its own syllabus sort)', () => {
    expect(readFileSync('src/engine/repLadder.ts', 'utf8')).toMatch(/syllabusFirst\(picks/);
    expect(readFileSync('src/engine/piece/whatNext.ts', 'utf8')).toMatch(/syllabusFirst\(scored/);
    // the shelf's users (library card, Repertoire / Pieces top card) read ladderOf → shelfOf; what-next reads whatNextPieces
    expect(readFileSync('src/ui/RepShelf.tsx', 'utf8')).toMatch(/shelfOf\(a\.row/);
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/whatNextPieces\(\{/);
    for (const f of ['src/ui/RepShelf.tsx', 'src/ui/Pieces.tsx', 'src/ui/ClassicalLibrary.tsx', 'src/ui/PieceDone.tsx']) expect(readFileSync(f, 'utf8')).not.toMatch(/inSyllabus\([^)]*\)\s*\)\s*-|sort\([^)]*inSyllabus/);
  });
});
