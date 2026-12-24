// Repertoire, one place for every piece (docs/SPEC-PRACTICE-IA-3.md §3, BUILD-PLAN-2026-11 phase 3). It absorbs
// Charts & lead sheets, My pieces, My song and Ear's jazz standards; the engines stay (ChartPlayer, the piece coach,
// My song, the course's measured ways) and open from the piece page.
//   The list: tabs Foundations · Blues & progressions · Standards · Advanced · Mine, search, the next-goal card,
//   "Add a piece" (lead sheet / score / my recording / type the chords).
//   The piece page (SPEC-PATH-TODAY-PRACTICE §2, the one item page): name + status word, "where it sits" (its path
//   node, or "later in your path"), "why today", the main button by the way in, then only the actions this piece has.
// On a wide screen the list and the piece sit side by side. One phone screen each, no emoji.

import { pieceInstOf } from '../engine/registry';
import { repGoalFor } from '../engine/repStyleGoal';
import { TitleText } from './BidiText';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { REP_TIERS, repItem, repLeadsFrom, repLessonId, tierName, wayLabel, type RepCourse } from '../engine/repertoire';
import { sortByStanding, type PieceStanding } from '../engine/library/browse';
import { standingOf } from '../engine/piece/continue';
import { STYLE_TEXT, type StyleId } from '../engine/styles';
import type { ItemState } from '../engine/drills/types';
import { chartOfPiece, entryStyle, libraryFor, mineEntries, mineMatches, parsePieceKey, pieceActions, pieceKeys, pieceStatus, recStatus, REP_TABS, scoreStatus, searchLib, tabName, whereInPath, type LibEntry, type MineFilter, type MyChartLike, type PieceAction, type RepTab } from '../engine/repLibrary';
import type { ItemStatus } from '../engine/drills/itemStatus';
import { CHART_TEMPLATES } from '../engine/charts';
import type { CourseId } from '../engine/courses';
import type { PathView } from '../engine/path';
import type { LeadSheet } from '../engine/leadsheet';
import { ListenOriginal } from './ListenOriginal';
import { OfficialEmbed } from './OfficialEmbed';
import { realTuneById, rightsTier, type RealTune } from '../content/realMusic';
import { LeadSheetImport } from './ImprovRules';
import { loadMemo, memoProgress, MEMO_STEPS, moveTune, saveMemo, toggleMemoStep, TUNE_LISTS, tunesIn, type MemoState, type TuneList } from '../engine/practiceMethod';
import { repHash, repViewOf, type RepView, type WayIn } from './practiceRoutes';
import { myPieceCards, MyPiecesList, piecesInTrack, DELETE_ASK, DeleteAskText, deleteStoredPiece, loadPieces, openShelfPiece, type StoredPiece } from './Pieces';
import { fillsLine, repGoalResults, repTabLevels, standardsMine } from './RepShelf';
import { LevelName } from './LevelName';
import { RepLevels } from './RepLevels';
import { Row, Rows } from './kit';
import { ComposerPortrait } from './ComposerPortrait';
import { libraryIdOf, libraryItem } from '../content/classicalLibrary';
import type { TrackId } from '../engine/styles';
import { pieceInstOfCourse } from '../engine/repertoireArea';
import { planProgress } from '../engine/piece/coach';
import { songs } from './MySong';
import { PlaceSpark } from './PlaceSpark';
import '../repertoire.css';
import { Icon } from './icons';
import { AssignMark, ItemHead, StatusLadder, TodayMark } from './ItemHead';
import { assignedKeys, itemKey, useAssignFor, useMyAssigns, useTeaching } from './itemAssigns';
import { pieceLadder } from '../engine/statusLadder';
import type { ItemRef } from '../engine/itemAssign';
import { isTypingTarget } from './typingTarget';
import { ReportButton } from './ReportProblem';
import { Button, Chip } from './kit';
import { LineIcon } from './LineIcon';
import { FoldGroup, useFoldGroups } from './FoldGroup';
import { localDayOf } from '../engine/localDay';
import { countNoun } from '../engine/plural';

import { TunePage, type TuneCtx } from './TunePage';
import { standardById } from '../engine/standardsLib';


type Lang = 'he' | 'en';
type Bi = { en: string; he: string };

export interface RepertoireProps {
  /** The piece page's tempo chart (ItemHead): the piece's most played drill item, if any. */
  tempoItemOf?: (e: LibEntry) => ItemState | null;
  lang: Lang;
  course: CourseId;
  jazz: 'off' | 'on' | 'focus';
  /** SPEC-STYLE-FOCUS §4: the course's styles (first = main) — the list opens on the main style, "All styles" one tap away. */
  styles?: StyleId[];
  lessons: Record<string, { best: number; completions: number }> | undefined;
  history: { lessonId: string; completedAt: string; firstTry: number; total: number }[] | undefined;
  myCharts: MyChartLike[] | undefined;
  /** The player's path, for "where it sits". */
  pathView?: PathView | null;
  /** Why a piece is in today's plan (null when it is not). */
  whyToday?: (key: string) => Bi | null;
  /** Leave the place (the list's Back). */
  onBack: () => void;
  /** Leave a piece page that was opened from outside the list (the path, Today, the teacher). */
  onLeavePiece: (from: WayIn) => void;
  onAction: (e: LibEntry, a: PieceAction) => void;
  /** The "where it sits" chip: the path, at this step. */
  onPathNode: (stepId: string) => void;
  /** Add a piece: a score (the piece coach), a recording (My song), typed chords (a new chart). */
  onAdd: (src: 'device' | 'type') => void;
  /** Lead sheets imported here become my charts; returns the piece key of the one to open (one sheet), or null. */
  onSheets: (sheets: LeadSheet[]) => string | null;
  /** Start a chart from a progression template. */
  onTemplate: (id: string) => void;
  /** The full public-domain songbook (instrument courses). */
  onSongbook?: () => void;
  /** The classical library (keys course): pieces and études by level, in the staged piece coach. */
  onClassical?: () => void;
  /** A piece the "Toward Level N" shelf names, ready on this device: open it in the piece coach (by its stored id). */
  onShelfPiece?: (storedId: string) => void;
  /** IA 2026-12-07: the Jazz / Classical tabs above the list (RepTabs), where the course has a classical library. */
  tabs?: ReactNode;
  /** SPEC-LICKS-IN-IMPROV §5.3: the licks of mine that fit a chart (its text) — shown with "Improvise on it". */
  licksFit?: (text: string) => { id: string; name: Bi; bars: number[]; key: string }[];
  /** SPEC-EAR-AND-READING §3.3: the player's strong channel — its way to learn a melody comes first. */
  strong?: 'ear' | 'page';
  /** SPEC-STANDARDS-LIBRARY v1.8: the piano Jazz track's tune page data (null: no tunes track for this learner). */
  tuneCtx?: Omit<TuneCtx, 'onPractise'> | null;
  /** v1.8 §14.15: start a take of a tune's Role in a key at a level (the shared session frame). */
  onTuneRole?: (e: LibEntry, role: string, keyPc: number, level: number, sub?: string | null) => void;
}

/** The view in the address (#/repertoire/…), followed as it changes. */
function useRepView(): RepView {
  const [v, setV] = useState<RepView>(() => repViewOf(location.hash));
  useEffect(() => {
    const on = () => setV(repViewOf(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return v;
}
/** Wide screens: the list and the piece side by side. */
function useWide(): boolean {
  const q = '(min-width: 960px)';
  const [w, setW] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia(q);
    const on = () => setW(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return w;
}
/** A piece opened from the list sits on its own history entry, so Back returns to the list. */
let openedFromList = false;

const KEY_NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export function RepertoireScreen(p: RepertoireProps) {
  const { lang, course, jazz, lessons, history: hist } = p;
  const he = lang === 'he';
  const view = useRepView();
  const wide = useWide();
  const goalCourse: RepCourse = course;
  // SPEC-STYLE-FOCUS §4: the next-goal card follows the main style ("your third Brazilian piece"); jazz keeps the road
  // the standards learned on the Jazz tab (the tunes store) count, so a learned standard never leaves "Your first standard" up
  const learnedStd = repGoalResults(course, lessons, goalCourse);
  const goal = repGoalFor(goalCourse, learnedStd.res, p.styles?.length ? { styleFocus: { [course]: { main: p.styles[0], also: p.styles.slice(1) } } } : {}, undefined, learnedStd.extra);
  const lib = useMemo(() => libraryFor(course, jazz), [course, jazz]);
  // Mine: my charts (settings), my scores and recordings (IndexedDB on this device).
  const [scores, setScores] = useState<{ id: string; title: string; composer?: string; progress: number; done: boolean }[]>([]);
  const [recs, setRecs] = useState<{ id: string; name: string; best?: number }[]>([]);
  // a deleted score (SPEC-MYSONG-IMPORT P1) reloads the list
  const [scoresRev, setScoresRev] = useState(0);
  /** Owner 2026-12-13: the stored pieces, for the Continue block (the one source, Pieces.tsx myPieceCards). */
  const [stored, setStored] = useState<StoredPiece[]>([]);
  // owner 2026-12-20: this tab's track (the Jazz tab beside Classical): My pieces and the level rows read only its pieces
  const tabTrack: TrackId | null = p.tabs ? 'jazz' : null;
  // owner 2026-12-20: the level header and the sub-area rows (repLadder's shelf, read after the first paint)
  const [levels, setLevels] = useState<ReturnType<typeof repTabLevels>>(null);
  useEffect(() => {
    if (!pieceInstOfCourse(course) || !p.onShelfPiece) return;
    const id = setTimeout(() => setLevels(repTabLevels(course, stored, tabTrack)), 0);
    return () => clearTimeout(id);
  }, [course, stored, tabTrack, p.onShelfPiece]);
  // owner 2026-12-13: entering Repertoire lands at the top (never at the scroll of the screen before it)
  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    let alive = true;
    void loadPieces()
      .then((ps) => {
        if (!alive) return;
        setStored(ps);
        setScores(ps.map((x) => ({ id: x.id, title: x.piece.title, composer: x.piece.composer, progress: planProgress(x.plan, x.piece.bars.length), done: !!x.plan.done })));
      })
      .catch(() => undefined);
    void songs
      .list()
      .then((ls) => alive && setRecs(ls.map((x) => ({ id: x.id, name: x.name, best: x.scores?.[course]?.score }))))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [course, scoresRev]);
  const mine = useMemo(() => mineEntries(p.myCharts, scores, recs), [p.myCharts, scores, recs]);
  const all = useMemo(() => [...lib, ...mine], [lib, mine]);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [memo, setMemoRaw] = useState<MemoState>(() => loadMemo());
  const setMemo = (m: MemoState) => {
    setMemoRaw(m);
    saveMemo(m);
  };
  const [lists, setLists] = useState(false);
  const [memoFor, setMemoFor] = useState<LibEntry | null>(null);
  // §3.4 / §5.1: the marks in the list — part of today, assigned by the teacher
  const assignedSet = assignedKeys(useMyAssigns());

  const statusOf = (e: LibEntry): ItemStatus => {
    if (e.ref.kind === 'rep' && e.ref.course) return pieceStatus(hist, lessons, e.ref.course, e.ref.id);
    if (e.ref.kind === 'score') {
      const s = scores.find((x) => x.id === e.ref.id);
      return s ? scoreStatus(s.progress, s.done) : 'new';
    }
    if (e.ref.kind === 'rec') return recStatus(recs.find((x) => x.id === e.ref.id)?.best);
    return 'new';
  };
  // the one status order of every list of pieces (owner 2026-12-18, library/standing.ts): learned (closed) → in progress →
  // the rest; the tune last played first inside a group; a tie keeps the road's own order
  const lastTake = useMemo(() => {
    const m = new Map<string, string>();
    for (const h of hist ?? []) if (h.completedAt > (m.get(h.lessonId) ?? '')) m.set(h.lessonId, h.completedAt);
    return m;
  }, [hist]);
  const standingOfEntry = (e: LibEntry): PieceStanding => {
    const st = statusOf(e);
    const at = e.ref.kind === 'rep' && e.ref.course ? (lastTake.get(repLessonId(e.ref.course, e.ref.id)) ?? null) : e.ref.kind === 'score' ? (() => { const sp = stored.find((x) => x.id === e.ref.id); return sp ? standingOf(sp).at ?? null : null; })() : null;
    return { status: st === 'closed' ? 'learned' : st === 'new' ? 'rest' : 'progress', at };
  };
  const byStanding = (xs: LibEntry[]): LibEntry[] => sortByStanding(xs, standingOfEntry);
  const tab: RepTab = view.tab ?? goal.next?.tier ?? 1;
  // owner 2026-12-19 (the one fold rule of every list, ui/FoldGroup.tsx): only the tier the learner is on starts open;
  // what they open by hand lasts the browser session; a tier the address names (a piece, My pieces after an add) opens
  const fold = useFoldGroups<RepTab>(`repertoire.${course}`, goal.next?.tier ?? 1);
  useEffect(() => {
    if (view.tab !== undefined && !fold.isOpen(view.tab)) fold.toggle(view.tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.tab]);
  const [tierAll, setTierAll] = useState<RepTab[]>([]);
  const toggleTier = (t: RepTab) => {
    const wasOpen = fold.isOpen(t);
    fold.toggle(t);
    if (!wasOpen) setView({ tab: t, ...(t === 'mine' && view.mine ? { mine: view.mine } : {}) });
  };
  // SPEC-STYLE-FOCUS §4: the style filter opens on the first of my styles that has pieces here (else all styles) —
  // "here" = the tier the page opens on, so the first view is never an empty list (Foundations has no jazz pieces).
  const styleHas = (st: StyleId) => lib.some((e) => (tab === 'mine' || e.tab === tab) && entryStyle(e) === st);
  const startStyle = (p.styles ?? []).find(styleHas) ?? null;
  // IA 2026-12-07 (owner, decided): under the Jazz / Classical tabs the old style chips are gone — the list shows every
  // style of the tab (the tabs are the style choice)
  const [styleF, setStyleF] = useState<StyleId | 'all'>(p.tabs ? 'all' : (startStyle ?? 'all'));
  const byStyle = (e: LibEntry) => styleF === 'all' || entryStyle(e) === styleF;
  const mineF: MineFilter = view.mine ?? 'all';
  const setView = (v: RepView, push = false) => {
    const h = `#${repHash(v)}`;
    if (push) location.hash = h.slice(1);
    else location.replace(h);
  };
  const openPiece = (key: string) => {
    if (wide && !view.piece) return setView({ tab, mine: view.mine, piece: key });
    openedFromList = true;
    setView({ tab, mine: view.mine, piece: key }, !wide);
  };
  const entry = view.piece ? (all.find((e) => e.key === view.piece) ?? entryOfKey(view.piece, p.myCharts)) : undefined;
  const closePiece = () => {
    const from = view.from ?? 'practice';
    if (from !== 'practice') return p.onLeavePiece(from);
    if (openedFromList && !wide) {
      openedFromList = false;
      return window.history.length > 1 ? window.history.back() : setView({ tab, mine: view.mine });
    }
    setView({ tab, mine: view.mine });
  };

  if (memoFor) return <MemoPage lang={lang} id={memoFor.item?.id ?? memoFor.key} title={memoFor.title[lang]} memo={memo} setMemo={setMemo} onBack={() => setMemoFor(null)} onTopic={memoFor.item ? (topic) => p.onAction(memoFor, { k: 'way', way: { k: 'topic', topic, level: 1 } }) : undefined} />;
  if (lists) return <ListsPage lang={lang} entries={all} memo={memo} onBack={() => setLists(false)} onOpen={(k) => (setLists(false), openPiece(k))} />;

  // SPEC-STANDARDS-LIBRARY v1.8 §13.2: a verified jazz tune of the library opens the tune page (Role cards, key choice)
  // (a library record, or a road item whose standard it is: the same tune, one page)
  const tuneRec = entry && p.tuneCtx ? standardById(entry.ref.kind === 'std' ? entry.ref.id : entry.std) : undefined;
  const piecePage = entry && tuneRec && tuneRec.kind === 'tune' && tuneRec.status === 'verified' && p.tuneCtx ? (
    <TunePage
      key={entry.key}
      lang={lang}
      record={tuneRec}
      ctx={{ ...p.tuneCtx, onPractise: (role, pc, level, sub) => p.onTuneRole?.(entry, role, pc, level, sub) }}
      inPane={false}
      onBack={closePiece}
    />
  ) : entry ? (
    <PiecePage
      key={entry.key}
      {...p}
      entry={entry}
      status={statusOf(entry)}
      wayIn={view.from ?? 'practice'}
      inPane={wide && !!view.piece && (view.from ?? 'practice') === 'practice'}
      memoDone={memoProgress(memo, entry.item?.id ?? entry.key).done}
      onMemo={() => setMemoFor(entry)}
      onBackPiece={closePiece}
      onOpen={openPiece}
      onDeleted={() => (setScoresRev((n) => n + 1), closePiece())}
    />
  ) : null;
  // A piece opened from outside the list (path, Today, teacher), or any piece on a phone: the page alone.
  // (the tune page is always alone: its Role cards take the width, three columns on a wide screen, as the mockup)
  if (piecePage && (!wide || (view.from ?? 'practice') !== 'practice' || tuneRec)) return piecePage;

  const shown = q.trim() ? byStanding(searchLib(all, q)) : [];
  const row = (x: LibEntry) => {
    const st = statusOf(x);
    return (
      <li key={x.key}>
        <button className={`rep-row st-${st} ${view.piece === x.key ? 'on' : ''}`} onClick={() => openPiece(x.key)} data-rep-item={x.ref.kind === 'rep' ? x.ref.id : x.key} data-rep-key={x.key}>
          <span className="rep-row-text">
            <b>
              {/* the name the song is known by; what it teaches (its progression) small under it (owner 2026-12-24) */}
              <TitleText text={x.title[lang]} />
            </b>
            <small>
              <TitleText text={x.teaches[lang]} />
              {/* SPEC-PRACTICE-IA-3 §3: each piece shows its style */}
              {entryStyle(x) && <span className="rep-row-style" data-rep-row-style={entryStyle(x)!}> · {STYLE_TEXT[entryStyle(x)!][lang]}</span>}
              {p.whyToday?.(x.key) && <TodayMark lang={lang} short />}
              {assignedSet.has(itemKey({ k: 'piece', key: x.key })) && <AssignMark lang={lang} />}
            </small>
          </span>
          <span className={`rep-mark st-${st}`} data-status={st}>
            {st === 'new' ? '' : <StatusLadder ladder={pieceLadder(st, memoProgress(memo, x.item?.id ?? x.key).done >= MEMO_STEPS.length)} lang={lang} compact />}
          </span>
        </button>
      </li>
    );
  };
  const list = (
    <main className="rep-screen rep-folds" data-repertoire={course} data-rep-tab={String(tab)}>
      <header className="screen-head">
        <button className="icon-btn" onClick={p.onBack} aria-label={he ? 'חזרה' : 'Back'}>
          <Icon k="back" />
        </button>
        <h1 className="rep-title">{he ? 'רפרטואר' : 'Repertoire'}</h1>
        <PlaceSpark place="repertoire" course={course} lang={lang} />
        {/* 2026-12-12 (Hebrew at 390 px read a bare "+" under the title): the action is named on the button — "+ Add" */}
        <button className="icon-btn rep-add-btn rep-add-l" onClick={() => setAdding(true)} aria-label={he ? 'להוסיף יצירה' : 'Add a piece'} title={he ? 'להוסיף יצירה' : 'Add a piece'} data-rep-add="1">
          <Icon k="plus" size={16} />
          <span aria-hidden="true">{he ? 'הוספה' : 'Add'}</span>
        </button>
        <ReportButton />
      </header>
      {p.tabs}
      <label className="lb-search">
        <LineIcon k="search" size={18} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={he ? 'חיפוש יצירה' : 'Search a piece'} aria-label={he ? 'חיפוש יצירה' : 'Search a piece'} data-rep-search="1" />
      </label>
      {/* owner 2026-12-20: the Repertoire level of this tab's track and its sub-area rows first (owner 2026-12-20: "at the top, my level in repertoire, then the sub-areas"; they replace the "Toward Level N" lines) */}
      {!q.trim() && levels && (
        <RepLevels
          course={course}
          lang={lang}
          level={levels.level}
          placed={levels.placed}
          subs={levels.subs}
          track={tabTrack ?? 'all'}
          picks={(sub, shelf) => (
            <Rows className="rl-picks">
              {shelf.picks.map((pk) => {
                const tune = sub === 'standards' ? standardById(pk.exId.slice(pk.exId.lastIndexOf(':') + 1)) : undefined;
                const it = tune ? undefined : libraryItem(libraryIdOf(pk.exId.replace(/^rep:/, '')) ?? '');
                if (!tune && !it) return null;
                return (
                  <Row
                    key={pk.exId}
                    icon={it ? <ComposerPortrait k={it.composerKey} size={40} /> : undefined}
                    name={<span dir="auto"><TitleText text={tune ? tune.title.en : it!.title[lang]} /></span>}
                    hint={<><LevelName n={pk.tier} lang={lang} /> · <span className="rs-fills">{fillsLine(pk.fills, shelf.target, lang, it?.period)}</span></>}
                    chevron={false}
                    onClick={() => (tune ? openPiece(`std:${tune.id}`) : void openShelfPiece(it!.id, null, lang).then((id) => id && p.onShelfPiece!(id)))}
                    data-rep-pick={pk.exId}
                  />
                );
              })}
            </Rows>
          )}
        />
      )}
      {/* owner 2026-12-20 (docs/mock-repertoire-etudes.html frame `mine`): My pieces under the level card — this tab's pieces only
          (the Jazz tab: the learner's standards, its Repertoire being standards only) */}
      {!q.trim() && p.onShelfPiece && pieceInstOfCourse(course) && (
        <MyPiecesList
          rows={tabTrack === 'jazz' ? standardsMine(course) : myPieceCards(piecesInTrack(stored.filter((x) => pieceInstOf(x) === pieceInstOfCourse(course)), tabTrack), lang)}
          lang={lang}
          onOpen={(id) => (id.startsWith('std:') ? openPiece(id) : p.onShelfPiece!(id))}
        />
      )}
      {!q.trim() && tab !== 'mine' && (
        <button className="rep-goal" onClick={() => goal.next && openPiece(`rep:${goalCourse}:${goal.next.id}`)} data-rep-goal={goal.id} disabled={!goal.next}>
          <small>{he ? 'היעד הבא' : 'Next goal'}</small>
          <b>{goal.title[lang]}</b>
          {goal.now > 0 && (
            <span className="rep-bar" aria-hidden="true">
              <i style={{ width: `${(100 * goal.now) / Math.max(1, goal.target)}%` }} />
            </span>
          )}
          <span className="rep-goal-foot">
            {/* principle 3: never "0/5" — the count shows once the first piece is learned */}
            {goal.now > 0 ? (
              <span dir="ltr">
                {goal.now}/{goal.target}
              </span>
            ) : (
              <span />
            )}
            {goal.next && (
              <span className="rep-next">
                {he ? 'הבא: ' : 'Next: '}
                {goal.next.title[lang]}
              </span>
            )}
          </span>
        </button>
      )}
      {!q.trim() && !p.tabs && (p.styles ?? []).some(styleHas) && (
        <div className="chips rep-style-f" role="radiogroup" aria-label={he ? 'סגנון' : 'Style'} data-rep-style={styleF}>
          {(p.styles ?? []).filter(styleHas).map((st) => (
            <button key={st} role="radio" aria-checked={styleF === st} className={`chip ${styleF === st ? 'on' : ''}`} onClick={() => setStyleF(st)} data-rep-style-pick={st}>
              {STYLE_TEXT[st][lang]}
            </button>
          ))}
          <button role="radio" aria-checked={styleF === 'all'} className={`chip ${styleF === 'all' ? 'on' : ''}`} onClick={() => setStyleF('all')} data-rep-style-pick="all">
            {he ? 'כל הסגנונות' : 'All styles'}
          </button>
        </div>
      )}
      {q.trim() ? (
        shown.length ? (
          <ul className="rep-list">{shown.map(row)}</ul>
        ) : (
          <div className="rep-empty" data-rep-empty="1">
            <p>{he ? 'לא נמצאה יצירה.' : 'No piece found.'}</p>
          </div>
        )
      ) : (
        // SPEC-DESIGN-PASS §8.2: the tiers fold like the library's levels — the tier you are on open, the others folded
        // and remembered on the device; a count of tunes (never "0/3") until the first one is learned
        REP_TABS.map((t) => {
          const inTab = t === 'mine' ? mine : byStanding(lib.filter((x) => x.tab === t && byStyle(x)));
          const closed = t === 'mine' ? 0 : inTab.filter((x) => statusOf(x) === 'closed').length;
          const isOpen = fold.isOpen(t);
          const list = t === 'mine' ? byStanding(mine.filter((e) => mineMatches(e, mineF))) : inTab;
          const count = t === 'mine' ? (!inTab.length ? (he ? 'דף אקורדים, תווים או הקלטה שלכם' : 'Your own charts, scores and recordings') : he ? (inTab.length === 1 ? 'יצירה אחת' : `${countNoun(inTab.length, 'יצירות', 'he')}`) : `${inTab.length} ${inTab.length === 1 ? 'piece' : 'pieces'}`) : he ? (inTab.length === 1 ? 'שיר אחד' : `${inTab.length} שירים`) : `${inTab.length} ${inTab.length === 1 ? 'tune' : 'tunes'}`;
          return (
            <FoldGroup
              key={String(t)}
              open={isOpen}
              onToggle={() => toggleTier(t)}
              className="rep-lv"
              attrs={{ 'data-rep-section': String(t) }}
              headAttrs={{ 'data-rep-tier': String(t) }}
              title={tabName(t)[lang]}
              hint={
                <>
                  {t !== 'mine' ? `${REP_TIERS[(t as number) - 1].blurb[lang]} · ` : ''}
                  {count}
                  {closed > 0 && (he ? ` · ${closed} נלמדו` : ` · ${closed} learned`)}
                </>
              }
            >
              {t === 'mine' && (
                <div className="lb-chipwrap rep-mine-f" role="group" aria-label={he ? 'סוג' : 'Kind'}>
                  {(['all', 'charts', 'mysong'] as MineFilter[]).map((f) => (
                    <Chip key={f} on={mineF === f} onClick={() => setView({ tab: 'mine', mine: f })} data-rep-mine={f}>
                      {MINE_NAME[f][lang]}
                    </Chip>
                  ))}
                </div>
              )}
              {list.length ? (
                <>
                  <ul className="rep-list">{(tierAll.includes(t) || list.length <= 9 ? list : list.slice(0, 8)).map(row)}</ul>
                  {list.length > 9 && (
                    <Button size="sm" variant="ghost" block className="lb-more" onClick={() => setTierAll((xs) => (xs.includes(t) ? xs.filter((x) => x !== t) : [...xs, t]))} aria-expanded={tierAll.includes(t)} data-rep-more={String(t)}>
                      {tierAll.includes(t) ? (he ? 'פחות' : 'Show fewer') : he ? `הצגת כל ה־${list.length}` : `Show all ${list.length}`}
                    </Button>
                  )}
                </>
              ) : (
                // A first step instead of an empty list (SPEC-PRACTICE-IA-3 §8).
                <div className="rep-empty" data-rep-empty="1">
                  <p>{t === 'mine' ? (he ? 'עוד לא הוספתם יצירה. דף אקורדים, תווים, הקלטה שלכם או אקורדים בהקלדה.' : 'Nothing added yet. A lead sheet, a score, your own recording or typed chords.') : he ? 'לא נמצאה יצירה.' : 'No piece found.'}</p>
                  {t === 'mine' && (
                    <Button size="md" variant="primary" onClick={() => setAdding(true)} data-rep-add-first="1">
                      {he ? 'להוסיף יצירה' : 'Add a piece'}
                    </Button>
                  )}
                </div>
              )}
            </FoldGroup>
          );
        })
      )}
      <div className="rep-links">
        <button className="link" onClick={() => setLists(true)} data-rep-lists="1">
          {he ? 'שלוש הרשימות: יודעים · לומדים · הבא' : 'Three lists: know · learning · next'}
        </button>
        {p.onSongbook && (
          <button className="link" onClick={p.onSongbook} data-rep-songbook="1">
            {he ? 'כל שירי נחלת הכלל' : 'All public-domain songs'}
          </button>
        )}
        {p.onClassical && !p.tabs && (
          <button className="link" onClick={p.onClassical} data-rep-classical="1">
            {he ? 'הספרייה' : 'The library'}
          </button>
        )}
      </div>
      {adding && <AddPieceSheet lang={lang} onClose={() => setAdding(false)} onAdd={(s) => (setAdding(false), p.onAdd(s))} onTemplate={(id) => (setAdding(false), p.onTemplate(id))} onSheets={(sh) => {
        const k = p.onSheets(sh);
        if (k) {
          setAdding(false);
          setView({ tab: 'mine', piece: k }, true);
        }
      }} />}
    </main>
  );
  // Owner 2026-12-19: on a wide screen the pane appears with the first pick; before that the list takes the width.
  if (!wide || !piecePage) return list;
  return (
    <div className="rep-split" data-rep-split="1">
      {list}
      <section className="rep-pane" aria-live="polite">
        {piecePage}
      </section>
    </div>
  );
}

const MINE_NAME: Record<MineFilter, Bi> = {
  all: { en: 'All', he: 'הכול' },
  charts: { en: 'Charts', he: 'מהלכים' },
  mysong: { en: 'My song', he: 'השיר שלי' },
};

/** A piece that is not in the lists on show (a standard in another collection, a template): built from its key. */
function entryOfKey(key: string, myCharts: MyChartLike[] | undefined): LibEntry | undefined {
  const ref = parsePieceKey(key);
  if (!ref) return undefined;
  if (ref.kind === 'rep' && ref.course) {
    const it = repItem(ref.course, ref.id);
    return it ? { key, ref, tab: it.tier, title: it.title, teaches: it.teaches, item: it } : undefined;
  }
  const c = chartOfPiece(ref, 'en', myCharts);
  if (!c) return undefined;
  const he = chartOfPiece(ref, 'he', myCharts)!;
  return { key, ref, tab: ref.kind === 'chart' ? 'mine' : 2, title: { en: c.title, he: he.title }, teaches: { en: 'Chord chart', he: 'מהלך אקורדים' }, ...(c.std ? { std: c.std } : {}) };
}

// ------------------------------------------------------------------ the piece page

const MAIN: Record<WayIn, Bi> = {
  practice: { en: 'Practice', he: 'לתרגל' },
  path: { en: 'Continue the step', he: 'להמשיך את הצעד' },
  today: { en: "Today's dose", he: 'המנה של היום' },
  teacher: { en: 'The assignment', he: 'המשימה' },
};

function actionLabel(a: PieceAction, course: CourseId, ref: LibEntry['ref']): Bi {
  switch (a.k) {
    case 'way':
      return wayLabel(a.way, (ref.course ?? course) as RepCourse);
    case 'band':
      return { en: 'Play with the band', he: 'לנגן עם הלהקה' };
    case 'improvise':
      return { en: 'Improvise on it', he: 'לאלתר עליו' };
    case 'score':
      return { en: 'Learn it from the score', he: 'ללמוד מהתווים' };
    case 'recording':
      return course === 'ear' ? { en: 'Transcribe a phrase', he: 'לתמלל משפט' } : { en: 'Play along with my recording', he: 'לנגן עם ההקלטה שלי' };
    case 'technique':
      return { en: 'Practice it in Drills', he: 'לתרגל בתרגילים' };
    case 'melody':
      return a.mode === 'ear' ? { en: 'Learn the melody by ear', he: 'ללמוד את המנגינה בשמיעה' } : { en: 'Learn the melody from the page', he: 'ללמוד את המנגינה מהתווים' };
    case 'comp':
      if (ref.kind === 'tune' && course === 'drums') return { en: 'Play its song form with the band', he: 'לנגן את מבנה השיר עם הלהקה' };
      if (ref.kind === 'tune' && course === 'guitar') return { en: 'Strum the chords', he: 'לפרוט את האקורדים' };
      return course === 'bass' ? { en: 'Comp it: walk the changes', he: 'ללוות: בס מהלך' } : { en: 'Comp it', he: 'ללוות אותו' };
    case 'voicings':
      return { en: 'Its voicings', he: 'הווייסינגים שלו' };
    case 'transcribe':
      return { en: 'Transcribe a phrase', he: 'לתמלל משפט' };
  }
}

/** SPEC-MYSONG-IMPORT P1: delete an own score from its piece page, asked inline first (as My song's list). */
function DeleteScore({ lang, id, title, onDeleted }: { lang: 'en' | 'he'; id: string; title: string; onDeleted: () => void }) {
  const [ask, setAsk] = useState(false);
  const w = DELETE_ASK[lang];
  if (!ask)
    return (
      <button className="link rep-del" onClick={() => setAsk(true)} data-rep-del={id}>
        <Icon k="trash" size={16} /> {w.open}
      </button>
    );
  return (
    <div className="rep-del-ask" role="group" data-rep-del-ask={id}>
      <DeleteAskText lang={lang} name={title} />
      <span className="rep-del-btns">
        <button className="btn ghost small" onClick={() => setAsk(false)} data-rep-keep="1">
          {w.keep}
        </button>
        <button className="btn small danger" onClick={() => void deleteStoredPiece(id).then(onDeleted)} data-rep-confirm-del="1">
          {w.del}
        </button>
      </span>
    </div>
  );
}

function PiecePage(props: RepertoireProps & { entry: LibEntry; status: ItemStatus; wayIn: WayIn; inPane: boolean; memoDone: number; onMemo: () => void; onBackPiece: () => void; onOpen: (key: string) => void; onDeleted?: () => void }) {
  const { lang, course, entry, status, wayIn, pathView, myCharts } = props;
  const he = lang === 'he';
  const it = entry.item;
  const chart = chartOfPiece(entry.ref, lang, myCharts);
  const hasChart = !!chart;
  const hasMelody = !!(chart as { melody?: unknown[] } | null)?.melody?.length || !!it?.ways.some((w) => w.k === 'song');
  const actions = pieceActions(entry, course, hasChart, { melody: hasMelody, strong: props.strong });
  // the technique hub: the piece's keys (and, on the piano, its voicings) to pick from
  const [techOpen, setTechOpen] = useState(false);
  const keys = techOpen && chart ? pieceKeys(chart.text) : [];
  const fits = chart && actions.some((a) => a.k === 'improvise') ? (props.licksFit?.(chart.text) ?? []) : [];
  const act = (a: PieceAction) => (a.k === 'technique' && a.key === undefined && chart ? setTechOpen((v) => !v) : props.onAction(entry, a));
  const [full, setFull] = useState(wayIn !== 'path');
  const where = entry.ref.kind === 'rep' ? whereInPath(pathView, entry.key) : null;
  const why = props.whyToday?.(entry.key) ?? null;
  const to = it?.leads?.to && entry.ref.course ? repItem(entry.ref.course, it.leads.to) : undefined;
  const from = it && entry.ref.course ? repLeadsFrom(entry.ref.course, it.id) : [];
  const main = actions[0];
  const rest = full ? actions.slice(1) : [];
  const std = entry.std ?? (it?.ref?.kind === 'standard' ? it.ref.id : undefined);
  const kicker = it ? `${tierName(it.tier)[lang]}${it.standard ? (he ? ' · סטנדרט' : ' · Standard') : ''}` : entry.teaches[lang];
  // the one item page's top (ItemHead): the ladder, where it sits, why today, the teacher's part, assign (a teacher)
  const itemRef: ItemRef = { k: 'piece', key: entry.key };
  const assigned = useAssignFor(itemRef);
  const teaching = useTeaching();
  return (
    <main className={`rep-screen rep-item ${props.inPane ? 'in-pane' : ''}`} data-rep-open={it?.id ?? entry.key} data-rep-piece={entry.key} data-way-in={wayIn}>
      <header className="screen-head">
        {!props.inPane && (
          <button className="icon-btn" onClick={props.onBackPiece} aria-label={he ? 'חזרה' : 'Back'} data-rep-back="1">
            <Icon k="back" />
          </button>
        )}
        <h1 dir="auto">
          <TitleText text={entry.title[lang]} />
        </h1>
        <ReportButton />
      </header>
      <ItemHead
        lang={lang}
        ladder={pieceLadder(status, props.memoDone >= MEMO_STEPS.length)}
        kicker={kicker}
        where={where}
        onWhere={() => props.onPathNode(entry.key)}
        why={why}
        assigned={assigned}
        item={itemRef}
        teaching={teaching}
        title={entry.title[lang]}
        tempoItem={props.tempoItemOf?.(entry) ?? null}
      />
      {it && <h2 className="rep-teaches">{it.teaches[lang]}</h2>}
      <div className="rep-ways">
        {main && (
          <button className="btn primary rep-main" onClick={() => act(main)} data-rep-main={wayIn} data-rep-way={main.k === 'way' ? main.way.k : main.k}>
            <span>{MAIN[wayIn][lang]}</span>
            <small>{actionLabel(main, course, entry.ref)[lang]}</small>
          </button>
        )}
        {!full && actions.length > 0 && (
          <button className="btn ghost" onClick={() => setFull(true)} data-rep-full="1">
            {he ? 'התרגול המלא של הצעד' : 'The full practice of the step'}
          </button>
        )}
        {rest.length > 0 && (
          <div className="rep-actions">
            {rest.map((a, i) => (
              <button key={i} className="btn ghost" onClick={() => act(a)} data-rep-way={a.k === 'way' ? a.way.k : a.k} data-rep-action={a.k === 'melody' ? `melody-${a.mode}` : a.k} aria-expanded={a.k === 'technique' ? techOpen : undefined}>
                {actionLabel(a, course, entry.ref)[lang]}
              </button>
            ))}
          </div>
        )}
        {techOpen && keys.length > 0 && (
          // SPEC-PRACTICE-IA-3 §3: "that piece's keys and voicings into the key session"
          <div className="rep-tech chips" data-rep-tech={keys.length}>
            <small>{he ? 'הסולמות של היצירה' : "The piece's keys"}</small>
            {keys.map((k) => (
              <button key={`${k.root}-${k.minor}`} className="chip" onClick={() => props.onAction(entry, { k: 'technique', key: k.root, minor: k.minor })} data-rep-tech-key={k.root}>
                <bdi dir="ltr">{KEY_NAME[k.root] + (k.minor ? 'm' : '')}</bdi>
              </button>
            ))}
            {course === 'keys' && (
              <button className="chip" onClick={() => props.onAction(entry, { k: 'voicings' })} data-rep-tech-voicings="1">
                {actionLabel({ k: 'voicings' }, course, entry.ref)[lang]}
              </button>
            )}
          </div>
        )}
        {full && fits.length > 0 && (
          // SPEC-LICKS-IN-IMPROV §5.3: "Improvise on it" shows the licks of mine that fit this progression
          <p className="rep-licks field-hint" data-rep-licks={fits.length}>
            {he ? 'הליקים שלכם שמתאימים: ' : 'Your licks that fit: '}
            {fits.map((f, i) => (
              <span key={f.id} data-rep-lick={f.id}>
                {i ? ' · ' : ''}
                {f.name[lang]} <bdi dir="ltr">({f.key}, {he ? 'תיבות' : 'bars'} {f.bars.slice(0, 3).join(', ')})</bdi>
              </span>
            ))}
          </p>
        )}
      </div>
      {full && it?.leads && (
        <div className="rep-leads">
          <small>{he ? 'לאן זה מוביל' : 'Where it leads'}</small>
          <p>{it.leads.text[lang]}</p>
          {to && (
            <button className="chip" onClick={() => props.onOpen(`rep:${entry.ref.course}:${to.id}`)} data-rep-to={to.id}>
              <TitleText text={to.title[lang]} /> <Icon k="fwd" />
            </button>
          )}
        </div>
      )}
      {full && !it?.leads && from.length > 0 && (
        <div className="rep-leads">
          <small>{he ? 'מגיעים לכאן מ־' : 'Comes from'}</small>
          <span className="rep-from">
            {from.map((x) => (
              <button key={x.id} className="chip" onClick={() => props.onOpen(`rep:${entry.ref.course}:${x.id}`)}>
                <TitleText text={x.title[lang]} />
              </button>
            ))}
          </span>
        </div>
      )}
      {full && entry.ref.kind !== 'score' && entry.ref.kind !== 'rec' && (
        <button className="link" onClick={props.onMemo} data-rep-memo={props.memoDone}>
          {he ? 'לשנן' : 'Memorize'} <span dir="ltr">{props.memoDone}/{MEMO_STEPS.length}</span>
        </button>
      )}
      {entry.ref.kind === 'score' && props.onDeleted && <DeleteScore lang={lang} id={entry.ref.id} title={entry.title[lang]} onDeleted={props.onDeleted} />}
      {full && std && (
        <div className="rep-refs" data-rep-ref={std}>
          <ListenOriginal id={std} lang={lang} compact />
        </div>
      )}
      {it && (
        <p className="rep-legal">
          {it.legal === 'pd' ? (he ? 'מנגינה מנחלת הכלל' : 'Public-domain melody') : it.legal === 'chords' ? (he ? 'מהלך אקורדים בלבד — בלי המנגינה' : 'Chord changes only — no melody') : he ? 'חומר מקורי של האפליקציה' : 'Our own material'}
        </p>
      )}
      {entry.ref.kind === 'tune' && realTuneById(entry.ref.id) && <TuneRights t={realTuneById(entry.ref.id)!} lang={lang} />}
      {/* owner 2026-12-09 (SPEC-MYSONG-IMPORT answer 1): scores and charts sync to the player's own account, owner-only;
          recordings stay on the device (SPEC-MY-SONG) */}
      {entry.ref.kind === 'rec' && <p className="rep-legal">{he ? 'נשמר רק במכשיר הזה' : 'Kept on this device only'}</p>}
      {(entry.ref.kind === 'score' || entry.ref.kind === 'chart') && <p className="rep-legal" data-rep-private="1">{he ? 'פרטי: רק אתם רואים את זה' : 'Private: only you can see it'}</p>}
    </main>
  );
}

/** A real-music tune's page foot: the official recording (when the registry has one), the form, and the rights line. */
function TuneRights({ t, lang }: { t: RealTune; lang: Lang }) {
  const he = lang === 'he';
  const r = t.rights;
  const tier = rightsTier(r);
  const authors = r.kind === 'pd-composition' ? (r.traditional ? (he ? 'מסורתי' : 'Traditional') : r.authors.map((a) => a.name).join(', ')) : '';
  return (
    <div className="rep-tune" data-rep-tune={t.id} data-rights={r.kind}>
      <OfficialEmbed id={t.id} title={t.artist ? `${t.title.en} — ${t.artist}` : t.title.en} lang={lang} />
      <p className="field-hint">{t.form[lang]}</p>
      <p className="rep-legal" data-rights-tier={tier ?? ''}>
        {r.kind === 'pd-composition'
          ? he
            ? `נחלת הכלל: ${authors}, ${r.published}${t.melody ? '' : ' · מהלך אקורדים בלבד'}`
            : `Public domain: ${authors}, ${r.published}${t.melody ? '' : ' · chord changes only'}`
          : he
            ? 'מהלך אקורדים בלבד — בלי מילים ובלי מנגינה'
            : 'Chord changes only — no lyrics, no melody'}
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ Add a piece

function AddPieceSheet({ lang, onClose, onAdd, onSheets, onTemplate }: { lang: Lang; onClose: () => void; onAdd: (s: 'device' | 'type') => void; onSheets: (s: LeadSheet[]) => void; onTemplate: (id: string) => void }) {
  const he = lang === 'he';
  const [lead, setLead] = useState(false);
  const [typed, setTyped] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => !isTypingTarget(e) && e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  const row = (id: string, title: string, sub: string, onClick: () => void) => (
    <button className="rep-src" onClick={onClick} data-rep-src={id}>
      <b>{title}</b>
      <small>{sub}</small>
    </button>
  );
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet rep-add-sheet" role="dialog" aria-modal="true" aria-labelledby="rep-add-title" onClick={(e) => e.stopPropagation()} data-rep-add-sheet="1">
        <div className="menu-head">
          <h2 id="rep-add-title">{he ? 'להוסיף יצירה' : 'Add a piece'}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={he ? 'סגירה' : 'Close'}>
            <Icon k="close" />
          </button>
        </div>
        {lead ? (
          <LeadSheetImport lang={lang} onAdd={onSheets} />
        ) : typed ? (
          <div className="rep-typed">
            <button className="btn primary" onClick={() => onAdd('type')} data-rep-type-new="1">
              {he ? 'מהלך חדש' : 'A new chart'}
            </button>
            <small className="field-hint">{he ? 'או להתחיל ממהלך מוכר:' : 'Or start from a progression:'}</small>
            <div className="chips">
              {CHART_TEMPLATES.map((t) => (
                <button key={t.id} className="chip" onClick={() => onTemplate(t.id)} data-rep-template={t.id}>
                  <TitleText text={t.title[lang]} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="rep-srcs">
            {row('leadsheet', he ? 'דף אקורדים' : 'Lead sheet', 'MusicXML · mxl · iReal Pro · ChordPro · text', () => setLead(true))}
            {/* SPEC-MYSONG-IMPORT P2 (owner answer 4): a score or a recording, one place (My song), one import button */}
            {row('device', he ? 'מהמכשיר' : 'From your device', he ? 'תווים (MusicXML · MIDI) או הקלטה שלכם' : 'A score (MusicXML · MIDI) or your own recording', () => onAdd('device'))}
            {row('type', he ? 'להקליד אקורדים' : 'Type the chords', he ? 'סימני אקורדים מופרדים ב־|' : 'Chord symbols separated by |', () => setTyped(true))}
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ memorising (Siskind): the three lists and the steps

function ListsPage({ lang, entries, memo, onBack, onOpen }: { lang: Lang; entries: LibEntry[]; memo: MemoState; onBack: () => void; onOpen: (key: string) => void }) {
  const he = lang === 'he';
  const byId = (id: string) => entries.find((e) => (e.item?.id ?? e.key) === id);
  return (
    <main className="rep-screen" data-rep-listpage="1">
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={he ? 'חזרה' : 'Back'}>
          <Icon k="back" />
        </button>
        <h1>{he ? 'שלוש הרשימות' : 'Three lists'}</h1>
        <ReportButton />
      </header>
      {TUNE_LISTS.map((l) => {
        const ids = tunesIn(memo, l.id).filter((id) => byId(id));
        return (
          <section key={l.id} className="rep-leads" data-rep-list={l.id}>
            <small>
              {l.name[lang]} <span dir="ltr">· {ids.length}</span>
            </small>
            <span className="rep-from">
              {ids.length ? (
                ids.map((id) => (
                  <button key={id} className="chip" onClick={() => onOpen(byId(id)!.key)}>
                    <TitleText text={byId(id)!.title[lang]} />
                  </button>
                ))
              ) : (
                <span className="field-hint">{he ? 'ריק' : 'Empty'}</span>
              )}
            </span>
          </section>
        );
      })}
    </main>
  );
}

/** One tune's memorising steps (tick each) and which list it is on. The write step opens harmonic dictation. */
function MemoPage({ lang, id, title, memo, setMemo, onBack, onTopic }: { lang: Lang; id: string; title: string; memo: MemoState; setMemo: (m: MemoState) => void; onBack: () => void; onTopic?: (topic: string) => void }) {
  const he = lang === 'he';
  const today = localDayOf();
  const cur = memo.steps[id] ?? {};
  const list: TuneList | undefined = memo.lists[id];
  return (
    <main className="rep-screen rep-item" data-rep-memopage={id}>
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={he ? 'חזרה' : 'Back'}>
          <Icon k="back" />
        </button>
        <h1 dir="auto">
          <TitleText text={title} />
        </h1>
        <ReportButton />
      </header>
      <div className="chips" role="radiogroup" aria-label={he ? 'רשימה' : 'List'}>
        {TUNE_LISTS.map((l) => (
          <button key={l.id} role="radio" aria-checked={list === l.id} className={`chip ${list === l.id ? 'on' : ''}`} onClick={() => setMemo(moveTune(memo, id, l.id))} data-memo-list={l.id}>
            {l.name[lang]}
          </button>
        ))}
      </div>
      <ul className="rep-list">
        {MEMO_STEPS.map((x) => (
          <li key={x.id}>
            <label className="toggle-row" data-memo-step={x.id}>
              <input type="checkbox" checked={!!cur[x.id]} onChange={() => setMemo(toggleMemoStep(memo, id, x.id, today))} />
              <span>
                <b>{x.title[lang]}</b> <small className="field-hint">{x.how[lang]}</small>
              </span>
            </label>
            {x.topic && onTopic && (
              <button className="link" onClick={() => onTopic(x.topic!)} data-memo-topic={x.topic}>
                {he ? 'לתרגל' : 'Practice'} <Icon k="fwd" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
