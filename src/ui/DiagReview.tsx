// SPEC-DIAGNOSTIC-FEEDBACK §9.3 (Phase 1a, calibration accounts only): the end-of-session label review — up to 3 rows,
// "Take N: you played X?" Yes / No / Not sure, each with a small "hear it" when the take's notes were kept. Nothing
// waits on it: leaving or ignoring it records the takes unlabelled (diagEndReview.ts; the run screen patches the traces).

import { useState } from 'react';
import { rowText, type ReviewRow } from './diagEndReview';

export type ReviewAnswer = 'right' | 'wrong' | 'unsure';

export function DiagReview({ lang, rows, onAnswer, onHear }: { lang: 'he' | 'en'; rows: readonly ReviewRow[]; onAnswer: (r: ReviewRow, a: ReviewAnswer) => void; onHear?: (r: ReviewRow) => void }) {
  const [done, setDone] = useState<Record<string, ReviewAnswer>>({});
  if (!rows.length) return null;
  const he = lang === 'he';
  const answer = (r: ReviewRow, a: ReviewAnswer) => {
    if (done[r.key]) return;
    setDone((d) => ({ ...d, [r.key]: a }));
    onAnswer(r, a);
  };
  return (
    <section className="diag-review" aria-label={he ? 'כיול' : 'Calibration'} data-diag-review={rows.length}>
      <p className="diag-review-h">{he ? 'לכיול — מה ניגנתם?' : 'For calibration — what did you play?'}</p>
      <ul>
        {rows.map((r, i) => (
          <li key={r.key} data-diag-row={i} data-diag-take={r.take} data-diag-fire={r.fire ? '1' : '0'} data-diag-done={done[r.key] ?? undefined}>
            <span className="dr-q">{rowText(r, lang)}</span>
            <span className="dr-acts">
              {onHear && r.played?.length ? (
                <button type="button" className="link dr-hear" onClick={() => onHear(r)} data-diag-hear={i}>
                  {he ? 'להשמיע' : 'Hear it'}
                </button>
              ) : null}
              {done[r.key] ? (
                <span className="dr-saved">{he ? 'נשמר' : 'Saved'}</span>
              ) : (
                <span className="fg-taps">
                  <button type="button" className="btn ghost small" onClick={() => answer(r, 'right')} data-diag-tap="yes">
                    {he ? 'כן' : 'Yes'}
                  </button>
                  <button type="button" className="btn ghost small" onClick={() => answer(r, 'wrong')} data-diag-tap="no">
                    {he ? 'לא' : 'No'}
                  </button>
                  <button type="button" className="btn ghost small" onClick={() => answer(r, 'unsure')} data-diag-tap="unsure">
                    {he ? 'לא ברור' : 'Not sure'}
                  </button>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
