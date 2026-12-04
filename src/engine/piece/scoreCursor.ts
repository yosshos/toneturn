// The score's cursor, pure (ScoreView draws it; tests/scoreCursor.test.ts). Owner 2026-12-04 ("the cursor still jumps
// in an ugly way; in the no-tempo stage it is not in sync with what I play and lags behind").
//  · A beat → a place on the drawn score: from notehead to notehead, each stretch in its note's own time (0.85). The
//    last note of a bar glides on to the next bar's first notehead on the same system (it used to run to the bar line,
//    then hop forward to the next head on every downbeat); at a system break it runs to the bar's end and the next
//    system starts clean on its first head.
//  · The timed take's beat between two frames: at most one frame or two of extrapolation (it crept on past the last note).
//  · Wait mode: the cursor sits on the next onset to play, moved the moment it is played (no clock, no React round trip).

export interface ScoreGeometry {
  /** Per bar: x (0..1 of the width) and y top / bottom (px in the rendered SVG coordinate space) of its system. */
  bars: { x0: number; x1: number; y0: number; y1: number; sys: number; /** Notehead centres by onset (quarter beats in the bar, 0..1 of the width): the cursor glides between them. */ anchors?: { at: number; x: number }[] }[];
  width: number;
  height: number;
  /** Per drawn note (Piece.notes index): its head's x, its staff's top line y and line gap (SVG units), and the clef. */
  heads?: Map<number, { x: number; top: number; sp: number; bass: boolean }>;
}

export interface CursorPlace {
  /** Percent of the drawing's width / height. */
  left: number;
  top: number;
  h: number;
  sys: number;
}

/** Where a bar's last stretch ends: the next bar's first notehead on the same system, else the bar's own end. */
function endOf(geo: ScoreGeometry, i: number): number {
  const g = geo.bars[i];
  const n = geo.bars[i + 1];
  if (!n || n.sys !== g.sys) return g.x1;
  const a = n.anchors?.[0];
  return a && a.at < 1e-6 ? a.x : n.x0;
}

/** The cursor's place for a beat (quarter beats from the first bar shown). */
export function cursorPos(geo: ScoreGeometry, bars: readonly { beats: number }[], beat: number): CursorPlace | null {
  let b = beat;
  for (let i = 0; i < bars.length; i++) {
    if (b < bars[i].beats - 1e-9 || i === bars.length - 1) {
      const g = geo.bars[i];
      if (!g) return null;
      const an = [...(g.anchors?.length ? g.anchors : [{ at: 0, x: g.x0 }]), { at: bars[i].beats, x: endOf(geo, i) }];
      let left = an[0].x;
      for (let k = 0; k < an.length - 1; k++) {
        if (b >= an[k].at - 1e-6 || k === 0) {
          const span = an[k + 1].at - an[k].at;
          left = an[k].x + (an[k + 1].x - an[k].x) * (span > 1e-6 ? Math.max(0, Math.min(1, (b - an[k].at) / span)) : 0);
        }
      }
      return { left: left * 100, top: (g.y0 / geo.height) * 100, h: ((g.y1 - g.y0) / geo.height) * 100, sys: g.sys };
    }
    b -= bars[i].beats;
  }
  return null;
}

/**
 * The timed take's beat now. The take reports its beat once a frame (DrillTake reads the audio clock); the score's own
 * frame may run before that report, so the beat is carried on by the time since — at most CARRY_MS (a frame or two),
 * never on past a take that stopped reporting (the old 0.15-beat carry crept on beyond the last note).
 */
export const CARRY_MS = 34;
export function carriedBeat(at: { beat: number; t: number } | null, now: number, bpm: number): number | null {
  if (!at) return null;
  return at.beat + Math.min(CARRY_MS, Math.max(0, now - at.t)) / (60000 / Math.max(1, bpm));
}

/** The bar a beat (quarter beats, piece time) falls in: -1 before the first, the last bar past the end. */
export function barAt(bars: readonly { start: number; beats: number }[], beat: number): number {
  if (!bars.length || beat < bars[0].start - 1e-9) return -1;
  const i = bars.findIndex((b) => b.start + b.beats > beat + 1e-9);
  return i < 0 ? bars.length - 1 : i;
}
