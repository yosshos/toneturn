// The one frame of Repertoire (owner-approved mockup 2026-12-24, layout A): the same parts in the same places on both tabs, the
// classical library (ClassicalLibrary.tsx) and the tunes (Repertoire.tsx), and in every course that has the screen. From the top:
// the head (tabs, search, Add), one low strip (the level with what is left, beside the pieces in progress), one row that chooses
// what the list shows (My pieces, then the levels; the filters at its end), and the list in two columns side by side. A phone has the
// same parts one under the other. The hosts give the content; what a tap on the level opens is the level card (RepLevels.tsx).
// Styles: src/repertoire.css `.rf*`.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { levelLabel } from '../engine/levelLabel';
import { pieceNeedOf } from '../engine/repLadder';
import { standardById } from '../engine/standardsLib';
import { Icon } from './icons';
import { LevelMark } from './LevelMark';
import { LineIcon } from './LineIcon';
import { InlineLevel, needKindText } from './pieceNeed';
import { ReportButton } from './ReportProblem';
import type { RepSubRow, repTabLevels } from './RepShelf';
import { BetaPill, Bar, Button, Chip, IconButton, Rows, Segmented, Tap } from './kit';
import { Input } from './kit/exercise';
import '../repertoire.css';

type Lang = 'en' | 'he';
type Data = Record<`data-${string}`, string | number | undefined>;
export type RepLv = ReturnType<typeof repTabLevels>;

/** Wide enough for the two columns: the strip side by side, the search in the head. */
export function useFrameWide(): boolean {
  const q = '(min-width: 900px)';
  const [w, setW] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const m = matchMedia(q);
    const on = () => setW(m.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, []);
  return w;
}

// ───────── the level ─────────

/** The ring: the share of what the next level takes that already counts; the numeral of the level inside (before any level, the
 *  one worked toward, pale). `n` null: no numeral (a goal's ring). */
function Ring({ n, pale, share, size }: { n: number | null; pale?: boolean; share: number; size: number }) {
  const r = size / 2 - 4;
  const C = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, share));
  return (
    <span className={`rf-ring${pale ? ' pale' : ''}`} aria-hidden="true">
      <svg width={size} height={size}>
        <circle className="t" cx={size / 2} cy={size / 2} r={r} strokeWidth={6} />
        {v > 0 && <circle className="f" cx={size / 2} cy={size / 2} r={r} strokeWidth={6} strokeDasharray={`${v * C} ${C}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
      </svg>
      {n === null ? <LineIcon k="rep" size={24} /> : <LevelMark n={n} size={size - 24} />}
    </span>
  );
}

/** What one sub-area still needs, counted ("2 more pieces", "1 étude"). A named condition ("a piece in another key") stands here only
 *  when it is all that is left; the level card holds every one. */
export function leftWords(s: Pick<RepSubRow, 'sub' | 'shelf'>, lang: Lang): string {
  const he = lang === 'he';
  const n = pieceNeedOf(s.shelf);
  if (!n) return '';
  const left = n.need - n.have;
  if (left <= 0) return needKindText(n.kind, n, lang, s.sub);
  const more = n.have > 0;
  if (!he) {
    const w = s.sub === 'pieces' ? 'piece' : s.sub === 'etudes' ? 'étude' : 'tune';
    return `${left} ${more ? 'more ' : ''}${w}${left === 1 ? '' : 's'}`;
  }
  const one = s.sub === 'pieces' ? 'יצירה אחת' : s.sub === 'etudes' ? 'אטיוד אחד' : 'שיר אחד';
  const many = s.sub === 'pieces' ? 'יצירות' : s.sub === 'etudes' ? 'אטיודים' : 'שירים';
  return `${more ? 'עוד ' : ''}${left === 1 ? one : `${left} ${many}`}`;
}
/** "For Level 2: 2 more pieces, 1 étude": one line of what is left, a line per level when the sub-areas work toward different ones. */
function Left({ subs, bare, lang }: { subs: readonly RepSubRow[]; /** The heading already names the level. */ bare: boolean; lang: Lang }) {
  const he = lang === 'he';
  const by = new Map<number, string[]>();
  for (const s of subs) {
    const n = pieceNeedOf(s.shelf);
    if (n) by.set(n.target, [...(by.get(n.target) ?? []), leftWords(s, lang)]);
  }
  return (
    <span className="rf-left" data-rep-left={[...by.keys()].join(' ')}>
      {[...by].map(([t, xs]) => (
        <span key={t}>
          {bare && by.size === 1 ? (
            he ? 'נשאר: ' : 'Still to learn: '
          ) : (
            <>
              {he ? 'ל' : 'For '}
              <InlineLevel n={t} lang={lang} />
              {': '}
            </>
          )}
          {xs.join(', ')}
        </span>
      ))}
    </span>
  );
}

function LevelPart({ lv, lang, narrow, onOpen }: { lv: NonNullable<RepLv>; lang: Lang; narrow: boolean; onOpen: () => void }) {
  const he = lang === 'he';
  const slots = lv.subs.flatMap((s) => s.slots);
  const toward = towardLevel(lv);
  const n = lv.placed ?? lv.level;
  return (
    <Tap className="rf-panel rf-lv" onClick={onOpen} data-rep-level-open={lv.level ?? ''} data-rep-you={lv.level ?? undefined}>
      <Ring n={n ?? toward ?? 0} pale={n === null} share={slots.length ? slots.filter((x) => x === 'done').length / slots.length : 0} size={narrow ? 60 : 72} />
      <span className="rf-lv-tx">
        <b>
          {n === null && toward ? (
            <>
              {he ? 'בדרך ל' : 'On the way to '}
              <InlineLevel n={toward} lang={lang} />
            </>
          ) : (
            levelLabel(n ?? 0, lang)
          )}
        </b>
        <Left subs={lv.subs} bare={n === null && !!toward} lang={lang} />
      </span>
      <LineIcon k="chev" size={16} className="rf-go" />
    </Tap>
  );
}

/** The level as the strip shows it: undefined while it is read, null where the tab has neither a level nor a next one to say. */
export const levelShown = (lv: RepLv | undefined): RepLv | undefined => (lv && lv.level === null && lv.placed === undefined && !lv.subs.some((s) => s.shelf) ? null : lv);

/** The level the learner works toward in this tab: the lower next level of the sub-areas that hold it; none above the top. */
export function towardLevel(lv: RepLv | undefined): number | null {
  if (!lv) return null;
  const ts = lv.subs.filter((s) => s.holds).flatMap((s) => (s.shelf ? [s.shelf.target] : []));
  return ts.length ? Math.min(...ts) : null;
}

// ───────── in progress ─────────

export interface FrameCard {
  id: string;
  icon: ReactNode;
  title: ReactNode;
  /** The share learned (0 to 1); none: a tune has none to show. */
  share?: number | null;
  line: ReactNode;
  /** The press in words ("Continue Minuet in G"). */
  label: string;
  onOpen: () => void;
  data?: Data;
}
/** A title without its trailing bracket ("Melody (Album for the Young, No. 1)"): the card's short name. */
export const shortTitle = (t: string): string => t.replace(/\s*\([^)]*\)\s*$/, '') || t;

function Cards({ head, cards }: { head: ReactNode; cards: readonly FrameCard[] }) {
  return (
    <section className="rf-panel rf-cont" data-rep-progress={cards.length}>
      <h2 className="rf-h">{head}</h2>
      <div className="rf-cs">
        {cards.map((c) => (
          <Tap key={c.id} className="rf-c" aria-label={c.label} onClick={c.onOpen} {...c.data}>
            {c.icon}
            <span className="rf-c-tx">
              <b>{c.title}</b>
              {c.share !== undefined && c.share !== null && <Bar value={c.share} label={c.label} />}
              <small>{c.line}</small>
            </span>
          </Tap>
        ))}
      </div>
    </section>
  );
}

const KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
/** A tune's home key as its icon (a tune has no portrait, and the key is the first thing a player asks); a note where it names none. */
export function KeyTile({ std }: { std?: string }) {
  const home = std ? standardById(std)?.home : undefined;
  return (
    <span className="rf-key" aria-hidden="true">
      {home ? <bdi dir="ltr">{`${KEYS[home.key]}${home.minor ? 'm' : ''}`}</bdi> : <LineIcon k="note" size={20} />}
    </span>
  );
}
export const NextTile = () => (
  <span className="rf-key rf-key-go" aria-hidden="true">
    <LineIcon k="next" size={20} />
  </span>
);

// ───────── the list ─────────

export interface FrameHalf {
  key: string;
  name: string;
  /** Beside the count ("≈ ABRSM 1", "chords only"). */
  note?: ReactNode;
  rows: readonly ReactNode[];
  /** Rows folded into one that opens (the exercises too short to count for a level). */
  fold?: { label: ReactNode; rows: readonly ReactNode[] };
}
/** What a column shows first; the rest under "Show all N". */
export const FIRST_ROWS = 8;

/** The list of what was chosen: two halves side by side (a phone: one, switched); a single list runs over the two columns, read across. */
export function RepCols({ lang, narrow, halves, end }: { lang: Lang; narrow: boolean; halves: readonly FrameHalf[]; /** At the end of the columns' heading line. */ end?: ReactNode }) {
  const he = lang === 'he';
  const [all, setAll] = useState<readonly string[]>([]);
  const [open, setOpen] = useState<readonly string[]>([]);
  const [half, setHalf] = useState('');
  const hs = halves.filter((h) => h.rows.length || h.fold?.rows.length);
  const flip = (set: (f: (x: readonly string[]) => readonly string[]) => void, k: string) => set((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));
  const col = (h: FrameHalf, o: { rows?: readonly ReactNode[]; first?: number; head?: boolean; last?: ReactNode } = {}) => {
    const rows = o.rows ?? h.rows;
    const first = o.first ?? FIRST_ROWS;
    const full = all.includes(h.key) || h.rows.length <= first * (o.rows ? 2 : 1) + 1;
    const unfolded = open.includes(h.key);
    return (
      <div className="rf-col" key={`${h.key}${o.rows && !o.head ? '2' : ''}`} data-rep-col={h.key}>
        {!narrow && (
          <h3>
            {o.head === false ? null : (
              <>
                {h.name}{' '}
                <small>
                  <span className="k-num">{h.rows.length + (h.fold?.rows.length ?? 0)}</span>
                  {h.note && <> · {h.note}</>}
                </small>
              </>
            )}
            {o.last}
          </h3>
        )}
        <Rows>
          {full ? rows : rows.slice(0, first)}
          {h.fold && h.fold.rows.length > 0 && o.head !== false && (
            <Tap className="rf-fold" aria-expanded={unfolded} onClick={() => flip(setOpen, h.key)} data-rep-fold={h.fold.rows.length}>
              <span>{h.fold.label}</span>
              <LineIcon k="down" size={16} />
            </Tap>
          )}
          {unfolded && o.head !== false && h.fold?.rows}
        </Rows>
        {h.rows.length > first * (o.rows ? 2 : 1) + 1 && o.head !== false && (
          <Button size="sm" variant="ghost" block onClick={() => flip(setAll, h.key)} aria-expanded={full} data-library-more={h.key}>
            {full ? (he ? 'פחות' : 'Show fewer') : he ? `הצגת כל ה־${h.rows.length}` : `Show all ${h.rows.length}`}
          </Button>
        )}
      </div>
    );
  };
  if (!hs.length) return null;
  if (narrow) {
    const cur = hs.find((h) => h.key === half) ?? hs[0];
    return (
      <>
        {hs.length > 1 && <Segmented size="sm" label={he ? 'סוג' : 'Kind'} value={cur.key} onChange={setHalf} options={hs.map((h) => ({ id: h.key, label: `${h.name} · ${h.rows.length + (h.fold?.rows.length ?? 0)}` }))} data-rep-halves={hs.length} />}
        {col(cur)}
      </>
    );
  }
  if (hs.length === 1) {
    const h = hs[0];
    return (
      <div className="rf-cols">
        {col(h, { rows: h.rows.filter((_, i) => i % 2 === 0), head: true })}
        {h.rows.length > 1 || end ? col(h, { rows: h.rows.filter((_, i) => i % 2 === 1), head: false, last: end }) : null}
      </div>
    );
  }
  return <div className="rf-cols">{hs.map((h, i) => col(h, { last: i === hs.length - 1 ? end : undefined }))}</div>;
}

// ───────── the frame ─────────

export interface FrameGroup {
  id: string;
  /** Its whole name (also the chip's when it is the one on show); `short` stands on the chip otherwise ("2"). */
  name: string;
  short?: string;
  data?: Data;
}
export interface FrameFilter {
  id: string;
  label: string;
  on: boolean;
  onOpen: () => void;
  data?: Data;
}
export interface RepFrameProps {
  lang: Lang;
  narrow: boolean;
  /** The screen's own attributes. */
  attrs?: Data;
  title: string;
  beta?: boolean;
  onBack: () => void;
  tabs?: ReactNode;
  spark?: ReactNode;
  search: { value: string; onChange: (v: string) => void; hint: string; data?: Data };
  onAdd: () => void;
  onInfo?: () => void;
  /** The level of this tab: undefined while it is read, null where the course has none (its goal stands there). */
  lv: RepLv | undefined;
  onLevel: () => void;
  /** Where a course has no repertoire level: its next goal. */
  goal?: { title: string; line: ReactNode; share: number; onOpen?: () => void; data?: Data } | null;
  cards: readonly FrameCard[];
  /** The heading over the cards when nothing is in progress yet ("Start here"). */
  going: number;
  /** My pieces' count; null: the course has no such list. */
  mine: number | null;
  groups: readonly FrameGroup[];
  at: string | null;
  onAt: (id: string) => void;
  you?: string | null;
  filters: readonly FrameFilter[];
  children: ReactNode;
}

export function RepFrame(p: RepFrameProps) {
  const { lang, narrow, search } = p;
  const he = lang === 'he';
  const [find, setFind] = useState(false);
  const field = narrow && !find && !search.value ? null : (
    <label className="lb-search rf-search">
      <LineIcon k="search" size={18} />
      <Input type="search" value={search.value} onChange={(e) => search.onChange(e.target.value)} placeholder={search.hint} aria-label={search.hint} enterKeyHint="search" autoFocus={find} {...search.data} />
      {search.value && <IconButton icon={<LineIcon k="x" size={16} />} label={he ? 'ניקוי החיפוש' : 'Clear the search'} onClick={() => search.onChange('')} data-library-search-clear="1" />}
    </label>
  );
  const add = he ? 'להוסיף יצירה' : 'Add a piece';
  // the chip on show stays in sight in the phone's sideways row
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!narrow) return;
    const on = row.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (on && row.current) row.current.scrollLeft += on.getBoundingClientRect().left - row.current.getBoundingClientRect().left - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [p.at, narrow]);
  const yours = <i className="rf-you" role="img" aria-label={he ? 'הרמה שלך' : 'Your level'} title={he ? 'הרמה שלך' : 'Your level'} />;
  const head = (
    <header className="screen-head rf-head">
      <IconButton icon={<Icon k="back" />} label={he ? 'חזרה' : 'Back'} onClick={p.onBack} data-rep-leave="1" />
      <span className="lb-title">
        <h1 className="rep-title">{p.title}</h1>
        <BetaPill lang={lang} when={!!p.beta} data-library-beta="1" />
      </span>
      {!narrow && p.tabs && <span className="rf-tabs">{p.tabs}</span>}
      {!narrow && field}
      {p.spark}
      {narrow && <IconButton icon={<LineIcon k="search" size={20} />} label={search.hint} aria-expanded={!!field} onClick={() => setFind((x) => !x)} data-rep-find="1" />}
      {narrow ? (
        <IconButton icon={<Icon k="plus" size={20} />} label={add} onClick={p.onAdd} data-rep-add="1" />
      ) : (
        <Button size="sm" variant="tonal" icon={<Icon k="plus" size={16} />} title={add} aria-label={add} onClick={p.onAdd} data-rep-add="1">
          {he ? 'הוספה' : 'Add'}
        </Button>
      )}
      {!narrow && p.onInfo && <IconButton icon={<LineIcon k="about" size={18} />} label={he ? 'על הספרייה' : 'About the library'} onClick={p.onInfo} data-library-info="1" />}
      <ReportButton />
    </header>
  );
  const level =
    p.lv === undefined ? (
      <div className="rf-panel rf-lv" aria-hidden="true" />
    ) : p.lv ? (
      <LevelPart lv={p.lv} lang={lang} narrow={narrow} onOpen={p.onLevel} />
    ) : p.goal ? (
      <Tap className="rf-panel rf-lv" onClick={p.goal.onOpen} disabled={!p.goal.onOpen} {...p.goal.data}>
        <Ring n={null} share={p.goal.share} size={narrow ? 60 : 72} />
        <span className="rf-lv-tx">
          <b>{p.goal.title}</b>
          <span className="rf-left">{p.goal.line}</span>
        </span>
      </Tap>
    ) : null;
  const mineWord = he ? 'היצירות שלי' : 'My pieces';
  // (a phone: My pieces stands over what is in progress; with nothing there it keeps its place in the row, as on a wide screen)
  const mineOver = narrow && p.mine !== null && p.cards.length > 0;
  const mineLink = mineOver && p.mine !== null && (
    <Button size="sm" variant="ghost" onClick={() => p.onAt('mine')} aria-pressed={p.at === 'mine'} data-rep-tier="mine">
      {mineWord}
      {p.mine > 0 && ` ${p.mine}`}
    </Button>
  );
  const strip = (
    <div className={`rf-top${level && p.cards.length ? '' : ' one'}`}>
      {level}
      {p.cards.length > 0 && (
        <Cards
          head={
            <>
              {p.going > 0 ? (he ? 'בעבודה' : 'In progress') : he ? 'להתחיל מכאן' : 'Start here'}
              {p.going > 0 && <span className="k-num">{p.going}</span>}
              {mineLink}
            </>
          }
          cards={p.cards}
        />
      )}
    </div>
  );
  const chips = (
    <div className="rf-chips" ref={row} role="tablist" aria-label={he ? 'מה מוצג ברשימה' : 'What the list shows'} data-library-bar="1">
      {!mineOver && p.mine !== null && (
        <>
          <Chip role="tab" on={p.at === 'mine'} onClick={() => p.onAt('mine')} data-rep-tier="mine">
            {mineWord}
            {p.mine > 0 && <span className="k-num">{p.mine}</span>}
          </Chip>
          <i className="rf-sep" aria-hidden="true" />
        </>
      )}
      {p.groups.map((g) => (
        <Chip key={g.id} role="tab" on={p.at === g.id} onClick={() => p.onAt(g.id)} label={g.name} {...g.data}>
          {p.at === g.id ? g.name : (g.short ?? g.name)}
          {p.you === g.id && yours}
        </Chip>
      ))}
      {!narrow && (
        <>
          <span className="rf-gap" />
          {p.filters.map((f) => (
            <Chip key={f.id} on={f.on} onClick={f.onOpen} {...f.data}>
              {f.label}
              <LineIcon k="chev" size={14} className="lb-dd" />
            </Chip>
          ))}
        </>
      )}
    </div>
  );
  const last = p.filters[p.filters.length - 1];
  return (
    <main className={`panel-screen lb rf${narrow ? ' rf-n' : ''}`} {...p.attrs}>
      {head}
      {narrow && p.tabs}
      {narrow && field}
      {strip}
      {narrow && last ? (
        <div className="rf-line">
          {chips}
          {/* (a phone: the levels scroll sideways, the filters keep the row's end) */}
          <IconButton boxed className={p.filters.some((f) => f.on) ? 'on' : undefined} icon={<LineIcon k="mixer" size={20} />} label={he ? 'מסננים' : 'Filters'} onClick={last.onOpen} {...last.data} />
        </div>
      ) : (
        chips
      )}
      {p.children}
    </main>
  );
}
