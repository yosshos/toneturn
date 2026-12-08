// Shared chart axis helpers (owner 2026-12-06: readable, professional axes): round y ticks, and the chart's real width so
// SVG text draws at its true size.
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
