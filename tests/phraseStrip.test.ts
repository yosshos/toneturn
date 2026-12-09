// L-086 (owner x3): the by-ear passage strip is the passage's real length — real bar count, one block per onset as long
// as its written value — and the playhead follows the beat it is given (the sound heard while Listen plays, or the take).
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PhraseStrip } from '../src/ui/FadedScore';
import type { Drill } from '../src/engine/drills/types';

const drill = (notes: [number, number][], beats: number, meter = 4) =>
  ({ itemId: 't', meter, beats, notes: notes.map(([beat, dur]) => ({ pitch: 60, beat, dur, hand: 'R' })) }) as unknown as Drill;

describe('PhraseStrip', () => {
  it('draws the real bars and one block per onset', () => {
    const d = drill([[0, 1], [1, 1], [2, 2], [4, 0.5], [4.5, 0.5], [5, 3]], 8);
    const html = renderToStaticMarkup(createElement(PhraseStrip, { drill: d, beat: -1 }));
    expect(html).toContain('data-faded-bars="2"');
    expect(html.match(/phs-note/g)).toHaveLength(6);
    expect(html.match(/class="phs-bar"/g)).toHaveLength(2);
    expect(html).not.toContain('phs-head');
  });
  it('a chord is one block; the playhead fills the blocks behind it', () => {
    const d = drill([[0, 1], [0, 1], [1, 1], [2, 1], [3, 1]], 4);
    const html = renderToStaticMarkup(createElement(PhraseStrip, { drill: d, beat: 2 }));
    expect(html.match(/phs-note/g)).toHaveLength(4);
    expect(html.match(/phs-note on/g)).toHaveLength(3);
    expect(html).toContain('phs-head');
  });
  it('more than 8 bars: two rows, never three', () => {
    const d = drill(Array.from({ length: 40 }, (_, i) => [i, 1] as [number, number]), 40);
    const html = renderToStaticMarkup(createElement(PhraseStrip, { drill: d, beat: -1 }));
    expect(html.match(/class="phs-row"/g)).toHaveLength(2);
  });
});
