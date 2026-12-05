// SPEC-EAR-SUNG-CHORD §3.2.3: what the sung staff shows (sungStaffView, the whole table) and the stand-in staff itself
// (no note head on an Ear item). No jsdom in the project: the components are checked with renderToStaticMarkup.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { sungStaffView, type StaffShow, type StaffVf } from '../src/ui/sungStaffView';
import { StandinStaff, SungStaff } from '../src/ui/SungStaff';
import { layoutPiece } from '../src/engine/piece/layout';
import { sungPiece } from '../src/engine/sungLine';

const PREVS: (StaffShow | null)[] = [null, 'empty', 'standin', 'score'];

describe('sungStaffView', () => {
  it('(3) loading, VexFlow not loaded: the stand-in, no ready signal', () => {
    for (const prev of PREVS) for (const live of [false, true]) expect(sungStaffView(prev, { vf: 'loading', live, vexflowReady: false })).toEqual({ show: 'standin', emitReady: false, pendingDrawn: false });
  });

  it('(4) drawn during a take over the stand-in: the stand-in stays (pendingDrawn); between takes the score', () => {
    const mid = sungStaffView('standin', { vf: 'drawn', live: true, vexflowReady: true });
    expect(mid).toEqual({ show: 'standin', emitReady: true, pendingDrawn: true });
    expect(sungStaffView(mid.show, { vf: 'drawn', live: false, vexflowReady: true })).toEqual({ show: 'score', emitReady: true, pendingDrawn: false });
  });

  it('(10) failed after VexFlow loaded (drawing threw): the stand-in, and the ready signal', () => {
    for (const prev of PREVS) for (const live of [false, true]) for (const vexflowReady of [false, true]) {
      if (live && prev === 'score') continue;
      expect(sungStaffView(prev, { vf: 'failed', live, vexflowReady })).toEqual({ show: 'standin', emitReady: true, pendingDrawn: false });
    }
  });

  it('a redraw failing under the drawn score during a take (resize, rotate): the score stays, the stand-in after the take', () => {
    const mid = sungStaffView('score', { vf: 'failed', live: true, vexflowReady: true });
    expect(mid).toEqual({ show: 'score', emitReady: true, pendingDrawn: false });
    expect(sungStaffView(mid.show, { vf: 'failed', live: false, vexflowReady: true }).show).toBe('standin');
  });

  it('(11) loading with VexFlow loaded on a mount: the empty reserved box (no stand-in flash)', () => {
    expect(sungStaffView(null, { vf: 'loading', live: false, vexflowReady: true })).toEqual({ show: 'empty', emitReady: false, pendingDrawn: false });
  });

  it('(12) already drawn when the take starts: the score stays (live line and cursor shown)', () => {
    expect(sungStaffView('score', { vf: 'drawn', live: true, vexflowReady: true })).toEqual({ show: 'score', emitReady: true, pendingDrawn: false });
  });

  it('(13) every row of the table', () => {
    type Row = [StaffVf, boolean | '*', boolean | '*', (StaffShow | null)[], StaffShow, boolean];
    const rows: Row[] = [
      ['loading', false, '*', PREVS, 'standin', false],
      ['loading', true, '*', ['standin'], 'standin', false],
      ['loading', true, '*', [null, 'empty'], 'empty', false],
      ['failed', '*', false, PREVS, 'standin', true],
      ['failed', '*', true, [null, 'empty', 'standin'], 'standin', true],
      ['failed', '*', true, ['score'], 'score', true],
      ['drawn', '*', false, PREVS, 'score', true],
      ['drawn', '*', true, ['score'], 'score', true],
      ['drawn', '*', true, [null, 'empty'], 'score', true],
      ['drawn', '*', true, ['standin'], 'standin', true],
    ];
    const both = (x: boolean | '*') => (x === '*' ? [false, true] : [x]);
    for (const [vf, ready, live, prevs, show, emitReady] of rows)
      for (const vexflowReady of both(ready))
        for (const l of both(live))
          for (const prev of prevs) {
            const out = sungStaffView(prev, { vf, live: l, vexflowReady });
            expect(out, `${vf} ready=${vexflowReady} live=${l} prev=${prev}`).toEqual({ show, emitReady, pendingDrawn: vf === 'drawn' && show === 'standin' });
          }
    // the one input the table leaves out cannot occur (vf never returns to 'loading' within a mount): it keeps the score
    expect(sungStaffView('score', { vf: 'loading', live: false, vexflowReady: true }).show).toBe('score');
  });
});

describe('the stand-in staff', () => {
  const sp = sungPiece([63, 67, 70], [0, 0.75, 1.5], 2.25, 0.75, { shift: 0 });
  const bars = layoutPiece(sp.piece);

  it('an Ear item (notes hidden): five lines, bar lines and empty place marks, no note head at all', () => {
    const html = renderToStaticMarkup(createElement(StandinStaff, { bars, perLine: 1, units: 300, hideNotes: true }));
    expect(html.match(/standin-line/g)?.length).toBe(5);
    expect(html).toMatch(/standin-bar/);
    expect(html.match(/standin-slot/g)?.length).toBe(3);
    expect(html).not.toMatch(/standin-head|<ellipse|<circle/);
    // the place marks all sit at one height (the middle line), so they give no pitch away
    const ys = [...html.matchAll(/class="standin-slot"[^>]*y1="([\d.]+)"/g)].map((m) => m[1]);
    expect(new Set(ys).size).toBe(1);
  });

  it('a visible line gets its heads (one a note)', () => {
    const html = renderToStaticMarkup(createElement(StandinStaff, { bars, perLine: 1, units: 300, hideNotes: false }));
    expect(html.match(/standin-head/g)?.length).toBe(3);
  });

  it('SungStaff on an Ear item before VexFlow (loading, as after a failed load): the stand-in, no head, the box reserved', () => {
    const html = renderToStaticMarkup(
      createElement(SungStaff, { targets: [63, 67, 70], pulse: { beat: 0.75, onsets: [0, 0.75, 1.5], length: 2.25 }, frames: () => [], zero: () => null, clockZero: null, pass: 60, hideNotes: true, lang: 'en' }),
    );
    expect(html).toMatch(/data-staff-view="standin"/);
    expect(html).toMatch(/data-vf="loading"/);
    expect(html).toMatch(/data-staff-standin/);
    expect(html).not.toMatch(/standin-head/);
    expect(html).toMatch(/aspect-ratio:\d+ \/ 150/);
    // the score is mounted under it, hidden (its geometry is ready the moment it shows)
    expect(html).toMatch(/class="sung-score" style="visibility:hidden"/);
  });
});
