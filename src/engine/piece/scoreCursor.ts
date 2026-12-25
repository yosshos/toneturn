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
  /** The least drawing units the busiest bar's music takes (a wide screen's take: its layout gives every bar that room). */
  minBar?: number;
  /** Drawn again this many times with wider bars (the music needed more room than the bars had): its notes are smaller on the screen. */
  widened?: number;
  /** A wide screen's take: the spacing it was drawn with (ScoreView TightFit). */
  fit?: { above: number; apart: number; below: number };
  /** A system's staves under its top (y0), where they are not the usual 40 and 100 units: the top staff's first line, and
   *  the bass staff's under it (a wide screen's take spaces its staves by the music drawn: ScoreView `tight`). */
  topLine?: number;
  staffGap?: number;
  /** Per drawn note (Piece.notes index): its head's x, its staff's top line y and line gap (SVG units), and the clef. */
  heads?: Map<number, { x: number; top: number; sp: number; bass: boolean; /** An accidental is written before it. */ acc?: boolean; /** The diatonic step on the staff's top line (alto / tenor clef lines). */ topStep?: number }>;
  /** Per system: the highest ink of its ornament signs where it reaches above the system's top (y0) — the follow scroll
   *  keeps it in view (notation polish 2026-12-13). */
  sysTop?: number[];
  /** A lead sheet's chord symbols as drawn over the top staff (chordRow): each one's box (SVG units), the span it names
   *  (quarter beats from the piece's start) and its bar — for the chord sounding now and the bar's note-role dots. */
  chords?: { x: number; y: number; w: number; h: number; q0: number; q1: number; bar: number; sys: number }[];
}

/** Where the follow scroll puts a system (SVG units): its top, or higher where a sign reaches over it. */
export const sysScrollTop = (geo: ScoreGeometry, sys: number, y0: number): number => Math.min(y0, geo.sysTop?.[sys] ?? y0);

/** The empty foot of a wide take's last line that its box leaves out (px; ScoreView's plan box: 8, and the drawing's rounding). */
const WIDE_FOOT = 12;
/**
 * Where the box scrolls when the take reaches system `sys`, in px of the drawing; null: it stays where it is. Owner 2026-12-23
 * (Czerny Op. 599 No. 89, bars 1-8 on two lines, both in view: at bar 5 the sheet slid 297 px): while every line from this one to
 * the part's last (`lastBar`, an index of `geo.bars`) is in view nothing moves; otherwise this line goes to the top, a whole line
 * at a time. A repeat or a jump back asks the same of the line it goes to.
 */
export function followTop(geo: ScoreGeometry, sys: number, lastBar: number, view: { top: number; h: number; pxPerUnit: number }): number | null {
  const g = geo.bars.find((b) => b.sys === sys);
  if (!g) return null;
  const y = sysScrollTop(geo, sys, g.y0) * view.pxPerUnit;
  const end = geo.bars[Math.max(0, Math.min(geo.bars.length - 1, lastBar))];
  const last = end && end.sys >= sys ? end : g;
  // (a wide take's line reaches to the next one, and its box ends a hair above that: the whole lines the plan shows; elsewhere
  // y1 is the staff's own foot)
  const low = last.y1 * view.pxPerUnit + (geo.fit ? -WIDE_FOOT : 8 * view.pxPerUnit);
  return y >= view.top - 3 && low <= view.top + view.h + 3 ? null : y;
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

/**
 * Owner 2026-12-04 (desktop: one system and only the top of the next, so at a line change he could not read both hands
 * of the next line ahead): the drawing's width (px) at which the system being played AND the whole next one fit the
 * box's height — the notation a little smaller when needed, never below `minGapPx` between staff lines. null = the full
 * box width already fits (or there is one system only). Units: `pitchU` = one system's top to the next one's, `sysU` =
 * a system's own height, `extraU` = room for ledger lines below it, all in drawing units of a `widthU`-wide drawing;
 * `gapU` = the staff's line gap in drawing units; `topPx` = where the follow scroll puts a system's top.
 */
export function scoreFitWidth(o: { boxW: number; availH: number; widthU: number; pitchU: number; sysU: number; extraU?: number; gapU?: number; minGapPx?: number; /** `whole`: the smallest staff gap (px) for the one system being played when two cannot fit (default 5). */ minOneGapPx?: number; topPx?: number; systems: number; /** Only when both systems fit at `minGapPx` or larger (a phone: no shrinking for half a system). */ whole?: boolean }): number | null {
  if (o.systems < 2 || !(o.boxW > 0) || !(o.availH > 0)) return null;
  const need = o.pitchU + o.sysU + (o.extraU ?? 20);
  const s = (o.availH - (o.topPx ?? 8)) / need;
  const floor = ((o.minGapPx ?? 7) / (o.gapU ?? 10)) * o.widthU;
  if (o.whole && s * o.widthU < floor) {
    // 2026-12-09 (320x568, a piece's take: only the treble staff showed, the bass staff and the brace cut off under the
    // card): two systems do not fit, but the system being played always fits whole — both staves — narrowed as far as
    // a `minOneGapPx` staff gap; a box that holds it at full width keeps its size
    const s1 = (o.availH - (o.topPx ?? 8)) / (o.sysU + (o.extraU ?? 20));
    if (s1 * o.widthU >= o.boxW - 1) return null;
    const floor1 = ((o.minOneGapPx ?? 5) / (o.gapU ?? 10)) * o.widthU;
    return Math.round(Math.max(Math.min(o.boxW, floor1), s1 * o.widthU));
  }
  const w = Math.max(Math.min(o.boxW, floor), s * o.widthU);
  return w >= o.boxW - 1 ? null : Math.round(w);
}
