// The learner's own pieces outside the piece coach (SPEC-MYSONG-IMPORT P2, owner answer 4: "My pieces" folds into
// "My song"): the scores list My song shows beside the recordings, the delete ask, the progress word, the character
// tag, what a picked file is, and the hand-over of a picked score to the import page (kept for a reload). Kept apart
// from ui/Pieces.tsx so My song does not load the piece coach; Pieces.tsx re-exports what it shared before.

import { useEffect, useState } from 'react';
import { planProgress, reviewDue } from '../engine/piece/coach';
import { standingOf } from '../engine/piece/continue';
import { sortByStanding } from '../engine/library/standing';
import { pieceSyncKey } from '../engine/piece/pieceMerge';
import type { CharClass } from '../engine/piece/repState';
import { pieceInstrument, type PieceInstrumentId } from '../engine/piece/instrument';
import { deletePieces, isImport, loadPieces, onPiecesSaved, savePieces, type StoredPiece } from '../storage/pieceStore';
import { localDay } from '../storage/progress';
import { clsName } from './RepShelf';
import { Icon } from './icons';

type Lang = 'en' | 'he';

/** SPEC-MYSONG-IMPORT P1: delete a stored piece (the score, the plan, the sessions) on this device; the sync sends the
 *  tombstone, so the server copy and the other devices' copies go too. Asked first by the caller (the inline ask). */
export async function deleteStoredPiece(id: string): Promise<void> {
  const sp = (await loadPieces()).find((x) => x.id === id);
  if (sp) await deletePieces([{ id: sp.id, key: pieceSyncKey(sp), addedAt: sp.addedAt }]);
}
/** The inline delete ask's words (My song, Pieces and the Repertoire piece page). */
export const DELETE_ASK = {
  en: { ask: 'Delete “{name}”? Its practice goes too, on all your devices.', keep: 'Keep', del: 'Delete', open: 'Delete this piece' },
  he: { ask: 'למחוק את „{name}”? גם האימון עליה יימחק, בכל המכשירים שלכם.', keep: 'להשאיר', del: 'מחיקה', open: 'מחיקת היצירה' },
};

/** The ask's line with the title isolated (a Latin title keeps its own order inside a Hebrew line). */
export function DeleteAskText({ lang, name }: { lang: Lang; name: string }) {
  const [before, after] = DELETE_ASK[lang].ask.split('{name}');
  return (
    <span dir="auto">
      {before}
      <bdi>{name}</bdi>
      {after}
    </span>
  );
}

/** A piece row's progress word: "25% learned" once it rounds to 1 % or more; before that "Started" after practice,
 *  nothing before any (owner 2026-12-18: no "New") — never "0% learned" (no discouraging zeros). */
export function pieceMark(pct: number, started: boolean, lang: Lang): string {
  const pc = Math.round(pct * 100);
  if (pc > 0) return lang === 'he' ? `נלמד ${pc}%` : `${pc}% learned`;
  return started ? (lang === 'he' ? 'התחלתם' : 'Started') : '';
}

/** SPEC-AREA-MEASURE §3.12: an own piece's character class. Untagged, it fills no class of the Repertoire character
 *  condition; one tap says agile, lyrical or other style (logged on the piece: who, when). */
export function PieceCharTag({ sp, lang, onSet }: { sp: StoredPiece; lang: Lang; onSet: (c: CharClass) => void }) {
  const cur = sp.plan.rep?.cls?.c;
  return (
    <div className="pc-tag" data-piece-cls={cur ?? 'none'}>
      <small className="pc-tag-l">{cur ? (lang === 'he' ? 'אופי' : 'Character') : clsName(undefined, lang)}</small>
      <div className="k-chips pc-tag-c" role="group" aria-label={lang === 'he' ? 'אופי היצירה' : 'Piece character'}>
        {(['A', 'B', 'C'] as const).map((c) => (
          <span key={c} className={`k-chip${cur === c ? ' on' : ''}`}>
            <button type="button" aria-pressed={cur === c} onClick={() => onSet(c)} data-piece-cls-set={c}>
              {clsName(c, lang)}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

/** §3.12 the logged class of an own piece (plan.rep.cls). Pure. */
export function tagPieceClass(sp: StoredPiece, c: CharClass, by: 'learner' | 'teacher', at: string): StoredPiece {
  return { ...sp, plan: { ...sp.plan, rep: { ...(sp.plan.rep ?? {}), cls: { c, by, at } } } };
}

// ───────────────────────────── what a picked file is (§2: one import button) ─────────────────────────────

export type FileKind = 'score' | 'audio' | 'pdf' | 'backup' | 'unknown';
/** The one import button's sniffing, by the name first (phones often send no type), then the type. Pure. */
export function fileKind(name: string, type = ''): FileKind {
  const ext = /\.([a-z0-9-]+)$/i.exec(name)?.[1]?.toLowerCase() ?? '';
  if (ext === '7sense-backup') return 'backup';
  if (['musicxml', 'xml', 'mxl', 'mid', 'midi', 'kar'].includes(ext)) return 'score';
  if (ext === 'pdf' || type === 'application/pdf') return 'pdf';
  if (['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp', 'gif', 'tif', 'tiff'].includes(ext) || type.startsWith('image/')) return 'pdf';
  if (/^audio\/(midi|x-midi|mid)$/.test(type) || /musicxml/.test(type)) return 'score';
  if (type.startsWith('audio/') || type.startsWith('video/') || ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac', 'webm', 'caf', 'aif', 'aiff', 'mp4', 'mov'].includes(ext)) return 'audio';
  return 'unknown';
}
/** The one picker's accept list: audio, scores, and PDF / photos (which get the export guidance, never a parse). */
export const DEVICE_ACCEPT = 'audio/*,.musicxml,.xml,.mxl,.mid,.midi,application/vnd.recordare.musicxml,application/vnd.recordare.musicxml+xml,audio/midi,.pdf,image/*';

export { clearPendingScore, pendingScore, setPendingScore, type PickedFile } from './pendingScore';

// ───────────────────────────── My song's scores ─────────────────────────────

const TX = {
  en: { head: 'Scores', reviewDue: 'Review due', del: 'Delete' },
  he: { head: 'תווים', reviewDue: 'חזרה היום', del: 'מחיקה' },
};

/** The imports of this course's instrument (newest first), live: a save anywhere (the coach, the sync) shows here. */
export function useOwnScores(instrument: PieceInstrumentId | null): StoredPiece[] | null {
  const [ps, setPs] = useState<StoredPiece[] | null>(null);
  useEffect(() => {
    // a course without the piece coach: no scores here
    if (!instrument) return setPs([]);
    let alive = true;
    // (the one status order, owner 2026-12-18: learned, in progress, the rest; the newest added first inside each)
    const read = () => void loadPieces().then((all) => alive && setPs(sortByStanding(all.filter((sp) => isImport(sp) && pieceInstrument(sp.instrument).id === instrument).sort((a, b) => b.addedAt.localeCompare(a.addedAt)), standingOf)));
    read();
    const off = onPiecesSaved(read);
    return () => {
      alive = false;
      off();
    };
  }, [instrument]);
  return ps;
}

/** My song's scores: open one in the piece coach, tag its character, delete it (asked inline). */
export function OwnScoresList({ lang, pieces, onOpen }: { lang: Lang; pieces: StoredPiece[]; onOpen: (id: string) => void }) {
  const tx = TX[lang];
  const [ask, setAsk] = useState<string | null>(null);
  if (!pieces.length) return null;
  const today = localDay(new Date());
  return (
    <section className="ms-scores" data-my-scores={pieces.length}>
      <h2>{tx.head}</h2>
      <ul className="ms-list">
        {pieces.map((sp) => {
          if (ask === sp.id)
            return (
              <li key={sp.id} className="ms-row ask" data-piece-ask={sp.id}>
                <DeleteAskText lang={lang} name={sp.piece.title} />
                <button className="btn ghost small" onClick={() => setAsk(null)} data-piece-keep="1">
                  {DELETE_ASK[lang].keep}
                </button>
                <button className="btn small danger" onClick={() => (setAsk(null), void deleteStoredPiece(sp.id))} data-piece-confirm-del="1">
                  {tx.del}
                </button>
              </li>
            );
          const pr = planProgress(sp.plan, sp.piece.bars.length);
          return (
            <li key={sp.id} className="ms-row ms-score-row">
              <button className="ms-open" onClick={() => onOpen(sp.id)} data-piece-open={sp.id}>
                <b dir="auto">{sp.piece.title}</b>
                <small dir="auto">
                  {reviewDue(sp.plan, today) ? (
                    <span className="pc-due" data-piece-due={sp.id}>
                      {tx.reviewDue}
                    </span>
                  ) : (
                    <span data-piece-mark={sp.id}>{pieceMark(pr, sp.plan.log.length > 0 || Object.keys(sp.flow?.chunks ?? {}).length > 0, lang)}</span>
                  )}
                </small>
              </button>
              <button className="icon-btn" onClick={() => setAsk(sp.id)} aria-label={`${tx.del}: ${sp.piece.title}`} title={tx.del} data-piece-del={sp.id}>
                <Icon k="trash" size={18} />
              </button>
              <PieceCharTag sp={sp} lang={lang} onSet={(c) => void savePieces([tagPieceClass(sp, c, 'learner', new Date().toISOString())])} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
