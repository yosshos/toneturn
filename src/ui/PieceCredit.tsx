// Owner 2026-12-21 (rule B): the card a take earns the moment it credits a piece — what the piece counts at and why, and, when that
// is below the piece's own level, what would earn the full level. The reason words are engine/piece/creditCard.ts `reasonSegs`
// (also the level-up's why line and the piece page's state line: one source). Every number is its own isolate, never a list.
import type { ReactNode } from 'react';
import type { Lang } from '../engine/levelLabel';
import { TF_KEEP } from './kit';
import { levelLabel } from '../engine/levelLabel';
import { nextSegs, reasonSegs, type CreditCard, type Seg } from '../engine/piece/creditCard';

const NOWRAP = { whiteSpace: 'nowrap' } as const;

/** Segments as nodes: a number segment is its own left-to-right isolate (Hebrew and English alike). */
export function segsNode(segs: readonly Seg[]): ReactNode {
  return segs.map((s, i) => (typeof s === 'string' ? s : <bdi key={i} dir="ltr" style={NOWRAP}>{s.n}</bdi>));
}

/** "level 2" inside a sentence (English lower-case). */
export const levelInline = (n: number, lang: Lang): string => (lang === 'he' ? levelLabel(n, 'he') : levelLabel(n, 'en').toLowerCase());

export function PieceCredit({ card, lang }: { card: CreditCard; lang: Lang }) {
  const he = lang === 'he';
  const lv = levelLabel(card.ev.level, lang);
  return (
    <div className={`pc-credit ${TF_KEEP}`} data-piece-credit={card.ev.level} role="status" aria-live="polite">
      <p className="pc-credit-h" dir="auto">
        {he ? 'היצירה נספרה: ' : 'Piece counted: '}
        <b>{lv}</b>
      </p>
      <p className="pc-credit-l" dir="auto" data-piece-credit-why="1">
        {segsNode(reasonSegs(card.ev, lang))}
      </p>
      {card.next.length > 0 && (
        <p className="pc-credit-n" dir="auto" data-piece-credit-next="1">
          {segsNode(nextSegs(card.next, levelInline(card.own, lang), lang))}
        </p>
      )}
    </div>
  );
}
