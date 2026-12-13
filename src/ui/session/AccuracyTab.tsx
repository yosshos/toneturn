// SPEC-SESSION-FRAME §2.2: accuracy take by take, kept as the frame's second tab (it plateaus by nature: never the first
// view) — the same plot size as the progress chart, the clean mark (95 %) dashed, filled dots = clean takes. `TakeLine`
// (the small inline line, moved here from the old piece summary) stays for the drills' end-of-session block until the
// drills adapter replaces it (SPEC-SESSION-FRAME chunk 3). Props only.
import { useRef } from 'react';
import type { SparkPoint } from '../../engine/sessionSummary';
import type { Lang } from '../../engine/sessionFrame/model';
import { chartHeight, useWidth } from './ProgressChart';

type Spark = { kind: 'acc' | 'tempo'; pts: SparkPoint[] };
const pct = (v: number) => `${Math.round(v * 100)}%`;
const TITLE = { acc: { en: 'Accuracy, take by take', he: 'דיוק, טייק אחר טייק' }, tempo: { en: 'Tempo, take by take', he: 'טמפו, טייק אחר טייק' } } as const;
export const accTitle = (kind: Spark['kind'], lang: Lang) => TITLE[kind][lang];

/** The Accuracy tab's plot (the mockup's accChart): 80 % / 95 % rules, takes labelled first, middle and last. */
export function AccuracyChart({ spark, lang }: { spark: Spark; lang: Lang }) {
  const box = useRef<HTMLDivElement>(null);
  const w = useWidth(box);
  const h = chartHeight(w);
  const pl = 44;
  const pr = 12;
  const pt = 8;
  const pb = 30;
  const acc = spark.kind === 'acc';
  const vs = spark.pts.map((p) => p.v);
  const lo = acc ? Math.min(0.8, Math.floor((Math.min(...vs) - 0.02) * 20) / 20) : Math.min(...vs) - 2;
  const hi = acc ? 1 : Math.max(...vs) + 2;
  const xs = (i: number) => pl + 6 + (i * (w - pl - pr - 12)) / Math.max(1, vs.length - 1);
  const ys = (v: number) => pt + (1 - (v - lo) / Math.max(1e-9, hi - lo)) * (h - pt - pb);
  const fmt = (v: number) => (acc ? pct(v) : `♩${Math.round(v)}`);
  const lab = [0, Math.floor((vs.length - 1) / 2), vs.length - 1].filter((x, i, a) => a.indexOf(x) === i);
  return (
    <div ref={box} className="sf-plot">
      <svg className="sf-chart" viewBox={`0 0 ${w} ${h}`} width={w} height={h} direction="ltr" role="img" aria-label={`${accTitle(spark.kind, lang)}: ${fmt(vs[0])} → ${fmt(vs[vs.length - 1])}`} data-sum-spark={spark.kind}>
        <line className="grid" x1={pl} x2={w - pr} y1={ys(lo)} y2={ys(lo)} />
        <text className="tick" x={pl - 5} y={ys(lo) + 3.5} textAnchor="end">
          {fmt(lo)}
        </text>
        {acc && (
          <>
            <line className="tgt" x1={pl} x2={w - pr} y1={ys(0.95)} y2={ys(0.95)} />
            <text className="tick" x={pl - 5} y={ys(0.95) + 3.5} textAnchor="end">
              95%
            </text>
          </>
        )}
        <polyline className="ln" style={{ strokeWidth: 1.5 }} points={vs.map((v, i) => `${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(' ')} />
        {spark.pts.map((p, i) => (
          <circle key={i} className={`acc-pt${p.clean ? ' on' : ''}`} cx={xs(i)} cy={ys(p.v)} r={3} />
        ))}
        {lab.map((i) => (
          <text key={i} className="tick" x={xs(i)} y={h - pb + 13} textAnchor="middle">
            {lang === 'he' ? 'טייק' : 'take'} {i + 1}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** One thin line through the takes, dots filled when clean; accuracy carries the clean mark (95 %) as a dashed rule.
 *  The drills' end-of-session summary (DrillSummary.tsx, S-151) until chunk 3. */
export function TakeLine({ spark, lang }: { spark: Spark; lang: Lang }) {
  const w = 300;
  const h = 54;
  const pad = { l: 30, r: 8, t: 6, b: 6 };
  const acc = spark.kind === 'acc';
  const vs = spark.pts.map((p) => p.v);
  const lo = acc ? Math.max(0, Math.min(0.9, ...vs) - 0.02) : Math.min(...vs) - 2;
  const hi = acc ? 1 : Math.max(...vs) + 2;
  const x = (i: number) => pad.l + (i / Math.max(1, vs.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / Math.max(1e-9, hi - lo)) * (h - pad.t - pad.b);
  const fmt = (v: number) => (acc ? pct(v) : `♩${Math.round(v)}`);
  const title = accTitle(spark.kind, lang);
  const label = `${title}: ${fmt(vs[0])} → ${fmt(vs[vs.length - 1])}`;
  return (
    <figure className="pc-sum-line" data-sum-spark={spark.kind} dir="ltr">
      <figcaption dir="auto">{title}</figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        {acc && (
          <g className="pc-sum-clean">
            <line x1={pad.l} x2={w - pad.r} y1={y(0.95)} y2={y(0.95)} />
            <text x={pad.l - 4} y={y(0.95) + 3} textAnchor="end">
              95%
            </text>
          </g>
        )}
        <text className="pc-sum-tick" x={pad.l - 4} y={h - pad.b} textAnchor="end">
          {fmt(lo + (acc ? 0.02 : 2))}
        </text>
        <polyline points={vs.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} fill="none" className="pc-sum-path" />
        {spark.pts.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.v)} r={2.6} className={p.clean ? 'pc-sum-dot on' : 'pc-sum-dot'} />
        ))}
      </svg>
    </figure>
  );
}
