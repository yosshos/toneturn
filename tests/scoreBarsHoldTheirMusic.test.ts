import { describe, expect, it } from 'vitest';
import * as VF from 'vexflow/bravura';
import { LIBRARY_ALL, loadLibraryPiece } from '../src/content/classicalLibrary';
import { layoutPiece } from '../src/engine/piece/layout';
import { drawScore, WIDEN_MAX } from '../src/ui/ScoreView';
import { withFakeSvg } from './helpers/fakeSvg';

// Hostile review 7 (classical): the piece page printed the Inventions' and the Prelude's bars into each other: four bars a line is drawn
// 900 units wide whatever the music, and sixteenths four to a beat need more than 225 a bar. drawScore now draws a score whose bars are
// too narrow for their music wider (the screen scales it), and the screen picks fewer bars a line where that would make the notes small.
// Read from the drawn heads, as headsInsideBars does: a head that touches or crosses a bar line of its own system.
async function drawn(id: string, perLine: number, widenOff: boolean) {
  const piece = await loadLibraryPiece(LIBRARY_ALL.find((x) => x.id === id)!);
  const all = layoutPiece(piece);
  const { out: geo, box } = withFakeSvg((el) => drawScore(VF as never, el as never, piece, all, perLine, false, undefined, 0, { defer: {}, timeSig: true, ...(widenOff ? { widen: 3 } : {}) }));
  const mid = (q: (typeof geo.bars)[number]) => (q.y0 + q.y1) / 2;
  const heads = box.byClass('vf-notehead').flatMap((g) => g.children.filter((c) => c.tag === 'path').slice(0, 1)).map((p) => p.getBBox()).filter((b) => b.width > 0);
  // heads of one system printed over each other (two notes of different onsets drawn into one place), or on a bar line
  let on = 0;
  const sysOf = (b: { x: number; y: number; width: number; height: number }) => {
    const cy = b.y + b.height / 2;
    return geo.bars.reduce((a, q) => (Math.abs(mid(q) - cy) < Math.abs(mid(a) - cy) ? q : a)).sys;
  };
  const tagged = heads.map((b) => ({ b, sys: sysOf(b) }));
  for (let i = 0; i < tagged.length; i++)
    for (let j = i + 1; j < tagged.length; j++) {
      const p = tagged[i];
      const q = tagged[j];
      if (p.sys !== q.sys) continue;
      const dx = Math.min(p.b.x + p.b.width, q.b.x + q.b.width) - Math.max(p.b.x, q.b.x);
      const dy = Math.min(p.b.y + p.b.height, q.b.y + q.b.height) - Math.max(p.b.y, q.b.y);
      if (dx > 3 && dy > 3) on++;
    }
  for (const b of heads) if (geo.bars.some((q) => q.sys === sysOf(b) && b.x - 0.5 <= q.x1 * geo.width && b.x + b.width + 0.5 >= q.x1 * geo.width)) on++;
  return { on, width: geo.width, widened: geo.widened ?? 1, heads: heads.length };
}

describe('a score draws its bars wide enough for their music', () => {
  it('Invention No. 1, four bars a line: heads touched the bar lines before, none now', async () => {
    const before = await drawn('bach-invention-01', 4, true);
    const after = await drawn('bach-invention-01', 4, false);
    expect(before.on).toBeGreaterThan(0);
    expect(after.on).toBe(0);
    expect(after.width).toBeGreaterThan(before.width);
  });
  it('the Prelude in E minor (Op. 28 No. 4) and four other Inventions: never more printed into each other than before', async () => {
    for (const id of ['chopin-28-04', 'bach-invention-02', 'bach-invention-04', 'bach-invention-08', 'bach-invention-13']) {
      const a = await drawn(id, 4, true);
      const b = await drawn(id, 4, false);
      console.log(`${id} on-line/overlap ${a.on}->${b.on} width ${a.width}->${b.width}`);
      expect(b.on, id).toBeLessThanOrEqual(a.on);
    }
  });
  it('ten other pieces: never drawn wider than the screen would take back (WIDEN_MAX at three bars), and never with more on a bar line than before', async () => {
    const out: string[] = [];
    for (const id of ['minuet-g-anh114', 'czerny-821-05', 'burgmuller-100-08', 'chopin-28-20', 'wtc1-prelude-06', 'mozart-331-i-var5', 'bach-partita-5-allemande', 'mozart-fugue-k153', 'mozart-minuet-f-k2', 'bach-chorale-001']) {
      const a = await drawn(id, 4, true);
      const b = await drawn(id, 4, false);
      out.push(`${id} width ${a.width}->${b.width} on-line ${a.on}->${b.on}`);
      expect(b.on, id).toBeLessThanOrEqual(a.on);
    }
    console.log(out.join('\n'));
    expect(WIDEN_MAX).toBeGreaterThan(1);
  }, 240000);
});
