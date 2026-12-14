// Owner 2026-12-13 (ornaments: two marks): a piece is "Learned" on one clean whole run at its target, and "Fully learned"
// on the first such run with every ornament clean (the full score). Two small drawn marks (an outlined disc with a check,
// a filled disc with a check: they differ by fill, never by colour alone), the word beside each, and the legend that
// names both (every set of marks has a legend). No emoji. Pure presentation.

type Lang = 'en' | 'he';
export type PieceMarkKind = 'learned' | 'full';

export const MARK_WORD: Record<PieceMarkKind, { en: string; he: string }> = {
  learned: { en: 'Learned', he: 'נלמדה' },
  full: { en: 'Fully learned', he: 'נלמדה במלואה' },
};
const MARK_HOW: Record<PieceMarkKind, { en: string; he: string }> = {
  learned: { en: 'one clean run at tempo', he: 'ריצה נקייה אחת בטמפו' },
  full: { en: 'with every ornament', he: 'עם כל הקישוטים' },
};

/** The piece's mark from its plan: fully learned, learned, or none. */
export const markOf = (plan: { done: boolean; full?: unknown }): PieceMarkKind | null => (plan.full ? 'full' : plan.done ? 'learned' : null);

/** One drawn mark (14 px): learned = outlined disc + check; fully learned = filled disc + check. */
export function MarkGlyph({ k, size = 14 }: { k: PieceMarkKind; size?: number }) {
  const full = k === 'full';
  return (
    <svg className={`pm-glyph pm-${k}`} width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="6.6" fill={full ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" />
      <path d="M4.9 8.3l2.1 2.1 4.1-4.4" fill="none" stroke={full ? 'var(--card, #fff)' : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The mark and its word, inline (a list row's end, the piece's status line). */
export function PieceMark({ k, lang }: { k: PieceMarkKind; lang: Lang }) {
  return (
    <span className={`pm-mark pm-mark-${k}`} data-piece-markk={k}>
      <MarkGlyph k={k} />
      <span className="pm-word">{MARK_WORD[k][lang]}</span>
    </span>
  );
}

/** The legend for the two marks: each mark before its word, in the page's reading order. */
export function MarksLegend({ lang, className }: { lang: Lang; className?: string }) {
  return (
    <p className={`pm-legend field-hint${className ? ` ${className}` : ''}`} data-piece-marks-legend="1">
      {(['learned', 'full'] as const).map((k, i) => (
        <span key={k} className="pm-leg-item">
          {i > 0 && <span className="pm-sep" aria-hidden="true"> · </span>}
          <MarkGlyph k={k} size={12} />
          <span>
            {MARK_WORD[k][lang]}: {MARK_HOW[k][lang]}
          </span>
        </span>
      ))}
    </p>
  );
}

/** Both marks of a piece with ornaments, as a status line: each reached or still open ("Fully learned: not yet"). */
export function MarksStatus({ plan, lang }: { plan: { done: boolean; full?: unknown }; lang: Lang }) {
  const he = lang === 'he';
  return (
    <p className="pm-status" data-piece-marks={markOf(plan) ?? 'none'}>
      {(['learned', 'full'] as const).map((k) => {
        const got = k === 'full' ? !!plan.full : plan.done;
        return (
          <span key={k} className={`pm-st${got ? ' on' : ''}`} data-piece-mark-on={got ? k : undefined}>
            <MarkGlyph k={k} />
            <span>{got ? MARK_WORD[k][lang] : `${MARK_WORD[k][lang]}${he ? ': עוד לא' : ': not yet'}`}</span>
          </span>
        );
      })}
    </p>
  );
}
