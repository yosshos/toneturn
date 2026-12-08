// ChartFrame (SPEC-DESIGN-PASS §4.8): every chart sits in one — a Card head with the title, a caption that says what one
// mark is ("Each column: a week") and a table-view icon button; the plot as an LTR island at its real width; one legend
// under the plot when there is more than one series; a note line for a target or median. Also the plan-vs-actual
// bullet rows (§5.5) and the empty state ("The chart fills in after a few days of practice", never an empty axis).

import { useState, type ReactNode } from 'react';
import { Card, IconButton } from '../index';
import { LineIcon } from '../../LineIcon';
import type { Lang } from './format';

export interface LegendItem {
  id: string;
  name: ReactNode;
  color: string;
  /** A dashed line (a goal or target), not a swatch. */
  dashed?: boolean;
}

export function Legend({ items }: { items: LegendItem[] }) {
  if (items.length < 2) return null;
  return (
    <div className="kc-legend" data-legend={items.length}>
      {items.map((i) => (
        <span key={i.id}>
          <i className={i.dashed ? 'dash' : ''} style={i.dashed ? { borderColor: i.color } : { background: i.color }} aria-hidden="true" />
          {i.name}
        </span>
      ))}
    </div>
  );
}

export function ChartFrame({ title, caption, table, legend, note, children, lang, head, ...data }: { title: ReactNode; caption?: ReactNode; /** The table view's rows: [label, value]. */ table?: [ReactNode, ReactNode][]; legend?: LegendItem[]; note?: ReactNode; children: ReactNode; lang: Lang; /** Above the plot (a Stat3, filter chips). */ head?: ReactNode } & Record<`data-${string}`, string | number | undefined>) {
  const [asTable, setAsTable] = useState(false);
  const he = lang === 'he';
  return (
    <Card
      title={title}
      caption={caption}
      className="kc-frame"
      trailing={table && table.length ? <IconButton icon={<LineIcon k={asTable ? 'prog' : 'table'} size={18} />} label={asTable ? (he ? 'תצוגת גרף' : 'Chart view') : he ? 'תצוגת טבלה' : 'Table view'} aria-pressed={asTable} onClick={() => setAsTable((v) => !v)} data-table-toggle="1" /> : undefined}
      {...data}
    >
      {head}
      {asTable && table ? (
        <table className="kc-table">
          <tbody>
            {table.map(([a, b], i) => (
              <tr key={i}>
                <td>{a}</td>
                <td>
                  <bdi dir="ltr">{b}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <>
          {children}
          {legend && <Legend items={legend} />}
        </>
      )}
      {note && <p className="k-note kc-note">{note}</p>}
    </Card>
  );
}

/** §5.5 plan vs actual: one row per planned kind — the actual bar, a tick at the plan, the actual share as a number. */
export function Bullets({ rows }: { rows: { id: string; name: ReactNode; color: string; actual: number; plan: number }[] }) {
  const max = Math.max(0.5, ...rows.map((r) => Math.max(r.actual, r.plan))) * 1.1;
  return (
    <div className="kc-bullets" data-bullets={rows.length}>
      {rows.map((r) => (
        <div key={r.id} className="kc-bullet" data-bullet={r.id}>
          <span className="kc-bullet-n">{r.name}</span>
          <span className="kc-track" dir="ltr" aria-hidden="true">
            <i style={{ width: `${Math.round((r.actual / max) * 100)}%`, background: r.color }} />
            <u style={{ left: `${Math.round((r.plan / max) * 100)}%` }} />
          </span>
          <span className="kc-bullet-v">
            {r.actual >= 0.005 ? <bdi dir="ltr">{Math.round(r.actual * 100)}%</bdi> : '–'}
          </span>
        </div>
      ))}
    </div>
  );
}

/** The empty chart: one line, never an empty axis (§4.8). */
export const ChartEmpty = ({ lang }: { lang: Lang }) => <p className="kc-empty" data-chart-empty="1">{lang === 'he' ? 'הגרף יתמלא אחרי כמה ימי אימון.' : 'The chart fills in after a few days of practice.'}</p>;
