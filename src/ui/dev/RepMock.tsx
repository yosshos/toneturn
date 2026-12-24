// Dev-only MOCKUP (owner 2026-12-24, nothing wired): Repertoire laid out again. #/dev/repmock?v=A|B&tab=classical|jazz&lang=he|en
// &at=<level>|mine|<tier>&sheet=level|marks|composers. The learner's own stored pieces and the real library feed it, so the picture is
// of a real shelf; the parts are the kit's and the library's (Row, Chip, Card, Segmented, ComposerPortrait, StepMark, RepLevels).
//   A: a low strip (level ring beside Continue), one row that chooses what the list shows (My pieces, then each level), the list.
// Both tabs are one layout with one set of parts; only the content differs (Jazz: tunes by the same 0-8 levels, the form where Classical
// has the composer, the home key where a piece has its portrait). `&one=1`: a learner with one track (no tabs).
//   B: the levels stand in a column at the side (the place of the portraits), Continue and a composer row over the list.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { libraryFor as classicalFor, libraryIdOf, libraryItem } from '../../content/classicalLibrary';
import { ETUDE_PART_NAME, etudePartOf } from '../../engine/etudes';
import { composerIndex } from '../../engine/library/collections';
import type { LibraryItem } from '../../engine/library/schema';
import { stepOf } from '../../engine/library/levelStep';
import { sortByStanding } from '../../engine/library/browse';
import { syllabusOf } from '../../engine/library/syllabus';
import { levelLabel } from '../../engine/levelLabel';
import { gradeHint } from '../../engine/progressModel';
import { charClassOf } from '../../engine/piece/repState';
import { libraryFor, pieceStatus, type LibEntry } from '../../engine/repLibrary';
import { pieceNeedOf } from '../../engine/repLadder';
import { repGoalFor } from '../../engine/repStyleGoal';
import { standardById } from '../../engine/standardsLib';
import type { Progress } from '../../storage/progress';
import { registerFromProgress } from '../axisWriters';
import { BidiText, TitleText } from '../BidiText';
import { surname } from '../composerName';
import { ComposerPortrait } from '../ComposerPortrait';
import { CourseContext, type CourseCtx } from '../courseContext';
import { registerProgressStores } from '../courseProgress';
import { Icon } from '../icons';
import { Bar, Button, Chip, IconButton, Pill, Row, Rows, Segmented, Sheet, Tap } from '../kit';
import { Input } from '../kit/exercise';
import { LevelMark } from '../LevelMark';
import { LineIcon } from '../LineIcon';
import { MarksLegend, PieceMark } from '../PieceMarks';
import { InlineLevel, needKindText } from '../pieceNeed';
import { continueWords, libraryStandings, loadPieces, myPieceCards, piecesInTrack, practisedAgo, type MyPieceCardRow, type StoredPiece } from '../Pieces';
import { ReportButton } from '../ReportProblem';
import { RepLevels } from '../RepLevels';
import { catalogueText, clsName, countingPieces, repGoalResults, repTabLevels, standardsMine, type Counting, type RepSubRow } from '../RepShelf';
import { store } from '../services';
import { Sidebar } from '../Sidebar';
import { StepLegend, StepMark } from '../StepMark';
import { SyllabusLegend, SyllabusTag } from '../SyllabusTag';
import '../../classical.css';

type Lang = 'en' | 'he';
type Tab = 'classical' | 'jazz';
type At = number | 'mine' | 'songs';
const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const V = q.get('v') === 'B' ? 'B' : 'A';
const LANG: Lang = q.get('lang') === 'he' ? 'he' : 'en';
const he = LANG === 'he';
const ONE = q.get('one') === '1';
const tx = (en: string, h: string) => (he ? h : en);

const CSS = `
.rm { display: grid; gap: var(--space-6); }
.app.with-side:has(.rm) { --main-max: 1120px; }
.rm-head { display: flex; align-items: center; gap: var(--space-6); min-width: 0; }
.rm-head h1 { margin: 0; font-size: var(--fs-title); font-weight: var(--fw-title); line-height: var(--lh-tight); }
:root:root .rm-head .k-seg { margin: 0; flex: none; inline-size: 14rem; }
.rm-head .lb-search { flex: 1; margin: 0; }
:root:root .rm-panel { box-sizing: border-box; width: 100%; min-width: 0; margin: 0; padding: var(--space-6) var(--space-7); border: 1px solid var(--line); border-radius: var(--radius-2xl); background: var(--card); color: var(--ink); font: inherit; text-align: start; }
.rm-top { display: grid; grid-template-columns: minmax(0, 20rem) minmax(0, 1fr); grid-auto-rows: 6.25rem; gap: var(--space-6); align-items: stretch; }
:root:root button.rm-lv { display: flex; align-items: center; gap: var(--space-7); }
.rm-ring { position: relative; flex: none; display: grid; place-items: center; }
.rm-ring > svg:first-child { display: block; }
.rm-ring .t { fill: none; stroke: var(--c2-soft); }
.rm-ring .f { fill: none; stroke: var(--c2-acc); stroke-linecap: round; }
.rm-ring .level-mark { position: absolute; inset: 0; margin: auto; }
.rm-lv-tx { flex: 1; min-width: 0; display: grid; gap: var(--space-2); }
.rm-lv-tx > b { font-size: var(--fs-xl); font-weight: var(--fw-semibold); line-height: var(--lh-tight); }
.rm-need { display: grid; gap: var(--space-1); font-size: var(--fs-base); line-height: var(--lh-snug); color: var(--ink-soft); }
.rm-go { flex: none; color: var(--ink-dim); transform: rotate(180deg); }
[dir='rtl'] .rm-go { transform: none; }
:root:root .rm-cont.rm-panel { display: grid; grid-template-rows: auto minmax(0, 1fr); padding: var(--space-4) 0 0; overflow: hidden; }
.rm-h { display: flex; align-items: baseline; gap: var(--space-3); margin: 0 var(--space-7); font-size: var(--fs-sm); font-weight: var(--fw-medium); color: var(--ink-dim); line-height: var(--lh-tight); }
.rm-h .k-num { font-weight: var(--fw-regular); }
:root:root .rm-h .k-btn { margin-inline-start: auto; min-height: 0; height: auto; padding: 0; }
.rm-ring.toward .level-mark { opacity: 0.38; }
.k-sheet .lb-cgrid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
[dir='rtl'] .rm-key.go > svg { transform: scaleX(-1); }
.rm-cs { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); min-width: 0; }
:root:root .rm-c { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: var(--space-2) var(--space-5); min-width: 0; margin: 0; padding: var(--space-2) var(--space-7) var(--space-4); border: 0; border-radius: 0; background: none; color: inherit; font: inherit; text-align: start; }
.rm-c-tx { display: grid; gap: var(--space-2); min-width: 0; }
.rm-c-tx > small { font-size: var(--fs-xs); color: var(--ink-dim); white-space: nowrap; }
.rm-c-tx > b { font-size: var(--fs-base); font-weight: var(--fw-medium); line-height: var(--lh-tight); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.rm-tabs { display: flex; align-items: center; gap: var(--space-3); min-width: 0; }
.rm-tabline { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--space-4); }
.rm-tabs .sp { flex: 1; }
.rm-tabs .rm-sep { flex: none; inline-size: 1px; block-size: var(--space-9); background: var(--line-strong); margin-inline: var(--space-3); }
.rm-tabs .k-chip { flex: none; }
.rm-tabs .k-chip .k-num, .rm-nav .k-num { color: var(--ink-dim); font-weight: var(--fw-regular); }
.rm-you { display: inline-block; inline-size: var(--space-3); block-size: var(--space-3); border-radius: 50%; background: var(--c2-acc); }
.rm-lh { margin: var(--space-2) var(--space-1) 0; font-size: var(--fs-xl); font-weight: var(--fw-semibold); line-height: var(--lh-tight); }
.rm-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-6); align-items: start; }
.rm-col { min-width: 0; }
.rm-col > h3 { display: flex; align-items: baseline; gap: var(--space-4); margin: 0 var(--space-1) var(--space-3); font-size: var(--fs-base); font-weight: var(--fw-semibold); }
.rm-col > h3 .k-btn { margin-inline-start: auto; }
:root:root .rm-col > h3 .k-btn { min-height: 0; height: auto; padding: 0 var(--space-1); }
.rm-col > h3 small { font-size: var(--fs-sm); font-weight: var(--fw-regular); color: var(--ink-dim); }
.rm-col .k-rows { margin: 0; }
:root:root .rm .lb-row { min-height: 0; padding-block: var(--space-4); }
.rm-nw { white-space: nowrap; }
.rm-end { font-size: var(--fs-sm); color: var(--ink-dim); white-space: nowrap; }
.rm-ok { color: var(--ok); }
.rm-key { flex: none; display: grid; place-items: center; inline-size: 2.25rem; block-size: 2.25rem; border-radius: var(--radius-md); background: var(--c2-soft); color: var(--tonal-ink); font-size: var(--fs-md); font-weight: var(--fw-semibold); }
.rm-b { display: grid; grid-template-columns: 16rem minmax(0, 1fr); gap: var(--space-10); align-items: start; }
.rm-b .rm-lv { block-size: 8.25rem; }
:root:root .rm-b .rm-lv-tx > b { font-size: var(--fs-lg); }
.rm-b .rm-need { font-size: var(--fs-sm); }
:root:root .rm-b .lb-row .k-row-tx b { -webkit-line-clamp: 3; }
.rm-b .rm-cont { block-size: 6.25rem; }
.rm-b > div, .rm-side { display: grid; gap: var(--space-6); align-content: start; min-width: 0; }
.rm-side { position: sticky; top: var(--space-6); }
.rm-nav { display: grid; gap: var(--space-1); }
.rm-nav h3 { margin: var(--space-3) var(--space-5) var(--space-1); font-size: var(--fs-sm); font-weight: var(--fw-medium); color: var(--ink-dim); }
:root:root .rm-nav button { display: flex; align-items: center; gap: var(--space-4); width: 100%; min-height: 2rem; margin: 0; padding: var(--space-2) var(--space-5); border: 0; border-radius: var(--radius-md); background: none; color: var(--ink); font: 400 var(--fs-base)/var(--lh-tight) var(--font, inherit); text-align: start; }
:root:root .rm-nav button.on { background: var(--c2-soft); color: var(--tonal-ink); font-weight: var(--fw-medium); }
.rm-nav .k-num { margin-inline-start: auto; font-size: var(--fs-sm); }
.rm-comp { display: flex; gap: var(--space-2); min-width: 0; overflow: hidden; }
:root:root .rm-comp button { flex: 1 1 0; display: grid; justify-items: center; gap: var(--space-1); min-width: 0; border: 0; background: none; color: var(--ink-soft); font: 400 var(--fs-2xs)/var(--lh-tight) var(--font, inherit); cursor: pointer; padding: 0; }
.rm-comp .rm-key { inline-size: auto; min-inline-size: 2.6rem; block-size: 36px; padding-inline: var(--space-3); font-size: var(--fs-sm); }
.rm-one { inline-size: 14rem; flex: none; text-align: start; }
.k-sheet:has([data-mock-level-sheet]) .ar-state { display: none; }
.rm-goal { display: grid; gap: var(--space-3); margin-block-start: var(--space-6); font-size: var(--fs-sm); color: var(--ink-soft); }
.rm-goal b { color: var(--ink); font-weight: var(--fw-medium); }
.rm-comp bdi { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rm-foot { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-8); font-size: var(--fs-sm); }
@media (max-width: 899px) {
  .rm { gap: var(--space-5); }
  .rm-head { gap: var(--space-3); }
  .rm-head h1 { flex: 1; }
  .rm-top { grid-template-columns: minmax(0, 1fr); gap: var(--space-5); }
  :root:root .rm > .k-seg { margin: 0; }
  :root:root button.rm-lv { padding-block: var(--space-4); }
  .rm-top { grid-auto-rows: auto; }
  .rm-lv { block-size: 5.25rem; }
  .rm-cont { block-size: 6.25rem; }
  :root:root .rm-cont.rm-panel { padding-block-start: var(--space-3); }
  .rm-cs { display: flex; overflow-x: auto; scrollbar-width: none; }
  :root:root .rm-c { flex: 0 0 76%; }
  .rm-tabs { overflow-x: auto; scrollbar-width: none; }
  .rm-cols { grid-template-columns: minmax(0, 1fr); }
}
`;

interface Data {
  ps: StoredPiece[];
  progress: Progress;
}
const useNarrow = () => {
  const m = useMemo(() => matchMedia('(max-width: 899px)'), []);
  const [n, setN] = useState(m.matches);
  useEffect(() => {
    const on = () => setN(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [m]);
  return n;
};

/** The numeral disc inside a ring: the share of what the next level takes that already counts. */
function LevelRing({ level, toward, done, of, size = 72 }: { level: number | null; /** No level yet: the one worked toward, pale. */ toward: number; done: number; of: number; size?: number }) {
  const r = size / 2 - 4;
  const C = 2 * Math.PI * r;
  const v = of ? Math.min(1, done / of) : 0;
  return (
    <span className={`rm-ring${level === null ? ' toward' : ''}`} aria-hidden="true">
      <svg width={size} height={size}>
        <circle className="t" cx={size / 2} cy={size / 2} r={r} strokeWidth={6} />
        {v > 0 && <circle className="f" cx={size / 2} cy={size / 2} r={r} strokeWidth={6} strokeDasharray={`${v * C} ${C}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
      </svg>
      <LevelMark n={level ?? toward} size={size - 24} />
    </span>
  );
}
/** What one sub-area still needs, counted ("2 more pieces", "1 étude"); the named conditions stand in the sheet unless they are all that is left. */
function leftWords(s: RepSubRow): string {
  const n = pieceNeedOf(s.shelf)!;
  const left = n.need - n.have;
  if (left <= 0) return needKindText(n.kind, n, LANG, s.sub);
  const more = n.have > 0;
  if (!he) {
    const w = s.sub === 'pieces' ? 'piece' : s.sub === 'etudes' ? 'étude' : 'tune';
    return `${left} ${more ? 'more ' : ''}${w}${left === 1 ? '' : 's'}`;
  }
  const one = s.sub === 'pieces' ? 'יצירה אחת' : s.sub === 'etudes' ? 'אטיוד אחד' : 'שיר אחד';
  const many = s.sub === 'pieces' ? 'יצירות' : s.sub === 'etudes' ? 'אטיודים' : 'שירים';
  return `${more ? 'עוד ' : ''}${left === 1 ? one : `${left} ${many}`}`;
}
/** "For Level 2: 2 more pieces, 1 étude" — the one line of what is left (a line per level when the two work toward different ones). */
function Left({ subs, bare }: { subs: readonly RepSubRow[]; /** The heading already names the level. */ bare: boolean }) {
  const by = new Map<number, string[]>();
  for (const s of subs) {
    const n = pieceNeedOf(s.shelf);
    if (n) by.set(n.target, [...(by.get(n.target) ?? []), leftWords(s)]);
  }
  return (
    <span className="rm-need">
      {[...by].map(([t, xs]) => (
        <span key={t}>
          {bare && by.size === 1 ? (
            tx('Still to learn: ', 'נשאר: ')
          ) : (
            <>
              {tx('For ', 'ל')}
              <InlineLevel n={t} lang={LANG} />
              {': '}
            </>
          )}
          {xs.join(', ')}
        </span>
      ))}
    </span>
  );
}
/** A title without its trailing bracket: the short name (as the level card's, RepShelf shortName). */
const short = (t: string) => t.replace(/\s*\([^)]*\)\s*$/, '') || t;

// ───────── the jazz side: a tune's own facts (content/standards), in place of the composer and the catalogue number
type Tune = { kind?: string; level?: number; style?: string; form?: { name: string; bars: number; blues?: string; note?: string }; home?: { key: number; minor?: boolean } };
type TuneX = Tune & { group?: string };
const tuneOf = (e: LibEntry): TuneX | undefined => standardById(e.std) as TuneX | undefined;
/** A tune's level is its record's; the nine short road tunes have no record (their tier stands for it); songs with chords have none. */
const levelOf = (e: LibEntry): number | 'songs' => tuneOf(e)?.level ?? (e.ref.kind === 'rep' ? (e.tab === 1 ? 0 : 1) : 'songs');
type FormId = 'blues' | 'AABA' | 'ABAC' | 'rhythm' | 'modal' | 'other' | 'study';
const FORMS: { id: FormId; sign: string; name: [string, string]; /** Its word under the sign (layout B). */ row?: [string, string] }[] = [
  { id: 'blues', sign: '12', name: ['Blues', 'בלוז'] },
  { id: 'AABA', sign: 'AABA', name: ['AABA', 'AABA'], row: ['Song form', 'צורת שיר'] },
  { id: 'ABAC', sign: 'ABAC', name: ['ABAC', 'ABAC'], row: ['Two halves', 'שני חצאים'] },
  { id: 'rhythm', sign: 'I–VI', name: ['Rhythm changes', 'ריתם צ׳יינג׳ס'], row: ['Rhythm', 'ריתם'] },
  { id: 'modal', sign: 'Dm7', name: ['Modal', 'מודאלי'] },
  { id: 'other', sign: 'AB', name: ['Other forms', 'צורות אחרות'] },
  { id: 'study', sign: 'ii–V', name: ['Progressions', 'מהלכים'] },
];
const formOf = (e: LibEntry): FormId | null => {
  const t = tuneOf(e);
  if (!t?.form) return null;
  if (t.kind === 'study-form') return 'study';
  if (t.group === 'modal') return 'modal';
  const n = t.form.name;
  return n === 'blues' || n === 'rhythm' ? n : n.startsWith('AABA') ? 'AABA' : n === 'ABAC' || n.startsWith('ABAB') ? 'ABAC' : 'other';
};
const STYLE: Record<string, [string, string]> = { swing: ['swing', 'סווינג'], bossa: ['bossa', 'בוסה'], ballad: ['ballad', 'בלדה'], modal: ['modal', 'מודאלי'], bebop: ['bebop', 'ביבופ'], waltz: ['waltz', 'ואלס'], rock: ['rock', 'רוק'], funk: ['funk', 'פאנק'] };
/** "32-bar AABA · swing": the two facts a player asks after the key. */
const formWords = (e: LibEntry): string[] => {
  const t = tuneOf(e);
  if (!t?.form) return [];
  const { name, bars, note } = t.form;
  // (some charts hold one part of the form only: the bars are the part's, the form is the tune's)
  const part = !!note && /part of the form only/.test(note);
  const n = `${bars} תיבות`;
  const f = part && /^A/.test(name) ? tx(`${bars} bars of the ${name}`, `${n} מתוך ${name}`) : name === 'blues' ? tx(`${bars}-bar blues`, `בלוז, ${n}`) : name === 'rhythm' ? tx(`rhythm changes, ${bars} bars`, `ריתם צ׳יינג׳ס, ${n}`) : /^A/.test(name) ? tx(`${bars}-bar ${name}`, `${n}, ${name}`) : tx(`${bars} bars`, n);
  const st = t.style && STYLE[t.style]?.[he ? 1 : 0];
  return st ? [f, st] : [f];
};

const KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
/** A tune has no portrait: its home key stands there (what a player asks first), a note where the item names none. */
function KeyTile({ std }: { std?: string }) {
  const s = std ? (standardById(std) as { home?: { key: number; minor?: boolean } } | undefined) : undefined;
  return (
    <span className="rm-key" aria-hidden="true">
      {s?.home ? <bdi dir="ltr">{`${KEYS[s.home.key]}${s.home.minor ? 'm' : ''}`}</bdi> : <LineIcon k="note" size={20} />}
    </span>
  );
}

export function RepMock() {
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useState<Tab>(q.get('tab') === 'jazz' ? 'jazz' : 'classical');
  const at0 = q.get('at');
  const [at, setAt] = useState<At | null>(at0 === null ? null : at0 === 'mine' || at0 === 'songs' ? at0 : Number(at0));
  const [sheet, setSheet] = useState<string | null>(q.get('sheet'));
  const narrow = useNarrow();
  useEffect(() => {
    const el = document.documentElement;
    el.dir = he ? 'rtl' : 'ltr';
    el.lang = LANG;
    el.dataset.theme = q.get('theme') === 'dark' ? 'dark' : 'light';
    void (async () => {
      const [st, progress] = [await store.loadSettings(), await store.loadProgress()];
      registerFromProgress(progress);
      registerProgressStores({ track: 'classical', tracks: ['classical', 'jazz'], tunes: st.tunes ?? null });
      setD({ ps: await loadPieces(), progress });
    })();
  }, []);
  const ctx: CourseCtx = { active: 'keys', mine: ['keys'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: true, jazzFocus: false, tracks: ['classical', 'jazz'] };
  return (
    <CourseContext.Provider value={ctx}>
      <style>{CSS}</style>
      <div className={`app ${narrow ? '' : 'with-side'}`}>
        {!narrow && <Sidebar route="repertoire" lang={LANG} onNav={() => {}} me={{ name: null, streak: 9, onOpen: () => {} }} />}
        {d && <Screen key={tab} d={d} tab={tab} setTab={(t) => (setAt(null), setTab(t))} at0={at} setAt={setAt} sheet={sheet} setSheet={setSheet} narrow={narrow} />}
      </div>
    </CourseContext.Provider>
  );
}

interface ScreenProps {
  d: Data;
  tab: Tab;
  setTab: (t: Tab) => void;
  at0: At | null;
  setAt: (a: At) => void;
  sheet: string | null;
  setSheet: (s: string | null) => void;
  narrow: boolean;
}
/** What a column shows first; the rest under "Show all N". */
const FIRST = 8;

function Screen({ d, tab, setTab, at0, setAt, sheet, setSheet, narrow }: ScreenProps) {
  const jazz = tab === 'jazz';
  const lv = useMemo(() => repTabLevels('keys', d.ps, tab), [d, tab]);
  const counts = useMemo(() => countingPieces(d.ps), [d]);
  const mine: MyPieceCardRow[] = useMemo(() => (jazz ? standardsMine('keys') : myPieceCards(piecesInTrack(d.ps, 'classical'), LANG)), [d, jazz]);
  const going = mine.filter((r) => !r.learned);
  const learned = mine.filter((r) => r.learned);
  const LIB = useMemo(() => classicalFor('piano'), []);
  const stand = useMemo(() => libraryStandings(d.ps), [d]);
  const jlib = useMemo(() => libraryFor('keys', 'on'), []);
  const goal = useMemo(() => {
    const r = repGoalResults('keys', d.progress.lessons ?? {}, 'keys');
    return repGoalFor('keys', r.res, {}, undefined, r.extra);
  }, [d]);
  const you = lv?.level ?? null;
  /** The level the list opens at: the learner's; before any level, the one they are working toward. */
  const at: At = at0 ?? lv?.level ?? lv?.subs[0]?.shelf?.target ?? 0;
  const [all, setAll] = useState<string[]>([]);
  const [half, setHalf] = useState<'a' | 'b'>('a');
  const composers = useMemo(() => {
    const lvl = typeof at === 'number' ? at : (you ?? 0);
    return composerIndex(LIB)
      .map((c) => {
        const xs = LIB.filter((x) => x.composerKey === c.key);
        return { c, a: xs.filter((x) => x.level === lvl).length, n: xs.length };
      })
      .sort((x, y) => y.a - x.a || y.n - x.n);
  }, [LIB, at, you]);

  const ago = (r: MyPieceCardRow) => (he ? practisedAgo(r.at, LANG) : practisedAgo(r.at, LANG).replace(/^./, (c) => c.toLowerCase()));
  const share = (r: MyPieceCardRow) => <bdi dir="ltr">{continueWords(r, LANG).mark}</bdi>;

  // ───────── the level part: ring, level, what is left; a tap opens today's card
  const slots = (lv?.subs ?? []).flatMap((s) => s.slots);
  const levelPart = lv && (
    <Tap className="rm-panel rm-lv" onClick={() => setSheet('level')} data-mock="level">
      <LevelRing level={lv.level} toward={lv.subs[0]?.shelf?.target ?? 1} done={slots.filter((x) => x === 'done').length} of={slots.length} size={narrow ? 60 : V === 'B' ? 64 : 72} />
      <span className="rm-lv-tx">
        <b>
          {lv.level === null ? (
            <>
              {tx('On the way to ', 'בדרך ל')}
              <InlineLevel n={lv.subs[0]?.shelf?.target ?? 0} lang={LANG} />
            </>
          ) : (
            levelLabel(lv.level, LANG)
          )}
        </b>
        <Left subs={lv.subs} bare={lv.level === null} />
      </span>
      <LineIcon k="chev" size={16} className="rm-go" />
    </Tap>
  );
  // ───────── In progress: the three practised last; an empty place takes the next goal
  const cont = (n: number) => {
    const xs = going.slice(0, n);
    return (
      <div className="rm-panel rm-cont" data-mock="continue">
        <h2 className="rm-h">
          {tx('In progress', 'בעבודה')} <span className="k-num">{going.length}</span>
          {narrow && (
            <Button size="sm" variant="ghost" onClick={() => setAt('mine')}>
              {tx('My pieces', 'היצירות שלי')} {mine.length}
            </Button>
          )}
        </h2>
        <div className="rm-cs">
          {xs.map((r) => (
            <Tap key={r.id} className="rm-c" aria-label={tx(`Continue ${r.title}`, `להמשיך את ${r.title}`)} data-mock-continue={r.id}>
              {jazz ? <KeyTile std={r.id.slice(4)} /> : <ComposerPortrait k={r.ck ?? ''} size={40} />}
              <span className="rm-c-tx">
                <b>
                  <TitleText text={short(r.title)} />
                </b>
                {!r.std && <Bar value={r.pct} label={continueWords(r, LANG).mark} />}
                <small>
                  {!r.std && <>{share(r)} · </>}
                  {ago(r)}
                </small>
              </span>
            </Tap>
          ))}
          {jazz && xs.length < n && (
            <Tap className="rm-c" data-mock-goal={goal.id}>
              <span className="rm-key go" aria-hidden="true">
                <LineIcon k="next" size={20} />
              </span>
              <span className="rm-c-tx">
                <b>{goal.title[LANG]}</b>
                {goal.now > 0 && <Bar value={goal.now / Math.max(1, goal.target)} label={`${goal.now}/${goal.target}`} />}
                <small>
                  {tx('Next goal', 'היעד הבא')}
                  {goal.now > 0 && tx(` · ${goal.now} of ${goal.target}`, ` · ${goal.now} מתוך ${goal.target}`)}
                </small>
              </span>
            </Tap>
          )}
        </div>
      </div>
    );
  };

  // ───────── rows
  const libRow = (it: LibraryItem) => {
    const r = mine.find((x) => x.id === it.id || libraryIdOf(x.id) === it.id || d.ps.find((p) => p.id === x.id)?.libId === it.id);
    return (
      <Row
        key={it.id}
        className="lb-row"
        icon={<ComposerPortrait k={it.composerKey} size={40} />}
        name={
          <>
            {it.essential && <i className="lb-ess" title={tx('Essential', 'חיונית')} aria-label={tx('Essential', 'חיונית')} role="img" />}
            <span dir="auto">
              <TitleText text={it.title[LANG]} />
            </span>
          </>
        }
        hint={
          <>
            <StepMark n={stepOf(it)} lang={LANG} />{' '}
            {syllabusOf(it.id, it.levelSource) && (
              <>
                <SyllabusTag id={it.id} own={it.levelSource} lang={LANG} />{' '}
              </>
            )}
            <bdi>{surname(it.composer[LANG])}</bdi>
            {' · '}
            <bdi dir="ltr" className="rm-nw">{catalogueText(it, LANG)}</bdi>
            {' · '}
            <span>{etudePartOf(it) ? ETUDE_PART_NAME[etudePartOf(it)!][LANG] : clsName(charClassOf(it), LANG, it.period)}</span>
          </>
        }
        end={
          r &&
          (r.learned ? (
            <span className="rm-end rm-ok">
              <PieceMark k={r.full ? 'full' : 'learned'} lang={LANG} />
            </span>
          ) : (
            <Pill>{share(r)}</Pill>
          ))
        }
        chevron={false}
        onClick={() => {}}
        data-mock-row={it.id}
      />
    );
  };
  const mineRow = (r: MyPieceCardRow) => {
    const c: Counting | undefined = r.learned ? undefined : counts.get(r.id);
    return (
      <div key={r.id} className="mp-row">
        <Row
          className="mp-open lb-row"
          icon={jazz ? <KeyTile std={r.id.slice(4)} /> : <ComposerPortrait k={r.ck ?? ''} size={40} />}
          name={
            <span dir="auto">
              <TitleText text={r.title} />
            </span>
          }
          hint={
            r.composer ? (
              <>
                <bdi>{surname(r.composer)}</bdi>
                {r.etude ? <> · {tx('Étude', 'אטיוד')}</> : r.cat ? <> · <bdi dir="ltr">{r.cat}</bdi></> : null}
                {c && (
                  <span className="mp-counts">
                    {tx('Counts for ', r.etude ? 'נספר ל' : 'נספרת ל')}
                    <InlineLevel n={c.target} lang={LANG} />
                    {tx(' · target ', ' · יעד ')}
                    <bdi dir="ltr">♩{c.bpm}</bdi>
                  </span>
                )}
              </>
            ) : undefined
          }
          end={
            <span className={`rm-end${r.learned ? ' rm-ok' : ''}`}>
              {r.learned ? <PieceMark k={r.full ? 'full' : 'learned'} lang={LANG} /> : r.std ? null : share(r)}
              {r.learned || !r.std ? ' · ' : ''}
              {ago(r)}
            </span>
          }
          chevron={false}
          onClick={() => {}}
          data-mock-row={r.id}
        />
        {!r.learned && !r.std && <IconButton icon={<LineIcon k="x" size={16} />} label={tx('Take off this list (the progress stays)', 'להוריד מהרשימה (ההתקדמות נשמרת)')} className="mp-x" />}
      </div>
    );
  };
  const stdRow = (e: LibEntry) => mine.find((x) => !!e.std && x.id === `std:${e.std}`);
  const jazzRow = (e: LibEntry) => {
    const r = stdRow(e);
    const st = r ? (r.learned ? 'closed' : 'learning') : e.ref.kind === 'rep' ? pieceStatus(d.progress.history, d.progress.lessons, 'keys', e.ref.id) : 'new';
    return (
      <Row
        key={e.key}
        className="lb-row"
        icon={<KeyTile std={e.std} />}
        name={<TitleText text={e.title[LANG]} />}
        hint={<BidiText text={[...formWords(e), ...(/★/.test(e.teaches[LANG]) ? [] : [e.teaches[LANG]])].join(' · ')} />}
        end={
          st === 'closed' ? (
            <span className="rm-end rm-ok">
              <PieceMark k="learned" lang={LANG} />
            </span>
          ) : st === 'new' ? null : (
            <Pill>{tx('In progress', 'בעבודה')}</Pill>
          )
        }
        chevron={false}
        onClick={() => {}}
        data-mock-row={e.key}
      />
    );
  };

  // ───────── the list of what is chosen: always the same two columns side by side (on a phone: one, switched)
  type Half = { key: string; name: string; note?: ReactNode; end?: ReactNode; rows: ReactNode[] };
  const col = (h: Half) => {
    const open = all.includes(h.key) || h.rows.length <= FIRST + 1;
    return (
      <div className="rm-col" key={h.key} data-mock-col={h.key}>
        {!narrow && (
          <h3>
            {h.name} <small>{h.rows.length}
              {h.note && <> · {h.note}</>}</small>
            {h.end}
          </h3>
        )}
        {h.rows.length > 0 && <Rows>{open ? h.rows : h.rows.slice(0, FIRST)}</Rows>}
        {!open && (
          <Button size="sm" variant="ghost" block onClick={() => setAll((x) => [...x, h.key])}>
            {tx(`Show all ${h.rows.length}`, `הצגת כל ה־${h.rows.length}`)}
          </Button>
        )}
      </div>
    );
  };
  const cols = (a: Half, b: Half) =>
    narrow ? (
      <>
        <Segmented
          size="sm"
          label={tx('Kind', 'סוג')}
          value={half}
          onChange={setHalf}
          options={[
            { id: 'a', label: `${a.name} · ${a.rows.length}` },
            { id: 'b', label: `${b.name} · ${b.rows.length}` },
          ]}
        />
        {col(half === 'a' ? a : b)}
      </>
    ) : (
      <div className="rm-cols">
        {col(a)}
        {col(b)}
      </div>
    );
  const marksLink = (
    <Button size="sm" variant="ghost" onClick={() => setSheet('marks')}>
      {V === 'B' && !narrow ? tx('Marks', 'סימנים') : tx('What the marks mean', 'מה הסימנים אומרים')}
    </Button>
  );
  const jazzStanding = (e: LibEntry) => {
    const r = stdRow(e);
    return r ? { status: r.learned ? ('learned' as const) : ('progress' as const), at: r.at } : undefined;
  };
  /** One level: Classical splits into Pieces and Études, Jazz into Tunes and the blues and progressions tunes are built on. */
  const halvesAt = (n: number): [Half, Half] => {
    if (jazz) {
      const xs = sortByStanding(jlib.filter((e) => levelOf(e) === n), jazzStanding);
      const isForm = (e: LibEntry) => formOf(e) === 'blues' || formOf(e) === 'study' || tuneOf(e)?.kind === 'form';
      return [
        { key: `${n}a`, name: tx('Tunes', 'שירים'), rows: xs.filter((e) => !isForm(e)).map(jazzRow) },
        { key: `${n}b`, name: tx('Blues and progressions', 'בלוז ומהלכים'), end: marksLink, rows: xs.filter(isForm).map(jazzRow) },
      ];
    }
    const xs = sortByStanding(
      LIB.filter((x) => x.level === n),
      (x) => stand.get(x.id),
    );
    const h = n > 0 ? gradeHint('keys', n) : null;
    return [
      { key: `${n}a`, name: tx('Pieces', 'יצירות'), note: h ? <bdi dir="ltr">{`≈ ${h.board} ${h.grade}`}</bdi> : null, rows: xs.filter((x) => !etudePartOf(x)).map(libRow) },
      { key: `${n}b`, name: tx('Études', 'אטיודים'), end: marksLink, rows: xs.filter((x) => etudePartOf(x)).map(libRow) },
    ];
  };
  let list: ReactNode;
  if (at === 'mine') {
    list = cols({ key: 'going', name: tx('In progress', 'בעבודה'), rows: going.map(mineRow) }, { key: 'done', name: tx('Learned', 'נלמדו'), end: marksLink, rows: learned.map(mineRow) });
  } else if (at === 'songs') {
    const xs = jlib.filter((e) => levelOf(e) === 'songs');
    const pop = (e: LibEntry) => e.style === 'pop';
    list = cols({ key: 'sa', name: tx('Traditional songs', 'שירים ותיקים'), rows: xs.filter((e) => !pop(e)).map(jazzRow) }, { key: 'sb', name: tx('Pop and rock', 'פופ ורוק'), note: tx('chords only', 'אקורדים בלבד'), rows: xs.filter(pop).map(jazzRow) });
  } else {
    const first = halvesAt(at);
    // a level with few tunes is followed by the next one: the screen is never half empty
    const next = !narrow && at < 8 && Math.max(first[0].rows.length, first[1].rows.length) < 6 ? halvesAt(at + 1) : null;
    list = (
      <>
        {cols(...first)}
        {next && (
          <>
            <h2 className="rm-lh">{levelLabel(at + 1, LANG)}</h2>
            {cols({ ...next[0], end: null }, { ...next[1], end: null })}
          </>
        )}
      </>
    );
  }

  const levels = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const dd = <LineIcon k="chev" size={14} className="lb-dd" />;
  const yours = <i className="rm-you" role="img" aria-label={tx('Your level', 'הרמה שלך')} title={tx('Your level', 'הרמה שלך')} />;
  // the first filter is the question a player asks after the level: who wrote it (classical), which form it is (jazz)
  const composerChip = (
    <Chip onClick={() => setSheet(jazz ? 'forms' : 'composers')}>
      {jazz ? tx('Form', 'צורה') : tx('Composer', 'מלחין')}
      {dd}
    </Chip>
  );
  const filterChip = (
    <Chip onClick={() => setSheet('filters')}>
      {tx('Filters', 'מסננים')}
      {dd}
    </Chip>
  );
  const tabRow = (
    <div className="rm-tabs" data-mock="tabs" role="tablist" aria-label={tx('What the list shows', 'מה מוצג ברשימה')}>
      {!narrow && (
        <>
      <Chip role="tab" on={at === 'mine'} onClick={() => setAt('mine')}>
        {tx('My pieces', 'היצירות שלי')} <span className="k-num">{mine.length}</span>
      </Chip>
      <i className="rm-sep" aria-hidden="true" />
        </>
      )}
      {levels.map((n) => (
        <Chip key={n} role="tab" on={at === n} onClick={() => setAt(n)} label={levelLabel(n, LANG)}>
          {n === 0 || at === n ? levelLabel(n, LANG) : n}
          {n === you && yours}
        </Chip>
      ))}
      {jazz && (
        <Chip role="tab" on={at === 'songs'} onClick={() => setAt('songs')}>
          {tx('Songs', 'שירי פופ ועם')}
        </Chip>
      )}
      <span className="sp" />
      {!narrow && composerChip}
      {!narrow && filterChip}
    </div>
  );
  // (a phone: the levels scroll sideways, the filters stay at the row's end)
  const chips = narrow ? (
    <div className="rm-tabline">
      {tabRow}
      <IconButton boxed icon={<LineIcon k="mixer" size={20} />} label={tx('Filters: composer, style, more', 'מסננים: מלחין, סגנון ועוד')} onClick={() => setSheet('filters')} />
    </div>
  ) : (
    tabRow
  );
  const seg = ONE ? (
    <Tap className="link rm-one">
      {tx('Add the other track', 'להוסיף את המסלול השני')}
    </Tap>
  ) : (
    <Segmented
      role="tablist"
      label={tx('Style', 'סגנון')}
      value={tab}
      onChange={setTab}
      options={[
        { id: 'classical', label: tx('Classical', 'קלאסי') },
        { id: 'jazz', label: tx('Jazz', 'ג׳אז') },
      ]}
    />
  );
  const head = (
    <header className="rm-head" data-mock="head">
      <IconButton icon={<Icon k="back" />} label={tx('Back', 'חזרה')} />
      <h1>{tx('Repertoire', 'רפרטואר')}</h1>
      {!narrow && seg}
      {!narrow && (
        <label className="lb-search">
          <LineIcon k="search" size={18} />
          <Input type="search" placeholder={jazz ? tx('Search a tune', 'חיפוש שיר') : tx('Search a piece or composer', 'חיפוש יצירה או מלחין')} aria-label={tx('Search', 'חיפוש')} />
        </label>
      )}
      {narrow && <IconButton icon={<LineIcon k="search" size={20} />} label={tx('Search', 'חיפוש')} />}
      {narrow ? (
        <IconButton icon={<Icon k="plus" size={20} />} label={tx('Add a piece', 'להוסיף יצירה')} />
      ) : (
        <Button size="sm" variant="tonal" icon={<Icon k="plus" size={16} />}>
          {tx('Add', 'הוספה')}
        </Button>
      )}
      {!narrow && <IconButton icon={<LineIcon k="about" size={18} />} label={tx('About the library', 'על הספרייה')} onClick={() => setSheet('marks')} />}
      <ReportButton />
    </header>
  );

  const sheets = (
    <>
      {sheet === 'level' && lv && (
        <Sheet title={tx('Your repertoire level', 'הרמה שלך ברפרטואר')} onClose={() => setSheet(null)} lang={LANG}>
          <div data-mock-level-sheet="1" />
          <RepLevels
            course="keys"
            lang={LANG}
            level={lv.level}
            placed={lv.placed}
            subs={lv.subs}
            track={tab}
            picks={(_s, shelf) => (
              <Rows className="lb-rows rl-picks">
                {shelf.picks
                  .map((x) => libraryItem(libraryIdOf(x.exId.replace(/^rep:/, '')) ?? ''))
                  .filter((x): x is LibraryItem => !!x)
                  .map(libRow)}
              </Rows>
            )}
          />
          {jazz && (
            <p className="rm-goal">
              <span>
                {tx('Next goal: ', 'היעד הבא: ')}
                <b>{goal.title[LANG]}</b>
              </span>
            </p>
          )}
        </Sheet>
      )}
      {sheet === 'composers' && (
        <Sheet title={tx('Composer', 'מלחין')} onClose={() => setSheet(null)} lang={LANG}>
          <div className="lb-cgrid">
            {composers.map(({ c, n }) => (
              <Tap key={c.key} className="lb-cpick">
                <ComposerPortrait k={c.key} size={52} />
                <bdi className="lb-cname">{surname(c.name[LANG])}</bdi>
                <small className="k-num">{n}</small>
              </Tap>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === 'forms' && (
        <Sheet title={tx('Form', 'צורה')} onClose={() => setSheet(null)} lang={LANG}>
          <div className="lb-chipwrap">
            {FORMS.map((f) => (
              <Chip key={f.id} onClick={() => {}}>
                {f.name[he ? 1 : 0]} <span className="k-num">{jlib.filter((e) => formOf(e) === f.id).length}</span>
              </Chip>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === 'marks' && (
        <Sheet title={tx('What the marks mean', 'מה הסימנים אומרים')} onClose={() => setSheet(null)} lang={LANG}>
          {jazz && (
            <p className="k-note lb-legend">
              <span className="rm-key">
                <bdi dir="ltr">Gm</bdi>
              </span>
              <span>&nbsp; {tx('The home key of the tune.', 'הסולם שהשיר כתוב בו.')}</span>
            </p>
          )}
          {!jazz && <StepLegend lang={LANG} />}
          {!jazz && <SyllabusLegend lang={LANG} />}
          {!jazz && (
          <p className="k-note lb-legend">
            <i className="lb-ess" aria-hidden="true" />
            {tx('Essential: the pieces each level builds on.', 'חיונית: היצירות שכל רמה נשענת עליהן.')}
          </p>
          )}
          <MarksLegend lang={LANG} className="lb-marks-legend" />
        </Sheet>
      )}
    </>
  );
  const foot = (narrow || jazz) && (
    <div className="rm-foot">
      {narrow && marksLink}
      {jazz && <Tap className="link">{tx('Three lists: know · learning · next', 'שלוש הרשימות: יודעים · לומדים · הבא')}</Tap>}
      {jazz && <Tap className="link">{tx('All public-domain songs', 'כל שירי נחלת הכלל')}</Tap>}
    </div>
  );

  if (V === 'B' && !narrow) {
    const nav = (a: At, label: ReactNode, n: number) => (
      <Tap key={String(a)} className={at === a ? 'on' : ''} aria-pressed={at === a} onClick={() => setAt(a)}>
        {label}
        <span className="k-num">{n}</span>
      </Tap>
    );
    return (
      <main className="panel-screen rm lb" data-rep-mock="B">
        {head}
        <div className="rm-b">
          <aside className="rm-side" data-mock="rail">
            {levelPart}
            <nav className="rm-nav">
              {nav('mine', tx('My pieces', 'היצירות שלי'), mine.length)}
              <h3>{tx('Library', 'ספרייה')}</h3>
              {levels.map((n) =>
                nav(
                  n,
                  <>
                    {levelLabel(n, LANG)}
                    {n === you && yours}
                  </>,
                  jazz ? jlib.filter((e) => levelOf(e) === n).length : LIB.filter((x) => x.level === n).length,
                ),
              )}
              {jazz && nav('songs', tx('Songs', 'שירי פופ ועם'), jlib.filter((e) => levelOf(e) === 'songs').length)}
            </nav>
          </aside>
          <div>
            {cont(3)}
            <div className="rm-comp" role="list" aria-label={jazz ? tx('Forms', 'צורות') : tx('Composers', 'מלחינים')} data-mock="composers">
              {jazz
                ? FORMS.map((f) => (
                    <Tap key={f.id} role="listitem">
                      <span className="rm-key" aria-hidden="true">
                        <bdi dir="ltr">{f.sign}</bdi>
                      </span>
                      <bdi>{(f.row ?? f.name)[he ? 1 : 0]}</bdi>
                    </Tap>
                  ))
                : composers.slice(0, 8).map(({ c }) => (
                    <Tap key={c.key} role="listitem">
                      <ComposerPortrait k={c.key} size={36} />
                      <bdi>{surname(c.name[LANG])}</bdi>
                    </Tap>
                  ))}
              <Tap role="listitem" onClick={() => setSheet(jazz ? 'filters' : 'composers')}>
                <span className="cpt" style={{ width: 36, height: 36 }}>
                  <LineIcon k={jazz ? 'mixer' : 'next'} size={18} />
                </span>
                <bdi>{jazz ? tx('Filters', 'מסננים') : tx(`All ${composers.length}`, `כל ה־${composers.length}`)}</bdi>
              </Tap>
            </div>
            {list}
            {foot}
          </div>
        </div>
        {sheets}
      </main>
    );
  }
  return (
    <main className="panel-screen rm lb" data-rep-mock="A">
      {head}
      {narrow && seg}
      <div className="rm-top">
        {levelPart}
        {cont(3)}
      </div>
      {chips}
      {list}
      {foot}
      {sheets}
    </main>
  );
}
