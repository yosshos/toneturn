// The classical library (RESEARCH-CLASSICAL-PIECES-2026-12-01; design pass 2026-12-08, docs/SPEC-DESIGN-PASS.md §8):
// piano pieces and études in the public domain, in our own engraving. One search field, one filter bar (Level · Composer
// · Filters, each a sheet), the composer strip (portraits), My pieces, the next needs with their picks, and folding level
// sections — the learner's level open, the rest folded. Owner 2026-12-19 (docs/mock-repertoire-etudes.html): Repertoire
// · Classical holds Repertoire's two sub-areas, so each level splits into Pieces and Études (piano), each with its count
// and its own Show all; a folded level names both counts. A composer filter shows that composer's pieces by collection.
// Each row: portrait, title (2 lines), "Composer · catalogue", the stage it reached. A piece opens in the piece coach.
// Wide: a filter column (search, composers; owner 2026-12-19: no Level list) beside the sections, rows in two columns. No emoji.

import { surname } from './composerName';
import { ETUDE_PART_NAME, etudePartOf } from '../engine/etudes';
import { pieceInstOf } from '../engine/registry';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TitleText } from './BidiText';
import { libraryFor, libraryIdOf, libraryItem } from '../content/classicalLibrary';
import { pieceInstrument, type PieceInstrumentId } from '../engine/piece/instrument';
import { browseLibrary, facetsOf, sortByStanding, type LibFilter } from '../engine/library/browse';
import { collectionOf, composerIndex, groupByCollection, type ComposerEntry } from '../engine/library/collections';
import { TECHNIQUE_NAME, type LibraryItem, type LibraryType, type TechniqueTag } from '../engine/library/schema';
import { gradeHint } from '../engine/progressModel';
import { continuePieces, libraryProgress, libraryStandings, loadPieces, myPieceCards, MyPiecesList, openLibraryPiece, piecesInTrack, stageName, type StoredPiece } from './Pieces';
import { Icon } from './icons';
import { LineIcon } from './LineIcon';
import { FoldGroup, useFoldGroups } from './FoldGroup';
import { currentLevelGroup, nearestLevel } from '../engine/library/foldRule';
import { Button, Card, Chip, GroupLabel, IconButton, Pill, Row, Rows, Sheet, BetaPill } from './kit';
import { ComposerPortrait } from './ComposerPortrait';
import { StepLegend, StepMark } from './StepMark';
import { MARK_WORD, MarkGlyph, MarksLegend } from './PieceMarks';
import { stepOf } from '../engine/library/levelStep';
import { syllabusOf } from '../engine/library/syllabus';
import { SyllabusLegend, SyllabusTag } from './SyllabusTag';
import { courseLevelsOf, trackLevelsOf } from './courseProgress';
import { hasTracks } from '../engine/tracks';
import { trackOfPiece, trackOfTag } from '../engine/styles';
import { store } from './services';
import '../classical.css';
import { ReportButton } from './ReportProblem';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';
import { catalogueText, clsName, courseOfInstrument, PERIOD, fillsLine, ladderOf, LIBRARY_VIEW_KEY, repPill, repTabLevels } from './RepShelf';
import { RepLevels } from './RepLevels';
import { pieceNeedOf, type PieceNeed } from '../engine/repLadder';
import type { PieceSub } from '../engine/progressView';
import type { Period } from '../engine/library/schema';
import { charClassOf } from '../engine/piece/repState';
import { countNoun } from '../engine/plural';
import { levelLabel } from '../engine/levelLabel';

type Lang = 'en' | 'he';
/** The progress filter (owner 2026-12-18: no "New" word, a piece not started is just not in either). */
type Status = 'started' | 'learned';
type Prog = ReturnType<typeof libraryProgress>;
type SheetId = 'level' | 'composer' | 'filters' | 'info' | null;

const TYPE: Record<LibraryType, { en: string; he: string }> = { piece: { en: 'Pieces', he: 'יצירות' }, etude: { en: 'Études', he: 'אטיודים' } };
const STATUS: Record<Status, { en: string; he: string }> = { started: { en: 'Learning', he: 'בלמידה' }, learned: { en: 'Learned', he: 'נלמדו' } };

/** The view survives opening a piece and coming back (never lose progress): composer, search, filters. */
const VIEW_KEY = LIBRARY_VIEW_KEY;
/** An open section shows its first rows, then "Show all N". */
const FIRST = 8;
/** A level's Pieces and Études sub-lists show their first four rows each (docs/mock-repertoire-etudes.html). */
const FIRST_SUB = 4;
/** The picks under each need line. */
/** "Fills it: Romantic period" — the period a pick adds (the need line names "a piece from another period"). */
const PERIOD_FILL: Record<Period, { en: string; he: string }> = {
  renaissance: { en: 'Renaissance', he: 'תקופת הרנסנס' },
  baroque: { en: 'Baroque period', he: 'תקופת הבארוק' },
  classical: { en: 'Classical era', he: 'התקופה הקלאסית' },
  romantic: { en: 'Romantic period', he: 'התקופה הרומנטית' },
  impressionist: { en: 'Impressionism', he: 'האימפרסיוניזם' },
  modern: { en: 'Early modern period', he: 'התקופה המודרנית המוקדמת' },
  'jazz-roots': { en: 'Jazz roots', he: 'שורשי הג׳אז' },
};

interface View {
  composer: string | null;
  f: LibFilter;
  status: Status | null;
  /** SPEC-REPERTOIRE-READING §6.1: only the pieces that fill something toward the next level. */
  fills?: boolean;
}
function readView(instrument: string, initial?: LibFilter): View {
  const base: View = { composer: null, f: initial ?? {}, status: null };
  if (initial) return base;
  try {
    const v = JSON.parse(sessionStorage.getItem(`${VIEW_KEY}.${instrument}`) ?? 'null') as Partial<View> | null;
    return v && typeof v === 'object' ? { composer: typeof v.composer === 'string' ? v.composer : null, f: v.f ?? {}, status: v.status === 'started' || v.status === 'learned' ? v.status : null, ...(v.fills ? { fills: true } : {}) } : base;
  } catch {
    return base;
  }
}
const statusOf = (prog: Prog, id: string): Status | null => {
  const p = prog.get(id);
  return !p?.stage ? null : p.done ? 'learned' : 'started';
};


function useWide(): boolean {
  const q = '(min-width: 1100px)';
  const [w, setW] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(q);
    const on = () => setW(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return w;
}

/** The track this library's pieces count toward (SPEC-MULTI-TRACK §0: an item surface reads its own track). */
const LIB_TRACK = trackOfTag(trackOfPiece({ style: 'classical' }) ?? 'shared');

export function ClassicalLibraryScreen({ lang, onBack, onOpen, initial, instrument = BOUNDARY_DEFAULTS.instrumentDefault, tabs }: { /** IA 2026-12-07: Repertoire's Jazz / Classical tabs under the head (RepTabs). */ tabs?: ReactNode; lang: Lang; onBack: () => void; /** A library piece is ready on this device: open it in the piece coach. */ onOpen: (storedId: string) => void; initial?: LibFilter; /** The piano library, or the guitar library (Beta; the same coach, piece/instrument.ts). */ instrument?: PieceInstrumentId }) {
  const he = lang === 'he';
  const inst = pieceInstrument(instrument);
  const guitar = instrument === 'guitar';
  const LIBRARY = useMemo(() => libraryFor(instrument), [instrument]);
  const [view, setView] = useState<View>(() => readView(instrument, initial));
  const { composer, f, status, fills: fillsOn } = view;
  const [sheet, setSheet] = useState<SheetId>(null);
  const [showAll, setShowAll] = useState<string[]>([]);
  const [prog, setProg] = useState<Prog>(new Map());
  const [stored, setStored] = useState<StoredPiece[]>([]);
  const [allPieces, setAllPieces] = useState<StoredPiece[] | null>(null);
  // the one status order (owner 2026-12-18): learned, in progress, the rest — the library's order inside each
  const standings = useMemo(() => libraryStandings(allPieces ?? []), [allPieces]);
  const [busy, setBusy] = useState<string | null>(null);
  const [myLevel, setMyLevel] = useState<number | null>(null);
  /** A learner without the library's track: the level the shelf opens at (the S level), with no "your level" mark. */
  const [openAt, setOpenAt] = useState<number | null>(null);
  const [cq, setCq] = useState('');
  const wide = useWide();
  useEffect(() => {
    let alive = true;
    void loadPieces()
      .then((ps) => {
        if (!alive) return;
        setProg(libraryProgress(ps));
        setAllPieces(ps);
        setStored(ps.filter((x) => !!x.libId && pieceInstOf(x) === instrument));
      })
      .catch(() => undefined);
    // §8.2: "Your level" = the course's shown level (the same source as Progress), on this device's synced progress.
    // SPEC-MULTI-TRACK §2.7: in a course with tracks it is the library's own track (an item surface, §0: trackLevels);
    // a learner without that track gets no "your level" mark, and the shelf opens at the shared core's level.
    const course = guitar ? 'guitar' : 'keys';
    void store
      .loadProgress()
      .then((p) => {
        if (!alive) return;
        if (!hasTracks(course)) return setMyLevel(courseLevelsOf([course], p)[course] ?? null);
        const v = trackLevelsOf(course, p);
        const mine = v.tracks.find((t) => t.track === LIB_TRACK);
        setMyLevel(mine ? mine.level : null);
        setOpenAt(mine ? null : v.shared.level);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [instrument, guitar]);
  useEffect(() => {
    try {
      sessionStorage.setItem(`${VIEW_KEY}.${instrument}`, JSON.stringify(view));
    } catch {
      /* private mode: the view simply starts fresh */
    }
  }, [view, instrument]);
  const patch = (p: Partial<View>) => setView((v) => ({ ...v, ...p }));
  const setF = (p: Partial<LibFilter>) => setView((v) => ({ ...v, f: { ...v.f, ...p } }));

  // §6.1 the ladder (the one engine): the shelf, what each piece fills, each learned piece's state
  const course = courseOfInstrument(instrument);
  const [ladder, setLadder] = useState<ReturnType<typeof ladderOf>>(null);
  // owner 2026-12-20: the Repertoire level of the classical track and its sub-area rows (Pieces, Études), each with its picks
  const [repLv, setRepLv] = useState<ReturnType<typeof repTabLevels>>(null);
  useEffect(() => {
    if (!allPieces || !course) return;
    // the library is the classical track's: its shelf and needs read that track (SPEC-MULTI-TRACK §0: an item surface)
    const track = course && hasTracks(course) ? (LIB_TRACK ?? undefined) : undefined;
    const id = setTimeout(() => {
      setLadder(ladderOf(course, allPieces, Date.now(), track));
      setRepLv(repTabLevels(course, allPieces, track ?? null));
    }, 0);
    return () => clearTimeout(id);
  }, [allPieces, course]);
  const fillsOf = (id: string) => ladder?.shelf?.fills.get(`rep:lib:${id}`) ?? [];
  const lpOf = (id: string) => ladder?.pieces.find((x) => x.libId === id);

  const facets = useMemo(() => facetsOf(LIBRARY), [LIBRARY]);
  const composers = useMemo(() => composerIndex(LIBRARY), [LIBRARY]);
  const q = (f.q ?? '').trim();
  // the filters without level and composer (the Level sheet counts, the strip); then with them (what the page shows)
  const base = useMemo(() => {
    const xs0 = sortByStanding(browseLibrary(LIBRARY, { ...f, q: undefined, composer: undefined, level: undefined }, lang), (x) => standings.get(x.id));
    const xs = fillsOn && ladder?.shelf ? xs0.filter((x) => (ladder.shelf!.fills.get(`rep:lib:${x.id}`) ?? []).length > 0) : xs0;
    return status ? xs.filter((x) => statusOf(prog, x.id) === status) : xs;
  }, [LIBRARY, f, lang, status, prog, fillsOn, ladder, standings]);
  const shown = useMemo(() => base.filter((x) => (f.level === undefined || x.level === f.level) && (!composer || x.composerKey === composer)), [base, f.level, composer]);
  const results = useMemo(() => (q ? sortByStanding(browseLibrary(shown, { q }, lang), (x) => standings.get(x.id)) : []), [shown, q, lang, standings]);
  const nameHits = useMemo(() => {
    if (!q) return [];
    const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const words = norm(q).split(/\s+/).filter(Boolean);
    return composers.filter((c) => base.some((x) => x.composerKey === c.key) && words.every((w) => norm(`${c.name.en} ${c.name.he} ${c.key}`).includes(w)));
  }, [q, composers, base]);
  const levelCounts = useMemo(() => {
    const m = new Map<number, number>();
    for (const x of base) if (!composer || x.composerKey === composer) m.set(x.level, (m.get(x.level) ?? 0) + 1);
    return m;
  }, [base, composer]);
  const allCount = [...levelCounts.values()].reduce((a, b) => a + b, 0);

  // the learner's level among the library's levels (the nearest one that has pieces); before any level: the level of
  // the piece under way, else the first level
  const levels = facets.levels;
  const continuing = useMemo(() => continuePieces(stored, lang), [stored, lang]);
  const contLevel = continuing.length ? libraryItem(stored.find((s) => s.id === continuing[0].id)?.libId ?? '')?.level : undefined;
  const yourLevel = myLevel !== null && levels.length ? nearestLevel(levels, myLevel)! : null;
  const defaultOpen = currentLevelGroup({ levels, myLevel, underWay: contLevel, shared: openAt });
  // owner 2026-12-19: every level group is folded but the learner's own (one fold rule for every list: ui/FoldGroup.tsx)
  const fold = useFoldGroups(`library.${instrument}`, defaultOpen);

  // the composer strip: most pieces at this level first (the Level filter, else the learner's level), then overall
  const refLevel = f.level ?? defaultOpen;
  const strip = useMemo(() => {
    const at = new Map<string, number>();
    const all = new Map<string, number>();
    for (const x of base) {
      all.set(x.composerKey, (all.get(x.composerKey) ?? 0) + 1);
      if (x.level === refLevel) at.set(x.composerKey, (at.get(x.composerKey) ?? 0) + 1);
    }
    return composers.filter((c) => all.get(c.key)).sort((a, b) => (at.get(b.key) ?? 0) - (at.get(a.key) ?? 0) || (all.get(b.key) ?? 0) - (all.get(a.key) ?? 0) || a.key.localeCompare(b.key));
  }, [base, composers, refLevel]);
  const countOf = (key: string) => base.filter((x) => x.composerKey === key).length;

  const filterCount = (f.type ? 1 : 0) + (f.essential ? 1 : 0) + (f.period ? 1 : 0) + (f.technique ? 1 : 0) + (status ? 1 : 0);
  const activeCount = filterCount + (f.level !== undefined ? 1 : 0) + (composer ? 1 : 0) + (fillsOn ? 1 : 0);
  const clearAll = () => patch({ f: { q: f.q }, status: null, composer: null, fills: false });

  const open = (it: LibraryItem) => {
    if (busy) return;
    setBusy(it.id);
    void openLibraryPiece(it, lang)
      .then(onOpen)
      .finally(() => setBusy(null));
  };

  const T = {
    level: (n: number) => levelLabel(n, he ? 'he' : 'en'),
    pieces: (n: number) => (he ? (n === 1 ? 'יצירה אחת' : `${countNoun(n, 'יצירות', 'he')}`) : `${n} ${n === 1 ? 'piece' : 'pieces'}`),
    etudes: (n: number) => (he ? (n === 1 ? 'אטיוד אחד' : `${n} אטיודים`) : `${n} ${n === 1 ? 'étude' : 'études'}`),
    your: he ? 'הרמה שלך' : 'Your level',
  };
  // "≈ ABRSM 2–3" is an LTR island inside Hebrew (the ≈ stays before the board)
  const hintOf = (lv: number): ReactNode => {
    if (lv === 0) return null; // levelLabel(0) already says "First steps" (owner 2026-12-15: never twice in a row)
    const h = gradeHint(guitar ? 'guitar' : 'keys', lv);
    return h ? <bdi dir="ltr">{`≈ ${h.board} ${h.grade}`}</bdi> : null;
  };
  const dotJoin = (parts: ReactNode[]): ReactNode => parts.filter(Boolean).map((x, i) => <Fragment key={i}>{i ? ' · ' : ''}{x}</Fragment>);
  const composerName = (key: string) => {
    const c = composers.find((x) => x.key === key);
    return c ? surname(c.name[lang]) : key;
  };
  const stagePill = (it: LibraryItem): ReactNode => {
    // §2.7 a learned piece shows its repertoire state (learned / kept / refresh) and credited level
    const rp = repPill(lpOf(it.id), lang);
    const pr = prog.get(it.id);
    // owner 2026-12-13 (ornaments: two marks): a learned piece carries its mark — learned, or fully learned (with every
    // ornament) — before its pill; the legend under the list names both
    const mk = pr?.done ? (pr.full ? 'full' : 'learned') : null;
    const glyph = mk && (
      <span className="lb-mark" role="img" aria-label={MARK_WORD[mk][lang]} title={MARK_WORD[mk][lang]} data-library-mark={mk}>
        <MarkGlyph k={mk} />
      </span>
    );
    const withMark = (x: ReactNode) => (glyph ? <span className="lb-end">{glyph}{x}</span> : x);
    if (rp) return withMark(rp);
    if (!pr?.stage) return null;
    return withMark(<Pill data-stage={pr.done ? 'done' : pr.stage}>{pr.done ? (pr.full ? MARK_WORD.full[lang] : pr.memory ? (he ? 'נלמדה, מהזיכרון' : 'By heart') : MARK_WORD.learned[lang]) : stageName(pr.stage, lang, inst)}</Pill>);
  };

  // ── one piece row (§8.2.7): portrait 40, title with the essential dot (2 lines), "Composer · catalogue", the stage
  const pieceRow = (it: LibraryItem, ctx: 'level' | 'composer' | 'search' | 'pick', groupedWork = false, fillsIt?: string) => {
    const c = ctx === 'composer' ? collectionOf(it) : null;
    const title = c?.short && groupedWork ? c.short[lang] : it.title[lang];
    return (
      <Row
        key={it.id}
        className="lb-row"
        icon={<ComposerPortrait k={it.composerKey} size={40} />}
        name={
          <>
            {it.essential && <i className="lb-ess" title={he ? 'חיונית' : 'Essential'} aria-label={he ? 'חיונית' : 'Essential'} role="img" />}
            <span dir="auto">
              <TitleText text={title} />
            </span>
          </>
        }
        hint={
          <>
            {ctx !== 'composer' && ctx !== 'pick' && (
              <>
                <StepMark n={stepOf(it)} lang={lang} />{' '}
              </>
            )}
            {/* owner 2026-12-14: a piece an exam board lists (ABRSM, Trinity, RCM), its source in the tooltip */}
            {syllabusOf(it.id, it.levelSource) && (
              <>
                <SyllabusTag id={it.id} own={it.levelSource} lang={lang} />{' '}
              </>
            )}
            {ctx === 'composer' ? <span>{T.level(it.level)}</span> : <bdi>{surname(it.composer[lang])}</bdi>}
            {' · '}
            <bdi dir="ltr">{catalogueText(it, lang)}</bdi>
            {ctx === 'search' && <span> · {T.level(it.level)}</span>}
            {etudePartOf(it) ? (
              // owner 2026-12-19: in a level's Études list (its label says étude) and in a pick, the étude's kind, the words the
              // need line speaks in; elsewhere (search, a composer's page) it says it is an étude. A pick that fills the kind
              // names it once, in its Fills line
              fillsIt && ctx === 'pick' ? null : ctx === 'level' || ctx === 'pick' ? (
                <>
                  {' · '}
                  <span data-library-etude={etudePartOf(it)!}>{ETUDE_PART_NAME[etudePartOf(it)!][lang]}</span>
                </>
              ) : (
                <>
                  {' · '}
                  <span data-library-etude="1">{he ? 'אטיוד' : 'Étude'}</span>
                </>
              )
            ) : (
              <>
                {' · '}
                <span data-library-cls={charClassOf(it)}>{clsName(charClassOf(it), lang, it.period)}</span>
              </>
            )}
            {fillsIt ? (
              <span className="rs-fills" data-rep-fills-it="1">
                {he ? 'משלים: ' : 'Fills it: '}
                {fillsIt}
              </span>
            ) : fillsOn && fillsOf(it.id).length > 0 && ladder?.shelf && (
              // the "fills" view (opened from the Repertoire shelf) says why each row is listed; the level lists do not
              // (owner 2026-12-19 mockup: the picks under the need lines carry "Fills it")
              <span className="rs-fills" data-rep-fills={fillsOf(it.id).join(' ')}>
                {fillsLine(fillsOf(it.id), ladder.shelf.target, lang, it.period)}
              </span>
            )}
          </>
        }
        end={stagePill(it)}
        chevron={false}
        onClick={() => open(it)}
        data-library-item={it.id}
        data-library-stage={prog.get(it.id)?.stage ?? ''}
        data-busy={busy === it.id ? 1 : undefined}
      />
    );
  };

  // ── the head, search, filter bar, active chips (a chip in the bar opens its sheet and lights up when set; the value
  // itself shows once, as a removable chip under the bar)
  const head = (
    <header className="screen-head lb-head">
      <button className="icon-btn" onClick={onBack} aria-label={he ? 'חזרה' : 'Back'}>
        <Icon k="back" />
      </button>
      {/* the Beta pill sits under the title: beside it, the head's buttons left the screen at 320 px */}
      <span className="lb-title">
        <h1>{tabs ? (he ? 'רפרטואר' : 'Repertoire') : guitar ? (he ? 'ספרייה לגיטרה' : 'Guitar library') : he ? 'ספרייה' : 'Library'}</h1>
        <BetaPill lang={lang} when={!!inst.beta} data-library-beta="1" />
      </span>
      <IconButton icon={<LineIcon k="about" size={18} />} label={he ? 'על הספרייה' : 'About the library'} onClick={() => setSheet('info')} data-library-info="1" />
      <ReportButton />
    </header>
  );
  const search = (
    <label className="lb-search">
      <LineIcon k="search" size={18} />
      <input type="search" value={f.q ?? ''} onChange={(e) => setF({ q: e.target.value })} placeholder={he ? 'חיפוש יצירה או מלחין' : 'Search a piece or composer'} aria-label={he ? 'חיפוש בספרייה' : 'Search the library'} data-library-search="1" enterKeyHint="search" />
      {q && <IconButton icon={<LineIcon k="x" size={16} />} label={he ? 'ניקוי החיפוש' : 'Clear the search'} onClick={() => setF({ q: '' })} data-library-search-clear="1" />}
    </label>
  );
  const dd = <LineIcon k="chev" size={14} className="lb-dd" />;
  const filterBar = (
    <div className="lb-fbar" data-library-bar="1">
      {!wide && (
        <Chip on={f.level !== undefined} onClick={() => setSheet('level')} data-library-level-chip="1">
          {f.level !== undefined ? (he ? 'רמה' : 'Level') : he ? 'רמה: הכול' : 'Level: all'}
          {dd}
        </Chip>
      )}
      {!wide && (
        <Chip on={!!composer} onClick={() => setSheet('composer')} data-library-composer-chip="1">
          {he ? 'מלחין' : 'Composer'}
          {dd}
        </Chip>
      )}
      <Chip on={filterCount > 0} onClick={() => setSheet('filters')} data-library-filter="1">
        {he ? 'מסננים' : 'Filters'}
        {filterCount > 0 && <span className="lb-fcount"> · {filterCount}</span>}
        {dd}
      </Chip>
    </div>
  );
  const active: { id: string; label: ReactNode; off: () => void }[] = [
    ...(fillsOn && ladder?.shelf ? [{ id: 'fills', label: he ? `משלימות ל${T.level(ladder.shelf.target)}` : `Fills ${T.level(ladder.shelf.target)}`, off: () => patch({ fills: false }) }] : []),
    ...(f.level !== undefined ? [{ id: 'level', label: T.level(f.level), off: () => setF({ level: undefined }) }] : []),
    ...(composer ? [{ id: 'composer', label: <bdi>{composerName(composer)}</bdi>, off: () => patch({ composer: null }) }] : []),
    ...(f.type ? [{ id: 'type', label: TYPE[f.type][lang], off: () => setF({ type: undefined }) }] : []),
    ...(f.essential ? [{ id: 'essential', label: he ? 'חיוניות' : 'Essential', off: () => setF({ essential: undefined }) }] : []),
    ...(status ? [{ id: 'status', label: STATUS[status][lang], off: () => patch({ status: null }) }] : []),
    ...(f.period ? [{ id: 'period', label: PERIOD[f.period][lang], off: () => setF({ period: undefined }) }] : []),
    ...(f.technique ? [{ id: 'technique', label: TECHNIQUE_NAME[f.technique][lang], off: () => setF({ technique: undefined }) }] : []),
  ];
  const activeRow = active.length > 0 && (
    <div className="lb-active" data-library-active={active.length}>
      {active.map((a) => (
        <Chip key={a.id} on onRemove={a.off} lang={lang} data-library-active-chip={a.id}>
          {a.label}
        </Chip>
      ))}
      {activeCount >= 2 && (
        <Button size="sm" variant="ghost" onClick={clearAll} data-library-clear-all="1">
          {he ? 'ניקוי הכול' : 'Clear all'}
        </Button>
      )}
    </div>
  );

  // ── level radios (the phone's Level sheet only; wide has no Level list, the folding sections are the levels) and the composer grid
  const levelRadios = (after: () => void) => (
    <div className="lb-radios" role="radiogroup" aria-label={he ? 'רמה' : 'Level'}>
      {[undefined, ...levels].map((lv) => {
        const on = f.level === lv;
        const n = lv === undefined ? allCount : levelCounts.get(lv) ?? 0;
        return (
          <button
            key={lv ?? 'all'}
            type="button"
            role="radio"
            aria-checked={on}
            className={`lb-radio${on ? ' on' : ''}`}
            onClick={() => {
              setF({ level: lv });
              after();
            }}
            data-library-level-pick={lv ?? 'all'}
          >
            <i aria-hidden="true" />
            <span className="lb-radio-tx">
              <span>{lv === undefined ? (he ? 'כל הרמות' : 'All levels') : dotJoin([T.level(lv), hintOf(lv)])}</span>
              {lv !== undefined && lv === yourLevel && <Pill data-your-level={yourLevel ?? undefined}>{T.your}</Pill>}
            </span>
            <small className="k-num">{n}</small>
          </button>
        );
      })}
    </div>
  );
  const composerGrid = (list: ComposerEntry[], after?: () => void) => (
    <div className="lb-cgrid" role="list">
      {list.map((c) => (
        <button
          key={c.key}
          type="button"
          role="listitem"
          className={`lb-cpick${composer === c.key ? ' on' : ''}`}
          aria-pressed={composer === c.key}
          onClick={() => {
            patch({ composer: composer === c.key ? null : c.key, f: { ...f, q: '' } });
            after?.();
          }}
          data-library-composer-open={c.key}
        >
          <ComposerPortrait k={c.key} size={52} />
          <bdi className="lb-cname">{surname(c.name[lang])}</bdi>
          <small className="k-num">{countOf(c.key)}</small>
        </button>
      ))}
    </div>
  );

  // ── the body
  const empty = !LIBRARY.length;
  const noResults = (
    <div className="lb-empty" data-library-empty="1">
      <p>{empty ? (he ? 'היצירות יגיעו אחרי שהתווים שלהן ייבדקו וייובאו.' : 'The pieces arrive once their scores are checked and imported.') : he ? 'לא נמצאה יצירה.' : 'No piece found.'}</p>
      {!empty && <p className="k-note">{he ? 'נסו שם של מלחין, מספר קטלוגי (BWV 846, Op. 100) או פחות מסננים.' : 'Try a composer, a catalog number (BWV 846, Op. 100) or fewer filters.'}</p>}
      {!empty && (q || activeCount > 0) && (
        <Button size="sm" variant="tonal" onClick={() => patch({ f: {}, status: null, composer: null })} data-library-reset="1">
          {he ? 'לנקות חיפוש ומסננים' : 'Clear search and filters'}
        </Button>
      )}
    </div>
  );
  const composerEntry = composer ? composers.find((c) => c.key === composer) ?? null : null;
  const groups = useMemo(() => (composerEntry ? groupByCollection(shown, lang) : []), [composerEntry, shown, lang]);
  const byLevel = useMemo(() => {
    const m = new Map<number, LibraryItem[]>();
    for (const x of shown) m.set(x.level, [...(m.get(x.level) ?? []), x]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [shown]);

  let body: ReactNode;
  if (empty) body = noResults;
  else if (q) {
    body = (
      <section data-library-results={results.length}>
        {nameHits.length > 0 && (
          <>
            <GroupLabel>{he ? 'מלחינים' : 'Composers'}</GroupLabel>
            {composerGrid(nameHits)}
          </>
        )}
        {results.length ? (
          <>
            <GroupLabel>
              {he ? 'יצירות' : 'Pieces'} <span className="k-num lb-count">{results.length}</span>
            </GroupLabel>
            <Rows className="lb-rows">{results.map((it) => pieceRow(it, 'search'))}</Rows>
          </>
        ) : (
          !nameHits.length && noResults
        )}
      </section>
    );
  } else if (composerEntry) {
    const c = composerEntry;
    const years = c.born ? `${c.born}–${c.died}` : '';
    body = (
      <section className="lb-cpage" data-library-composer={c.key}>
        <div className="lb-chead">
          <ComposerPortrait k={c.key} size={52} />
          <span className="lb-chead-tx">
            <b dir="auto">{c.name[lang]}</b>
            {he && (
              <small dir="ltr" className="lb-orig">
                {c.name.en}
              </small>
            )}
            <small>
              {years && <bdi dir="ltr">{years}</bdi>}
              {years && ' · '}
              {PERIOD[c.period][lang]} · {T.pieces(shown.length)}
            </small>
          </span>
        </div>
        {groups.length
          ? groups.map((g) => (
              <Card
                key={g.collection?.key ?? 'other'}
                flush
                title={
                  <>
                    <span dir="auto">{g.collection ? g.collection.name[lang] : groups.length === 1 ? (he ? 'יצירות' : 'Pieces') : he ? 'יצירות נוספות' : 'Other pieces'}</span>
                    {g.collection?.stem && <bdi className="lb-stem"> {g.collection.stem}</bdi>}
                  </>
                }
                caption={<span className="k-num">{g.items.length}</span>}
                data-library-collection={g.collection?.key ?? 'other'}
              >
                <Rows className="lb-rows">{g.items.map((it) => pieceRow(it, 'composer', !!g.collection && collectionOf(it).key === g.collection.key))}</Rows>
              </Card>
            ))
          : noResults}
      </section>
    );
  } else {
    body = byLevel.length
      ? byLevel.map(([lv, xs]) => {
          const isOpen = f.level !== undefined || fold.isOpen(lv);
          const all = showAll.includes(String(lv)) || xs.length <= FIRST + 1;
          const learning = xs.filter((x) => statusOf(prog, x.id) === 'started').length;
          const learned = xs.filter((x) => statusOf(prog, x.id) === 'learned').length;
          // owner 2026-12-19: on the piano a level holds Repertoire's two sub-areas, Pieces and Études, named with both counts
          const ets = guitar ? [] : xs.filter((x) => etudePartOf(x));
          const pcs = ets.length ? xs.filter((x) => !etudePartOf(x)) : xs;
          const hint = dotJoin([
            hintOf(lv),
            T.pieces(pcs.length),
            ets.length ? T.etudes(ets.length) : null,
            // Hebrew as labels (a level holds pieces, feminine, and études, masculine): "בלמידה: 1", "נלמדו: 2"
            learning ? (he ? `בלמידה: ${learning}` : `${learning} learning`) : null,
            learned ? (he ? `נלמדו: ${learned}` : `${learned} learned`) : null,
          ]);
          const subList = (key: 'p' | 'e', rows: LibraryItem[], name: string, note?: string) => {
            const k = `${lv}:${key}`;
            const open = showAll.includes(k) || rows.length <= FIRST_SUB + 1;
            return (
              <Fragment key={key}>
                <div className="lb-sub" data-library-sub={key === 'p' ? 'pieces' : 'etudes'} data-library-sub-n={rows.length}>
                  <span>{name}</span>
                  <small>{dotJoin([<span key="n" className="k-num">{rows.length}</span>, note ?? null])}</small>
                </div>
                <Rows className="lb-rows">{(open ? rows : rows.slice(0, FIRST_SUB)).map((it) => pieceRow(it, 'level'))}</Rows>
                {rows.length > FIRST_SUB + 1 && (
                  <Button size="sm" variant="ghost" block className="lb-more" onClick={() => setShowAll((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))} aria-expanded={open} data-library-more={k}>
                    {open ? (he ? 'פחות' : 'Show fewer') : he ? `הצגת כל ה־${rows.length}` : `Show all ${rows.length}`}
                  </Button>
                )}
              </Fragment>
            );
          };
          return (
            <FoldGroup
              key={lv}
              open={isOpen}
              onToggle={() => (f.level !== undefined ? setF({ level: undefined }) : fold.toggle(lv))}
              attrs={{ 'data-library-level-group': lv }}
              headAttrs={{ 'data-library-lv-toggle': lv }}
              title={
                <>
                  {T.level(lv)}
                  {lv === yourLevel && <Pill data-your-level={yourLevel ?? undefined}>{T.your}</Pill>}
                </>
              }
              hint={hint}
            >
              {ets.length ? (
                <>
                  {pcs.length > 0 && subList('p', pcs, he ? 'יצירות' : 'Pieces')}
                  {subList('e', ets, he ? 'אטיודים' : 'Études', he ? 'מאמנים טכניקה אחת בתוך מוזיקה' : 'train one technique inside real music')}
                </>
              ) : (
                <>
                  <Rows className="lb-rows">{(all ? xs : xs.slice(0, FIRST)).map((it) => pieceRow(it, 'level'))}</Rows>
                  {xs.length > FIRST + 1 && (
                    <Button size="sm" variant="ghost" block className="lb-more" onClick={() => setShowAll((s) => (s.includes(String(lv)) ? s.filter((x) => x !== String(lv)) : [...s, String(lv)]))} aria-expanded={all} data-library-more={lv}>
                      {all ? (he ? 'פחות' : 'Show fewer') : he ? `הצגת כל ה־${xs.length}` : `Show all ${xs.length}`}
                    </Button>
                  )}
                </>
              )}
            </FoldGroup>
          );
        })
      : noResults;
  }

  // My pieces (owner 2026-12-13 as Continue, 2026-12-18, 2026-12-20): the one block (Pieces.tsx MyPiecesList), first under the
  // header; the classical track's pieces only (the one track rule, tracks.ts pieceInTrack)
  const mineRows = useMemo(() => (!q && !composerEntry ? myPieceCards(piecesInTrack((allPieces ?? []).filter((x) => pieceInstOf(x) === instrument), course && hasTracks(course) ? LIB_TRACK : null), lang) : []), [allPieces, q, composerEntry, instrument, lang]);
  const mineCard = <MyPiecesList rows={mineRows} lang={lang} onOpen={onOpen} />;
  // owner 2026-12-19 (docs/mock-repertoire-etudes.html): the shared engine's next-need lines, directly under My pieces —
  // Pieces first, Études second — each followed by its first picks tagged "Fills it" (what the pick adds)
  const fillWord = (sub: PieceSub, n: PieceNeed, it: LibraryItem): string => {
    if (sub === 'etudes') return n.kind === 'part' && etudePartOf(it) ? ETUDE_PART_NAME[etudePartOf(it)!][lang] : T.level(n.target);
    if (n.kind === 'period' && it.period) return PERIOD_FILL[it.period][lang];
    if (n.kind === 'character') return clsName(charClassOf(it), lang, it.period);
    if (n.kind === 'key') return he ? 'סולם חדש' : 'new key';
    return T.level(n.target);
  };
  // owner 2026-12-20: the Repertoire level and its sub-areas come first in the column, then My pieces
  const levelsEl = !q && !composerEntry && repLv && (
    <RepLevels
      course={course!}
      lang={lang}
      level={repLv.level}
      placed={repLv.placed}
      subs={repLv.subs}
      track={LIB_TRACK ?? 'classical'}
      picks={(sub, shelf) => {
        const need = pieceNeedOf(shelf);
        const picks = shelf.picks.map((x) => libraryItem(libraryIdOf(x.exId.replace(/^rep:/, '')) ?? '')).filter((x): x is LibraryItem => !!x);
        return picks.length > 0 && <Rows className="lb-rows rl-picks">{picks.map((it) => pieceRow(it, 'pick', false, need && sub !== 'standards' ? fillWord(sub, need, it) : undefined))}</Rows>;
      }}
    />
  );

  const stripEl = !q && !composerEntry && !wide && strip.length > 1 && (
    <div className="lb-strip" role="list" aria-label={he ? 'מלחינים' : 'Composers'} data-library-strip="1">
      {strip.map((c) => (
        <button key={c.key} type="button" role="listitem" className="lb-sc" onClick={() => patch({ composer: c.key, f: { ...f, q: '' } })} data-library-composer-open={c.key}>
          <ComposerPortrait k={c.key} size={52} />
          <bdi>{surname(c.name[lang])}</bdi>
        </button>
      ))}
    </div>
  );

  const foot = guitar
    ? he
      ? 'גיטרה קלאסית, בנחלת הכלל. בטא: המיקרופון מקשיב לצלילים ולזמן; הדינמיקה עוד לא נמדדת.'
      : 'Classical guitar, public domain. Beta: the microphone listens for the notes and their time; dynamics are not measured yet.'
    : he
      ? 'כל היצירות בנחלת הכלל, בתווים שכתבנו בעצמנו ונבדקו תיבה אחר תיבה.'
      : 'Every piece is in the public domain, in our own engraving, checked bar by bar.';
  const essentialNote = (
    <p className="k-note lb-legend">
      <i className="lb-ess" aria-hidden="true" />
      {he ? 'חיונית: היצירות שכל רמה נשענת עליהן.' : 'Essential: the pieces each level builds on.'}
    </p>
  );
  const chipGroup = <V extends string>(label: string, values: readonly V[], name: (v: V) => string, on: (v: V) => boolean, pick: (v: V) => void, attr: `data-${string}`) => (
    <>
      <GroupLabel>{label}</GroupLabel>
      <div className="lb-chipwrap" role="group" aria-label={label}>
        {values.map((v) => (
          <Chip key={v} on={on(v)} onClick={() => pick(v)} {...({ [attr]: v } as Record<`data-${string}`, string>)}>
            {name(v)}
          </Chip>
        ))}
      </div>
    </>
  );

  const sheets = (
    <>
      {sheet === 'level' && (
        <Sheet title={he ? 'רמה' : 'Level'} onClose={() => setSheet(null)} lang={lang} data-library-level-sheet="1">
          {levelRadios(() => setSheet(null))}
          <p className="k-note">{he ? 'לבחור רמה אחת, או את כולן. הרמה שלך מסומנת.' : 'Pick one level or all. Your level is marked.'}</p>
        </Sheet>
      )}
      {sheet === 'composer' && (
        <Sheet title={he ? 'מלחין' : 'Composer'} onClose={() => setSheet(null)} lang={lang} data-library-composer-sheet="1">
          <label className="lb-search">
            <LineIcon k="search" size={18} />
            <input type="search" value={cq} onChange={(e) => setCq(e.target.value)} placeholder={he ? 'חיפוש מלחין' : 'Search a composer'} aria-label={he ? 'חיפוש מלחין' : 'Search a composer'} data-library-composer-search="1" />
          </label>
          {composerGrid(
            strip.filter((c) => {
              const n = cq.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
              return !n || `${c.name.en} ${c.name.he} ${c.key}`.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(n);
            }),
            () => setSheet(null),
          )}
        </Sheet>
      )}
      {sheet === 'filters' && (
        <Sheet
          title={he ? 'מסננים' : 'Filters'}
          onClose={() => setSheet(null)}
          lang={lang}
          data-library-filters="1"
          actions={
            <>
              <Button size="lg" variant="primary" block onClick={() => setSheet(null)} data-library-filters-done="1">
                {he ? `הצגת ${T.pieces(shown.length)}` : `Show ${T.pieces(shown.length)}`}
              </Button>
              {filterCount > 0 && (
                <Button size="md" variant="ghost" block onClick={() => patch({ f: { q: f.q, level: f.level }, status: null })} data-library-clear-filters="1">
                  {he ? 'ניקוי המסננים' : 'Clear filters'}
                </Button>
              )}
            </>
          }
        >
          <GroupLabel>{he ? 'סוג' : 'Type'}</GroupLabel>
          <div className="lb-chipwrap" role="group" aria-label={he ? 'סוג' : 'Type'}>
            {(['piece', 'etude'] as const).map((t) => (
              <Chip key={t} on={f.type === t} onClick={() => setF({ type: f.type === t ? undefined : t })} data-library-type={t}>
                {TYPE[t][lang]}
              </Chip>
            ))}
            <Chip on={!!f.essential} onClick={() => setF({ essential: f.essential ? undefined : true })} data-library-essential="1">
              {he ? 'חיוניות' : 'Essential'}
            </Chip>
          </div>
          {essentialNote}
          {chipGroup(he ? 'התקדמות' : 'Progress', ['started', 'learned'] as const, (v) => STATUS[v][lang], (v) => status === v, (v) => patch({ status: status === v ? null : v }), 'data-library-status')}
          {facets.periods.length > 1 && chipGroup(he ? 'תקופה' : 'Period', facets.periods, (v) => PERIOD[v][lang], (v) => f.period === v, (v) => setF({ period: f.period === v ? undefined : v }), 'data-library-period')}
          {chipGroup(
            he ? 'טכניקה' : 'Technique',
            [...facets.techniques].sort((a, b) => TECHNIQUE_NAME[a][lang].localeCompare(TECHNIQUE_NAME[b][lang], lang)) as TechniqueTag[],
            (v) => TECHNIQUE_NAME[v][lang],
            (v) => f.technique === v,
            (v) => setF({ technique: f.technique === v ? undefined : v }),
            'data-library-technique',
          )}
        </Sheet>
      )}
      {sheet === 'info' && (
        <Sheet title={he ? 'על הספרייה' : 'About the library'} onClose={() => setSheet(null)} lang={lang} data-library-info-sheet="1">
          <p className="lb-info">{foot}</p>
          {essentialNote}
          <StepLegend lang={lang} />
          <SyllabusLegend lang={lang} />
        </Sheet>
      )}
    </>
  );

  // the marks under the list (every set of marks has a legend): Fills it, Learned, the percent
  const marksNote = !q && !composerEntry && !empty && (
    <p className="k-note lb-marks" data-library-marks-note="1">
      <b>{he ? 'משלים:' : 'Fills it:'}</b> {he ? 'ממלא משבצת חסרה בשורה שמעליו.' : 'it fills a missing slot in the row above it.'} <b>{he ? 'נלמדה:' : 'Learned:'}</b> {he ? 'ריצה אחת נקייה של כל היצירה בקצב היעד.' : 'one clean whole run at the target tempo.'} {he ? 'אחוז הוא כמה התקדמת בלימוד שלה.' : 'A percent is how far you are into learning it.'}
    </p>
  );
  const main = (
    <>
      {levelsEl}
      {mineCard}
      {filterBar}
      {activeRow}
      {stripEl}
      {!composerEntry && !empty && <StepLegend lang={lang} />}
      {/* the "In syllabus" tag's legend, once the list shows one */}
      {!empty && shown.some((x) => syllabusOf(x.id, x.levelSource)) && <SyllabusLegend lang={lang} />}
      {/* the purple dot's legend on the screen that shows it (walk 2026-12-19), not only in the filter and info sheets */}
      {!empty && shown.some((x) => x.essential) && essentialNote}
      {body}
      {marksNote}
      {/* the two marks' legend, once any piece carries one */}
      {[...prog.values()].some((x) => x.done) && !mineRows.some((r) => r.learned) && <MarksLegend lang={lang} className="lb-marks-legend" />}
    </>
  );
  return (
    <main className="panel-screen lb" data-classical-library="1" data-library-instrument={instrument} data-library-view={q ? 'search' : composerEntry ? 'composer-page' : 'level'}>
      {head}
      {tabs}
      {wide ? (
        <div className="lb-wide">
          <aside className="lb-side" aria-label={he ? 'סינון' : 'Filter'}>
            {search}
            <GroupLabel>{he ? 'מלחין' : 'Composer'}</GroupLabel>
            {composerGrid(strip)}
          </aside>
          <div className="lb-main">{main}</div>
        </div>
      ) : (
        <>
          {search}
          {main}
        </>
      )}
      {sheets}
    </main>
  );
}
