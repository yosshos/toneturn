// Chord symbols over a drawn staff (owner 2026-12-05, ii–V–I with triads in A♭: "the chord symbols are not in the right
// place" — the chart row was four equal cells across the card while the staff was narrower and centred, so a symbol sat
// far from its bar and the second chord of a bar was never over its beat-3 notes). Each symbol now stands over the
// onset of the notes it names: its place is the drawn item at that onset on the staff line (NoteStaff's head x through
// the SVG's own matrix, like the playhead), never a share or a grid cell of the container. Pure.

import { glidePos } from './playhead';

/** One chord of a chart: its symbol, its bar (0-based) and where it sounds, in quarter notes from the item's start. */
export interface ChartChord {
  sym: string;
  bar: number;
  /** Start (quarter notes). */
  q: number;
  /** End (quarter notes). */
  end: number;
}

/**
 * The chart's chords on the item's clock. A bar's symbols share it evenly (as charts.parseChart reads a bar): "Bbm Eb" in
 * 4/4 is B♭m on beat 1 and E♭ on beat 3; "/" holds the chord before for its share, a lone "%" repeats the bar before.
 * `barStart(k)` / `barLen(k)` give bar k's start and length in quarter notes.
 */
export function chartChords(chart: readonly string[], barStart: (k: number) => number, barLen: (k: number) => number): ChartChord[] {
  const out: ChartChord[] = [];
  let prev: string[] | null = null;
  chart.forEach((raw, bar) => {
    let toks = (raw ?? '').split(/\s+/).filter(Boolean);
    if (toks.length === 1 && toks[0] === '%' && prev) toks = prev;
    prev = toks;
    if (!toks.length) return;
    const len = barLen(bar);
    const each = len / toks.length;
    const s = barStart(bar);
    toks.forEach((tok, k) => {
      const q = s + k * each;
      if (tok === '/' || tok === '%') {
        const last = out[out.length - 1];
        if (last) last.end = q + each;
        return;
      }
      out.push({ sym: tok, bar, q, end: q + each });
    });
  });
  return out;
}

/** A chord's place on one drawn staff line: `item` = the fractional index of the drawn item at its onset (NoteStaff's xs). */
export interface ChordSpot extends ChartChord {
  item: number;
}

/**
 * The chords that start on a staff line [lineStart, lineEnd) and where each stands: the drawn item that starts at the
 * chord's onset (a note, a tied continuation or a rest — `ats` = each drawn item's start), or between two items in
 * proportion where none starts there (a note held across the change). Same unit as `ats`.
 */
export function lineChordSpots(chords: readonly ChartChord[], ats: readonly number[], lineStart: number, lineEnd: number, /** Which items are note heads (a rest or a tied continuation may start at the same place in another voice). */ heads?: readonly boolean[]): ChordSpot[] {
  const out: ChordSpot[] = [];
  if (!ats.length) return out;
  for (const c of chords) {
    if (c.q < lineStart - 1e-6 || c.q >= lineEnd - 1e-6) continue;
    const at = (i: number) => Math.abs(ats[i] - c.q) < 1e-6;
    // a note head starting there first, else any item starting there
    const head = heads ? ats.findIndex((_, i) => at(i) && heads[i]) : -1;
    const exact = head >= 0 ? head : ats.findIndex((_, i) => at(i));
    const item = exact >= 0 ? exact : Math.max(0, glidePos([...ats], lineEnd, c.q, 0));
    out.push({ ...c, item });
  }
  return out;
}

/** The share of the drawn width (0–1, as NoteStaff's xs) at a fractional item index (the playhead's nowX rule). */
export function shareAtItem(xs: readonly number[], item: number): number | null {
  if (!(item >= 0) || !xs.length) return null;
  const i = Math.min(Math.floor(item + 1e-9), xs.length - 1);
  const f = Math.min(1, Math.max(0, item - i));
  const a = xs[i];
  const b = xs[i + 1] ?? a;
  return a + (b - a) * f;
}
