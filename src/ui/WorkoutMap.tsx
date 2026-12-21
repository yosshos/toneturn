// The workout map (owner 2026-12-20, docs/mockups/workout-map.html): the ONE display of where the daily workout stands,
// pinned at the top of every workout screen — the run screen, between blocks, the end, and a screen a block handed the
// player to (the improvisation studio, the piece coach …). Collapsed it is one 44 px line: a mini bar of the blocks sized
// by their minutes, "area · sub-area" now, the block's clock and a chevron. A tap opens the panel: the numbered areas,
// their sub-areas as done / now / next chips, the minutes, the total and a legend. It replaces the old 32 px strip and
// the between-blocks bar (one layer). At 0 the clock says the time is up and the take in progress is finishing (the
// hand-over follows by itself, never cutting one). Props only; kit and tokens only.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Tap } from './kit';
import { Icon } from './icons';
import { clock } from './handoff';
import { isTypingTarget } from './typingTarget';

type Lang = 'en' | 'he';

/** One block as the map draws it: its area, its sub-areas (none: the area alone) and its minutes. */
export interface MapBlock {
  id: string;
  area: string;
  subs: string[];
  minutes: number;
}

export interface WorkoutMapProps {
  lang: Lang;
  blocks: MapBlock[];
  /** The block in progress (blocks.length = the workout is done). */
  at: number;
  /** The share of the block in progress already used (0..1), when there is no live clock. */
  used?: number;
  /** The block's time left, read every second (a live clock); absent: no clock. */
  leftMs?: () => number;
  /** The block's planned time (with `leftMs`: the share used). */
  plannedMs?: number;
  /** Open from the start (a screenshot or a test of the panel). */
  defaultOpen?: boolean;
}

const T = {
  en: { title: "Today's workout", of: (u: ReactNode, t: ReactNode) => <>{u} of {t} min</>, min: (m: ReactNode) => <>{m} min</>, left: (c: ReactNode) => <>{c} left</>, done: 'Done', now: 'Now', next: 'Next', allDone: 'Workout done', bar: 'Bar: by minutes', over: 'Time is up', finishing: 'finishing this take' },
  he: { title: 'האימון של היום', of: (u: ReactNode, t: ReactNode) => <>{u} מתוך {t} דק׳</>, min: (m: ReactNode) => <>{m} דק׳</>, left: (c: ReactNode) => <>נשארו {c}</>, done: 'בוצע', now: 'עכשיו', next: 'בהמשך', allDone: 'האימון הושלם', bar: 'הפס: לפי דקות', over: 'הזמן נגמר', finishing: 'מסיימים את הטייק' },
} as const;

const iso = (x: ReactNode) => <bdi dir="ltr">{x}</bdi>;

type St = 'done' | 'cur' | 'next';
/** The state marks of the chips and the legend: a filled circle with a tick, a ring with a dot, an empty ring. */
function StateIcon({ s }: { s: St }) {
  return (
    <svg viewBox="0 0 12 12" className={`wm-ic ${s}`} aria-hidden="true">
      {s === 'done' ? (
        <>
          <circle cx="6" cy="6" r="6" fill="currentColor" />
          <path d="M3.3 6.2l1.8 1.8 3.6-3.9" fill="none" stroke="var(--accent-ink)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : s === 'cur' ? (
        <>
          <circle cx="6" cy="6" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="6" cy="6" r="2.6" fill="currentColor" />
        </>
      ) : (
        <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      )}
    </svg>
  );
}

/** The sub-area in progress inside the block now: by the share of the block's time used (the block gives its sub-areas
 *  equal time). */
export const subNow = (n: number, used: number): number => (n <= 1 ? 0 : Math.min(n - 1, Math.floor(Math.max(0, used) * n)));

export function WorkoutMap({ lang, blocks, at, used: used0 = 0, leftMs, plannedMs = 0, defaultOpen = false }: WorkoutMapProps) {
  const tx = T[lang];
  const read = useRef(leftMs);
  read.current = leftMs;
  const [ms, setMs] = useState(() => leftMs?.() ?? null);
  const [open, setOpen] = useState(defaultOpen);
  useEffect(() => {
    if (!read.current) return;
    const id = window.setInterval(() => setMs(read.current?.() ?? null), 1000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => !isTypingTarget(e) && e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const end = at >= blocks.length;
  const cur = end ? null : blocks[at];
  const used = ms !== null && plannedMs > 0 ? Math.max(0, Math.min(1, 1 - ms / plannedMs)) : Math.max(0, Math.min(1, used0));
  const over = ms !== null && ms <= 0;
  const { used: usedMin, total } = mapTotals(blocks, at, used);
  const k = cur ? subNow(cur.subs.length, used) : 0;
  const clk = ms === null ? null : over ? tx.over : clock(ms);
  const stOf = (i: number): St => (end || i < at ? 'done' : i === at ? 'cur' : 'next');
  return (
    <div className={`wm${open ? ' open' : ''}${over ? ' over' : ''}`} data-wm={end ? 'end' : 'on'} data-wm-open={open ? '1' : '0'} role={ms !== null ? 'timer' : undefined}>
      {open && <div className="wm-scrim" onClick={() => setOpen(false)} aria-hidden="true" data-wm-scrim="1" />}
      <Tap className="wm-bar" aria-expanded={open} aria-label={tx.title} onClick={() => setOpen((x) => !x)} data-wm-bar="1">
        <span className="wm-mini" aria-hidden="true">
          {blocks.map((b, i) => (
            <i key={b.id} className={stOf(i) === 'next' ? '' : stOf(i)} style={{ flexGrow: b.minutes, ...(i === at ? { ['--used' as string]: `${Math.round(used * 100)}%` } : {}) }} />
          ))}
        </span>
        <span className="wm-now" data-wm-now="1">
          {end ? (
            <>
              <b>{tx.allDone}</b> <span>· {tx.min(iso(total))}</span>
            </>
          ) : (
            <>
              <b>
                <bdi>{cur!.area}</bdi>
              </b>
              {cur!.subs[k] && (
                <span>
                  {' · '}
                  <bdi>{cur!.subs[k]}</bdi>
                </span>
              )}
            </>
          )}
        </span>
        {clk !== null && !end && (
          <span className="wm-time" dir={over ? undefined : 'ltr'} data-wm-time={over ? 'over' : 'on'}>
            {clk}
          </span>
        )}
        {over && <small className="wm-note">{tx.finishing}</small>}
        <span className="wm-chev" aria-hidden="true">
          <Icon k="down" size={18} />
        </span>
      </Tap>
      {open && (
        <section className="wm-panel" aria-label={tx.title} data-wm-panel="1">
          <div className="wm-head">
            <h3>{tx.title}</h3>
            <span>{tx.of(iso(usedMin), iso(total))}</span>
          </div>
          <ol className="wm-steps">
            {blocks.map((b, i) => {
              const s = stOf(i);
              return (
                <li key={b.id} className={s} data-wm-block={s}>
                  <span className="wm-sn">{s === 'done' ? <Icon k="check" size={14} /> : iso(i + 1)}</span>
                  <span className="wm-st">
                    <span className="wm-st-h">
                      <b>
                        <bdi>{b.area}</bdi>
                      </b>
                      <span className="wm-min">{s === 'cur' && clk !== null && !over ? tx.left(iso(clk)) : tx.min(iso(b.minutes))}</span>
                    </span>
                    {b.subs.length > 0 && (
                      <span className="wm-subs">
                        {b.subs.map((name, j) => {
                          const ss: St = s !== 'cur' ? s : j < k ? 'done' : j === k ? 'cur' : 'next';
                          return (
                            <span key={name} className={`wm-sub ${ss}`} data-wm-sub={ss}>
                              <StateIcon s={ss} />
                              <bdi>{name}</bdi>
                            </span>
                          );
                        })}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="wm-legend" data-wm-legend="1">
            {at > 0 && (
              <span data-wm-key="done">
                <StateIcon s="done" />
                {tx.done}
              </span>
            )}
            {!end && (
              <>
                <span data-wm-key="cur">
                  <StateIcon s="cur" />
                  {tx.now}
                </span>
                <span data-wm-key="next">
                  <StateIcon s="next" />
                  {tx.next}
                </span>
              </>
            )}
            <span data-wm-key="bar">
              <i className="sw done" />
              {!end && (
                <>
                  <i className="sw cur" />
                  <i className="sw" />
                </>
              )}
              {tx.bar}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}

/** The minutes of the panel's head, the mini bar and the chips' states, as a test reads them. */
export const mapTotals = (blocks: readonly MapBlock[], at: number, used: number): { used: number; total: number } => {
  const total = blocks.reduce((a, b) => a + b.minutes, 0);
  return { total, used: at >= blocks.length ? total : blocks.slice(0, at).reduce((a, b) => a + b.minutes, 0) + Math.round((blocks[at]?.minutes ?? 0) * Math.max(0, Math.min(1, used))) };
};
