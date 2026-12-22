// The chord chart, "דף אקורדים" (COURSE-FEEDBACK-UI §4.7, slice 8): one shared view for the chart-only drills, the ear
// and rule-card cards, the chords over a song's staff, the reharm studio and the chart player. Always four bars a row
// (72 px cells on a phone), chord symbols in <bdi> (LTR inside a Hebrew page), one slash a beat in faint ink, 2.5 px
// ink bar lines. The bar being played: a lemon strip on top with an ink edge, and a lemon underline that fills across
// the bar in time (where you are inside the bar). A loop selection is lilac hatching, never lemon. After a take: a
// corner tab per bar (teal ✓ kept, pink with the numbers of the rules broken there) and, for target rules, the note
// landed on under the chord. A reharmonised bar: a purple corner tab. While a rule-card take runs: a 6 px dot per note
// played under the bar (ink = chord tone, lilac = tension, dashed = outside). With `onBar` every bar is a button.
// SPEC-CHART-PLAYER §1.2, §5: a bar the take's variant changed carries the purple corner beside its result tab; `nums`
// puts the bar number at the bottom right (the feedback line names the bar); ChartLegend names the marks in use.

import { Fragment, useRef, type CSSProperties } from 'react';
import type { ChartCell, ChordTab } from '../engine/drills/chartCells';
import { prettyChord, TAB_GLYPH } from '../engine/drills/chartCells';
import { formLegend } from '../engine/drills/typeInstruction';
import { BidiText } from './BidiText';
import { useRoomScale, useWide } from './pageRoom';

type Lang = 'he' | 'en';

/** A chord symbol as a lead sheet sets it: the root large, the quality smaller beside it (Cmaj7 fits a 60 px cell). A
 *  <wbr> between them: in a cell too narrow even alone, the name wraps there (root, then quality), never an ellipsis. */
export function ChordSymbol({ c }: { c: string }) {
  const p = prettyChord(c);
  const m = /^([A-G][♭♯]?)(.*)$/.exec(p);
  if (!m || !m[2]) return <>{p}</>;
  return (
    <>
      {m[1]}
      <wbr />
      <span className="cc-q">{m[2]}</span>
    </>
  );
}

/** The per-chord tabs' words (owner 2026-12-18, mock-from-symbols + mock-voicing-marks): the legend and the cell's label. */
const TAB_WORD: Record<Lang, Record<ChordTab, string>> = {
  en: { ok: 'Clean', no: 'Chord not as written', col: 'Clean, with color', avoid: 'Avoid note: a half step above a chord tone', out: 'A note not in the chord', miss: 'Missing the 3rd or the 7th', clash: 'Clash: two versions of one note' },
  he: { ok: 'נקי', no: 'אקורד לא כמו שכתוב', col: 'נקי, עם צבע', avoid: 'צליל שנמנעים ממנו: חצי טון מעל צליל של האקורד', out: 'צליל שלא שייך לאקורד', miss: 'חסרה הטרצה או הספטימה', clash: 'התנגשות: שתי גרסאות של אותו צליל' },
};
const EXACT: Record<Lang, string> = { en: 'Chord exact', he: 'אקורד מדויק' };

const ROLE_NAME: Record<Lang, Record<'chord' | 'tension' | 'outside', string>> = {
  en: { chord: 'chord tone', tension: 'tension', outside: 'outside' },
  he: { chord: 'צליל אקורד', tension: 'טנשן', outside: 'מחוץ' },
};

export function ChordChart({ cells, meter, beat = -1, first = 0, maxRows = 4, size = 'full', loop, lang, attrs, onBar, sel, page = false, nums = false, wide = false, fill = false }: {
  /** The chart a take is read from (nothing else to read beside it): on a wide screen it grows into its room (pageRoom). */
  fill?: boolean;
  /** SPEC-CHART-PLAYER §5 item 7: the bar number at the bottom right of each cell. */
  nums?: boolean;
  /** The chart fills its column (1280 px: 16 bars a page) instead of the 560 px reading width. */
  wide?: boolean;
  /** Turn whole pages (maxRows rows at a time) by the playhead instead of sliding row by row (a long lead sheet on a phone: 8 bars a page). */
  page?: boolean;
  cells: ChartCell[];
  meter: number;
  /** The running take's beat (−1 idle), from the chart's first bar. */
  beat?: number;
  /** The bar number of the first cell (a window into a longer chart). */
  first?: number;
  /** At most this many rows; a longer chart shows the rows around the bar being played. */
  maxRows?: number;
  /** compact: the chords over a staff (shorter cells, no slashes). */
  size?: 'full' | 'compact';
  /** Bars (cell indices) picked for a loop. */
  loop?: [number, number] | null;
  lang: Lang;
  /** Extra data-* attributes on the root (older hooks: data-chart-only, data-ear-card bars). */
  attrs?: Record<string, string | number | undefined>;
  /** Every bar is a button (cell index): the reharm studio's devices, the chart player's bar scale. */
  onBar?: (i: number) => void;
  /** The bar (cell index) whose sheet is open: an ink outline. */
  sel?: number | null;
}) {
  const he = lang === 'he';
  const root = useRef<HTMLDivElement>(null);
  const grow = useRoomScale(root, useWide() && fill, { w: 560, max: 1.8, id: `${cells.length}|${maxRows}|${size}` });
  const curF = beat >= 0 ? beat / Math.max(1, meter) : -1;
  const cur = curF >= 0 ? Math.floor(curF + 1e-6) : -1;
  const progress = curF >= 0 ? Math.min(1, Math.max(0, curF - cur)) : 0;
  const rows: number[][] = [];
  for (let i = 0; i < cells.length; i += 4) rows.push(Array.from({ length: Math.min(4, cells.length - i) }, (_, k) => i + k));
  // The row being played stays in the top part with the next row in view.
  const curRow = cur >= 0 ? Math.floor(cur / 4) : 0;
  const start = page ? Math.floor(curRow / Math.max(1, maxRows)) * Math.max(1, maxRows) : Math.max(0, Math.min(rows.length - maxRows, curRow - (maxRows > 2 ? 1 : 0)));
  const slashes = Math.min(meter, 7);
  return (
    <div ref={root} className={`chord-chart ${size} ${onBar ? 'tappable' : ''}${wide ? ' wide' : ''}`} {...(fill && grow > 1 ? { 'data-grown': 1, style: { '--room-k': grow } as CSSProperties } : {})} dir="ltr" role="group" aria-label={he ? 'דף אקורדים' : 'Chord chart'} data-chord-chart={cells.length} {...attrs}>
      {rows.slice(start, start + maxRows).map((r, ri) => (
        <ol key={start + ri} className="cc-row">
          {r.map((i) => {
            const c = cells[i];
            const now = i === cur;
            const inLoop = !!loop && i >= loop[0] && i <= loop[1];
            const chords = c.chord ? c.chord.split(/\s+/).filter(Boolean) : [];
            const label = `${c.chord ? chords.map(prettyChord).join(' ') : c.chord === undefined ? '' : '%'} · ${he ? 'תיבה' : 'bar'} ${first + i + 1}${c.role === 'band' ? (he ? ', הקשבה' : ', listen') : ''}${c.tab ? (c.tab.kind === 'ok' ? (he ? ', נשמר' : ', kept') : c.tab.kind === 'changed' ? (he ? ', שונה' : ', changed') : he ? ', נשבר' : ', broken') : ''}${c.changed && c.tab?.kind !== 'changed' ? (he ? ', אקורד ששונה' : ', chord changed') : ''}${c.lick === 'found' ? (he ? ', ליק שלכם' : ', a lick of yours') : c.lick === 'fits' ? (he ? ', כאן הליק של היום מתאים' : ", today's lick fits here") : ''}${c.marks?.some(Boolean) ? `, ${c.marks.map((m) => (m ? TAB_WORD[lang][m] : '')).filter(Boolean).join(', ')}` : ''}${c.forms?.some(Boolean) ? `, ${c.forms.filter(Boolean).join(' ')}` : ''}`;
            const tap = onBar
              ? {
                  role: 'button',
                  tabIndex: 0,
                  'aria-pressed': sel === i ? true : undefined,
                  onClick: () => onBar(i),
                  onKeyDown: (e: React.KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onBar(i)),
                }
              : {};
            return (
              <li key={i} className={`cc-bar ${now ? 'now' : ''} ${inLoop ? 'loop' : ''} ${sel === i ? 'sel' : ''} ${chords.length > 1 ? 'multi' : ''} ${chords.length > 2 ? 'multi3' : ''} ${c.role ?? ''}${c.marks?.some(Boolean) ? ' marked' : ''}${c.forms?.some(Boolean) ? ' typed' : ''}`} data-bar={first + i} aria-label={label} aria-current={now ? 'true' : undefined} {...tap}>
                {c.tab && (
                  <span className={`cc-tab ${c.tab.kind}`} aria-hidden="true" data-tab={c.tab.kind}>
                    {c.tab.kind === 'ok' ? '✓' : c.tab.kind === 'changed' ? '' : c.tab.rules.join('·') || '✕'}
                  </span>
                )}
                {c.changed && c.tab?.kind !== 'changed' && <span className={`cc-tab changed${c.tab ? ' two' : ''}`} aria-hidden="true" data-tab="changed" />}
                {c.chord !== undefined && (
                  <bdi className="cc-chord" dir="ltr">
                    {c.chord
                      ? chords.map((x, k) => (
                          <span key={k} className={`cc-one${c.forms?.[k] ? ' typed' : ''}`}>
                            {/* SPEC-LH-FOUNDATIONS Q8 (owner 2026-12-19): the voicing form asked on this chord, a chip above it */}
                            {c.forms?.[k] && (
                              <span className="cc-type" aria-hidden="true" data-form={c.forms[k]!}>
                                {c.forms[k]}
                              </span>
                            )}
                            {/* the per-chord tab sits above its own chord (owner 2026-12-18) */}
                            {c.marks?.[k] && (
                              <span className={`cc-mk t-${c.marks[k]}`} aria-hidden="true" data-mark={c.marks[k]!}>
                                {TAB_GLYPH[c.marks[k]!]}
                              </span>
                            )}
                            <ChordSymbol c={x} />
                          </span>
                        ))
                      : '%'}
                  </bdi>
                )}
                {size === 'full' && !c.landed && !c.target && !c.role && !c.note && !c.scales && !c.dots?.length && <span className="cc-slash" aria-hidden="true">{'/ '.repeat(slashes).trim()}</span>}
                {c.landed !== undefined ? (
                  <small className={`cc-sub ${c.landed ? (c.landed.hit ? 'hit' : 'miss') : 'rest'}`}>{c.landed ? <bdi dir="ltr">{c.landed.name}</bdi> : '—'}</small>
                ) : c.target ? (
                  <small className="cc-sub target">
                    <bdi dir="ltr">→ {c.target}</bdi>
                  </small>
                ) : c.role ? (
                  <small className="cc-sub role">{c.role === 'band' ? (he ? 'הקשבה' : 'Listen') : he ? 'אתם' : 'You'}</small>
                ) : c.scales?.length ? (
                  <small className="cc-sub cc-scales" data-scales={c.scales.map((x) => x.fam).join(' ')}>
                    {c.scales.map((x, k) => (
                      <span key={k} className={`cc-scale fam-${x.fam}`} title={`${x.root} ${x.name}`}>
                        <span className="cc-ftag">{x.tag}</span>
                        <span className="cc-sname">
                          <bdi dir="ltr">{x.root}</bdi>
                          {c.scales!.length === 1 ? ` ${x.name}` : ''}
                        </span>
                      </span>
                    ))}
                  </small>
                ) : c.note ? (
                  <small className="cc-sub">{c.note}</small>
                ) : null}
                {c.lick && <i className={`cc-lick ${c.lick}`} aria-hidden="true" data-lick-mark={c.lick} />}
                {c.dots && c.dots.length > 0 && (
                  <span className="cc-dots" data-dots={c.dots.join(' ')} aria-label={c.dots.map((d) => ROLE_NAME[lang][d]).join(', ')}>
                    {c.dots.map((d, k) => (
                      <i key={k} className={`cc-dot ${d}`} />
                    ))}
                  </span>
                )}
                {nums && (
                  <span className="cc-num" aria-hidden="true">
                    {first + i + 1}
                  </span>
                )}
                {now && <i className="cc-progress" style={{ width: `${Math.round(progress * 100)}%` }} aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      ))}
    </div>
  );
}

const LEGEND: Record<Lang, { title: string; now: string; loop: string; changed: string; ok: string; bad: string }> = {
  en: { title: 'Marks', now: 'Yellow strip: the bar now', loop: 'Hatching: the loop', changed: 'Purple corner: chord changed from the base', ok: 'Teal ✓: bar clean', bad: 'Pink ✕: bar missed' },
  he: { title: 'סימנים', now: 'פס צהוב: התיבה עכשיו', loop: 'קווקוו: הלופ', changed: 'פינה סגולה: אקורד ששונה מהבסיס', ok: '✓ טורקיז: תיבה נקייה', bad: '✕ ורוד: תיבה עם טעות' },
};

/** SPEC-CHART-PLAYER §5 item 3 (memory symbol-legend): the chart's marks in use, each with its swatch. The cursor strip
 *  is always named (it is the take's now-cue); the loop, the purple corner and the result tabs only when on screen. */
export function ChartLegend({ cells, loop, lang, okLabel, exact = false, noNow = false, formType }: { cells: readonly ChartCell[]; loop?: [number, number] | null; lang: Lang; /** What the ✓ tab means on this chart (the scale rotation: a colour note played). */ okLabel?: string; /** Per-chord ✓ of a written role: the chord exact. */ exact?: boolean; /** After the take (no bar is being played): the now-strip is not named. */ noNow?: boolean; /** SPEC-LH-FOUNDATIONS Q8: the voicing type whose A / B chips are on the chart (each letter named). */ formType?: 'rootless' | 'two-hand' }) {
  const t = { ...LEGEND[lang], ...(okLabel ? { ok: okLabel } : {}) };
  const changed = cells.some((c) => c.changed || c.tab?.kind === 'changed');
  const ok = cells.some((c) => c.tab?.kind === 'ok');
  const bad = cells.some((c) => c.tab?.kind === 'bad');
  // the per-chord tabs in use, in the legend's fixed order (only the marks on screen, mockup choice 10)
  const marks = (Object.keys(TAB_GLYPH) as ChordTab[]).filter((m) => cells.some((c) => c.marks?.includes(m)));
  const colours = ['♭9', '♯9', '♯11', '♭13'];
  return (
    <div className="cc-legend" data-chart-legend={[loop ? 'loop' : '', changed ? 'changed' : '', ok ? 'ok' : '', bad ? 'bad' : '', ...marks.map((m) => `mk-${m}`)].filter(Boolean).join(' ')}>
      <span className="cc-lg-title">{marks.length ? (lang === 'he' ? 'סימנים לכל אקורד' : 'Marks per chord') : t.title}</span>
      {!(noNow && marks.length) && <span><i className="cc-sw now" aria-hidden="true" />{t.now}</span>}
      {marks.map((m) => (
        <span key={m} data-legend-mark={m}>
          <i className={`cc-mk lg t-${m}`} aria-hidden="true">{TAB_GLYPH[m]}</i>
          <span>
            {m === 'ok' && exact ? EXACT[lang] : TAB_WORD[lang][m]}
            {m === 'col' && (
              <>
                {' ('}
                {colours.map((x, k) => (
                  <Fragment key={x}>
                    {k > 0 && ', '}
                    <bdi dir="ltr">{x}</bdi>
                  </Fragment>
                ))}
                {')'}
              </>
            )}
          </span>
        </span>
      ))}
      {formType &&
        (['A', 'B'] as const)
          .filter((f) => cells.some((c) => c.forms?.includes(f)))
          .map((f) => (
            <span key={f} data-legend-form={f}>
              <i className="cc-type lg" aria-hidden="true">{f}</i>
              <span>
                <BidiText text={formLegend(formType, f)[lang]} />
              </span>
            </span>
          ))}
      {loop && <span><i className="cc-sw loop" aria-hidden="true" />{t.loop}</span>}
      {changed && <span><i className="cc-sw cc-swt changed" aria-hidden="true" />{t.changed}</span>}
      {ok && <span><i className="cc-sw cc-swt ok" data-g="✓" aria-hidden="true" />{t.ok}</span>}
      {bad && <span><i className="cc-sw cc-swt bad" data-g="✕" aria-hidden="true" />{t.bad}</span>}
    </div>
  );
}
