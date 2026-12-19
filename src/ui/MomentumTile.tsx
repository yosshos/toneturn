// §11.4 on Today (SPEC-PRACTICE-SESSION): the week's Momentum as a small tile — the persistence and progress arcs, the
// score, one line. Props only.
import type { ReactNode } from 'react';
import type { Momentum } from '../engine/momentum';
import { MOMENTUM_HIGH, momentumLine } from '../engine/momentum';

type Lang = 'he' | 'en';
const S = {
  momentum: { he: 'מומנטום', en: 'Momentum' },
  persistence: { he: 'התמדה', en: 'Persistence' },
  progress: { he: 'התקדמות', en: 'Progress' },
} as const;

/** A ring: one or two arcs (shares 0..1) around a number. */
function Ring({ parts, label, children, size = 64 }: { parts: { share: number; cls: string }[]; label: string; children: ReactNode; size?: number }) {
  const r = 26;
  const C = 2 * Math.PI * r;
  let at = 0;
  return (
    <span className="se-ring" role="img" aria-label={label}>
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
        <circle cx={32} cy={32} r={r} fill="none" className="se-ring-track" strokeWidth={6} />
        {parts.map((p, i) => {
          const len = Math.max(0, Math.min(1, p.share)) * C * (parts.length > 1 ? 0.5 : 1);
          const off = at;
          at += (parts.length > 1 ? 0.5 : 1) * C;
          return len > 0 ? <circle key={i} cx={32} cy={32} r={r} fill="none" className={p.cls} strokeWidth={6} strokeLinecap="round" strokeDasharray={`${len} ${C}`} strokeDashoffset={-off} transform="rotate(-90 32 32)" /> : null;
        })}
      </svg>
      <span className="se-ring-num">{children}</span>
    </span>
  );
}

/** §11.4 on Today: the week's Momentum as a small tile (the persistence and progress arcs, the score, one line). */
export function MomentumTile({ m, lang, onOpen }: { m: Momentum; lang: Lang; onOpen?: () => void }) {
  return (
    <button type="button" className="tc-card st-stat st-momentum" onClick={onOpen} data-today-momentum={m.score}>
      <Ring size={36} parts={[{ share: m.persistence / 50, cls: 'se-arc-persist' }, { share: m.progress / 50, cls: 'se-arc-progress' }]} label={`${S.momentum[lang]} ${m.score}: ${S.persistence[lang]} ${Math.round(m.persistence)}, ${S.progress[lang]} ${Math.round(m.progress)}`}>
        <b dir="ltr">{m.score}</b>
      </Ring>
      <span className="st-momentum-txt">
        <small>{S.momentum[lang]}</small>
        <span className={`st-xs ${m.score >= MOMENTUM_HIGH ? 'se-boost' : ''}`}>{momentumLine(m)[lang]}</span>
      </span>
    </button>
  );
}
