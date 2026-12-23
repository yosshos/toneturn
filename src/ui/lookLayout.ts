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
  /** A take: drawing units a bar (its music's own, or wider: the line fills the box). */
  bar?: number;
  /** A take: the first line is this many bars short, so that the part being played begins a line. */
  pad?: number;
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

/** Readable at arm's length (px between staff lines): a layout that reaches it is as good as a bigger one, so past it more
 *  of the music in view wins. */
export const TAKE_COMFY_GAP = 14;
/** The largest (px): a staff of 80 px. */
export const TAKE_CAP_GAP = 20;
/** The whole part being played in view beats a bigger staff, down to this gap (px; owner 2026-12-22: "bars 1–4", three in view). */
export const TAKE_PART_GAP = 10;
/** Under this (px) two systems of a grand staff do not share the room: the one being played is drawn larger. (A printed staff's
 *  gap is about 7 px: reading ahead into the next line is worth more than a bigger staff down to here.) */
export const TAKE_FLOOR_GAP = 8;
/** Bars a line, at most; and for a part of five or six bars, on one line. */
export const TAKE_MAX_K = 4;
export const TAKE_WIDE_K = 6;
/** The row under the score that says which lines are in view (px). */
export const PAGE_ROW = 20;
/** At the largest size a short line is drawn wider than its music needs, up to this much, then stands in the middle. */
const CAP_STRETCH = 1.6;

/** Drawing units a bar needs for its busiest bar (`onsets`): the heads, their signs and finger numbers apart. */
export const takeBarUnits = (onsets: number): number => Math.max(120, 28 + onsets * (onsets > 12 ? 22 : onsets > 8 ? 25 : 28));
/** Drawing units for a bar whose music takes `min` at the least as drawn (heads, seconds, accidentals, ledger lines): a little
 *  air between the notes — a justified bar shares its room by their length — and the bar's own edges. */
export const takeBarNeeds = (min: number): number => (min > 0 ? Math.ceil(min * 1.15 + 28) : 0);
/** Drawing units of a system's clef, key signature and time signature. */
export const takeHeadUnits = (fifths: number): number => 96 + 11 * Math.abs(fifths);

export interface TakeRoom {
  bars: number;
  barU: number;
  headU: number;
  /** One system's height in drawing units at k bars a line. */
  sysU: (k: number) => number;
  boxW: number;
  boxH: number;
  /** The bars being played now (indexes into `bars`): the part of a piece. Absent: all of them (a drill). */
  part?: { from: number; to: number };
  /** A lead sheet (`whole`) while the take runs: every line stays, whatever the size. */
  next?: boolean;
  /** Every line in view while the take runs, whatever the size (a lead sheet that turns its own pages). */
  whole?: boolean;
  /** The lines as already drawn (a take running): only the size may still settle, the music is not set again. */
  keep?: { k: number; bar: number };
  /** The height of the row that says which lines are in view, where the screen has one. */
  pageRow?: number;
}

/**
 * A take's systems on a wide screen, whole systems only:
 *   1. the whole part being played in view, as large as that allows (down to TAKE_PART_GAP);
 *   2. a part too long for that: the room is full of music, two lines at the least wherever two can be read;
 *   3. the lines fill the box's width wherever the height is what limits the size.
 */
export function takeLayout(o: TakeRoom): LookPlan {
  const n = Math.max(1, o.bars);
  const at = (i: number) => Math.max(0, Math.min(n - 1, i));
  const p0 = at(o.part?.from ?? 0);
  const p1 = Math.max(p0, at(o.part?.to ?? n - 1));
  const partBars = p1 - p0 + 1;
  /** A line begins where the part does; the lines the part stands on, and all of them, k bars a line. */
  const padOf = (k: number) => (k - (p0 % k)) % k;
  const partLines = (k: number) => Math.ceil(partBars / k);
  const linesOf = (k: number) => Math.ceil((n + padOf(k)) / k);
  const cap = TAKE_CAP_GAP / GAP_U;
  const comfy = TAKE_COMFY_GAP / GAP_U;
  const floor = TAKE_FLOOR_GAP / GAP_U;
  const barU = o.keep?.bar ?? o.barU;
  const pageRow = o.pageRow ?? PAGE_ROW;
  const plan = (k: number, rows: number): LookPlan & { tall: boolean } => {
    const lines = linesOf(k);
    const byW = o.boxW / (o.headU + k * barU);
    const h = o.boxH - (rows < lines ? pageRow : 0);
    const byH = h / (rows * o.sysU(k));
    const scale = Math.max(0.3, Math.min(byW, byH, cap));
    const shown = Math.max(rows, Math.min(lines, Math.floor(h / (scale * o.sysU(k)) + 1e-6)));
    return { k, ...(padOf(k) ? { pad: padOf(k) } : {}), scale, w: 0, lines, shown, paged: shown < lines, tall: byH <= byW };
  };
  /** The line as wide as the box: always where the height limits the size; at the cap up to CAP_STRETCH. */
  const fill = ({ tall: _t, ...p }: LookPlan & { tall: boolean }): LookPlan => {
    let bar = barU;
    if (!o.keep) {
      const free = (o.boxW / p.scale - o.headU) / p.k;
      const most = p.scale >= cap - 1e-6 ? Math.min(free, barU * CAP_STRETCH) : free;
      bar = Math.max(barU, Math.floor(most / 4) * 4);
    }
    return { ...p, bar, w: Math.floor(Math.min(o.boxW, (o.headU + p.k * bar) * p.scale)) };
  };
  /** Every layout with at least `rows(k)` lines in view, up to six. */
  const all = (rows: (k: number, lines: number) => number) => {
    const out: (LookPlan & { tall: boolean })[] = [];
    for (let k = 1; k <= Math.min(n, TAKE_WIDE_K); k++) {
      if (o.keep && k !== Math.min(n, o.keep.k)) continue;
      const lines = linesOf(k);
      for (let r = Math.min(lines, rows(k, lines)); r <= Math.max(Math.min(lines, 6), Math.min(lines, rows(k, lines))); r++) {
        const p = plan(k, r);
        // (five and six bars a line only for a part of that very length: a line of four is a phrase)
        if (k <= TAKE_MAX_K || k === partBars || o.keep) out.push(p);
      }
    }
    return out;
  };
  const best = (xs: (LookPlan & { tall: boolean })[], better: (a: LookPlan, b: LookPlan) => boolean) => xs.reduce<(LookPlan & { tall: boolean }) | null>((b, p) => (!b || better(p, b) ? p : b), null);
  // the size up to a readable one, and a little for how much of the part is in view (the eye reads ahead); a single bar in
  // view at a time is no way to read
  const worth = (p: LookPlan): number => {
    const seen = Math.min(partBars, p.shown * p.k);
    return Math.min(p.scale, comfy) * (0.75 + (0.25 * seen) / partBars) * (seen < 2 && partBars > 1 ? 0.8 : 1);
  };
  // (the whole part is in view in both: a line turn inside it costs a tenth of the size — four bars on one line read as one)
  const partWorth = (p: LookPlan): number => Math.min(p.scale, comfy) * Math.max(0.5, 1 - 0.1 * (partLines(p.k) - 1));
  const by = (value: (p: LookPlan) => number) => (a: LookPlan, b: LookPlan): boolean => {
    const d = value(a) - value(b);
    if (Math.abs(d) > 1e-3) return d > 0;
    // (everything in view, both readable: fewer lines — the eye turns back less, and the page before a take is the take's page)
    if (!a.paged && !b.paged && a.lines !== b.lines && Math.min(a.scale, b.scale) >= comfy) return a.lines < b.lines;
    // (the same size: what comes after the part in view too)
    const more = Math.min(n, a.shown * a.k) - Math.min(n, b.shown * b.k);
    if (more && Math.min(a.scale, comfy) >= Math.min(b.scale, comfy) - 1e-3) return more > 0;
    return a.scale > b.scale + 1e-6;
  };
  const from = (least: number) => best(all((_, lines) => Math.min(lines, least)), by(worth))!;
  if (o.whole) {
    const page = best(all((_, lines) => lines), by(worth))!;
    // (before the take, a page crowded with the rules: its first lines, legible, rather than all of them tiny)
    return fill(page.scale >= floor || o.next ? page : from(1));
  }
  // (owner 2026-12-23: a short part too — with more music to come, the layouts that leave no big empty space first)
  const seenWhole = all((k) => partLines(k)).filter((p) => p.scale >= TAKE_PART_GAP / GAP_U - 1e-6);
  const full = seenWhole.filter((p) => !p.paged || emptyShare(o, p) <= TAKE_EMPTY_MAX);
  const part = best(full.length ? full : seenWhole, by(partWorth));
  if (part) return fill(part);
  // Owner 2026-12-23 (the whole etude: three bars on one line, half the screen empty): on every screen, before a take, in it
  // and in Pause alike, music that is still to come fills the room. One line alone only where two would be too small to read.
  const legible = all((_, lines) => Math.min(lines, 2)).filter((p) => p.scale >= floor - 1e-6);
  if (legible.length) {
    const filled = legible.filter((p) => !p.paged || emptyShare(o, p) <= TAKE_EMPTY_MAX);
    return fill(best(filled.length ? filled : legible, by(worth))!);
  }
  const two = from(2);
  const one = from(1);
  return fill(one.scale > two.scale * 1.15 ? one : two);
}

/** While lines are hidden, at most this share of the box's height may stand empty. */
export const TAKE_EMPTY_MAX = 0.3;
/** The share of the box's height that the lines in view leave empty. */
export const emptyShare = (o: Pick<TakeRoom, 'boxH' | 'sysU' | 'pageRow'>, p: LookPlan): number => {
  const h = o.boxH - (p.shown < p.lines ? (o.pageRow ?? PAGE_ROW) : 0);
  return h > 0 ? Math.max(0, 1 - (p.shown * o.sysU(p.k) * p.scale) / h) : 0;
};
