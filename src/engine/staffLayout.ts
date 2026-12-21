// Staff layout on a wide screen (owner 2026-12-01: "the staff page is centred with very large empty space on both sides;
// in Piano Marvel a line of notes fills more of the width"). Pure, so the guard tests check it: how many bars go on a
// line and at what size, from the room the score really has — more bars a line, not giant notes — and how tall each
// staff's box must be so a low right-hand note or a high left-hand note is never cut off or drawn into the other staff.
//
// Units are the staff's (the chart view, Charts.tsx): a staff space is 10 units; a line is `head` units (clef, key, time signature) plus `spacing`
// units per column (a note, a rest, a tied continuation, a grace), at least `minUnits`.


/** A comfortable staff space on a computer (px): lines are fitted at `fitSS` at least, scaled up to `maxSS` at most. */
export const WIDE_FIT_SS = 10;
export const WIDE_MAX_SS = 12.5;
/** Never more bars a line than this (a reader still finds the line's start; on a 1920 px screen a sparse 3/4 line holds 8). */
export const WIDE_MAX_BARS = 8;

export interface FitIn {
  /** The room for one staff line (px, inside the card). */
  width: number;
  /** Columns per bar (the fuller staff of a system for hands together). */
  barCols: number[];
  /** Units per column. */
  spacing?: number;
  head?: number;
  minUnits?: number;
  /** A staff space below this does not count as fitting (px). */
  fitSS?: number;
  /** Never drawn larger than this (px). */
  maxSS?: number;
  maxBars?: number;
  /** The tallest staff space the screen's height allows (px) with lines of `bars` bars (fewer lines with more bars a
   * line): the score's lines must fit one screen. */
  heightSS?: number | ((bars: number) => number);
}

export interface FitOut {
  /** Bars a line. */
  bars: number;
  /** The staff space the lines are drawn at (px). */
  ss: number;
  /** The widest line (units): every line of the staff is drawn this wide, so all share one scale. */
  units: number;
}

/** A line's units for these bars' columns. */
export const lineUnits = (cols: number, spacing = 44, head = 90, minUnits = 220): number => Math.max(minUnits, head + cols * spacing);

/** The widest line when the bars are cut into lines of `bars`. */
export function widestLine(barCols: number[], bars: number, spacing = 44, head = 90, minUnits = 220): number {
  let w = 0;
  for (let i = 0; i < Math.max(1, barCols.length); i += bars) w = Math.max(w, lineUnits(barCols.slice(i, i + bars).reduce((a, b) => a + b, 0), spacing, head, minUnits));
  return w;
}

/**
 * The most bars a line that still read at `fitSS` or more in `width`, then balanced (4 bars in 3 + 1 → 2 + 2: the same
 * number of lines, the bars spread evenly), and the staff space that fills the width with them (capped at `maxSS` and by
 * the height). One bar a line when even one bar does not fit (it is drawn smaller, never cut).
 */
export function fitBars(o: FitIn): FitOut {
  const { width, barCols, spacing = 44, head = 90, minUnits = 220, fitSS = WIDE_FIT_SS, maxSS = WIDE_MAX_SS, maxBars = WIDE_MAX_BARS } = o;
  const n = Math.max(1, barCols.length);
  const topOf = (b: number) => Math.min(maxSS, typeof o.heightSS === 'function' ? o.heightSS(b) : (o.heightSS ?? Infinity));
  const ssAt = (b: number) => (width * 10) / widestLine(barCols, b, spacing, head, minUnits);
  let bars = 1;
  for (let b = Math.min(maxBars, n); b >= 1; b--)
    if (ssAt(b) >= Math.min(fitSS, topOf(b)) - 1e-9) {
      bars = b;
      break;
    }
  const lines = Math.ceil(n / bars);
  bars = Math.ceil(n / lines);
  const units = widestLine(barCols, bars, spacing, head, minUnits);
  return { bars, ss: Math.max(0, Math.min(topOf(bars), (width * 10) / units)), units };
}

/** The vertical band (SVG units) a staff box shows: its staff lines from 50 to 90. */
export const STAFF_TOP = 50;
export const STAFF_BOTTOM = 90;
/** The plain box (no crop): 0–120, room for two ledger lines above and three below. */
export const PLAIN_BOX: [number, number] = [0, 120];

/**
 * The box a staff shows, from its drawn music's extent (getBBox, SVG units): the plain box — or the music cropped to
 * (`fit`) — always grown to hold every drawn thing, so a note far below or above the staff (ledger lines, a stem, an
 * accidental, a finger number) is never cut off; stacked under it, the next staff then starts below it (hands together:
 * the gap between the treble and bass staves grows with the music, never a fixed one).
 */
export function staffBox(music: { y: number; height: number } | null, fit: boolean): { y: number; height: number } {
  const [p0, p1] = PLAIN_BOX;
  if (!music || !(music.height > 0)) return { y: p0, height: p1 - p0 };
  const top = music.y - 4;
  const bottom = music.y + music.height + 6;
  const y0 = Math.floor(fit ? Math.min(top, STAFF_TOP - 14) : Math.min(top, p0));
  const y1 = Math.ceil(fit ? Math.max(bottom, STAFF_BOTTOM + 6) : Math.max(bottom, p1));
  return { y: y0, height: y1 - y0 };
}
