import { describe, expect, it } from 'vitest';
import * as VF from 'vexflow/bravura';
import { LIBRARY_ALL, loadLibraryPiece } from '../src/content/classicalLibrary';
import { layoutPiece } from '../src/engine/piece/layout';
import { drawScore, phoneSystem } from '../src/ui/ScoreView';
import { withFakeSvg } from './helpers/fakeSvg';

// Coordinator 2026-12-24 (played run at 390 px): the last eighth of the Minuet in G's first bar stood on the bar line. The bar's room was
// guessed from the clef and the key and forgot the repeat sign; and a bar whose notes need more than its room ran on over its line. Drawn
// here as ScoreView draws it on a phone (any width under 400 px: 390 and 360 draw the same and only scale it), read from the drawn heads.
// The whole library, every bar, was swept with this same reading on 2026-12-24 (369 pieces, 326,000 heads: none); here each piece's
// opening, and whole the pieces that failed.

/** Every head that touches or crosses a bar line of its own system. */
async function onTheLine(id: string, bars?: number, fixed?: { perLine: number; units?: number }): Promise<string[]> {
  const piece = await loadLibraryPiece(LIBRARY_ALL.find((x) => x.id === id)!);
  const all = layoutPiece(piece);
  const sys = fixed ?? phoneSystem(all);
  const { out: geo, box } = withFakeSvg((el) => drawScore(VF as never, el as never, piece, all.slice(0, bars), sys.perLine, false, sys.units, 0, { defer: {}, timeSig: true }));
  const mid = (q: (typeof geo.bars)[number]) => (q.y0 + q.y1) / 2;
  const heads = box.byClass('vf-notehead').flatMap((g) => g.children.filter((c) => c.tag === 'path').slice(0, 1)).map((p) => p.getBBox()).filter((b) => b.width > 0);
  expect(heads.length, id).toBeGreaterThan(2);
  return heads.flatMap((b) => {
    const cy = b.y + b.height / 2;
    const near = geo.bars.reduce((a, q) => (Math.abs(mid(q) - cy) < Math.abs(mid(a) - cy) ? q : a)).sys;
    return geo.bars.flatMap((q, i) => (q.sys === near && b.x - 0.5 <= q.x1 * geo.width && b.x + b.width + 0.5 >= q.x1 * geo.width ? [`${id} bar ${i + 1}`] : []));
  });
}

describe('a note head never touches a bar line on a phone', () => {
  it('the Minuet in G, bar 1: after the clef, the key, the time signature and the repeat sign', async () => {
    expect(await onTheLine('minuet-g-anh114')).toEqual([]);
  });
  it.each(['minuet-g-anh116', 'musette-d-anh126', 'mozart-minuet-f-k2', 'czerny-821-05', 'burgmuller-100-08', 'chopin-28-20', 'bach-invention-12', 'wtc1-prelude-06', 'mozart-331-i-var5', 'chopin-mazurka-33-1', 'chopin-25-01', 'schubert-d899-3', 'mozart-457-ii', 'czerny-840-03'])('%s: every bar (a repeat sign, a new key signature, a chord with D and D♯, grace notes at the bar’s start, more notes than the bar holds)', async (id) => {
    expect(await onTheLine(id)).toEqual([]);
  });
  it('two bars a system (a phone of 412 px): an upbeat of a sixteenth has room for its note', async () => {
    for (const id of ['bach-partita-5-allemande', 'bach-french-suite-5-allemande', 'mozart-fugue-k153', 'aria-warum-516']) expect(await onTheLine(id, undefined, { perLine: 2 })).toEqual([]);
  });
  it('the opening of every piano piece of the library', async () => {
    const bad: string[] = [];
    for (const x of LIBRARY_ALL.filter((p) => p.instrument !== 'guitar')) bad.push(...(await onTheLine(x.id, 6)));
    expect(bad).toEqual([]);
  }, 240000);
});
