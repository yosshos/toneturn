// The session graph's "This session" view (owner 2026-12-20, docs/mockups/session-graph.html): up to three narrow strips
// on one take axis inside the frame's chart card — bars opened (a step line, pieces only), tempo (♩; the axis spans the
// session's own tempos, never from 0; untimed takes as hollow rings on its floor) and the result per take (clean = circle,
// almost = diamond, not yet = cross), with the legend under them. "Across days" is the frame's ProgressChart; the switch
// lives in SessionFrame. LTR in both languages (takes run left to right, like the days chart). Props only.
import { useRef, type ReactNode } from 'react';
import { graphStrips, sessionTicks, type FrameTakes, type Lang, type TakeRes } from '../../engine/sessionFrame/model';
import { useWidth } from './ProgressChart';

const PL = 44;
const PR = 12;

const W = {
  byTake: { en: 'This session, take by take', he: 'הסשן הזה, טייק אחר טייק' },
  byQ: { en: 'This session, question by question', he: 'הסשן הזה, שאלה אחר שאלה' },
  bars: { en: 'Bars opened', he: 'תיבות פתוחות' },
  tempo: { en: 'Tempo', he: 'טמפו' },
  result: { en: 'Result', he: 'תוצאה' },
  take: { en: 'Take', he: 'טייק' },
  q: { en: 'Question', he: 'שאלה' },
  clean: { en: 'Clean', he: 'נקי' },
  almost: { en: 'Almost', he: 'כמעט' },
  miss: { en: 'Not yet', he: 'עוד לא' },
  right: { en: 'Right', he: 'נכון' },
  second: { en: 'Second try', he: 'בניסיון שני' },
  untimed: { en: 'Untimed', he: 'בלי קצב' },
} as const;

/** The card's title for the session view. */
export const graphTitle = (t: FrameTakes, lang: Lang): string => (t.axis === 'question' ? W.byQ : W.byTake)[lang];

/** The words of the three results: a lesson's questions read right / second try / not yet. */
export function resultWords(t: FrameTakes, lang: Lang): Record<TakeRes, string> {
  return t.axis === 'question' ? { clean: W.right[lang], almost: W.second[lang], miss: W.miss[lang] } : { clean: W.clean[lang], almost: W.almost[lang], miss: W.miss[lang] };
}

const xsOf = (w: number, n: number) => (i: number) => (n <= 1 ? PL + (w - PL - PR) / 2 : PL + 6 + (i * (w - PL - PR - 12)) / (n - 1));
const f1 = (v: number) => v.toFixed(1);
const iso = (x: ReactNode) => <bdi dir="ltr">{x}</bdi>;

/** One result mark at (x, y), radius r: circle / diamond / cross (never colour alone). */
export function Mark({ res, x, y, r = 4.6 }: { res: TakeRes; x: number; y: number; r?: number }) {
  if (res === 'clean') return <circle className="m-clean" cx={f1(x)} cy={f1(y)} r={f1(r)} />;
  if (res === 'almost') return <rect className="m-almost" x={f1(x - r * 0.85)} y={f1(y - r * 0.85)} width={f1(r * 1.7)} height={f1(r * 1.7)} transform={`rotate(45 ${f1(x)} ${f1(y)})`} />;
  const d = r * 0.72;
  return <path className="m-miss" d={`M${f1(x - d)},${f1(y - d)} L${f1(x + d)},${f1(y + d)} M${f1(x + d)},${f1(y - d)} L${f1(x - d)},${f1(y + d)}`} />;
}

function Caption({ label, value, k }: { label: string; value: ReactNode; k: string }) {
  return (
    <div className="sg-cap" data-sg-cap={k}>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function BarsStrip({ v, w }: { v: number[]; w: number }) {
  const h = 32;
  const t = 3;
  const bt = h - 3;
  const n = v.length;
  const xs = xsOf(w, n);
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const ys = (y: number) => bt - ((y - lo) / Math.max(1, hi - lo)) * (bt - t);
  let p = '';
  v.forEach((y, i) => {
    const x0 = i === 0 ? xs(0) - 6 : (xs(i - 1) + xs(i)) / 2;
    const x1 = i === n - 1 ? xs(i) + 6 : (xs(i) + xs(i + 1)) / 2;
    p += `${p ? 'L' : 'M'}${f1(x0)},${f1(ys(y))} L${f1(x1)},${f1(ys(y))} `;
  });
  const area = `${p}L${f1(xs(n - 1) + 6)},${h} L${f1(xs(0) - 6)},${h} Z`;
  return (
    <svg className="sf-chart sg-strip" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={`bars opened ${lo} to ${hi}`} data-sg-strip="bars">
      <line className="grid" x1={PL} x2={w - PR} y1={h} y2={h} />
      <path className="area" d={area} />
      <path className="ln" d={p} />
      <text className="tick" x={PL - 5} y={ys(hi) + 3.5} textAnchor="end">
        {hi}
      </text>
      {hi !== lo && (
        <text className="tick" x={PL - 5} y={ys(lo) + 3.5} textAnchor="end">
          {lo}
        </text>
      )}
    </svg>
  );
}

function TempoStrip({ v, w }: { v: number[]; w: number }) {
  const h = 40;
  const t = 4;
  const bt = h - 6;
  const n = v.length;
  const xs = xsOf(w, n);
  const timed = v.filter((x) => x > 0);
  const lo = Math.min(...timed);
  const hi = Math.max(...timed);
  const ys = (y: number) => bt - ((y - lo) / Math.max(1, hi - lo)) * (bt - t);
  // the line joins timed takes next to each other; an untimed take breaks it
  const segs: string[] = [];
  let cur: string[] = [];
  v.forEach((y, i) => {
    if (y > 0) cur.push(`${f1(xs(i))},${f1(ys(y))}`);
    else {
      if (cur.length > 1) segs.push(cur.join(' '));
      cur = [];
    }
  });
  if (cur.length > 1) segs.push(cur.join(' '));
  return (
    <svg className="sf-chart sg-strip" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={`tempo ${lo} to ${hi}`} data-sg-strip="tempo">
      <line className="grid" x1={PL} x2={w - PR} y1={ys(hi)} y2={ys(hi)} />
      {hi !== lo && <line className="grid" x1={PL} x2={w - PR} y1={ys(lo)} y2={ys(lo)} />}
      <text className="tick" x={PL - 5} y={ys(hi) + 3.5} textAnchor="end">
        ♩{hi}
      </text>
      {hi !== lo && (
        <text className="tick" x={PL - 5} y={ys(lo) + 3.5} textAnchor="end">
          ♩{lo}
        </text>
      )}
      {segs.map((s, i) => (
        <polyline key={i} className="ln" points={s} />
      ))}
      {v.map((y, i) => (y > 0 ? <circle key={i} className="pt" cx={f1(xs(i))} cy={f1(ys(y))} r={2.8} /> : <circle key={i} className="untimed" cx={f1(xs(i))} cy={bt} r={3.5} data-sg-untimed="1" />))}
    </svg>
  );
}

function ResultStrip({ v, w, axis }: { v: TakeRes[]; w: number; axis: string }) {
  const h = 16;
  const ax = 16;
  const n = v.length;
  const xs = xsOf(w, n);
  const r = Math.max(2, Math.min(4.6, (w - PL - PR - 12) / Math.max(1, n - 1) / 2 - 0.8));
  return (
    <svg className="sf-chart sg-strip" viewBox={`0 0 ${w} ${h + ax}`} width={w} height={h + ax} role="img" aria-label="result per take" data-sg-strip="result">
      {v.map((k, i) => (
        <Mark key={i} res={k} x={xs(i)} y={8} r={r} />
      ))}
      <line className="grid" x1={PL} x2={w - PR} y1={h + 2} y2={h + 2} />
      {sessionTicks(n).map(({ i }) => (
        <text key={i} className={`tick${i === n - 1 ? ' now' : ''}`} x={f1(xs(i))} y={h + 14} textAnchor="middle">
          {i + 1}
        </text>
      ))}
      <text className="tick cap" x={PL - 5} y={h + 14} textAnchor="end">
        {axis}
      </text>
    </svg>
  );
}

/** A legend swatch: the mark as drawn on the strips. */
function Swatch({ res }: { res: TakeRes | 'untimed' }) {
  return <svg viewBox="0 0 12 12" aria-hidden="true">{res === 'untimed' ? <circle className="untimed" cx={6} cy={6} r={3.8} /> : <Mark res={res} x={6} y={6} r={4.4} />}</svg>;
}

/** The strips and their legend (the card's head and foot are the frame's). */
export function SessionStrips({ takes, lang }: { takes: FrameTakes; lang: Lang }) {
  const box = useRef<HTMLDivElement>(null);
  const w = useWidth(box);
  const he = lang === 'he';
  const arrow = he ? ' ← ' : ' → ';
  const s = graphStrips(takes);
  const list = takes.list;
  const words = resultWords(takes, lang);
  const bars = s.bars ? list.map((x) => x.bars ?? 0) : null;
  const tempo = s.tempo ? list.map((x) => x.tempo ?? 0) : null;
  const timed = tempo?.filter((x) => x > 0) ?? [];
  const clean = list.filter((x) => x.res === 'clean').length;
  // never a discouraging zero: no count when nothing was clean (the marks say it)
  const cleanWord = clean === 0 ? null : takes.axis === 'question' ? (he ? <>{iso(clean)} נכונות מיד</> : <>{iso(clean)} right first time</>) : he ? <>{iso(clean)} {clean === 1 ? 'נקי' : 'נקיים'}</> : <>{iso(clean)} clean</>;
  const legend: (TakeRes | 'untimed')[] = ['clean', 'almost', 'miss', ...(s.untimed ? (['untimed'] as const) : [])];
  return (
    <div ref={box} className="sg-strips" data-sg-strips={[bars && 'bars', tempo && 'tempo', 'result'].filter(Boolean).join(' ')}>
      {bars && (
        <>
          <Caption k="bars" label={W.bars[lang]} value={<>{iso(bars[0])}{arrow}{iso(bars[bars.length - 1])}</>} />
          <BarsStrip v={bars} w={w} />
        </>
      )}
      {tempo && (
        <>
          <Caption k="tempo" label={W.tempo[lang]} value={<>{iso(`♩${timed[0]}`)}{arrow}{iso(`♩${timed[timed.length - 1]}`)}</>} />
          <TempoStrip v={tempo} w={w} />
        </>
      )}
      <Caption k="result" label={W.result[lang]} value={cleanWord} />
      <ResultStrip v={list.map((x) => x.res)} w={w} axis={(takes.axis === 'question' ? W.q : W.take)[lang]} />
      <div className="sf-legend sg-legend" data-sg-legend={legend.join(' ')}>
        {legend.map((k) => (
          <span key={k} data-sg-key={k}>
            <Swatch res={k} />
            {k === 'untimed' ? W.untimed[lang] : words[k]}
          </span>
        ))}
      </div>
    </div>
  );
}
