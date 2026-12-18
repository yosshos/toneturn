// Real études in Drills → Technique (RESEARCH-CLASSICAL-PIECES §5–§6, owner 2026-12-01): each étude of the classical
// library is listed with the technique family it trains; a clean full run at tempo is a transfer of that family
// (engine/library/transfer.ts) and says so here. The étude itself is practised in the staged piece coach.

import { useEffect, useMemo, useState } from 'react';
import { excerptOf, LIBRARY, LIBRARY_ALL } from '../content/classicalLibrary';
import { etudeTransfers, type EtudeTransfer } from '../engine/library/transfer';
import { libraryProgress, libraryStandings, loadPieces, STAGE_NAME } from './Pieces';
import { sortByStanding, type PieceStanding } from '../engine/library/standing';
import type { StageId } from '../engine/piece/stages';

type Lang = 'en' | 'he';

export function EtudesCard({ lang, familyName, onOpen }: { lang: Lang; /** A family's name in this course (Drills' own names). */ familyName: (fam: string) => string; onOpen: (libId: string) => void }) {
  const he = lang === 'he';
  const etudes = useMemo(() => LIBRARY.filter((x) => x.type === 'etude' && x.etudeFamily).sort((a, b) => a.level - b.level), []);
  const [tr, setTr] = useState<EtudeTransfer[]>([]);
  const [stage, setStage] = useState<Map<string, { stage: StageId | null; done: boolean }>>(new Map());
  const [standing, setStanding] = useState<Map<string, PieceStanding>>(new Map());
  useEffect(() => {
    let alive = true;
    void loadPieces()
      .then((ps) => {
        if (!alive) return;
        setTr(etudeTransfers(ps, LIBRARY_ALL));
        setStage(libraryProgress(ps));
        setStanding(libraryStandings(ps));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  if (!etudes.length) return null;
  return (
    <div className="dr-etudes" data-drill-etudes="1">
      <h3>{he ? 'אטיודים' : 'Études'}</h3>
      <small className="field-hint">{he ? 'יצירות אמיתיות לכל משפחת טכניקה. ניגון נקי בטמפו מראה שהטכניקה עוברת למוזיקה.' : 'Real pieces for a technique family. A clean run at tempo shows the technique carries into music.'}</small>
      {/* the one status order (owner 2026-12-18): learned, in progress, the rest; the level order inside each */}
      {sortByStanding(etudes, (x) => standing.get(x.id)).map((e) => {
        const t = tr.find((x) => x.etude === e.id) ?? tr.find((x) => x.etude === excerptOf(e.id));
        const st = stage.get(e.id);
        return (
          <button key={e.id} className="drill-family" onClick={() => onOpen(e.id)} data-etude={e.id} data-etude-family={e.etudeFamily}>
            <b dir="auto">
              {e.composer[lang]} · {e.title[lang]}
            </b>
            <small dir="auto">
              {familyName(e.etudeFamily!)} · {he ? 'שלב' : 'Stage'} {e.level}
              {t ? (he ? ' · עובר לטכניקה' : ' · carries into the technique') : st?.stage ? ` · ${STAGE_NAME[st.stage][lang]}` : ''}
            </small>
          </button>
        );
      })}
    </div>
  );
}
