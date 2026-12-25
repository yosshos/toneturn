// The level bar in context (owner 2026-12-12, docs/mock-level-progress.html approved): ONE component set for every place
// that shows how far an area is from its next level — Drills (By topic entry and exit, By key entry and exit), the piece
// coach entry and Progress. The data is AreaRow.levelBar (engine/practice/levelBar.ts, built once in progressView.ts).
//
//   • `BarSegs`: one block per required sub-area, one cell per key; marks by fill and pattern (filled = ready, ring =
//     left, larger half fill on a light tint = fading, a small triangle above = closed this session). Ready cells first in
//     each block, so a block reads as its own bar. `merge` (the compact By area rows only): the ready keys as one run.
//   • `GapLine`: at most one short line, closest gaps first (the current sub-area's first), each gap a link to that drill.
//   • `BarLegend`: wherever marks appear.
//   • `AreaBarCard`, `CourseBarCard`, `ByAreaRows`, `AdvanceLine`, `LevelSteps`, `PaceLine`: the contexts' blocks.
// Area names stay English (AxisName); level words go through LevelName / LevelText; Latin and numbers sit in <bdi>.

import { useState, type ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import type { Lang } from '../engine/levelLabel';
import { practiceTakesOf, type AreaRow, type CourseViewModel } from '../engine/progressView';
import { sessionsOf } from '../engine/measure/sessionsAdapter';
import type { ItemState } from '../engine/drills/types';
import type { RepPieceLike } from '../engine/repertoireArea';
import { aheadOfRow, barGaps, closedSince, courseBar, levelSteps, sessionsPerLevel, sessionsToNext, type AreaBar, type BarCell, type BarGap, type BarSeg } from '../engine/practice/levelBar';
import { HAND_WORDS, type GapTarget } from '../engine/practice/keyGaps';
import { keyLabel, sameKey, type KeyRef } from '../engine/practice/keySets';
import { type PianoSubId } from '../engine/subAreas';
import { courseOf } from '../engine/courses';
import { AxisName, SubName } from './AxisName';
import { NextStepName } from './NextStepName';
import type { TrackNext } from '../engine/nextStep';
import { Icon } from './icons';
import { LevelName, PartialPlaced, PlacedLevel } from './LevelName';
import { LevelText } from './LevelText';
import { KeyNames, latinSep } from './keyNames';
import { AheadLegend, AheadTag } from './AheadTag';
import { stepShortName, type ClosedBy } from '../engine/needs';
import { BidiText } from './BidiText';
import { LockIcon, NeedsLine, openStep } from './ClosedStep';
import { courseBarOf } from './AreaProgress';
import { libraryIdOf, libraryItem } from '../content/classicalLibrary';
import { progressStores } from './courseProgress';
import '../level-bar.css';

type L = 'en' | 'he';
const lg = (lang: Lang): L => (lang === 'he' ? 'he' : 'en');
/** SPEC-PRACTICE-BY-SUBAREA §1 (G6): sub-area names are English in every UI language, from the one shared source
 *  (AxisName.tsx `SubName`, also read by the Overview gap line and the key lines). */
const subName = (sub: PianoSubId | null, _lang?: Lang): ReactNode => <SubName sub={sub} />;
const cellKey = (seg: BarSeg, c: BarCell) => `${seg.id}:${c.id}`;
const ORDER = { ready: 0, fading: 1, left: 2 } as const;
/** At most this many key names in one gap item ("F♯, A♭, B, E +3"). */
const KEYS_IN_GAP = 4;
/** Gap items shown on the one line; the rest is "+n". */
const GAPS_ON_LINE = 2;

/** What a gap link opens: a drill step in a key, or a piece (key; null = the library to add one). */
export interface BarOpen {
  drill?: (t: GapTarget) => void;
  piece?: (key: string | null) => void;
  /** The one gate (engine/needs.ts closedSteps): a gap whose step is closed by its Harmony step shows closed and its tap
   *  opens that Harmony step (docs/mock-closed-step.html). */
  closed?: (levelId: string) => ClosedBy | null;
}

/** A segment's cells in reading order: ready (this session's closes last in the run), fading, left. */
function sorted(seg: BarSeg, closed: ReadonlySet<string>): BarCell[] {
  return [...seg.cells].sort((a, b) => ORDER[a.mark] - ORDER[b.mark] || Number(closed.has(cellKey(seg, a))) - Number(closed.has(cellKey(seg, b))));
}

function segLabel(seg: BarSeg, bar: AreaBar, lang: Lang): ReactNode {
  if (seg.kind === 'check') return <LevelText k="levelCheck" lang={lang} vars={{ n: bar.next }} />;
  if (seg.kind === 'pieces') return lang === 'he' ? 'יצירות' : 'Pieces';
  return subName(seg.sub, lang);
}

/** The segmented bar. `closed`: cell keys (`seg:cell`) closed this session (a triangle above each). */
export function BarSegs({ bar, cur, lang, closed = new Set<string>(), merge = false, labels = true, compact = false, onCheck }: { bar: AreaBar; cur?: string | null; lang: Lang; closed?: ReadonlySet<string>; merge?: boolean; labels?: boolean; compact?: boolean; /** SPEC-LEVEL-TEST-ADAPTIVE §2.3 (owner 2026-12-18): the Level check segment opens the area's test. */ onCheck?: () => void }) {
  const hasNow = closed.size > 0 && bar.segs.some((s) => s.cells.some((c) => closed.has(cellKey(s, c))));
  const many = !compact && bar.segs.length >= 3 && bar.cells > 40;
  return (
    <div className={`lb-segs${hasNow ? ' has-now' : ''}${compact ? ' lb-compact' : ''}${many ? ' lb-many' : ''}`} data-lb-segs={bar.segs.length}>
      {bar.segs.map((seg, i) => {
        const cells = sorted(seg, closed);
        // the round's check sits beside the bar at its own size (it is one step, not a share of the work)
        const grow = seg.kind === 'check' ? 0 : Math.max(cells.length, compact ? 1 : 3);
        const run = merge && cells.length > 6 ? cells.filter((c) => c.mark === 'ready' && !closed.has(cellKey(seg, c))).length : 0;
        const rest = run ? cells.filter((c) => !(c.mark === 'ready' && !closed.has(cellKey(seg, c)))) : cells;
        const half = many && i === Math.ceil(bar.segs.length / 2);
        return [
          half ? <i key={`br-${seg.id}`} className="lb-br" aria-hidden="true" /> : null,
          <div key={seg.id} className={`lb-seg${cur === seg.id ? ' cur' : ''}${seg.kind === 'check' ? ' lb-check' : ''}${seg.kind === 'check' && onCheck ? ' lb-tap' : ''}`} style={{ flexGrow: grow, minWidth: compact ? undefined : `${Math.max(56, cells.length * 5)}px` }} data-lb-seg={seg.id} data-lb-left={seg.cells.filter((c) => c.mark === 'left').length} {...(seg.kind === 'check' && onCheck ? { role: 'button', tabIndex: 0, onClick: onCheck, onKeyDown: (e: { key: string }) => (e.key === 'Enter' || e.key === ' ') && onCheck(), 'data-lb-check-tap': '1' } : {})}>
            <div className="lb-cells">
              {run > 0 && <i className="lb-c s-ready lb-run" style={{ flexGrow: run }} data-lb-run={run} />}
              {rest.map((c) => (
                <i key={c.id} className={`lb-c s-${c.mark}${c.hand ? ` h-${c.hand}` : ''}${run ? ' fix' : ''}${closed.has(cellKey(seg, c)) ? ' now' : ''}`} data-lb-cell={c.id} data-lb-mark={c.mark} data-lb-hand={c.hand} title={c.key ? `${keyLabel(c.key)}${c.hand ? ` · ${HAND_WORDS[c.hand][lg(lang)]}` : ''}` : undefined} />
              ))}
            </div>
            {labels && (
              <span className="lb-sl">
                {segLabel(seg, bar, lang)}
              </span>
            )}
          </div>,
        ];
      })}
    </div>
  );
}

/** The legend: the three marks (and the session's triangle), and what a block and a cell are. */
export function BarLegend({ lang, now = false, unit, hand = false, ahead = false, closed = false, placed = false }: { lang: Lang; /** Some area's level is the test's placement (PlacedLevel's hollow mark). */ placed?: boolean; now?: boolean; unit?: ReactNode; /** Some cell misses one hand only (per-hand tracking). */ hand?: boolean; /** Some sub-area is not required yet (AheadRows). */ ahead?: boolean; /** A gap's step is closed by its Harmony step (the lock). */ closed?: boolean }) {
  const he = lang === 'he';
  return (
    <div className="lb-lg" data-lb-legend="1">
      <span>
        <i className="lb-c s-ready" />
        {he ? 'מוכן' : 'ready'}
      </span>
      <span>
        <i className="lb-c s-left" />
        {he ? 'נשאר' : 'left'}
      </span>
      <span>
        <i className="lb-c s-fading" />
        {he ? 'דוהה' : 'fading'}
      </span>
      {hand && (
        <span data-lb-legend-hand="1">
          <i className="lb-c s-left h-L" />
          {he ? 'נשארה יד אחת' : 'one hand left'}
        </span>
      )}
      {now && (
        <span>
          <i className="lb-tri" />
          {he ? 'נסגר בסשן הזה' : 'closed this session'}
        </span>
      )}
      {placed && (
        <span data-lb-legend-placed="1">
          <i className="lv-marker hollow lb-lg-placed" aria-hidden="true" />
          <LevelText k="placedLegend" lang={lang} />
        </span>
      )}
      {ahead && <AheadLegend lang={lang} />}
      {closed && (
        <span data-lb-legend-closed="1">
          <LockIcon size={13} />
          {he ? (
            <>
              {'סגור עד השלב ב־'}
              <bdi dir="ltr">Harmony</bdi>
            </>
          ) : (
            'closed until its Harmony step'
          )}
        </span>
      )}
      {unit !== null && <span className="lb-u">{unit ?? (he ? 'בלוק = תת־תחום, משבצת = סולם' : 'block = sub-area, cell = key')}</span>}
    </div>
  );
}

/** Keys as a list (owner rule: no isolate may hold a list): every key its own <bdi dir="ltr">, the commas and the "+3" /
 *  "ועוד 3" outside the isolates, so the order and the punctuation follow the line's own language. */
const keyList = (keys: readonly KeyRef[], lang: Lang = 'en') => <KeyNames names={keys.map(keyLabel)} lang={lang} max={KEYS_IN_GAP} className="lb-keys" />;

function gapWords(g: BarGap, bar: AreaBar, lang: Lang, pieceName?: (key: string) => string): ReactNode {
  const he = lang === 'he';
  const seg = g.seg;
  if (seg.kind === 'check') return <LevelText k="levelCheck" lang={lang} vars={{ n: bar.next }} />;
  if (seg.kind === 'pieces') {
    if (g.piece) {
      const almost = (g.left[0]?.u ?? 0) >= 0.85;
      return (
        <>
          <span dir="auto">{pieceName ? pieceName(g.piece) : pieceNameOf(g.piece, lang)}</span>
          {almost && <small className="lb-almost">{he ? ' (כמעט)' : ' (almost)'}</small>}
        </>
      );
    }
    return <LevelText k="addPiece" lang={lang} vars={{ n: bar.next }} />;
  }
  const name = subName(seg.sub, lang);
  if (!g.left.length)
    return (
      <>
        {he ? 'ניסיון אחד שומר על ' : 'one take keeps '}
        {name}
        {seg.kind === 'keys' && <> {keyList(g.fading.map((c) => c.key!), lang)}</>}
      </>
    );
  if (seg.kind === 'keys' && g.hand)
    return (
      <>
        <SubName sub={seg.sub} hand={g.hand} lang={lang} />{' '}
        {keyList(g.left.map((c) => c.key!), lang)}
      </>
    );
  return seg.kind === 'keys' ? (
    <>
      {name} {keyList(g.left.map((c) => c.key!), lang)}
    </>
  ) : (
    name
  );
}

/** A piece's name for the gap line: the library title in the UI language, else the stored piece's own title. */
export function pieceNameOf(key: string, lang: Lang, pieces: readonly RepPieceLike[] = progressStores().pieces ?? []): string {
  const lib = libraryIdOf(key);
  const it = lib ? libraryItem(lib) : undefined;
  if (it) return it.title[lg(lang)] || it.title.en;
  const sp = pieces.find((p) => p.id === key) as (RepPieceLike & { piece?: { title?: string } }) | undefined;
  return sp?.piece?.title ?? key;
}

/** One short line under a bar: closest gaps first (the current sub-area's first), each a link to that drill. */
export function GapLine({ bar, cur, lang, open, pieceName, max = GAPS_ON_LINE }: { bar: AreaBar; cur?: string | null; lang: Lang; open?: BarOpen; pieceName?: (key: string) => string; max?: number }) {
  const he = lang === 'he';
  const all = barGaps(bar, cur);
  if (!all.length) return null;
  // a gap whose step waits for its Harmony step: its own box under the line (lock, its name, "Needs:"), one tap opens it
  const closedOf = (g: BarGap) => (g.target && open?.closed ? open.closed(g.target.levelId) : null);
  const firstClosed = all.slice(0, max).find((g) => closedOf(g));
  const gaps = firstClosed ? all.filter((g) => g !== firstClosed) : all;
  const shown = gaps.slice(0, firstClosed ? max - 1 : max);
  const rest = gaps.length - shown.length;
  const box = firstClosed ? <ClosedGap g={firstClosed} c={closedOf(firstClosed)!} bar={bar} lang={lang} /> : null;
  if (!shown.length) return box;
  const act = (g: BarGap): (() => void) | null => {
    if (g.seg.kind === 'pieces') return open?.piece ? () => open.piece!(g.piece ?? null) : null;
    return g.target && open?.drill ? () => open.drill!(g.target!) : null;
  };
  return (
    <>
    <p className="lb-gap" data-lb-gaps={gaps.length}>
      <b>{he ? 'נשאר:' : 'Left:'}</b>{' '}
      {shown.map((g, i) => {
        const go = act(g);
        const words = gapWords(g, bar, lang, pieceName);
        return (
          <span key={`${g.seg.id}-${g.piece ?? i}-${g.hand ?? ''}`}>
            {i > 0 && ' · '}
            {go ? (
              <button
                type="button"
                className="lb-link"
                data-lb-gap={g.seg.id}
                data-gap-target={g.target ? `${g.target.levelId}@${g.target.key}${g.target.minor ? 'm' : ''}` : undefined}
                data-lb-piece={g.seg.kind === 'pieces' ? (g.piece ?? 'add') : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  go();
                }}
              >
                {words}
              </button>
            ) : (
              <span className="lb-gi" data-lb-gap={g.seg.id}>
                {words}
              </span>
            )}
          </span>
        );
      })}
      {rest > 0 && <span className="lb-more">{he ? <> · ועוד <bdi>{rest}</bdi></> : <> · +{rest}</>}</span>}
    </p>
    {box}
    </>
  );
}

/** Does the gap line show a closed step's box (its legend entry)? */
export const barHasClosed = (bar: AreaBar, cur: string | null | undefined, open: BarOpen | undefined): boolean =>
  !!open?.closed && barGaps(bar, cur).slice(0, GAPS_ON_LINE).some((g) => !!g.target && !!open.closed!(g.target.levelId));

/** The closed gap's box: "For Level 4: Charleston on shells" over "Needs: Shells on ii–V–I"; the whole box opens it. */
function ClosedGap({ g, c, bar, lang }: { g: BarGap; c: ClosedBy; bar: AreaBar; lang: Lang }) {
  const name = stepShortName(g.target!.levelId);
  return (
    <button type="button" className="lb-closed" onClick={(e) => (e.preventDefault(), e.stopPropagation(), openStep(c.open))} data-lb-closed={g.target!.levelId} data-closed-open={c.open}>
      <LockIcon size={16} />
      <span>
        {lang === 'he' ? `לרמה ${bar.next}: ` : `For Level ${bar.next}: `}
        {name && (
          <b dir="auto">
            <BidiText text={name[lang]} />
          </b>
        )}
        <NeedsLine c={c} lang={lang} />
      </span>
    </button>
  );
}

/** "5 left" / "נשארו 5" (never a zero: a fading-only bar says how many fade). */
function LeftCount({ bar, lang }: { bar: AreaBar; lang: Lang }) {
  const he = lang === 'he';
  if (bar.left > 0) return <span className="lb-end" data-lb-count={bar.left}>{he ? (bar.left === 1 ? <>נשאר <bdi>1</bdi></> : <>נשארו <bdi>{bar.left}</bdi></>) : `${bar.left} left`}</span>;
  if (bar.fading > 0) return <span className="lb-end" data-lb-count={0}>{he ? <><bdi>{bar.fading}</bdi> דוהים</> : `${bar.fading} fading`}</span>;
  return null;
}

/** The head: area name, its level · to Level N+1, and the count. */
export function BarHead({ course, bar, lang, state, end }: { course: CourseId; bar: AreaBar; lang: Lang; /** Said in place of a level the area does not have ("Not yet checked"). */ state?: string; end?: ReactNode }) {
  return (
    <div className="lb-h">
      <span className="lb-an">
        <AxisName course={course} axis={bar.area} />
      </span>
      <span className="lb-lvl">
        {bar.placed !== undefined ? (
          <>
            <PlacedLevel n={bar.placed} lang={lang} />
            {' · '}
          </>
        ) : bar.level === null ? (
          state && `${state} · `
        ) : (
          <>
            <LevelName n={bar.level} lang={lang} />
            {' · '}
          </>
        )}
        <LevelText k="toLevel" lang={lang} vars={{ n: bar.next }} />
      </span>
      {end === undefined ? <LeftCount bar={bar} lang={lang} /> : end}
    </div>
  );
}

/** The sub-areas the next level does not need yet, each its own faint row: "Odd meters · from Level 6" (owner 2026-12-14,
 *  engine/subAreas.ts aheadOf). Never a block, a cell or a gap: practice there still counts, nothing is missing. */
export function AheadRows({ ahead, lang }: { ahead: readonly { sub: PianoSubId; first: number }[]; lang: Lang }) {
  if (!ahead.length) return null;
  return (
    <ul className="lb-ahead" data-lb-ahead={ahead.length}>
      {ahead.map((a) => (
        <li key={a.sub} data-lb-ahead-sub={a.sub}>
          {subName(a.sub, lang)}
          <AheadTag first={a.first} lang={lang} />
        </li>
      ))}
    </ul>
  );
}
/** Does any bar hold an ahead row (the legend then shows that mark)? */
export const barHasAhead = (row: AreaRow): boolean => aheadOfRow(row).length > 0;

/** Does a bar hold a cell that misses one hand only (the legend then shows that mark)? */
export const barHasHand = (bar: AreaBar | undefined): boolean => !!bar && bar.segs.some((s) => s.cells.some((c) => !!c.hand));

/** The closed cells of a row since a session start (`seg:cell` keys). */
export const closedKeys = (bar: AreaBar | undefined, since: number | null | undefined): Set<string> => new Set(bar && since ? closedSince(bar, since).map((x) => cellKey(x.seg, x.cell)) : []);

/** One area's card: head, bar, the one gap line, the legend; `below` (the course line) under it. */
export function AreaBarCard({ row, lang, cur, since, open, pieceName, gap = true, legend = true, unit, below, big, onCheck }: { /** The Level check segment opens the area's test (SPEC-LEVEL-TEST-ADAPTIVE §2.3). */ onCheck?: () => void; row: AreaRow; lang: Lang; cur?: string | null; since?: number | null; open?: BarOpen; pieceName?: (key: string) => string; gap?: boolean; legend?: boolean; unit?: ReactNode; below?: ReactNode; big?: ReactNode }) {
  const bar = row.levelBar;
  if (!bar) return null;
  const closed = closedKeys(bar, since);
  return (
    <section className="lb-card" data-level-bar={bar.area} data-lb-next={bar.next} data-lb-left={bar.left}>
      <BarHead course={row.course} bar={bar} lang={lang} end={big ? null : undefined} />
      {big}
      <BarSegs bar={bar} cur={cur} lang={lang} closed={closed} labels={bar.segs.length > 1 || bar.segs[0]?.kind !== 'pieces'} onCheck={onCheck} />
      {gap && <GapLine bar={bar} cur={cur} lang={lang} open={open} pieceName={pieceName} />}
      <AheadRows ahead={bar.ahead} lang={lang} />
      {legend && <BarLegend lang={lang} now={closed.size > 0} unit={unit} hand={barHasHand(bar)} placed={bar.placed !== undefined} ahead={barHasAhead(row)} closed={gap && barHasClosed(bar, cur, open)} />}
      {below}
    </section>
  );
}

/** The course's next level as a small line: "Piano · course level · Level 3 · 4 of 6 areas for Level 4". */
export function CourseLine({ view, lang }: { view: CourseViewModel; lang: Lang }) {
  const c = courseOf(view.course);
  const bar = courseBarOf(view);
  const lv = view.interim ? null : view.level.level;
  return (
    <p className="lb-course" data-lb-course={lv ?? ''}>
      <i className="lb-dot" aria-hidden="true" />
      <span>
        <LevelText k="courseKicker" lang={lang} vars={{ course: c.short[lg(lang)] }} />
        {lv !== null && (
          <>
            {' · '}
            <b>
              <LevelName n={lv} lang={lang} />
            </b>
          </>
        )}
        {bar && (
          <>
            {' · '}
            {bar.have > 0 ? <LevelText k="areasFor" lang={lang} vars={{ have: bar.have, need: bar.need, n: bar.next }} /> : <LevelText k="areasNeed" lang={lang} vars={{ need: bar.need, n: bar.next }} />}
          </>
        )}
      </span>
    </p>
  );
}

/** The course bar: one block per area, one cell per required sub-area; a dashed mark where enough areas are reached. */
export function CourseBarCard({ view, lang, legend = true, next: step }: { view: CourseViewModel; lang: Lang; legend?: boolean; /** The one next step (engine/nextStep.ts); null where the screen already names it. */ next: TrackNext | null }) {
  const he = lang === 'he';
  const lv = view.interim ? null : view.level.level;
  const cb = courseBarOf(view);
  // with no course level yet the bar leads to the first one (courseBarOf's fallback: Level 1)
  const next = cb?.next ?? (lv ?? 0) + 1;
  const areas = courseBar(view.areas, next - 1);
  if (!areas.length || view.interim) return null;
  const need = cb?.need ?? 0;
  const there = areas.filter((a) => a.there).length;
  const c = courseOf(view.course);
  return (
    <section className="lb-card lb-course-card" data-course-bar={areas.length} data-lb-next={next}>
      <div className="lb-h">
        <span className="lb-an">
          <LevelText k="courseKicker" lang={lang} vars={{ course: c.short[lg(lang)] }} />
        </span>
        <span className="lb-lvl">
          {view.placed !== undefined ? (
            <>
              <PlacedLevel n={view.placed} lang={lang} />
              {' · '}
            </>
          ) : view.partial ? (
            <>
              <PartialPlaced p={view.partial} lang={lang} />
              {' · '}
            </>
          ) : lv !== null && (
            <>
              <LevelName n={lv} lang={lang} />
              {' · '}
            </>
          )}
          <LevelText k="toLevel" lang={lang} vars={{ n: next }} />
        </span>
        {need > 0 && there > 0 && (
          <span className="lb-end">
            <LevelText k="count" lang={lang} vars={{ n: there, m: need }} />
          </span>
        )}
      </div>
      <div className="lb-segs lb-many lb-coursesegs">
        {areas.map((a, i) => (
          [
            i === Math.ceil(areas.length / 2) ? <i key={`br-${a.area}`} className="lb-br" aria-hidden="true" /> : null,
            <div key={a.area} className={`lb-seg${need > 0 && i === need ? ' thr' : ''}`} style={{ flexGrow: Math.max(2, a.cells.length) }} data-lb-seg={a.area}>
              <div className="lb-cells">
                {a.cells.map((m, j) => (
                  <i key={j} className={`lb-c s-${m}`} data-lb-mark={m} />
                ))}
              </div>
              <span className="lb-sl">
                <AxisName course={view.course} axis={a.area} />
              </span>
            </div>,
          ]
        ))}
      </div>
      {step?.doNext && (
        <p className="lb-gap">
          <b>{he ? 'הצעד הבא:' : 'Next step:'}</b> <NextStepName next={step} lang={lang} />
        </p>
      )}
      {legend && <BarLegend lang={lang} unit={he ? 'בלוק = תחום, משבצת = תת־תחום' + (need ? ' · קו מקווקו: כמה תחומים צריך' : '') : 'block = area, cell = sub-area' + (need ? ' · dashed: areas needed' : '')} />}
    </section>
  );
}

/** "By area ▾": the areas a session touches, closest first, each a compact bar (ready keys merged into one run). */
export function ByAreaRows({ rows, lang, since, defaultOpen = false }: { rows: readonly AreaRow[]; lang: Lang; since?: number | null; defaultOpen?: boolean }) {
  const he = lang === 'he';
  const [open, setOpen] = useState(defaultOpen);
  const list = rows.filter((r) => r.levelBar).sort((a, b) => a.levelBar!.left - b.levelBar!.left || a.levelBar!.cells - b.levelBar!.cells);
  if (!list.length) return null;
  const anyNow = list.some((r) => closedKeys(r.levelBar, since).size > 0);
  return (
    <div className={`lb-by${open ? ' open' : ''}`} data-lb-by={open ? 'open' : 'closed'}>
      <button type="button" className="lb-disc" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-lb-by-toggle="1">
        <b>{he ? 'לפי תחום' : 'By area'}</b>
        <small>
          {' · '}
          {open ? (he ? 'הקרוב ביותר קודם' : 'closest first') : he ? <><bdi>{list.length}</bdi> תחומים בסשן הזה</> : `${list.length} ${list.length === 1 ? 'area' : 'areas'} in this session`}
        </small>
        <span className="lb-chv" aria-hidden="true">
          <Icon k={open ? 'up' : 'down'} size={18} />
        </span>
      </button>
      {open && (
        <div className="lb-by-body">
          {list.map((r, i) => {
            const closed = closedKeys(r.levelBar, since);
            return (
              <div key={r.area} className={`lb-ba${i === 0 ? ' top1' : ''}${closed.size ? ' moved' : ''}`} data-lb-row={r.area} data-lb-moved={closed.size || undefined}>
                <span className="lb-nm">
                  <b>
                    <AxisName course={r.course} axis={r.area} />
                  </b>
                  <small>
                    <LevelText k="toLevel" lang={lang} vars={{ n: r.levelBar!.next }} />
                  </small>
                </span>
                <BarSegs bar={r.levelBar!} lang={lang} closed={closed} merge labels={false} compact />
                <LeftCount bar={r.levelBar!} lang={lang} />
              </div>
            );
          })}
          <BarLegend lang={lang} now={anyNow} hand={list.some((r) => barHasHand(r.levelBar))} placed={list.some((r) => r.levelBar!.placed !== undefined)} unit={he ? 'רצף מלא = סולמות מוכנים, כל משבצת ריקה = סולם אחד' : 'solid run = keys ready, each open cell = one key'} />
        </div>
      )}
    </div>
  );
}

/** The exit's one line on what this session advanced: "You closed G♯m. E♭m left." (By topic, `cur` = the sub-area),
 *  or "You closed F in 6 sub-areas. Still left in F: Melody with chords." (By key, `inKey`). Null when there is nothing. */
export function AdvanceLine({ rows, since, lang, cur, inKey: k, open }: { rows: readonly AreaRow[]; since: number; lang: Lang; cur?: PianoSubId | null; inKey?: KeyRef | null; open?: BarOpen }) {
  const he = lang === 'he';
  const bars = rows.map((r) => r.levelBar).filter((b): b is AreaBar => !!b);
  if (!bars.length) return null;
  if (k) {
    const closedSubs = new Set<string>();
    const leftSubs: { seg: BarSeg; cell: BarCell }[] = [];
    for (const b of bars) {
      for (const x of closedSince(b, since)) if (x.cell.key && sameKey(x.cell.key, k)) closedSubs.add(x.seg.id);
      for (const seg of b.segs) for (const c of seg.cells) if (c.key && sameKey(c.key, k) && c.mark === 'left') leftSubs.push({ seg, cell: c });
    }
    if (!closedSubs.size && !leftSubs.length) return null;
    const kb = <bdi dir="ltr">{keyLabel(k)}</bdi>;
    const n = closedSubs.size;
    return (
      <div className="lb-adv" data-lb-adv={n}>
        {n > 0 && <p>{he ? (n === 1 ? <>סגרתם את {kb} בתת־תחום אחד.</> : <>סגרתם את {kb} ב־<bdi>{n}</bdi> תתי־תחומים.</>) : <>You closed {kb} in {n} {n === 1 ? 'sub-area' : 'sub-areas'}.</>}</p>}
        {leftSubs.length > 0 && (
          <small>
            {he ? <>{leftSubs.length === 1 ? 'עוד נשאר' : 'עוד נשארו'} ב־{kb}: </> : <>Still left in {kb}: </>}
            {leftSubs.slice(0, 3).map((x, i) => (
              <span key={x.seg.id}>
                {i > 0 && ', '}
                {x.cell.target && open?.drill ? (
                  <button type="button" className="lb-link" onClick={() => open.drill!(x.cell.target!)} data-lb-adv-gap={x.seg.id}>
                    {subName(x.seg.sub, lang)}
                  </button>
                ) : (
                  subName(x.seg.sub, lang)
                )}
              </span>
            ))}
            {leftSubs.length > 3 && (he ? <> ועוד <bdi>{leftSubs.length - 3}</bdi></> : ` +${leftSubs.length - 3}`)}
          </small>
        )}
      </div>
    );
  }
  // By topic: the practised sub-area's segment (else every segment of the area)
  const bar = bars.find((b) => b.segs.some((s) => s.id === cur)) ?? bars[0];
  const segs = bar.segs.filter((s) => !cur || s.id === cur);
  const closed = closedSince(bar, since).filter((x) => segs.includes(x.seg));
  const left = segs.flatMap((s) => s.cells.filter((c) => c.mark === 'left').map((c) => ({ seg: s, cell: c })));
  if (!closed.length && !left.length) return null;
  const names = (xs: { seg: BarSeg; cell: BarCell }[]) => (xs.every((x) => x.cell.key) ? keyList(xs.map((x) => x.cell.key!), lang) : <>{[...new Set(xs.map((x) => x.seg.sub))].map((sb, i) => <span key={sb ?? i}>{i > 0 && latinSep(lang)}{subName(sb, lang)}</span>)}</>);
  const first = left[0];
  // how many are left, for the Hebrew verb ("נשאר E♭m" / "נשארו E♭m, F"): the keys, else the distinct sub-areas
  const leftN = first ? (left.every((x) => x.cell.key) ? left.length : new Set(left.map((x) => x.seg.sub)).size) : 0;
  const leftEl = first ? (first.cell.target && open?.drill ? <button type="button" className="lb-link" onClick={() => open.drill!(first.cell.target!)} data-lb-adv-gap={first.seg.id}>{names(left)}</button> : names(left)) : null;
  return (
    <div className="lb-adv" data-lb-adv={closed.length}>
      <p>
        {closed.length > 0 && <>{he ? 'סגרתם את ' : 'You closed '}{names(closed)}. </>}
        {leftEl && (closed.length > 0 ? (he ? <>{leftN === 1 ? 'נשאר' : 'נשארו'} {leftEl}.</> : <>{leftEl} left.</>) : he ? <>{leftN === 1 ? 'עוד נשאר' : 'עוד נשארו'}: {leftEl}</> : <>Still left: {leftEl}</>)}
        {!leftEl && closed.length > 0 && cur && (he ? <>{subName(cur, lang)} מוכן.</> : <>{subName(cur, lang)} ready.</>)}
      </p>
      <small>
        <LevelText k="towardIn" lang={lang} vars={{ n: bar.next }} />
        {/* Hebrew: the phrase ends in "ב־" (maqaf), the name follows it without a space */}
        {lang === 'he' ? '' : ' '}
        <AxisName course={rows[0].course} axis={bar.area} />
        {cur && <> · {subName(cur, lang)}</>}
      </small>
    </div>
  );
}

/** A small step chart of an area's level over the learner's sessions (LTR like every chart), the next level dashed. */
export function LevelSteps({ pts, sessions, level, w = 72, h = 24 }: { pts: [number, number][]; sessions: number; level: number | null; w?: number; h?: number }) {
  if (!pts.length || level === null) return null;
  const X = Math.max(1, sessions - 1, ...pts.map((p) => p[0]));
  const Y1 = Math.max(level + 1, 3);
  const px = (x: number) => 2 + (x / X) * (w - 8);
  const py = (y: number) => h - 3 - (y / Y1) * (h - 7);
  let d = `M${px(pts[0][0])},${py(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += ` H${px(pts[i][0])} V${py(pts[i][1])}`;
  d += ` H${px(X)}`;
  return (
    <svg className="lb-spark" direction="ltr" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" data-lb-steps={pts.length}>
      <line x1="2" x2={w - 2} y1={py(level + 1)} y2={py(level + 1)} className="lb-spark-next" />
      <path d={d} className="lb-spark-line" />
      <circle cx={px(X)} cy={py(level)} r="2.6" className="lb-spark-dot" />
    </svg>
  );
}

/** Step-chart data for every row: the level-ups mapped onto the course's session starts. */
export function stepsOf(view: CourseViewModel, sessionStarts: readonly number[]): Map<string, [number, number][]> {
  return new Map(view.areas.map((r) => [r.area, levelSteps(view.levelUps, r.area, sessionStarts, r.level)]));
}

/** The honest pace line, in sessions, never a date: the two nearest areas at the learner's own sessions per level. Null
 *  until two level-ups give a pace (PACE_MIN_RISES). */
export function PaceLine({ view, lang, sessionStarts }: { view: CourseViewModel; lang: Lang; sessionStarts: readonly number[] }) {
  const he = lang === 'he';
  const per = sessionsPerLevel(view.levelUps, sessionStarts);
  if (per === null) return null;
  const near = view.areas
    .filter((r) => r.levelBar && r.level !== null)
    .map((r) => ({ r, k: sessionsToNext(r.levelBar!, per) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, 2);
  if (!near.length) return null;
  return (
    <p className="lb-pace" data-lb-pace={per}>
      {he ? 'בקצב שלך, ' : 'At your pace, '}
      {near.map((x, i) => (
        <span key={x.r.area}>
          {i > 0 && (he ? ', ו' : ', ')}
          <b>
            <LevelText k={x.k === 1 ? 'paceTo1' : 'paceTo'} lang={lang} vars={{ k: x.k, n: x.r.levelBar!.next }} />
          </b>
          {he ? '' : ' '}
          <AxisName course={view.course} axis={x.r.area} />
        </span>
      ))}
      .{' '}
      <small>{he ? 'לפי העליות שלך עד עכשיו. בלי תאריכים: זה זז עם התרגול שלך.' : 'From your own rises so far. No dates: it moves with your practice.'}</small>
    </p>
  );
}

/** The course's practice sessions (≥ 2 h apart), oldest first, as start times: every take, every stored pass record and
 *  every level-up (a learner whose items live on another device still has the records). */
export function sessionStartsOf(view: CourseViewModel, items: Record<string, ItemState>, pieces: readonly RepPieceLike[] = []): number[] {
  const takes: { at: string | number }[] = [...practiceTakesOf(view.course, items, pieces)];
  for (const r of view.areas) {
    for (const p of r.persist?.passes ?? []) takes.push({ at: p.at });
    for (const sg of r.levelBar?.segs ?? []) for (const c of sg.cells) if (c.at !== null) takes.push({ at: c.at });
  }
  for (const u of view.levelUps) takes.push({ at: u.at });
  return sessionsOf(takes).map((x) => x.start);
}
