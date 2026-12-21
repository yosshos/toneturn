// A chart's chord symbols on the item's clock (owner 2026-12-05, ii–V–I with triads in A♭: each symbol stands over the
// onset of the notes it names, never in an equal cell of the card): its bar and the quarter beats it sounds over. The
// shared staff (ScoreView chordRow, via engine/notation/drillPiece) writes each one over that onset. Pure.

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

