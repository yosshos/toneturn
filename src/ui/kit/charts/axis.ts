// The chart kit's axes (SPEC-DESIGN-PASS §4.8; the owner's WIP of 2026-12-06, moved here unchanged from ui/chartAxis.ts):
// round y ticks, the chart's real width so SVG text draws at its true size, and the date labels along the bottom.
import { useEffect, useState } from 'react';

/** Owner 2026-12-06: readable chart axes. Nice round y ticks (1, 2, 2.5, 5 × 10^n), about `n` of them. */
export function niceTicks(min: number, max: number, n = 4): number[] {
  const span = max - min || 1;
  const raw = span / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((st) => st >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}
/** The chart's real width in CSS px, so the SVG draws text at its true size (a 300-unit box stretched to 800 px made
 *  10 px ticks 27 px tall: the owner's "not professional" axis, 2026-12-06). */
export function useWidth(ref: { current: Element | null }, fallback = 300): number {
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((es) => {
      const cw = Math.round(es[0].contentRect.width);
      if (cw > 0) setW(cw);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/** Which x positions get a date label: about one per `every` px (70 by default), the first and the last always; the
 *  last but one is dropped when it would crowd the last. The first label is start-anchored and the last end-anchored
 *  (`anchorOf`), so neither is clipped at the frame. */
export function dateTickIdx(n: number, plotW: number, every = 70): number[] {
  if (n <= 0) return [];
  if (n === 1) return [0];
  const room = Math.max(2, Math.floor(plotW / every));
  const step = Math.max(1, Math.ceil((n - 1) / (room - 1)));
  const idx: number[] = [];
  for (let i = 0; i < n - 1; i += step) idx.push(i);
  if (n - 1 - idx[idx.length - 1] < step * 0.6 && idx.length > 1) idx.pop();
  idx.push(n - 1);
  return idx;
}
/** The text anchor of the k-th of m date labels: the first starts at its tick, the last ends at it. */
export const anchorOf = (k: number, m: number): 'start' | 'middle' | 'end' => (m === 1 ? 'middle' : k === 0 ? 'start' : k === m - 1 ? 'end' : 'middle');
/** y ticks for a plot height: 4 under 160 px, 5 above (§4.8); the scale ends on the top tick. */
export function yTicks(min: number, max: number, plotH: number): number[] {
  const t = niceTicks(min, max, plotH >= 160 ? 5 : 4);
  if (t.length && t[t.length - 1] < max - 1e-9) t.push(Math.round((t[t.length - 1] + (t[1] - t[0] || 1)) * 1e6) / 1e6);
  return t;
}
