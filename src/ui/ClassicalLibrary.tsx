// The classical library (RESEARCH-CLASSICAL-PIECES-2026-12-01; screen redesigned 2026-12-08, .claude/docs-src/specs/
// library-ui.md): piano pieces and études in the public domain, in our own engraving. One search field and two ways to
// browse — by level (a section per level, folded to its first rows) and by composer (tiles by period → a composer's page
// with the pieces grouped by collection or work). Filters (type, status, essential, period, technique) sit behind one
// Filter button. Each row shows how far the learner has come (piece/stages.ts). A piece opens in the piece coach.
// App-chrome look (studio-chrome.css, `.c2-lib`). No emoji.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { libraryFor } from '../content/classicalLibrary';
import { pieceInstrument, type PieceInstrumentId } from '../engine/piece/instrument';
import { browseLibrary, facetsOf, type LibFilter } from '../engine/library/browse';
import { collectionOf, composerIndex, groupByCollection, type ComposerEntry } from '../engine/library/collections';
import { TECHNIQUE_NAME, type LibraryItem, type Period, type TechniqueTag } from '../engine/library/schema';
import { STAGES, stageIndex } from '../engine/piece/stages';
import { gradeHint } from '../engine/progressModel';
import { ContinueList, continuePieces, libraryProgress, loadPieces, openLibraryPiece, stageName, type StoredPiece } from './Pieces';
import { Icon } from './icons';
import { LineIcon } from './LineIcon';
import '../classical.css';
import { ReportButton } from './ReportProblem';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';

type Lang = 'en' | 'he';
type Mode = 'level' | 'composer';
type Status = 'new' | 'started' | 'learned';
type Prog = ReturnType<typeof libraryProgress>;

const PERIOD: Record<Period, { en: string; he: string }> = {
  renaissance: { en: 'Renaissance', he: 'רנסנס' },
  baroque: { en: 'Baroque', he: 'בארוק' },
  classical: { en: 'Classical era', he: 'התקופה הקלאסית' },
  romantic: { en: 'Romantic', he: 'רומנטי' },
  impressionist: { en: 'Impressionist', he: 'אימפרסיוניסטי' },
  modern: { en: 'Early modern', he: 'מודרני מוקדם' },
};

/** The view survives opening a piece and coming back (never lose progress): mode, composer, search, filters. */
const VIEW_KEY = 'toneturn.library.view';
/** The levels the learner unfolded ("Show all"), per device. */
const OPEN_KEY = 'toneturn.library.open';
interface View {
  mode: Mode;
  composer: string | null;
  f: LibFilter;
  status: Status | null;
}
function readView(instrument: string, initial?: LibFilter): View {
  const base: View = { mode: 'level', composer: null, f: initial ?? {}, status: null };
  if (initial) return base;
  try {
    const v = JSON.parse(sessionStorage.getItem(`${VIEW_KEY}.${instrument}`) ?? 'null') as View | null;
    return v && (v.mode === 'level' || v.mode === 'composer') ? { ...base, ...v, f: v.f ?? {} } : base;
  } catch {
    return base;
  }
}
function readOpen(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(OPEN_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

const statusOf = (prog: Prog, id: string): Status => {
  const p = prog.get(id);
  return !p?.stage ? 'new' : p.done ? 'learned' : 'started';
};

export function ClassicalLibraryScreen({ lang, onBack, onOpen, initial, instrument = BOUNDARY_DEFAULTS.instrumentDefault, tabs }: { /** IA 2026-12-07: Repertoire's Jazz / Classical tabs under the head (RepTabs). */ tabs?: ReactNode; lang: Lang; onBack: () => void; /** A library piece is ready on this device: open it in the piece coach. */ onOpen: (storedId: string) => void; initial?: LibFilter; /** The piano library, or the guitar library (Beta; the same coach, piece/instrument.ts). */ instrument?: PieceInstrumentId }) {
  const he = lang === 'he';
  const inst = pieceInstrument(instrument);
  const guitar = instrument === 'guitar';
  const LIBRARY = useMemo(() => libraryFor(instrument), [instrument]);
  const [view, setView] = useState<View>(() => readView(instrument, initial));
  const { mode, composer, f, status } = view;
  const [filterOpen, setFilterOpen] = useState(false);
  const [openLv, setOpenLv] = useState<number[]>(readOpen);
  const [prog, setProg] = useState<Prog>(new Map());
  const [stored, setStored] = useState<StoredPiece[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [wide, setWide] = useState(() => typeof matchMedia === 'function' && matchMedia('(min-width: 900px)').matches);
  useEffect(() => {
    let alive = true;
    void loadPieces()
      .then((ps) => {
        if (!alive) return;
        setProg(libraryProgress(ps));
        setStored(ps.filter((x) => !!x.libId && (x.instrument ?? 'piano') === instrument));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [instrument]);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia('(min-width: 900px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(`${VIEW_KEY}.${instrument}`, JSON.stringify(view));
    } catch {
      /* private mode: the view simply starts fresh */
    }
  }, [view, instrument]);
  const patch = (p: Partial<View>) => setView((v) => ({ ...v, ...p }));
  const setF = (p: Partial<LibFilter>) => setView((v) => ({ ...v, f: { ...v.f, ...p } }));
  const toggleLevel = (lv: number) =>
    setOpenLv((xs) => {
      const next = xs.includes(lv) ? xs.filter((x) => x !== lv) : [...xs, lv];
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

  const facets = useMemo(() => facetsOf(LIBRARY), [LIBRARY]);
  const composers = useMemo(() => composerIndex(LIBRARY), [LIBRARY]);
  const q = (f.q ?? '').trim();
  // the filters (not the search, not the composer): what the browse views and the results show
  const filtered = useMemo(() => {
    const xs = browseLibrary(LIBRARY, { ...f, q: undefined, composer: undefined, level: f.level }, lang);
    return status ? xs.filter((x) => statusOf(prog, x.id) === status) : xs;
  }, [LIBRARY, f, lang, status, prog]);
  const results = useMemo(() => (q ? browseLibrary(filtered, { q }, lang) : []), [filtered, q, lang]);
  const nameHits = useMemo(() => {
    if (!q) return [];
    const keys = new Set(browseLibrary(LIBRARY, { q }, lang).map((x) => x.composerKey));
    const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const words = norm(q).split(/\s+/).filter(Boolean);
    return composers.filter((c) => keys.has(c.key) && words.every((w) => norm(`${c.name.en} ${c.name.he} ${c.key}`).includes(w)));
  }, [q, LIBRARY, composers, lang]);
  const filterCount = (f.type ? 1 : 0) + (f.essential ? 1 : 0) + (f.period ? 1 : 0) + (f.technique ? 1 : 0) + (status ? 1 : 0);
  const clearFilters = () => patch({ f: { q: f.q }, status: null });

  const open = (it: LibraryItem) => {
    if (busy) return;
    setBusy(it.id);
    void openLibraryPiece(it, lang)
      .then(onOpen)
      .finally(() => setBusy(null));
  };
  const back = () => (composer && !q ? patch({ composer: null }) : onBack());

  const row = (it: LibraryItem, ctx: 'level' | 'composer' | 'search') => {
    const pr = prog.get(it.id);
    const c = ctx === 'composer' ? collectionOf(it) : null;
    const title = c?.short && groupedByWork(it) ? c.short[lang] : it.title[lang];
    const meta: ReactNode[] = [];
    if (ctx !== 'composer') meta.push(<span key="c">{shortName(it.composer[lang])}</span>);
    if (ctx !== 'level') meta.push(<span key="l">{he ? `רמה ${it.level}` : `Level ${it.level}`}</span>);
    meta.push(<bdi key="k">{it.catalogue}</bdi>);
    if (it.type === 'etude') meta.push(<span key="e">{he ? 'אטיוד' : 'Étude'}</span>);
    const pct = pr?.stage ? Math.max(0.08, (stageIndex(pr.stage) + 1) / STAGES.length) : 0;
    return (
      <li key={it.id}>
        <button className="c2-row cl2-row" onClick={() => open(it)} disabled={busy === it.id} data-library-item={it.id} data-library-stage={pr?.stage ?? ''} aria-busy={busy === it.id || undefined}>
          <span className="c2-txt">
            <b dir="auto">{title}</b>
            <small dir="auto">{meta.flatMap((m, i) => (i ? [<span key={`s${i}`} aria-hidden="true"> · </span>, m] : [m]))}</small>
          </span>
          {pr?.stage &&
            (pr.done ? (
              <span className="cl2-st learned" data-stage="done">
                <LineIcon k="tick" size={16} />
                <small>{pr.memory ? (he ? 'נלמדה, מהזיכרון' : 'Learned, by heart') : he ? 'נלמדה' : 'Learned'}</small>
              </span>
            ) : (
              <span className="cl2-st" data-stage={pr.stage}>
                <small>
                  {pr.excerpt ? (he ? 'הפתיחה: ' : 'Opening: ') : ''}
                  {stageName(pr.stage, lang, inst)}
                </small>
                <span className="c2-bar" aria-hidden="true">
                  <i style={{ width: `${Math.round(pct * 100)}%` }} />
                </span>
              </span>
            ))}
        </button>
      </li>
    );
  };
  // a row inside a work's group drops the repeated work name, only when its group really is that work
  const groupedByWork = (it: LibraryItem) => (composerGroups.find((g) => g.items.includes(it))?.collection?.key ?? '') === collectionOf(it).key;

  const composerEntry = composer ? composers.find((c) => c.key === composer) ?? null : null;
  const composerGroups = useMemo(() => (composerEntry ? groupByCollection(filtered.filter((x) => x.composerKey === composerEntry.key), lang) : []), [composerEntry, filtered, lang]);

  const byLevel = useMemo(() => {
    const m = new Map<number, LibraryItem[]>();
    for (const x of filtered) m.set(x.level, [...(m.get(x.level) ?? []), x]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [filtered]);
  const fold = wide ? 6 : 5;

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of filtered) m.set(x.composerKey, (m.get(x.composerKey) ?? 0) + 1);
    return m;
  }, [filtered]);
  const byPeriod = useMemo(() => {
    const m = new Map<Period, ComposerEntry[]>();
    for (const c of composers) if (counts.get(c.key)) m.set(c.period, [...(m.get(c.period) ?? []), c]);
    return [...m.entries()];
  }, [composers, counts]);

  // the monogram in the UI's script: two Latin initials ("JB"), or the Hebrew surname's first letter ("ב")
  const mono = (c: ComposerEntry) => (he ? (shortName(c.name.he).split(/\s+/).pop() ?? '').charAt(0) || c.initials : c.initials);
  const years = (c: ComposerEntry) => (c.born ? `${c.born}–${c.died}` : '');
  const tile = (c: ComposerEntry, n: number) => (
    <li key={c.key}>
      <button className="c2-tile cl2-composer" onClick={() => patch({ composer: c.key, f: { ...f, q: '' } })} data-library-composer-open={c.key}>
        <span className="cl2-mono" aria-hidden="true" data-period={c.period}>
          {mono(c)}
        </span>
        <span className="c2-txt">
          <b dir="auto">{shortName(c.name[lang])}</b>
          <small>
            {years(c) && <bdi dir="ltr">{years(c)}</bdi>}
            {years(c) && ' · '}
            {he ? (n === 1 ? 'יצירה אחת' : `${n} יצירות`) : `${n} ${n === 1 ? 'piece' : 'pieces'}`}
          </small>
        </span>
        <LineIcon k="chev" size={16} className="c2-chev" />
      </button>
    </li>
  );

  const empty = !LIBRARY.length;
  const head = (
    <header className="screen-head">
      <button className="icon-btn" onClick={back} aria-label={he ? 'חזרה' : 'Back'}>
        <Icon k="back" />
      </button>
      <h1>{tabs ? (he ? 'רפרטואר' : 'Repertoire') : guitar ? (he ? 'ספרייה קלאסית לגיטרה' : 'Classical guitar library') : he ? 'ספרייה קלאסית' : 'Classical library'}</h1>
      {inst.beta && (
        <small className="cl-beta" data-library-beta="1">
          Beta
        </small>
      )}
      <ReportButton />
    </header>
  );

  const filterPanel = filterOpen && (
    <div className="c2-card cl2-filters" data-library-filters="1">
      <div className="cl2-frow">
        <span className="cl2-flabel">{he ? 'סוג' : 'Type'}</span>
        <div className="cl2-seg" role="radiogroup" aria-label={he ? 'סוג' : 'Type'}>
          {([[undefined, he ? 'הכול' : 'All'], ['piece', he ? 'יצירות' : 'Pieces'], ['etude', he ? 'אטיודים' : 'Études']] as const).map(([v, label]) => (
            <button key={v ?? 'all'} role="radio" aria-checked={f.type === v} className={f.type === v ? 'on' : ''} onClick={() => setF({ type: v })} data-library-type={v ?? 'all'}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="cl2-frow">
        <span className="cl2-flabel">{he ? 'מצב' : 'Status'}</span>
        <div className="cl2-seg" role="radiogroup" aria-label={he ? 'מצב' : 'Status'}>
          {([[null, he ? 'הכול' : 'All'], ['new', he ? 'חדשות' : 'New'], ['started', he ? 'בלמידה' : 'Learning'], ['learned', he ? 'נלמדו' : 'Learned']] as const).map(([v, label]) => (
            <button key={v ?? 'all'} role="radio" aria-checked={status === v} className={status === v ? 'on' : ''} onClick={() => patch({ status: v })} data-library-status={v ?? 'all'}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="cl2-frow cl2-selects">
        <label>
          <span className="cl2-flabel">{he ? 'תקופה' : 'Period'}</span>
          <select value={f.period ?? ''} onChange={(e) => setF({ period: (e.target.value || undefined) as Period | undefined })} data-library-period-select="1">
            <option value="">{he ? 'כל התקופות' : 'All periods'}</option>
            {facets.periods.map((p) => (
              <option key={p} value={p}>
                {PERIOD[p][lang]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="cl2-flabel">{he ? 'טכניקה' : 'Technique'}</span>
          <select value={f.technique ?? ''} onChange={(e) => setF({ technique: (e.target.value || undefined) as TechniqueTag | undefined })} data-library-technique-select="1">
            <option value="">{he ? 'כל הטכניקות' : 'All techniques'}</option>
            {[...facets.techniques]
              .sort((a, b) => TECHNIQUE_NAME[a][lang].localeCompare(TECHNIQUE_NAME[b][lang], lang))
              .map((t) => (
                <option key={t} value={t}>
                  {TECHNIQUE_NAME[t][lang]}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="cl2-frow cl2-fend">
        <label className="cl2-check">
          <input type="checkbox" checked={!!f.essential} onChange={(e) => setF({ essential: e.target.checked || undefined })} data-library-essential="1" />
          <span>{he ? 'רק היצירות החיוניות של כל רמה' : 'Only the essential pieces of each level'}</span>
        </label>
        {filterCount > 0 && (
          <button className="c2-link" onClick={clearFilters} data-library-clear-filters="1">
            {he ? 'ניקוי' : 'Clear'}
          </button>
        )}
      </div>
    </div>
  );

  const noResults = (
    <div className="cl2-empty" data-library-empty="1">
      <p>{empty ? (he ? 'היצירות יגיעו אחרי שהתווים שלהן ייבדקו וייובאו.' : 'The pieces arrive once their scores are checked and imported.') : he ? 'לא נמצאה יצירה.' : 'No piece found.'}</p>
      {!empty && (
        <p className="c2-note">
          {he ? 'נסו שם של מלחין, מספר קטלוגי (BWV 846, Op. 100) או פחות מסננים.' : 'Try a composer, a catalogue number (BWV 846, Op. 100) or fewer filters.'}
        </p>
      )}
      {!empty && (q || filterCount > 0) && (
        <button className="c2-link" onClick={() => patch({ f: {}, status: null })} data-library-reset="1">
          {he ? 'לנקות חיפוש ומסננים' : 'Clear search and filters'}
        </button>
      )}
    </div>
  );

  let body: ReactNode;
  if (empty) body = noResults;
  else if (q) {
    body = (
      <section data-library-results={results.length}>
        {nameHits.length > 0 && (
          <>
            <h2 className="c2-gt">{he ? 'מלחינים' : 'Composers'}</h2>
            <ul className="cl2-composers">{nameHits.map((c) => tile(c, counts.get(c.key) ?? 0))}</ul>
          </>
        )}
        {results.length ? (
          <>
            <h2 className="c2-gt">
              {he ? 'יצירות' : 'Pieces'} <span className="cl2-count">{results.length}</span>
            </h2>
            <ul className="c2-rows cl2-list">{results.map((it) => row(it, 'search'))}</ul>
          </>
        ) : (
          !nameHits.length && noResults
        )}
      </section>
    );
  } else if (mode === 'composer' && composerEntry) {
    const c = composerEntry;
    const other = he ? c.name.en : null;
    body = (
      <section className="cl2-cpage" data-library-composer={c.key}>
        <div className="cl2-chead">
          <span className="cl2-mono lg" aria-hidden="true" data-period={c.period}>
            {mono(c)}
          </span>
          <span className="c2-txt">
            <b dir="auto">{c.name[lang]}</b>
            {other && (
              <small dir="ltr" className="cl2-orig">
                {other}
              </small>
            )}
            <small>
              {years(c) && <bdi dir="ltr">{years(c)}</bdi>}
              {years(c) && ' · '}
              {PERIOD[c.period][lang]}
              {' · '}
              {c.levels[0] === c.levels[1] ? (he ? 'רמה ' : 'Level ') : he ? 'רמות ' : 'Levels '}
              <bdi dir="ltr">{c.levels[0] === c.levels[1] ? c.levels[0] : `${c.levels[0]}–${c.levels[1]}`}</bdi>
            </small>
          </span>
        </div>
        {composerGroups.length ? (
          composerGroups.map((g) => (
            <div key={g.collection?.key ?? 'other'} data-library-collection={g.collection?.key ?? 'other'}>
              <h2 className="c2-gt cl2-ghead">
                <span dir="auto">{g.collection ? g.collection.name[lang] : composerGroups.length === 1 ? (he ? 'יצירות' : 'Pieces') : he ? 'יצירות נוספות' : 'Other pieces'}</span>
                {g.collection?.stem && <bdi className="cl2-stem">{g.collection.stem}</bdi>}
                <span className="cl2-count">{g.items.length}</span>
              </h2>
              <ul className="c2-rows cl2-list">{g.items.map((it) => row(it, 'composer'))}</ul>
            </div>
          ))
        ) : (
          noResults
        )}
      </section>
    );
  } else if (mode === 'composer') {
    body = byPeriod.length ? (
      byPeriod.map(([p, cs]) => (
        <section key={p} data-library-period-group={p}>
          <h2 className="c2-gt">{PERIOD[p][lang]}</h2>
          <ul className="cl2-composers">{cs.map((c) => tile(c, counts.get(c.key) ?? 0))}</ul>
        </section>
      ))
    ) : (
      noResults
    );
  } else {
    body = byLevel.length ? (
      byLevel.map(([level, xs]) => {
        const all = openLv.includes(level) || xs.length <= fold + 1;
        const hint = level === 0 ? (he ? 'צעדים ראשונים' : 'First steps') : gradeHint(guitar ? 'guitar' : 'keys', level);
        return (
          <section key={level} className="cl2-level" data-library-level-group={level}>
            <h2 className="cl2-lhead">
              <span>
                {he ? 'רמה' : 'Level'} {level} <span className="cl2-count">· {xs.length}</span>
              </span>
              {hint && <small dir={typeof hint === 'string' ? undefined : 'ltr'}>{typeof hint === 'string' ? hint : `≈ ${hint.board} ${hint.grade}`}</small>}
            </h2>
            <ul className="c2-rows cl2-list">{(all ? xs : xs.slice(0, fold)).map((it) => row(it, 'level'))}</ul>
            {xs.length > fold + 1 && (
              <button className="c2-link cl2-more" onClick={() => toggleLevel(level)} aria-expanded={all} data-library-more={level}>
                {all ? (he ? 'פחות' : 'Show less') : he ? `הצגת כל ${xs.length}` : `Show all ${xs.length}`}
              </button>
            )}
          </section>
        );
      })
    ) : (
      noResults
    );
  }

  return (
    <main className="panel-screen cl-lib c2-lib" data-classical-library="1" data-library-instrument={instrument} data-library-view={q ? 'search' : composerEntry ? 'composer-page' : mode}>
      {head}
      {tabs}
      {!q && !composerEntry && <ContinueList rows={continuePieces(stored, lang)} lang={lang} onOpen={onOpen} />}
      <div className="cl2-bar">
        <label className="cl2-search">
          <LineIcon k="search" size={18} />
          <input type="search" value={f.q ?? ''} onChange={(e) => setF({ q: e.target.value })} placeholder={he ? 'יצירה, מלחין או מספר קטלוגי' : 'Title, composer, Op. or BWV'} aria-label={he ? 'חיפוש בספרייה' : 'Search the library'} data-library-search="1" enterKeyHint="search" />
          {q && (
            <button className="cl2-clear" onClick={() => setF({ q: '' })} aria-label={he ? 'ניקוי החיפוש' : 'Clear the search'} data-library-search-clear="1">
              <LineIcon k="x" size={16} />
            </button>
          )}
        </label>
        <div className="cl2-tools">
          <div className="cl2-seg cl2-mode" role="tablist" aria-label={he ? 'עיון' : 'Browse'}>
            <button role="tab" aria-selected={mode === 'level'} className={mode === 'level' ? 'on' : ''} onClick={() => patch({ mode: 'level', composer: null, f: { ...f, q: '' } })} data-library-mode="level">
              {he ? 'לפי רמה' : 'By level'}
            </button>
            <button role="tab" aria-selected={mode === 'composer'} className={mode === 'composer' ? 'on' : ''} onClick={() => patch({ mode: 'composer', composer: null, f: { ...f, q: '' } })} data-library-mode="composer">
              {he ? 'לפי מלחין' : 'By composer'}
            </button>
          </div>
          <button className={`cl2-fbtn ${filterOpen || filterCount ? 'on' : ''}`} onClick={() => setFilterOpen((x) => !x)} aria-expanded={filterOpen} data-library-filter="1">
            <LineIcon k="tools" size={18} />
            <span>{he ? 'סינון' : 'Filter'}</span>
            {filterCount > 0 && <span className="cl2-fcount">{filterCount}</span>}
          </button>
        </div>
      </div>
      {filterPanel}
      {body}
      <p className="c2-note cl2-foot">
        {guitar
          ? he
            ? 'גיטרה קלאסית, בנחלת הכלל. בטא: המיקרופון מקשיב לצלילים ולזמן; הדינמיקה עוד לא נמדדת.'
            : 'Classical guitar, public domain. Beta: the microphone listens for the notes and their time; dynamics are not measured yet.'
          : he
            ? 'כל היצירות בנחלת הכלל, בתווים שכתבנו בעצמנו ונבדקו תיבה אחר תיבה.'
            : 'Every piece is in the public domain, in our own engraving, checked bar by bar.'}
      </p>
    </main>
  );
}

/** "Anonymous (Notebook for Anna Magdalena Bach)" → "Anonymous" in rows and tiles; the page keeps the full name. */
function shortName(name: string): string {
  return name.replace(/\s*\(.*\)\s*$/, '');
}
