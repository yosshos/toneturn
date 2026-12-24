// SPEC-BADGES §6.3: the one badge card of a session (prototype slide 6 `.lu`). Dark sheet, the disc's sheets stacking
// in (static with reduced motion), a kicker, the name, the fact, pips, an optional "Also" line naming up to two more of
// the session's badges, and one Continue button. Never particles, auto-advance, a mascot, confetti, emoji, metal words
// or "New badge!". role=dialog, aria-modal, focus on Continue, Esc closes, focus returns.

import { useEffect, useRef } from 'react';
import type { EarnedBadge, Lang } from '../engine/badgeTypes';
import { alsoLine, badgeKicker, badgeName, courseName, factParts, factText, instCourse, tierAria } from '../engine/badgeText';
import { BadgeDisc } from './BadgeDisc';
import { FactLine } from './BadgeShelfBits';
import '../badges.css';
import { isTypingTarget } from './typingTarget';

export function BadgeCard({ badge, also = [], lang, onDone }: { badge: EarnedBadge; also?: EarnedBadge[]; lang: Lang; onDone: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    btn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (isTypingTarget(e)) return;
      if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      prev?.focus?.();
    };
  }, [onDone]);
  const course = instCourse(badge.def, badge.inst);
  const kicker = badgeKicker(course, lang);
  const name = badgeName(badge, lang);
  const line = alsoLine(also.map((b) => { const n = badgeName(b, lang), c = instCourse(b.def, b.inst); return n === name && c ? `${n} (${courseName(c, lang)})` : n; }), lang);
  const aria = tierAria(badge.tier, badge.of, lang);
  return (
    <div className="bdg-card-backdrop" data-badge-card={badge.key}>
      <div className="bdg-card" role="dialog" aria-modal="true" aria-labelledby="bdg-card-title">
        <p className="sr-only" aria-live="polite">{`${kicker}. ${name}. ${factText(badge.def, badge.fact, lang)}`}</p>
        <BadgeDisc family={badge.def.family} badge={badge.def.id} size={120} tier={badge.tier} of={badge.of} course={course} className="bdg-card-disc" label={aria ? `${name} · ${aria}` : name} />
        <span className="bdg-card-kicker">{kicker}</span>
        <h2 className="bdg-card-title" id="bdg-card-title">
          {name}
        </h2>
        <p className="bdg-card-fact">
          <FactLine parts={factParts(badge.def, badge.fact, lang)} />
        </p>
        {line && <p className="bdg-card-also">{line}</p>}
        <button ref={btn} type="button" className="bdg-card-go" onClick={onDone}>
          {lang === 'he' ? 'המשך' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
