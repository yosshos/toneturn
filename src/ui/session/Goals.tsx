// SPEC-SESSION-FRAME §4.4 item 5: today's 1–2 goals, one row each, in both modes — ENTRY an empty ring, EXIT the ring
// filled with a check when met, half-filled when partly met, with the reached value at the end. Shown at ≥ 390 × 700 only
// (frame.css). Props only.
import type { FrameGoal, Lang } from '../../engine/sessionFrame/model';
import { HeText } from '../BidiText';

const CHK = (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.6 6.3l2.3 2.3 4.6-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const STATE = { todo: { en: 'to do', he: 'לעשות' }, part: { en: 'partly met', he: 'הושג בחלקו' }, met: { en: 'met', he: 'הושג' } } as const;

export function Goals({ goals, lang }: { goals: readonly FrameGoal[]; lang: Lang }) {
  if (!goals.length) return null;
  return (
    <div className="sf-goals" data-sf-goals={goals.length}>
      <h4>{lang === 'he' ? 'היעדים להיום' : "Today's goals"}</h4>
      {goals.slice(0, 2).map((g, i) => (
        <div className="sf-gr" key={i} data-sf-goal={g.state}>
          <i className={`sf-gi ${g.state}`} role="img" aria-label={STATE[g.state][lang]}>
            {g.state === 'met' ? CHK : null}
          </i>
          <span>
            <HeText text={g.text[lang]} lang={lang} values />
          </span>
          {g.value && (
            <b>
              <HeText text={g.value[lang]} lang={lang} values />
            </b>
          )}
        </div>
      ))}
    </div>
  );
}
