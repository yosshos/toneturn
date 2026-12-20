// SPEC-SESSION-FRAME §4.1: the unit map — four states by fill AND pattern (empty hairline, hatch, partial fill, solid +
// check), today's markers (EXIT: a dot = moved, a ring = slower; ENTRY: an outline = today's plan) and the legend, which
// always shows. The bars map reads LTR in both languages, like a score; the legend reads in the page direction; the grid
// map (exercises × hands) follows the page. Props only.
import { HeText } from '../BidiText';
import { useRef, type CSSProperties, type ReactElement } from 'react';
import { fillShare, type Frame, type FrameUnit, type Lang, type UnitState } from '../../engine/sessionFrame/model';
import { tempoShare } from '../../engine/drills/itemStatus';
import { useWidth } from './ProgressChart';

const RANK: Record<UnitState, number> = { none: 0, learning: 1, clean: 2, target: 3 };

/** > 160 bars: one cell = 2 written bars (the weaker state); a mark when either moved. */
function paired(units: readonly FrameUnit[]): FrameUnit[] {
  const out: FrameUnit[] = [];
  for (let i = 0; i < units.length; i += 2) {
    const a = units[i];
    const b = units[i + 1];
    if (!b) {
      out.push(a);
      continue;
    }
    const weak = RANK[a.state] <= RANK[b.state] ? a : b;
    const today = a.today ?? b.today;
    out.push({ ...weak, id: `${a.id}+${b.id}`, label: a.label, ...(today ? { today } : {}) });
  }
  return out;
}

const cls = (u: FrameUnit, tick: boolean) => `sf-c ${u.state}${u.state === 'target' && tick ? ' tick' : ''}${u.today ? ` ${u.today}` : ''}`;
const fillVar = (u: FrameUnit): CSSProperties => ({ ['--h' as string]: `${fillShare(u.best > 0 ? tempoShare(u.best, u.target) : 0)}%` });

export function Legend({ frame, lang }: { frame: Frame; lang: Lang }) {
  const he = lang === 'he';
  const grid = frame.layout.kind === 'grid';
  const tgt = grid || frame.target === null ? (he ? 'ביעד' : 'Target') : he ? `ב־♩${frame.target}` : `At ♩${frame.target}`;
  return (
    <div className="sf-legend" dir={he ? 'rtl' : 'ltr'} data-sf-legend="1">
      <span>
        <i className="sf-c none" />
        {he ? 'עוד לא' : 'Not yet'}
      </span>
      <span>
        <i className="sf-c learning" />
        {he ? 'בלמידה' : 'Learning'}
      </span>
      <span>
        <i className="sf-c clean" style={{ ['--h' as string]: '55%' }} />
        {he ? 'נקי' : 'Clean'}
      </span>
      <span>
        <i className="sf-c target tick" />
        <HeText text={tgt} lang={lang} values />
      </span>
      {frame.mode === 'exit' ? (
        <span>
          <i className="sf-mk" />
          {he ? 'התקדם' : 'moved'}
        </span>
      ) : (
        <span>
          <i className="sf-fk" />
          {he ? 'היום' : 'today'}
        </span>
      )}
    </div>
  );
}

/** The ring under a bar (EXIT: played today below its best tempo, not reached again) keyed under the map card, so the
 *  card keeps the ENTRY height (A7) — the legend row has room for five keys on a phone. */
export function DownKey({ frame, lang }: { frame: Frame; lang: Lang }) {
  if (frame.mode !== 'exit' || !frame.units.some((u) => u.today === 'down')) return null;
  return (
    <div className="sf-legend sf-dnkey" dir={lang === 'he' ? 'rtl' : 'ltr'} data-sf-legend-down="1">
      <span>
        <i className="sf-mk dn" />
        {lang === 'he' ? 'היום מתחת לשיא שלה' : 'today below its best'}
      </span>
    </div>
  );
}

export function UnitMap({ frame, lang }: { frame: Frame; lang: Lang }) {
  const box = useRef<HTMLDivElement>(null);
  const w = useWidth(box);
  const wide = w >= 300;
  if (frame.layout.kind === 'grid') {
    const { rows, cols, rowLabels, colLabels, ltr } = frame.layout;
    // §4.1 grid sizes (18 / 13 px, gaps 8 / 4); a tall ladder (> 6 rows) packs tighter so the frame keeps to one screen
    const many = rows.length > 6;
    const kh = ltr ? (wide ? 22 : 14) : many ? (wide ? 11 : 9) : wide ? 18 : 13;
    const gapY = ltr ? (wide ? 10 : 6) : many ? 2 : wide ? 8 : 4;
    // a tall ladder's row names get the wider column ("Melody with chords", "מנגינה עם אקורדים" whole at 390)
    const tpl = ltr ? `34px repeat(${cols.length}, minmax(0,1fr))` : `minmax(0,${many ? 2.4 : 1.5}fr) repeat(${cols.length}, minmax(0,1fr))`;
    return (
      <div ref={box} className="sf-card" data-sf-map="grid">
        <Legend frame={frame} lang={lang} />
        <div className={`sf-kgrid${ltr ? ' keys' : ''}${many ? ' many' : ''}`} dir={ltr || lang !== 'he' ? 'ltr' : 'rtl'} role="img" aria-label={mapLabel(frame, lang)} style={{ ['--kh' as string]: `${kh}px`, gap: `${gapY}px ${ltr ? 2 : 4}px`, gridTemplateColumns: tpl }}>
          <span />
          {cols.map((c, i) => (
            <span key={c} className="chd">
              <HeText text={colLabels?.[i]?.[lang] ?? c} lang={lang} values />
            </span>
          ))}
          {rows.map((r, i) => (
            <RowCells key={r} r={r} label={rowLabels?.[i]?.[lang] ?? r} cols={cols} units={frame.units} tick={kh >= 16} he={lang === 'he'} />
          ))}
        </div>
      </div>
    );
  }
  const units = frame.units.length > 160 ? paired(frame.units) : frame.units;
  const long = frame.units.length > 64;
  const per = long ? 20 : 16;
  const cellH = long ? (wide ? 16 : 12) : wide ? 26 : 16;
  const rowsOut: ReactElement[] = [];
  for (let r = 0; r < units.length; r += per) {
    const row = units.slice(r, r + per);
    const groups: FrameUnit[][] = [];
    for (let g = 0; g < row.length; g += 4) groups.push(row.slice(g, g + 4));
    // a short last row keeps the full row's cell width (empty slots after its bars)
    const slots = Math.ceil(per / 4);
    rowsOut.push(
      <div className="sf-brow" key={r}>
        <span className="sf-rn">{row[0].label ?? r + 1}</span>
        {Array.from({ length: slots }, (_, gi) => {
          const g = groups[gi] ?? [];
          return (
            <div className="g" key={gi}>
              {Array.from({ length: 4 }, (_, k) => {
                const u = g[k];
                return u ? <i key={k} className={cls(u, cellH >= 16)} style={{ height: cellH, ...fillVar(u) }} title={u.label} data-sf-cell={u.state} data-sf-today={u.today} /> : <i key={k} className="sf-c" style={{ height: cellH, visibility: 'hidden' }} aria-hidden="true" />;
              })}
            </div>
          );
        })}
      </div>,
    );
  }
  return (
    <div ref={box} className="sf-card" data-sf-map="bars">
      <Legend frame={frame} lang={lang} />
      <div className={`sf-bars${cellH < 16 ? ' tight' : ''}`} dir="ltr" role="img" aria-label={mapLabel(frame, lang)}>
        {rowsOut}
      </div>
    </div>
  );
}

function RowCells({ r, label, cols, units, tick, he }: { r: string; label: string; cols: string[]; units: readonly FrameUnit[]; tick: boolean; he: boolean }) {
  return (
    <>
      <span className="rl" title={label}>
        <HeText text={label} lang={he ? 'he' : 'en'} values />
      </span>
      {cols.map((c) => {
        const u = units.find((x) => x.row === r && x.col === c);
        return u ? <i key={c} className={cls(u, tick)} style={fillVar(u)} data-sf-cell={u.state} data-sf-today={u.today} /> : <i key={c} className="sf-c void" aria-hidden="true" />;
      })}
    </>
  );
}

const mapLabel = (f: Frame, lang: Lang): string => {
  const n = (s: UnitState) => f.units.filter((u) => u.state === s).length;
  if (f.layout.kind === 'grid') return lang === 'he' ? `תרגילים: ${n('target')} ביעד, ${n('clean')} נקיים, ${n('learning')} בלמידה, ${n('none')} עוד לא` : `Items: ${n('target')} at target, ${n('clean')} clean, ${n('learning')} learning, ${n('none')} not yet`;
  return lang === 'he' ? `תיבות: ${n('target')} ביעד, ${n('clean')} נקיות, ${n('learning')} בלמידה, ${n('none')} עוד לא` : `Bars: ${n('target')} at target, ${n('clean')} clean, ${n('learning')} learning, ${n('none')} not yet`;
};
