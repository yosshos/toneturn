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

// ---------------------------------------------------------------- a take on a wide screen

/** Readable at arm's length (px between staff lines): a layout that reaches it is as good as a bigger one, so past it the
 *  whole passage in view, then more bars in view, win. */
export const TAKE_COMFY_GAP = 14;
/** The largest (px): a staff of 80 px. */
export const TAKE_CAP_GAP = 20;
/** Under this (px) two systems of a grand staff do not share the room: the one being played is drawn larger. */
export const TAKE_FLOOR_GAP = 9;
export const TAKE_MAX_K = 4;
/** The row under the score that says which lines are in view (px). */
export const PAGE_ROW = 20;

/** Drawing units a bar needs for its busiest bar (`onsets`): the heads, their signs and finger numbers apart. */
export const takeBarUnits = (onsets: number): number => Math.max(120, 28 + onsets * (onsets > 12 ? 22 : onsets > 8 ? 25 : 28));
/** Drawing units for a bar whose music takes `min` at the least as drawn (heads, seconds, accidentals, ledger lines): a little
 *  air between the notes — a justified bar shares its room by their length — and the bar's own edges. */
export const takeBarNeeds = (min: number): number => (min > 0 ? Math.ceil(min * 1.15 + 28) : 0);
/** Drawing units of a system's clef, key signature and time signature. */
export const takeHeadUnits = (fifths: number): number => 96 + 11 * Math.abs(fifths);

/**
 * A take's systems on a wide screen: as large as the room allows with the next system in view (whole systems only), and
 * the whole passage where that stays readable. `sysU(k)`: one system's height in drawing units at k bars a line.
 */
export function takeLayout(o: { /** The bars a line already drawn (a take running): only the size may still settle, the music is not set again. */ keepK?: number; bars: number; barU: number; headU: number; sysU: (k: number) => number; boxW: number; boxH: number; /** While the take runs: the next system is always in view (before it, the first system alone may be the bigger page). */ next?: boolean; /** Every line in view while the take runs, whatever the size (a lead sheet that turns its own pages). */ whole?: boolean }): LookPlan {
  const n = Math.max(1, o.bars);
  const cap = TAKE_CAP_GAP / GAP_U;
  const comfy = TAKE_COMFY_GAP / GAP_U;
  const floor = TAKE_FLOOR_GAP / GAP_U;
  const plan = (k: number, rows: number): LookPlan => {
    const lines = Math.ceil(n / k);
    const W = o.headU + k * o.barU;
    const h = o.boxH - (rows < lines ? PAGE_ROW : 0);
    const scale = Math.max(0.3, Math.min(o.boxW / W, h / (rows * o.sysU(k)), cap));
    const shown = Math.max(rows, Math.min(lines, Math.floor(h / (scale * o.sysU(k)) + 1e-6)));
    return { k, scale, w: Math.floor(W * scale), lines, shown, paged: shown < lines };
  };
  // the size up to a readable one, and a little for how much of the passage is in view (the eye reads ahead): the whole of it
  // is worth a quarter; a single bar in view at a time is no way to read
  const worth = (p: LookPlan): number => {
    const seen = Math.min(n, p.shown * p.k);
    return Math.min(p.scale, comfy) * (0.75 + (0.25 * seen) / n) * (seen < 2 && n > 1 ? 0.8 : 1);
  };
  const better = (a: LookPlan, b: LookPlan): boolean => {
    const d = worth(a) - worth(b);
    if (Math.abs(d) > 1e-3) return d > 0;
    // (the whole passage in view, both readable: fewer lines — the eye turns back less, and the page before a take is the
    // take's page)
    if (!a.paged && a.lines !== b.lines && Math.min(a.scale, b.scale) >= comfy) return a.lines < b.lines;
    return a.scale > b.scale + 1e-6;
  };
  const pick = (rowsOf: (lines: number) => number[]): LookPlan => {
    let best: LookPlan | null = null;
    for (let k = 1; k <= Math.min(n, TAKE_MAX_K); k++) {
      if (o.keepK && k !== Math.min(n, o.keepK)) continue;
      const lines = Math.ceil(n / k);
      for (const r of rowsOf(lines)) {
        const p = plan(k, r);
        if (!best || better(p, best)) best = p;
      }
    }
    return best!;
  };
  // (every count of rows, from the fewest that may be in view to the whole passage)
  const from = (least: number) => pick((lines) => Array.from({ length: Math.max(1, Math.min(lines, 6) - least + 1) }, (_, i) => Math.min(lines, i + least)));
  if (o.whole) {
    const all = pick((lines) => [lines]);
    // (before the take, a page crowded with the rules: its first lines, legible, rather than all of them tiny)
    return all.scale >= floor || o.next ? all : from(1);
  }
  if (!o.next) return from(1);
  const two = from(2);
  if (two.scale >= floor) return two;
  const one = from(1);
  return one.scale > two.scale * 1.15 ? one : two;
}
