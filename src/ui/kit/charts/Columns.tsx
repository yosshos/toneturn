// Columns over days or weeks (SPEC-DESIGN-PASS §4.8): the owner's WIP `DayColumns` (2026-12-06, PracticeDiary.tsx),
// moved here and fed by data instead of the ledger. Real width; round minute ticks with faint gridlines; stacked layers
// (the first at the foot); columns at most 22 px wide (34 for weeks), a 3 px top radius; a 2 px stub on an empty day,
// never a gap; a dashed goal line; a date label about every 70 px with a 4 px tick, the first and last always, anchored
// so neither is clipped. An LTR island in both languages.

import { useRef, useState } from 'react';
import { anchorOf, dateTickIdx, niceTicks, useWidth } from './axis';

export interface ColumnPart {
  /** The series id (legend key). */
  k: string;
  v: number;
  color: string;
}
export interface Column {
  /** The day (YYYY-MM-DD) or the week's Monday. */
  key: string;
  /** The axis label. */
  label: string;
  /** The tooltip / aria text ("Mon 1 Dec · 46 min"). */
  tip: string;
  parts: ColumnPart[];
}

export function Columns({ cols, goal, height = 160, weeks = false, ariaLabel, dataKey = 'data-col' }: { cols: Column[]; /** The daily goal: a dashed line. */ goal?: number; height?: number; /** Week columns: up to 34 px wide. */ weeks?: boolean; ariaLabel: string; /** The data attribute each column carries (tests). */ dataKey?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const W = useWidth(box);
  const [hover, setHover] = useState<number | null>(null);
  const tot = cols.map((c) => c.parts.reduce((a, p) => a + Math.max(0, p.v), 0));
  const maxV = Math.max(...tot, goal ?? 0, 1);
  const ticks = niceTicks(0, maxV, height >= 160 ? 5 : 4);
  if (ticks[ticks.length - 1] < maxV) ticks.push(Math.round((ticks[ticks.length - 1] + (ticks[1] - ticks[0] || 1)) * 1e6) / 1e6);
  const top = ticks[ticks.length - 1] || maxV;
  const H = height;
  const pad = { l: 32, r: 6, t: 8, b: 24 };
  const plotW = Math.max(60, W - pad.l - pad.r);
  const cw = plotW / Math.max(1, cols.length);
  const bw = Math.max(3, Math.min(weeks ? 34 : 22, cw * 0.62));
  const yOf = (v: number) => pad.t + (1 - v / top) * (H - pad.t - pad.b);
  const xMid = (i: number) => pad.l + i * cw + cw / 2;
  const idx = dateTickIdx(cols.length, plotW);
  const y0 = yOf(0);
  return (
    <div ref={box} className="kc-plot kc-cols" dir="ltr" onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ height: H }} role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={yOf(t)} y2={yOf(t)} className={t === 0 ? 'kc-axis' : 'kc-grid'} />
            <text x={pad.l - 6} y={yOf(t) + 3.5} textAnchor="end" className="kc-tick">{t}</text>
          </g>
        ))}
        {cols.map((c, i) => {
          const x = xMid(i) - bw / 2;
          let acc = 0;
          const rx = Math.min(3, bw / 3);
          const shown = c.parts.filter((p) => p.v > 0);
          return (
            <g key={c.key} {...{ [dataKey]: c.key }} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
              <title>{c.tip}</title>
              <rect x={pad.l + i * cw} y={pad.t} width={cw} height={H - pad.t - pad.b} fill="transparent" />
              {shown.length === 0 && <rect x={x} y={y0 - 2} width={bw} height={2} rx={1} className="kc-stub" />}
              {shown.map((p, k) => {
                const hgt = y0 - yOf(p.v);
                const yTop = yOf(acc + p.v);
                acc += p.v;
                // a 1 px card-coloured gap between layers; only the top layer is rounded
                return <rect key={p.k} x={x} y={yTop} width={bw} height={Math.max(1, hgt - (k < shown.length - 1 ? 1 : 0))} rx={k === shown.length - 1 ? rx : 0} fill={p.color} data-part={p.k} />;
              })}
            </g>
          );
        })}
        {goal !== undefined && goal > 0 && <line x1={pad.l} x2={W - pad.r} y1={yOf(goal)} y2={yOf(goal)} className="kc-target" data-goal-line={goal} />}
        {idx.map((i, k) => (
          <g key={`l${i}`}>
            <line x1={xMid(i)} x2={xMid(i)} y1={y0} y2={y0 + 4} className="kc-axis" />
            <text x={k === 0 && idx.length > 1 ? xMid(i) - bw / 2 : k === idx.length - 1 && idx.length > 1 ? xMid(i) + bw / 2 : xMid(i)} y={H - 6} textAnchor={anchorOf(k, idx.length)} className="kc-tick">
              {cols[i].label}
            </text>
          </g>
        ))}
      </svg>
      {hover !== null && cols[hover] && (
        <div className="tg-tip kc-tip" style={{ left: `${(xMid(hover) / W) * 100}%`, top: `${(yOf(tot[hover]) / H) * 100}%` }} role="status">
          <small>{cols[hover].tip}</small>
        </div>
      )}
    </div>
  );
}
