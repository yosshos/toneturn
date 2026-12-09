// SPEC-EAR-SUNG-CHORD §3.2.3: what the sung staff shows, as one pure function of the VexFlow state, whether a take is
// live, whether VexFlow has loaded, and what the previous render showed (null on a mount; key={q.id} mounts each
// question afresh).
//
// - 'standin': the plain SVG staff, while VexFlow is not loaded, or when it failed (also after it loaded: drawing threw;
//   a redraw failing under the score during a take swaps after the take).
// - 'empty': VexFlow is loaded and the drawing is a microtask away: the reserved space only (no stand-in flash).
// - 'score': the VexFlow drawing.
// A drawing that lands during a take never replaces the stand-in mid-take (no live line or cursor popping up while
// singing): it waits (`pendingDrawn`) for the first render with `live` false, between takes.
// `emitReady` (the host's onReady, once a mount) only from 'drawn' / 'failed', never because the stand-in drew.

export type StaffVf = 'loading' | 'drawn' | 'failed';
export type StaffShow = 'standin' | 'empty' | 'score';

export interface SungStaffViewIn {
  vf: StaffVf;
  live: boolean;
  vexflowReady: boolean;
}

export interface SungStaffViewOut {
  show: StaffShow;
  emitReady: boolean;
  pendingDrawn: boolean;
}

export function sungStaffView(prev: StaffShow | null, { vf, live, vexflowReady }: SungStaffViewIn): SungStaffViewOut {
  let show: StaffShow;
  if (vf === 'loading') {
    // (loading, ready, prev = score) cannot occur — vf never goes back to 'loading' within a mount — and keeps the score
    show = !vexflowReady ? 'standin' : prev === 'standin' ? 'standin' : prev === 'score' ? 'score' : 'empty';
  } else if (vf === 'failed') {
    // a later redraw that fails (resize, rotate) under a drawn score during a take: no swap mid-take either
    show = live && prev === 'score' ? 'score' : 'standin';
  } else {
    show = live && prev === 'standin' ? 'standin' : 'score';
  }
  return { show, emitReady: vf !== 'loading', pendingDrawn: vf === 'drawn' && show === 'standin' };
}

/** Target size of a staff space (px): a phone, a wider screen. */
export const SUNG_SPACE_PX = (w: number) => (w < 500 ? 13 : 15);
/** The sung staff's height budget (px), as the stylesheet caps it (--sung-max on .sung-staff, path.css). */
export function sungMaxHeight(vh: number): number {
  return Math.max(150, Math.min(0.44 * vh, vh - 550));
}

/**
 * How a sung line is laid out on its staff: bars a system and drawing units a bar (ScoreView.drawScore: 130 units a
 * system + 20, scaled to the staff's width). The staff space aims at ~13 px on a phone, a bar never gets fewer units
 * than its notes need, and two bars share a system when they fit at that size. Phone fit (owner: an exercise fits one
 * screen, no scrolling): the drawing never stands taller than the staff's height budget `maxH` (the box cut the line
 * off and scrolled it, or pushed the exercise past the screen): of the layouts that fit (each bar a system count, the
 * drawing widened until its height fits), the one with the largest staff space wins, the fewest bars a system on a tie.
 */
export function sungLineLayout(width: number, notesPerBar: readonly number[], maxH: number): { perLine: number; units: number } {
  const bars = Math.max(1, notesPerBar.length);
  const dense = Math.max(0, ...notesPerBar);
  const need = 90 + dense * 15;
  const total = (width * 10) / SUNG_SPACE_PX(width);
  const at = (perLine: number) => {
    const h = Math.ceil(bars / perLine) * 130 + 20;
    const units = Math.ceil(Math.max(total / perLine, need, (width * h) / (perLine * Math.max(1, maxH))));
    return { perLine, units, space: (width * 10) / (perLine * units) };
  };
  const first = bars >= 2 && total / 2 >= need ? 2 : 1;
  let best = at(first);
  for (let perLine = first + 1; perLine <= bars; perLine++) {
    const c = at(perLine);
    if (c.space > best.space) best = c;
  }
  return { perLine: best.perLine, units: best.units };
}
