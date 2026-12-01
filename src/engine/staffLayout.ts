// Staff layout on a wide screen (owner 2026-12-01: "the staff page is centred with very large empty space on both sides;
// in Piano Marvel a line of notes fills more of the width"). Pure, so the guard tests check it: how many bars go on a
// line and at what size, from the room the score really has — more bars a line, not giant notes — and how tall each
// staff's box must be so a low right-hand note or a high left-hand note is never cut off or drawn into the other staff.
//
// Units are NoteStaff's: a staff space is 10 units; a line is `head` units (clef, key, time signature) plus `spacing`
// units per column (a note, a rest, a tied continuation, a grace), at least `minUnits`.

import type { ExpNote } from './drills/types';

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
  /** Units per column (NoteStaff `spacing`). */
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

/** A line's units for these bars' columns (as NoteStaff lays it out before its own widening). */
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

/**
 * Columns a bar takes on one staff: each onset (a chord is one), a rest where the music leaves a gap, a tied continuation
 * where a note rings over the bar line, and each grace note. `notes` are one hand's (or one staff's) notes; positions in
 * quarter notes through `q` (drill beats × qk).
 */
export function barColumns(notes: Pick<ExpNote, 'beat' | 'dur' | 'graces'>[], bounds: readonly (readonly [number, number])[], qk = 1): number[] {
  const out = bounds.map(() => 0);
  const eps = 1e-6;
  const ns = [...notes].sort((a, b) => a.beat - b.beat);
  for (let b = 0; b < bounds.length; b++) {
    const [a, z] = bounds[b];
    let cur = a;
    let cols = 0;
    // a note from an earlier bar ringing into this one: a tied continuation
    const carry = ns.filter((x) => x.beat * qk < a - eps && (x.beat + x.dur) * qk > a + eps);
    if (carry.length) {
      cols++;
      cur = Math.min(z, Math.max(...carry.map((x) => (x.beat + x.dur) * qk)));
    }
    const inBar = ns.filter((x) => x.beat * qk >= a - eps && x.beat * qk < z - eps);
    const onsets = [...new Set(inBar.map((x) => Math.round(x.beat * qk * 1e4) / 1e4))];
    for (const t of onsets) {
      if (t > cur + 0.01) cols++; // a rest before it
      cols++;
      const here = inBar.filter((x) => Math.abs(x.beat * qk - t) < 1e-3);
      cols += Math.max(0, ...here.map((x) => x.graces?.length ?? 0));
      cur = Math.max(cur, Math.min(z, t + Math.max(...here.map((x) => x.dur * qk))));
    }
    if (cur < z - 0.01) cols++; // a rest to the bar's end
    out[b] = Math.max(1, cols);
  }
  return out;
}

/** Bars of one length (quarter notes): their [from, to). */
export const evenBars = (meterQ: number, n: number): [number, number][] => Array.from({ length: Math.max(0, n) }, (_, i) => [i * meterQ, (i + 1) * meterQ]);

/** The vertical band (SVG units) a staff box shows: NoteStaff draws its staff lines from 50 to 90. */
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

/**
 * Hands together: the two boxes of a system stacked (RH above LH, `gap` units between the boxes), each music extent in
 * the system's units — for the guard test that the treble music never reaches into the bass staff's music.
 */
export function stackSystem(rh: { y: number; height: number }, lh: { y: number; height: number }, fit: boolean, gap = 2): { rhMusic: [number, number]; lhMusic: [number, number]; height: number } {
  const a = staffBox(rh, fit);
  const b = staffBox(lh, fit);
  const off = a.height + gap - b.y;
  return { rhMusic: [rh.y - a.y, rh.y + rh.height - a.y], lhMusic: [lh.y + off, lh.y + lh.height + off], height: a.height + gap + b.height };
}

/** Diatonic step of a MIDI note (C-1 = 0; a black key counts as the white key below it). */
const STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const stepOf = (m: number): number => Math.floor(m / 12) * 7 + STEP[((m % 12) + 12) % 12];
/** The top staff line's note per clef (treble F5, bass A3, alto G4, tenor E4). */
const TOP_LINE: Record<string, number> = { treble: 77, bass: 57, alto: 67, tenor: 64 };
/** A note's head centre (SVG units) on NoteStaff's staff (top line at STAFF_TOP, 5 units a step). */
export const noteY = (m: number, clef: string): number => STAFF_TOP + (stepOf(TOP_LINE[clef] ?? 77) - stepOf(m)) * 5;

/**
 * How tall a cropped staff box comes out (units) for these written pitches: the staff, the ledger notes beyond it, a
 * stem reaching out below the middle line, and a row of labels (fingers) under it — the estimate the height fit uses.
 */
export function staffUnitsFor(pitches: number[], clef: string, labels = false): number {
  if (!pitches.length) return STAFF_BOTTOM + 15 - (STAFF_TOP - 14);
  const top = Math.min(STAFF_TOP - 14, noteY(Math.max(...pitches), clef) - 8);
  const bottom = Math.max(STAFF_BOTTOM + 15, noteY(Math.min(...pitches), clef) + 8) + (labels ? 14 : 0);
  return bottom - top;
}
