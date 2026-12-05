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
