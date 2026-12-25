// SPEC-SESSION-FRAME §2 / §4.3: the one progress chart — readiness per session on a fixed 0–100 % axis, the dashed
// 100 % target, session numbers with one "Session" caption, sparse dates (first and last), ENTRY's dashed slot for today
// and EXIT's point in it. LTR in both languages (time runs left to right, like the map). Props only.
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { dayLabel, sessionTicks, type Frame, type Lang } from '../../engine/sessionFrame/model';

const localDay = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** The width of a box, kept current (the chart draws in real pixels: the mockup's sizes, never a scaled picture). */
/** The words in the middle of an empty chart. */
const MID_TICK = { fontSize: 11.5 };
export function useWidth(ref: RefObject<HTMLElement | null>, fallback = 340): number {
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setW(Math.max(160, Math.round(el.getBoundingClientRect().width)));
    set();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [ref]);
  return w;
}

const PL = 44;
const PR = 12;
const PT = 8;
const PB = 30;
/** §4.3: 140 px at 390, 86 at 320; `tall` (a grid map of more than 6 rows, By key's ladder) the compact 86 at every width,
 *  so the frame keeps to one screen at 390 × 844 (owner Q6 2026-12-14). */
export const chartHeight = (w: number, tall = false) => (w > 300 && !tall ? 140 : 86);

export function ProgressChart({ frame, lang, stale }: { frame: Frame; lang: Lang; stale?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const w = useWidth(box);
  const h = chartHeight(w, frame.layout.kind === 'grid' && frame.layout.rows.length > 6);
  const he = lang === 'he';
  const pts = frame.sessions;
  const entry = frame.mode === 'entry';
  const ys = (v: number) => PT + (1 - v) * (h - PT - PB);
  const axis = he ? 'סשן' : 'Session';
  const todayW = he ? 'היום' : 'today';
  if (!pts.length) {
    // §8 first session, ENTRY: the empty plot with the target and today's slot — never a 0 %
    const x = PL + (w - PL - PR) / 2;
    return (
      <div ref={box} className="sf-plot">
        <svg className="sf-chart" viewBox={`0 0 ${w} ${h}`} width={w} height={h} direction="ltr" role="img" aria-label={he ? 'הקו שלך מתחיל היום' : 'Your line starts today'} data-sf-chart="empty">
          <line className="grid" x1={PL} x2={w - PR} y1={ys(0)} y2={ys(0)} />
          <line className="tgt" x1={PL} x2={w - PR} y1={ys(1)} y2={ys(1)} />
          <text className="tick" x={PL - 5} y={ys(1) + 3.5} textAnchor="end">
            100%
          </text>
          <circle className="slot" cx={x} cy={ys(0)} r={5} data-sf-slot="1" />
          <text className="tick now" x={x} y={h - PB + 13} textAnchor="middle">
            {frame.session}
          </text>
          <text className="tick cap" x={PL - 5} y={h - PB + 13} textAnchor="end">
            {axis}
          </text>
          <text className="tick" x={x} y={h - PB + 25} textAnchor="middle">
            {todayW}
          </text>
          <text className="tick" x={x} y={ys(0.5) + 4} textAnchor="middle" style={MID_TICK}>
            {he ? 'הקו שלך מתחיל היום' : 'Your line starts today'}
          </text>
        </svg>
      </div>
    );
  }
  const n = entry ? pts.length + 1 : pts.length;
  const xs = (i: number) => (n <= 1 ? PL + (w - PL - PR) / 2 : PL + 6 + (i * (w - PL - PR - 12)) / (n - 1));
  const ticks = sessionTicks(n);
  const nowDay = localDay(new Date().toISOString());
  const dateOf = (i: number): string => {
    if (i >= pts.length) return todayW;
    const d = localDay(pts[i].at);
    if (i === n - 1 && !stale && d === nowDay) return todayW;
    return dayLabel(d, lang);
  };
  const numOf = (i: number) => (i < pts.length ? pts[i].i : frame.session);
  const last = pts[pts.length - 1];
  // practised, no clean tempo yet (free time comes first): what the line waits for, never a 0 %
  const riseLine = he ? 'הקו עולה מהטמפו הנקי הראשון' : 'The line rises with your first clean tempo';
  const none = pts.every((p) => p.ready === 0);
  const label = none ? `${riseLine}, ${pts.length} ${he ? 'סשנים' : pts.length === 1 ? 'session' : 'sessions'}` : `${he ? 'מוכנות לפי סשן' : 'Readiness per session'}: ${pct(pts[0].ready)} → ${pct(last.ready)}, ${pts.length} ${he ? 'סשנים' : pts.length === 1 ? 'session' : 'sessions'}`;
  return (
    <div ref={box} className="sf-plot">
      <svg className="sf-chart" viewBox={`0 0 ${w} ${h}`} width={w} height={h} direction="ltr" role="img" aria-label={label} data-sf-chart={frame.mode}>
        <line className="grid" x1={PL} x2={w - PR} y1={ys(0)} y2={ys(0)} />
        <line className="grid" x1={PL} x2={w - PR} y1={ys(0.5)} y2={ys(0.5)} />
        <text className="tick" x={PL - 5} y={ys(0.5) + 3.5} textAnchor="end">
          50%
        </text>
        <line className="tgt" x1={PL} x2={w - PR} y1={ys(1)} y2={ys(1)} />
        <text className="tick" x={PL - 5} y={ys(1) + 3.5} textAnchor="end">
          100%
        </text>
        {ticks.map((t) => (
          <g key={t.i}>
            <text className={`tick${t.i === n - 1 ? ' now' : ''}`} x={xs(t.i)} y={h - PB + 13} textAnchor="middle">
              {numOf(t.i)}
            </text>
            {t.date && (
              <text className="tick" x={xs(t.i)} y={h - PB + 25} textAnchor="middle">
                {dateOf(t.i)}
              </text>
            )}
          </g>
        ))}
        <text className="tick cap" x={PL - 5} y={h - PB + 13} textAnchor="end">
          {axis}
        </text>
        {none && (
          <text className="tick" x={PL + (w - PL - PR) / 2} y={ys(0.5) - 8} textAnchor="middle" style={MID_TICK} data-sf-chart-wait="1">
            {riseLine}
          </text>
        )}
        {pts.length > 1 && <polyline className="ln" points={pts.map((p, i) => `${xs(i).toFixed(1)},${ys(p.ready).toFixed(1)}`).join(' ')} />}
        {entry && <line className="slot" x1={xs(pts.length - 1)} y1={ys(last.ready)} x2={xs(n - 1)} y2={ys(last.ready)} strokeDasharray="2 3" />}
        {pts.map((p, i) => {
          const today = !entry && i === pts.length - 1;
          return (
            <circle key={i} className={`pt${today ? ' today' : ''}`} cx={xs(i)} cy={ys(p.ready)} r={today ? 5 : 4} data-sf-pt={i}>
              <title>{[`${he ? 'סשן' : 'Session'} ${p.i}`, dayLabel(localDay(p.at), lang), p.ready > 0 ? pct(p.ready) : null, p.minutes > 0 ? (he ? `${p.minutes} דק׳` : `${p.minutes} min`) : null].filter(Boolean).join(' · ')}</title>
            </circle>
          );
        })}
        {entry && <circle className="slot" cx={xs(n - 1)} cy={ys(last.ready)} r={5} data-sf-slot="1" />}
      </svg>
    </div>
  );
}
