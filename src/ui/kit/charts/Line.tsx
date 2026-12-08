// A line over days (SPEC-DESIGN-PASS §4.8): the owner's WIP `SmallLine` (2026-12-06, ProgressOverTime.tsx), moved here.
// Real width; height 120–200 from the width; round y ticks with faint gridlines; a date label about every 70 px with a
// 4 px tick, the first start-anchored and the last end-anchored (never clipped); a 2 px line with a 3.5 px end dot; a
// dashed target; a crosshair tooltip ("Mon 1 Dec · 46"). An LTR island in both languages.

import { useRef, useState } from 'react';
import { anchorOf, dateTickIdx, niceTicks, useWidth } from './axis';
import { chartDay, tipDay, type Lang } from './format';

export interface LinePoint {
  day: string;
  v: number;
}

export function Line({ pts, color, name, lang, fmt = (v) => String(Math.round(v)), target, lo, hi, refPts }: { pts: LinePoint[]; color: string; name: string; lang: Lang; fmt?: (v: number) => string; target?: number; lo?: number; hi?: number; /** SPEC-PROGRESS-CHARTS §8.1: the class median, a grey line on the same scale (no names). */ refPts?: LinePoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const cw = useWidth(box);
  if (pts.length < 2) return <p className="pt-empty kc-empty">{lang === 'he' ? 'הגרף יתמלא אחרי כמה ימי אימון.' : 'The chart fills in after a few days of practice.'}</p>;
  // 2026-11-29: a line flat at zero says nothing (the owner's "Closed, by area" was an empty line at 0)
  if (pts.every((p) => p.v === 0)) return <p className="pt-empty kc-empty">{lang === 'he' ? 'עוד אין שינוי למדוד' : 'No change to show yet'}</p>;
  // the box is the real width (text at its true size); height grows gently with width, within 120–200 px
  const w = cw, h = Math.round(Math.min(200, Math.max(120, cw * 0.32))), pad = { l: 36, r: 12, t: 10, b: 24 };
  const days = new Map(pts.map((p, i) => [p.day, i]));
  const refLine = (refPts ?? []).filter((p) => days.has(p.day));
  const vs = pts.map((p) => p.v).concat(target !== undefined ? [target] : [], refLine.map((p) => p.v));
  const min0 = lo ?? Math.min(...vs), max0 = hi ?? Math.max(...vs, min0 + 1e-6);
  // round y ticks and gridlines; the scale spans the outer ticks so the top tick sits on the frame
  const ticks = niceTicks(min0, max0, h >= 160 ? 5 : 4);
  const min = Math.min(min0, ticks[0]), max = Math.max(max0, ticks[ticks.length - 1]);
  const x = (i: number) => pad.l + (i / (pts.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => h - pad.b - ((v - min) / (max - min || 1)) * (h - pad.t - pad.b);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const pick = (cx: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const vx = ((cx - r.left) / r.width) * w;
    let b = 0;
    pts.forEach((_, i) => Math.abs(x(i) - vx) < Math.abs(x(b) - vx) && (b = i));
    setHover(b);
  };
  const hp = hover !== null ? pts[hover] : null;
  const idx = dateTickIdx(pts.length, w - pad.l - pad.r);
  return (
    <div className="pt-chart kc-plot" dir="ltr" ref={box}>
      <svg ref={ref} viewBox={`0 0 ${w} ${h}`} style={{ height: h }} role="img" aria-label={`${name}: ${fmt(pts[0].v)} → ${fmt(pts[pts.length - 1].v)}`} onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} className="kc-grid" />
            <text x={pad.l - 6} y={y(t) + 3.5} className="kc-tick" textAnchor="end">{fmt(t)}</text>
          </g>
        ))}
        <line x1={pad.l} x2={w - pad.r} y1={h - pad.b} y2={h - pad.b} className="kc-axis" />
        {target !== undefined && <line x1={pad.l} x2={w - pad.r} y1={y(target)} y2={y(target)} className="kc-target" />}
        {/* dates along the bottom: about one per 70 px, the first and the last always */}
        {idx.map((i, k) => (
          <g key={i} data-date-tick={pts[i].day}>
            <line x1={x(i)} x2={x(i)} y1={h - pad.b} y2={h - pad.b + 4} className="kc-axis" />
            <text x={x(i)} y={h - 6} className="kc-tick" textAnchor={anchorOf(k, idx.length)}>
              {chartDay(pts[i].day, lang)}
            </text>
          </g>
        ))}
        {refLine.length > 1 && <path d={refLine.map((p, i) => `${i ? 'L' : 'M'}${x(days.get(p.day)!).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ')} fill="none" className="pt-median" strokeWidth={2} strokeLinejoin="round" data-median-line="1" />}
        <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={h - pad.b} className="tg-cross" />}
        <circle cx={x(hover ?? pts.length - 1)} cy={y((hp ?? pts[pts.length - 1]).v)} r={3.5} fill={color} stroke="var(--card)" strokeWidth={1.5} />
      </svg>
      {hp && hover !== null && (
        <div className="tg-tip" style={{ left: `${(x(hover) / w) * 100}%`, top: `${(y(hp.v) / h) * 100}%` }} role="status">
          <b>{fmt(hp.v)}</b>
          <small>{tipDay(hp.day, lang)}</small>
        </div>
      )}
    </div>
  );
}
