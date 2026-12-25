// Repertoire, one place for every piece (docs/SPEC-PRACTICE-IA-3.md §3, BUILD-PLAN-2026-11 phase 3). It absorbs
// Charts & lead sheets, My pieces, My song and Ear's jazz standards; the engines stay (ChartPlayer, the piece coach,
// My song, the course's measured ways) and open from the piece page.
//   The list (owner-approved mockup 2026-12-24, layout A): the one Repertoire frame (RepFrame.tsx), the same as the Classical tab's.
//   In a jazz tab the tunes stand by their own Level 0-8, a level's tunes beside the blues and progressions they are built on; what has
//   no level stands under Songs. Form is the first filter (what is learned on a tune carries over by its form), then style, key and
//   progress; a row's picture is the tune's home key. A course without repertoire levels keeps its four tiers in the same row.
//   The piece page (SPEC-PATH-TODAY-PRACTICE §2, the one item page): name + status word, "where it sits" (its path
//   node, or "later in your path"), "why today", the main button by the way in, then only the actions this piece has.
// On a wide screen the list and the piece sit side by side. No emoji.

import { pieceInstOf } from '../engine/registry';
import { repGoalFor } from '../engine/repStyleGoal';
import { BidiText, TitleText } from './BidiText';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { REP_TIERS, repItem, repLeadsFrom, repLessonId, tierName, wayLabel, type RepCourse } from '../engine/repertoire';
import { sortByStanding, type PieceStanding } from '../engine/library/browse';
import { standingOf } from '../engine/piece/continue';
import { STYLE_TEXT, type StyleId } from '../engine/styles';
import type { ItemState } from '../engine/drills/types';
import { chartOfPiece, entryStyle, libraryFor, mineEntries, mineMatches, parsePieceKey, pieceActions, pieceKeys, pieceStatus, recStatus, scoreStatus, searchLib, tabName, whereInPath, type LibEntry, type MineFilter, type MyChartLike, type PieceAction, type RepTab } from '../engine/repLibrary';
import type { ItemStatus } from '../engine/drills/itemStatus';
import { CHART_TEMPLATES } from '../engine/charts';
import type { CourseId } from '../engine/courses';
import type { PathView } from '../engine/path';
import type { LeadSheet } from '../engine/leadsheet';
import { ListenOriginal } from './ListenOriginal';
import { OfficialEmbed } from './OfficialEmbed';
import { realTuneById, rightsTier, type RealTune } from '../content/realMusic';
import { LeadSheetImport } from './ImprovRules';
import { loadMemo, memoProgress, MEMO_STEPS, memoWords, moveTune, saveMemo, toggleMemoStep, TUNE_LISTS, tunesIn, type MemoState, type TuneList } from '../engine/practiceMethod';
import { repHash, repViewOf, type RepView, type WayIn } from './practiceRoutes';
import { continueWords, myPieceCards, piecesInTrack, useMyPieceRows, type MyPieceCardRow, DELETE_ASK, DeleteAskText, deleteStoredPiece, loadPieces, openShelfPiece, type StoredPiece } from './Pieces';
import { fillsLine, repGoalResults, repTabLevels, standardsMine } from './RepShelf';
import { LevelName } from './LevelName';
import { KeyTile, NextTile, RepCols, levelShown, RepFrame, shortTitle, towardLevel, useFrameWide, type FrameCard, type FrameHalf, type RepLv } from './RepFrame';
import { chosenAt, openLevel, type ChosenAt } from '../engine/library/openLevel';
import { FORMS, formOf, formWords, homeKeyOf, isFormTune, levelOfTune, STYLE_WORD, styleOf, type FormId } from '../engine/tuneFacts';
import { MarksLegend, PieceMark } from './PieceMarks';
import { statusWord } from '../engine/drills/itemStatus';
import { levelLabel } from '../engine/levelLabel';
import { RepLevels } from './RepLevels';
import { GroupLabel, Pill, Row, Rows, Sheet, Tap } from './kit';
import { ComposerPortrait } from './ComposerPortrait';
import { libraryIdOf, libraryItem } from '../content/classicalLibrary';
import type { TrackId } from '../engine/styles';
import { pieceInstOfCourse } from '../engine/repertoireArea';
import { planProgress } from '../engine/piece/coach';
import { songs } from './MySong';
import '../repertoire.css';
import { Icon } from './icons';
import { AssignMark, ItemHead, TodayMark } from './ItemHead';
import { assignedKeys, itemKey, useAssignFor, useMyAssigns, useTeaching } from './itemAssigns';
import { pieceLadder } from '../engine/statusLadder';
import type { ItemRef } from '../engine/itemAssign';
import { isTypingTarget } from './typingTarget';
import { ReportButton } from './ReportProblem';
import { Button, Chip } from './kit';
import { localDayOf } from '../engine/localDay';

import { TunePage, type TuneCtx } from './TunePage';
import { standardById } from '../engine/standardsLib';
import { chordsOnNeck, courseKind, courseProfile } from '../engine/registry/owner';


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
  /** The learner has this one track (no Classical tab beside it): every stored piece stands in this list. */
  soleTrack?: boolean;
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
/** A piece opened from the list sits on its own history entry, so Back returns to the list. */
let openedFromList = false;

/** What the row over the tunes shows, and its filters: kept while the browser session lasts (a tune opened and Back finds the same list). */
interface RepPick {
  at?: ChosenAt | null;
  form?: FormId;
  style?: string;
  /** The home key (0 = C). */
  key?: number;
  status?: 'started' | 'learned';
}
const PICK_KEY = 'toneturn.repertoire.view';
function readPick(course: CourseId): RepPick {
  try {
    const v = JSON.parse(sessionStorage.getItem(`${PICK_KEY}.${course}`) ?? 'null') as RepPick | null;
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
const PROGRESS: Record<'started' | 'learned', Bi> = { started: { en: 'In progress', he: 'בעבודה' }, learned: { en: 'Learned', he: 'נלמדו' } };
/** How many pieces the strip holds; a level with fewer tunes than FEW is followed by the next one. */
const STRIP = 3;
const FEW = 6;

const KEY_NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export function RepertoireScreen(p: RepertoireProps) {
  const { lang, course, jazz, lessons, history: hist } = p;
  const he = lang === 'he';
  const view = useRepView();
  const wide = useFrameWide();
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
  const hasLevel = !!pieceInstOfCourse(course) && !!p.onShelfPiece;
  const [levels, setLevels] = useState<RepLv | undefined>(hasLevel ? undefined : null);
  useEffect(() => {
    if (!hasLevel) return setLevels(null);
    const id = setTimeout(() => setLevels(repTabLevels(course, stored, tabTrack)), 0);
    return () => clearTimeout(id);
  }, [course, stored, tabTrack, hasLevel]);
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
        // (beside the Classical tab a library piece stands there; here only what the learner added)
        setScores(ps.filter((x) => !p.tabs || p.soleTrack || !x.libId).map((x) => ({ id: x.id, title: x.piece.title, composer: x.piece.composer, progress: planProgress(x.plan, x.piece.bars.length), done: !!x.plan.done })));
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

  // the learner's own list of this tab: the Jazz tab's standards (the tunes store), else the stored pieces of the track
  const mineRows: MyPieceCardRow[] = useMemo(
    () => (!hasLevel ? [] : tabTrack === 'jazz' ? standardsMine(course) : myPieceCards(piecesInTrack(stored.filter((x) => pieceInstOf(x) === pieceInstOfCourse(course)), tabTrack), lang)),
    [hasLevel, tabTrack, course, stored, lang],
  );
  const statusOf = (e: LibEntry): ItemStatus => {
    // (a standard played on its own page: the tunes store knows it, whatever the road's item says)
    const own = e.std ? mineRows.find((r) => r.id === `std:${e.std}`) : undefined;
    if (own) return own.learned ? 'closed' : 'learning';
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
    const own = e.std ? mineRows.find((r) => r.id === `std:${e.std}`)?.at : undefined;
    const at = own ?? (e.ref.kind === 'rep' && e.ref.course ? (lastTake.get(repLessonId(e.ref.course, e.ref.id)) ?? null) : e.ref.kind === 'score' ? (() => { const sp = stored.find((x) => x.id === e.ref.id); return sp ? standingOf(sp).at ?? null : null; })() : null);
    return { status: st === 'closed' ? 'learned' : st === 'new' ? 'rest' : 'progress', at };
  };
  const byStanding = (xs: LibEntry[]): LibEntry[] => sortByStanding(xs, standingOfEntry);
  const tab: RepTab = view.tab ?? goal.next?.tier ?? 1;
  // ── what the list shows: in a jazz tab the tunes by level (it opens at the level worked toward), elsewhere the four tiers
  const byLevel = !!p.tabs;
  const [pick, setPickRaw] = useState<RepPick>(() => readPick(course));
  const setPick = (x: Partial<RepPick>) => {
    const n = { ...pick, ...x };
    setPickRaw(n);
    try {
      sessionStorage.setItem(`${PICK_KEY}.${course}`, JSON.stringify(n));
    } catch {
      /* private mode: the list simply starts at its level */
    }
  };
  const levelsHere = useMemo(() => [...new Set(lib.map(levelOfTune).filter((x): x is number => x !== null))].sort((a, b) => a - b), [lib]);
  const opens = openLevel({ levels: levelsHere, toward: towardLevel(levels), level: levels?.level });
  // (`#/repertoire/t/1`, the old Songs address, opens the songs)
  const at: string | null = view.tab === 'mine' ? 'mine' : !byLevel ? String(tab) : view.tab === 1 ? 'songs' : (chosenAt(pick.at, opens) ?? (levels === undefined ? null : String(opens)));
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
  // (a level is no tier: the address names a place only where one was chosen, so closing a piece finds the same level again)
  const place = byLevel ? view.tab : tab;
  const openPiece = (key: string) => {
    if (wide && !view.piece) return setView({ tab: place, mine: view.mine, piece: key });
    openedFromList = true;
    setView({ tab: place, mine: view.mine, piece: key }, !wide);
  };
  const setAt = (id: string) => {
    setQ('');
    if (id === 'mine') return setView({ tab: 'mine', ...(view.mine ? { mine: view.mine } : {}) });
    if (!byLevel) return setView({ tab: Number(id) as RepTab });
    setPick({ at: { at: id, base: opens } });
    if (view.tab) setView({});
  };
  const my = useMyPieceRows({ rows: mineRows, lang, onOpen: (id) => (id.startsWith('std:') ? openPiece(id) : p.onShelfPiece?.(id)), ...(tabTrack === 'jazz' ? { icon: (r: MyPieceCardRow) => <KeyTile std={r.id.slice(4)} /> } : {}) });
  const [sheet, setSheet] = useState<'level' | 'form' | 'filters' | 'marks' | null>(null);
  const entry = view.piece ? (all.find((e) => e.key === view.piece) ?? entryOfKey(view.piece, p.myCharts)) : undefined;
  const closePiece = () => {
    const from = view.from ?? 'practice';
    if (from !== 'practice') return p.onLeavePiece(from);
    if (openedFromList && !wide) {
      openedFromList = false;
      return window.history.length > 1 ? window.history.back() : setView({ tab: place, mine: view.mine });
    }
    setView({ tab: place, mine: view.mine });
  };

  if (memoFor) return <MemoPage lang={lang} id={memoFor.item?.id ?? memoFor.key} title={memoFor.title[lang]} memo={memo} setMemo={setMemo} onBack={() => setMemoFor(null)} onTopic={memoFor.item ? (topic) => p.onAction(memoFor, { k: 'way', way: { k: 'topic', topic, level: 1 } }) : undefined} />;
  if (lists) return <ListsPage lang={lang} entries={all} memo={memo} onBack={() => setLists(false)} onOpen={(k) => (setLists(false), openPiece(k))} />;

  // SPEC-STANDARDS-LIBRARY v1.8 §13.2: a verified jazz tune of the library opens the tune page (Role cards, key choice)
  // (a library record, or a road item whose standard it is: the same tune, one page)
  const rec = entry && p.tuneCtx ? standardById(entry.ref.kind === 'std' ? entry.ref.id : entry.std) : undefined;
  // (any other record opens the piece page beside the list: alone it had no Back on a wide screen)
  const tuneRec = rec?.kind === 'tune' && rec.status === 'verified' ? rec : undefined;
  const piecePage = entry && tuneRec && p.tuneCtx ? (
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

  // beside a piece the list has a phone's width: the same frame, one column
  const beside = wide && !!piecePage;
  const narrow = !wide || beside;
  const shown = q.trim() ? byStanding(searchLib(all, q)) : [];
  const row = (x: LibEntry) => {
    const st = statusOf(x);
    // the tune's name first (what a player looks for); then its form, its style, and what it teaches
    const facts = byLevel ? formWords(x, lang) : [];
    const teaches = facts.length && /★/.test(x.teaches[lang]) ? [] : [x.teaches[lang]];
    const style = byLevel ? undefined : entryStyle(x);
    return (
      <Row
        key={x.key}
        className={`lb-row${view.piece === x.key ? ' on' : ''}`}
        icon={<KeyTile std={x.std} />}
        name={
          <span dir="auto">
            <TitleText text={x.title[lang]} />
          </span>
        }
        hint={
          <>
            <BidiText text={[...facts, ...teaches].join(' · ')} />
            {style && <span data-rep-row-style={style}> · {STYLE_TEXT[style][lang]}</span>}
            {p.whyToday?.(x.key) && <TodayMark lang={lang} short />}
            {assignedSet.has(itemKey({ k: 'piece', key: x.key })) && <AssignMark lang={lang} />}
          </>
        }
        end={
          st === 'new' ? undefined : st === 'closed' ? (
            <span className="mp-end mp-ok" data-status={st}>
              <PieceMark k="learned" lang={lang} />
            </span>
          ) : (
            <span data-status={st}>
              <Pill>{statusWord(st, lang)}</Pill>
            </span>
          )
        }
        chevron={false}
        onClick={() => openPiece(x.key)}
        data-rep-item={x.ref.kind === 'rep' ? x.ref.id : x.key}
        data-rep-key={x.key}
      />
    );
  };
  const marksLink = (
    <Button size="sm" variant="ghost" onClick={() => setSheet('marks')} data-library-marks="1">
      {he ? 'מה הסימנים אומרים' : 'What the marks mean'}
    </Button>
  );
  const cols = (halves: FrameHalf[], end: ReactNode = marksLink) => <RepCols lang={lang} narrow={narrow} halves={halves} end={end} />;
  const noTune = (
    <div className="lb-empty" data-rep-empty="1">
      <p>{he ? 'לא נמצאה יצירה.' : 'No piece found.'}</p>
    </div>
  );
  // ── the filters: form first; style, home key and progress in the one sheet
  const under = (e: LibEntry) => ['learning', 'almost'].includes(statusOf(e));
  const fits = (e: LibEntry) => (!pick.form || formOf(e) === pick.form) && (!pick.style || styleOf(e) === pick.style) && (pick.key === undefined || homeKeyOf(e) === pick.key) && (!pick.status || (pick.status === 'learned' ? statusOf(e) === 'closed' : under(e)));
  /** A filter looks over every level (a level chosen with it on narrows it); with the last one off the list is back at its level. */
  const filterBy = (x: Partial<RepPick>) => {
    const n = { ...pick, ...x };
    const on = (v: RepPick) => !!(v.form || v.style || v.key !== undefined || v.status);
    const narrowed = on(pick) && !!pick.at && /^\d$/.test(pick.at.at);
    setPick({ ...x, at: on(n) ? (narrowed ? pick.at : { at: 'all', base: opens }) : pick.at?.at === 'all' ? null : pick.at });
    if (view.tab) setView({});
  };
  const atLevel = (n: number) => byStanding(lib.filter((e) => levelOfTune(e) === n && fits(e)));
  // a level's tunes, and beside them the blues and the progressions tunes are built on
  const halves = (n: number): FrameHalf[] => [
    { key: `${n}:t`, name: he ? 'שירים' : 'Tunes', rows: atLevel(n).filter((e) => !isFormTune(e)).map(row) },
    { key: `${n}:b`, name: he ? 'בלוז ומהלכים' : 'Blues and progressions', rows: atLevel(n).filter(isFormTune).map(row) },
  ];
  const active: { id: string; label: ReactNode; off: () => void }[] = [
    ...(pick.form ? [{ id: 'form', label: FORMS.find((f) => f.id === pick.form)?.name[lang], off: () => filterBy({ form: undefined }) }] : []),
    ...(pick.style ? [{ id: 'style', label: STYLE_WORD[pick.style]?.[lang] ?? pick.style, off: () => filterBy({ style: undefined }) }] : []),
    ...(pick.key !== undefined ? [{ id: 'key', label: <bdi dir="ltr">{KEY_NAME[pick.key]}</bdi>, off: () => filterBy({ key: undefined }) }] : []),
    ...(pick.status ? [{ id: 'status', label: PROGRESS[pick.status][lang], off: () => filterBy({ status: undefined }) }] : []),
  ];
  let body: ReactNode = null;
  if (q.trim()) body = shown.length ? cols([{ key: 'found', name: he ? 'יצירות' : 'Pieces', rows: shown.map(row) }]) : noTune;
  else if (at === 'mine') {
    const own = byStanding(mine.filter((e) => mineMatches(e, mineF)));
    const begun = hasLevel ? [] : byStanding(lib.filter((e) => statusOf(e) !== 'new'));
    body = (
      <>
        {cols([
          { key: 'progress', name: he ? 'בעבודה' : 'In progress', rows: hasLevel ? my.prog.map(my.going) : begun.filter(under).map(row) },
          { key: 'learned', name: he ? 'נלמדו' : 'Learned', rows: hasLevel ? my.learned.map(my.row) : begun.filter((e) => !under(e)).map(row) },
        ])}
        <section className="rf-level" data-rep-section="mine">
          <h2 className="rf-lh">{he ? 'מה שהוספתם' : 'Added by you'}</h2>
          <div className="lb-chipwrap" role="group" aria-label={he ? 'סוג' : 'Kind'}>
            {(['all', 'charts', 'mysong'] as MineFilter[]).map((f) => (
              <Chip key={f} on={mineF === f} onClick={() => setView({ tab: 'mine', mine: f })} data-rep-mine={f}>
                {MINE_NAME[f][lang]}
              </Chip>
            ))}
          </div>
          {own.length ? (
            cols([{ key: `own-${mineF}`, name: MINE_NAME[mineF][lang], rows: own.map(row) }], null)
          ) : (
            // A first step instead of an empty list (SPEC-PRACTICE-IA-3 §8).
            <div className="lb-empty" data-rep-empty="1">
              <p>{he ? 'עוד לא הוספתם יצירה. דף אקורדים, תווים, הקלטה שלכם או אקורדים בהקלדה.' : 'Nothing added yet. A lead sheet, a score, your own recording or typed chords.'}</p>
              <Button size="md" variant="primary" onClick={() => setAdding(true)} data-rep-add-first="1">
                {he ? 'להוסיף יצירה' : 'Add a piece'}
              </Button>
            </div>
          )}
        </section>
      </>
    );
  } else if (!byLevel) {
    const inTab = byStanding(lib.filter((x) => x.tab === tab && byStyle(x)));
    body = inTab.length && tab !== 'mine' ? cols([{ key: `t${tab}`, name: tabName(tab)[lang], note: REP_TIERS[tab - 1].blurb[lang], rows: inTab.map(row) }]) : noTune;
  } else if (at === 'songs') {
    const xs = byStanding(lib.filter((e) => levelOfTune(e) === null));
    const pop = (e: LibEntry) => e.style === 'pop';
    body = cols([
      { key: 'songs', name: he ? 'שירים' : 'Songs', rows: xs.filter((e) => !pop(e)).map(row) },
      { key: 'pop', name: he ? 'פופ ורוק' : 'Pop and rock', note: he ? 'אקורדים בלבד' : 'chords only', rows: xs.filter(pop).map(row) },
    ]);
  } else if (at === 'all') {
    const ls = levelsHere.filter((n) => atLevel(n).length);
    body = ls.length
      ? ls.map((n, i) => (
          <section key={n} className="rf-level" data-rep-section={n}>
            <h2 className="rf-lh">{levelLabel(n, lang)}</h2>
            {cols(halves(n), i ? null : marksLink)}
          </section>
        ))
      : noTune;
  } else if (at !== null) {
    const n = Number(at);
    // a level with few tunes is followed by the next one: the screen is never half empty
    const next = levelsHere.find((x) => x > n);
    const more = !narrow && !active.length && next !== undefined && Math.max(...halves(n).map((h) => h.rows.length)) < FEW ? next : null;
    body = !atLevel(n).length ? (
      noTune
    ) : (
      <>
        <section key={n} className="rf-level" data-rep-section={n}>
          {cols(halves(n))}
        </section>
        {more !== null && (
          <section key={more} className="rf-level" data-rep-section={more}>
            <h2 className="rf-lh">{levelLabel(more, lang)}</h2>
            {cols(halves(more), null)}
          </section>
        )}
      </>
    );
  }
  // ── the strip: what is in progress; an empty place takes the next goal
  // principle 3: never "0/5" — the count shows once the first piece is learned
  const goalLine = (
    <>
      {he ? 'היעד הבא' : 'Next goal'}
      {goal.now > 0 && <> · {he ? `${goal.now} מתוך ${goal.target}` : `${goal.now} of ${goal.target}`}</>}
    </>
  );
  const goalShare = goal.now / Math.max(1, goal.target);
  const goalOpen = () => goal.next && openPiece(`rep:${goalCourse}:${goal.next.id}`);
  const goalCard: FrameCard = { id: 'goal', icon: <NextTile />, title: goal.title[lang], ...(goal.now > 0 ? { share: goalShare } : {}), line: goalLine, label: `${he ? 'היעד הבא' : 'Next goal'}: ${goal.title[lang]}`, onOpen: goalOpen, data: { 'data-rep-goal': goal.id } };
  const continueWord = (t: string) => (he ? `להמשיך את ${t}` : `Continue ${t}`);
  const begunLib = hasLevel ? [] : byStanding(lib.filter(under));
  const going: FrameCard[] = hasLevel
    ? my.prog.slice(0, STRIP).map((r) => ({
        id: r.id,
        icon: r.std ? <KeyTile std={r.id.slice(4)} /> : <ComposerPortrait k={r.ck ?? ''} size={40} />,
        title: <TitleText text={shortTitle(r.title)} />,
        ...(r.std ? {} : { share: r.pct }),
        line: r.std ? (
          my.ago(r)
        ) : (
          <>
            <bdi dir="ltr">{continueWords(r, lang).mark}</bdi> · {my.ago(r)}
          </>
        ),
        label: continueWord(r.title),
        onOpen: () => (r.id.startsWith('std:') ? openPiece(r.id) : p.onShelfPiece?.(r.id)),
        data: { 'data-rep-continue': r.id },
      }))
    : begunLib.slice(0, STRIP).map((e) => ({ id: e.key, icon: <KeyTile std={e.std} />, title: <TitleText text={shortTitle(e.title[lang])} />, line: statusWord(statusOf(e), lang), label: continueWord(e.title[lang]), onOpen: () => openPiece(e.key), data: { 'data-rep-continue': e.key } }));
  const chipGroup = <V extends string | number>(label: string, values: readonly V[], name: (v: V) => ReactNode, on: (v: V) => boolean, press: (v: V) => void, attr: `data-${string}`) => (
    <>
      <GroupLabel>{label}</GroupLabel>
      <div className="lb-chipwrap" role="group" aria-label={label}>
        {values.map((v) => (
          <Chip key={v} on={on(v)} onClick={() => press(v)} {...({ [attr]: v } as Record<`data-${string}`, string | number>)}>
            {name(v)}
          </Chip>
        ))}
      </div>
    </>
  );
  const flip = <T,>(cur: T | undefined, v: T): T | undefined => (cur === v ? undefined : v);
  const formChips = () =>
    chipGroup(
      he ? 'צורה' : 'Form',
      FORMS.map((f) => f.id).filter((id) => lib.some((e) => formOf(e) === id)),
      (id) => (
        <>
          {FORMS.find((x) => x.id === id)?.name[lang]} <span className="k-num">{lib.filter((e) => formOf(e) === id).length}</span>
        </>
      ),
      (id) => pick.form === id,
      (id) => (filterBy({ form: flip(pick.form, id) }), setSheet(null)),
      'data-rep-form',
    );
  const fitting = lib.filter((e) => levelOfTune(e) !== null && fits(e)).length;
  const sheets = (
    <>
      {sheet === 'level' && levels && (
        <Sheet title={he ? 'הרמה שלך ברפרטואר' : 'Your repertoire level'} onClose={() => setSheet(null)} lang={lang} data-library-level-sheet="1">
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
                      icon={it ? <ComposerPortrait k={it.composerKey} size={40} /> : <KeyTile std={tune!.id} />}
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
          <Rows>
            <Row name={goal.title[lang]} hint={goalLine} icon={<NextTile />} {...(goal.next ? { onClick: () => void goalOpen() } : {})} chevron={false} data-rep-goal-row={goal.id} />
          </Rows>
        </Sheet>
      )}
      {sheet === 'form' && (
        <Sheet title={he ? 'צורה' : 'Form'} onClose={() => setSheet(null)} lang={lang} data-rep-form-sheet="1">
          {formChips()}
        </Sheet>
      )}
      {sheet === 'filters' && (
        <Sheet
          title={he ? 'מסננים' : 'Filters'}
          onClose={() => setSheet(null)}
          lang={lang}
          data-library-filters="1"
          actions={
            byLevel ? (
              <Button size="lg" variant="primary" block onClick={() => setSheet(null)} data-library-filters-done="1">
                {he ? (fitting === 1 ? 'הצגת שיר אחד' : `הצגת ${fitting} שירים`) : `Show ${fitting} ${fitting === 1 ? 'tune' : 'tunes'}`}
              </Button>
            ) : undefined
          }
        >
          {byLevel ? (
            <>
              {narrow && formChips()}
              {chipGroup(he ? 'סגנון' : 'Style', Object.keys(STYLE_WORD).filter((x) => lib.some((e) => styleOf(e) === x)), (x) => STYLE_WORD[x][lang], (x) => pick.style === x, (x) => filterBy({ style: flip(pick.style, x) }), 'data-rep-style-pick')}
              {chipGroup(he ? 'סולם' : 'Home key', KEY_NAME.map((_, i) => i).filter((k) => lib.some((e) => homeKeyOf(e) === k)), (k) => <bdi dir="ltr">{KEY_NAME[k]}</bdi>, (k) => pick.key === k, (k) => filterBy({ key: flip(pick.key, k) }), 'data-rep-key-pick')}
              {chipGroup(he ? 'התקדמות' : 'Progress', ['started', 'learned'] as const, (x) => PROGRESS[x][lang], (x) => pick.status === x, (x) => filterBy({ status: flip(pick.status, x) }), 'data-library-status')}
            </>
          ) : (
            chipGroup<StyleId | 'all'>(he ? 'סגנון' : 'Style', [...(p.styles ?? []).filter(styleHas), 'all'], (x) => (x === 'all' ? (he ? 'כל הסגנונות' : 'All styles') : STYLE_TEXT[x][lang]), (x) => styleF === x, (x) => (setStyleF(x), setSheet(null)), 'data-rep-style-pick')
          )}
        </Sheet>
      )}
      {sheet === 'marks' && (
        <Sheet title={he ? 'מה הסימנים אומרים' : 'What the marks mean'} onClose={() => setSheet(null)} lang={lang} data-library-info-sheet="1">
          <p className="k-note lb-legend rf-leg">
            <span className="rf-key">
              <bdi dir="ltr">Gm</bdi>
            </span>
            <span>{he ? 'הסולם שהשיר כתוב בו.' : 'The home key of the tune.'}</span>
          </p>
          <p className="k-note lb-legend rf-leg">
            <Pill>{statusWord('learning', lang)}</Pill>
            <span>{he ? 'ניגנתם את השיר, והוא עוד לא נלמד.' : 'You have played it, and it is not learned yet.'}</span>
          </p>
          <MarksLegend lang={lang} className="lb-marks-legend" />
        </Sheet>
      )}
      {adding && <AddPieceSheet lang={lang} onClose={() => setAdding(false)} onAdd={(s) => (setAdding(false), p.onAdd(s))} onTemplate={(id) => (setAdding(false), p.onTemplate(id))} onSheets={(sh) => {
        const k = p.onSheets(sh);
        if (k) {
          setAdding(false);
          setView({ tab: 'mine', piece: k }, true);
        }
      }} />}
    </>
  );
  // (a tab with no level to say shows its goal in the level's place, once)
  const lv = levelShown(levels);
  const styled = (p.styles ?? []).some(styleHas);
  const list = (
    <RepFrame
      lang={lang}
      narrow={narrow}
      attrs={{ 'data-repertoire': course, 'data-rep-tab': at ?? '' }}
      title={he ? 'רפרטואר' : 'Repertoire'}
      onBack={p.onBack}
      tabs={p.tabs}
      search={{ value: q, onChange: setQ, hint: he ? 'חיפוש יצירה' : 'Search a piece', data: { 'data-rep-search': 1 } }}
      onAdd={() => setAdding(true)}
      onInfo={() => setSheet('marks')}
      lv={lv}
      onLevel={() => setSheet('level')}
      goal={
        lv !== null
          ? null
          : {
              title: goal.title[lang],
              share: goalShare,
              line: (
                <>
                  {goalLine}
                  {goal.next && <> · {goal.next.title[lang]}</>}
                </>
              ),
              ...(goal.next ? { onOpen: () => void goalOpen() } : {}),
              data: { 'data-rep-goal': goal.id },
            }
      }
      cards={lv !== null && going.length < STRIP ? [...going, goalCard] : going}
      going={hasLevel ? my.prog.length : begunLib.length}
      mine={mineRows.length + (hasLevel ? 0 : lib.filter((e) => statusOf(e) !== 'new').length) + mine.filter((e) => e.ref.kind !== 'score' || !mineRows.some((r) => r.id === (e.ref as { id: string }).id)).length}
      groups={
        byLevel
          ? [...levelsHere.map((n) => ({ id: String(n), name: levelLabel(n, lang), ...(n > 0 ? { short: String(n) } : {}), data: { 'data-library-level': n } })), { id: 'songs', name: he ? 'שירי פופ ועם' : 'Songs', data: { 'data-rep-tier': 1 } }]
          : ([1, 2, 3, 4] as const).map((t) => ({ id: String(t), name: tabName(t)[lang], data: { 'data-rep-tier': t } }))
      }
      at={q.trim() ? null : at}
      onAt={setAt}
      you={byLevel && levels && levels.level !== null ? String(levels.level) : null}
      filters={
        byLevel
          ? [
              { id: 'form', label: he ? 'צורה' : 'Form', on: !!pick.form, onOpen: () => setSheet('form'), data: { 'data-rep-form-chip': 1 } },
              { id: 'filters', label: he ? 'מסננים' : 'Filters', on: !!(pick.style || pick.key !== undefined || pick.status), onOpen: () => setSheet('filters'), data: { 'data-rep-filters-chip': 1 } },
            ]
          : styled
            ? [{ id: 'filters', label: he ? 'סגנון' : 'Style', on: styleF !== 'all', onOpen: () => setSheet('filters'), data: { 'data-rep-filters-chip': 1, 'data-rep-style': styleF } }]
            : []
      }
    >
      {active.length > 0 && at !== null && (at === 'all' || /^\d$/.test(at)) && !q.trim() && (
        <div className="lb-active" data-library-active={active.length}>
          {active.map((a) => (
            <Chip key={a.id} on onRemove={a.off} lang={lang} data-library-active-chip={a.id}>
              {a.label}
            </Chip>
          ))}
        </div>
      )}
      {body}
      <div className="rf-foot">
        {narrow && marksLink}
        <Tap className="link" onClick={() => setLists(true)} data-rep-lists="1">
          {he ? 'שלוש הרשימות: יודעים · לומדים · הבא' : 'Three lists: know · learning · next'}
        </Tap>
        {p.onSongbook && (
          <Tap className="link" onClick={p.onSongbook} data-rep-songbook="1">
            {he ? 'כל שירי נחלת הכלל' : 'All public-domain songs'}
          </Tap>
        )}
        {p.onClassical && !p.tabs && (
          <Tap className="link" onClick={p.onClassical} data-rep-classical="1">
            {he ? 'הספרייה' : 'The library'}
          </Tap>
        )}
      </div>
      {sheets}
    </RepFrame>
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
      if (ref.kind === 'tune' && courseKind(course) === 'kit') return { en: 'Play its song form with the band', he: 'לנגן את מבנה השיר עם הלהקה' };
      if (ref.kind === 'tune' && chordsOnNeck(courseProfile(course))) return { en: 'Strum the chords', he: 'לפרוט את האקורדים' };
      return courseProfile(course)?.bassLine ? { en: 'Comp it: walk the changes', he: 'ללוות: בס מהלך' } : { en: 'Comp it', he: 'ללוות אותו' };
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
            {courseKind(course) === 'keyboard' && (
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
                {f.name[lang]} (<bdi dir="ltr">{f.key}</bdi>, {he ? 'תיבות' : 'bars'} <bdi dir="ltr">{f.bars.slice(0, 3).join(', ')}</bdi>)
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
          {he ? 'לשנן' : 'Memorize'} · <bdi>{memoWords(props.memoDone, lang)}</bdi>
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
