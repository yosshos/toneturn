// The result marks drawn over a VexFlow staff / tab (COURSE-FEEDBACK-UI §4.1): two signals per note, always in the same
// places. The head carries pitch — teal with an ink outline (right); a wrong note (L-085, owner 2026-12-06, as in Piano
// Marvel): the written head a hollow target ring and the note really played a red head at its own pitch beside it; a
// dashed hollow outline (missed). A tick beside it carries timing — tangerine on the left
// (early), purple on the right (late), longer the further off. Drawn as plain SVG over the engraved music (no redraw).

import { softTick, tickLen, type NoteMark } from '../engine/noteMarks';
import { ghostLayout } from '../engine/notation/signPlace';
import '../measure.css';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag: string, attrs: Record<string, string | number>, cls?: string): SVGElement => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (cls) e.setAttribute('class', cls);
  return e;
};

/** The studio look draws shape cues beside the colour marks (early ▸ before, late ◂ after, wrong ✕ below). */
const studioShapes = () => typeof document !== 'undefined' && document.documentElement?.dataset?.look === 'studio';

/** One marked item: its head (or tab digit) centre and half-width, in the SVG's own units. */
export interface MarkSpot {
  mark: Exclude<NoteMark, undefined>;
  x: number;
  y: number;
  /** Half the head width (staff) or of the digit box (tab). */
  hw: number;
  /** ms off the click (− early, + late) and the timing window, for the tick's length. */
  dev?: number | null;
  win?: number;
  /** Staff: the y of the note really played (wrong pitch) — a red head there. */
  ghostY?: number;
  /** Staff: the played note's accidental (♯ ♭ ♮), drawn before its head when it sits on the written note's own line. */
  ghostAcc?: string;
  /** Tab: the digit to redraw on its chip. */
  text?: string;
}

/**
 * The layer of marks over an SVG (replaces an older layer of the same name). `layer`: 'mk-layer' for the review's
 * marks, 'mk-live' for the marks drawn while the take runs (slice 5) — a separate layer, so the engraved music is never
 * redrawn per note.
 */
export function drawMarks(svg: SVGSVGElement | null, spots: MarkSpot[], kind: 'staff' | 'tab', layer: 'mk-layer' | 'mk-live' | 'mk-prior' = 'mk-layer'): void {
  if (!svg) return;
  svg.querySelector(`g.${layer}`)?.remove();
  if (!spots.length) return;
  // Owner 2026-12-09: every note is marked against the click as heard, as the grade reads it — never against the take's
  // own average (a steady lag is an uncalibrated output delay: OutputLagLine offers calibration; nothing is hidden).
  const g = el('g', { 'data-marks': spots.length }, layer);
  // The last take (§4.1 "take overlay"): only its timing ticks, faded, under this take's marks.
  if (layer === 'mk-prior') {
    for (const s of spots) {
      if (s.mark !== 'early' && s.mark !== 'late') continue;
      const len = tickLen(s.dev ?? 0, s.win ?? 40);
      const edge = (kind === 'tab' ? Math.max(s.hw, 6.5) : s.hw) + 2;
      const x = s.mark === 'early' ? s.x - edge - len : s.x + edge;
      g.appendChild(el('rect', { x, y: s.y - 1.75, width: len, height: 3.5, rx: 1.2, 'data-mark': s.mark }, `mk-tick ${s.mark}`));
    }
    g.setAttribute('data-marks', String(g.childNodes.length));
    svg.insertBefore(g, svg.querySelector('g.mk-layer, g.mk-live'));
    return;
  }
  for (const s of spots) {
    const one = el('g', { 'data-mark': s.mark }, `mk ${s.mark}`);
    const rx = s.hw;
    const ry = kind === 'staff' ? s.hw * 0.74 : 6.2;
    if (kind === 'staff') {
      one.appendChild(el('ellipse', { cx: s.x, cy: s.y, rx, ry, transform: `rotate(-20 ${s.x} ${s.y})` }, 'mk-head'));
      // the note played instead: a red head at its own pitch, just after the written one (on the same line — an
      // enharmonic neighbour such as F♯ for F — with its accidental in front, a little further on)
      if (s.mark === 'wrong' && s.ghostY !== undefined) {
        // (the geometry: engine/notation/signPlace)
        const same = Math.abs(s.ghostY - s.y) <= 1;
        const { gx, accX } = ghostLayout(s.x, rx, same, !!s.ghostAcc);
        if (accX !== null && s.ghostAcc) {
          const t = el('text', { x: accX, y: s.ghostY + ry * 0.9, 'text-anchor': 'middle' }, 'mk-ghost-acc');
          t.textContent = s.ghostAcc;
          one.appendChild(t);
        }
        one.appendChild(el('ellipse', { cx: gx, cy: s.ghostY, rx: rx * 0.92, ry: ry * 0.92, transform: `rotate(-20 ${gx} ${s.ghostY})`, 'data-played': 1 }, 'mk-ghost mk-played'));
      }
    } else {
      const w = Math.max(rx * 2, 13);
      one.appendChild(el('rect', { x: s.x - w / 2, y: s.y - ry, width: w, height: ry * 2, rx: 3.5 }, 'mk-head'));
      if (s.text !== undefined) {
        const t = el('text', { x: s.x, y: s.y + 3.6, 'text-anchor': 'middle' }, 'mk-digit');
        t.textContent = s.text;
        one.appendChild(t);
      }
    }
    // tab: no pitch to place a head at — the ✕ beside the digit says "wrong"
    if (s.mark === 'wrong' && kind === 'tab') {
      const d = Math.min(rx, ry) * 0.9;
      const cx = kind === 'tab' ? s.x + Math.max(rx, 6.5) + 3 : s.x;
      const cy = kind === 'tab' ? s.y - ry : s.y;
      one.appendChild(el('path', { d: `M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}` }, 'mk-x'));
    }
    if (s.mark === 'early' || s.mark === 'late') {
      const len = tickLen(s.dev ?? 0, s.win ?? 40);
      const edge = (kind === 'tab' ? Math.max(rx, 6.5) : rx) + 2;
      const x = s.mark === 'early' ? s.x - edge - len : s.x + edge;
      one.appendChild(el('rect', { x, y: s.y - 1.75, width: len, height: 3.5, rx: 1.2 }, `mk-tick ${s.mark}`));
      // Studio look: a shape cue, so timing never rests on colour alone — a small triangle before (early) or after (late)
      // the head, pointing the way the note was off, just beyond the tick.
      if (studioShapes()) {
        const t = 4.2;
        const w = t * 1.4;
        const tx = s.mark === 'early' ? x - 2.5 : x + len + 2.5;
        const d = s.mark === 'early' ? `M${tx - w} ${s.y}l${w} ${-t}v${t * 2}z` : `M${tx + w} ${s.y}l${-w} ${-t}v${t * 2}z`;
        one.appendChild(el('path', { d, 'data-shape': s.mark }, `mk-shape ${s.mark}`));
      }
    }
    // B15: right on time within the window, but beyond the take's SD limit — a faint short tick on that side.
    const st = s.mark === 'ok' ? softTick(s.dev, s.win) : null;
    if (st) {
      const edge = (kind === 'tab' ? Math.max(rx, 6.5) : rx) + 2;
      one.appendChild(el('rect', { x: st === 'early' ? s.x - edge - 3 : s.x + edge, y: s.y - 1, width: 3, height: 2, rx: 0.8, 'data-soft-tick': st }, `mk-tick soft ${st}`));
    }
    // Studio look: a wrong note also gets a small ✕ below it (the shape cue under the head).
    if (s.mark === 'wrong' && studioShapes()) {
      const d = 3.6;
      const cx = s.x;
      const cy = s.y + ry + (kind === 'tab' ? 7 : 9);
      one.appendChild(el('path', { d: `M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}`, 'data-shape': 'wrong' }, 'mk-shape wrong'));
    }
    g.appendChild(one);
  }
  svg.appendChild(g);
}

/**
 * Played notes that are not in the score (§4.1 "extra note"): a small ink ✕ on a line above the staff (or the tab's top
 * string) at the time it was played, no head. `xs` in the SVG's units; `y` the row's centre. Its own layer.
 */
export function drawExtras(svg: SVGSVGElement | null, xs: number[], y: number | readonly number[]): void {
  if (!svg) return;
  svg.querySelector('g.mk-extra')?.remove();
  if (!xs.length) return;
  const g = el('g', { 'data-extras': xs.length }, 'mk-extra');
  const d = 3.4;
  // (one row for a line; the shared staff gives each ✕ its own system's row)
  xs.forEach((x, i) => {
    const yy = typeof y === 'number' ? y : (y[i] ?? 0);
    g.appendChild(el('path', { d: `M${x - d} ${yy - d}L${x + d} ${yy + d}M${x + d} ${yy - d}L${x - d} ${yy + d}`, 'data-extra': 1 }, 'mk-x mk-extra-x'));
  });
  svg.appendChild(g);
}

/** A note's timing for the ticks beside its head (the shared staff colours the head itself): mark, place, offset. */
export interface TickSpot {
  mark: Exclude<NoteMark, undefined>;
  x: number;
  y: number;
  hw: number;
  dev?: number | null;
  win?: number;
}

/**
 * The timing ticks alone (the shared staff, ScoreView, paints the heads in place): beside each early / late head a tick
 * as long as the note was off (tickLen); beside a right note between half the window and the window, the faint short
 * tick (softTick). `layer` 'mk-prior': the last take's early / late ticks, faded, under this take's. Its own layer.
 */
export function drawTicks(svg: SVGSVGElement | null, spots: readonly TickSpot[], layer: 'mk-ticks' | 'mk-live-ticks' | 'mk-prior' = 'mk-ticks'): void {
  if (!svg) return;
  svg.querySelector(`g.${layer}`)?.remove();
  const g = el('g', {}, layer);
  for (const s of spots) {
    const edge = s.hw + 2;
    if (s.mark === 'early' || s.mark === 'late') {
      const len = tickLen(s.dev ?? 0, s.win ?? 40);
      const x = s.mark === 'early' ? s.x - edge - len : s.x + edge;
      g.appendChild(el('rect', { x, y: s.y - 1.75, width: len, height: 3.5, rx: 1.2, 'data-tick': s.mark }, `mk-tick ${s.mark}`));
      continue;
    }
    const st = layer !== 'mk-prior' && s.mark === 'ok' ? softTick(s.dev, s.win) : null;
    if (st) g.appendChild(el('rect', { x: st === 'early' ? s.x - edge - 3 : s.x + edge, y: s.y - 1, width: 3, height: 2, rx: 0.8, 'data-soft-tick': st }, `mk-tick soft ${st}`));
  }
  g.setAttribute('data-ticks', String(g.childNodes.length));
  if (!g.childNodes.length) return;
  if (layer === 'mk-prior') svg.insertBefore(g, svg.firstChild);
  else svg.appendChild(g);
}

/**
 * SPEC-PLAYBACK-VISUAL §2.2: the heads (tab digits) sounding in a preview, filled in the hand's tone for exactly as long
 * as they sound — a layer of its own over the engraved music (never a redraw). `hand` R / L picks the tone; none = one tone.
 */
export function drawLit(svg: SVGSVGElement | null, spots: readonly { x: number; y: number; hw: number; text?: string; hand?: 'R' | 'L' }[], kind: 'staff' | 'tab'): void {
  if (!svg) return;
  svg.querySelector('g.pv-layer')?.remove();
  if (!spots.length) return;
  const g = el('g', { 'data-lit': spots.length }, 'pv-layer');
  for (const s of spots) {
    const cls = `pv-lit ${s.hand === 'L' ? 'pv-l' : s.hand === 'R' ? 'pv-r' : 'pv-one'}`;
    if (kind === 'staff') {
      g.appendChild(el('ellipse', { cx: s.x, cy: s.y, rx: s.hw * 1.02, ry: s.hw * 0.76, transform: `rotate(-20 ${s.x} ${s.y})` }, cls));
    } else {
      const w = Math.max(s.hw * 2, 13);
      const box = el('g', {}, cls);
      box.appendChild(el('rect', { x: s.x - w / 2, y: s.y - 6.5, width: w, height: 13, rx: 3.5 }));
      if (s.text !== undefined) {
        const t = el('text', { x: s.x, y: s.y + 3.6, 'text-anchor': 'middle' }, 'pv-digit');
        t.textContent = s.text;
        box.appendChild(t);
      }
      g.appendChild(box);
    }
  }
  svg.appendChild(g);
}

/**
 * The count-in cue (§4.1 now-cue): the first note head pulses once (scale 1.15, no glow) while the count runs; with
 * reduced motion a static ink outline instead. Its own layer over the engraved music.
 */
export function drawCue(svg: SVGSVGElement | null, spot: { x: number; y: number; hw: number; text?: string } | null, kind: 'staff' | 'tab'): void {
  if (!svg) return;
  svg.querySelector('g.mk-cue')?.remove();
  if (!spot) return;
  const g = el('g', { 'data-cue': 1 }, 'mk-cue');
  const rx = spot.hw;
  const ry = kind === 'staff' ? spot.hw * 0.74 : 6.2;
  const rot = el('g', kind === 'staff' ? { transform: `rotate(-20 ${spot.x} ${spot.y})` } : {});
  if (kind === 'staff') {
    rot.appendChild(el('ellipse', { cx: spot.x, cy: spot.y, rx: rx * 1.7, ry: ry * 1.7 }, 'cue-ring'));
    rot.appendChild(el('ellipse', { cx: spot.x, cy: spot.y, rx, ry }, 'cue-head'));
  } else {
    const w = Math.max(rx * 2, 13);
    rot.appendChild(el('rect', { x: spot.x - w / 2 - 3, y: spot.y - ry - 3, width: w + 6, height: ry * 2 + 6, rx: 5 }, 'cue-ring'));
    const box = el('g', {}, 'cue-head');
    box.appendChild(el('rect', { x: spot.x - w / 2, y: spot.y - ry, width: w, height: ry * 2, rx: 3.5 }));
    if (spot.text !== undefined) {
      const t = el('text', { x: spot.x, y: spot.y + 3.6, 'text-anchor': 'middle' }, 'cue-digit');
      t.textContent = spot.text;
      box.appendChild(t);
    }
    rot.appendChild(box);
  }
  g.appendChild(rot);
  svg.appendChild(g);
}

/**
 * MEASUREMENT-AUDIT: touch marks after a take — small ink shapes that never cover the head: a stub after the head (a
 * long note cut short), a long line (rang into the rest), a wavy line before a chord (rolled), a dot over a chord
 * (filled: the top sang; hollow: flat), a hollow ring under the head (a soft note), an accent wedge over it (a bump
 * after a crossing), a caret over it (a jump / an early peak in a shape), a small zigzag under it (a blurred pedal change).
 */
/** One touch mark's shape by a head at (x, y), half-width r — drawn on the staff (drawTouch) and in its legend (the same
 *  shape: every set of marks has a legend). */
export function touchShape(mark: import('../engine/drills/types').TouchMark, x: number, y: number, r: number): { tag: 'path' | 'circle'; attrs: Record<string, string | number>; cls: string } | null {
  switch (mark) {
    case 'short':
      return { tag: 'path', attrs: { d: `M${x + r + 2} ${y}h5` }, cls: 'tm' };
    case 'long':
      return { tag: 'path', attrs: { d: `M${x + r + 2} ${y}h14m0 -3v6` }, cls: 'tm' };
    case 'roll':
      return { tag: 'path', attrs: { d: `M${x - r - 5} ${y - 9}q3 3 0 6q-3 3 0 6q3 3 0 6` }, cls: 'tm' };
    case 'voiced':
    case 'flat':
      return { tag: 'circle', attrs: { cx: x, cy: y - 14, r: 2.4 }, cls: mark === 'voiced' ? 'tm dot' : 'tm hollow' };
    case 'soft':
      return { tag: 'circle', attrs: { cx: x, cy: y + 10, r: 2.2 }, cls: 'tm hollow' };
    case 'thumb':
      return { tag: 'path', attrs: { d: `M${x - 4} ${y - 16}l8 2.5l-8 2.5` }, cls: 'tm' };
    case 'jump':
    case 'peak':
      return { tag: 'path', attrs: { d: `M${x - 4} ${y - 11}l4 -4l4 4` }, cls: 'tm' };
    case 'blur':
      return { tag: 'path', attrs: { d: `M${x - 6} ${y + 12}l3 -3l3 3l3 -3l3 3` }, cls: 'tm' };
    // second round: an accent where none is written (a small > above), a hesitation before the note (a break), a late landing after a leap (an arrow after)
    case 'extra':
      return { tag: 'path', attrs: { d: `M${x - 4} ${y - 18}l8 2.5l-8 2.5` }, cls: 'tm hollow' };
    case 'gap':
      return { tag: 'path', attrs: { d: `M${x - r - 6} ${y - 6}v12` }, cls: 'tm' };
    case 'land':
      return { tag: 'path', attrs: { d: `M${x + r + 2} ${y + 8}h7m-3 -3l3 3l-3 3` }, cls: 'tm' };
  }
  return null;
}

export function drawTouch(svg: SVGSVGElement | null, spots: { x: number; y: number; hw: number; mark: import('../engine/drills/types').TouchMark }[]): void {
  if (!svg) return;
  svg.querySelector('g.mk-touch')?.remove();
  if (!spots.length) return;
  const g = el('g', { 'data-touch-marks': spots.length }, 'mk-touch');
  for (const s of spots) {
    const one = el('g', { 'data-touch-mark': s.mark });
    const sh = touchShape(s.mark, s.x, s.y, s.hw);
    if (sh) one.appendChild(el(sh.tag, sh.attrs, sh.cls));
    g.appendChild(one);
  }
  svg.appendChild(g);
}
