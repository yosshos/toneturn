// SPEC-SESSION-FRAME §4.4 item 2: the lead — the same slot and the same three-line type in both modes (kicker, main line,
// small line), so EXIT visibly answers ENTRY. Segments joined by " · " each stay whole on a line; tempos, ranges, "+N" and
// percentages are LTR isolates (<bdi dir="ltr">) so a Hebrew line never reorders them. Props only.
import type { ReactNode } from 'react';
import { HeText } from '../BidiText';
import { ExerciseSignature } from '../kit';
import type { ExerciseSig } from '../../engine/registry/exerciseSig';

/** `steps` (ENTRY, owner Q5 2026-12-14): the plan's exercises as a short numbered list under the main line, one per line;
 *  each name is its own line of text (its English runs isolated one by one), never one isolate around the list. */
export function Lead({ lang, kicker, segs, small, steps }: { lang: 'en' | 'he'; kicker: string; segs: readonly string[]; small?: ReactNode; steps?: readonly { text: string; sig?: ExerciseSig }[] }) {
  return (
    <div className="sf-lead" data-sf-lead="1">
      <span className="sf-k">{kicker}</span>
      <p data-sf-headline="1">
        {segs.map((s, i) => (
          <span key={i}>
            {i > 0 && ' · '}
            <span className={`sf-seg${s.length > 30 ? ' wrap' : ''}`}>
              <HeText text={s} lang={lang} values />
            </span>
          </span>
        ))}
      </p>
      {steps && steps.length > 1 && (
        <ol className="sf-steps" data-sf-steps={steps.length}>
          {steps.map((s, i) => (
            <li key={i} data-sf-step={i + 1}>
              <span className="sf-sn" aria-hidden="true">
                {i + 1}
              </span>
              <span className="sf-st">
                <HeText text={s.text} lang={lang} values />
              </span>
              <ExerciseSignature plain sig={s.sig} lang={lang} />
            </li>
          ))}
        </ol>
      )}
      {small && <small data-sf-small="1">{small}</small>}
    </div>
  );
}
