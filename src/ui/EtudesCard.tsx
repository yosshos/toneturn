// The études list (SPEC-ETUDES §5.5, owner 2026-12-18). On the classical track it is the Études area's own list, one part
// at a time (Drills → By topic → Études → Finger work / Chords & hands); on the jazz track a plain list under Technique,
// "Études (technique in real music)", where an étude feeds only the Technique transfer. Each row: the étude, its level
// (רמה, never שלב), and where it stands — learned (one clean whole run at target, repState), to refresh, or the coach's
// stage — and "carries into the technique" when its clean passages made a Technique transfer cell (repertoireArea
// transferPasses: the one étude → Technique path; the old two-runs layer is gone). Practised in the staged piece coach.

import { useEffect, useMemo, useState } from 'react';
import { libraryItem, LIBRARY } from '../content/classicalLibrary';
import { repCtxOf, transferPasses } from '../engine/repertoireArea';
import { repStateOf } from '../engine/piece/repState';
import { etudeSubOf, etudesOfSub, listedEtudeId, type EtudeSub } from '../engine/etudes';
import { libraryProgress, libraryStandings, loadPieces, STAGE_NAME, type StoredPiece } from './Pieces';
import { sortByStanding, type PieceStanding } from '../engine/library/standing';
import type { StageId } from '../engine/piece/stages';
import { BidiText } from './BidiText';
import { isoRuns } from './TopicTree';
import { surname } from './composerName';

type Lang = 'en' | 'he';

/** Rows shown before "Show all (N)". */
const ROWS_SHOWN = 4;

interface EtudeMark {
  state: 'learned' | 'refresh' | null;
  stage: StageId | null;
  carries: boolean;
}

function useEtudeMarks(): { marks: Map<string, EtudeMark>; standing: Map<string, PieceStanding> } {
  const [marks, setMarks] = useState<Map<string, EtudeMark>>(new Map());
  const [standing, setStanding] = useState<Map<string, PieceStanding>>(new Map());
  useEffect(() => {
    let alive = true;
    void loadPieces()
      .then((ps: StoredPiece[]) => {
        if (!alive) return;
        const prog = libraryProgress(ps);
        const out = new Map<string, EtudeMark>();
        const now = new Date().toISOString();
        for (const sp of ps) {
          if (!sp.libId || !etudeSubOf(libraryItem(listedEtudeId(sp.libId)))) continue;
          const id = listedEtudeId(sp.libId);
          const st = repStateOf(sp.plan, repCtxOf(sp, now));
          const carries = transferPasses('keys', [sp], now).length > 0;
          const cur = out.get(id);
          const state = st.state === 'refresh' ? 'refresh' : st.state === 'learning' ? null : 'learned';
          if (!cur || (state && !cur.state)) out.set(id, { state, stage: prog.get(id)?.stage ?? prog.get(sp.libId)?.stage ?? null, carries: carries || !!cur?.carries });
        }
        setMarks(out);
        setStanding(libraryStandings(ps));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return { marks, standing };
}

/** One étude row. */
function EtudeRow({ e, lang, mark, tag, onOpen }: { e: (typeof LIBRARY)[number]; lang: Lang; mark?: EtudeMark; tag?: string; onOpen: (libId: string) => void }) {
  const he = lang === 'he';
  // the title leads (two études of one set differ only by their number); the composer's surname opens the line under it
  // (a number never parts from its "No." / "מס׳" at a line break)
  const name = e.title[lang].replace(/(No\.|מס[׳'])\s+/g, '$1\u00a0');
  const state = mark?.state === 'learned' ? (he ? 'נלמד' : 'Learned') : mark?.state === 'refresh' ? (he ? 'לרענון' : 'To refresh') : mark?.stage ? STAGE_NAME[mark.stage][lang] : null;
  return (
    <button className="drill-family" onClick={() => onOpen(e.id)} data-etude={e.id} data-etude-family={e.etudeFamily} data-etude-part={etudeSubOf(e) ?? undefined}>
      <b dir="auto">{he ? <BidiText text={isoRuns(name)} /> : name}</b>
      <small dir="auto">
        <bdi>{surname(e.composer[lang])}</bdi>
        {' · '}
        {tag ? `${tag} · ` : ''}
        <span className="etude-lv">
          {he ? 'רמה ' : 'Level '}
          <bdi dir="ltr">{e.level}</bdi>
        </span>
        {state ? ` · ${state}` : ''}
        {mark?.carries ? (he ? ' · עובר לטכניקה' : ' · carries into the technique') : ''}
      </small>
    </button>
  );
}

/** The études of one part (the Études area's slot on the classical track). */
export function EtudePartList({ lang, part, onOpen }: { lang: Lang; part: EtudeSub; onOpen: (libId: string) => void }) {
  const he = lang === 'he';
  const { marks, standing } = useEtudeMarks();
  const [all, setAll] = useState(false);
  const etudes = useMemo(() => etudesOfSub(part).sort((a, b) => a.level - b.level), [part]);
  if (!etudes.length) return null;
  const sorted = sortByStanding(etudes, (x) => standing.get(x.id));
  const shown = all ? sorted : sorted.slice(0, ROWS_SHOWN);
  return (
    <div className="dr-etudes" data-drill-etudes={part}>
      {shown.map((e) => (
        <EtudeRow key={e.id} e={e} lang={lang} mark={marks.get(e.id)} onOpen={onOpen} />
      ))}
      {sorted.length > shown.length && (
        <button type="button" className="c2-link c2-more" onClick={() => setAll(true)} data-etudes-more={part}>
          {he ? `להציג הכל (${sorted.length})` : `Show all (${sorted.length})`}
        </button>
      )}
    </div>
  );
}

/** The jazz track's plain list under Technique: an étude there feeds only the Technique transfer. */
export function EtudesCard({ lang, familyName, onOpen }: { lang: Lang; /** A family's name in this course (Drills' own names). */ familyName: (fam: string) => string; onOpen: (libId: string) => void }) {
  const he = lang === 'he';
  const { marks, standing } = useEtudeMarks();
  const [all, setAll] = useState(false);
  const etudes = useMemo(() => LIBRARY.filter((x) => etudeSubOf(x)).sort((a, b) => a.level - b.level), []);
  if (!etudes.length) return null;
  // the one status order (owner 2026-12-18): learned, in progress, the rest; the level order inside each
  const sorted = sortByStanding(etudes, (x) => standing.get(x.id));
  const shown = all ? sorted : sorted.slice(0, ROWS_SHOWN);
  return (
    <div className="dr-etudes" data-drill-etudes="technique">
      <h3>{he ? 'אטיודים (טכניקה במוזיקה אמיתית)' : 'Études (technique in real music)'}</h3>
      <small className="field-hint">{he ? 'אטיוד מאמן טכניקה אחת בתוך מוזיקה; קטעים נקיים בו נספרים לטכניקה.' : 'An étude trains one technique inside real music; its clean passages count for Technique.'}</small>
      {shown.map((e) => (
        <EtudeRow key={e.id} e={e} lang={lang} mark={marks.get(e.id)} tag={familyName(e.etudeFamily!)} onOpen={onOpen} />
      ))}
      {sorted.length > shown.length && (
        <button type="button" className="c2-link c2-more" onClick={() => setAll(true)} data-etudes-more="technique">
          {he ? `להציג הכל (${sorted.length})` : `Show all (${sorted.length})`}
        </button>
      )}
    </div>
  );
}
