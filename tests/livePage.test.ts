// Played review 2026-12-24 (1371 x 738): improvising over Autumn Leaves, the lead sheet showed bars 1-2 while the band played bars 3-8, and
// jumped to 9-10; Blue Bossa the same. Whatever the window: the bar being played and the one after it are on the page, all of its lines
// drawn.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { chartKeyOf, openGoal } from '../src/engine/improv/transcript';
import { parseChart } from '../src/engine/charts';
import { chartText, standardById } from '../src/engine/standardsLib';
import { takeHeadUnits, takeLayout } from '../src/ui/lookLayout';
import { LiveLeadSheet, livePage } from '../src/ui/ImprovTranscript';

const TUNES = ['autumn', 'blue-bossa'].map((id) => ({ id, text: chartText(standardById(id)!) }));
const at = (w: number, h: number) => ((globalThis as Record<string, unknown>).matchMedia = (q: string) => {
  const m = q.match(/(min|max)-(width|height): (\d+)px/);
  const v = m?.[2] === 'width' ? w : h;
  return { matches: !!m && (m[1] === 'min' ? v >= Number(m[3]) : v <= Number(m[3])), addEventListener: () => {}, removeEventListener: () => {} };
});

describe('the live lead sheet shows the bar being played and the next one', () => {
  for (const lang of ['en', 'he'] as const)
    for (const [w, h] of [[1371, 738], [1280, 800], [1000, 700], [1280, 1000], [390, 844]] as const)
      it(`${lang} ${w}x${h}: Autumn Leaves and Blue Bossa, every bar of two choruses`, () => {
        at(w, h);
        try {
          for (const t of TUNES) {
            const p = parseChart(t.text);
            const g = openGoal(p.chords, p.bars, 4, 2, 'swing');
            const bars = p.bars * 2;
            for (let b = 1; b <= bars; b++) {
              const html = renderToStaticMarkup(createElement(LiveLeadSheet, { src: { g, meter: 4, key: chartKeyOf(p.chords, 4), band: () => [], drill: undefined } as never, open: true, heard: [], beat: (b - 1) * 4 + 3.9, lang, colours: false, onColours: () => {} }));
              const [, from, to] = html.match(/data-tx-sheet="(\d+)-(\d+)"/)!.map(Number);
              expect([t.id, b, from <= b, to >= Math.min(bars, b + 1)]).toEqual([t.id, b, true, true]);
            }
          }
        } finally {
          delete (globalThis as Record<string, unknown>).matchMedia;
        }
      }, 60_000);
  it('the page moves by a line, never back, and stands still where the rest of the form is in view', () => {
    const seq = (bars: number, per: number) => [...new Set(Array.from({ length: bars }, (_, i) => livePage(i + 1, bars, per)))];
    expect(seq(8, 8)).toEqual([0]);
    expect(seq(32, 8)).toEqual([0, 4, 8, 12, 16, 20, 24]);
    expect(seq(16, 4)).toEqual([0, 2, 4, 6, 8, 10, 12]);
    expect(seq(4, 8)).toEqual([0]);
    expect(seq(13, 8)).toEqual([0, 4, 8]);
  });
  it('while it runs every line of the page is drawn, however little room the page leaves it', () => {
    for (const boxH of [120, 180, 220, 300, 420, 600])
      for (const bars of [4, 8]) {
        const one = (next: boolean) => takeLayout({ bars, barU: 252, headU: takeHeadUnits(-2), sysU: () => 150, boxW: 820, boxH, whole: true, next });
        expect([boxH, bars, one(true).paged]).toEqual([boxH, bars, false]);
      }
  });
});
// Seen in the played run 2026-12-25 (Cherokee): bars 5-8 stood on one line and bars 9-12 on two. What was measured of a sheet written as it
// is played is the sheet's, whatever page of it is up: the source is held, since only a browser draws it.
it('every page of a live sheet is set by the same measures', () => {
  const line = readFileSync('src/ui/ScoreView.tsx', 'utf8').split('\n').find((l) => l.includes('const music = '))!;
  expect(line).toMatch(/writing \? `w\$\{piece\.fifths\}\|\$\{piece\.bars\.length\}` : pieceSig/);
});
