// The look page's engraving (docs/SPEC-READ-PREVIEW.md; coordinator 2026-12-22): the WHOLE passage on one screen. Pure.
//
// The bars a line (k) are chosen so the whole passage fits the room at the largest size, a staff gap of at least
// LOOK_FLOOR_GAP px and at most LOOK_CAP_GAP. A passage too long for that is drawn at the size that shows the most bars
// (whole lines only) at the floor, and the page says which lines are in view.

/** The smallest staff gap the look draws (px): the compact reading page's floor (ScoreView --fit-min-gap). */
export const LOOK_FLOOR_GAP = 6;
/** The largest (px): a wide screen uses its room for a short passage, up to about a large-print page (coordinator 2026-12-22). */
export const LOOK_CAP_GAP = 16;
/** At most this many bars a line (coordinator 2026-12-22: a short passage on one long line left most of a desktop empty). */
export const LOOK_MAX_K = 4;
/** Past this staff gap a bigger drawing gains nothing: the layout with fewer lines wins (8 px; a phone's two bars a line). */
export const LOOK_COMFY_GAP = 8;
/** A staff gap in drawing units (VexFlow). */
const GAP_U = 10;

export interface LookPlan {
  /** Bars a line. */
  k: number;
  /** Drawing units → px. */
  scale: number;
  /** The drawing's width on screen (px). */
  w: number;
  lines: number;
  /** Whole lines in view (= lines when the whole passage fits). */
  shown: number;
  paged: boolean;
}

/** `sysU`: one system's height in drawing units (its pitch, measured on the drawing). */
export function lookLayout(o: { bars: number; unitsPerBar: number; sysU: number; boxW: number; boxH: number; floorGap?: number; capGap?: number; maxK?: number }): LookPlan {
  const floor = (o.floorGap ?? LOOK_FLOOR_GAP) / GAP_U;
  const cap = (o.capGap ?? LOOK_CAP_GAP) / GAP_U;
  const comfy = Math.max(floor, LOOK_COMFY_GAP / GAP_U);
  const n = Math.max(1, o.bars);
  const maxK = Math.max(1, Math.min(n, o.maxK ?? LOOK_MAX_K));
  let best: LookPlan | null = null;
  for (let k = 1; k <= maxK; k++) {
    const lines = Math.ceil(n / k);
    const W = k * o.unitsPerBar;
    const s = Math.min(o.boxW / W, o.boxH / (lines * o.sysU), cap);
    if (s < floor) continue;
    // (the largest size up to a comfortable one; then the fewer lines; then the fewer bars a line, so lines stay even)
    const sc = Math.min(s, comfy);
    const bsc = best ? Math.min(best.scale, comfy) : -1;
    if (!best || sc > bsc + 1e-9 || (Math.abs(sc - bsc) <= 1e-9 && lines < best.lines)) best = { k, scale: s, w: Math.floor(W * s), lines, shown: lines, paged: false };
  }
  if (best) return best;
  // too long for one screen at the floor: the most bars in view, whole lines
  let page: LookPlan | null = null;
  for (let k = 1; k <= maxK; k++) {
    const lines = Math.ceil(n / k);
    const W = k * o.unitsPerBar;
    const s = Math.min(o.boxW / W, cap);
    if (s < floor) continue;
    const shown = Math.max(1, Math.min(lines, Math.floor(o.boxH / (o.sysU * s))));
    const inView = Math.min(n, shown * k);
    const pv = page ? Math.min(n, page.shown * page.k) : -1;
    if (!page || inView > pv || (inView === pv && s > page.scale)) page = { k, scale: s, w: Math.floor(W * s), lines, shown, paged: true };
  }
  if (page) return page;
  // (a box narrower than one bar at the floor: one bar a line, as wide as the box)
  const s = o.boxW / o.unitsPerBar;
  return { k: 1, scale: s, w: Math.floor(o.boxW), lines: n, shown: Math.max(1, Math.min(n, Math.floor(o.boxH / (o.sysU * s)))), paged: true };
}
