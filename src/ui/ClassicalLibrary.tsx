// The classical library (RESEARCH-CLASSICAL-PIECES-2026-12-01, owner 2026-12-01): piano pieces and études in the
// public domain, in our own engraving, browsed by level, composer, period and technique, with a search. Each row shows
// how far the learner has come (the stage reached in the staged flow, piece/stages.ts) and the essential pieces are
// marked. A piece opens in the piece coach, staged. Phone first; two columns on a wide screen. No emoji.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { libraryFor } from '../content/classicalLibrary';
import { pieceInstrument, type PieceInstrumentId } from '../engine/piece/instrument';
import { browseLibrary, facetsOf, nearestLevel, type LibFilter } from '../engine/library/browse';
import { TECHNIQUE_NAME, type LibraryItem, type Period } from '../engine/library/schema';
import { ContinueList, continuePieces, libraryProgress, loadPieces, openLibraryPiece, stageName, type StoredPiece } from './Pieces';
import { Icon } from './icons';
import '../classical.css';
import { ReportButton } from './ReportProblem';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';

type Lang = 'en' | 'he';
const PERIOD: Record<Period, { en: string; he: string }> = {
  renaissance: { en: 'Renaissance', he: 'רנסנס' },
  baroque: { en: 'Baroque', he: 'בארוק' },
  classical: { en: 'Classical era', he: 'התקופה הקלאסית' },
  romantic: { en: 'Romantic', he: 'רומנטי' },
  impressionist: { en: 'Impressionist', he: 'אימפרסיוניסטי' },
  modern: { en: 'Early modern', he: 'מודרני מוקדם' },
};

export function ClassicalLibraryScreen({ lang, onBack, onOpen, initial, instrument = BOUNDARY_DEFAULTS.instrumentDefault, tabs }: { /** IA 2026-12-07: Repertoire's Jazz / Classical tabs under the head (RepTabs). */ tabs?: ReactNode; lang: Lang; onBack: () => void; /** A library piece is ready on this device: open it in the piece coach. */ onOpen: (storedId: string) => void; initial?: LibFilter; /** The piano library, or the guitar library (Beta; the same coach, piece/instrument.ts). */ instrument?: PieceInstrumentId }) {
  const he = lang === 'he';
  const inst = pieceInstrument(instrument);
  const guitar = instrument === 'guitar';
  const LIBRARY = useMemo(() => libraryFor(instrument), [instrument]);
  const [f, setF] = useState<LibFilter>(initial ?? {});
  const [prog, setProg] = useState<ReturnType<typeof libraryProgress>>(new Map());
  const [stored, setStored] = useState<StoredPiece[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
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
  }, []);
  const facets = useMemo(() => facetsOf(LIBRARY), [LIBRARY]);
  // a level with nothing for these filters (or none at all yet): show the nearest level that has pieces, and say so
  const near = useMemo(() => nearestLevel(LIBRARY, f, lang), [LIBRARY, f, lang]);
  const items = useMemo(() => browseLibrary(LIBRARY, near === null ? f : { ...f, level: near }, lang), [LIBRARY, f, lang, near]);
  const byLevel = useMemo(() => {
    const m = new Map<number, LibraryItem[]>();
    for (const x of items) m.set(x.level, [...(m.get(x.level) ?? []), x]);
    return [...m.entries()];
  }, [items]);
  const set = (p: Partial<LibFilter>) => setF((x) => ({ ...x, ...p }));
  const open = (it: LibraryItem) => {
    if (busy) return;
    setBusy(it.id);
    void openLibraryPiece(it, lang)
      .then(onOpen)
      .finally(() => setBusy(null));
  };
  const chip = (on: boolean, label: string, onClick: () => void, key: string, data?: Record<string, string>) => (
    <button key={key} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick} {...data}>
      {label}
    </button>
  );
  return (
    <main className="panel-screen cl-lib" data-classical-library="1" data-library-instrument={instrument}>
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={he ? 'חזרה' : 'Back'}>
          <Icon k="back" />
        </button>
        <h1>{tabs ? (he ? 'רפרטואר' : 'Repertoire') : guitar ? (he ? 'ספרייה קלאסית לגיטרה' : 'Classical guitar library') : he ? 'ספרייה קלאסית' : 'Classical library'}</h1>
        {inst.beta && <small className="cl-beta" data-library-beta="1">Beta</small>}
        <ReportButton />
      </header>
      {tabs}
      {/* FIXES 2026-12-02 item 14: the pieces under way first, each with its progress */}
      <ContinueList rows={continuePieces(stored, lang)} lang={lang} onOpen={onOpen} />
      {guitar ? (
        <p className="field-hint">{he ? 'יצירות ואטיודים לגיטרה קלאסית בנחלת הכלל. כל יצירה נלמדת שלב אחרי שלב, באותו מאמן כמו בפסנתר. בטא: המיקרופון מקשיב לצלילים ולזמן מול התווים; הדינמיקה עוד לא נמדדת.' : 'Classical guitar pieces and études in the public domain, learned stage by stage with the same coach as the piano. Beta: the microphone listens for the written notes and their time; dynamics are not measured yet.'}</p>
      ) : (<p className="field-hint">{he ? 'יצירות ואטיודים לפסנתר בנחלת הכלל, בתווים שכתבנו בעצמנו. כל יצירה נלמדת שלב אחרי שלב: קריאה, לאט בלי טמפו, סולם הטמפו, המוזיקה, ניגונים מלאים.' : 'Piano pieces and études in the public domain, in our own engraving. Each one is learned stage by stage: read it, slowly without tempo, up the tempo ladder, the music, full runs.'}</p>)}
      <input className="cl-search" type="search" value={f.q ?? ''} onChange={(e) => set({ q: e.target.value })} placeholder={he ? 'חיפוש: יצירה, מלחין, מספר קטלוגי, טכניקה' : 'Search: piece, composer, catalogue number, technique'} aria-label={he ? 'חיפוש' : 'Search'} data-library-search="1" />
      <div className="cl-filters">
        <div className="cl-filter" role="group" aria-label={he ? 'סוג' : 'Type'}>
          {chip(!f.type, he ? 'הכול' : 'All', () => set({ type: undefined }), 'all')}
          {chip(f.type === 'piece', he ? 'יצירות' : 'Pieces', () => set({ type: f.type === 'piece' ? undefined : 'piece' }), 'piece', { 'data-library-type': 'piece' })}
          {chip(f.type === 'etude', he ? 'אטיודים' : 'Études', () => set({ type: f.type === 'etude' ? undefined : 'etude' }), 'etude', { 'data-library-type': 'etude' })}
          {chip(!!f.essential, he ? 'חיוניות' : 'Essential', () => set({ essential: !f.essential }), 'ess', { 'data-library-essential': '1' })}
        </div>
        <div className="cl-filter" role="group" aria-label={he ? 'רמה' : 'Level'}>
          {chip(f.level === undefined, he ? 'כל הרמות' : 'All levels', () => set({ level: undefined }), 'lv')}
          {facets.levels.map((l) => chip(f.level === l, `${he ? 'רמה' : 'Level'} ${l}`, () => set({ level: f.level === l ? undefined : l }), `lv${l}`, { 'data-library-level': String(l) }))}
        </div>
        <div className="cl-filter" role="group" aria-label={he ? 'מלחין' : 'Composer'}>
          {chip(!f.composer, he ? 'כל המלחינים' : 'All composers', () => set({ composer: undefined }), 'cp')}
          {facets.composers.map((c) => {
            const name = LIBRARY.find((x) => x.composerKey === c)!.composer[lang];
            return chip(f.composer === c, name, () => set({ composer: f.composer === c ? undefined : c }), `cp-${c}`, { 'data-library-composer': c });
          })}
        </div>
        <div className="cl-filter" role="group" aria-label={he ? 'סגנון' : 'Style'}>
          {chip(!f.period, he ? 'כל התקופות' : 'All periods', () => set({ period: undefined }), 'pd')}
          {facets.periods.map((p) => chip(f.period === p, PERIOD[p][lang], () => set({ period: f.period === p ? undefined : p }), `pd-${p}`, { 'data-library-period': p }))}
        </div>
        <div className="cl-filter" role="group" aria-label={he ? 'טכניקה' : 'Technique'}>
          {chip(!f.technique, he ? 'כל הטכניקות' : 'All techniques', () => set({ technique: undefined }), 'tq')}
          {facets.techniques.map((t) => chip(f.technique === t, TECHNIQUE_NAME[t][lang], () => set({ technique: f.technique === t ? undefined : t }), `tq-${t}`, { 'data-library-technique': t }))}
        </div>
      </div>
      <p className="cl-legend">
        <span className="cl-ess" aria-hidden="true" /> {he ? 'חיונית: מהיצירות המרכזיות ברמה שלה' : 'Essential: a cornerstone of its level'}
      </p>
      {near !== null && (
        <p className="cl-note" data-library-nearest={near}>
          {he ? `ברמה ${f.level} אין עדיין יצירה כזו; הנה רמה ${near}, הקרובה אליה.` : `Nothing at level ${f.level} yet with these filters; here is level ${near}, the nearest.`}
        </p>
      )}
      {byLevel.length ? (
        byLevel.map(([level, xs]) => (
          <section key={level} data-library-level-group={level}>
            <h2 className="cl-level">
              {he ? 'רמה' : 'Level'} {level} <small className="cl-count">· {xs.length}</small>
            </h2>
            <ul className="cl-list">
              {xs.map((it) => {
                const pr = prog.get(it.id);
                return (
                  <li key={it.id}>
                    <button className="cl-row" onClick={() => open(it)} disabled={busy === it.id} data-library-item={it.id} data-library-stage={pr?.stage ?? ''}>
                      <span className="cl-row-text">
                        <b dir="auto">
                          {it.essential && <span className="cl-ess" aria-label={he ? 'חיונית' : 'Essential'} />}
                          {it.title[lang]}
                          {it.type === 'etude' && <span className="cl-kind">{he ? 'אטיוד' : 'Étude'}</span>}
                        </b>
                        <small dir="auto">
                          {it.composer[lang]} · <bdi>{it.catalogue}</bdi> · {it.technique.slice(0, 2).map((t) => TECHNIQUE_NAME[t][lang]).join(', ')}
                        </small>
                      </span>
                      {pr?.stage && (
                        <span className={`cl-stage ${pr.done ? 'learned' : ''}`} data-stage={pr.stage}>
                          {pr.excerpt ? (he ? 'הפתיחה: ' : 'Opening: ') : ''}
                          {pr.done ? (he ? 'נלמדה' : 'Learned') : stageName(pr.stage, lang, inst)}
                          {pr.memory ? (he ? ' · מהזיכרון' : ' · by heart') : ''}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      ) : (
        <p className="cl-note" data-library-empty="1">{!LIBRARY.length ? (he ? 'היצירות יגיעו אחרי שהתווים שלהן ייבדקו וייובאו.' : 'The pieces arrive once their scores are checked and imported.') : he ? 'לא נמצאה יצירה. נסו מילה אחרת או פחות מסננים.' : 'No piece found. Try another word or fewer filters.'}</p>
      )}
      <p className="cl-note">{he ? 'הספרייה גדלה רמה אחרי רמה; כל יצירה חדשה נבדקת תיבה אחר תיבה מול מהדורה בנחלת הכלל.' : 'The library grows level by level; every new piece is checked bar by bar against a public-domain edition.'}</p>
    </main>
  );
}
