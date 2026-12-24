// The classical library: Repertoire's Classical tab (owner-approved mockup 2026-12-24, layout A), in the one Repertoire frame
// (RepFrame.tsx) beside the Jazz tab. Piano (and guitar) pieces and études in the public domain, in our own engraving. The list
// opens at the level the learner works toward; the row over it chooses My pieces or any level; Composer and Filters search over
// every level. A level holds Repertoire's two sub-areas side by side, Pieces and Études (piano), the exercises too short to count
// for a level folded into one row. A composer's page shows the pieces by collection. A piece opens in the piece coach.

import { surname } from './composerName';
import { ETUDE_PART_NAME, etudeLongEnough, etudePartOf } from '../engine/etudes';
import { pieceInstOf } from '../engine/registry';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { TitleText } from './BidiText';
import { libraryFor, libraryIdOf, libraryItem } from '../content/classicalLibrary';
import { pieceInstrument, type PieceInstrumentId } from '../engine/piece/instrument';
import { browseLibrary, facetsOf, sortByStanding, type LibFilter } from '../engine/library/browse';
import { collectionOf, composerIndex, groupByCollection, type ComposerEntry } from '../engine/library/collections';
import { TECHNIQUE_NAME, type LibraryItem, type LibraryType, type TechniqueTag } from '../engine/library/schema';
import { gradeHint } from '../engine/progressModel';
import { continueWords, HIDE_NOTE, libraryProgress, libraryStandings, loadPieces, myPieceCards, openLibraryPiece, piecesInTrack, stageName, useMyPieceRows, type StoredPiece } from './Pieces';
import { LineIcon } from './LineIcon';
import { chosenAt, openLevel, type ChosenAt } from '../engine/library/openLevel';
import { Button, Card, Chip, GroupLabel, Pill, Row, Rows, Sheet } from './kit';
import { ComposerPortrait } from './ComposerPortrait';
import { StepLegend, StepMark } from './StepMark';
import { MarksLegend, PieceMark } from './PieceMarks';
import { stepOf } from '../engine/library/levelStep';
import { syllabusOf } from '../engine/library/syllabus';
import { SyllabusLegend, SyllabusTag } from './SyllabusTag';
import { hasTracks } from '../engine/tracks';
import { trackOfPiece, trackOfTag } from '../engine/styles';
import '../classical.css';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';
import { catalogueText, clsName, courseOfInstrument, PERIOD, ladderOf, repPill, repTabLevels } from './RepShelf';
import { RepLevels } from './RepLevels';
import { RepCols, RepFrame, shortTitle, towardLevel, useFrameWide, type FrameCard, type FrameHalf, type RepLv } from './RepFrame';
import { pieceNeedOf, type PieceNeed, type Shelf } from '../engine/repLadder';
import { standingOf } from '../engine/piece/continue';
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

/** The view survives opening a piece and coming back (never lose progress): what the list shows, composer, search, filters. */
const VIEW_KEY = 'toneturn.library.view';
/** How many pieces the strip holds. */
const STRIP = 3;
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
  /** The chip pressed over the list: a level, `mine`, or `all` (a filter looks over every level). */
  at?: ChosenAt | null;
}
function readView(instrument: string): View {
  const base: View = { composer: null, f: {}, status: null };
  try {
    const v = JSON.parse(sessionStorage.getItem(`${VIEW_KEY}.${instrument}`) ?? 'null') as Partial<View> | null;
    if (!v || typeof v !== 'object') return base;
    const { level: _level, ...f } = v.f ?? {};
    return { composer: typeof v.composer === 'string' ? v.composer : null, f, status: v.status === 'started' || v.status === 'learned' ? v.status : null, at: v.at && typeof v.at.at === 'string' ? v.at : null };
  } catch {
    return base;
  }
}
const statusOf = (prog: Prog, id: string): Status | null => {
  const p = prog.get(id);
  return !p?.stage ? null : p.done ? 'learned' : 'started';
};

/** The track this library's pieces count toward (SPEC-MULTI-TRACK §0: an item surface reads its own track). */
const LIB_TRACK = trackOfTag(trackOfPiece({ style: 'classical' }) ?? 'shared');

export function ClassicalLibraryScreen({ lang, onBack, onOpen, onAdd, instrument = BOUNDARY_DEFAULTS.instrumentDefault, tabs }: { /** Repertoire's Jazz / Classical tabs (RepTabs), or the way to the second track. */ tabs?: ReactNode; lang: Lang; onBack: () => void; /** A library piece is ready on this device: open it in the piece coach. */ onOpen: (storedId: string) => void; /** A score or a recording of the learner's own. */ onAdd: () => void; /** The piano library, or the guitar's (Beta). */ instrument?: PieceInstrumentId }) {
  const he = lang === 'he';
  const inst = pieceInstrument(instrument);
  const guitar = instrument === 'guitar';
  const LIBRARY = useMemo(() => libraryFor(instrument), [instrument]);
  const [view, setView] = useState<View>(() => readView(instrument));
  const { composer, f, status } = view;
  const [sheet, setSheet] = useState<SheetId>(null);
  const [prog, setProg] = useState<Prog>(new Map());
  const [allPieces, setAllPieces] = useState<StoredPiece[] | null>(null);
  // the one status order (owner 2026-12-18): learned, in progress, the rest — the library's order inside each
  const standings = useMemo(() => libraryStandings(allPieces ?? []), [allPieces]);
  const [busy, setBusy] = useState<string | null>(null);
  const [cq, setCq] = useState('');
  const narrow = !useFrameWide();
  useEffect(() => {
    let alive = true;
    void loadPieces()
      .then((ps) => {
        if (!alive) return;
        setProg(libraryProgress(ps));
        setAllPieces(ps);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [instrument]);
  useEffect(() => {
    try {
      sessionStorage.setItem(`${VIEW_KEY}.${instrument}`, JSON.stringify(view));
    } catch {
      /* private mode: the view simply starts fresh */
    }
  }, [view, instrument]);
  const patch = (p: Partial<View>) => setView((v) => ({ ...v, ...p }));

  // §6.1 the ladder (the one engine): the shelf, what each piece fills, each learned piece's state
  const course = courseOfInstrument(instrument);
  const [ladder, setLadder] = useState<ReturnType<typeof ladderOf>>(null);
  // the Repertoire level of the classical track and its sub-area rows (Pieces, Études), each with its picks
  const [repLv, setRepLv] = useState<RepLv | undefined>(undefined);
  useEffect(() => {
    if (!allPieces) return;
    if (!course) return setRepLv(null);
    // the library is the classical track's: its shelf and needs read that track (SPEC-MULTI-TRACK §0: an item surface)
    const track = course && hasTracks(course) ? (LIB_TRACK ?? undefined) : undefined;
    const id = setTimeout(() => {
      setLadder(ladderOf(course, allPieces, Date.now(), track));
      setRepLv(repTabLevels(course, allPieces, track ?? null));
    }, 0);
    return () => clearTimeout(id);
  }, [allPieces, course]);
  const lpOf = (id: string) => ladder?.pieces.find((x) => x.libId === id);

  const facets = useMemo(() => facetsOf(LIBRARY), [LIBRARY]);
  const composers = useMemo(() => composerIndex(LIBRARY), [LIBRARY]);
  const q = (f.q ?? '').trim();
  // the filters without the composer (the grid's counts); then with it (what the page shows)
  const base = useMemo(() => {
    const xs = sortByStanding(browseLibrary(LIBRARY, { ...f, q: undefined, composer: undefined, level: undefined }, lang), (x) => standings.get(x.id));
    return status ? xs.filter((x) => statusOf(prog, x.id) === status) : xs;
  }, [LIBRARY, f, lang, status, prog, standings]);
  const shown = useMemo(() => base.filter((x) => !composer || x.composerKey === composer), [base, composer]);
  const results = useMemo(() => (q ? sortByStanding(browseLibrary(shown, { q }, lang), (x) => standings.get(x.id)) : []), [shown, q, lang, standings]);
  const nameHits = useMemo(() => {
    if (!q) return [];
    const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const words = norm(q).split(/\s+/).filter(Boolean);
    return composers.filter((c) => base.some((x) => x.composerKey === c.key) && words.every((w) => norm(`${c.name.en} ${c.name.he} ${c.key}`).includes(w)));
  }, [q, composers, base]);
  // the level that opens by itself: the one worked toward (engine/library/openLevel.ts)
  const levels = facets.levels;
  const mineRows = useMemo(() => myPieceCards(piecesInTrack((allPieces ?? []).filter((x) => pieceInstOf(x) === instrument), course && hasTracks(course) ? LIB_TRACK : null), lang), [allPieces, course, instrument, lang]);
  const ready = repLv !== undefined;
  const opens = openLevel({ levels, toward: towardLevel(repLv), level: repLv?.level, underWay: libraryItem(libraryIdOf(mineRows.find((r) => !r.learned)?.id ?? '') ?? '')?.level });
  const at = chosenAt(view.at, opens) ?? (ready ? String(opens) : null);
  const setAt = (id: string) => patch({ at: { at: id, base: opens }, composer: null, ...(id === 'mine' ? { f: {}, status: null } : { f: { ...f, q: '' } }) });

  // the composers: most pieces at the level on show first, then overall
  const refLevel = /^\d$/.test(at ?? '') ? Number(at) : opens;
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
  const activeCount = filterCount + (composer ? 1 : 0);
  const clearAll = () => patch({ f: { q: f.q }, status: null, composer: null, at: null });
  /** A filter looks over every level (a level chosen with it on narrows it); with the last one off the list is back at its level. */
  const filter = (p: Partial<View>) =>
    setView((v) => {
      const n = { ...v, ...p };
      const on = (x: View) => !!(x.f.type || x.f.essential || x.f.period || x.f.technique || x.status);
      const narrowed = on(v) && !!v.at && /^\d$/.test(v.at.at);
      return { ...n, at: on(n) ? (narrowed ? v.at : { at: 'all', base: opens }) : v.at?.at === 'all' ? null : v.at };
    });
  const setF = (p: Partial<LibFilter>) => filter({ f: { ...f, ...p } });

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
  };
  // "≈ ABRSM 2–3" is an LTR island inside Hebrew (the ≈ stays before the board)
  const hintOf = (lv: number): ReactNode => {
    if (lv === 0) return null; // levelLabel(0) already says "First steps" (owner 2026-12-15: never twice in a row)
    const h = gradeHint(guitar ? 'guitar' : 'keys', lv);
    return h ? <bdi dir="ltr">{`≈ ${h.board} ${h.grade}`}</bdi> : null;
  };
  const composerName = (key: string) => {
    const c = composers.find((x) => x.key === key);
    return c ? surname(c.name[lang]) : key;
  };
  /** Where the piece stands: learned (its two marks), due for a refresh, or the share learned so far (its stage in the tooltip). */
  const stagePill = (it: LibraryItem): ReactNode => {
    const lp = lpOf(it.id);
    if (lp?.state.state === 'refresh') return repPill(lp, lang);
    const pr = prog.get(it.id);
    if (pr?.done)
      return (
        <span className="mp-end mp-ok" data-library-mark={pr.full ? 'full' : 'learned'} data-stage="done">
          <PieceMark k={pr.full ? 'full' : 'learned'} lang={lang} />
        </span>
      );
    if (!pr?.stage) return null;
    const r = mineRows.find((x) => libraryIdOf(x.id) === it.id);
    const share = r && !pr.excerpt ? continueWords(r, lang).mark : stageName(pr.stage, lang, inst);
    return (
      <span title={stageName(pr.stage, lang, inst)}>
        <Pill data-stage={pr.stage}>
          <bdi>{share}</bdi>
        </Pill>
      </span>
    );
  };

  // ── one piece row: portrait 40, title (2 lines), the marks and "Composer · catalogue", where it stands
  const pieceRow = (it: LibraryItem, ctx: 'level' | 'composer' | 'search' | 'pick', groupedWork = false, fillsIt?: string) => {
    const c = ctx === 'composer' ? collectionOf(it) : null;
    const title = c?.short && groupedWork ? c.short[lang] : it.title[lang];
    return (
      <Row
        key={it.id}
        className="lb-row"
        icon={<ComposerPortrait k={it.composerKey} size={40} />}
        name={
          <span dir="auto">
            <TitleText text={title} />
          </span>
        }
        hint={
          <>
            {ctx !== 'composer' && ctx !== 'pick' && (
              <>
                <StepMark n={stepOf(it)} lang={lang} />{' '}
              </>
            )}
            {/* owner 2026-12-24: the word itself, not a dot (understood without a legend, never taken for the level's dot) */}
            {it.essential && (
              <>
                <EssentialTag lang={lang} />{' '}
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
            <bdi dir="ltr" className="lb-nw">
              {catalogueText(it, lang)}
            </bdi>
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
            {fillsIt && (
              <span className="rs-fills" data-rep-fills-it="1">
                {he ? 'משלים: ' : 'Fills it: '}
                {fillsIt}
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

  // ── the active filters, each a chip that takes itself off
  const active: { id: string; label: ReactNode; off: () => void }[] = [
    ...(composer ? [{ id: 'composer', label: <bdi>{composerName(composer)}</bdi>, off: () => patch({ composer: null }) }] : []),
    ...(f.type ? [{ id: 'type', label: TYPE[f.type][lang], off: () => setF({ type: undefined }) }] : []),
    ...(f.essential ? [{ id: 'essential', label: he ? 'חיוניות' : 'Essential', off: () => setF({ essential: undefined }) }] : []),
    ...(status ? [{ id: 'status', label: STATUS[status][lang], off: () => filter({ status: null }) }] : []),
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

  // ── the composer grid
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
  const marksLink = (
    <Button size="sm" variant="ghost" onClick={() => setSheet('info')} data-library-marks="1">
      {he ? 'מה הסימנים אומרים' : 'What the marks mean'}
    </Button>
  );
  /** A level's two halves (the guitar library has no split): the exercises too short to count stand folded, unless one is begun. */
  const halves = (lv: number, xs: readonly LibraryItem[]): FrameHalf[] => {
    const hint = hintOf(lv);
    if (guitar) return [{ key: `${lv}:p`, name: he ? 'יצירות' : 'Pieces', note: hint, rows: xs.map((it) => pieceRow(it, 'level')) }];
    const ets = xs.filter((x) => etudePartOf(x));
    const short = ets.filter((x) => !etudeLongEnough(x.id) && !statusOf(prog, x.id));
    return [
      { key: `${lv}:p`, name: he ? 'יצירות' : 'Pieces', note: hint, rows: xs.filter((x) => !etudePartOf(x)).map((it) => pieceRow(it, 'level')) },
      {
        key: `${lv}:e`,
        name: he ? 'אטיודים' : 'Études',
        rows: ets.filter((x) => !short.includes(x)).map((it) => pieceRow(it, 'level')),
        fold: { label: shortWords(short.length, lang), rows: short.map((it) => pieceRow(it, 'level')) },
      },
    ];
  };
  const my = useMyPieceRows({ rows: mineRows, lang, onOpen });
  // the learner's own scores not played yet: added, so they stand in My pieces too
  const added = useMemo(() => (allPieces ?? []).filter((x) => !x.libId && pieceInstOf(x) === instrument && standingOf(x).status === 'rest'), [allPieces, instrument]);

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
  } else if (at === 'mine') {
    body =
      my.prog.length + my.learned.length + added.length > 0 ? (
        <>
          <RepCols
            lang={lang}
            narrow={narrow}
            end={marksLink}
            halves={[
              { key: 'progress', name: he ? 'בעבודה' : 'In progress', rows: my.prog.map(my.going) },
              { key: 'learned', name: he ? 'נלמדו' : 'Learned', rows: my.learned.map(my.row) },
            ]}
          />
          {added.length > 0 && (
            <RepCols
              lang={lang}
              narrow={narrow}
              halves={[{ key: 'added', name: he ? 'הוספתם, עוד לא נוגן' : 'Added, not played yet', rows: added.map((sp) => <Row key={sp.id} className="lb-row" icon={<ComposerPortrait k="" size={40} />} name={<TitleText text={sp.piece.title} />} hint={sp.piece.composer ? <bdi>{sp.piece.composer}</bdi> : undefined} chevron={false} onClick={() => onOpen(sp.id)} data-piece-added={sp.id} />) }]}
            />
          )}
          {my.prog.length > 0 && <p className="k-note mp-note">{HIDE_NOTE[lang]}</p>}
        </>
      ) : (
        <div className="lb-empty" data-library-empty="mine">
          <p>{he ? 'כאן יהיו היצירות שתתחילו.' : 'The pieces you start will stand here.'}</p>
        </div>
      );
  } else if (at === 'all') {
    // a filter looks over every level: each level that has a match, under its name
    const ls = levels.filter((lv) => shown.some((x) => x.level === lv));
    body = ls.length
      ? ls.map((lv, i) => (
          <section key={lv} className="rf-level" data-library-level-group={lv}>
            <h2 className="rf-lh">{T.level(lv)}</h2>
            <RepCols lang={lang} narrow={narrow} end={i ? undefined : marksLink} halves={halves(lv, shown.filter((x) => x.level === lv))} />
          </section>
        ))
      : noResults;
  } else if (at !== null) {
    const lv = Number(at);
    const xs = shown.filter((x) => x.level === lv);
    body = (
      <section className="rf-level" data-library-level-group={lv}>
        {xs.length ? <RepCols key={lv} lang={lang} narrow={narrow} end={marksLink} halves={halves(lv, xs)} /> : noResults}
      </section>
    );
  }

  // what a pick adds toward the next level ("Fills it: Romantic period"): the level card's rows and the strip's empty place
  const fillWord = (sub: PieceSub, n: PieceNeed, it: LibraryItem): string => {
    if (sub === 'etudes') return n.kind === 'part' && etudePartOf(it) ? ETUDE_PART_NAME[etudePartOf(it)!][lang] : T.level(n.target);
    if (n.kind === 'period' && it.period) return PERIOD_FILL[it.period][lang];
    if (n.kind === 'character') return clsName(charClassOf(it), lang, it.period);
    if (n.kind === 'key') return he ? 'סולם חדש' : 'new key';
    return T.level(n.target);
  };
  const itemsOf = (shelf: Shelf | null) => (shelf?.picks ?? []).map((x) => libraryItem(libraryIdOf(x.exId.replace(/^rep:/, '')) ?? '')).filter((x): x is LibraryItem => !!x);
  // ── the strip: the pieces in progress; an empty place takes the next piece that fills what is left
  const nextCards = (): FrameCard[] =>
    (repLv?.subs ?? []).flatMap((s) => {
      const need = pieceNeedOf(s.shelf);
      return itemsOf(s.shelf)
        .filter((it) => !statusOf(prog, it.id))
        .map((it) => ({
          id: it.id,
          icon: <ComposerPortrait k={it.composerKey} size={40} />,
          title: <TitleText text={shortTitle(it.title[lang])} />,
          line: need && s.sub !== 'standards' ? `${he ? 'משלים' : 'Fills'}: ${fillWord(s.sub, need, it)}` : T.level(it.level),
          label: it.title[lang],
          onOpen: () => open(it),
          data: { 'data-rep-next': it.id },
        }));
    });
  const going: FrameCard[] = my.prog.slice(0, STRIP).map((r) => ({
    id: r.id,
    icon: <ComposerPortrait k={r.ck ?? ''} size={40} />,
    title: <TitleText text={shortTitle(r.title)} />,
    share: r.pct,
    line: (
      <>
        <bdi dir="ltr">{continueWords(r, lang).mark}</bdi> · {my.ago(r)}
      </>
    ),
    label: he ? `להמשיך את ${r.title}` : `Continue ${r.title}`,
    onOpen: () => onOpen(r.id),
    data: { 'data-rep-continue': r.id },
  }));
  const cards = going.length === 0 ? nextCards().slice(0, STRIP) : going.length < STRIP ? [...going, ...nextCards().slice(0, 1)] : going;

  const foot = guitar
    ? he
      ? 'גיטרה קלאסית, בנחלת הכלל. בטא: המיקרופון מקשיב לצלילים ולזמן; הדינמיקה עוד לא נמדדת.'
      : 'Classical guitar, public domain. Beta: the microphone listens for the notes and their time; dynamics are not measured yet.'
    : he
      ? 'כל היצירות בנחלת הכלל, בתווים שכתבנו בעצמנו ונבדקו תיבה אחר תיבה.'
      : 'Every piece is in the public domain, in our own engraving, checked bar by bar.';
  const essentialNote = (
    <p className="k-note lb-legend rf-leg">
      <EssentialTag lang={lang} />
      <span>{he ? 'היצירות שכל רמה נשענת עליהן.' : 'The pieces each level builds on.'}</span>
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
      {sheet === 'level' && repLv && (
        <Sheet title={he ? 'הרמה שלך ברפרטואר' : 'Your repertoire level'} onClose={() => setSheet(null)} lang={lang} data-library-level-sheet="1">
          <RepLevels
            course={course!}
            lang={lang}
            level={repLv.level}
            placed={repLv.placed}
            subs={repLv.subs}
            track={LIB_TRACK ?? 'classical'}
            picks={(sub, shelf) => {
              const need = pieceNeedOf(shelf);
              const picks = itemsOf(shelf);
              return picks.length > 0 && <Rows className="rl-picks">{picks.map((it) => pieceRow(it, 'pick', false, need && sub !== 'standards' ? fillWord(sub, need, it) : undefined))}</Rows>;
            }}
          />
          <p className="k-note lb-marks" data-library-marks-note="1">
            <b>{he ? 'משלים:' : 'Fills it:'}</b> {he ? 'ממלא משבצת חסרה בשורה שמעליו.' : 'it fills a missing slot in the row above it.'}
          </p>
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
                <Button size="md" variant="ghost" block onClick={() => filter({ f: { q: f.q }, status: null })} data-library-clear-filters="1">
                  {he ? 'ניקוי המסננים' : 'Clear filters'}
                </Button>
              )}
            </>
          }
        >
          {narrow && (
            <>
              <GroupLabel>{he ? 'מלחין' : 'Composer'}</GroupLabel>
              <Chip on={!!composer} onClick={() => setSheet('composer')} data-library-composer-chip="1">
                {composer ? <bdi>{composerName(composer)}</bdi> : he ? 'כל המלחינים' : 'All composers'}
                <LineIcon k="chev" size={14} className="lb-dd" />
              </Chip>
            </>
          )}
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
          {chipGroup(he ? 'התקדמות' : 'Progress', ['started', 'learned'] as const, (v) => STATUS[v][lang], (v) => status === v, (v) => filter({ status: status === v ? null : v }), 'data-library-status')}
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
        <Sheet title={he ? 'על הספרייה והסימנים' : 'About the library and its marks'} onClose={() => setSheet(null)} lang={lang} data-library-info-sheet="1">
          <p className="lb-info">{foot}</p>
          {essentialNote}
          <StepLegend lang={lang} />
          <SyllabusLegend lang={lang} />
          <MarksLegend lang={lang} className="lb-marks-legend" />
          <p className="k-note lb-marks">{he ? 'אחוז הוא כמה התקדמתם בלימוד היצירה.' : 'A percent is how far you are into learning the piece.'}</p>
        </Sheet>
      )}
    </>
  );

  return (
    <RepFrame
      lang={lang}
      narrow={narrow}
      attrs={{ 'data-classical-library': 1, 'data-library-instrument': instrument, 'data-library-view': q ? 'search' : composerEntry ? 'composer-page' : at === 'mine' ? 'mine' : 'level' }}
      title={tabs ? (he ? 'רפרטואר' : 'Repertoire') : guitar ? (he ? 'ספרייה לגיטרה' : 'Guitar library') : he ? 'ספרייה' : 'Library'}
      beta={!!inst.beta}
      onBack={onBack}
      tabs={tabs}
      search={{ value: f.q ?? '', onChange: (v) => patch({ f: { ...f, q: v } }), hint: he ? 'חיפוש יצירה או מלחין' : 'Search a piece or composer', data: { 'data-library-search': 1 } }}
      onAdd={onAdd}
      onInfo={() => setSheet('info')}
      lv={repLv}
      onLevel={() => setSheet('level')}
      cards={ready ? cards : []}
      going={my.prog.length}
      mine={mineRows.length}
      groups={levels.map((n) => ({ id: String(n), name: T.level(n), ...(n > 0 ? { short: String(n) } : {}), data: { 'data-library-level': n } }))}
      at={q || composerEntry ? null : at}
      onAt={setAt}
      you={repLv?.level !== null && repLv?.level !== undefined ? String(repLv.level) : null}
      filters={[
        { id: 'composer', label: he ? 'מלחין' : 'Composer', on: !!composer, onOpen: () => setSheet('composer'), data: { 'data-library-composer-chip': 1 } },
        { id: 'filters', label: he ? 'מסננים' : 'Filters', on: filterCount > 0, onOpen: () => setSheet('filters'), data: { 'data-library-filter': 1 } },
      ]}
    >
      {activeRow}
      {ready || q || composerEntry ? body : null}
      {narrow && !q && !composerEntry && marksLink}
      {sheets}
    </RepFrame>
  );
}

/** "10 short exercises · do not count for a level": what the folded row holds. */
const shortWords = (n: number, lang: Lang): string => (lang === 'he' ? (n === 1 ? 'תרגיל קצר אחד · לא נספר לרמה' : `${countNoun(n, 'תרגילים', 'he')} קצרים · לא נספרים לרמה`) : n === 1 ? '1 short exercise · does not count for a level' : `${n} short exercises · do not count for a level`);

/** The word on a piece each level builds on (owner 2026-12-24): a small outline tag, as "In syllabus". */
const EssentialTag = ({ lang }: { lang: Lang }) => (
  <span className="syl-tag" data-library-essential-tag="1">
    {lang === 'he' ? 'חיונית' : 'Essential'}
  </span>
);
