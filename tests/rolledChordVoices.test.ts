import { describe, expect, it } from 'vitest';
import * as VF from 'vexflow/bravura';
import { LIBRARY_ALL, loadLibraryPiece } from '../src/content/classicalLibrary';
import { layoutPiece } from '../src/engine/piece/layout';
import { drawScore, phoneSystem } from '../src/ui/ScoreView';
import { withFakeSvg } from './helpers/fakeSvg';

// Found 2026-12-24 by the bar-line sweep: an arpeggio sign reads the heights of the other voice's notes, which had no staff yet. VexFlow
// threw and the whole score was lost (the text fallback) in eight library pieces.
describe('a score with a rolled chord over a second voice is drawn', () => {
  it.each(['chopin-28-07', 'chopin-66', 'bach-little-prelude-d-minor', 'wtc1-prelude-05', 'liszt-consolation-4', 'scriabin-2-1', 'brahms-118-2', 'bach-partita-5-allemande'])('%s', async (id) => {
    const piece = await loadLibraryPiece(LIBRARY_ALL.find((x) => x.id === id)!);
    const bars = layoutPiece(piece);
    const sys = phoneSystem(bars);
    const { out: geo, box } = withFakeSvg((el) => drawScore(VF as never, el as never, piece, bars, sys.perLine, false, sys.units, 0, { defer: {}, timeSig: true }));
    expect(geo.bars).toHaveLength(bars.length);
    expect(box.byClass('vf-notehead').length).toBeGreaterThan(bars.length);
  });
});
